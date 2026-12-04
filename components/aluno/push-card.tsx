'use client'

// Notificações neste aparelho. No painel só aparece quando há algo a fazer; nas definições (`sempre`) mostra também o teste.
import { useEffect, useState } from 'react'
import { BellOff, BellRing, Bell, Send, Share, TriangleAlert, type LucideIcon } from 'lucide-react'
import { estadoPush, type EstadoPush } from '@/lib/push-estado'
import { ativarPush, eIos, instaladaComoApp, pushLigado, suportaPush, testarPush } from '@/lib/push-client'

const TEXTOS: Record<EstadoPush, { icon: LucideIcon; titulo: string; texto: string }> = {
  ligado: { icon: BellRing, titulo: 'Notificações ligadas neste aparelho', texto: 'Envia um teste para confirmar que chegam.' },
  'por-ligar': { icon: Bell, titulo: 'Ativa os lembretes de estudo', texto: 'Este aparelho ainda não recebe avisos.' },
  bloqueado: { icon: BellOff, titulo: 'Notificações bloqueadas', texto: 'Abre as definições do navegador, permite as notificações deste site e volta aqui.' },
  instalar: { icon: Share, titulo: 'Instala a app para receber avisos', texto: 'No iPhone: Partilhar, depois «Adicionar ao ecrã principal», e abre a Twisisa por lá.' },
  'sem-suporte': { icon: TriangleAlert, titulo: 'Este navegador não permite notificações', texto: 'Experimenta o Chrome no Android.' },
  'sem-chave': { icon: TriangleAlert, titulo: 'Notificações indisponíveis', texto: 'Ainda não estão configuradas no servidor.' },
}

export function PushCard({ publicKey, sempre = false }: { publicKey: string; sempre?: boolean }) {
  const chave = publicKey.trim()
  const [estado, setEstado] = useState<EstadoPush | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    const ver = async () => {
      const suporta = suportaPush()
      const registado = await pushLigado(chave).catch(() => false)
      if (vivo) setEstado(estadoPush({ temChave: Boolean(chave), suporta, ios: eIos(), instalada: instaladaComoApp(), permissao: suporta ? Notification.permission : 'default', registado }))
    }
    void ver()
    return () => { vivo = false }
  }, [chave])

  // No painel, «ligado», «sem chave» e «sem suporte» não pedem nada ao aluno.
  if (!estado || (!sempre && (estado === 'ligado' || estado === 'sem-chave' || estado === 'sem-suporte'))) return null

  async function agir() {
    setOcupado(true)
    setAviso(null)
    if (estado === 'ligado') setAviso((await testarPush()).mensagem)
    else {
      // O pedido de permissão tem de sair directamente deste toque: nada de esperas antes.
      const resultado = await ativarPush(chave)
      if (resultado.ok) setEstado('ligado')
      else {
        if (resultado.motivo === 'bloqueado') setEstado('bloqueado')
        setAviso(resultado.mensagem)
      }
    }
    setOcupado(false)
  }

  const { icon: Icone, titulo, texto } = TEXTOS[estado]
  return (
    <section aria-label="Notificações" className="flex flex-wrap items-center gap-3 rounded-2xl border border-linha bg-white p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-suave text-marca">
        <Icone size={19} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-semibold text-texto">{titulo}</h2>
        <p className="mt-0.5 text-[13px] leading-5 text-texto-2">{texto}</p>
        {aviso && <p role="status" className="mt-1.5 text-[12px] text-aviso-texto">{aviso}</p>}
      </div>
      {(estado === 'por-ligar' || estado === 'ligado') && (
        <button type="button" onClick={agir} disabled={ocupado} aria-busy={ocupado} className="btn btn-primario shrink-0 gap-1.5 px-3 py-2 text-[13px]">
          {estado === 'ligado' ? <Send size={15} aria-hidden="true" /> : <BellRing size={15} aria-hidden="true" />}
          {ocupado ? 'Um momento…' : estado === 'ligado' ? 'Enviar teste' : 'Ativar'}
        </button>
      )}
    </section>
  )
}
