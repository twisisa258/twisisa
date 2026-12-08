import { pool } from '@/lib/db'

// Definições simples guardadas em app_settings (chave → JSON). Aqui: o grupo de WhatsApp dos alunos.

export { linkWhatsappValido } from '@/lib/whatsapp-link'
import { linkWhatsappValido } from '@/lib/whatsapp-link'

/** O link do grupo, ou null se a administração ainda não o definiu. */
export async function linkGrupoWhatsapp(): Promise<string | null> {
  const r = await pool.query(`SELECT value FROM app_settings WHERE key = 'whatsapp'`).catch(() => ({ rows: [] as { value: { link?: string } }[] }))
  const link = r.rows[0]?.value?.link
  return typeof link === 'string' && linkWhatsappValido(link) ? link : null
}

export async function guardarLinkWhatsapp(link: string): Promise<void> {
  if (!link) {
    await pool.query(`DELETE FROM app_settings WHERE key = 'whatsapp'`)
    return
  }
  await pool.query(`INSERT INTO app_settings (key, value, updated_at) VALUES ('whatsapp', $1::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [JSON.stringify({ link })])
}
