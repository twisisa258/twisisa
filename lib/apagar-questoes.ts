import type { PoolClient } from 'pg'
import { pool } from '@/lib/db'

export { nomeComVariante } from '@/lib/variante-nome'

export type AlvoApagar = { subjectId: string; variante: string | null | 'todas' }

export type ResumoApagar = { total: number; publicadas: number; outras: number }

const filtro = (alvo: AlvoApagar) => (alvo.variante === 'todas' ? { sql: 'subject_id = $1', params: [alvo.subjectId] } : alvo.variante === null ? { sql: 'subject_id = $1 AND variant IS NULL', params: [alvo.subjectId] } : { sql: 'subject_id = $1 AND variant = $2', params: [alvo.subjectId, alvo.variante] })

/** Quantas questões seriam apagadas (para o aviso antes de confirmar). */
export async function resumoApagar(alvo: AlvoApagar): Promise<ResumoApagar> {
  const f = filtro(alvo)
  const r = await pool.query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'publicada')::int AS publicadas FROM questions WHERE ${f.sql}`, f.params)
  const total = r.rows[0].total as number
  const publicadas = r.rows[0].publicadas as number
  return { total, publicadas, outras: total - publicadas }
}

/**
 * Apaga mesmo as questões e tudo o que depende delas: opções, imagens, respostas em tentativas, estatísticas, reportes, lembretes
 * e duelos que as usaram. As tentativas dos alunos ficam com as restantes questões; as que ficam vazias são removidas.
 * Dentro de uma transação: ou apaga tudo, ou nada.
 */
export async function apagarQuestoes(client: PoolClient, alvo: AlvoApagar): Promise<number> {
  const f = filtro(alvo)
  const ids = (await client.query(`SELECT id FROM questions WHERE ${f.sql} FOR UPDATE`, f.params)).rows.map((r) => r.id as string)
  if (ids.length === 0) return 0

  const afetadas = (await client.query(`SELECT DISTINCT attempt_id FROM attempt_items WHERE question_id = ANY($1::text[])`, [ids])).rows.map((r) => r.attempt_id as string)
  await client.query(`DELETE FROM attempt_items WHERE question_id = ANY($1::text[])`, [ids])
  if (afetadas.length > 0) {
    await client.query(
      `UPDATE attempts a SET total = x.n, correct = x.c
       FROM (SELECT attempt_id, count(*)::int AS n, count(*) FILTER (WHERE is_correct)::int AS c FROM attempt_items WHERE attempt_id = ANY($1::text[]) GROUP BY attempt_id) x
       WHERE a.id = x.attempt_id`,
      [afetadas],
    )
    await client.query(`DELETE FROM attempts WHERE id = ANY($1::text[]) AND NOT EXISTS (SELECT 1 FROM attempt_items i WHERE i.attempt_id = attempts.id)`, [afetadas])
  }
  // Duelos que sorteariam estas questões deixam de poder ser mostrados.
  await client.query(`DELETE FROM duels WHERE question_ids && $1::text[]`, [ids])
  // Versões anteriores apontam para a questão seguinte: desligar antes de apagar.
  await client.query(`UPDATE questions SET previous_version_id = NULL WHERE previous_version_id = ANY($1::text[])`, [ids])
  await client.query(`DELETE FROM question_media_links WHERE question_id = ANY($1::text[])`, [ids])
  await client.query(`DELETE FROM question_options WHERE question_id = ANY($1::text[])`, [ids])
  await client.query(`DELETE FROM questions WHERE id = ANY($1::text[])`, [ids])
  return ids.length
}
