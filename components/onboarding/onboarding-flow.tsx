'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, Flag, Sparkles, Target, Timer, Zap } from 'lucide-react'
import { useFeedback } from '@/components/feedback-provider'
import { Spinner } from '@/components/ui/spinner'
import { ListaEscolha, type ItemEscolha } from '@/components/ui/lista-escolha'
import { MiniModal } from '@/components/aluno/mini-modal'
import { authClient } from '@/lib/auth-client'
import { checkBirth, DAILY_GOALS, DEFAULT_DAILY_GOAL, MIN_AGE } from '@/lib/identity'
import { isTrack, type Track } from '@/lib/percurso'
import { listCourseCombos, listCoursesOfMyInstitution, saveAboutYou, saveCourse, saveGoal, saveTrack, startFirstSession } from '@/app/aluno/bem-vindo/actions'

type Institution = { id: string; shortName: string; name: string; soon: boolean; diasExame: number | null; integrado: boolean }
type Etapa = 'inicio' | 'sobre' | 'percurso' | 'curso' | 'combo' | 'meta' | 'plano'
type Combo = { optionId: string; label: string }

const primary = 'flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-marca text-[15px] font-semibold text-white transition hover:bg-marca-escura disabled:opacity-50'

// DD/MM/AAAA: só dígitos, com as barras postas pelo campo.
const maskDate = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join('/')
}
const birthToText = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '')

