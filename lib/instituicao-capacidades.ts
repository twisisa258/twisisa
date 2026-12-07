import { pool } from '@/lib/db'

// Capacidades da instituição do aluno, lidas da base de dados (editáveis na administração).
export async function capacidadesDaInstituicao(institutionId: string | null): Promise<{ integrado: boolean; dataExame: string | null }> {
  if (!institutionId) return { integrado: false, dataExame: null }
  try {
    const { rows } = await pool.query(`SELECT has_integrado, exam_date FROM institutions WHERE id = $1`, [institutionId])
    const linha = rows[0]
    return { integrado: Boolean(linha?.has_integrado), dataExame: linha?.exam_date ? new Date(linha.exam_date).toISOString().slice(0, 10) : null }
  } catch (error) {
    console.error('[INSTITUICAO] capacidades', error)
    return { integrado: false, dataExame: null }
  }
}
