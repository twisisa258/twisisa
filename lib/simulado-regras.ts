// Regras do Simulador (prova completa). Puro.
/** `gratisPorSemana: null` = sem limite (decisão de negócio: o Simulador é livre para todos; só o Jonas e as dicas gastam créditos). */
export const SIMULADO: { questoes: number; duracaoSegundos: number; gratisPorSemana: number | null } = { questoes: 40, duracaoSegundos: 3 * 60 * 60, gratisPorSemana: null }

/** Sem limite por omissão. Se um dia houver limite grátis, define-se em `SIMULADO.gratisPorSemana`; o Pro nunca tem limite. */
export const podeFazerSimulado = (pro: boolean, feitosEm7Dias: number) => pro || SIMULADO.gratisPorSemana === null || feitosEm7Dias < SIMULADO.gratisPorSemana

export const relogioLongo = (segundos: number) => {
  const s = Math.max(0, Math.ceil(segundos))
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(s / 3600)}:${dois(Math.floor(s / 60) % 60)}:${dois(s % 60)}`
}
