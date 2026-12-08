'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { CREDITOS, PRODUTOS, type ProdutoId } from '@/lib/negocio'

const CONTEUDO: Record<ProdutoId, { titulo: string; resumo: string; linhas: string[]; preco: string }> = {
  pro: {
    titulo: 'Esta área é do Pro',
    resumo: 'Desbloqueia já e continua a treinar sem parar.',
    linhas: [`${CREDITOS.proPorDia.toLocaleString('pt-PT')} créditos por dia para o Jonas`, 'Dicas e explicações sem limite apertado', 'Selo Pro junto à tua foto'],
    preco: `${PRODUTOS.pro.precoMt} MT por ${PRODUTOS.pro.dias} dias`,
  },
  integrado: {
    titulo: 'O Passe Integrado é pago',
    resumo: 'A prova completa, com o relógio do exame de verdade.',
    linhas: [`${PRODUTOS.integrado.tentativas} tentativas`, 'Vale até à data do exame', 'Nota ponderada como no exame'],
    preco: `${PRODUTOS.integrado.precoMt} MT, pagamento único`,
  },
}

// Aparece quando o aluno toca numa área paga: mostra o que ganha e leva ao checkout para finalizar o pagamento.
export function ModalPago({ produto, aberto, onFechar, titulo, texto }: { produto: ProdutoId; aberto: boolean; onFechar: () => void; titulo?: string; texto?: string }) {
  const c = CONTEUDO[produto]
  const ir = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!aberto) return
    ir.current?.focus()
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aberto, onFechar])
  if (!aberto) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 p-4 sm:items-center" onClick={onFechar}>
      <div role="dialog" aria-modal="true" aria-labelledby="mp-titulo" onClick={(e) => e.stopPropagation()} className="relative w-full max-w-[400px] rounded-3xl bg-white p-6 shadow-xl">
        <button type="button" onClick={onFechar} aria-label="Fechar" className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-texto-2 hover:bg-superficie-2"><X size={18} aria-hidden /></button>
        <h2 id="mp-titulo" className="pr-8 text-[20px] font-extrabold leading-tight tracking-[-0.02em]">{titulo ?? c.titulo}</h2>
        <p className="mt-1.5 text-[14px] leading-5 text-texto-2">{texto ?? c.resumo}</p>
        <ul className="mt-4 space-y-2">
          {c.linhas.map((l) => <li key={l} className="flex items-start gap-2 text-[14px]"><Check size={16} className="mt-0.5 flex-none text-marca" aria-hidden /><span>{l}</span></li>)}
        </ul>
        <p className="mt-4 text-[22px] font-extrabold text-marca">{c.preco}</p>
        <Link ref={ir} href={`/aluno/plano?produto=${produto}`} className="btn btn-primario btn-grande mt-4 w-full">Ir para o checkout <ArrowRight size={16} aria-hidden /></Link>
        <button type="button" onClick={onFechar} className="btn btn-secundario mt-2 w-full">Agora não</button>
      </div>
    </div>
  )
}
