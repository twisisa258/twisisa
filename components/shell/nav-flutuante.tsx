'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChartNoAxesColumn, ClipboardCheck, House, Trophy, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

// Atalhos em baixo (telemóvel): flutuante, mostra só o nome da página atual e esconde-se quando atrapalha
// (a ler para baixo, a fazer uma prova ou a escrever). Convive com o menu lateral/gaveta, não o substitui.
const ITENS = [
  { href: '/aluno', label: 'Hoje', icon: House, exact: true },
  { href: '/aluno/simulador', label: 'Treinar', icon: ClipboardCheck },
  { href: '/aluno/progresso', label: 'Progresso', icon: ChartNoAxesColumn },
  { href: '/aluno/ranking', label: 'Ranking', icon: Trophy },
  { href: '/aluno/perfil', label: 'Eu', icon: UserRound },
] as const

// Em páginas de foco total (prova, exame a decorrer, conversa) a barra não aparece.
const SEM_BARRA = [/^\/aluno\/simulador\/[^/]+/, /^\/aluno\/jonas\//, /^\/aluno\/desafios\/[^/]+/, /\/(prova|resolver|fazer)(\/|$)/]

export function NavFlutuante() {
  const pathname = usePathname() ?? ''
  const [escondida, setEscondida] = useState(false)
  const ultimo = useRef(0)

  useEffect(() => {
    ultimo.current = window.scrollY
    const aoRolar = () => {
      const y = window.scrollY
      const delta = y - ultimo.current
      if (Math.abs(delta) < 8) return
      setEscondida(delta > 0 && y > 120)
      ultimo.current = y
    }
    const aoFocar = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) setEscondida(true)
    }
    const aoSair = () => setEscondida(false)
    window.addEventListener('scroll', aoRolar, { passive: true })
    document.addEventListener('focusin', aoFocar)
    document.addEventListener('focusout', aoSair)
    return () => {
      window.removeEventListener('scroll', aoRolar)
      document.removeEventListener('focusin', aoFocar)
      document.removeEventListener('focusout', aoSair)
    }
  }, [])

  useEffect(() => setEscondida(false), [pathname])

  if (SEM_BARRA.some((regra) => regra.test(pathname))) return null
  return (
    <nav className="tw-fnav" data-hide={escondida ? '1' : '0'} aria-label="Atalhos">
      {ITENS.map((item) => {
        const Icon = item.icon
        const ativo = 'exact' in item && item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link key={item.href} href={item.href} aria-current={ativo ? 'page' : undefined} aria-label={item.label}>
            <Icon size={20} aria-hidden />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
