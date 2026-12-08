'use server'

import { revalidatePath } from 'next/cache'
import { getAdminUser } from '@/lib/admin'
import { logAdminAction } from '@/lib/admin-audit'
import { AppError, runAction, type ActionResult } from '@/lib/action-result'
import { guardarLinkWhatsapp, linkWhatsappValido } from '@/lib/definicoes'

export async function saveWhatsapp(formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await getAdminUser()
    if (!admin) throw new AppError('Acesso reservado à administração.')
    const link = String(formData.get('link') ?? '').trim()
    if (link && !linkWhatsappValido(link)) throw new AppError('Usa o link do grupo, por exemplo https://chat.whatsapp.com/…')
    await guardarLinkWhatsapp(link)
    await logAdminAction(admin, 'settings.whatsapp', 'settings', 'whatsapp', { definido: Boolean(link) })
    revalidatePath('/admin/definicoes')
    revalidatePath('/aluno')
    return link ? 'Link do grupo guardado.' : 'Link do grupo removido.'
  }, 'Não foi possível guardar. Tenta outra vez.')
}
