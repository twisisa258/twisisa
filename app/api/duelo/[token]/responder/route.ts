import { responderDuelo } from '@/lib/duelo'
import { identificarJogador } from '@/lib/duelo-jogador'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(pedido: Request, contexto: { params: Promise<{ token: string }> }) {
  const { token } = await contexto.params
  const jogador = await identificarJogador()
  if (!jogador) return Response.json({ error: 'Entra no duelo primeiro.' }, { status: 401 })
  const corpo = (await pedido.json().catch(() => null)) as { posicao?: unknown; opcaoId?: unknown } | null
  if (typeof corpo?.posicao !== 'number' || (corpo?.opcaoId !== null && typeof corpo?.opcaoId !== 'string')) return Response.json({ error: 'Resposta inválida.' }, { status: 400 })
  try {
    const resultado = await responderDuelo(token, jogador.chave, corpo.posicao, corpo.opcaoId as string | null)
    if (!resultado) return Response.json({ error: 'Não foi possível guardar a resposta.' }, { status: 409 })
    return Response.json(resultado)
  } catch (erro) {
    console.error('[DUELO] responder', erro)
    return Response.json({ error: 'Não foi possível guardar a resposta.' }, { status: 500 })
  }
}
