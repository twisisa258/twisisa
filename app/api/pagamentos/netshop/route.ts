import { processarWebhook } from '@/lib/pagamentos'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Webhook do Netshop: configurar no painel do Netshop o endereço https://twisisa.site/api/pagamentos/netshop
// e o mesmo segredo em NETSHOP_WEBHOOK_SECRET. Lê o corpo BRUTO (a assinatura é calculada sobre ele).
export async function POST(request: Request) {
  const corpo = await request.text()
  const { status, resultado } = await processarWebhook(corpo, request.headers.get('x-netshop-signature'))
  return new Response(JSON.stringify({ ok: status === 200, resultado }), { status, headers: { 'Content-Type': 'application/json' } })
}
