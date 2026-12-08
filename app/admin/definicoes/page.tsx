import { redirect } from 'next/navigation'
import { getAdminUser } from '@/lib/admin'
import { linkGrupoWhatsapp } from '@/lib/definicoes'
import { AdminPage, AdminPageHeader } from '@/components/admin/page-parts'
import { FeedbackForm } from '@/components/feedback-form'
import { saveWhatsapp } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Definições | Administração | Twisisa' }

export default async function AdminDefinicoesPage() {
  const admin = await getAdminUser()
  if (!admin) redirect('/admin')
  const link = await linkGrupoWhatsapp()
  return (
    <AdminPage>
      <AdminPageHeader title="Definições" description="Coisas que os alunos veem e que mudas sem nova versão." />
      <section className="max-w-xl rounded-2xl border border-[#dfe3d9] bg-white p-5">
        <h2 className="text-[15px] font-extrabold">Grupo de WhatsApp dos alunos</h2>
        <p className="mt-1 text-sm text-texto-2">Aparece no modal de boas-vindas, quando o aluno entra pela primeira vez. Sem link, o convite não aparece.</p>
        <FeedbackForm action={saveWhatsapp} successMessage="Guardado." className="mt-4">
          <label className="block text-sm font-medium">Link de convite
            <input name="link" type="url" defaultValue={link ?? ''} placeholder="https://chat.whatsapp.com/…" className="mt-1 w-full rounded-xl border border-[#dfe3d9] bg-white px-3 py-2.5 text-sm outline-none focus:border-marca focus:ring-2 focus:ring-marca/10" />
            <span className="mt-1 block text-xs font-normal text-texto-2">No WhatsApp: Grupo → Convidar via link → Copiar link. Deixa vazio para remover.</span>
          </label>
          <button type="submit" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-marca px-4 text-sm font-semibold text-white hover:bg-marca-escura">Guardar</button>
        </FeedbackForm>
        {link && <p className="mt-3 text-xs text-texto-2">Em uso: <a href={link} target="_blank" rel="noopener noreferrer" className="font-semibold text-marca underline">abrir o grupo</a></p>}
      </section>
    </AdminPage>
  )
}
