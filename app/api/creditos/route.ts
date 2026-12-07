import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { saldoCreditos } from '@/lib/creditos'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Saldo de créditos de hoje (para o indicador no cabeçalho e para os avisos de «créditos a acabar»).
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return Response.json({ error: 'Entra na tua conta.' }, { status: 401 })
  try {
    return Response.json({ saldo: await saldoCreditos(session.user.id) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[CREDITOS]', error)
    return Response.json({ error: 'Não foi possível ver os créditos.' }, { status: 500 })
  }
}
