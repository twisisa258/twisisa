import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TIPOS = ['erro', 'ideia', 'elogio', 'outro']
const LIMITE_POR_DIA = 5

// Recebe feedback do aluno (máx. 5 por dia, para não haver abuso).
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return Response.json({ error: 'Entra na tua conta.' }, { status: 401 })
  const corpo = (await request.json().catch(() => null)) as { tipo?: unknown; mensagem?: unknown; pagina?: unknown } | null
  const tipo = typeof corpo?.tipo === 'string' && TIPOS.includes(corpo.tipo) ? corpo.tipo : 'outro'
  const mensagem = typeof corpo?.mensagem === 'string' ? corpo.mensagem.trim() : ''
  const pagina = typeof corpo?.pagina === 'string' ? corpo.pagina.slice(0, 200) : null
  if (mensagem.length < 5) return Response.json({ error: 'Escreve pelo menos 5 letras.' }, { status: 400 })
  if (mensagem.length > 2000) return Response.json({ error: 'A mensagem é longa demais (máximo 2000 letras).' }, { status: 400 })
  try {
    const { rows } = await pool.query(`SELECT count(*)::int AS n FROM feedback WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [session.user.id])
    if ((rows[0]?.n ?? 0) >= LIMITE_POR_DIA) return Response.json({ error: 'Já enviaste vários avisos hoje. Tenta amanhã.' }, { status: 429 })
    await pool.query(`INSERT INTO feedback (id, user_id, tipo, mensagem, pagina) VALUES ($1, $2, $3, $4, $5)`, [randomUUID(), session.user.id, tipo, mensagem, pagina])
    return Response.json({ ok: true })
  } catch (error) {
    console.error('[FEEDBACK]', error)
    return Response.json({ error: 'Não foi possível enviar. Tenta outra vez.' }, { status: 500 })
  }
}
