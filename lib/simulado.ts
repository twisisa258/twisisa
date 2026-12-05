import { pool } from '@/lib/db'

/** Há uma prova a decorrer? Enquanto houver, não há dicas, Jonas nem outros treinos. */
export async function simuladoAberto(userId: string): Promise<string | null> {
  const row = (await pool.query(`SELECT id FROM attempts WHERE user_id = $1 AND mode = 'simulado' AND status = 'em_curso' AND ends_at > now() LIMIT 1`, [userId])).rows[0]
  return (row?.id as string | undefined) ?? null
}

export const AVISO_PROVA = 'Tens um Simulador a decorrer. Entrega-o primeiro.'
