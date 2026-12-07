import Link from 'next/link'
import { ArrowRight, ClipboardCheck, Clock, Timer } from 'lucide-react'
import { MetaBotao } from '@/components/aluno/inicio/meta-botao'
import { virgula, type NotaEstimada } from '@/lib/nota-estimada'

const barra = (nota: number) => Math.max(6, Math.min(100, (nota / 20) * 100))
const abrev = (nome: string) => (nome.length > 9 ? `${nome.slice(0, 8)}.` : nome)

// «Se o exame fosse hoje»: a nota estimada, a distância à meta e os dois botões (Simulado e, se a instituição tem, Integrado).
// Sem prova a decorrer é o cartão escuro e grande; com prova a decorrer passa a cartão claro, para não competir com ela.
export function HeroNota({ nota, meta, diasExame, integrado, claro }: { nota: NotaEstimada; meta: number; diasExame: number | null; integrado: boolean; claro: boolean }) {
  const falta = nota.falta !== null ? virgula(nota.falta) : null
  if (claro) {
    return (
      <section aria-label="Se o exame fosse hoje" className="pv-hs sf">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] text-texto-2">Se o exame fosse hoje</span>
          <MetaBotao meta={meta} claro />
        </div>
        <div className="mt-1.5 flex items-end gap-3">
          <div className="pv-hn">{virgula(nota.nota)}<small> /20</small></div>
          <div className="pv-mbs">
            {nota.disciplinas.map((d) => (
              <div key={d.id} className="pv-mb"><div className="pv-v"><i style={{ height: `${barra(d.nota)}%` }} /></div><b>{virgula(d.nota)}</b>{abrev(d.name)}</div>
            ))}
          </div>
        </div>
        <div className="pv-bar"><i style={{ width: `${barra(nota.nota)}%` }} /></div>
        <p className="text-[12px] text-texto-2">{falta ? `Faltam ${falta} para a tua meta` : 'Meta cumprida'}</p>
        <div className="mt-2.5 flex gap-2">
          <Link href="/aluno/simulador?m=simulado" className="btn btn-s flex-1"><ClipboardCheck size={16} aria-hidden /> Simulado</Link>
          {integrado && <Link href="/aluno/simulador/integrado" className="btn btn-s flex-1"><Clock size={16} aria-hidden /> Integrado</Link>}
        </div>
      </section>
    )
  }
  return (
    <section aria-label="Se o exame fosse hoje" className="pv-hc">
      <div className="flex items-center justify-between gap-2">
        {diasExame !== null ? <span className="pv-pill"><Timer size={14} aria-hidden /> Exame em {diasExame} {diasExame === 1 ? 'dia' : 'dias'}</span> : <span className="pv-pill">Se o exame fosse hoje</span>}
        <MetaBotao meta={meta} />
      </div>
      <div className="pv-mid">
        <div>
          <div className="pv-num">{virgula(nota.nota)}<small> /20</small></div>
          <div className="mt-1.5 text-[12px] opacity-80">Se o exame fosse hoje{falta ? ` · faltam ${falta}` : ' · meta cumprida'}</div>
        </div>
        <div className="pv-dcol">
          {nota.disciplinas.map((d) => (
            <div key={d.id} className="pv-dc"><div className="pv-vb"><i style={{ height: `${barra(d.nota)}%` }} /></div><b>{virgula(d.nota)}</b>{abrev(d.name)}</div>
          ))}
        </div>
      </div>
      <div className="pv-meter"><i style={{ width: `${barra(nota.nota)}%` }} /><b style={{ left: `${(meta / 20) * 100}%` }} /></div>
      <div className="pv-acts">
        <Link href="/aluno/simulador?m=simulado" className="btn pv-btn-w flex-1"><ClipboardCheck size={16} aria-hidden /> Simulado</Link>
        {integrado && <Link href="/aluno/simulador/integrado" className="btn pv-btn-o flex-1"><Clock size={16} aria-hidden /> Integrado</Link>}
      </div>
      <div className="pv-more"><span>Estimativa pelas tuas respostas</span><Link href="/aluno/simulador" className="inline-flex items-center gap-1 font-bold text-white no-underline">Ver detalhe <ArrowRight size={14} aria-hidden /></Link></div>
    </section>
  )
}
