import Link from 'next/link'
import type { ReactNode } from 'react'
import { SeloPlus } from '@/components/plano/selo-plus'
import { MenuBotao, MenuProvider } from '@/components/marketing/menu'
import { Ic, Sprite } from '@/components/marketing/sprite'
import './landing.css'

// Moldura comum (landing v3 e páginas públicas): estilo, ícones, menu em ecrã inteiro. Tudo sob .lp.
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="lp lp-full">
      <Sprite />
      <MenuProvider>{children}</MenuProvider>
    </div>
  )
}

export function Rodape() {
  return (
    <footer><div className="lp-fw"><div className="lp-fb">
    <div className="lp-fbrand"><Link className="lp-brand" href="/"><img alt="" src="/images/landing-logo.png"/>Twisisa</Link><p>Prepara-te melhor, conhece as tuas dificuldades e entra no exame com confiança.</p><Link className="lp-fchip" href="/pro"><SeloPlus decorativo />Twisisa Pro<em>Em breve</em></Link></div>
    <nav aria-label="Explorar"><h4>Explorar</h4><Link href="/#como"><Ic n="bulb" />Porquê o Twisisa</Link><Link href="/#explorar"><Ic n="find" />Como funciona</Link><Link href="/#inst"><Ic n="bank" />Instituições</Link><Link href="/#faq"><Ic n="help" />Perguntas</Link></nav>
    <nav aria-label="Conta"><h4>A tua conta</h4><Link href="/sign-in"><Ic n="in" />Entrar</Link><Link href="/sign-up"><Ic n="plus" />Criar conta</Link></nav>
    <nav aria-label="Legal"><h4>Legal</h4><Link href="/termos"><Ic n="doc" />Termos de utilização</Link><Link href="/privacidade"><Ic n="shield" />Privacidade</Link><Link href="/cookies"><Ic n="cookie" />Cookies</Link><Link href="/acessibilidade"><Ic n="acc" />Acessibilidade</Link></nav>
    </div><div className="lp-fl"><span>© {new Date().getFullYear()} Twisisa. Preparação para exames de admissão em Moçambique.</span><span>UEM e UP.</span></div></div></footer>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <Frame>
      <header>
        <Link className="lp-brand" href="/"><img alt="" src="/images/landing-logo.png" />Twisisa</Link>
        <MenuBotao claro />
      </header>
      <main id="conteudo">{children}</main>
      <Rodape />
    </Frame>
  )
}

// Para /termos e /privacidade: o conteúdo (feito com Tailwind) fica fora do .lp, para as regras da landing não lhe mexerem.
export function ShellLegal({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="lp">
        <Sprite />
        <MenuProvider>
          <header>
            <Link className="lp-brand" href="/"><img alt="" src="/images/landing-logo.png" />Twisisa</Link>
            <MenuBotao claro />
          </header>
        </MenuProvider>
      </div>
      <div className="lp-legal">{children}</div>
      <div className="lp"><Rodape /></div>
    </>
  )
}

export function Topo({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="lp-w lp-top">
      <p className="lp-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children && <p className="lp-lead">{children}</p>}
    </div>
  )
}

type Cartao = { title: string; text: string; icon?: string; tags?: string[]; href?: string; link?: string }

export function Cartoes({ items }: { items: Cartao[] }) {
  return (
    <ul className="lp-cards">
      {items.map((c) => (
        <li className="lp-card" key={c.title}>
          {c.icon && <span className="lp-card-ic" aria-hidden="true">{c.icon === 'selo' ? <SeloPlus decorativo /> : <Ic n={c.icon} />}</span>}
          <h3>{c.title}</h3>
          <p>{c.text}</p>
          {c.tags && <span className="lp-ctags">{c.tags.map((t) => <span className={t === 'Em breve' ? 'lp-soon' : undefined} key={t}>{t}</span>)}</span>}
          {c.href && c.link && <Link className="lp-more" href={c.href}>{c.link} →</Link>}
        </li>
      ))}
    </ul>
  )
}

export function Chamada({ title }: { title: string }) {
  return (
    <section className="lp-fin">
      <h2>{title}</h2>
      <p className="lp-acts2">
        <Link className="lp-btn lp-main" href="/sign-up"><Ic n="plus" />Criar conta</Link>
        <Link className="lp-btn lp-ol" href="/sign-in">Entrar</Link>
      </p>
    </section>
  )
}
