import { estadoDuelo } from '@/lib/duelo'
import { identificarJogador } from '@/lib/duelo-jogador'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_pedido: Request, contexto: { params: Promise<{ token: string }> }) {
  const { token } = await contexto.params
  const jogador = await identificarJogador()
  const estado = await estadoDuelo(token, jogador?.chave ?? null)
  if (!estado) return Response.json({ error: 'Este duelo não existe.' }, { status: 404 })
  return Response.json({ estado }, { headers: { 'Cache-Control': 'no-store' } })
}
