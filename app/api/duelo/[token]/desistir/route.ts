import { desistirDuelo } from '@/lib/duelo'
import { identificarJogador } from '@/lib/duelo-jogador'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(_pedido: Request, contexto: { params: Promise<{ token: string }> }) {
  const { token } = await contexto.params
  const jogador = await identificarJogador()
  if (!jogador) return Response.json({ error: 'Sem sessão no duelo.' }, { status: 401 })
  const ok = await desistirDuelo(token, jogador.chave).catch(() => false)
  return Response.json({ ok })
}
