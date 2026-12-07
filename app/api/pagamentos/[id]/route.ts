import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { estadoEncomenda } from '@/lib/pagamentos'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return json({ error: 'Entra na tua conta.' }, 401)
  const { id } = await context.params
  if (!/^ord_[0-9a-f-]{36}$/.test(id)) return json({ error: 'Pedido inválido.' }, 400)
  try {
    const encomenda = await estadoEncomenda(session.user.id, id)
    return encomenda ? json({ encomenda }) : json({ error: 'Pagamento não encontrado.' }, 404)
  } catch (error) {
    console.error('[PAGAMENTOS] estado', error)
    return json({ error: 'Não foi possível confirmar o pagamento agora.' }, 500)
  }
}
