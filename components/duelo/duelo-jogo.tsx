'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Check, Swords, Trophy, X } from 'lucide-react'
import type { EstadoDuelo } from '@/lib/duelo'

type Feedback = { escolhida: string; certaId: string; certa: boolean }

// O jogo do duelo: 10 questões, resposta confirmada no servidor a cada toque. Serve para quem tem conta e para convidados.
export function DueloJogo({ inicial, token, logado, nomeInicial }: { inicial: EstadoDuelo; token: string; logado: boolean; nomeInicial: string }) {
  const [estado, setEstado] = useState(inicial)
  const [nome, setNome] = useState(nomeInicial)
  const [erro, setErro] = useState<string | null>(null)
  const [a_entrar, setAEntrar] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [enviando, setEnviando] = useState(false)

  const recarregar = useCallback(async () => {
    const r = await fetch(`/api/duelo/${token}`, { cache: 'no-store' }).catch(() => null)
    if (r?.ok) setEstado(((await r.json()) as { estado: EstadoDuelo }).estado)
  }, [token])

  const eu = estado.eu
  const adversario = estado.jogadores.find((j) => !j.eu)
  const indice = eu ? Math.min(eu.respondidas, estado.questoes.length - 1) : 0
  const questao = estado.questoes[indice]
  const terminei = Boolean(eu?.terminou)

  // Enquanto o outro jogador não acaba, vai vendo o estado.
  useEffect(() => {
    if (!terminei || adversario?.terminou) return
    const id = window.setInterval(() => void recarregar(), 6000)
    return () => window.clearInterval(id)
  }, [terminei, adversario?.terminou, recarregar])

  async function entrar() {
    setAEntrar(true)
    setErro(null)
    try {
      const r = await fetch(`/api/duelo/${token}/entrar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome }) })
      const d = (await r.json().catch(() => ({}))) as { error?: string }
      if (!r.ok) throw new Error(d.error || 'Não foi possível entrar.')
      await recarregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível entrar.')
    } finally {
      setAEntrar(false)
    }
  }

  async function responder(opcaoId: string) {
    if (enviando || feedback) return
    setEnviando(true)
    try {
      const r = await fetch(`/api/duelo/${token}/responder`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ posicao: indice, opcaoId }) })
      const d = (await r.json().catch(() => ({}))) as { certa?: boolean; opcaoCertaId?: string; error?: string }
      if (!r.ok || d.certa === undefined || !d.opcaoCertaId) throw new Error(d.error || 'Não foi possível guardar a resposta.')
      setFeedback({ escolhida: opcaoId, certaId: d.opcaoCertaId, certa: d.certa })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível guardar a resposta.')
    } finally {
      setEnviando(false)
    }
  }

  async function seguinte() {
    setFeedback(null)
    setErro(null)
    await recarregar()
  }

  const caixa = 'mx-auto flex min-h-[100dvh] w-full max-w-[520px] flex-col gap-4 px-5 py-6'

  if (estado.expirado && !terminei) {
    return <main className={caixa}><h1 className="text-[22px] font-extrabold">Este duelo expirou</h1><p className="text-texto-2">Os duelos duram 48 horas. Pede ao teu amigo um novo link.</p><Link href="/" className="btn btn-primario">Ir para o Twisisa</Link></main>
  }

  if (!eu) {
    return (
      <main className={caixa}>
        <section className="rounded-3xl bg-gradient-to-br from-[#2f7260] via-[#1d4d41] to-[#0f2d25] p-5 text-white">
          <Swords size={28} aria-hidden />
          <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">{estado.criadorNome} desafiou-te</h1>
          <p className="mt-2 text-[14px] text-white/80">10 questões iguais para os dois. Quem acertar mais, ganha. Não precisas de conta para jogar.</p>
        </section>
        {!logado && (
          <label className="flex flex-col gap-1.5 text-[14px] font-semibold">Como te chamas?
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} placeholder="O teu nome" className="h-12 rounded-xl border border-linha bg-white px-3 text-[16px] font-normal outline-none focus:border-marca" />
          </label>
        )}
        {erro && <p role="alert" className="text-[14px] text-erro-texto">{erro}</p>}
        <button type="button" onClick={() => void entrar()} disabled={a_entrar || (!logado && nome.trim().length < 1)} className="btn btn-primario btn-grande">{a_entrar ? 'A entrar…' : 'Aceitar o desafio'}</button>
      </main>
    )
  }

  if (terminei) {
    const meus = eu.certas
    const deles = adversario?.terminou ? adversario.certas : null
    const resultado = deles === null ? 'espera' : meus > deles ? 'ganhaste' : meus < deles ? 'perdeste' : 'empate'
    return (
      <main className={caixa}>
        <section className="rounded-3xl bg-gradient-to-br from-[#2f7260] via-[#1d4d41] to-[#0f2d25] p-5 text-center text-white">
          <Trophy size={32} className="mx-auto text-[#7fe0b4]" aria-hidden />
          <h1 className="mt-2 text-[26px] font-extrabold">{resultado === 'ganhaste' ? 'Ganhaste!' : resultado === 'perdeste' ? 'Quase!' : resultado === 'empate' ? 'Empate!' : 'Acabaste!'}</h1>
          <p className="mt-1 text-[40px] font-extrabold leading-none">{meus}<small className="text-[18px] opacity-70"> / {estado.questoes.length}</small></p>
          <p className="mt-2 text-[14px] text-white/80">{deles === null ? `A aguardar que ${adversario?.nome ?? 'o adversário'} acabe…` : `${adversario?.nome ?? 'Adversário'} fez ${deles}.`}</p>
        </section>
        {!logado && (
          <div className="sf p-4"><b>Guarda o teu progresso</b><p className="mb-3 mt-1 text-[13.5px] text-texto-2">Cria a tua conta grátis para treinar para o exame. Tu e quem te convidou ganham vantagens.</p><Link href={`/sign-up?next=${encodeURIComponent(`/duelo/${token}`)}`} className="btn btn-primario w-full">Criar conta <ArrowRight size={16} aria-hidden /></Link></div>
        )}
        {logado && <Link href="/aluno/duelo" className="btn btn-primario">Voltar aos duelos</Link>}
      </main>
    )
  }

  if (!questao) return <main className={caixa}><p>Este duelo não tem questões.</p></main>
  return (
    <main className={caixa}>
      <div className="flex items-center gap-3"><span className="rounded-full bg-marca-suave px-3 py-1 text-[12px] font-bold text-marca">Duelo</span><span className="flex-1 text-right text-[13px] text-texto-2">{indice + 1} de {estado.questoes.length}</span></div>
      <div className="h-2 overflow-hidden rounded-md bg-superficie-2"><div className="h-full rounded-md bg-marca transition-all" style={{ width: `${((indice + (feedback ? 1 : 0)) / estado.questoes.length) * 100}%` }} /></div>
      <h1 className="sf p-4 text-[18px] font-bold leading-[1.35]">{questao.enunciado}</h1>
      <div className="grid gap-2" role="group" aria-label="Opções">
        {questao.opcoes.map((o, k) => {
          const certa = feedback?.certaId === o.id
          const errada = feedback?.escolhida === o.id && !feedback.certa
          return (
            <button key={o.id} type="button" disabled={Boolean(feedback) || enviando} onClick={() => void responder(o.id)} className={`flex min-h-[56px] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[15px] ${certa ? 'border-marca bg-marca-suave' : errada ? 'border-erro bg-erro-suave' : 'border-linha bg-white'}`}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marca-suave text-[13px] font-bold text-marca">{'ABCDE'[k]}</span>
              <span className="flex-1">{o.texto}</span>
              {certa && <Check size={18} className="text-marca" aria-hidden />}
              {errada && <X size={18} className="text-erro-texto" aria-hidden />}
            </button>
          )
        })}
      </div>
      {erro && <p role="alert" className="text-[14px] text-erro-texto">{erro}</p>}
      {feedback && <button type="button" onClick={() => void seguinte()} className="btn btn-primario btn-grande">{indice + 1 >= estado.questoes.length ? 'Ver resultado' : 'Seguinte'} <ArrowRight size={16} aria-hidden /></button>}
    </main>
  )
}
