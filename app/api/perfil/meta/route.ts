import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { metaValida } from '@/lib/nota-estimada'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Guarda a meta de nota (10 a 20) do aluno.
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return Response.json({ error: 'Entra na tua conta.' }, { status: 401 })
  const corpo = (await request.json().catch(() => null)) as { meta?: unknown } | null
  const meta = metaValida(corpo?.meta)
  if (meta === null) return Response.json({ error: 'A meta tem de estar entre 10 e 20.' }, { status: 400 })
  try {
    const resultado = await pool.query(`UPDATE student_profiles SET target_score = $2 WHERE user_id = $1`, [session.user.id, meta])
    if (resultado.rowCount === 0) return Response.json({ error: 'Escolhe primeiro o teu percurso.' }, { status: 409 })
    return Response.json({ meta })
  } catch (error) {
    console.error('[META]', error)
    return Response.json({ error: 'Não foi possível guardar a meta.' }, { status: 500 })
  }
}
