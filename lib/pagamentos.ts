import { createHash, randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { pool } from '@/lib/db'
import { AppError } from '@/lib/action-result'
import { PRODUTOS, isProduto, normalizarMsisdn, novoFimPro, passeValidoAte, type ProdutoId } from '@/lib/negocio'
import { NetshopError, assinaturaValida, criarCobranca, lerCobranca, netshopConfigurado, obterCobranca, type Cobranca, type MetodoNetshop } from '@/lib/netshop'
import { PAGAMENTO_ATIVO, operadoraDoNumero, operadoraPorId } from '@/lib/plano'

// Pagamentos (só servidor). Ordem de confiança: o aviso do Netshop só serve para saber QUE cobrança consultar;
// quem decide se foi pago é sempre uma consulta nossa à API (GET /charges/{id}). O acesso só se dá dentro de uma transação
// que passa a encomenda a «paid» uma única vez: avisos repetidos, consultas repetidas e voltas à página não dão acesso duas vezes.

export type EstadoEncomenda = 'pending' | 'paid' | 'failed' | 'expired' | 'review'
export type VistaEncomenda = { id: string; produto: ProdutoId; estado: EstadoEncomenda; valorMt: number; metodo: string; criadaEm: string; pagaEm: string | null; urlPagamento?: string | null }

const VALIDADE_MINUTOS = 30
const REUSO_MINUTOS = 10
const MAX_POR_HORA = 6
const METODOS_MOVEIS = ['mpesa', 'emola', 'mkesh'] as const

export const pagamentosAbertos = () => PAGAMENTO_ATIVO && netshopConfigurado()
/** O Passe Integrado só se vende quando a prova existir de verdade (INTEGRADO_A_VENDA=1). */
export const integradoAVenda = () => process.env.INTEGRADO_A_VENDA === '1'

type LinhaEncomenda = { id: string; buyer_id: string | null; product: ProdutoId; amount_mt: number; method: string; status: EstadoEncomenda; provider_charge_id: string | null; created_at: Date; paid_at: Date | null }

const vista = (row: LinhaEncomenda, urlPagamento?: string | null): VistaEncomenda => ({ id: row.id, produto: row.product, estado: row.status, valorMt: row.amount_mt, metodo: row.method, criadaEm: new Date(row.created_at).toISOString(), pagaEm: row.paid_at ? new Date(row.paid_at).toISOString() : null, ...(urlPagamento !== undefined ? { urlPagamento } : {}) })

export async function criarEncomenda(input: { userId: string; produto: unknown; metodo: unknown; numero: unknown }): Promise<VistaEncomenda> {
  if (!pagamentosAbertos()) throw new AppError('Os pagamentos ainda não estão abertos.')
  if (!isProduto(input.produto)) throw new AppError('Escolhe o que queres comprar.')
  const produto = input.produto
  if (produto === 'integrado' && !integradoAVenda()) throw new AppError('O Passe Integrado ainda não está à venda.')
  const metodo = METODOS_MOVEIS.find((item) => item === input.metodo)
  if (!metodo) throw new AppError('Escolhe M-Pesa, e-Mola ou mKesh.')
  const msisdn = normalizarMsisdn(String(input.numero ?? ''))
  if (!msisdn) throw new AppError('Escreve um número M-Pesa, e-Mola ou mKesh válido (9 dígitos).')
  const doNumero = operadoraDoNumero(msisdn)
  if (doNumero !== metodo) throw new AppError(`Este número é ${operadoraPorId(doNumero)?.nome ?? 'de outra operadora'}. Escolhe esse meio de pagamento.`)

  if (produto === 'integrado') {
    const cap = await pool.query(`SELECT i.has_integrado FROM student_profiles p JOIN institutions i ON i.id = p.institution_id WHERE p.user_id = $1`, [input.userId])
    if (cap.rows[0]?.has_integrado !== true) throw new AppError('A tua instituição ainda não tem o Modelo Integrado.')
  }

  const recentes = await pool.query(`SELECT count(*)::int AS n FROM orders WHERE buyer_id = $1 AND created_at > now() - interval '1 hour'`, [input.userId])
  if ((recentes.rows[0].n as number) >= MAX_POR_HORA) throw new AppError('Fizeste muitos pedidos seguidos. Espera um pouco e tenta de novo.')

  // O mesmo pedido a meio (toque duplo, voltar atrás): reaproveita-se em vez de cobrar duas vezes.
  const aberto = await pool.query<LinhaEncomenda>(`SELECT * FROM orders WHERE buyer_id = $1 AND product = $2 AND status = 'pending' AND created_at > now() - ($3 || ' minutes')::interval ORDER BY created_at DESC LIMIT 1`, [input.userId, produto, String(REUSO_MINUTOS)])
  if (aberto.rows[0]) return vista(aberto.rows[0])

  const id = `ord_${randomUUID()}`
  const preco = PRODUTOS[produto].precoMt
  await pool.query(
    `INSERT INTO orders (id, buyer_id, product, amount_mt, method, msisdn_last4, expires_at) VALUES ($1, $2, $3, $4, $5, $6, now() + ($7 || ' minutes')::interval)`,
    [id, input.userId, produto, preco, metodo, msisdn.slice(-4), String(VALIDADE_MINUTOS)],
  )
  let cobranca: Cobranca
  try {
    cobranca = await criarCobranca({ valorMt: preco, metodo: metodo as MetodoNetshop, msisdn, referencia: id, descricao: `Twisisa · ${PRODUTOS[produto].nome}` })
  } catch (error) {
    await pool.query(`UPDATE orders SET status = 'failed', failure_reason = $2, updated_at = now() WHERE id = $1`, [id, error instanceof NetshopError ? 'netshop' : 'erro']).catch(() => undefined)
    throw new AppError(error instanceof NetshopError ? error.message : 'Não foi possível iniciar o pagamento. Tenta outra vez.')
  }
  await pool.query(`UPDATE orders SET provider_charge_id = $2, updated_at = now() WHERE id = $1`, [id, cobranca.id])
  if (cobranca.estado === 'paid' || cobranca.estado === 'failed') await aplicarCobranca(id, cobranca)
  const final = await pool.query<LinhaEncomenda>(`SELECT * FROM orders WHERE id = $1`, [id])
  return vista(final.rows[0], cobranca.urlPagamento)
}

/** Estado de uma encomenda da própria pessoa. Se ainda está pendente, confirma no Netshop (no máximo de 3 em 3 segundos). */
export async function estadoEncomenda(userId: string, id: string): Promise<VistaEncomenda | null> {
  const found = await pool.query<LinhaEncomenda>(`SELECT * FROM orders WHERE id = $1 AND buyer_id = $2`, [id, userId])
  let row = found.rows[0]
  if (!row) return null
  if (row.status === 'pending' && row.provider_charge_id) {
    const due = await pool.query(`UPDATE orders SET updated_at = now() WHERE id = $1 AND status = 'pending' AND updated_at < now() - interval '3 seconds' RETURNING id`, [id])
    if (due.rowCount) {
      try {
        await aplicarCobranca(id, await obterCobranca(row.provider_charge_id))
      } catch (error) {
        console.error('[PAGAMENTOS] confirmar', id, error instanceof Error ? error.message : error)
      }
      // Passados os 30 minutos sem pagamento a encomenda caduca; se o dinheiro chegar mais tarde, o aviso ainda dá o acesso.
      await pool.query(`UPDATE orders SET status = 'expired', updated_at = now() WHERE id = $1 AND status = 'pending' AND expires_at < now()`, [id])
      row = (await pool.query<LinhaEncomenda>(`SELECT * FROM orders WHERE id = $1`, [id])).rows[0]
    }
  }
  return vista(row)
}

/** Aplica o resultado de uma cobrança. Idempotente: só a primeira passagem para «paid» dá acesso. */
export async function aplicarCobranca(orderId: string, cobranca: Cobranca): Promise<EstadoEncomenda | null> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query<LinhaEncomenda>(`SELECT * FROM orders WHERE id = $1 FOR UPDATE`, [orderId])
    const order = found.rows[0]
    if (!order) {
      await client.query('ROLLBACK')
      return null
    }
    if (order.status === 'paid') {
      await client.query('COMMIT')
      return 'paid'
    }
    // Em revisão (valor diferente, reembolso): só a administração decide. Um aviso repetido não volta a dar acesso.
    if (order.status === 'review') {
      await client.query('COMMIT')
      return 'review'
    }
    if (order.provider_charge_id && order.provider_charge_id !== cobranca.id) {
      await client.query('ROLLBACK')
      console.error('[PAGAMENTOS] cobrança não corresponde à encomenda', orderId)
      return order.status
    }
    if (cobranca.estado === 'paid') {
      // Se o Netshop diz um valor e é diferente do nosso, não se dá acesso: fica para revisão manual.
      const divergente = cobranca.valorMt !== null && Math.abs(cobranca.valorMt - order.amount_mt) > 0.009
      if (divergente || !order.buyer_id) {
        await client.query(`UPDATE orders SET status = 'review', failure_reason = $2, provider_charge_id = coalesce(provider_charge_id, $3), updated_at = now() WHERE id = $1`, [orderId, divergente ? 'valor_diferente' : 'sem_conta', cobranca.id])
        await client.query('COMMIT')
        console.error('[PAGAMENTOS] encomenda para rever', orderId, divergente ? 'valor diferente' : 'sem conta')
        return 'review'
      }
      await client.query(`UPDATE orders SET status = 'paid', paid_at = now(), failure_reason = NULL, provider_charge_id = coalesce(provider_charge_id, $2), updated_at = now() WHERE id = $1`, [orderId, cobranca.id])
      if (order.product === 'pro') await concederPro(client, order)
      else await concederIntegrado(client, order)
      await client.query('COMMIT')
      return 'paid'
    }
    if (cobranca.estado === 'failed' && (order.status === 'pending' || order.status === 'expired')) {
      await client.query(`UPDATE orders SET status = 'failed', failure_reason = 'recusado', provider_charge_id = coalesce(provider_charge_id, $2), updated_at = now() WHERE id = $1`, [orderId, cobranca.id])
      await client.query('COMMIT')
      return 'failed'
    }
    await client.query('COMMIT')
    return order.status
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}

