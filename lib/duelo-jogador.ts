import { randomUUID } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { primeiroNome, reivindicarConvidado } from '@/lib/duelo'

const COOKIE = 'tw_convidado'

export type Jogador = { chave: string; userId: string | null; nome: string; novoCookie: string | null }

/** Quem está a jogar: o utilizador com conta, ou um convidado identificado por um código no cookie (guardado só neste navegador). */
export async function identificarJogador(criarSeFalta = false): Promise<Jogador | null> {
  const sessao = await auth.api.getSession({ headers: await headers() })
  const guardado = (await cookies()).get(COOKIE)?.value
  if (sessao?.user) {
    // Quem jogou como convidado e depois entrou (ou criou conta) neste navegador fica com o duelo na sua conta.
    if (guardado && /^[A-Za-z0-9-]{16,64}$/.test(guardado)) await reivindicarConvidado(sessao.user.id, primeiroNome(sessao.user.name), `guest:${guardado}`).catch(() => 0)
    return { chave: sessao.user.id, userId: sessao.user.id, nome: primeiroNome(sessao.user.name), novoCookie: null }
  }
  if (guardado && /^[A-Za-z0-9-]{16,64}$/.test(guardado)) return { chave: `guest:${guardado}`, userId: null, nome: 'Convidado', novoCookie: null }
  if (!criarSeFalta) return null
  const codigo = randomUUID()
  return { chave: `guest:${codigo}`, userId: null, nome: 'Convidado', novoCookie: codigo }
}

export const opcoesCookie = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 7 }
export const NOME_COOKIE = COOKIE

/** Para páginas da conta (p. ex. «Os meus duelos»): junta os duelos jogados como convidado neste navegador. */
export async function juntarDuelosDeConvidado(userId: string, nome: string): Promise<void> {
  const guardado = (await cookies()).get(COOKIE)?.value
  if (guardado && /^[A-Za-z0-9-]{16,64}$/.test(guardado)) await reivindicarConvidado(userId, primeiroNome(nome), `guest:${guardado}`).catch(() => 0)
}
