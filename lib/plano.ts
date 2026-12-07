// O plano pago. Um só sítio para o preço, as operadoras e as contas de datas, usado na landing, em /planos e em /aluno/plano.
export const PLANO = { nome: 'Twisisa Pro', precoMt: 248, diasPeriodo: 30 } as const

// Meios de pagamento locais. Os prefixos são os dos números de cada operadora (84/85 Vodacom, 86/87 Movitel, 82/83 Tmcel).
export const OPERADORAS = [
  { id: 'mpesa', nome: 'M-Pesa', prefixos: ['84', '85'] },
  { id: 'emola', nome: 'e-Mola', prefixos: ['86', '87'] },
  { id: 'mkesh', nome: 'mKesh', prefixos: ['82', '83'] },
] as const

export type OperadoraId = (typeof OPERADORAS)[number]['id']

/** Estados da subscrição que contam como pagos. */
export const STATUS_ATIVOS: readonly string[] = ['active', 'trialing']

export type EstadoPlano = 'gratuito' | 'ativo' | 'terminado'

/** gratuito: nunca teve plano · ativo: pago e dentro do período · terminado: teve plano que já não vale. */
export function estadoDoPlano(status: string | null | undefined, fim?: Date | null, agora: Date = new Date()): EstadoPlano {
  if (!status) return 'gratuito'
  if (STATUS_ATIVOS.includes(status) && (!fim || fim.getTime() > agora.getTime())) return 'ativo'
  return 'terminado'
}

/** Só os 9 dígitos do número moçambicano: aceita espaços, +258 e 00258. */
export function soDigitos(texto: string): string {
  let digitos = texto.replace(/\D/g, '')
  if (digitos.startsWith('00258')) digitos = digitos.slice(5)
  else if (digitos.startsWith('258') && digitos.length > 9) digitos = digitos.slice(3)
  return digitos.slice(0, 9)
}

/** 84 000 0000 */
export function formatarNumero(digitos: string): string {
  const d = soDigitos(digitos)
  return d.slice(0, 2) + (d.length > 2 ? ` ${d.slice(2, 5)}` : '') + (d.length > 5 ? ` ${d.slice(5)}` : '')
}

export function operadoraDoNumero(numero: string): OperadoraId | null {
  const prefixo = soDigitos(numero).slice(0, 2)
  if (prefixo.length < 2) return null
  return OPERADORAS.find((operadora) => (operadora.prefixos as readonly string[]).includes(prefixo))?.id ?? null
}

export function operadoraPorId(id: string | null | undefined) {
  return OPERADORAS.find((operadora) => operadora.id === id) ?? null
}

/** Dias que faltam para o fim (arredonda para cima; 0 se já acabou; null sem data de fim). */
export function diasRestantes(fim: Date | null | undefined, agora: Date = new Date()): number | null {
  if (!fim) return null
  const ms = fim.getTime() - agora.getTime()
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000)
}

/** Parte do período mensal que ainda falta (0 a 1), para o anel. */
export function progressoDoPeriodo(dias: number): number {
  return Math.min(1, Math.max(0, dias / PLANO.diasPeriodo))
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function partes(data: Date) {
  const formato = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Maputo', day: '2-digit', month: '2-digit', year: 'numeric' })
  const valor = (tipo: string) => formato.formatToParts(data).find((parte) => parte.type === tipo)?.value ?? ''
  return { dia: valor('day'), mes: Number(valor('month')), ano: valor('year') }
}

/** 10/12/2026 (hora de Maputo) */
export function dataCurta(data: Date): string {
  const { dia, mes, ano } = partes(data)
  return `${dia}/${String(mes).padStart(2, '0')}/${ano}`
}

/** 10 dez 2026 */
export function dataLonga(data: Date): string {
  const { dia, mes, ano } = partes(data)
  return `${Number(dia)} ${MESES[mes - 1]} ${ano}`
}

/** nov 2026 */
export function mesAno(data: Date): string {
  const { mes, ano } = partes(data)
  return `${MESES[mes - 1]} ${ano}`
}

// ---- Oferta do primeiro mês, bloco do menu e eliminar conta ----

/** Liga-se com a variável PAGAMENTOS_ATIVOS=1 (e NETSHOP_API_KEY). Sem ela, nenhuma oferta aparece e nada se cobra. */
export const PAGAMENTO_ATIVO = process.env.PAGAMENTOS_ATIVOS === '1'
/** Primeiro mês: valor promocional antigo; escondido enquanto PAGAMENTO_ATIVO for false (por rever). */
export const PRECO_PROMO_MT = 60
export const DESCONTO_PROMO_PCT = 70
export const POUPA_PROMO_MT = PLANO.precoMt - PRECO_PROMO_MT

export type VarianteBloco = 'a' | 'b' | 'ativo'
/** O que o menu recebe do servidor (já só texto): a variante e, com Plus, a data de fim já formatada. */
export type BlocoMenu = { variante: VarianteBloco; ate?: string }

const DIA_MS = 86_400_000
const SEMANA_NOVA_DIAS = 7

/**
 * Bloco do topo do menu. Com Plus: «ativo». Sem Plus: A (cartão) na primeira semana da conta, B (faixa) depois.
 * Enquanto o pagamento não existir, quem não tem Plus não vê nada.
 */
export function varianteDoBloco({ plus, criadaEm, agora = new Date(), pagamentoAtivo = PAGAMENTO_ATIVO }: { plus: boolean; criadaEm: Date | number | string; agora?: Date; pagamentoAtivo?: boolean }): VarianteBloco | null {
  if (plus) return 'ativo'
  if (!pagamentoAtivo) return null
  const idade = agora.getTime() - new Date(criadaEm).getTime()
  return idade <= SEMANA_NOVA_DIAS * DIA_MS ? 'a' : 'b'
}

/** Cartão grande de oferta no painel: ao entrar, antes de qualquer atividade do dia. */
export function mostrarCartaoOferta({ plus, sugestoes, respondidasHoje, pagamentoAtivo = PAGAMENTO_ATIVO }: { plus: boolean; sugestoes: boolean; respondidasHoje: number; pagamentoAtivo?: boolean }): boolean {
  return pagamentoAtivo && !plus && sugestoes && respondidasHoje === 0
}

/** Faixa fina de oferta no painel (depois de fechar o cartão, ou quando já houve atividade hoje). */
export function mostrarFaixaOferta({ plus, sugestoes, pagamentoAtivo = PAGAMENTO_ATIVO }: { plus: boolean; sugestoes: boolean; pagamentoAtivo?: boolean }): boolean {
  return pagamentoAtivo && !plus && sugestoes
}

/** A frase que se escreve para confirmar a eliminação da conta. */
export const FRASE_ELIMINAR = 'eliminar minha conta'

/** Confere a frase sem ligar a maiúsculas nem a espaços a mais (mas tem de ser a frase toda). */
export function fraseConfere(texto: string): boolean {
  return texto.trim().replace(/\s+/g, ' ').toLowerCase() === FRASE_ELIMINAR
}
