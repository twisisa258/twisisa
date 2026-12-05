// Regras do Simulador (prova completa). Puro.
export const SIMULADO = { questoes: 40, duracaoSegundos: 3 * 60 * 60, gratisPorSemana: 1 } as const

/** Grátis: 1 prova nos últimos 7 dias. Pro: sem limite. */
export const podeFazerSimulado = (pro: boolean, feitosEm7Dias: number) => pro || feitosEm7Dias < SIMULADO.gratisPorSemana

export const relogioLongo = (segundos: number) => {
  const s = Math.max(0, Math.ceil(segundos))
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(s / 3600)}:${dois(Math.floor(s / 60) % 60)}:${dois(s % 60)}`
}
