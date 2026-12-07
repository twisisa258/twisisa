import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

export type SegmentoItem = { href: string; label: string; active: boolean; icon?: LucideIcon }

// Seletor de partes iguais (ex.: Semana | Geral). Cada parte é uma ligação, por isso funciona sem JavaScript.
// O texto nunca parte: as etiquetas têm de ser curtas (ver `.seg` em globals.css).
export function Segmentado({ label, items }: { label: string; items: SegmentoItem[] }) {
  return (
    <nav aria-label={label} className="seg">
      {items.map((item) => (
        <Link key={item.href} href={item.href} scroll={false} aria-current={item.active ? 'page' : undefined}>
          {item.icon && <item.icon size={15} aria-hidden="true" className="mr-1.5 inline-block align-[-2px]" />}{item.label}
        </Link>
      ))}
    </nav>
  )
}
