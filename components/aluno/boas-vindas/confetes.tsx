'use client'

import { useEffect, useRef } from 'react'

const CORES = ['#2f7260', '#7fe0b4', '#12362d', '#ffffff', '#a8e6cf']

// Confetes numa tela por cima da página (só cores da marca). Respeita «reduzir movimento» e desliga-se sozinho.
export function Confetes({ duracaoMs = 3200 }: { duracaoMs?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const ajustar = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight }
    ajustar()
    const pecas = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.6,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vy: 2.2 + Math.random() * 3.2,
      vx: -1.2 + Math.random() * 2.4,
      rot: Math.random() * Math.PI,
      vr: -0.15 + Math.random() * 0.3,
      cor: CORES[Math.floor(Math.random() * CORES.length)],
    }))
    const inicio = performance.now()
    let id = 0
    const quadro = (agora: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const decorrido = agora - inicio
      ctx.globalAlpha = Math.max(0, Math.min(1, (duracaoMs - decorrido) / 800))
      for (const p of pecas) {
        p.x += p.vx; p.y += p.vy; p.rot += p.vr
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.cor; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore()
      }
      if (decorrido < duracaoMs) id = requestAnimationFrame(quadro)
      else ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    id = requestAnimationFrame(quadro)
    window.addEventListener('resize', ajustar)
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', ajustar) }
  }, [duracaoMs])
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[70]" />
}
