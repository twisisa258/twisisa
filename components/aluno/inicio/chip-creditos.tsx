import Link from 'next/link'
import { Zap } from 'lucide-react'

// Créditos de hoje (usados só pelo Jonas e pelas dicas). Quando acabam, o chip leva ao Pro.
export function ChipCreditos({ restante, total, pro }: { restante: number; total: number; pro: boolean }) {
  const acabou = restante <= 0
  return (
    <Link
      href={acabou && !pro ? '/pro' : '/aluno/jonas'}
      aria-label={`Créditos de hoje: ${restante} de ${total}${acabou && !pro ? '. Ver o Pro' : ''}`}
      className="inline-flex h-8 flex-none items-center gap-1.5 rounded-2xl bg-marca-suave px-2.5 text-[12px] font-bold text-marca no-underline"
    >
      <Zap size={14} aria-hidden />
      <span className="num">{restante}</span>
      {acabou && !pro && <span className="rounded-full bg-marca px-1.5 py-0.5 text-[10px] text-white">Pro</span>}
    </Link>
  )
}
