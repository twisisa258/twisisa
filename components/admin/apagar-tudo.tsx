'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { FeedbackForm } from '@/components/feedback-form'
import type { ActionResult } from '@/lib/action-result'

// Apagar mesmo (sem volta): mostra o que vai desaparecer e só avança quando se escreve APAGAR.
export function ApagarTudo({ action, campos, rotulo, aviso }: { action: (formData: FormData) => Promise<ActionResult>; campos: Record<string, string>; rotulo: string; aviso: string }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  if (!aberto) {
    return <button type="button" onClick={() => setAberto(true)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-erro/30 bg-white px-3 text-[13px] font-semibold text-erro-texto hover:bg-erro-suave"><Trash2 size={15} aria-hidden /> {rotulo}</button>
  }
  return (
    <FeedbackForm action={action} successMessage="Apagado." className="w-full rounded-2xl border border-erro/30 bg-erro-suave p-4">
      {Object.entries(campos).map(([nome, valor]) => <input key={nome} type="hidden" name={nome} value={valor} />)}
      <p className="text-[14px] font-semibold text-erro-texto">{rotulo}</p>
      <p className="mt-1 text-[13px] leading-5">{aviso} Não há volta.</p>
      <label className="mt-3 block text-[13px] font-semibold">Escreve APAGAR para confirmar
        <input name="confirmacao" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" className="mt-1 h-11 w-full rounded-xl border border-linha bg-white px-3 text-[15px] font-normal outline-none focus:border-erro" />
      </label>
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={texto.trim().toUpperCase() !== 'APAGAR'} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-erro px-4 text-[13px] font-semibold text-white disabled:opacity-40"><Trash2 size={15} aria-hidden /> Apagar para sempre</button>
        <button type="button" onClick={() => { setAberto(false); setTexto('') }} className="inline-flex min-h-10 items-center rounded-xl border border-linha bg-white px-4 text-[13px] font-semibold">Cancelar</button>
      </div>
    </FeedbackForm>
  )
}
