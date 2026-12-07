import { PLANO } from './plano'
import { INTEGRADO } from './integrado-regras'

// Regras do negócio num só sítio (puro, sem base de dados): preços, créditos, dia de Maputo e contas de datas.
// Os valores vêm de PLANO e INTEGRADO para o preço nunca ficar escrito em dois sítios.

export const PRODUTOS = {
  pro: { id: 'pro', nome: PLANO.nome, precoMt: PLANO.precoMt, dias: PLANO.diasPeriodo },
  integrado: { id: 'integrado', nome: 'Passe Integrado', precoMt: INTEGRADO.precoMt, tentativas: INTEGRADO.tentativas },
} as const
export type ProdutoId = keyof typeof PRODUTOS
export const isProduto = (value: unknown): value is ProdutoId => value === 'pro' || value === 'integrado'

/** Créditos: renovam todos os dias às 00:00 de Maputo e não acumulam. Prática, Simulador, Integrado e Duelo nunca gastam créditos. */
export const CREDITOS = { gratisPorDia: 2000, proPorDia: 10000, dica: 50, jonas: 100 } as const

/** Maputo está em UTC+2 o ano todo (sem hora de verão). */
const FUSO_MS = 2 * 60 * 60_000
const DIA_MS = 24 * 60 * 60_000

/** Dia de Maputo («AAAA-MM-DD») a que pertence este instante. */
export function diaMaputo(agora: Date = new Date()): string {
  return new Date(agora.getTime() + FUSO_MS).toISOString().slice(0, 10)
}

/** Próxima meia-noite de Maputo (quando os créditos voltam). */
export function proximaRenovacao(agora: Date = new Date()): Date {
  const local = agora.getTime() + FUSO_MS
  return new Date(Math.floor(local / DIA_MS) * DIA_MS + DIA_MS - FUSO_MS)
}

export const creditosDoDia = (pro: boolean) => (pro ? CREDITOS.proPorDia : CREDITOS.gratisPorDia)
export const saldoDeCreditos = (pro: boolean, usados: number) => Math.max(0, creditosDoDia(pro) - Math.max(0, usados))

/** Fim do Pro depois de pagar: soma os dias ao fim atual se ainda vale (quem renova cedo não perde dias), senão conta a partir de agora. */
export function novoFimPro(fimAtual: Date | null | undefined, agora: Date, dias: number): Date {
  const base = fimAtual && fimAtual.getTime() > agora.getTime() ? fimAtual.getTime() : agora.getTime()
  return new Date(base + dias * DIA_MS)
}

/** Dias de reserva do Passe Integrado quando a instituição ainda não tem data de exame. */
export const PASSE_DIAS_SEM_DATA = 180

/** O Passe vale até ao fim do dia do exame real (hora de Maputo). Sem data, ou com data já passada, usa a reserva. */
export function passeValidoAte(dataExame: string | Date | null | undefined, agora: Date = new Date()): Date {
  if (dataExame) {
    const dia = typeof dataExame === 'string' ? dataExame.slice(0, 10) : dataExame.toISOString().slice(0, 10)
    if (/^\d{4}-\d{2}-\d{2}$/.test(dia)) {
      const fim = new Date(`${dia}T23:59:59.999+02:00`)
      if (!Number.isNaN(fim.getTime()) && fim.getTime() > agora.getTime()) return fim
    }
  }
  return new Date(agora.getTime() + PASSE_DIAS_SEM_DATA * DIA_MS)
}

/** Número de telemóvel de Moçambique: 9 dígitos a começar por 82 a 87 (tira +258, espaços e 00258). Senão, null. */
export function normalizarMsisdn(texto: string): string | null {
  let d = String(texto ?? '').replace(/\D/g, '')
  if (d.startsWith('00258')) d = d.slice(5)
  else if (d.startsWith('258') && d.length === 12) d = d.slice(3)
  return /^8[2-7]\d{7}$/.test(d) ? d : null
}
