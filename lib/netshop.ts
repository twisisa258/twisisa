import { createHmac, timingSafeEqual } from 'node:crypto'

// Cliente do Netshop (só servidor). Variáveis:
//   NETSHOP_API_KEY            chave da API (obrigatória)
//   NETSHOP_WEBHOOK_SECRET     segredo do webhook (obrigatório para receber avisos)
//   NETSHOP_BASE_URL           por omissão https://www.netshop.co.mz/api/v1
//   NETSHOP_AUTH_HEADER        cabeçalho da chave; por omissão «Authorization»
//   NETSHOP_AUTH_PREFIX        prefixo da chave; por omissão «Bearer » (pôr vazio se a chave vai sozinha)
//   NETSHOP_AMOUNT_UNIT        «mt» (por omissão) ou «centavos»
// NÃO VERIFICADO contra o serviço real: o formato de autenticação, os nomes dos campos da resposta e a unidade do valor.
// Por isso a leitura das respostas é tolerante e, em qualquer dúvida, o pedido fica «em revisão» em vez de dar acesso.

export type MetodoNetshop = 'mpesa' | 'emola' | 'mkesh' | 'card'
export type EstadoCobranca = 'paid' | 'pending' | 'failed' | 'unknown'
export type Cobranca = { id: string; estado: EstadoCobranca; valorMt: number | null; referencia: string | null; urlPagamento: string | null }

const baseUrl = () => (process.env.NETSHOP_BASE_URL ?? 'https://www.netshop.co.mz/api/v1').replace(/\/+$/, '')
export const netshopConfigurado = () => Boolean(process.env.NETSHOP_API_KEY)

export class NetshopError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

const unidadeCentavos = () => (process.env.NETSHOP_AMOUNT_UNIT ?? 'mt').toLowerCase() === 'centavos'
export const valorParaNetshop = (valorMt: number) => (unidadeCentavos() ? Math.round(valorMt * 100) : valorMt)
export const valorDoNetshop = (valor: number) => (unidadeCentavos() ? valor / 100 : valor)

function cabecalhos(): Record<string, string> {
  const chave = process.env.NETSHOP_API_KEY
  if (!chave) throw new NetshopError('Os pagamentos ainda não estão configurados.')
  const nome = process.env.NETSHOP_AUTH_HEADER ?? 'Authorization'
  const prefixo = process.env.NETSHOP_AUTH_PREFIX ?? 'Bearer '
  return { [nome]: `${prefixo}${chave}`, 'Content-Type': 'application/json', Accept: 'application/json' }
}

const texto = (valor: unknown): string | null => (typeof valor === 'string' && valor ? valor : typeof valor === 'number' ? String(valor) : null)
const objeto = (valor: unknown): Record<string, unknown> | null => (valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Record<string, unknown>) : null)

export function estadoDoTexto(valor: unknown): EstadoCobranca {
  const s = String(valor ?? '').toLowerCase()
  if (['paid', 'succeeded', 'success', 'completed'].includes(s)) return 'paid'
  if (['pending', 'processing', 'created', 'awaiting_payment'].includes(s)) return 'pending'
  if (['failed', 'cancelled', 'canceled', 'expired', 'declined', 'rejected'].includes(s)) return 'failed'
  return 'unknown'
}

/** Lê uma cobrança de uma resposta ou de um aviso, com ou sem o envelope «data». Devolve null se não houver identificador. */
export function lerCobranca(json: unknown): Cobranca | null {
  const raiz = objeto(json)
  if (!raiz) return null
  const dados = objeto(raiz.data) ?? raiz
  const interno = objeto(dados.charge) ?? dados
  const id = texto(interno.id) ?? texto(interno.charge_id)
  if (!id) return null
  const valor = typeof interno.amount === 'number' ? interno.amount : Number.parseFloat(String(interno.amount ?? ''))
  return {
    id,
    estado: estadoDoTexto(interno.status),
    valorMt: Number.isFinite(valor) ? valorDoNetshop(valor) : null,
    referencia: texto(interno.reference),
    urlPagamento: texto(interno.checkout_url) ?? texto(interno.payment_url) ?? texto(interno.redirect_url) ?? texto(interno.url),
  }
}

async function pedir(caminho: string, init: RequestInit): Promise<unknown> {
  let resposta: Response
  try {
    resposta = await fetch(`${baseUrl()}${caminho}`, { ...init, headers: { ...cabecalhos(), ...(init.headers ?? {}) }, signal: AbortSignal.timeout(20_000), cache: 'no-store' })
  } catch (error) {
    if (error instanceof NetshopError) throw error
    throw new NetshopError('Não foi possível ligar ao serviço de pagamentos. Tenta outra vez.')
  }
  const corpo = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const mensagem = objeto(corpo) ? texto(objeto(corpo)!.message) ?? texto(objeto(objeto(corpo)!.error)?.message) : null
    console.error('[NETSHOP]', resposta.status, mensagem ?? '')
    throw new NetshopError(mensagem ?? 'O serviço de pagamentos recusou o pedido.', resposta.status)
  }
  return corpo
}

export async function criarCobranca(dados: { valorMt: number; metodo: MetodoNetshop; msisdn: string | null; referencia: string; descricao: string; returnUrl?: string }): Promise<Cobranca> {
  const corpo = await pedir('/charges', {
    method: 'POST',
    body: JSON.stringify({
      amount: valorParaNetshop(dados.valorMt),
      currency: 'MZN',
      method: dados.metodo,
      ...(dados.msisdn ? { msisdn: `258${dados.msisdn}` } : {}),
      reference: dados.referencia,
      description: dados.descricao,
      metadata: { reference: dados.referencia },
      ...(dados.returnUrl ? { return_url: dados.returnUrl } : {}),
    }),
  })
  const cobranca = lerCobranca(corpo)
  if (!cobranca) throw new NetshopError('Resposta inesperada do serviço de pagamentos.')
  return cobranca
}

/** A fonte da verdade: o estado confirma-se sempre aqui, nunca só pelo que chega num aviso. */
export async function obterCobranca(id: string): Promise<Cobranca> {
  const cobranca = lerCobranca(await pedir(`/charges/${encodeURIComponent(id)}`, { method: 'GET' }))
  if (!cobranca) throw new NetshopError('Resposta inesperada do serviço de pagamentos.')
  return cobranca
}

/** HMAC-SHA256 do corpo bruto com o segredo do webhook, comparado em tempo constante. Aceita «sha256=» antes do valor. */
export function assinaturaValida(corpoBruto: string, cabecalho: string | null | undefined, segredo: string | undefined): boolean {
  if (!segredo || !cabecalho) return false
  const recebida = cabecalho.trim().replace(/^sha256=/i, '').toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(recebida)) return false
  const esperada = createHmac('sha256', segredo).update(corpoBruto).digest('hex')
  return timingSafeEqual(Buffer.from(recebida, 'hex'), Buffer.from(esperada, 'hex'))
}
