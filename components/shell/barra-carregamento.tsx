'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

// Barra fina no topo ao mudar de página: aparece ao clicar numa ligação interna e termina quando a rota muda.
export function BarraCarregamento() {
  const pathname = usePathname()
  const [largura, setLargura] = useState(0)
  const [ligada, setLigada] = useState(false)
  const temporizador = useRef<number | null>(null)

  useEffect(() => {
    const aoClicar = (evento: MouseEvent) => {
      if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey) return
      const link = (evento.target as HTMLElement | null)?.closest?.('a')
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return
      const url = new URL(link.href, window.location.href)
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return
      setLigada(true)
      setLargura(18)
      if (temporizador.current) window.clearInterval(temporizador.current)
      temporizador.current = window.setInterval(() => setLargura((atual) => (atual < 88 ? atual + (90 - atual) * 0.12 : atual)), 250)
    }
    document.addEventListener('click', aoClicar)
    return () => document.removeEventListener('click', aoClicar)
  }, [])

  useEffect(() => {
    if (temporizador.current) window.clearInterval(temporizador.current)
    temporizador.current = null
    setLargura(100)
    const fim = window.setTimeout(() => { setLigada(false); setLargura(0) }, 260)
    return () => window.clearTimeout(fim)
  }, [pathname])

  return <div className="tw-loader" data-on={ligada ? '1' : '0'} aria-hidden="true"><i style={{ width: `${largura}%` }} /></div>
}
