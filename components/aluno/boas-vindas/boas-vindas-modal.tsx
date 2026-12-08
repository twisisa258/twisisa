'use client'

import { useEffect, useRef, useState } from 'react'
import { PartyPopper, Users } from 'lucide-react'
import { Confetes } from '@/components/aluno/boas-vindas/confetes'

// Primeira entrada: parabéns com confetes e convite para o grupo de WhatsApp (se a administração definiu o link).
export function BoasVindasModal({ nome, linkGrupo }: { nome: string; linkGrupo: string | null }) {
  const [aberto, setAberto] = useState(true)
  const botao = useRef<HTMLButtonElement>(null)

  async function fechar() {
    setAberto(false)
    await fetch('/api/boas-vindas', { method: 'POST' }).catch(() => null)
  }

  useEffect(() => {
    botao.current?.focus()
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') void fechar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  if (!aberto) return null
  return (
    <>
      <Confetes />
      <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 p-4 sm:items-center" onClick={() => void fechar()}>
        <div role="dialog" aria-modal="true" aria-labelledby="bv-titulo" onClick={(e) => e.stopPropagation()} className="w-full max-w-[420px] rounded-3xl bg-white p-6 text-center shadow-xl">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-marca-suave text-marca"><PartyPopper size={28} aria-hidden /></span>
          <h2 id="bv-titulo" className="mt-4 text-[22px] font-extrabold leading-tight tracking-[-0.02em]">Bem-vindo ao Twisisa, {nome}!</h2>
          <p className="mt-2 text-[14.5px] leading-6 text-texto-2">A tua conta está pronta. Começa a treinar hoje: cada questão aproxima-te da nota que queres.</p>
          {linkGrupo && (
            <div className="mt-5 rounded-2xl bg-marca-suave p-4 text-left">
              <p className="flex items-center gap-2 text-[14px] font-bold text-marca"><Users size={16} aria-hidden /> Grupo de WhatsApp</p>
              <p className="mt-1 text-[13px] leading-5 text-texto-2">Junta-te aos outros candidatos: dúvidas, avisos e novidades.</p>
              <a href={linkGrupo} target="_blank" rel="noopener noreferrer" onClick={() => void fechar()} className="btn btn-primario mt-3 w-full">Entrar no grupo</a>
            </div>
          )}
          <button ref={botao} type="button" onClick={() => void fechar()} className={`btn ${linkGrupo ? 'btn-secundario' : 'btn-primario'} btn-grande mt-4 w-full`}>{linkGrupo ? 'Agora não' : 'Começar'}</button>
        </div>
      </div>
    </>
  )
}
