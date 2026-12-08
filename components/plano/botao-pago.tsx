'use client'

import { useState } from 'react'
import { ModalPago } from '@/components/plano/modal-pago'
import type { ProdutoId } from '@/lib/negocio'

// Botão de uma área paga: em vez de mudar de página, abre o modal com o preço e o caminho para o checkout.
export function BotaoPago({ produto = 'pro', className = 'btn btn-primario', children }: { produto?: ProdutoId; className?: string; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={className}>{children}</button>
      <ModalPago produto={produto} aberto={aberto} onFechar={() => setAberto(false)} />
    </>
  )
}