// Ecrãs curtos, sem scroll: sobre ti → percurso → (admissão: curso → combinação de provas) → meta. Cada passo guarda-se no servidor.
export function OnboardingFlow({
  initialStep,
  initialName,
  initialBirth,
  needsConsent,
  initialTrack,
  initialInstitutionId,
  initialGoal,
  institutions,
}: {
  initialStep: 1 | 2
  initialName: string
  initialBirth: string | null
  needsConsent: boolean
  initialTrack: string | null
  initialInstitutionId: string | null
  initialGoal: number | null
  institutions: Institution[]
}) {
  const router = useRouter()
  const feedback = useFeedback()
  const [etapa, setEtapa] = useState<Etapa>(initialStep === 1 ? 'inicio' : 'percurso')
  const [pending, setPending] = useState(false)
  const [pronto, setPronto] = useState(false)
  const [iniciando, setIniciando] = useState(false)
  const [underAge, setUnderAge] = useState(false)

  const [name, setName] = useState(initialName)
  const [birth, setBirth] = useState(birthToText(initialBirth))
  const [accepted, setAccepted] = useState(false)

  const [track, setTrack] = useState<Track | null>(isTrack(initialTrack) ? initialTrack : 'admissao')
  const [meta, setMeta] = useState(14)
  const [institutionId, setInstitutionId] = useState(institutions.some((item) => item.id === initialInstitutionId) ? (initialInstitutionId ?? '') : '')
  const [courses, setCourses] = useState<ItemEscolha[]>([])
  const [courseId, setCourseId] = useState<string | null>(null)
  const [combos, setCombos] = useState<Combo[]>([])
  const [optionId, setOptionId] = useState<string | null>(null)
  const [goal, setGoal] = useState<number>(initialGoal ?? DEFAULT_DAILY_GOAL)

  const admissao = track === 'admissao' && Boolean(institutionId)
  const etapas: Etapa[] = ['sobre', 'percurso', ...(admissao ? (['curso', ...(combos.length > 1 ? ['combo'] : [])] as Etapa[]) : []), 'meta', 'plano']
  const instituicao = institutions.find((item) => item.id === institutionId) ?? null
  const posicao = Math.max(0, etapas.indexOf(etapa))

  // Data de nascimento: erro de data impossível mostra-se já; o limite de 13 anos decide-se no servidor.
  const complete = birth.length === 10
  const [dd, mm, yyyy] = birth.split('/').map(Number)
  const birthCheck = complete ? checkBirth({ year: yyyy, month: mm, day: dd }) : null
  const birthError = birthCheck && !birthCheck.ok && birthCheck.code !== 'under_age' ? birthCheck.message : null
  const aboutValid = name.trim().length >= 2 && complete && !birthError && (!needsConsent || accepted)
  const trackValid = Boolean(track) && (track !== 'admissao' || Boolean(institutionId))

  async function run<T>(task: () => Promise<T>, onError = 'Não foi possível guardar. Tenta outra vez.'): Promise<T | null> {
    setPending(true)
    try {
      return await task()
    } catch {
      feedback.error(onError)
      return null
    } finally {
      setPending(false)
    }
  }

  function voltar() {
    if (etapa === 'sobre') return setEtapa('inicio')
    const anterior = etapas[posicao - 1]
    if (anterior) setEtapa(anterior)
  }

  async function submitAbout() {
    if (!aboutValid || pending) return
    const result = await run(() => saveAboutYou({ name, day: dd, month: mm, year: yyyy, acceptTerms: accepted }))
    if (!result) return
    if (result.ok) return setEtapa('percurso')
    if (result.underAge) {
      authClient.signOut().catch(() => undefined)
      return setUnderAge(true)
    }
    feedback.error(result.message)
  }

  async function submitTrack() {
    if (!trackValid || !track || pending) return
    const result = await run(async () => {
      const saved = await saveTrack({ track, institutionId: track === 'admissao' ? institutionId : null })
      if (!saved.ok || track !== 'admissao') return { saved, list: null }
      return { saved, list: await listCoursesOfMyInstitution() }
    })
    if (!result) return
    if (!result.saved.ok) return feedback.error(result.saved.message)
    if (track !== 'admissao') return setEtapa('meta')
    if (!result.list?.ok) return feedback.error(result.list?.message ?? 'Não foi possível carregar os cursos.')
    setCourses(result.list.courses.map((course) => ({ id: course.id, label: course.name, detail: course.unit })))
    setCourseId(null)
    setCombos([])
    setOptionId(null)
    setEtapa('curso')
  }

  async function submitCourse(semCurso = false) {
    if (pending || (!semCurso && !courseId)) return
    const result = await run(async () => {
      if (semCurso) return { saved: await saveCourse({ courseId: null, optionId: null }), combos: [] as Combo[] }
      const list = await listCourseCombos(courseId!)
      if (!list.ok) return { saved: { ok: false as const, message: list.message }, combos: [] as Combo[] }
      // Uma só combinação fica escolhida sem perguntar; várias: pergunta.
      if (list.combos.length > 1) return { saved: { ok: true as const }, combos: list.combos, ask: true }
      return { saved: await saveCourse({ courseId, optionId: list.combos[0]?.optionId ?? null }), combos: list.combos }
    })
    if (!result) return
    if (!result.saved.ok) return feedback.error(result.saved.message)
    if ('ask' in result && result.ask) {
      setCombos(result.combos)
      setOptionId(null)
      return setEtapa('combo')
    }
    setCombos([])
    setEtapa('meta')
  }

  async function submitCombo() {
    if (pending || !optionId || !courseId) return
    const result = await run(() => saveCourse({ courseId, optionId }))
    if (!result) return
    if (result.ok) return setEtapa('meta')
    feedback.error(result.message)
  }

  async function submitGoal() {
    if (pending) return
    const result = await run(() => saveGoal({ dailyGoal: goal }))
    if (!result) return
    // Nunca entra num quiz sozinho: pergunta primeiro se quer praticar agora.
    if (!result.ok) return feedback.error(result.message)
    if (result.gated) {
      router.replace('/aluno/escolher-curso')
      return router.refresh()
    }
    await fetch('/api/perfil/meta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ meta }) }).catch(() => undefined)
    setEtapa('plano')
  }

  function irParaPainel() {
    router.replace('/aluno')
    router.refresh()
  }

  function abrirPrimeira() {
    setPronto(true)
  }

  async function praticarAgora() {
    if (iniciando) return
    setIniciando(true)
    const first = await startFirstSession().catch(() => ({ href: null }))
    router.replace(first.href ?? '/aluno')
    router.refresh()
  }

  if (underAge) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-[420px] flex-col justify-center gap-5 px-5 text-texto">
        <h1 className="text-2xl font-medium tracking-[-0.05em]">O Twisisa é para maiores de {MIN_AGE} anos</h1>
        <p className="text-[15px] leading-6 text-texto-2">Não guardámos nenhum dado teu. Quando fizeres {MIN_AGE} anos, volta e cria a tua conta.</p>
        <Link href="/" className={primary}>Voltar ao início</Link>
      </main>
    )
  }

  const botao = (rotulo: string, onClick: () => void, ok: boolean) => (
    <button type="button" onClick={onClick} disabled={!ok || pending} aria-busy={pending} className="ob-go">{pending ? <><Spinner />A guardar…</> : rotulo}</button>
  )

  const topo = (
    <div className="ob-top">
      {posicao > 0 || etapa === 'sobre' ? (
        <button type="button" onClick={voltar} disabled={pending} aria-label="Voltar" className="ob-ib"><ArrowLeft size={20} aria-hidden="true" /></button>
      ) : <span className="ob-ib" aria-hidden="true" />}
      <div role="progressbar" aria-valuemin={1} aria-valuemax={etapas.length} aria-valuenow={posicao + 1} aria-label={`Passo ${posicao + 1} de ${etapas.length}`} className="ob-prog">
        {etapas.map((e, n) => <i key={e} className={n <= posicao ? 'on' : ''} />)}
      </div>
      <span className="ob-ib" aria-hidden="true" />
    </div>
  )

  const dias = instituicao?.diasExame ?? null
  const totalQuestoes = dias !== null ? goal * dias : null
  const diasTexto = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`

  return (
    <main className="ob-root">
      {etapa === 'inicio' && (
        <div className="ob-hero ob-full">
          <div className="ob-brand"><span><Sparkles size={20} aria-hidden /></span><b>Twisisa</b></div>
          <div className="ob-grow" />
          <div className="ob-fx">
            <p className="ob-k">Admissão ao ensino superior</p>
            <h1 className="ob-h1 ob-h1-xl">O teu exame<br />de admissão<br />começa aqui.</h1>
          </div>
          <div className="ob-glass ob-fx ob-fx3">
            <div className="ob-glass-row">
              <div>
                <div className="ob-s12">Se o exame fosse hoje</div>
                <div className="ob-big">11,2<small> /20</small></div>
              </div>
              <div className="ob-gb"><div><i style={{ height: '60%' }} /></div><div><i style={{ height: '52%' }} /></div></div>
            </div>
            <p className="ob-s12 ob-dim">Exemplo. A tua nota aparece depois de 20 questões.</p>
          </div>
          <button type="button" className="ob-w ob-fx ob-fx4" onClick={() => setEtapa('sobre')}>Começar <ArrowRight size={18} aria-hidden /></button>
          <p className="ob-s12 ob-dim ob-c">Leva cerca de 1 minuto</p>
        </div>
      )}

      {etapa === 'sobre' && (
        <>
          <div className="ob-hero">{topo}<div className="ob-fx"><p className="ob-k">Sobre ti</p><h1 className="ob-h1">{name.trim() ? `Olá, ${name.trim().split(' ')[0]}.` : 'Olá.'}<br />Vamos conhecer-te.</h1><p className="ob-sub">Para te tratarmos pelo nome e dar os parabéns no teu dia.</p></div></div>
          <section className="ob-sheet ob-fx ob-fx2" aria-label="Sobre ti">
            <label className="ob-lab">Como te chamas?
              <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={80} placeholder="O teu nome" className="ob-in" />
            </label>
            <label className="ob-lab">Data de nascimento
              <input value={birth} onChange={(event) => setBirth(maskDate(event.target.value))} inputMode="numeric" autoComplete="bday" maxLength={10} placeholder="DD/MM/AAAA" aria-invalid={Boolean(birthError)} className="ob-in" />
              {birthError && <span className="ob-err">{birthError}</span>}
            </label>
            {needsConsent && (
              <label className="ob-chk">
                <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                <span>Aceito os <Link href="/termos" target="_blank">Termos</Link> e a <Link href="/privacidade" target="_blank">Privacidade</Link>.</span>
              </label>
            )}
            <div className="ob-f">{botao('Continuar', submitAbout, aboutValid)}</div>
          </section>
        </>
      )}

      {etapa === 'percurso' && (
        <>
          <div className="ob-hero">{topo}<div className="ob-fx"><p className="ob-k">A tua universidade</p><h1 className="ob-h1 ob-h1-m">Quanto tempo tens até ao exame?</h1>
            <div className="ob-bign">{dias !== null ? <><span>{dias}</span><small>{dias === 1 ? 'dia' : 'dias'}</small></> : <span className="ob-faint">··</span>}</div>
            <p className="ob-sub">{instituicao ? (dias !== null ? `Até ao exame da ${instituicao.shortName}.` : `${instituicao.shortName}: a data do exame ainda não foi definida.`) : 'Escolhe a universidade e vês já.'}</p></div></div>
          <section className="ob-sheet ob-fx ob-fx2" aria-label="Universidade">
            <div className="ob-grid">
              {institutions.length === 0 && <p className="ob-muted">Ainda não há instituições disponíveis.</p>}
              {institutions.map((item) => {
                const sel = institutionId === item.id
                return (
                  <button key={item.id} type="button" aria-pressed={sel} onClick={() => { setTrack('admissao'); setInstitutionId(item.id) }} className="ob-ins">
                    <span className="ob-lg">{item.shortName}</span>
                    <span className="ob-grow"><b>{item.name}</b>
                      <span className="ob-muted">{item.diasExame !== null ? `Exame em ${diasTexto(item.diasExame)}` : item.soon ? 'Em breve' : 'Data a anunciar'}</span>
                      <span className="ob-tags"><em>Simulador</em>{item.integrado && <em>Integrado</em>}</span></span>
                    {sel && <Check size={20} aria-hidden />}
                  </button>
                )
              })}
            </div>
            <div className="ob-f">{botao('Continuar', submitTrack, trackValid)}</div>
          </section>
        </>
      )}

      {etapa === 'curso' && (
        <>
          <div className="ob-hero">{topo}<div className="ob-fx"><p className="ob-k">O teu curso</p><h1 className="ob-h1 ob-h1-m">Que curso queres?</h1><p className="ob-sub">O Simulador passa a mostrar só as disciplinas das provas desse curso.</p></div></div>
          <section className="ob-sheet ob-fx ob-fx2" aria-label="Curso">
            <ListaEscolha rotulo="Curso" valor={courseId} onChange={setCourseId} itens={courses} vazio="Ainda não há cursos desta instituição na plataforma." />
            <div className="ob-f">
              {courses.length > 0 && botao('Continuar', () => submitCourse(false), Boolean(courseId))}
              <button type="button" onClick={() => submitCourse(true)} disabled={pending} className="ob-sec">{courses.length > 0 ? 'Ainda não sei. Ajuda-me a escolher' : 'Continuar'}</button>
            </div>
          </section>
        </>
      )}

      {etapa === 'combo' && (
        <>
          <div className="ob-hero">{topo}<div className="ob-fx"><p className="ob-k">As tuas provas</p><h1 className="ob-h1 ob-h1-m">Que provas vais fazer?</h1><p className="ob-sub">Este curso aceita mais do que uma combinação. Escolhe a tua.</p></div></div>
          <section className="ob-sheet ob-fx ob-fx2" aria-label="Combinação de provas">
            <ListaEscolha rotulo="Combinação de provas" valor={optionId} onChange={setOptionId} itens={combos.map((combo) => ({ id: combo.optionId, label: combo.label }))} />
            <div className="ob-f">{botao('Continuar', submitCombo, Boolean(optionId))}</div>
          </section>
        </>
      )}

      {etapa === 'meta' && (
        <>
          <div className="ob-hero">{topo}<div className="ob-fx"><p className="ob-k">A tua meta</p><h1 className="ob-h1 ob-h1-m">Que nota queres no exame?</h1>
            <div className="ob-bign"><span>{meta}</span><small>/20</small></div><p className="ob-sub">A meta decide o teu plano diário.</p></div></div>
          <section className="ob-sheet ob-fx ob-fx2" aria-label="Meta">
            <div role="radiogroup" aria-label="Nota de meta" className="ob-rt ob-rt4">
              {[10, 12, 14, 16].map((n) => <button key={n} type="button" role="radio" aria-checked={meta === n} aria-pressed={meta === n} onClick={() => setMeta(n)}><b>{n}</b></button>)}
            </div>
            <div>
              <b className="ob-q">Quantas questões por dia?</b>
              <div role="radiogroup" aria-label="Meta por dia" className="ob-rt">
                {DAILY_GOALS.map((item) => <button key={item.value} type="button" role="radio" aria-checked={goal === item.value} aria-pressed={goal === item.value} onClick={() => setGoal(item.value)}><b>{item.value}</b><span>{item.hint}</span></button>)}
              </div>
            </div>
            {totalQuestoes !== null && dias !== null && (
              <div className="ob-note"><Flag size={18} aria-hidden /><span><b>Até ao exame: {totalQuestoes} questões</b><br /><span className="ob-muted">{goal} por dia durante {diasTexto(dias)}.</span></span></div>
            )}
            <div className="ob-f">{botao('Ver o meu plano', submitGoal, true)}</div>
          </section>
        </>
      )}

      {etapa === 'plano' && (
        <>
          <div className="ob-hero">{topo}<div className="ob-fx ob-c">
            <svg viewBox="0 0 120 120" className="ob-tick" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="#ffffff10" stroke="#ffffff22" strokeWidth="6" /><circle cx="60" cy="60" r="50" fill="none" stroke="#bff0d8" strokeWidth="6" strokeLinecap="round" strokeDasharray="314" strokeDashoffset="314" transform="rotate(-90 60 60)" className="ob-draw" /><path d="M38 62l16 16 30-34" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="90" strokeDashoffset="90" className="ob-draw2" /></svg>
            <h1 className="ob-h1">O teu plano<br />está pronto.</h1><p className="ob-sub">{instituicao?.shortName ?? ''}</p></div></div>
          <section className="ob-sheet ob-fx ob-fx2" aria-label="O teu plano">
            <ul className="ob-plan">
              {dias !== null && <li><Timer size={20} aria-hidden /><span><b>Exame em {diasTexto(dias)}</b><em>Data definida pela instituição</em></span></li>}
              <li><Target size={20} aria-hidden /><span><b>Meta {meta} em 20</b><em>Subimos de simulado em simulado</em></span></li>
              <li><Zap size={20} aria-hidden /><span><b>{goal} questões por dia</b><em>Cerca de {Math.round(goal * 0.8)} min</em></span></li>
            </ul>
            <div className="ob-note"><Sparkles size={18} aria-hidden /><span><b>Primeira experiência</b><br /><span className="ob-muted">3 questões, 2 minutos. Vês logo a tua nota estimada.</span></span></div>
            <div className="ob-f">
              <button type="button" onClick={abrirPrimeira} className="ob-go">Fazer as 3 primeiras questões <ArrowRight size={18} aria-hidden /></button>
              <button type="button" onClick={irParaPainel} className="ob-sec">Agora não</button>
            </div>
          </section>
        </>
      )}

      <MiniModal open={pronto} onClose={irParaPainel} title="Tudo pronto. Queres praticar agora?">
        <p className="text-[14px] leading-5 text-texto-2">Um treino curto para começares, sem pressão. Podes fazê-lo mais tarde, quando quiseres.</p>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={praticarAgora} disabled={iniciando} aria-busy={iniciando} className="btn btn-primario flex-1">{iniciando ? 'A preparar…' : 'Praticar agora'}</button>
          <button type="button" onClick={irParaPainel} disabled={iniciando} className="btn btn-secundario">Agora não</button>
        </div>
      </MiniModal>
    </main>
  )
}
