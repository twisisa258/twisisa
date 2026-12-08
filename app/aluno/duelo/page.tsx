import Link from 'next/link'
import { Swords } from 'lucide-react'
import { StudentFeatureShell } from '@/components/student-feature-shell'
import { CriarDuelo } from '@/components/duelo/criar-duelo'
import { AMIGOS_PARA_PRO, atribuirPremiosDeConvite, DIAS_PRO_CONVITE, disciplinasParaDuelo, meusDuelos, progressoConvites } from '@/lib/duelo'
import { requireStudent } from '@/lib/require-student'

export const metadata = { title: 'Modo duelo | Twisisa', description: 'Desafia um amigo com as mesmas 10 questões. Quem não tem conta também joga.' }
export const dynamic = 'force-dynamic'

const ESTADOS = {
  a_jogar: { rotulo: 'A jogar', classe: 'bg-marca text-white' },
  espera: { rotulo: 'Sem adversário', classe: 'bg-marca-suave text-marca' },
  aguarda: { rotulo: 'À espera', classe: 'bg-marca-suave text-marca' },
  ganho: { rotulo: 'Ganho', classe: 'bg-marca-suave text-marca' },
  perdido: { rotulo: 'Perdido', classe: 'bg-superficie-2 text-texto-2' },
  empate: { rotulo: 'Empate', classe: 'bg-superficie-2 text-texto-2' },
  expirado: { rotulo: 'Expirou', classe: 'bg-superficie-2 text-texto-2' },
} as const

export default async function DueloPage() {
  const sessao = await requireStudent('/aluno/duelo')
  const userId = sessao.user.id
  const dias = await atribuirPremiosDeConvite(userId)
  const [duelos, disciplinas, convites] = await Promise.all([meusDuelos(userId).catch(() => []), disciplinasParaDuelo(userId).catch(() => []), progressoConvites(userId).catch(() => ({ contam: 0, faltam: AMIGOS_PARA_PRO }))])
  const naVolta = convites.contam % AMIGOS_PARA_PRO
  return (
    <StudentFeatureShell firstName={sessao.user.name.split(' ')[0]} eyebrow="Duelo" title="Modo duelo" hideTitle backHref="/aluno" backLabel="Voltar ao início">
      <div className="mx-auto flex max-w-[640px] flex-col gap-3">
        {dias > 0 && <div role="status" className="rounded-2xl bg-marca-suave p-3.5 text-[14px] font-semibold text-marca">Ganhaste {dias} dias de Pro pelos teus convites.</div>}
        <section className="rounded-3xl bg-gradient-to-br from-[#2f7260] via-[#1d4d41] to-[#0f2d25] p-5 text-white" aria-label="Desafiar">
          <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">Desafia um amigo</h1>
          <p className="mb-4 mt-1.5 text-[14px] text-white/80">Escolhe a disciplina e o tamanho. Quem não tem conta também joga.</p>
          <CriarDuelo disciplinas={disciplinas} />
        </section>
        <section className="sf p-4" aria-label="Convites">
          <div className="flex items-center justify-between gap-3"><b>{AMIGOS_PARA_PRO} amigos = {DIAS_PRO_CONVITE} dias de Pro</b><span className="rounded-full bg-marca-suave px-2.5 py-1 text-[12px] font-bold text-marca">{naVolta} de {AMIGOS_PARA_PRO}</span></div>
          <div className="my-2.5 flex gap-2" aria-hidden>{Array.from({ length: AMIGOS_PARA_PRO }, (_, k) => <i key={k} className={`h-2 flex-1 rounded-full ${k < naVolta ? 'bg-marca' : 'bg-superficie-2'}`} />)}</div>
          <p className="text-[13px] text-texto-2">Conta quando o amigo cria conta e responde a 10 questões. O Pro por convites vai até 30 dias de cada vez.</p>
        </section>
        <h2 className="mt-1 text-[15px] font-bold">Os teus duelos</h2>
        {duelos.length === 0 ? <p className="sf p-4 text-[14px] text-texto-2">Ainda não tens duelos. Convida um amigo para começar.</p> : (
          <ul className="sf divide-y divide-linha overflow-hidden">
            {duelos.map((d) => (
              <li key={d.token}>
                <Link href={`/duelo/${d.token}`} className="flex min-h-[60px] items-center gap-3 px-4 py-3 no-underline">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-suave text-marca"><Swords size={18} aria-hidden /></span>
                  <span className="min-w-0 flex-1"><b className="block text-[15px] text-texto">{d.contra ? `Contra ${d.contra}` : 'À espera de um amigo'}</b><span className="text-[12.5px] text-texto-2">{d.deles !== null ? `${d.minhas} a ${d.deles} (de ${d.total})` : `${d.total} questões`}</span></span>
                  <span className={`rounded-full px-3 py-1 text-[12px] font-bold ${ESTADOS[d.estado].classe}`}>{ESTADOS[d.estado].rotulo}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StudentFeatureShell>
  )
}
