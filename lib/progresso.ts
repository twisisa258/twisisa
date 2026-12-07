import { pool } from '@/lib/db'
import { notaEstimada, type NotaEstimada, type SubjectLike } from '@/lib/nota-estimada'

// Dados do ecrã Progresso: nota por semana (últimas 6), disciplinas e temas mais fracos. Tudo vem das respostas (attempt_items).
export type SemanaNota = { rotulo: string; nota: number | null }
export type TemaFraco = { nome: string; acerto: number; temaId: string; disciplinaId: string; disciplina: string }

export async function notasPorSemana(userId: string): Promise<SemanaNota[]> {
  const { rows } = await pool.query(
    `SELECT date_trunc('week', i.answered_at AT TIME ZONE 'Africa/Maputo')::date AS semana,
            count(*)::int AS respondidas, count(*) FILTER (WHERE i.is_correct)::int AS certas
     FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id
     WHERE a.user_id = $1 AND i.answered_at IS NOT NULL AND i.is_correct IS NOT NULL
       AND i.answered_at >= (now() - interval '6 weeks')
     GROUP BY 1 ORDER BY 1`,
    [userId],
  )
  const porSemana = new Map<string, { n: number; c: number }>(rows.map((r) => [new Date(r.semana).toISOString().slice(0, 10), { n: r.respondidas as number, c: r.certas as number }]))
  const hoje = new Date(Date.now() + 2 * 3_600_000)
  const dia = (hoje.getUTCDay() + 6) % 7
  const segunda = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate() - dia)
  return Array.from({ length: 6 }, (_, k) => {
    const chave = new Date(segunda - (5 - k) * 7 * 86_400_000).toISOString().slice(0, 10)
    const linha = porSemana.get(chave)
    return { rotulo: `S${k + 1}`, nota: linha && linha.n >= 5 ? Math.round((linha.c / linha.n) * 200) / 10 : null }
  })
}

export async function disciplinasDoAluno(userId: string): Promise<SubjectLike[]> {
  const { rows } = await pool.query(
    `SELECT s.id, s.name, count(*) FILTER (WHERE i.is_correct IS NOT NULL)::int AS answered, count(*) FILTER (WHERE i.is_correct)::int AS correct
     FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id JOIN questions q ON q.id = i.question_id JOIN library_subjects s ON s.id = q.subject_id
     WHERE a.user_id = $1 GROUP BY s.id, s.name HAVING count(*) FILTER (WHERE i.is_correct IS NOT NULL) > 0 ORDER BY s.name`,
    [userId],
  )
  return rows.map((r) => ({ id: r.id as string, name: r.name as string, answered: r.answered, correct: r.correct }))
}

export async function temasMaisFracos(userId: string, limite = 3): Promise<TemaFraco[]> {
  try {
    const { rows } = await pool.query(
      `SELECT t.id AS tema_id, t.name, s.id AS disc_id, s.name AS disc_name, round(100.0 * count(*) FILTER (WHERE i.is_correct) / count(*))::int AS acerto
       FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id JOIN questions q ON q.id = i.question_id JOIN topics t ON t.id = q.topic_id JOIN library_subjects s ON s.id = q.subject_id
       WHERE a.user_id = $1 AND i.is_correct IS NOT NULL GROUP BY t.id, t.name, s.id, s.name HAVING count(*) >= 5 ORDER BY acerto ASC LIMIT $2`,
      [userId, limite],
    )
    return rows.map((r) => ({ nome: r.name as string, acerto: r.acerto as number, temaId: r.tema_id as string, disciplinaId: r.disc_id as string, disciplina: r.disc_name as string }))
  } catch (error) {
    console.error('[PROGRESSO] temas', error)
    return []
  }
}

export type Resumo = { nota: NotaEstimada | null }
export const resumoNota = (subjects: SubjectLike[], meta: number): NotaEstimada | null => notaEstimada(subjects, meta, 99)
