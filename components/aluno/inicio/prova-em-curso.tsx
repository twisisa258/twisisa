import Link from 'next/link'
import { ArrowRight, Timer } from 'lucide-react'

// O elemento dominante do Início quando há uma prova ou sessão a decorrer: grande, escuro e com um botão que se vê.
export function ProvaEmCurso({ titulo, feitas, total, href }: { titulo: string; feitas: number; total: number; href: string }) {
  const raio = 30
  const volta = 2 * Math.PI * raio
  const parte = total > 0 ? Math.min(1, feitas / total) : 0
  return (
    <section aria-label="Em curso" className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2f7260] via-marca to-[#0f2d25] p-4 text-white shadow-[0_14px_30px_-14px_rgba(20,53,44,0.6)]">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]">
        <span className="size-1.5 animate-pulse rounded-full bg-[#7fe0b4]" aria-hidden />Em curso
      </span>
      <div className="mt-3 flex items-center gap-4">
        <svg width="76" height="76" viewBox="0 0 76 76" role="img" aria-label={`${feitas} de ${total} questões`} className="shrink-0">
          <circle cx="38" cy="38" r={raio} fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="8" />
          <circle cx="38" cy="38" r={raio} fill="none" stroke="#7fe0b4" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${volta * parte} ${volta}`} transform="rotate(-90 38 38)" />
          <text x="38" y="43" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">{feitas}/{total}</text>
        </svg>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] text-white/75"><Timer size={13} aria-hidden />Continua de onde paraste</p>
          <p className="mt-0.5 text-[20px] font-bold leading-6 tracking-[-0.02em]">{titulo}</p>
        </div>
      </div>
      <Link href={href} className="mt-4 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-white px-5 text-[16px] font-extrabold text-marca no-underline shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)] active:scale-[0.99]">
        Continuar<ArrowRight size={18} aria-hidden />
      </Link>
    </section>
  )
}
