'use client'

import Link from 'next/link'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { Ic } from '@/components/marketing/sprite'
import { useSession } from '@/lib/auth-client'

const Ctx = createContext<{ aberto: boolean; set: (v: boolean) => void }>({ aberto: false, set: () => {} })

// O menu em ecrã inteiro da v3. Overlay no topo da página (fora do hero) para ficar sempre por cima.
export function MenuProvider({ children }: { children: ReactNode }) {
  const [aberto, set] = useState(false)
  const pathname = usePathname()
  const { data } = useSession()
  const entrou = Boolean(data?.user)

  useEffect(() => { set(false) }, [pathname])
  useEffect(() => {
    const html = document.documentElement
    const antes = html.style.scrollBehavior
    html.style.scrollBehavior = 'smooth'
    return () => { html.style.scrollBehavior = antes }
  }, [])
  useEffect(() => {
    if (!aberto) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') set(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [aberto])

  const fechar = () => set(false)
  return (
    <Ctx.Provider value={{ aberto, set }}>
      <div className={'lp-ov lp-dk' + (aberto ? ' lp-on' : '')} id="ov" inert={!aberto} role="dialog" aria-modal="true" aria-label="Menu">
        <button aria-label="Fechar menu" className="lp-x" type="button" onClick={fechar}>×</button>
        <Link className="lp-l" href="/#como" onClick={fechar}><Ic n="bulb" />Porquê o Twisisa</Link>
        <Link className="lp-l" href="/#explorar" onClick={fechar}><Ic n="find" />Como funciona</Link>
        <Link className="lp-l" href="/#inst" onClick={fechar}><Ic n="bank" />Instituições</Link>
        <Link className="lp-l" href="/#faq" onClick={fechar}><Ic n="help" />Perguntas</Link>
        {entrou ? (
          <Link className="lp-btn lp-main" href="/aluno" onClick={fechar}><Ic n="in" />Ir para o painel</Link>
        ) : (
          <>
            <Link className="lp-l" href="/sign-in" onClick={fechar}><Ic n="in" />Entrar</Link>
            <Link className="lp-btn lp-main" href="/sign-up" onClick={fechar}><Ic n="plus" />Criar conta</Link>
          </>
        )}
      </div>
      {children}
    </Ctx.Provider>
  )
}

export function MenuBotao({ claro = false }: { claro?: boolean }) {
  const { aberto, set } = useContext(Ctx)
  return (
    <button aria-label="Abrir menu" aria-expanded={aberto} aria-controls="ov" className={'lp-menu' + (claro ? ' lp-menu-claro' : '')} type="button" onClick={() => set(true)}>
      <i /><i />
    </button>
  )
}
