// Nota estimada «se o exame fosse hoje»: média, por disciplina, da percentagem de respostas certas × 20.
// Só conta disciplinas com amostra suficiente e só aparece com um mínimo de respostas no total: sem inventar números.
export const META_OMISSAO = 14
export const MIN_POR_DISCIPLINA = 5
export const MIN_TOTAL = 20

export type SubjectLike = { id: string; name: string; answered: number; correct: number }
export type NotaEstimada = { nota: number; disciplinas: { id: string; name: string; nota: number }[]; falta: number | null }

const um = (valor: number) => Math.round(valor * 10) / 10

export function notaEstimada(subjects: SubjectLike[], meta: number = META_OMISSAO, limite = 2): NotaEstimada | null {
  const total = subjects.reduce((soma, item) => soma + item.answered, 0)
  if (total < MIN_TOTAL) return null
  const validas = subjects.filter((item) => item.answered >= MIN_POR_DISCIPLINA).map((item) => ({ id: item.id, name: item.name, nota: um((item.correct / item.answered) * 20) }))
  if (validas.length === 0) return null
  const nota = um(validas.reduce((soma, item) => soma + item.nota, 0) / validas.length)
  const falta = nota >= meta ? null : um(meta - nota)
  return { nota, disciplinas: validas.slice(0, limite), falta }
}

export function metaValida(valor: unknown): number | null {
  const n = typeof valor === 'number' ? valor : Number(valor)
  return Number.isInteger(n) && n >= 10 && n <= 20 ? n : null
}

export const virgula = (valor: number) => valor.toFixed(1).replace('.', ',')

export function diasAteExame(dataExame: string | null, agora: Date = new Date()): number | null {
  if (!dataExame || !/^\d{4}-\d{2}-\d{2}$/.test(dataExame)) return null
  const alvo = Date.parse(`${dataExame}T00:00:00+02:00`)
  const hoje = Date.parse(`${new Date(agora.getTime() + 2 * 3_600_000).toISOString().slice(0, 10)}T00:00:00+02:00`)
  const dias = Math.round((alvo - hoje) / 86_400_000)
  return dias >= 0 ? dias : null
}