type Cliente = PoolClient

async function concederPro(client: Cliente, order: LinhaEncomenda) {
  const agora = new Date()
  const atual = await client.query(`SELECT current_period_end FROM subscriptions WHERE user_id = $1 FOR UPDATE`, [order.buyer_id])
  const fim = novoFimPro(atual.rows[0]?.current_period_end ? new Date(atual.rows[0].current_period_end) : null, agora, PRODUTOS.pro.dias)
  // «provider» guarda o meio (mpesa, emola, mkesh): é o que a página do plano mostra como «Pago com».
  await client.query(
    `INSERT INTO subscriptions (user_id, product_id, status, provider, reference, current_period_end)
     VALUES ($1, 'pro', 'active', $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET product_id = 'pro', status = 'active', provider = $2, reference = $3, current_period_end = $4, updated_at = now()`,
    [order.buyer_id, order.method, order.id, fim],
  )
  await client.query(`INSERT INTO access_grants (id, user_id, kind, source, order_id, days, ends_at) VALUES ($1, $2, 'pro', 'pagamento', $3, $4, $5)`, [`grant_${randomUUID()}`, order.buyer_id, order.id, PRODUTOS.pro.dias, fim])
}

async function concederIntegrado(client: Cliente, order: LinhaEncomenda) {
  const exame = await client.query(`SELECT i.exam_date FROM student_profiles p JOIN institutions i ON i.id = p.institution_id WHERE p.user_id = $1`, [order.buyer_id])
  const ate = passeValidoAte(exame.rows[0]?.exam_date ?? null, new Date())
  await client.query(
    `INSERT INTO integrated_purchases (id, user_id, amount_mt, provider, reference, valid_until) VALUES ($1, $2, $3, 'netshop', $4, $5) ON CONFLICT DO NOTHING`,
    [`passe_${randomUUID()}`, order.buyer_id, order.amount_mt, order.id, ate],
  )
  await client.query(`INSERT INTO access_grants (id, user_id, kind, source, order_id, ends_at) VALUES ($1, $2, 'integrado', 'pagamento', $3, $4)`, [`grant_${randomUUID()}`, order.buyer_id, order.id, ate])
}

