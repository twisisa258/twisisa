import { notFound } from 'next/navigation'
import { DueloJogo } from '@/components/duelo/duelo-jogo'
import { estadoDuelo } from '@/lib/duelo'
import { identificarJogador } from '@/lib/duelo-jogador'

export const metadata = { title: 'Duelo | Twisisa', description: 'Um desafio de 10 questões entre dois amigos.', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function DueloPublico({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const jogador = await identificarJogador()
  const estado = await estadoDuelo(token, jogador?.chave ?? null)
  if (!estado) notFound()
  return <DueloJogo inicial={estado} token={token} logado={Boolean(jogador?.userId)} nomeInicial={jogador?.userId ? jogador.nome : ''} />
}
