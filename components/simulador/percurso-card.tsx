import Link from 'next/link'
import { Check } from 'lucide-react'
import { MODE_META, type AttemptMode } from '@/lib/simulator-shared'

type Sessao = { id: string; mode: AttemptMode; total: number; answered: number; subject: string | null }

// Instituição do aluno e sessão a meio. A outra instituição leva à página do percurso: mudar nunca é silencioso.
export function PercursoCard({ instituicoes, atual, open }: { instituicoes: string[]; atual: string | null; open: Sessao | null }) {
  if (instituicoes.length === 0 && !open) return null
  const parte = open && open.total > 0 ? Math.round((open.answered / open.total) * 100) : 0
  const pill = 'inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-bold no-underline'
  return (
    <section aria-label="Percurso de preparação" className="sf-noite p-4 text-white">
      {instituicoes.length > 0 && (
        <>
          <p className="text-[12px] font-medium text-white/70">Percurso de preparação</p>
          <div className="mt-2 flex gap-2">
            {instituicoes.map((nome) => nome === atual
              ? <span key={nome} aria-current="true" className={`${pill} bg-white text-marca`}><Check size={15} aria-hidden />{nome}</span>
              : <Link key={nome} href="/aluno/percurso" aria-label={`Mudar para ${nome}`} className={`${pill} border border-white/30 text-white`}>{nome}</Link>)}
          </div>
        </>
      )}
      {open && (
        <div className={instituicoes.length > 0 ? 'mt-4 border-t border-white/15 pt-3' : ''}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-white/70">Sessão em curso</p>
              <p className="truncate text-[16px] font-semibold leading-6">{MODE_META[open.mode].label}{open.subject ? ` · ${open.subject}` : ''}</p>
            </div>
            <Link href={`/aluno/simulador/sessao/${open.id}`} className="btn btn-aura shrink-0 px-5">Continuar</Link>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-white" style={{ width: `${parte}%` }} /></div>
          <p className="num mt-1.5 flex justify-between text-[12px] text-white/75"><span>{open.answered} de {open.total} questões</span><span>{parte}%</span></p>
        </div>
      )}
    </section>
  )
}