const objeto = (valor: unknown): Record<string, unknown> | null => (valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Record<string, unknown>) : null)

/** Webhook do Netshop. 401 = assinatura inválida; 5xx = tenta de novo (o Netshop repete até 72 h); 200 = tratado (ou nada a fazer). */
export async function processarWebhook(corpoBruto: string, assinatura: string | null): Promise<{ status: number; resultado: string }> {
  if (!assinaturaValida(corpoBruto, assinatura, process.env.NETSHOP_WEBHOOK_SECRET)) return { status: 401, resultado: 'assinatura_invalida' }
  let json: unknown
  try {
    json = JSON.parse(corpoBruto)
  } catch {
    return { status: 400, resultado: 'corpo_invalido' }
  }
  const raiz = objeto(json) ?? {}
  const tipo = typeof raiz.event === 'string' ? raiz.event : typeof raiz.type === 'string' ? raiz.type : null
  const chave = createHash('sha256').update(corpoBruto).digest('hex')
  await pool.query(`INSERT INTO payment_events (event_key, type) VALUES ($1, $2) ON CONFLICT (provider, event_key) DO NOTHING`, [chave, tipo])
  const finalizar = async (resultado: string, orderId: string | null = null) => {
    await pool.query(`UPDATE payment_events SET outcome = $2, order_id = $3, processed_at = now() WHERE provider = 'netshop' AND event_key = $1`, [chave, resultado, orderId]).catch(() => undefined)
    return { status: 200, resultado }
  }

  const aviso = lerCobranca(json)
  const dados = objeto(raiz.data) ?? raiz
  const referencia = aviso?.referencia ?? (typeof objeto(dados.metadata)?.reference === 'string' ? (objeto(dados.metadata)!.reference as string) : null)
  if (!aviso && !referencia) return finalizar('ignorado')

  const found = await pool.query<{ id: string }>(`SELECT id FROM orders WHERE provider = 'netshop' AND (provider_charge_id = $1 OR id = $2) LIMIT 1`, [aviso?.id ?? '', referencia ?? ''])
  const orderId = found.rows[0]?.id
  if (!orderId) return finalizar('sem_encomenda')

  // Reembolso: não se retira o acesso por conta própria (decisão de negócio); a encomenda fica marcada para a administração rever.
  if (tipo && /refund/i.test(tipo)) {
    await pool.query(`UPDATE orders SET status = 'review', failure_reason = 'reembolso', updated_at = now() WHERE id = $1 AND status IN ('paid', 'pending')`, [orderId])
    return finalizar('reembolso_para_rever', orderId)
  }
  const chargeId = (await pool.query<{ provider_charge_id: string | null }>(`SELECT provider_charge_id FROM orders WHERE id = $1`, [orderId])).rows[0]?.provider_charge_id ?? aviso?.id
  if (!chargeId) return finalizar('sem_cobranca', orderId)
  try {
    const estado = await aplicarCobranca(orderId, await obterCobranca(chargeId))
    return finalizar(`aplicado_${estado ?? 'nada'}`, orderId)
  } catch (error) {
    console.error('[PAGAMENTOS] webhook', orderId, error instanceof Error ? error.message : error)
    return { status: 500, resultado: 'erro_temporario' }
  }
}
