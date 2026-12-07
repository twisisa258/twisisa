// Medalha do 1.º, 2.º e 3.º lugar (tons de verde da marca, sem dourado): fita, disco metálico e o número do lugar.
const METAL = {
  1: { claro: '#d9f5e8', medio: '#5fd0a3', escuro: '#2f8f6b', aro: '#14352c', fita: ['#1d4d41', '#2f7260'] },
  2: { claro: '#eef7f2', medio: '#a9d6c0', escuro: '#5f9c82', aro: '#1d4d41', fita: ['#1d4d41', '#2f7260'] },
  3: { claro: '#f4f9f6', medio: '#c9e2d6', escuro: '#87b6a0', aro: '#2f6b57', fita: ['#1d4d41', '#2f7260'] },
} as const

export function Medalha({ lugar, size = 30 }: { lugar: 1 | 2 | 3; size?: number }) {
  const c = METAL[lugar]
  const id = `medalha-${lugar}`
  return (
    <svg width={size} height={Math.round(size * 1.25)} viewBox="0 0 32 40" role="img" aria-label={`${lugar}.º lugar`}>
      <defs>
        <linearGradient id={id} x1="6" y1="12" x2="26" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={c.claro} />
          <stop offset="0.5" stopColor={c.medio} />
          <stop offset="1" stopColor={c.escuro} />
        </linearGradient>
      </defs>
      <path d="M8 0h7l4 15h-7z" fill={c.fita[0]} />
      <path d="M24 0h-7l-4 15h7z" fill={c.fita[1]} />
      <circle cx="16" cy="26" r="13" fill={`url(#${id})`} stroke={c.aro} strokeWidth="1.2" />
      <circle cx="16" cy="26" r="9.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1" />
      <text x="16" y="31" textAnchor="middle" fontSize="14" fontWeight="800" fill={c.aro} fontFamily="inherit">{lugar}</text>
    </svg>
  )
}
