import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'

export const runtime = 'nodejs'

export async function POST() {
  const sessao = await auth.api.getSession({ headers: await headers() })
  if (!sessao?.user) return Response.json({ ok: false }, { status: 401 })
  await pool.query(`UPDATE student_profiles SET boas_vindas_em = now() WHERE user_id = $1 AND boas_vindas_em IS NULL`, [sessao.user.id])
  return Response.json({ ok: true })
}
