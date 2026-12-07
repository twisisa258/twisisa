'use client'

import { useState } from 'react'
import { Check, Copy, MessageSquare } from 'lucide-react'
import { MiniModal } from '@/components/aluno/mini-modal'
import { useFeedback } from '@/components/feedback-provider'

const TIPOS = [
  { valor: 'erro', rotulo: 'Erro' },
  { valor: 'ideia', rotulo: 'Ideia' },
  { valor: 'elogio', rotulo: 'Elogio' },
] as const

export function FeedbackBotao() {
  const aviso = useFeedback()
  const [aberto, setAberto] = useState(false)
  const [tipo, setTipo] = useState<string>('ideia')
  const [mensagem, setMensagem] = useState('')
  const [a_enviar, setAEnviar] = useState(false)

  async function enviar() {
    setAEnviar(true)
    try {
      const resposta = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, mensagem, pagina: window.location.pathname }) })
      const dados = (await resposta.json().catch(() => ({}))) as { error?: string }
      if (!resposta.ok) throw new Error(dados.error || 'Não foi possível enviar.')
      setAberto(false)
      setMensagem('')
      aviso.success('Obrigado. A equipa lê tudo.', 'Enviado')
    } catch (erro) {
      aviso.error(erro instanceof Error ? erro.message : 'Não foi possível enviar.')
    } finally {
      setAEnviar(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className="btn btn-primario w-full"><MessageSquare size={17} aria-hidden /> Enviar feedback</button>
      <MiniModal open={aberto} onClose={() => setAberto(false)} title="Diz-nos o que achas">
        <div className="flex gap-2" role="radiogroup" aria-label="Tipo">
          {TIPOS.map((t) => (
            <button key={t.valor} type="button" role="radio" aria-checked={tipo === t.valor} onClick={() => setTipo(t.valor)} className={`h-10 flex-1 rounded-xl text-[14px] font-bold ${tipo === t.valor ? 'bg-marca text-white' : 'bg-superficie-2 text-texto'}`}>{t.rotulo}</button>
          ))}
        </div>
        <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} maxLength={2000} rows={5} placeholder="Escreve aqui…" className="mt-3 w-full rounded-xl border border-linha bg-white p-3 text-[15px] outline-none focus:border-marca" aria-label="A tua mensagem" />
        <button type="button" onClick={() => void enviar()} disabled={a_enviar || mensagem.trim().length < 5} className="btn btn-primario mt-3 w-full">{a_enviar ? 'A enviar…' : 'Enviar'}</button>
      </MiniModal>
    </>
  )
}

export function CopiarEmail({ email }: { email: string }) {
  const aviso = useFeedback()
  const [copiado, setCopiado] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(email)
      setCopiado(true)
      aviso.success('E-mail copiado.', 'Copiado')
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      aviso.error(`Não deu para copiar. O e-mail é ${email}.`)
    }
  }
  return <button type="button" onClick={() => void copiar()} aria-label="Copiar e-mail" className="btn btn-icone">{copiado ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}</button>
}
