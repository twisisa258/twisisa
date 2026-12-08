import Link from 'next/link'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { isAdminEmail } from '@/lib/admin'
import { getStaffRole } from '@/lib/staff'
import { getGreeting } from '@/lib/greeting'
import { db } from '@/lib/db'
import { studentProfiles } from '@/lib/db/schema'
import { getAlunoOverview, type MaterialItem, type Part } from '@/lib/aluno-overview'
import { isTrack, levelLabel, type Track } from '@/lib/percurso'
import { relativeTime } from '@/lib/relative-time'
import { cn } from '@/lib/utils'
import { AlunoAside } from '@/components/shell/aluno-aside'
import { getBlocoPlus, hasPlus } from '@/lib/subscription'
import { PAGAMENTO_ATIVO, mostrarFaixaOferta } from '@/lib/plano'
import { sugestoesPlusAtivas } from '@/lib/plano-sugestoes'
import { AppHeader } from '@/components/shell/app-header'
import { UrlFeedback } from '@/components/url-feedback'
import { Ic } from '@/components/aluno/icons'
import { DescobreCursoCard, ProgressoPorDisciplina } from '@/components/aluno/inicio-cards'
import { getInicioAluno, type ResumeItem } from '@/lib/aluno-inicio'
import { getDesafios } from '@/lib/desafios'
import { buildAvisos } from '@/lib/avisos'
import { MODE_META, ATTEMPT_MODES } from '@/lib/simulator-shared'
import { getAnunciosAtivos } from '@/lib/anuncios'
import { CursoGate } from '@/components/aluno/curso-gate'
import { safeNext } from '@/lib/identity'
import { getCourseCombos, getCourseGate } from '@/lib/combinacoes'
import { listInstitutionCourses } from '@/lib/target-course'
import { getVisibleModules } from '@/lib/exam-modules'
import { ORIENTACAO_HREF, ORIENTACAO_MODULE_KEY } from '@/lib/orientacao'
import { Fechavel } from '@/components/aluno/fechavel'
import { BoasVindasModal } from '@/components/aluno/boas-vindas/boas-vindas-modal'
import { linkGrupoWhatsapp } from '@/lib/definicoes'
import { ParaHoje, buildPlan } from '@/components/aluno/plano-hoje'
import { markCounts } from '@/lib/kit'
import { ModeTiles } from '@/components/simulador/mode-tiles'
import { AvisoUnico, type AvisoInicio } from '@/components/aluno/inicio/aviso-unico'
import { MetaHero, Numeros, OutrosServicos, UltimasAtividades, type Atividade } from '@/components/aluno/inicio/blocos'
import { getHistory, getSimulatorHub } from '@/lib/simulator'
import { PLANO, PRECO_PROMO_MT } from '@/lib/plano'
import { requireStudent } from '@/lib/require-student'
import { capacidadesDaInstituicao } from '@/lib/instituicao-capacidades'
import { saldoCreditos } from '@/lib/creditos'
import { HeroNota } from '@/components/aluno/inicio/hero-nota'
import { META_OMISSAO, diasAteExame, notaEstimada } from '@/lib/nota-estimada'
import { pool } from '@/lib/db'
import { ProvaEmCurso } from '@/components/aluno/inicio/prova-em-curso'
import { ChipCreditos } from '@/components/aluno/inicio/chip-creditos'

export const dynamic = 'force-dynamic'

const fileHref = (id: string) => `/api/biblioteca/${encodeURIComponent(id)}/ficheiro`

// Sem bordas pesadas: a separação vem de uma sombra suave e de degradês na mesma família verde da plataforma.
const soft = 'shadow-[0_1px_2px_rgba(20,50,40,0.04),0_10px_26px_-14px_rgba(20,50,40,0.18)]'

function ListEmpty({ title, text }: { title: string; text: string }) {
  return (
    <div className="px-[16px] py-[14px]">
      <p className="text-[14px] font-medium text-texto">{title}</p>
      <p className="mt-[2px] text-[12px] text-texto-2">{text}</p>
    </div>
  )
}

