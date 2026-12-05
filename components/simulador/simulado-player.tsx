'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock, Flag, LayoutGrid, Send, X } from 'lucide-react'
import { QuestionImage } from '@/components/simulador/question-image'
import { QuestionStatement } from '@/components/simulador/question-statement'
import { MathText } from '@/lib/math-text'
import { finishSession, reportExit, saveAnswer } from '@/app/aluno/simulador/actions'
import { relogioLongo } from '@/lib/simulado-regras'
import type { PlayData } from '@/lib/simulator-shared'

const LETTERS = ['A', 'B', 'C', 'D', 'E']

// Prova: um relógio do servidor, navegação livre, resposta alterável e nenhuma correção antes da entrega.
export function SimuladoPlayer({ data, studentName }: { data: PlayData; studentName: string }) {
  const router = useRouter()
  const [items, setItems] = useState(data.items)
  const [index, setIndex] = useState(0)
  const [flags, setFlags] = useState<number[]>([])
  const [panel, setPanel] = useState<'mapa' | 'entregar' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [left, setLeft] = useState(() => Math.max(0, ((data.endsAt ?? 0) - data.serverNow) / 1000))
  const finishing = useRef(false)
  const key = `tw:prova:${data.id}`

  const finish = useCallback(async () => {
    if (finishing.current) return
    finishing.current = true
    setBusy(true)
    const res = await finishSession({ attemptId: data.id }).catch(() => null)
    if (res?.ok) return router.refresh()
    finishing.current = false
    setBusy(false)
    setError(res?.message ?? 'Sem ligação. Tenta entregar outra vez.')
  }, [data.id, router])

  useEffect(() => {
    // O relógio parte da hora do servidor: mudar a hora do telemóvel não dá mais tempo.
    const skew = Date.now() - data.serverNow
    let nextTry = 0
    const tick = setInterval(() => {
      const seconds = Math.max(0, ((data.endsAt ?? 0) - (Date.now() - skew)) / 1000)
      setLeft(seconds)
      if (seconds <= 0 && Date.now() >= nextTry) {
        nextTry = Date.now() + 5000
        void finish()
      }
    }, 500)
    return () => clearInterval(tick)
  }, [data.endsAt, data.serverNow, finish])

  useEffect(() => {
    let since: number | null = null
    const onChange = () => {
      if (document.hidden) since = Date.now()
      else if (since !== null) {
        void reportExit({ attemptId: data.id, seconds: (Date.now() - since) / 1000 }).catch(() => undefined)
        since = null
      }
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [data.id])

  useEffect(() => {
    try { setFlags(JSON.parse(localStorage.getItem(key) ?? '[]')) } catch {}
  }, [key])

  function toggleFlag(position: number) {
    setFlags((list) => {
      const next = list.includes(position) ? list.filter((p) => p !== position) : [...list, position]
      try { localStorage.setItem(key, JSON.stringify(next)) } catch {}
      return next
    })
  }

  const item = items[index]
  const answered = items.filter((i) => i.selectedOptionId).length

  async function choose(optionId: string) {
    if (busy || item.selectedOptionId === optionId) return
    setBusy(true)
    setError(null)
    const res = await saveAnswer({ attemptId: data.id, position: item.position, optionId }).catch(() => null)
    setBusy(false)
    if (res?.ok) setItems((list) => list.map((i) => (i.position === item.position ? { ...i, selectedOptionId: optionId } : i)))
    else {
      setError(res?.message ?? 'Sem ligação: a resposta não ficou guardada. Toca outra vez.')
      if (res && !res.ok && res.timeUp) router.refresh()
    }
  }

  return (
    <main className="fixed inset-0 flex select-none flex-col bg-fundo text-texto">
      <header className="mx-auto flex w-full max-w-[640px] flex-none items-center gap-2 px-4 py-2">
        <Link href="/aluno/simulador" aria-label="Sair (o relógio continua)" className="btn btn-icone -ml-2"><X size={20} aria-hidden /></Link>
        <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{data.subject ?? 'Simulador'}{data.variant ? ` · ${data.variant}` : ''}</p>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-bold tabular-nums ${left <= 600 ? 'bg-aviso-suave text-aviso' : 'bg-marca-suave text-marca'}`}><Clock size={13} aria-hidden />{relogioLongo(left)}</span>
      </header>

      <div className="relative min-h-0 flex-1 overflow-y-auto">
        {/* Marca de água com o nome: torna visível de quem é uma fotografia partilhada. */}
        <p aria-hidden className="pointer-events-none absolute inset-x-0 top-1/3 -rotate-12 text-center text-2xl font-bold opacity-[0.07]">{studentName}</p>
        <div className="mx-auto w-full max-w-[640px] px-4 py-3">
          {panel === 'mapa' ? (
            <div className="grid grid-cols-5 gap-2" aria-label="Mapa de questões">
              {items.map((q, i) => (
                <button key={q.position} type="button" onClick={() => { setIndex(i); setPanel(null) }} aria-label={`Questão ${i + 1}${q.selectedOptionId ? ', respondida' : ''}${flags.includes(q.position) ? ', marcada' : ''}`} className={`relative h-12 rounded-xl border text-[14px] font-semibold ${q.selectedOptionId ? 'border-marca bg-marca text-white' : 'border-linha bg-white'}`}>
                  {i + 1}
                  {flags.includes(q.position) && <Flag size={11} aria-hidden className="absolute right-1 top-1 text-aviso" fill="currentColor" />}
                </button>
              ))}
            </div>
          ) : panel === 'entregar' ? (
            <section className="rounded-2xl border border-linha bg-white p-4">
              <h2 className="text-[17px] font-semibold">Entregar a prova?</h2>
              <p className="mt-1 text-sm text-texto-2">Respondeste {answered} de {items.length}. Depois de entregar não podes voltar.</p>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={finish} disabled={busy} className="btn btn-primario gap-1.5"><Send size={15} aria-hidden />Entregar</button>
                <button type="button" onClick={() => setPanel(null)} className="btn btn-terciario">Continuar a prova</button>
              </div>
            </section>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-texto-2">Questão {index + 1} de {items.length}</p>
                <button type="button" onClick={() => toggleFlag(item.position)} aria-pressed={flags.includes(item.position)} className="btn btn-terciario gap-1.5 text-[13px]"><Flag size={14} aria-hidden fill={flags.includes(item.position) ? 'currentColor' : 'none'} />Rever depois</button>
              </div>
              <section className="mt-1 rounded-2xl border border-linha bg-white p-4">
                {item.images.map((image, i) => <QuestionImage key={image.url + i} image={image} />)}
                <QuestionStatement text={item.statement} />
              </section>
              <div role="radiogroup" aria-label="Respostas" className="mt-3 grid gap-2">
                {item.options.map((option, i) => {
                  const on = item.selectedOptionId === option.id
                  return (
                    <button key={option.id} type="button" role="radio" aria-checked={on} onClick={() => void choose(option.id)} className={`flex min-h-[48px] items-center gap-3 rounded-xl px-3 py-2 text-left ${on ? 'bg-marca-suave ring-1 ring-marca' : 'bg-white'}`}>
                      <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${on ? 'bg-marca text-white' : 'bg-superficie-2 text-marca'}`}>{on ? <Check size={14} aria-hidden /> : LETTERS[i]}</span>
                      <span className="min-w-0 flex-1 text-[15px] leading-6">
                        {option.image && <QuestionImage image={option.image} zoomable={false} />}
                        {option.body && <MathText text={option.body} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <footer className="mx-auto w-full max-w-[640px] flex-none px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        {error && <p role="alert" className="mb-2 rounded-xl bg-erro-suave px-3 py-2 text-[13px] text-erro-texto">{error}</p>}
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Anterior" disabled={index === 0} onClick={() => { setIndex(index - 1); setPanel(null) }} className="btn btn-secundario disabled:opacity-40"><ArrowLeft size={18} aria-hidden /></button>
          <button type="button" onClick={() => setPanel(panel === 'mapa' ? null : 'mapa')} className="btn btn-secundario gap-1.5"><LayoutGrid size={16} aria-hidden />{answered}/{items.length}</button>
          <button type="button" onClick={() => setPanel('entregar')} className="btn btn-primario gap-1.5"><Send size={15} aria-hidden />Entregar</button>
          <button type="button" aria-label="Seguinte" disabled={index === items.length - 1} onClick={() => { setIndex(index + 1); setPanel(null) }} className="btn btn-secundario disabled:opacity-40"><ArrowRight size={18} aria-hidden /></button>
        </div>
      </footer>
    </main>
  )
}
