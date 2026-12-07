'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ChevronDown, GraduationCap, Search } from 'lucide-react'

export type CursoVista = { id: string; nome: string; unidade: string | null; provas: { nome: string; peso: number }[] }
export type InstituicaoVista = { id: string; sigla: string; nome: string; cursos: CursoVista[] }

// Cursos por instituição, com pesquisa. As instituições vêm da administração: aparece uma nova sem mexer no código.
export function ListaCursos({ instituicoes }: { instituicoes: InstituicaoVista[] }) {
  const [atual, setAtual] = useState(instituicoes[0]?.id ?? '')
  const [busca, setBusca] = useState('')
  const inst = instituicoes.find((i) => i.id === atual) ?? instituicoes[0]
  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return (inst?.cursos ?? []).filter((c) => !termo || c.nome.toLowerCase().includes(termo))
  }, [inst, busca])

  if (instituicoes.length === 0) return <p className="sf p-4 text-[14px] text-texto-2">Ainda não há cursos publicados.</p>
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Instituição">
        {instituicoes.map((i) => (
          <button key={i.id} type="button" role="tab" aria-selected={i.id === inst?.id} onClick={() => setAtual(i.id)} className={`h-10 rounded-full px-4 text-[14px] font-bold ${i.id === inst?.id ? 'bg-marca text-white' : 'bg-marca-suave text-marca'}`}>{i.sigla}</button>
        ))}
      </div>
      <label className="relative block">
        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-2" aria-hidden />
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar curso" aria-label="Procurar curso" className="h-12 w-full rounded-2xl border border-linha bg-white pl-10 pr-3 text-[15px] outline-none focus:border-marca" />
      </label>
      {lista.length === 0 ? <p className="sf p-4 text-[14px] text-texto-2">Nenhum curso encontrado.</p> : (
        <ul className="grid gap-2">
          {lista.map((c) => (
            <li key={c.id}>
              <details className="sf group p-3.5">
                <summary className="flex cursor-pointer list-none items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-suave text-marca"><GraduationCap size={18} aria-hidden /></span>
                  <span className="min-w-0 flex-1"><b className="block text-[15px]">{c.nome}</b><span className="text-[12.5px] text-texto-2">{c.provas.length > 0 ? c.provas.map((p) => `${p.nome} ${p.peso}%`).join(' · ') : (c.unidade ?? 'Provas por definir')}</span></span>
                  <ChevronDown size={18} className="shrink-0 text-marca transition group-open:rotate-180" aria-hidden />
                </summary>
                <div className="mt-3 grid gap-2.5">
                  {c.provas.map((p) => (
                    <div key={p.nome}><div className="flex justify-between text-[14px]"><span>{p.nome}</span><b>peso {p.peso}%</b></div><div className="mt-1 h-2 overflow-hidden rounded-md bg-superficie-2"><div className="h-full rounded-md bg-marca" style={{ width: `${p.peso}%` }} /></div></div>
                  ))}
                  <Link href="/aluno/escolher-curso" className="btn btn-primario mt-1">Escolher este curso</Link>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
