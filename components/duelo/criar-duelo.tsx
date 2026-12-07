'use client'

import { useState } from 'react'
import { Copy, Share2, Swords } from 'lucide-react'
import { useFeedback } from '@/components/feedback-provider'

// Cria o duelo e dá o link para enviar a quem quiseres (com ou sem conta).
export function CriarDuelo() {
  const aviso = useFeedback()
  const [link, setLink] = useState<string | null>(null)
  const [a_criar, setACriar] = useState(false)

  async function criar() {
    setACriar(true)
    try {
      const r = await fetch('/api/duelo/criar', { method: 'POST' })
      const d = (await r.json().catch(() => ({}))) as { token?: string; error?: string }
      if (!r.ok || !d.token) throw new Error(d.error || 'Não foi possível criar o duelo.')
      setLink(`${window.location.origin}/duelo/${d.token}`)
    } catch (e) {
      aviso.error(e instanceof Error ? e.message : 'Não foi possível criar o duelo.')
    } finally {
      setACriar(false)
    }
  }

  async function copiar() {
    if (!link) return
    try { await navigator.clipboard.writeText(link); aviso.success('Link copiado. Envia-o ao teu amigo.', 'Copiado') } catch { aviso.error(`Copia este link: ${link}`) }
  }

  async function partilhar() {
    if (!link) return
    if (navigator.share) { try { await navigator.share({ title: 'Duelo no Twisisa', text: 'Desafio-te para um duelo de 10 questões!', url: link }); return } catch { /* cancelado */ } }
    await copiar()
  }

  if (!link) return <button type="button" onClick={() => void criar()} disabled={a_criar} className="ob-w"><Swords size={18} aria-hidden /> {a_criar ? 'A criar…' : 'Convidar um amigo'}</button>
  return (
    <div className="mt-4 rounded-2xl bg-white/12 p-3.5">
      <p className="text-[12px] text-white/75">O teu link (vale 48 horas)</p>
      <p className="mt-1 break-all text-[14px] font-bold">{link}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => void partilhar()} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-white text-[14px] font-extrabold text-[#12362d]"><Share2 size={16} aria-hidden /> Partilhar</button>
        <button type="button" onClick={() => void copiar()} aria-label="Copiar link" className="flex size-11 items-center justify-center rounded-xl border border-white/40 text-white"><Copy size={16} aria-hidden /></button>
      </div>
    </div>
  )
}
