'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Minus, Plus, Swords, Timer, Zap } from 'lucide-react'
import { useFeedback } from '@/components/feedback-provider'
import { MAX_QUESTOES, MIN_QUESTOES, PADRAO_QUESTOES, type DisciplinaOpcao, type ModoDuelo } from '@/lib/duelo-regras'

const TEMPOS = [{ valor: 0, rotulo: 'Sem tempo' }, { valor: 30, rotulo: '30 s' }, { valor: 60, rotulo: '60 s' }, { valor: 90, rotulo: '90 s' }]

// Configurar o duelo: disciplina, número de questões (5 a 40, 10 por omissão), tipo e tempo por questão.
export function CriarDuelo({ disciplinas }: { disciplinas: DisciplinaOpcao[] }) {
  const router = useRouter()
  const aviso = useFeedback()
  const [disciplinaId, setDisciplinaId] = useState<string>('')
  const [total, setTotal] = useState(PADRAO_QUESTOES)
  const [modo, setModo] = useState<ModoDuelo>('tempo_real')
  const [segundos, setSegundos] = useState(0)
  const [a_criar, setACriar] = useState(false)

  const escolhida = disciplinas.find((d) => d.id === disciplinaId)
  const maximo = Math.min(MAX_QUESTOES, escolhida ? escolhida.questoes : Math.max(MIN_QUESTOES, disciplinas.reduce((s, d) => s + d.questoes, 0)))
  const valor = Math.min(total, maximo)

  async function criar() {
    setACriar(true)
    try {
      const r = await fetch('/api/duelo/criar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ disciplinaId: disciplinaId || null, total: valor, modo, segundos: segundos || null }) })
      const d = (await r.json().catch(() => ({}))) as { token?: string; error?: string }
      if (!r.ok || !d.token) throw new Error(d.error || 'Não foi possível criar o duelo.')
      router.push(`/duelo/${d.token}`)
    } catch (e) {
      aviso.error(e instanceof Error ? e.message : 'Não foi possível criar o duelo.')
      setACriar(false)
    }
  }

  const rotulo = 'mb-1.5 block text-[12px] font-bold uppercase tracking-[0.08em] text-white/70'
  const chip = (ativo: boolean) => `h-10 flex-1 rounded-xl px-2 text-[13.5px] font-bold ${ativo ? 'bg-white text-[#12362d]' : 'bg-white/12 text-white'}`
  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor="duelo-disc" className={rotulo}>Disciplina</label>
        <select id="duelo-disc" value={disciplinaId} onChange={(e) => setDisciplinaId(e.target.value)} className="h-12 w-full rounded-xl bg-white px-3 text-[15px] font-semibold text-[#12362d]">
          <option value="">Mistura de todas</option>
          {disciplinas.map((d) => <option key={d.id} value={d.id}>{d.nome} ({d.questoes})</option>)}
        </select>
      </div>
      <div>
        <span className={rotulo}>Questões</span>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setTotal(Math.max(MIN_QUESTOES, valor - 1))} aria-label="Menos uma questão" className="flex size-11 items-center justify-center rounded-xl bg-white/12 text-white"><Minus size={18} aria-hidden /></button>
          <input type="range" min={MIN_QUESTOES} max={Math.max(MIN_QUESTOES, maximo)} value={valor} onChange={(e) => setTotal(Number(e.target.value))} aria-label="Número de questões" className="h-2 flex-1 accent-[#7fe0b4]" />
          <button type="button" onClick={() => setTotal(Math.min(maximo, valor + 1))} aria-label="Mais uma questão" className="flex size-11 items-center justify-center rounded-xl bg-white/12 text-white"><Plus size={18} aria-hidden /></button>
          <b className="w-9 text-center text-[22px]">{valor}</b>
        </div>
        <p className="mt-1 text-[12px] text-white/65">De {MIN_QUESTOES} a {MAX_QUESTOES}{escolhida ? ` (esta disciplina tem ${escolhida.questoes})` : ''}.</p>
      </div>
      <div>
        <span className={rotulo}>Tipo de duelo</span>
        <div className="flex gap-2" role="radiogroup" aria-label="Tipo de duelo">
          <button type="button" role="radio" aria-checked={modo === 'tempo_real'} onClick={() => setModo('tempo_real')} className={chip(modo === 'tempo_real')}><Zap size={14} className="mr-1 inline" aria-hidden />Tempo real</button>
          <button type="button" role="radio" aria-checked={modo === 'assincrono'} onClick={() => setModo('assincrono')} className={chip(modo === 'assincrono')}><Timer size={14} className="mr-1 inline" aria-hidden />Até 48 h</button>
        </div>
        <p className="mt-1 text-[12px] text-white/65">{modo === 'tempo_real' ? 'Os dois jogam ao mesmo tempo, com placar ao vivo.' : 'Cada um joga quando puder, em 48 horas.'}</p>
      </div>
      <div>
        <span className={rotulo}>Tempo por questão</span>
        <div className="flex gap-2" role="radiogroup" aria-label="Tempo por questão">
          {TEMPOS.map((t) => <button key={t.valor} type="button" role="radio" aria-checked={segundos === t.valor} onClick={() => setSegundos(t.valor)} className={chip(segundos === t.valor)}>{t.rotulo}</button>)}
        </div>
      </div>
      <button type="button" onClick={() => void criar()} disabled={a_criar || disciplinas.length === 0} className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-white text-[16px] font-extrabold text-[#12362d] disabled:opacity-50"><Swords size={18} aria-hidden /> {a_criar ? 'A criar…' : 'Criar duelo e convidar'}</button>
      {disciplinas.length === 0 && <p className="text-[13px] text-white/75">Ainda não há questões suficientes para um duelo.</p>}
    </div>
  )
}
