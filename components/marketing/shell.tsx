import Image from 'next/image'
import Link from 'next/link'
import { Contas, Menu } from '@/components/marketing/nav'
import './marketing.css'

// Moldura única das páginas públicas. Sem base de dados: as páginas são estáticas.
export const NAV = [
  { href: '/exames', label: 'Exames' },
  { href: '/modos', label: 'Modos' },
  { href: '/jonas', label: 'Jonas' },
  { href: '/pro', label: 'Twisisa Pro' },
] as const

export function Marca() {
  return (
    <Link href="/" className="mk-brand">
      <Image src="/images/twisisa-mark.png" alt="" width={44} height={24} />Twisisa
    </Link>
  )
}

export function Shell({ children, hero }: { children: React.ReactNode; hero?: boolean }) {
  return (
    <div className="mk">
      <header className={hero ? 'mk-head mk-over' : 'mk-head'}>
        <Marca />
        <nav className="mk-nav" aria-label="Navegação principal">
          {NAV.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
        </nav>
        <Contas />
        <Menu links={NAV} />
      </header>
      <main id="conteudo">{children}</main>
      <footer className="mk-foot">
        <div className="mk-w mk-cols">
          <div><Marca /><p>Preparação para exames de admissão da UEM e da UP.</p></div>
          <nav aria-label="Explorar"><h2>Explorar</h2>{NAV.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}<Link href="/modelo-integrado">Modelo integrado</Link></nav>
          <nav aria-label="Conta"><h2>A tua conta</h2><Link href="/sign-in">Entrar</Link><Link href="/sign-up">Criar conta</Link></nav>
          <nav aria-label="Legal"><h2>Legal</h2><Link href="/termos">Termos</Link><Link href="/privacidade">Privacidade</Link><Link href="/cookies">Cookies</Link><Link href="/acessibilidade">Acessibilidade</Link></nav>
        </div>
        <p className="mk-w mk-copy">© {new Date().getFullYear()} Twisisa</p>
      </footer>
    </div>
  )
}

export function Topo({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mk-w mk-top">
      <p className="mk-eye">{eyebrow}</p>
      <h1>{title}</h1>
      <div className="mk-lead">{children}</div>
    </section>
  )
}

export function Cartoes({ items }: { items: { title: string; text: string; tags?: string[]; href?: string; link?: string }[] }) {
  return (
    <ul className="mk-grid">
      {items.map((item) => (
        <li key={item.title} className="mk-card">
          <h3>{item.title}</h3>
          <p>{item.text}</p>
          {item.tags && <p className="mk-tags">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</p>}
          {item.href && <Link href={item.href}>{item.link} →</Link>}
        </li>
      ))}
    </ul>
  )
}

export function Chamada({ title }: { title: string }) {
  return (
    <section className="mk-w mk-final">
      <h2>{title}</h2>
      <p className="mk-acts"><Link className="mk-btn" href="/sign-up">Criar conta</Link><Link className="mk-btn mk-ol" href="/sign-in">Já tenho conta</Link></p>
    </section>
  )
}
