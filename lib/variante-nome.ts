/** «Biologia» + «I» → «Biologia I». Sem variante, só o nome da disciplina. */
export const nomeComVariante = (disciplina: string, variante: string | null | undefined) => (variante ? `${disciplina} ${variante}` : disciplina)
