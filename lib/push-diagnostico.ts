import 'server-only'

import { pool } from '@/lib/db'

/** O essencial para perceber porque não chegam notificações. Nunca devolve valores de chaves. */
export async function diagnosticoPush() {
  const row = (
    await pool.query(
      `SELECT (SELECT count(*)::int FROM push_subscriptions) AS aparelhos,
              (SELECT max(last_ok_at) FROM push_subscriptions) AS ultimo_ok,
              (SELECT count(*)::int FROM push_log WHERE sent_at > now() - interval '24 hours') AS motor_24h`,
    )
  ).rows[0]
  return {
    chaves: Boolean(process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim()),
    segredoCron: Boolean(process.env.CRON_SECRET),
    aparelhos: row.aparelhos as number,
    ultimoOk: row.ultimo_ok as Date | null,
    motor24h: row.motor_24h as number,
  }
}
