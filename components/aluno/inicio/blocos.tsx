import Link from 'next/link'
import { ArrowRight, BookOpen, FileCheck2, FileText, Flame, Layers, Sparkles, Swords, Target, Timer, type LucideIcon } from 'lucide-react'
import { MODO_UI } from '@/components/simulador/modos'
import { plural } from '@/lib/desafios-regras'
import { relativeTime } from '@/lib/relative-time'
import { MODE_META, type AttemptMode } from '@/lib/simulator-shared'

const titulo = 'mb-2 ml-1 text-[15px] font-bold text-texto [font-family:inherit]'

// A meta do dia: compacto, um só botão.
export function MetaHero({ goal, answered, contexto }: { goal: number; answered: number; contexto: string }) {
  const raio = 28
  const volta = 2 * Math.PI * raio
  const feitas = Math.min(answered, goal)
  return (
    <section aria-label="Hoje" className="flex items-center gap-3.5 rounded-[20px] bg-gradient-to-br from-[#2f7260] via-marca to-[#12362d] p-3.5 text-white">
      <svg width="68" height="68" viewBox="0 0 72 72" role="img" aria-label={`${feitas} de ${goal} questões hoje`} className="shrink-0">
        <circle cx="36" cy="36" r={raio} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="7" />
        <circle cx="36" cy="36" r={raio} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${goal > 0 ? (volta * feitas) / goal : 0} ${volta}`} transform="rotate(-90 36 36)" />
        <text x="36" y="41" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor">{feitas}/{goal}</text>
      </svg>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-white/75">{contexto}</p>
        <p className="text-[16px] font-semibold leading-6">{answered >= goal ? 'Meta cumprida' : `Faltam ${plural(goal - answered, 'questão', 'questões')}`}</p>
        <Link href="/aluno/simulador" className="mt-1.5 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-[14px] font-bold text-marca no-underline">
          {answered >= goal ? 'Praticar mais' : 'Praticar'}<ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  )
}

// Só números reais: o que não existe não aparece.
export function Numeros({ sequencia, integrado, acertos }: { sequencia: number | null; integrado: boolean; acertos: number | null }) {
  const itens: { icon: LucideIcon; valor: string; rotulo: string }[] = []
  if (sequencia !== null) itens.push({ icon: Flame, valor: plural(sequencia, 'dia', 'dias'), rotulo: 'Sequência' })
  if (integrado) itens.push({ icon: Timer, valor: 'Em breve', rotulo: 'Integrado' })
  if (acertos !== null) itens.push({ icon: Target, valor: `${acertos}%`, rotulo: 'Acertos' })
  if (itens.length === 0) return null
  return (
    <ul className="flex gap-2.5">
      {itens.map(({ icon: Icon, valor, rotulo }) => (
        <li key={rotulo} className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl border border-linha bg-white px-1 py-2.5 text-center">
          <Icon size={18} className="text-marca" aria-hidden />
          <span className="whitespace-nowrap text-[15px] font-bold leading-5 text-texto">{valor}</span>
          <span className="text-[12px] leading-4 text-texto-2">{rotulo}</span>
        </li>
      ))}
    </ul>
  )
}

export function OutrosServicos({ estudo, duelo }: { estudo: 'active' | 'soon' | null; duelo: 'active' | 'soon' | null }) {
  const itens: { icon: LucideIcon; rotulo: string; href: string | null; cor: string }[] = [{ icon: BookOpen, rotulo: 'Exames', href: '/biblioteca/exames', cor: 'text-marca' }]
  // Ainda não há página para estes dois: mostram-se como «Em breve», sem ligação.
  if (estudo) itens.push({ icon: Layers, rotulo: 'Estudo temático', href: null, cor: 'text-ajuda' })
  if (duelo) itens.push({ icon: Swords, rotulo: 'Modo duelo', href: null, cor: 'text-aviso' })
  itens.push({ icon: Sparkles, rotulo: 'Jonas', href: '/aluno/jonas', cor: 'text-assistente' })
  const caixa = 'flex h-[88px] flex-col items-center justify-center gap-1 rounded-2xl border border-linha bg-white text-center text-[14px] font-semibold text-texto no-underline'
  return (
    <section aria-label="Outros serviços">
      <h2 className={titulo}>Outros serviços</h2>
      <ul className="grid grid-cols-2 gap-2.5">
        {itens.map(({ icon: Icon, rotulo, href, cor }) => {
          const dentro = (<><Icon size={24} className={cor} aria-hidden />{rotulo}{!href && <span className="text-[11px] font-medium leading-3 text-texto-2">Em breve</span>}</>)
          return <li key={rotulo}>{href ? <Link href={href} className={caixa}>{dentro}</Link> : <div className={caixa}>{dentro}</div>}</li>
        })}
      </ul>
    </section>
  )
}

export type Atividade =
  | { kind: 'sessao'; id: string; mode: AttemptMode; subject: string | null; total: number; correct: number; at: Date }
  | { kind: 'material'; id: string; title: string; href: string; at: Date }

export function UltimasAtividades({ items, historico }: { items: Atividade[]; historico: boolean }) {
  if (items.length === 0) return null
  const linha = 'flex min-h-[56px] items-center gap-3 px-3.5 text-texto no-underline'
  return (
    <section aria-label="Últimas atividades">
      <h2 className={titulo}>Últimas atividades</h2>
      <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
        {items.map((item) => {
          const Icon = item.kind === 'material' ? FileText : (MODO_UI[item.mode]?.icon ?? FileCheck2)
          const nome = item.kind === 'material' ? item.title : `${MODE_META[item.mode].label}${item.subject ? ` · ${item.subject}` : ''}`
          const dentro = (
            <>
              <Icon size={19} className="shrink-0 text-marca" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold leading-5">{nome}</span>
                <span className="block text-[12px] leading-4 text-texto-2">{relativeTime(item.at)}</span>
              </span>
              {item.kind === 'sessao' && item.total > 0 && <span className="shrink-0 text-[14px] font-bold">{Math.round((item.correct / item.total) * 100)}%</span>}
            </>
          )
          return (
            <li key={item.id}>
              {item.kind === 'material' ? <a href={item.href} target="_blank" rel="noopener" className={linha}>{dentro}</a> : historico ? <Link href="/aluno/simulador/historico" className={linha}>{dentro}</Link> : <div className={linha}>{dentro}</div>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
