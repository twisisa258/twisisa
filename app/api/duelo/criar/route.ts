import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { criarDuelo } from '@/lib/duelo'
import { configValida } from '@/lib/duelo-regras'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(pedido: Request) {
  const sessao = await auth.api.getSession({ headers: await headers() })
  if (!sessao?.user) return Response.json({ error: 'Entra na tua conta.' }, { status: 401 })
  const config = configValida(await pedido.json().catch(() => ({})))
  if (!config) return Response.json({ error: 'Escolhe entre 5 e 40 questões (e, se quiseres, 10 a 180 segundos por questão).' }, { status: 400 })
  try {
    return Response.json({ token: await criarDuelo(sessao.user.id, config) })
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'POUCAS_QUESTOES') return Response.json({ error: 'Esta disciplina não tem questões suficientes. Escolhe menos questões ou outra disciplina.' }, { status: 409 })
    console.error('[DUELO] criar', erro)
    return Response.json({ error: 'Não foi possível criar o duelo.' }, { status: 500 })
  }
}
