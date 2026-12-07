'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { MiniModal } from '@/components/aluno/mini-modal'
import { useFeedback } from '@/components/feedback-provider'

// «Meta 14 ▾»: abre uma janela pequena para escolher a nota que o aluno quer no exame.
export function MetaBotao({ meta, claro = false }: { meta: number; claro?: boolean }) {
  const router = useRouter()
  const aviso = useFeedback()
  const [aberto, setAberto] = useState(false)
  const [a_guardar, setAGuardar] = useState(false)

  async function escolher(valor: number) {
    setAGuardar(true)
    try {
      const resposta = await fetch('/api/perfil/meta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ meta: valor }) })
      const dados = (await resposta.json().catch(() => ({}))) as { error?: string }
      if (!resposta.ok) throw new Error(dados.error || 'Não foi possível guardar a meta.')
      setAberto(false)
      aviso.success(`Meta ${valor} guardada.`, 'Meta')
      router.refresh()
    } catch (erro) {
      aviso.error(erro instanceof Error ? erro.message : 'Não foi possível guardar a meta.')
    } finally {
      setAGuardar(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={claro ? 'pv-chip' : 'pv-meta'} aria-label={`Meta ${meta}. Mudar`}>
        Meta {meta} <ChevronDown size={14} aria-hidden />
      </button>
      <MiniModal open={aberto} onClose={() => setAberto(false)} title="Qual é a tua meta?">
        <p className="mb-3 text-[13px] text-texto-2">A nota que queres no exame, em 20.</p>
        <div className="grid grid-cols-6 gap-2">
          {Array.from({ length: 11 }, (_, i) => i + 10).map((n) => (
            <button key={n} type="button" disabled={a_guardar} onClick={() => void escolher(n)} className={n === meta ? 'pv-n pv-n-on' : 'pv-n'}>{n}</button>
          ))}
        </div>
      </MiniModal>
    </>
  )
}
