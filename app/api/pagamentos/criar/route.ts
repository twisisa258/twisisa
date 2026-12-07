import { headers } from 'next/headers'
import { AppError } from '@/lib/action-result'
import { auth } from '@/lib/auth'
import { criarEncomenda } from '@/lib/pagamentos'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

// Corpo: { produto: 'pro' | 'integrado', metodo: 'mpesa' | 'emola' | 'mkesh', numero: '84…' }
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return json({ error: 'Entra na tua conta.' }, 401)
  const body = (await request.json().catch(() => null)) as { produto?: unknown; metodo?: unknown; numero?: unknown } | null
  try {
    const encomenda = await criarEncomenda({ userId: session.user.id, produto: body?.produto, metodo: body?.metodo, numero: body?.numero })
    return json({ encomenda })
  } catch (error) {
    if (error instanceof AppError) return json({ error: error.message }, 400)
    console.error('[PAGAMENTOS] criar', error)
    return json({ error: 'Não foi possível iniciar o pagamento. Tenta outra vez.' }, 500)
  }
}
