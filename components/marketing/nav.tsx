'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useSession } from '@/lib/auth-client'

type Links = readonly { href: string; label: string }[]

export function Contas() {
  const { data } = useSession()
  if (data?.user) return <span className="mk-contas"><Link className="mk-btn mk-sm" href="/aluno">Painel</Link></span>
  return (
    <span className="mk-contas">
      <Link className="mk-entrar" href="/sign-in">Entrar</Link>
      <Link className="mk-btn mk-sm" href="/sign-up">Criar conta</Link>
    </span>
  )
}

export function Menu({ links }: { links: Links }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="mk-burger" aria-expanded={open} aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={() => setOpen(!open)}>{open ? '×' : '☰'}</button>
      {open && (
        <nav className="mk-mob" aria-label="Menu" onClick={() => setOpen(false)}>
          {links.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          <Link href="/sign-in">Entrar</Link>
        </nav>
      )}
    </>
  )
}
