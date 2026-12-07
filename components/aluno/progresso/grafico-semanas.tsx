import { virgula } from '@/lib/nota-estimada'
import type { SemanaNota } from '@/lib/progresso'

// Barras verticais: a última semana em verde escuro (destaque), as outras em menta. A linha tracejada é a meta.
export function GraficoSemanas({ semanas, meta }: { semanas: SemanaNota[]; meta: number }) {
  const largura = 34, k = 9, base = 146
  const gp = (300 - semanas.length * largura) / Math.max(1, semanas.length - 1)
  const gy = base - meta * k
  const ultima = semanas.reduce((i, s, idx) => (s.nota !== null ? idx : i), -1)
  const resumo = semanas.filter((s) => s.nota !== null).map((s) => `${s.rotulo}: ${virgula(s.nota as number)}`).join(', ')
  return (
    <svg viewBox="0 0 340 170" className="w-full" role="img" aria-label={`Nota estimada por semana. ${resumo || 'Sem dados ainda.'}`}>
      <defs>
        <linearGradient id="gs1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe3d9" /><stop offset="1" stopColor="#a9cdbd" /></linearGradient>
        <linearGradient id="gs2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f7260" /><stop offset="1" stopColor="#12362d" /></linearGradient>
      </defs>
      <line x1="14" x2="326" y1={base} y2={base} stroke="#e3e5dc" />
      <line x1="14" x2="326" y1={gy} y2={gy} stroke="#1a7f56" strokeDasharray="4 4" />
      <rect x="14" y={gy - 21} width="60" height="17" rx="8.5" fill="#e3f3ea" />
      <text x="44" y={gy - 9} fontSize="10.5" fontWeight="700" fill="#1a7f56" textAnchor="middle">Meta {meta}</text>
      {semanas.map((s, i) => {
        const x = 20 + i * (largura + gp)
        const h = (s.nota ?? 0) * k
        const destaque = i === ultima
        return (
          <g key={s.rotulo}>
            {s.nota !== null && (
              <>
                <rect x={x} y={base - h} width={largura} height={h} rx="10" fill={`url(#${destaque ? 'gs2' : 'gs1'})`} />
                <text x={x + largura / 2} y={base - h + 18} fontSize={destaque ? 13 : 11} fontWeight={destaque ? 800 : 600} fill={destaque ? '#ffffff' : '#1d4d41'} textAnchor="middle">{virgula(s.nota)}</text>
              </>
            )}
            <text x={x + largura / 2} y="162" fontSize="10" fill="#526057" textAnchor="middle">{s.rotulo}</text>
          </g>
        )
      })}
    </svg>
  )
}
