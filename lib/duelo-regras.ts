// Regras do Duelo sem acesso à base de dados (usadas também no navegador).
export const MIN_QUESTOES = 5
export const MAX_QUESTOES = 40
export const PADRAO_QUESTOES = 10
export const CONTAGEM_MS = 5000
export const AMIGOS_PARA_PRO = 3
export const DIAS_PRO_CONVITE = 7
export const TETO_DIAS_PRO = 30

export type ModoDuelo = 'tempo_real' | 'assincrono'
export type ConfigDuelo = { disciplinaId: string | null; total: number; modo: ModoDuelo; segundos: number | null }
export type DisciplinaOpcao = { id: string; nome: string; questoes: number }

export function configValida(entrada: unknown): ConfigDuelo | null {
  const e = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>
  const total = e.total === undefined ? PADRAO_QUESTOES : Number(e.total)
  if (!Number.isInteger(total) || total < MIN_QUESTOES || total > MAX_QUESTOES) return null
  const modo = e.modo === 'assincrono' ? 'assincrono' : 'tempo_real'
  const segundos = e.segundos === null || e.segundos === undefined || e.segundos === 0 ? null : Number(e.segundos)
  if (segundos !== null && (!Number.isInteger(segundos) || segundos < 10 || segundos > 180)) return null
  const disciplinaId = typeof e.disciplinaId === 'string' && e.disciplinaId ? e.disciplinaId.slice(0, 80) : null
  return { disciplinaId, total, modo, segundos }
}

