// Regras do Modelo integrado (UEM). Puro: o servidor é que dá a hora e guarda o estado.
export const INTEGRADO = { precoMt: 150, tentativas: 2, duracaoMs: 3 * 60 * 60_000, pausaMs: 5 * 60_000 } as const

export type Relogio = { inicio: number; pausaInicio: number | null; pausaFim: number | null }

/** Tempo de pausa que não conta: no máximo 5 minutos, mesmo que o aluno demore mais. */
export function pausaDescontada(r: Relogio, agora: number) {
  if (r.pausaInicio === null) return 0
  return Math.min(INTEGRADO.pausaMs, Math.max(0, (r.pausaFim ?? agora) - r.pausaInicio))
}

/** Um só relógio para os dois exames. */
export function restanteMs(r: Relogio, agora: number) {
  return Math.max(0, INTEGRADO.duracaoMs - (agora - r.inicio - pausaDescontada(r, agora)))
}

export function emPausa(r: Relogio, agora: number) {
  return r.pausaInicio !== null && r.pausaFim === null && agora - r.pausaInicio < INTEGRADO.pausaMs
}

/** Só há uma pausa, e só enquanto houver tempo. */
export function podePausar(r: Relogio, agora: number) {
  return r.pausaInicio === null && restanteMs(r, agora) > 0
}

export type Acesso = { pro: boolean; compra: { validaAte: number; usadas: number } | null }

/** Pro entra sempre. A compra de 150 MT dá 2 tentativas, até ao exame. */
export function podeComecar({ pro, compra }: Acesso, agora: number) {
  if (pro) return true
  return compra !== null && agora <= compra.validaAte && compra.usadas < INTEGRADO.tentativas
}

/** Classificação de 0 a 20 pelos pesos do curso (somam 100). */
export function classificacao(exames: { nota: number; peso: number }[]) {
  if (exames.reduce((soma, e) => soma + e.peso, 0) !== 100) throw new Error('Os pesos do curso têm de somar 100.')
  return Math.round(exames.reduce((soma, e) => soma + e.nota * e.peso, 0) / 10) / 10
}
