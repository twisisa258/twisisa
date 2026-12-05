import Link from 'next/link'
import { ClipboardCheck, History } from 'lucide-react'
import { getVisibleModules, type ModuleKey } from '@/lib/exam-modules'
import { listStudentInstitutions } from '@/lib/institutions'
import { trackLabel } from '@/lib/percurso'
import { getActiveTopic, getSimulatorHub, getVariants } from '@/lib/simulator'
import { requireSimulatorScope } from '@/lib/simulator-scope'
import { getSimPrefs } from '@/lib/simulator-prefs-server'
import { sessionSize } from '@/lib/simulator-prefs'
import { SIMULADO } from '@/lib/simulado-regras'
import { ATTEMPT_MODES, MODE_META, ROUND_SIZE, isAttemptMode, type AttemptMode } from '@/lib/simulator-shared'
import { StudentFeatureShell } from '@/components/student-feature-shell'
import { EmptyState } from '@/components/states/empty-state'
import { SimHeader } from '@/components/simulador/sim-header'
import { SimTabs } from '@/components/simulador/sim-tabs'
import { SubjectChoice } from '@/components/simulador/subject-choice'
import { getStudentSubjectIds } from '@/lib/combinacoes'
import { ModeTiles } from '@/components/simulador/mode-tiles'
import { PercursoCard } from '@/components/simulador/percurso-card'
import { SimCrumbs } from '@/components/simulador/sim-crumbs'
import { MODO_UI } from '@/components/simulador/modos'
import { iconeDaDisciplina } from '@/components/simulador/subject-icon'
import { ErrorState } from '@/components/states/error-state'
import { StartCard } from '@/components/simulador/start-actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Simulador | Twisisa', description: 'Escolhe o modo, a disciplina e treina com questões de exames.' }

const MODE_BY_MODULE: Partial<Record<ModuleKey, AttemptMode>> = { pratica: 'pratica', 'modo-rapido': 'rapido', 'revisar-erros': 'revisao', simulados: 'simulado' }
const count = (n: number) => `${n} ${n === 1 ? 'questão' : 'questões'}`

