import Link from 'next/link'
import { Layers, Lock } from 'lucide-react'
import { StudentFeatureShell } from '@/components/student-feature-shell'
import { CartaoPro } from '@/components/plano/cartao-pro'
import { ehPro } from '@/lib/creditos'
import { temasMaisFracos } from '@/lib/progresso'
import { requireStudent } from '@/lib/require-student'

export const metadata = { title: 'Estudo temático | Twisisa', description: 'Treina pelos temas onde perdes mais pontos.' }
export const dynamic = 'force-dynamic'

export default async function EstudoPage() {
  const session = await requireStudent('/aluno/estudo')
  const pro = await ehPro(session.user.id).catch(() => false)
  const temas = pro ? await temasMaisFracos(session.user.id, 12) : []
  return (
    <StudentFeatureShell firstName={session.user.name.split(' ')[0]} eyebrow="Estudo" title="Estudo temático" hideTitle backHref="/aluno/progresso" backLabel="Voltar ao progresso">
      <div className="mx-auto flex max-w-[640px] flex-col gap-3">
        <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">Estudo temático</h1>
        <p className="text-[14px] text-texto-2">Treina pelos temas onde perdes mais pontos.</p>
        {!pro ? (
          <CartaoPro titulo="O estudo temático é do Pro" texto="Vê onde perdes pontos, tema a tema, e treina só esses temas." />
        ) : temas.length === 0 ? (
          <div className="sf p-4 text-[14px] text-texto-2"><Lock size={16} className="mr-1.5 inline text-marca" aria-hidden />Ainda não há respostas suficientes por tema. Faz algumas práticas e volta aqui: precisamos de pelo menos 5 respostas em cada tema.</div>
        ) : (
          <ul className="sf divide-y divide-linha overflow-hidden">
            {temas.map((t) => (
              <li key={t.temaId}>
                <Link href={`/aluno/simulador?m=pratica&d=${encodeURIComponent(t.disciplinaId)}&t=${encodeURIComponent(t.temaId)}`} className="flex min-h-[64px] items-center gap-3 px-4 py-3 no-underline">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-suave text-marca"><Layers size={18} aria-hidden /></span>
                  <span className="min-w-0 flex-1"><b className="block text-[15px] text-texto">{t.nome}</b><span className="text-[12.5px] text-texto-2">{t.disciplina} · acertos {t.acerto}%</span></span>
                  <span className="rounded-full bg-marca-suave px-3 py-1 text-[12px] font-bold text-marca">Treinar</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StudentFeatureShell>
  )
}
