'use client'

// Botão de acção do Twisisa. Regras (docs/UX-REGRAS.md):
//  - o ícone é OBRIGATÓRIO (sem ícone, não compila);
//  - o rótulo é só texto curto (nada de frases explicativas dentro do botão);
//  - qualquer clique que demora mostra um spinner no lugar do ícone e bloqueia cliques repetidos;
//  - tamanho grande (52px) e largura total por defeito, para o polegar.
import Link from 'next/link'
import { useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

export type VarianteBotao = 'primario' | 'secundario' | 'perigo' | 'terciario'

const MAX_ROTULO = 24

function avisarRotuloLongo(rotulo: ReactNode) {
  if (process.env.NODE_ENV !== 'production' && typeof rotulo === 'string' && rotulo.length > MAX_ROTULO) {
    console.warn('[Botao] Rótulo com mais de ' + MAX_ROTULO + ' caracteres: «' + rotulo + '». Encurta, ou explica por etapas.')
  }
}

function classes(variante: VarianteBotao, cheio: boolean, extra?: string) {
  return cn('btn btn-grande', 'btn-' + variante, cheio && 'w-full', extra)
}

type BotaoProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> & {
  icon: LucideIcon
  children: string
  /** Força o estado de carregamento (ex.: quando a acção é controlada fora do botão). */
  loading?: boolean
  variante?: VarianteBotao
  cheio?: boolean
  /** Se devolver uma Promise, o botão mostra o spinner até ela terminar. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void | Promise<unknown>
}

export function Botao({ icon: Icon, children, loading = false, variante = 'primario', cheio = true, className, onClick, disabled, type = 'button', ...resto }: BotaoProps) {
  const [pendente, setPendente] = useState(false)
  const ocupado = loading || pendente
  avisarRotuloLongo(children)

  async function clicar(event: MouseEvent<HTMLButtonElement>) {
    if (!onClick || ocupado) return
    const resultado = onClick(event)
    if (resultado && typeof (resultado as Promise<unknown>).then === 'function') {
      setPendente(true)
      try { await resultado } finally { setPendente(false) }
    }
  }

  return (
    <button {...resto} type={type} disabled={disabled || ocupado} aria-busy={ocupado} onClick={clicar} className={classes(variante, cheio, className)}>
      {ocupado ? <Spinner className="size-[18px]" /> : <Icon size={18} aria-hidden />}
      <span>{children}</span>
    </button>
  )
}

type BotaoLinkProps = {
  href: string
  icon: LucideIcon
  children: string
  variante?: VarianteBotao
  cheio?: boolean
  className?: string
}

export function BotaoLink({ href, icon: Icon, children, variante = 'primario', cheio = true, className }: BotaoLinkProps) {
  avisarRotuloLongo(children)
  return (
    <Link href={href} className={classes(variante, cheio, className)}>
      <Icon size={18} aria-hidden />
      <span>{children}</span>
    </Link>
  )
}
