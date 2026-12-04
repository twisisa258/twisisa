'use client'

import { useEffect, useRef, useState } from 'react'
import { Ic } from '@/components/marketing/sprite'

// O gráfico da v3, com as mesmas barras e animação. É só um exemplo (etiqueta "Exemplo").
const M = [['História', 88], ['Português', 72], ['Química', 49], ['Física', 38]] as const
const E = [['Semana 1', 42], ['Semana 2', 58], ['Semana 3', 74]] as const

export function Grafico() {
  const [aba, setAba] = useState<'m' | 'e'>('m')
  const [visivel, setVisivel] = useState(false)
  const [cresce, setCresce] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const dados = aba === 'm' ? M : E

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVisivel(true); o.disconnect() } }, { threshold: 0.3 })
    o.observe(el)
    return () => o.disconnect()
  }, [])

  useEffect(() => {
    setCresce(false)
    if (!visivel) return
    let a = 0
    let b = 0
    a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setCresce(true)) })
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b) }
  }, [aba, visivel])

  return (
    <div className="lp-panel" ref={ref}>
      <div className="lp-ptop">
        <div className="lp-tabs">
          <button type="button" className={aba === 'm' ? 'lp-on' : ''} onClick={() => setAba('m')}><Ic n="bars" />Por matéria</button>
          <button type="button" className={aba === 'e' ? 'lp-on' : ''} onClick={() => setAba('e')}><Ic n="up" />Evolução</button>
        </div>
        <span className="lp-ex">Exemplo</span>
      </div>
      <p className="lp-chart-hint">Exemplo de resultados: os valores mostram a percentagem de respostas correctas</p>
      <div className="lp-cht" key={aba}>
        {visivel && dados.map(([n, v]) => (
          <div className="lp-col" key={n}><em>{v}%</em><b style={{ height: cresce ? `${v * 0.78}%` : 0 }} /></div>
        ))}
      </div>
      <div className="lp-lbl">{visivel && dados.map(([n]) => <span key={n}>{n}</span>)}</div>
      <div aria-label="Resumo dos resultados" className="lp-skill-icons">
        <span className="lp-skill-key"><i className="lp-dot lp-good" />Maior domínio</span>
        <span className="lp-skill-key"><i className="lp-dot lp-low" />Rever a matéria</span>
      </div>
    </div>
  )
}