function MaterialCard({ tone, items, emptyTitle, emptyText }: { tone: 'white' | 'sand'; items: Part<MaterialItem[]>; emptyTitle: string; emptyText: string }) {
  const sand = tone === 'sand'
  return (
    <div className={cn('overflow-hidden rounded-[18px]', soft, sand ? 'bg-gradient-to-br from-[#fbf8ee] to-[#f2ecd9]' : 'bg-gradient-to-br from-white to-marca-suave')}>
      {!items.ok ? (
        <ListEmpty title="Não foi possível carregar" text="Tenta outra vez mais tarde." />
      ) : items.value.length === 0 ? (
        <ListEmpty title={emptyTitle} text={emptyText} />
      ) : (
        items.value.map((item, index) => (
          <a
            key={item.id}
            href={fileHref(item.id)}
            target="_blank"
            rel="noopener"
            className={cn(
              'flex h-[48px] items-center gap-[12px] px-[16px] text-[14px] font-medium text-inherit no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-marca',
              index > 0 && 'border-t border-black/[0.05]',
            )}
          >
            <Ic name="file" size={16} className="text-texto-2" />
            <p className="min-w-0 truncate">{item.title}</p>
            <small className="ml-auto flex-none whitespace-nowrap text-[12px] font-normal text-texto-2">{relativeTime(item.at)}</small>
          </a>
        ))
      )}
    </div>
  )
}

const sectionLabel = 'text-[11px] uppercase tracking-[0.12em] text-texto [font-family:inherit]'

