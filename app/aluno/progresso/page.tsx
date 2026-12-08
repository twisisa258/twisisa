import { BotaoPago } from '@/components/plano/botao-pago'
import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { ArrowRight, ClipboardCheck, Flame, Lock, Target, Zap } from 'lucide-react'
import { StudentFeatureShell } from '@/components/student-feature-shell'
import { GraficoSemanas } from '@/components/aluno/progresso/grafico-semanas'
import { db, pool } from '@/lib/db'
import { studentProfiles } from '@/lib/db/schema'
import { ehPro } from '@/lib/creditos'
import { getDesafios } from '@/lib/desafios'
import { META_OMISSAO, notaEstimada, virgula } from '@/lib/nota-estimada'
import { disciplinasDoAluno, notasPorSemana, temasMaisFracos } from '@/lib/progresso'
import { requireSimulatorScope } from '@/lib/simulator-scope'

export const metadata = { title: 'Progresso | Twisisa', description: 'A tua nota estimada, semana a semana, e onde perdes pontos.' }
export const dynamic = 'force-dynamic'

export default async function ProgressoPage() {
  const { scope, firstName } = await requireSimulatorScope({ next: '/aluno/progresso' })
  const userId = scope.userId
  const [perfil] = await db.select({ targetCourseId: studentProfiles.targetCourseId, dailyGoal: studentProfiles.dailyGoal }).from(studentProfiles).where(eq(studentProfiles.userId, userId)).limit(1)
  const metaLinha = await pool.query(`SELECT target_score FROM student_profiles WHERE user_id = $1`, [userId]).then((r) => r.rows[0]?.target_score as number | null | undefined, () => null)
  const meta = metaLinha ?? META_OMISSAO
  const [semanas, disciplinas, pro, desafios] = await Promise.all([
    notasPorSemana(userId).catch(() => []),
    disciplinasDoAluno(userId).catch(() => []),
    ehPro(userId).catch(() => false),
    getDesafios({ scope, targetCourseId: perfil?.targetCourseId ?? null, dailyGoal: perfil?.dailyGoal ?? null }).catch(() => null),
  ])
  const nota = notaEstimada(disciplinas, meta, 99)
  const fracos = pro ? await temasMaisFracos(userId) : []
  const validas = semanas.filter((s) => s.nota !== null)
  const subida = validas.length >= 2 ? Math.round(((validas[validas.length - 1].nota as number) - (validas[validas.length - 2].nota as number)) * 10) / 10 : null
  const totalAcerto = disciplinas.reduce((s, d) => s + d.answered, 0)
  const acertos = totalAcerto > 0 ? Math.round((disciplinas.reduce((s, d) => s + d.correct, 0) / totalAcerto) * 100) : null
  const fraca = nota ? [...nota.disciplinas].sort((a, b) => a.nota - b.nota)[0] : null

  return (
    <StudentFeatureShell firstName={firstName} eyebrow="Progresso" title="Progresso" hideTitle hideBackLink>
      <div className="mx-auto flex max-w-[640px] flex-col gap-3">
        <section className="sf p-4" aria-label="Nota estimada">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-texto-2">Nota estimada</span>
            {subida !== null && subida !== 0 && <span className="rounded-full bg-marca-suave px-2.5 py-1 text-[12px] font-bold text-marca">{subida > 0 ? '+' : ''}{virgula(subida)} esta semana</span>}
          </div>
          <p className="mt-0.5 text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-marca">{nota ? virgula(nota.nota) : '—'}<small className="text-[14px] font-semibold text-texto-2"> /20</small></p>
          {nota ? <GraficoSemanas semanas={semanas} meta={meta} /> : <p className="my-4 text-[13px] leading-5 text-texto-2">A tua nota estimada aparece depois de 20 questões respondidas. Faz uma prática para começar.</p>}
          <div className="mt-2 flex gap-2">
            <Link href="/aluno/simulador?m=simulado" className="btn btn-primario flex-1"><ClipboardCheck size={16} aria-hidden /> Fazer simulado</Link>
            <Link href="/aluno/desafios" className="btn btn-s">Detalhes <ArrowRight size={14} aria-hidden /></Link>
          </div>
        </section>

        <div className="flex overflow-hidden rounded-2xl border border-linha bg-superficie" aria-label="Resumo">
          {[
            { icon: Flame, valor: desafios ? `${desafios.streak.current} ${desafios.streak.current === 1 ? 'dia' : 'dias'}` : '—', nome: 'Sequência' },
            { icon: Target, valor: acertos !== null ? `${acertos}%` : '—', nome: 'Acertos' },
            { icon: Zap, valor: String(totalAcerto), nome: 'Respondidas' },
          ].map(({ icon: Icon, valor, nome }, i) => (
            <div key={nome} className={`flex min-h-[52px] flex-1 items-center gap-2 p-2.5 ${i > 0 ? 'border-l border-linha' : ''}`}>
              <Icon size={18} className="shrink-0 text-marca" aria-hidden />
              <span><b className="block text-[14px] leading-4">{valor}</b><em className="text-[11px] not-italic text-texto-2">{nome}</em></span>
            </div>
          ))}
        </div>

        {nota && (
          <section className="sf p-4" aria-label="Por disciplina">
            <div className="flex items-center justify-between"><b>Por disciplina</b><span className="text-[12px] text-texto-2">pelas tuas respostas</span></div>
            <div className="mt-2.5 grid gap-2.5">
              {nota.disciplinas.map((d) => (
                <div key={d.id}>
                  <div className="flex items-center justify-between text-[14px]"><span>{d.name}{fraca?.id === d.id && nota.disciplinas.length > 1 && <span className="ml-1.5 rounded-full bg-marca-suave px-2 py-0.5 text-[11px] font-bold text-marca">Mais fraca</span>}</span><b>{virgula(d.nota)}</b></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-md bg-superficie-2"><div className="h-full rounded-md bg-marca" style={{ width: `${Math.max(4, (d.nota / 20) * 100)}%` }} /></div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="sf relative overflow-hidden p-4" aria-label="Temas mais fracos">
          <div className="flex items-center justify-between"><b>Temas mais fracos</b>{pro && <Link href="/aluno/estudo" className="text-[13px] font-bold text-marca no-underline">Treinar temas</Link>}</div>
          <div className={`mt-2.5 grid gap-2.5 ${pro ? '' : 'select-none opacity-40 blur-[3px]'}`} aria-hidden={!pro}>
            {(pro && fracos.length > 0 ? fracos : [{ nome: 'Tema 1', acerto: 41 }, { nome: 'Tema 2', acerto: 52 }, { nome: 'Tema 3', acerto: 58 }] as { nome: string; acerto: number }[]).map((t) => (
              <div key={t.nome} className="flex items-center"><span className="flex-1">{t.nome}</span><b>{t.acerto}%</b></div>
            ))}
          </div>
          {pro && fracos.length === 0 && <p className="mt-2 text-[12px] text-texto-2">Ainda sem respostas suficientes por tema.</p>}
          {!pro && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-white/55 p-4 text-center">
              <Lock size={18} className="text-marca" aria-hidden />
              <b>Detalhe por tema</b>
              <span className="text-[12.5px] text-texto-2">Vê onde perdes pontos, tema a tema.</span>
              <BotaoPago className="btn btn-primario mt-1">Ver o Pro</BotaoPago>
            </div>
          )}
        </section>
      </div>
    </StudentFeatureShell>
  )
}
