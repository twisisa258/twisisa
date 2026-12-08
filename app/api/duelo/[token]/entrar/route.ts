import { cookies } from 'next/headers'
import { entrarNoDuelo } from '@/lib/duelo'
import { identificarJogador, NOME_COOKIE, opcoesCookie } from '@/lib/duelo-jogador'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MENSAGENS = { nao_existe: 'Este duelo não existe.', expirou: 'Este duelo já expirou.', cheio: 'Este duelo já tem dois jogadores. Se eras tu e saíste, sem conta não dá para retomar.', proprio: 'Este é o teu duelo. Envia o link a um amigo e aguarda.' } as const

export async function POST(pedido: Request, contexto: { params: Promise<{ token: string }> }) {
  const { token } = await contexto.params
  const corpo = (await pedido.json().catch(() => null)) as { nome?: unknown } | null
  const jogador = await identificarJogador(true)
  if (!jogador) return Response.json({ error: 'Não foi possível identificar o jogador.' }, { status: 400 })
  const nome = jogador.userId ? jogador.nome : typeof corpo?.nome === 'string' && corpo.nome.trim() ? corpo.nome.trim().slice(0, 40) : 'Convidado'
  try {
    const resultado = await entrarNoDuelo(token, jogador.chave, nome, jogador.userId)
    if (!resultado.ok) return Response.json({ error: MENSAGENS[resultado.motivo] }, { status: resultado.motivo === 'nao_existe' ? 404 : 409 })
    if (jogador.novoCookie) (await cookies()).set(NOME_COOKIE, jogador.novoCookie, opcoesCookie)
    return Response.json({ ok: true })
  } catch (erro) {
    console.error('[DUELO] entrar', erro)
    return Response.json({ error: 'Não foi possível entrar no duelo.' }, { status: 500 })
  }
}