export default async function StudentPage({ searchParams }: { searchParams: Promise<{ curso?: string; next?: string }> }) {
  const session = await requireStudent('/aluno')

  const [profile] = await db
    .select({ track: studentProfiles.track, institutionId: studentProfiles.institutionId, targetCourseId: studentProfiles.targetCourseId, otherLevel: studentProfiles.otherLevel, birthDate: studentProfiles.birthDate, dailyGoal: studentProfiles.dailyGoal })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, session.user.id))
    .limit(1)

  const firstName = session.user.name.split(' ')[0]
  // Boas-vindas só na primeira entrada (depois do onboarding); a falha da consulta nunca derruba o painel.
  const boasVindas = profile
    ? await pool.query(`SELECT boas_vindas_em IS NULL AS nova FROM student_profiles WHERE user_id = $1`, [session.user.id]).then((r) => Boolean(r.rows[0]?.nova)).catch(() => false)
    : false
  const linkGrupo = boasVindas ? await linkGrupoWhatsapp() : null
  const plus = await hasPlus(session.user.id)
  const bloco = await getBlocoPlus(session.user.id, new Date(session.user.createdAt).getTime())
  const sugestoes = PAGAMENTO_ATIVO && !plus ? await sugestoesPlusAtivas(session.user.id) : false
  const isAdmin = isAdminEmail(session.user.email)
  // Entrada na administração para quem tem papel na equipa (admin ou revisor). Se a consulta falhar, a página continua sem o botão.
  const staffRole = isAdmin ? ('admin' as const) : await getStaffRole(session.user).catch(() => null)
  const rawTrack = profile?.track
  const track: Track | null = isTrack(rawTrack) ? rawTrack : null
  // Candidato sem curso (ou combinação) escolhido: só pode escolher; nada de prática antes.
  const gate = track === 'admissao' ? await getCourseGate(session.user.id) : null
  const params = await searchParams
  const next = safeNext(params.next, '')
  // Veio escolher o curso para seguir para outro sítio e já está tudo em ordem: segue.
  if (params.curso && !gate?.need && next) redirect(next)
  let gateCourses: { id: string; label: string; detail: string | null }[] = []
  let gateCombos: { optionId: string; label: string }[] = []
  let gateOrientacao: string | null = null
  if (gate?.need && profile?.institutionId) {
    try {
      gateCourses = (await listInstitutionCourses(profile.institutionId)).map((course) => ({ id: course.id, label: course.name, detail: course.unit }))
      if (gate.need === 'combinacao' && gate.courseId) gateCombos = (await getCourseCombos(gate.courseId)).map((combo) => ({ optionId: combo.optionId, label: combo.label }))
      const modules = await getVisibleModules('admissao').catch(() => [])
      if (modules.some((item) => item.key === ORIENTACAO_MODULE_KEY && item.status === 'active')) gateOrientacao = ORIENTACAO_HREF
    } catch (error) {
      console.error('[ALUNO] cursos para escolher', error)
    }
  }
  // Primeiro acesso: o aluno escolhe o percurso. A administração fica de fora para poder criar as instituições antes de escolher.
  if (!track && !profile?.otherLevel && !isAdmin) redirect('/aluno/percurso')

  // O Início do Simulador e a orientação de curso correm ao mesmo tempo que o resto; se falharem, essas secções não aparecem (nunca um zero inventado).
  const inicioPromise = track
    ? getInicioAluno({ userId: session.user.id, track, institutionId: profile?.institutionId ?? null }).then(
        (value) => ({ ok: true as const, value }),
        (error: unknown) => {
          console.error('[ALUNO] início', error)
          return { ok: false as const }
        },
      )
    : Promise.resolve(null)
  // Sequência e avisos vêm das respostas do Simulador (lib/desafios). Se falhar, a página segue sem eles.
  const desafiosPromise = track
    ? getDesafios({ scope: { userId: session.user.id, track, institutionId: profile?.institutionId ?? null }, targetCourseId: profile?.targetCourseId ?? null, dailyGoal: profile?.dailyGoal ?? null }).catch((error: unknown) => {
        console.error('[ALUNO] desafios', error)
        return null
      })
    : Promise.resolve(null)
  const { progress, unread, downloads, saved, recent, savedItems, institution, simulador } = await getAlunoOverview({
    userId: session.user.id,
    track,
    institutionId: profile?.institutionId ?? null,
  })

  const unreadCount = unread.ok ? unread.value : 0
  const chipLabel =
    track === 'admissao'
      ? institution.ok && institution.value
        ? `Admissão · ${institution.value}`
        : 'Admissão'
      : (levelLabel(track, profile?.otherLevel) ?? 'Escolher percurso')
  const week = progress.ok ? progress.value : null
  // Último material aberto: entra nas «Últimas atividades».
  const last = recent.ok ? recent.value[0] : undefined
  const inicio = await inicioPromise
  const resume: ResumeItem | null = inicio?.ok ? inicio.value.resume : null
  const desafios = await desafiosPromise
  // Anúncios da equipa: se a consulta falhar (ou a tabela ainda não existir), a página segue sem eles.
  const anuncios = await getAnunciosAtivos(track).catch((error: unknown) => {
    console.error('[ALUNO] anúncios', error)
    return []
  })
  // Modos do Simulador ligados ao percurso: o painel oferece-os como atalho para começar a estudar.
  const modulos = track ? await getVisibleModules(track).catch(() => []) : []
  const modos = ATTEMPT_MODES.filter((modo) => modulos.some((item) => item.key === MODE_META[modo].moduleKey && item.status === 'active'))
  const marks = await markCounts(session.user.id).catch(() => null)
  // Plano de hoje: só com dados reais. Sem os desafios (falha ou sem percurso) o cartão não aparece.
  const plan = desafios
    ? buildPlan({ goal: desafios.goal, answered: desafios.todayAnswered, marksDue: marks?.due ?? 0, errorCount: inicio?.ok && inicio.value.practice?.showErrors ? inicio.value.practice.errorCount : 0, errorsHref: inicio?.ok && inicio.value.practice ? inicio.value.practice.errorsHref : null })
    : []
  const greeting = getGreeting({ name: session.user.name, userId: session.user.id, createdAt: session.user.createdAt, birthDate: profile?.birthDate ?? null, streak: desafios ? desafios.streak.current : (week?.streak ?? null) })
  // Números reais do Simulador; se a consulta falhar, o bloco não aparece.
  const scope = track ? { userId: session.user.id, track, institutionId: profile?.institutionId ?? null } : null
  const [hub, historico] = await Promise.all([
    scope ? getSimulatorHub(scope).catch(() => null) : null,
    scope ? getHistory(session.user.id).catch(() => null) : null,
  ])
  const acertos = hub && hub.stats.answered > 0 ? Math.round((hub.stats.correct / hub.stats.answered) * 100) : null
  const sigla = track === 'admissao' && institution.ok ? institution.value : null
  const metaLinha = await pool.query(`SELECT target_score FROM student_profiles WHERE user_id = $1`, [session.user.id]).then((r) => r.rows[0]?.target_score as number | null | undefined, () => null)
  const meta = metaLinha ?? META_OMISSAO
  const nota = inicio?.ok && inicio.value.practice ? notaEstimada(inicio.value.practice.subjects, meta) : null
  const [capacidades, creditos] = await Promise.all([capacidadesDaInstituicao(profile?.institutionId ?? null), saldoCreditos(session.user.id).catch(() => null)])
  const contexto = [sigla, desafios?.course?.name].filter(Boolean).join(' · ') || chipLabel
  const atividades: Atividade[] = (historico?.entries ?? []).slice(0, 3).map((item) => ({ kind: 'sessao', id: item.id, mode: item.mode, subject: item.subject, total: item.total, correct: item.correct, at: new Date(item.finishedAt) }))
  if (last) atividades.push({ kind: 'material', id: `material:${last.id}`, title: last.title, href: fileHref(last.id), at: new Date(last.at) })
  const moduleStatus = (key: string) => {
    const status = modulos.find((item) => item.key === key)?.status
    return status === 'active' || status === 'soon' ? status : null
  }
  // Candidatos ao único aviso do Início, já por prioridade (notificações e instalar juntam-se no aparelho).
  const avisos: AvisoInicio[] = []
  const sessao = hub?.open[0]
  const emCurso = sessao
    ? { titulo: MODE_META[sessao.mode].label, feitas: sessao.answered, total: sessao.total, href: `/aluno/simulador/sessao/${sessao.id}` }
    : resume && resume.kind !== 'material'
      ? { titulo: resume.title, feitas: resume.answered, total: resume.total, href: resume.href }
      : null
  const comunicados = [...anuncios].sort((a, b) => Number(b.tone === 'aviso') - Number(a.tone === 'aviso'))
  for (const item of comunicados) avisos.push({ id: `anuncio:${item.id}`, icon: item.tone === 'aviso' ? 'urgente' : 'anuncio', title: item.title, text: item.body ?? undefined, href: `/aluno/anuncios/${item.id}`, cta: 'Ver detalhes' })
  if (track) avisos.push({ id: 'novidade:kit-v2', icon: 'novidade', title: 'Novo nas questões: o Kit de ferramentas', text: 'Dicas sem spoiler, questão parecida e estudar depois.', href: '/aluno/simulador', cta: 'Experimentar' })
  // «Ainda não praticaste» repetia a meta do dia: fica de fora.
  for (const item of desafios ? buildAvisos(desafios) : []) if (item.id !== 'first') avisos.push({ id: `aviso:${item.id}`, icon: 'estudo', title: item.title, text: item.text, href: item.href, cta: item.cta })
  if (mostrarFaixaOferta({ plus, sugestoes })) avisos.push({ id: 'plus:faixa', icon: 'oferta', title: `${PLANO.nome}: 1.º mês por ${PRECO_PROMO_MT} MT`, href: '/aluno/plano', cta: 'Ver o plano' })
  const goal = profile?.dailyGoal ?? null
  const hojeFeitas = desafios ? desafios.todayAnswered : (week?.today ?? 0)
  const activity = desafios ? `Hoje, ${hojeFeitas} de ${desafios.goal}` : week && goal ? `Hoje, ${hojeFeitas} de ${goal}` : ''

  return (
    <main id="conteudo" className="min-h-screen max-w-full overflow-x-hidden bg-fundo text-texto" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <UrlFeedback />
      {boasVindas && <BoasVindasModal nome={firstName} linkGrupo={linkGrupo} />}
      <div className="sh-app">
        <AlunoAside firstName={firstName} image={session.user.image ?? null} plus={plus} bloco={bloco} />
        <div className="sh-main min-w-0 overflow-x-clip leading-[normal]">
          <AppHeader aluno={{ firstName, image: session.user.image ?? null, plus, bloco }} unread={unreadCount} staff={staffRole ? { href: staffRole === 'admin' ? '/admin' : '/admin/questoes', label: staffRole === 'admin' ? 'Administração' : 'Revisão' } : null} />

          <div className="mx-auto flex w-full max-w-[560px] flex-col gap-[16px] px-[16px] pb-[24px] pt-[12px] lg:px-8 lg:pb-12 lg:pt-8">
            <div className="flex min-w-0 flex-col gap-[16px]">
              <div className="flex min-h-[32px] items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className={cn('block text-[13px] font-bold leading-[16px] text-marca', activity ? 'truncate' : 'line-clamp-2')}>{greeting}</span>
                  {activity && <span className="block truncate text-[11px] leading-[14px] text-texto-2">{activity}</span>}
                </div>
                {creditos && <ChipCreditos restante={creditos.restante} total={creditos.total} pro={creditos.pro} />}
                <Link
                  href="/aluno/percurso"
                  aria-label={`Mudar percurso: ${contexto}`}
                  className="inline-flex h-[32px] flex-none items-center gap-[2px] rounded-[16px] bg-gradient-to-br from-marca-suave to-marca-suave pl-[12px] pr-[8px] text-[12px] font-semibold text-marca no-underline"
                >
                  {contexto}
                  <Ic name="chev" size={14} />
                </Link>
              </div>

              {gate?.need ? (
                <CursoGate courses={gateCourses} initialCourseId={gate.need === 'combinacao' ? gate.courseId : null} initialCombos={gateCombos} orientacaoHref={gateOrientacao} next={next || null} forcarAbrir={Boolean(params.curso)} />
              ) : (
                <>
                  {emCurso && <ProvaEmCurso {...emCurso} />}
                  <AvisoUnico items={avisos} publicKey={process.env.VAPID_PUBLIC_KEY ?? ''} />
                  {nota ? <HeroNota nota={nota} meta={meta} diasExame={diasAteExame(capacidades.dataExame)} integrado={capacidades.integrado && process.env.INTEGRADO_A_VENDA === '1'} claro={Boolean(emCurso)} /> : desafios && !emCurso ? <MetaHero goal={desafios.goal} answered={desafios.todayAnswered} contexto={contexto} /> : null}
                  <Numeros sequencia={desafios ? desafios.streak.current : null} integrado={capacidades.integrado} acertos={acertos} />
                  {modos.length > 0 && (
                    <section aria-label="Treinar agora">
                      <h2 className="mb-2 ml-1 text-[15px] font-bold text-texto [font-family:inherit]">Treinar agora</h2>
                      <ModeTiles modes={modos} />
                    </section>
                  )}
                  <OutrosServicos estudo={moduleStatus('estudo-tematico')} duelo={moduleStatus('modo-duelo')} />
                  <UltimasAtividades items={atividades} historico={moduleStatus('historico') === 'active'} />
                  <ParaHoje items={plan} />
                </>
              )}
            </div>

            {!gate?.need && (
            <div className="flex min-w-0 flex-col gap-[16px]">
              {inicio?.ok && inicio.value.practice && (
                <>
                  <ProgressoPorDisciplina subjects={inicio.value.practice.subjects.slice(0, 5)} />
                </>
              )}
              {inicio?.ok && inicio.value.orientacao && <Fechavel id="cartao:orientacao" days={14} label="Fechar sugestão"><DescobreCursoCard data={inicio.value.orientacao} /></Fechavel>}
              {(!savedItems.ok || savedItems.value.length > 0) && (
              <section aria-label="Guardados">
                <h2 className={cn(sectionLabel, 'mb-[8px] ml-[4px] flex items-center gap-[6px] font-bold')}>
                  <Ic name="mark" size={14} />
                  Guardados
                </h2>
                <MaterialCard tone="sand" items={savedItems} emptyTitle="Ainda sem materiais guardados" emptyText="Os materiais que guardares aparecem aqui." />
              </section>
              )}
            </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
