import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { criarDuelo } from '@/lib/duelo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST() {
  const sessao = await auth.api.getSession({ headers: await headers() })
  if (!sessao?.user) return Response.json({ error: 'Entra na tua conta.' }, { status: 401 })
  try {
    return Response.json({ token: await criarDuelo(sessao.user.id) })
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'POUCAS_QUESTOES') return Response.json({ error: 'Ainda não há questões suficientes para um duelo.' }, { status: 409 })
    console.error('[DUELO] criar', erro)
    return Response.json({ error: 'Não foi possível criar o duelo.' }, { status: 500 })
  }
}