export default async function SimuladorPage({ searchParams }: { searchParams: Promise<{ d?: string; m?: string; t?: string }> }) {
  const { scope, firstName } = await requireSimulatorScope()
  const { d, m, t } = await searchParams
  const { track, institutionId } = scope
  const prefs = await getSimPrefs()

  let modules: Awaited<ReturnType<typeof getVisibleModules>> = []
  let hub: Awaited<ReturnType<typeof getSimulatorHub>> | null = null
  let institutionName: string | null = null
  let instituicoes: string[] = []
  let failed = false
  try {
    ;[modules, hub] = await Promise.all([getVisibleModules(track), getSimulatorHub(scope)])
    if (track === 'admissao') {
      const lista = await listStudentInstitutions()
      institutionName = lista.find((item) => item.id === institutionId)?.shortName ?? null
      instituicoes = lista.map((item) => item.shortName).filter((nome) => nome === 'UEM' || nome === 'UP')
    }
  } catch (error) {
    failed = true
    console.error('[SIMULADOR]', error)
  }

  const context = track === 'admissao' ? (institutionName ? `Admissão · ${institutionName}` : 'Admissão') : trackLabel(track)
  const enabled = modules.flatMap((item) => (item.status === 'active' && MODE_BY_MODULE[item.key] ? [MODE_BY_MODULE[item.key]!] : []))
  // Sem modo escolhido mostram-se os modos. Ligações antigas só com a disciplina (?d=) assumem o primeiro modo.
  const mode: AttemptMode | null = isAttemptMode(m) && enabled.includes(m) ? m : d ? (enabled[0] ?? null) : null

  // Quem escolheu curso e combinação vê só as duas disciplinas das suas provas.
  const allowed = await getStudentSubjectIds(scope.userId).catch(() => null)
  const subjects = (hub?.subjects ?? []).filter((item) => !allowed || allowed.includes(item.id))
  const total = subjects.reduce((sum, item) => sum + item.count, 0)
  const chosen = subjects.find((item) => item.id === d) ?? (subjects.length === 1 ? subjects[0] : null)
  const size = mode ? sessionSize(mode, prefs, ROUND_SIZE) : ROUND_SIZE
  const catalog = mode && chosen && hub && mode !== 'revisao' ? await getVariants(scope, chosen.id) : null
  const named = catalog?.variants ?? []
  // ?t= abre a prática já filtrada pelo tema (ligação «Praticar este tema» dos artigos do blog).
  const topic = t && chosen && mode && mode !== 'revisao' && mode !== 'simulado' ? await getActiveTopic(t, chosen.id).catch(() => null) : null
  const open = hub?.open.find((item) => enabled.includes(item.mode))

  const ui = mode ? MODO_UI[mode] : null
  const modeMeta = mode ? MODE_META[mode] : null

  return (
    <StudentFeatureShell firstName={firstName} eyebrow="Simulador" title="Simulador" hideTitle hideBackLink>
      <div className="max-w-[640px] space-y-6">
        <SimHeader context={context ?? undefined} />
        <SimTabs active="principal" />

        {failed || !hub ? (
          <ErrorState title="Não foi possível carregar o Simulador" description="Verifica a ligação e tenta de novo." />
        ) : total === 0 || enabled.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="O Simulador abre em breve" description="Enquanto isso, lê os exames de anos anteriores." actionLabel="Ver os exames" actionHref="/biblioteca/exames" />
        ) : !mode || !ui || !modeMeta ? (
          <>
            <PercursoCard instituicoes={instituicoes} atual={institutionName} open={open ?? null} />

            <section aria-label="Modos">
              <h2 className="mb-2 ml-1 text-[15px] font-bold">Como queres praticar?</h2>
              <ModeTiles modes={ATTEMPT_MODES.filter((item) => enabled.includes(item))} />
            </section>

            {modules.some((item) => item.key === 'historico' && item.status === 'active') && (
              <Link href="/aluno/simulador/historico" className="btn btn-terciario -ml-2 gap-2"><History size={16} aria-hidden="true" />Ver histórico</Link>
            )}
          </>
        ) : mode === 'revisao' && hub.errorCount === 0 ? (
          <EmptyState icon={ui.icon} title="Ainda não tens erros para rever" description="Faz uma prática primeiro." actionLabel="Começar prática" actionHref={enabled.includes('pratica') ? '/aluno/simulador?m=pratica' : '/aluno/simulador'} />
        ) : !chosen ? (
          <>
            <SimCrumbs backHref="/aluno/simulador" backLabel="Modos" icon={ui.icon} tom={ui.tom} title={modeMeta.label} caption={modeMeta.meta} />
            <section aria-label="Disciplinas" className="space-y-3">
              <h2 className="px-1 text-[13px] font-semibold text-texto-2">Escolhe a disciplina</h2>
              <SubjectChoice subjects={subjects} mode={mode} tom={ui.tom} />
            </section>
          </>
        ) : (
          <>
            <SimCrumbs backHref={subjects.length > 1 ? `/aluno/simulador?m=${mode}` : '/aluno/simulador'} backLabel={subjects.length > 1 ? 'Disciplinas' : 'Modos'} icon={iconeDaDisciplina(chosen.name)} tom={ui.tom} title={chosen.name} caption={`${modeMeta.label} · ${modeMeta.meta}`} />
            <section key={`${chosen.id}-${mode}`} aria-label="Começar" className="animate-in fade-in slide-in-from-bottom-2 space-y-3 duration-300">
              <h2 className="px-1 text-[13px] font-semibold text-texto-2">{mode === 'revisao' ? 'Pronto para rever' : named.length > 0 ? 'Escolhe a prova' : 'Pronto para começar'}</h2>
              {mode === 'revisao' ? (
                <StartCard mode="revisao" subjectId={chosen.id} title={hub.errorCount > 0 ? 'Rever erros' : 'Sem erros para rever'} caption={hub.errorCount > 0 ? count(Math.min(size, hub.errorCount)) : undefined} disabled={hub.errorCount === 0} />
              ) : mode === 'simulado' ? (
                <>
                  {(named.length > 0 ? named : [{ name: null, count: catalog?.total ?? 0 }]).map((item) => (
                    <StartCard key={item.name ?? 'tudo'} mode={mode} subjectId={chosen.id} variant={item.name} title={item.name ?? 'Começar'} disabled={item.count < SIMULADO.questoes} caption={item.count < SIMULADO.questoes ? `Só há ${item.count} de ${SIMULADO.questoes} questões` : '40 questões · 3 horas · sem pausa'} />
                  ))}
                  <p className="px-1 text-[12px] leading-4 text-texto-2">Depois de começar, o relógio não pára. Grátis: 1 por semana.</p>
                </>
              ) : named.length > 0 ? (
                <>
                  {named.length > 1 && <StartCard mode={mode} subjectId={chosen.id} topicId={topic?.id ?? null} title="Todas as provas" caption={topic ? `Tema: ${topic.name}` : count(Math.min(size, catalog?.total ?? 0))} />}
                  {named.map((item) => <StartCard key={item.name} mode={mode} subjectId={chosen.id} topicId={topic?.id ?? null} variant={item.name} title={item.name} caption={topic ? `Tema: ${topic.name}` : count(Math.min(size, item.count))} />)}
                </>
              ) : (
                <StartCard mode={mode} subjectId={chosen.id} topicId={topic?.id ?? null} title="Começar" caption={topic ? `Tema: ${topic.name}` : count(Math.min(size, catalog?.total ?? 0))} disabled={(catalog?.total ?? 0) === 0} />
              )}
            </section>
          </>
        )}
      </div>
    </StudentFeatureShell>
  )
}
