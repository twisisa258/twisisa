'use client'

import { useState } from 'react'
import { ArrowRight, Zap } from 'lucide-react'
import { ModalPago } from '@/components/plano/modal-pago'

// Cartão especial quando falta acesso ou os créditos acabam: explica em uma linha e leva ao Pro.
export function CartaoPro({ titulo = 'Os créditos de hoje acabaram', texto = 'Voltam às 00:00, ou passa ao Pro e tens 10 000 por dia.', className = '' }: { titulo?: string; texto?: string; className?: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
    <div role="status" className={`flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#2f7260] to-[#12362d] p-3.5 text-white ${className}`}>
      <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-white/15"><Zap size={20} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <b className="block text-[14px] leading-5">{titulo}</b>
        <span className="block text-[12.5px] leading-4 text-white/80">{texto}</span>
      </span>
      <button type="button" onClick={() => setAberto(true)} className="inline-flex h-10 flex-none items-center gap-1 rounded-xl bg-white px-3.5 text-[13px] font-extrabold text-marca no-underline">Pro<ArrowRight size={14} aria-hidden /></button>
    </div>
    <ModalPago produto="pro" aberto={aberto} onFechar={() => setAberto(false)} />
    </>
  )
}

export const semCreditos = (mensagem: string | null | undefined) => Boolean(mensagem && /créditos/i.test(mensagem))
