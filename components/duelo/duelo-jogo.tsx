'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Copy, Hourglass, RotateCcw, Share2, Swords, Timer, Trophy, X } from 'lucide-react'
import { QuestionImage } from '@/components/simulador/question-image'
import { QuestionStatement } from '@/components/simulador/question-statement'
import { MathText } from '@/lib/math-text'
import type { EstadoDuelo } from '@/lib/duelo'
import type { PlayImage } from '@/lib/simulator-shared'

const LETRAS = 'ABCDE'
type Feedback = { escolhida: string | null; certaId: string; certa: boolean; explicacao: string | null; imagens: PlayImage[] }
// Tempo para ler a correção antes de a corrida seguir (tempo real). No assíncrono, cada um avança quando quiser.
const REVISAO_S = 20
const PODE_SALTAR_S = 6

const formatarTempo = (ms: number | null) => {
  if (ms === null) return '—'
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Sem conta não há como retomar: se fechar a página ou limpar o navegador, o duelo perde-se para o convidado.
function AvisoConvidado({ token }: { token: string }) {
  const volta = encodeURIComponent(`/duelo/${token}`)
  return (
    <div role="note" className="rounded-xl bg-marca-suave px-3 py-2.5 text-[13px] leading-5 text-marca">
      <p>Estás sem conta: não feches esta página nem limpes o navegador, porque não dá para retomar o duelo depois. Com conta, voltas quando quiseres.</p>
      <p className="mt-1">Se já tens conta e saíste, entra: este duelo passa a ficar na tua conta.</p>
      <div className="mt-2 flex gap-2">
        <Link href={`/sign-up?next=${volta}`} className="btn btn-primario flex-1 text-[13px]">Criar conta</Link>
        <Link href={`/sign-in?next=${volta}`} className="btn btn-secundario flex-1 text-[13px]">Entrar</Link>
      </div>
    </div>
  )
}

// O duelo inteiro: convite, sala de espera, contagem, jogo com placar ao vivo e resultado.
export function DueloJogo({ inicial, token, logado, nomeInicial }: { inicial: EstadoDuelo; token: string; logado: boolean; nomeInicial: string }) {
  const router = useRouter()
  const [estado, setEstado] = useState(inicial)
  const deslocamento = useRef(Date.parse(inicial.agora) - Date.now())
  const [agora, setAgora] = useState(() => Date.now() + deslocamento.current)
  const [nome, setNome] = useState(nomeInicial)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [restam, setRestam] = useState<number | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [confirmaSair, setConfirmaSair] = useState(false)
  const [revisaoRestam, setRevisaoRestam] = useState(REVISAO_S)
  const enviando = useRef(false)

  const recarregar = useCallback(async () => {
    const r = await fetch(`/api/duelo/${token}`, { cache: 'no-store' }).catch(() => null)
    if (!r?.ok) return
    const novo = ((await r.json()) as { estado: EstadoDuelo }).estado
    deslocamento.current = Date.parse(novo.agora) - Date.now()
    setEstado(novo)
  }, [token])

  const { fase, sou, config, eu, adversario, revisao } = estado
  const total = config.total
  const indice = eu ? Math.min(eu.respondidas, total - 1) : 0
  const questao = estado.questoes[indice]
  const euTerminei = Boolean(eu?.terminou)

  // Vai buscando o estado enquanto há alguém a esperar ou a jogar (o placar do adversário mexe sozinho).
  useEffect(() => {
    const aEspera = fase === 'espera' || fase === 'contagem' || (fase === 'a_jogar' && sou !== 'visitante')
    if (!aEspera) return
    const id = window.setInterval(() => void recarregar(), fase === 'a_jogar' ? 2500 : 2000)
    return () => window.clearInterval(id)
  }, [fase, sou, recarregar])

  // Relógio (contagem inicial).
  useEffect(() => {
    if (fase !== 'contagem') return
    const id = window.setInterval(() => setAgora(Date.now() + deslocamento.current), 200)
    return () => window.clearInterval(id)
  }, [fase])

  // Passa de «contagem» para «a jogar» assim que o relógio chega a zero.
  useEffect(() => {
    if (fase === 'contagem' && estado.iniciaEm && agora >= Date.parse(estado.iniciaEm)) void recarregar()
  }, [fase, agora, estado.iniciaEm, recarregar])

  const enviar = useCallback(async (opcaoId: string | null) => {
    if (enviando.current) return
    enviando.current = true
    setOcupado(true)
    try {
      const r = await fetch(`/api/duelo/${token}/responder`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ posicao: indice, opcaoId }) })
      const d = (await r.json().catch(() => ({}))) as { certa?: boolean; opcaoCertaId?: string; explicacao?: string | null; imagensExplicacao?: PlayImage[]; error?: string }
      if (!r.ok || d.certa === undefined || !d.opcaoCertaId) throw new Error(d.error || 'Não foi possível guardar a resposta.')
      setFeedback({ escolhida: opcaoId, certaId: d.opcaoCertaId, certa: d.certa, explicacao: d.explicacao ?? null, imagens: d.imagensExplicacao ?? [] })
      setRevisaoRestam(REVISAO_S)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível guardar a resposta.')
    } finally {
      enviando.current = false
      setOcupado(false)
    }
  }, [token, indice])

  const seguinte = useCallback(async () => {
    setFeedback(null)
    setEscolhida(null)
    setErro(null)
    await recarregar()
  }, [recarregar])

  // Tempo por questão: ao chegar a zero, conta como errada e passa à seguinte.
  // Depende só da questão (id), não do objeto: o placar recarrega a cada poucos segundos e não pode reiniciar o relógio.
  const enviarRef = useRef(enviar)
  useEffect(() => { enviarRef.current = enviar }, [enviar])
  const questaoId = questao?.id ?? null
  const segundos = config.segundos
  useEffect(() => {
    if (fase !== 'a_jogar' || !questaoId || euTerminei || feedback || !segundos) { setRestam(null); return }
    // O início fica guardado: recarregar a página não dá tempo extra.
    const chave = `tw-duelo-${token}-${questaoId}`
    let inicio = Date.now()
    try {
      const guardado = Number(sessionStorage.getItem(chave))
      if (guardado > 0 && guardado <= Date.now()) inicio = guardado
      else sessionStorage.setItem(chave, String(inicio))
    } catch { /* sem armazenamento: relógio normal */ }
    const limite = inicio + segundos * 1000
    let enviado = false
    const tic = () => {
      const falta = Math.ceil((limite - Date.now()) / 1000)
      setRestam(Math.max(0, Math.min(segundos, falta)))
      if (falta <= 0 && !enviado) { enviado = true; void enviarRef.current(null) }
    }
    tic()
    const id = window.setInterval(tic, 250)
    return () => window.clearInterval(id)
  }, [fase, questaoId, euTerminei, feedback, segundos, token])

  // No tempo real a corrida não espera: avança sozinho depois de ver a correção.
  useEffect(() => {
    if (!feedback || config.modo !== 'tempo_real') return
    const fim = Date.now() + REVISAO_S * 1000
    const id = window.setInterval(() => {
      const falta = Math.ceil((fim - Date.now()) / 1000)
      setRevisaoRestam(Math.max(0, falta))
      if (falta <= 0) { window.clearInterval(id); void seguinte() }
    }, 250)
    return () => window.clearInterval(id)
  }, [feedback, config.modo, seguinte])

  // Fechar o separador a meio perde o duelo: o navegador pede confirmação.
  useEffect(() => {
    if (fase !== 'a_jogar' || euTerminei || sou === 'visitante') return
    const aviso = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [fase, euTerminei, sou])

  async function desistir() {
    setOcupado(true)
    await fetch(`/api/duelo/${token}/desistir`, { method: 'POST' }).catch(() => null)
    setConfirmaSair(false)
    setOcupado(false)
    await recarregar()
  }

  async function entrar() {
    setOcupado(true)
    setErro(null)
    try {
      const r = await fetch(`/api/duelo/${token}/entrar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome }) })
      const d = (await r.json().catch(() => ({}))) as { error?: string }
      if (!r.ok) throw new Error(d.error || 'Não foi possível entrar.')
      await recarregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível entrar.')
    } finally {
      setOcupado(false)
    }
  }

  async function revanche() {
    setOcupado(true)
    try {
      const r = await fetch('/api/duelo/criar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ disciplinaId: config.disciplinaId, total: config.total, modo: config.modo, segundos: config.segundos }) })
      const d = (await r.json().catch(() => ({}))) as { token?: string; error?: string }
      if (!r.ok || !d.token) throw new Error(d.error || 'Não foi possível criar a revanche.')
      router.push(`/duelo/${d.token}`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível criar a revanche.')
      setOcupado(false)
    }
  }

  const link = typeof window === 'undefined' ? '' : `${window.location.origin}/duelo/${token}`
  async function copiar() {
    try { await navigator.clipboard.writeText(link); setCopiado(true); window.setTimeout(() => setCopiado(false), 2000) } catch { setErro(`Copia este link: ${link}`) }
  }
  async function partilhar() {
    if (navigator.share) { try { await navigator.share({ title: 'Duelo no Twisisa', text: `Desafio-te para um duelo de ${total} questões!`, url: link }); return } catch { /* cancelado */ } }
    await copiar()
  }

  const resumo = useMemo(() => `${total} questões · ${config.disciplina ?? 'Mistura'} · ${config.modo === 'tempo_real' ? 'Tempo real' : 'Até 48 h'}${config.segundos ? ` · ${config.segundos}s por questão` : ''}`, [total, config])
  const caixa = 'mx-auto flex min-h-[100dvh] w-full max-w-[560px] flex-col gap-4 px-5 py-6'
  const cabecalho = 'rounded-3xl bg-gradient-to-br from-[#2f7260] via-[#1d4d41] to-[#0f2d25] p-5 text-white'

  if (fase === 'expirado') {
    return <main className={caixa}><h1 className="text-[22px] font-extrabold">Este duelo expirou</h1><p className="text-texto-2">Os duelos duram 48 horas. Cria um novo e convida outra vez.</p><Link href={logado ? '/aluno/duelo' : '/'} className="btn btn-primario">Continuar</Link></main>
  }

  // 1) Quem recebeu o link e ainda não entrou.
  if (sou === 'visitante') {
    return (
      <main className={caixa}>
        <section className={cabecalho}>
          <Swords size={28} aria-hidden />
          <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">{estado.criadorNome} desafiou-te</h1>
          <p className="mt-2 text-[14px] text-white/80">{resumo}</p>
          <p className="mt-1 text-[13px] text-white/70">As mesmas questões para os dois. Quem acertar mais, ganha. Não precisas de conta.</p>
        </section>
        {!logado && (
          <label className="flex flex-col gap-1.5 text-[14px] font-semibold">Como te chamas?
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} placeholder="O teu nome" className="h-12 rounded-xl border border-linha bg-white px-3 text-[16px] font-normal outline-none focus:border-marca" />
          </label>
        )}
        {!logado && <AvisoConvidado token={token} />}
        {erro && <p role="alert" className="rounded-xl bg-erro-suave px-3 py-2 text-[14px] text-erro-texto">{erro}</p>}
        <button type="button" onClick={() => void entrar()} disabled={ocupado || (!logado && nome.trim().length < 1)} className="btn btn-primario btn-grande">{ocupado ? 'A entrar…' : 'Aceitar o desafio'}</button>
        {config.modo === 'tempo_real' && <p className="text-center text-[12.5px] text-texto-2">Ao aceitares, a contagem começa logo e jogam os dois ao mesmo tempo.</p>}
      </main>
    )
  }

  // 2) Sala de espera: o criador não vê as questões antes de o adversário chegar.
  if (fase === 'espera') {
    return (
      <main className={caixa}>
        <section className={cabecalho}>
          <Hourglass size={26} aria-hidden />
          <h1 className="mt-3 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">À espera do teu adversário</h1>
          <p className="mt-2 text-[14px] text-white/80">{resumo}</p>
          <p className="mt-3 rounded-xl bg-white/12 p-3 text-[13px]">As questões só aparecem quando o teu amigo entrar. Ninguém as vê antes.</p>
        </section>
        <div className="sf p-4">
          <p className="text-[13px] text-texto-2">Envia este link (vale 48 horas)</p>
          <p className="mt-1 break-all text-[15px] font-bold">{link}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void partilhar()} className="btn btn-primario flex-1"><Share2 size={16} aria-hidden /> Partilhar</button>
            <button type="button" onClick={() => void copiar()} className="btn btn-secundario">{copiado ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copiado ? 'Copiado' : 'Copiar'}</button>
          </div>
        </div>
        {erro && <p role="alert" className="text-[14px] text-erro-texto">{erro}</p>}
        <Link href="/aluno/duelo" className="btn btn-secundario">Voltar aos duelos</Link>
      </main>
    )
  }

  // 3) Contagem 5…1.
  if (fase === 'contagem') {
    const falta = Math.max(0, Math.ceil((Date.parse(estado.iniciaEm ?? estado.agora) - agora) / 1000))
    return (
      <main className={`${caixa} items-center justify-center text-center`}>
        <p className="text-[14px] font-bold uppercase tracking-[0.12em] text-marca">{estado.criadorNome} vs {sou === 'criador' ? adversario?.nome ?? 'Adversário' : eu?.nome}</p>
        <div className="my-6 flex size-40 items-center justify-center rounded-full bg-gradient-to-br from-[#2f7260] to-[#0f2d25] text-[84px] font-extrabold text-white" aria-live="assertive">{falta > 0 ? falta : 'Já!'}</div>
        <p className="text-[14px] text-texto-2">{resumo}</p>
        {!logado && <AvisoConvidado token={token} />}
      </main>
    )
  }

  // 4) Resultado.
  if (fase === 'terminado' && eu && adversario) {
    const venci = eu.certas > adversario.certas || (eu.certas === adversario.certas && (eu.tempoMs ?? Infinity) < (adversario.tempoMs ?? Infinity))
    const empate = eu.certas === adversario.certas && eu.tempoMs === adversario.tempoMs
    const titulo = empate ? 'Empate!' : venci ? 'Ganhaste!' : 'Perdeste, por pouco.'
    return (
      <main className={caixa}>
        <section className={`${cabecalho} text-center`}>
          <Trophy size={34} className="mx-auto text-[#7fe0b4]" aria-hidden />
          <h1 className="mt-2 text-[28px] font-extrabold">{titulo}</h1>
          <p className="mt-1 text-[13px] text-white/75">{resumo}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-left">
            {[{ j: eu, tu: true }, { j: adversario, tu: false }].map(({ j, tu }) => (
              <div key={tu ? 'eu' : 'ele'} className={`rounded-2xl p-3 ${tu ? 'bg-white text-[#12362d]' : 'bg-white/12'}`}>
                <p className="truncate text-[12px] font-bold opacity-80">{tu ? 'Tu' : j.nome}</p>
                <p className="mt-0.5 text-[32px] font-extrabold leading-none">{j.certas}<small className="text-[14px] opacity-70"> /{total}</small></p>
                <p className="mt-1 flex items-center gap-1 text-[12px] opacity-80"><Timer size={12} aria-hidden /> {formatarTempo(j.tempoMs)}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-white/70">Empates na pontuação decidem-se pelo tempo.</p>
        </section>
        {(eu.desistiu || adversario.desistiu) && <p className="rounded-xl bg-marca-suave px-3 py-2 text-[13px] text-marca">{eu.desistiu ? 'Desististe a meio: as questões que faltavam contaram como erradas.' : `${adversario.nome} desistiu a meio: as questões que faltavam contaram como erradas.`}</p>}
        {revisao.length > 0 && (
          <section aria-label="Revisão do duelo" className="space-y-3">
            <h2 className="text-[17px] font-extrabold">Revê as questões</h2>
            {revisao.map((q) => {
              const letra = (id: string | null) => (id ? LETRAS[Math.max(0, q.opcoes.findIndex((o) => o.id === id))] : '—')
              return (
                <details key={q.posicao} className="rounded-2xl border border-linha bg-white p-3.5" open={q.minha !== q.certaId}>
                  <summary className="flex cursor-pointer items-center gap-2 text-[14px] font-semibold">
                    <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-white ${q.minha === q.certaId ? 'bg-sucesso' : 'bg-erro'}`}>{q.minha === q.certaId ? <Check size={13} aria-hidden /> : <X size={13} aria-hidden />}</span>
                    Questão {q.posicao + 1} · {q.disciplina}
                  </summary>
                  <div className="mt-2 space-y-2 text-[14.5px]">
                    {q.imagens.map((im, i) => <QuestionImage key={im.url + i} image={im} />)}
                    <QuestionStatement text={q.enunciado} />
                    <p className="text-[13px] text-texto-2">Tu: <b>{letra(q.minha)}</b> · {adversario.nome}: <b>{letra(q.dele)}</b> · Certa: <b className="text-sucesso">{letra(q.certaId)}</b></p>
                    {q.opcoes.filter((o) => o.id === q.certaId).map((o) => <div key={o.id} className="rounded-xl bg-sucesso-suave px-3 py-2">{o.image && <QuestionImage image={o.image} zoomable={false} />}{o.body && <MathText text={o.body} />}</div>)}
                    {q.explicacao && <div className="rounded-xl bg-superficie-2 px-3 py-2.5 leading-6"><MathText text={q.explicacao} />{q.imagensExplicacao.map((im, i) => <div key={im.url + i} className="mt-2"><QuestionImage image={im} /></div>)}</div>}
                  </div>
                </details>
              )
            })}
          </section>
        )}
        {!logado && (
          <div className="sf p-4"><b>Guarda o teu progresso</b><p className="mb-3 mt-1 text-[13.5px] text-texto-2">Cria a tua conta grátis para treinar para o exame. Tu e quem te convidou ganham vantagens.</p><div className="flex gap-2"><Link href={`/sign-up?next=${encodeURIComponent(`/duelo/${token}`)}`} className="btn btn-primario flex-1">Criar conta <ArrowRight size={16} aria-hidden /></Link><Link href={`/sign-in?next=${encodeURIComponent(`/duelo/${token}`)}`} className="btn btn-secundario flex-1">Entrar</Link></div></div>
        )}
        {erro && <p role="alert" className="text-[14px] text-erro-texto">{erro}</p>}
        {logado && <button type="button" onClick={() => void revanche()} disabled={ocupado} className="btn btn-primario btn-grande"><RotateCcw size={16} aria-hidden /> {ocupado ? 'A criar…' : 'Revanche'}</button>}
        {logado && <Link href="/aluno/duelo" className="btn btn-secundario">Voltar aos duelos</Link>}
      </main>
    )
  }

  // 5) A jogar: placar ao vivo em cima, questão no mesmo formato do Simulador.
  const placar = (
    <div className="grid grid-cols-2 gap-2" aria-label="Placar ao vivo">
      {[{ rotulo: 'Tu', j: eu, tu: true }, { rotulo: adversario?.nome ?? 'Adversário', j: adversario, tu: false }].map(({ rotulo, j, tu }) => (
        <div key={rotulo + String(tu)} className={`rounded-2xl p-2.5 ${tu ? 'bg-marca text-white' : 'bg-marca-suave text-marca'}`}>
          <div className="flex items-center justify-between text-[12px] font-bold"><span className="truncate">{rotulo}</span><span>{j?.certas ?? 0} certas</span></div>
          <div className={`mt-1.5 h-1.5 overflow-hidden rounded-full ${tu ? 'bg-white/25' : 'bg-marca/15'}`}><div className={`h-full rounded-full transition-all ${tu ? 'bg-white' : 'bg-marca'}`} style={{ width: `${((j?.respondidas ?? 0) / total) * 100}%` }} /></div>
          <p className="mt-1 text-[11px] opacity-80">{j?.terminou ? 'Terminou' : `${j?.respondidas ?? 0} de ${total}`}</p>
        </div>
      ))}
    </div>
  )

  if (euTerminei) {
    return (
      <main className={caixa}>
        {placar}
        <section className={`${cabecalho} text-center`}>
          <Hourglass size={26} className="mx-auto" aria-hidden />
          <h1 className="mt-2 text-[22px] font-extrabold">Acabaste: {eu?.certas} de {total}</h1>
          <p className="mt-1 text-[14px] text-white/80">{config.modo === 'tempo_real' ? `A aguardar que ${adversario?.nome ?? 'o adversário'} acabe…` : `${adversario?.nome ?? 'O adversário'} ainda não terminou. Voltas aqui para ver o resultado.`}</p>
        </section>
        {!logado && <AvisoConvidado token={token} />}
        {logado && <Link href="/aluno/duelo" className="btn btn-secundario">Sair</Link>}
      </main>
    )
  }

  if (!questao) return <main className={caixa}><p className="text-texto-2">A carregar a questão…</p></main>
  const opcoesComImagem = questao.opcoes.some((o) => o.image)
  const certaLetra = feedback ? LETRAS[Math.max(0, questao.opcoes.findIndex((o) => o.id === feedback.certaId))] : null
  const ultimo = indice + 1 >= total
  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-[640px] flex-col gap-3 px-4 pb-6 pt-4">
      {placar}
      {!logado && questao && indice === 0 && !feedback && <AvisoConvidado token={token} />}
      <div className="flex items-center gap-3 text-[13px] text-texto-2">
        <span className="font-semibold text-texto">Questão {indice + 1} de {total}</span>
        {restam !== null && <span className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${restam <= 5 ? 'bg-erro-suave text-erro-texto' : 'bg-marca-suave text-marca'}`}><Timer size={13} aria-hidden />{restam}s</span>}
      </div>
      <section aria-label="Questão" className="rounded-2xl border border-linha bg-white px-4 pb-4 pt-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-marca">{questao.disciplina}</p>
        {questao.imagens.length > 0 && <div className="mt-2 space-y-2">{questao.imagens.map((im, i) => <QuestionImage key={im.url + i} image={im} priority={i === 0} />)}</div>}
        <div className="mt-2.5"><QuestionStatement text={questao.enunciado} /></div>
      </section>
      <div className={`grid gap-2 ${opcoesComImagem ? 'grid-cols-2' : ''}`} role="radiogroup" aria-label="Respostas">
        {questao.opcoes.map((o, i) => {
          const marcada = escolhida === o.id
          const certa = Boolean(feedback) && feedback?.certaId === o.id
          const errada = Boolean(feedback) && feedback?.escolhida === o.id && !certa
          const tom = certa ? 'bg-sucesso-suave' : errada ? 'bg-erro-suave' : marcada ? 'bg-marca-suave ring-1 ring-marca/40' : 'bg-white hover:bg-superficie-2'
          return (
            <button key={o.id} type="button" role="radio" aria-checked={marcada} disabled={Boolean(feedback) || ocupado} onClick={() => setEscolhida(o.id)} className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors disabled:cursor-default ${tom} ${feedback && !certa && !errada ? 'opacity-50' : ''}`}>
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${certa ? 'bg-sucesso text-white' : errada ? 'bg-erro text-white' : marcada ? 'bg-marca text-white' : 'bg-marca/[0.08] text-marca'}`}>{certa ? <Check size={14} aria-hidden /> : errada ? <X size={14} aria-hidden /> : LETRAS[i]}</span>
              <span className="min-w-0 flex-1 space-y-1.5 text-[15px] leading-6 text-texto">
                {o.image && <QuestionImage image={o.image} zoomable={false} />}
                {o.body && <span className="block"><MathText text={o.body} /></span>}
              </span>
            </button>
          )
        })}
      </div>
      {feedback && (
        <section role="status" aria-live="polite" className={`space-y-2 rounded-2xl p-3.5 ${feedback.certa ? 'bg-sucesso-suave' : 'bg-erro-suave'}`}>
          <div className="flex items-center gap-3">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-white ${feedback.certa ? 'bg-sucesso' : 'bg-erro'}`}>{feedback.certa ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}</span>
            <span className="text-[15px] font-bold">{feedback.certa ? 'Acertaste!' : feedback.escolhida === null ? `Sem tempo. A certa é a ${certaLetra}.` : `Errado. A certa é a ${certaLetra}.`}</span>
          </div>
          {feedback.explicacao ? (
            <div className="rounded-xl bg-white/70 px-3 py-2.5 text-[14.5px] leading-6 text-texto">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-marca">Como se resolve</p>
              <MathText text={feedback.explicacao} />
              {feedback.imagens.length > 0 && <div className="mt-2 space-y-2">{feedback.imagens.map((im, i) => <QuestionImage key={im.url + i} image={im} />)}</div>}
            </div>
          ) : <p className="text-[13px] text-texto-2">Esta questão ainda não tem explicação escrita. Compara a tua resposta com a certa acima.</p>}
        </section>
      )}
      {erro && <p role="alert" className="rounded-xl bg-erro-suave px-3 py-2 text-[13px] text-erro-texto">{erro}</p>}
      {feedback ? (
        config.modo === 'assincrono' ? <button type="button" onClick={() => void seguinte()} className="btn btn-primario btn-grande">{ultimo ? 'Ver resultado' : 'Seguinte'} <ArrowRight size={16} aria-hidden /></button> : <div className="space-y-1.5"><button type="button" onClick={() => void seguinte()} disabled={revisaoRestam > REVISAO_S - PODE_SALTAR_S} className="btn btn-primario btn-grande">{ultimo ? 'Ver resultado' : 'Seguinte'} <ArrowRight size={16} aria-hidden /></button><p className="text-center text-[12.5px] text-texto-2">Lê a correção. Segue sozinho em {revisaoRestam}s.</p></div>
      ) : (
        <button type="button" onClick={() => escolhida && void enviar(escolhida)} disabled={!escolhida || ocupado} className="btn btn-primario btn-grande"><Check size={16} aria-hidden /> Responder</button>
      )}
      {confirmaSair ? (
        <div role="alertdialog" aria-label="Desistir do duelo" className="rounded-xl border border-erro/30 bg-erro-suave p-3 text-[13.5px]">
          <p className="font-semibold">Desistir agora? As questões que faltam contam como erradas e o duelo termina para ti.</p>
          <div className="mt-2 flex gap-2"><button type="button" onClick={() => void desistir()} disabled={ocupado} className="btn btn-secundario flex-1">Desistir</button><button type="button" onClick={() => setConfirmaSair(false)} className="btn btn-primario flex-1">Continuar a jogar</button></div>
        </div>
      ) : <button type="button" onClick={() => setConfirmaSair(true)} className="mx-auto text-[12.5px] text-texto-2 underline underline-offset-2">Desistir do duelo</button>}
    </main>
  )
}
