'use client'

// Um só aviso de cada vez no Início, por ordem de prioridade: sessão em curso, anúncio urgente, novidade,
// avisos de estudo, notificações, instalar a app, oferta. Na primeira visita é um cartão; depois encolhe
// para uma linha. Fechado, volta ao fim de 7 dias. Nada abre sozinho por cima do ecrã.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Bell, ClipboardCheck, Download, Info, Megaphone, Sparkles, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import { MiniModal } from '@/components/aluno/mini-modal'
import { fechar, foiFechado } from '@/lib/dispensar'
import { ativarPush, eIos, instaladaComoApp, pushLigado, suportaPush } from '@/lib/push-client'

export type AvisoInicio = {
  id: string
  icon: 'sessao' | 'urgente' | 'anuncio' | 'novidade' | 'estudo' | 'oferta'
  title: string
  text?: string
  href: string
  cta: string
}

type Item = Omit<AvisoInicio, 'icon' | 'href'> & { icon: LucideIcon; href?: string; acao?: () => void; urgente?: boolean }
type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const ICONES: Record<AvisoInicio['icon'], LucideIcon> = { sessao: ClipboardCheck, urgente: TriangleAlert, anuncio: Megaphone, novidade: Sparkles, estudo: Info, oferta: Sparkles }
const DIAS = 7

export function AvisoUnico({ items, publicKey }: { items: AvisoInicio[]; publicKey: string }) {
  const chave = publicKey.trim()
  const [pronto, setPronto] = useState(false)
  const [porLigar, setPorLigar] = useState(false)
  const [instalar, setInstalar] = useState<'android' | 'ios' | null>(null)
  const [escolhido, setEscolhido] = useState<{ id: string; curto: boolean } | null>(null)
  const [fechado, setFechado] = useState(false)
  const [folha, setFolha] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const evento = useRef<EventoInstalar | null>(null)

  useEffect(() => {
    let vivo = true
    const instalada = instaladaComoApp()
    const ua = navigator.userAgent
    if (!instalada && eIos() && !/CriOS|FxiOS|EdgiOS/.test(ua)) setInstalar('ios')
    const onPrompt = (event: Event) => {
      event.preventDefault()
      evento.current = event as EventoInstalar
      setInstalar('android')
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    void (async () => {
      if (chave && suportaPush() && Notification.permission !== 'denied') {
        // pushLigado também volta a enviar ao servidor o registo deste aparelho.
        const ligado = await pushLigado(chave).catch(() => true)
        if (vivo) setPorLigar(!ligado)
      }
      if (vivo) setPronto(true)
    })()
    return () => {
      vivo = false
      window.removeEventListener('beforeinstallprompt', onPrompt)
    }
  }, [chave])

  async function instalarApp() {
    const e = evento.current
    if (!e) return
    await e.prompt()
    await e.userChoice
    evento.current = null
    setInstalar(null)
    setFechado(true)
  }

  const todos: Item[] = items.filter((item) => item.icon !== 'oferta').map((item) => ({ ...item, icon: ICONES[item.icon], urgente: item.icon === 'urgente' }))
  if (porLigar) todos.push({ id: 'notificacoes', icon: Bell, title: 'Ativa os lembretes de estudo', text: 'No máximo um por dia.', cta: 'Ativar', acao: () => setFolha(true) })
  if (instalar) todos.push({ id: 'instalar-barra', icon: Download, title: 'Instala a Twisisa', text: instalar === 'ios' ? 'Toca em Partilhar e depois em «Adicionar ao ecrã principal».' : 'Abre mais depressa, a partir do ecrã principal.', cta: 'Instalar', acao: instalar === 'android' ? () => void instalarApp() : undefined })
  for (const item of items) if (item.icon === 'oferta') todos.push({ ...item, icon: ICONES.oferta })

  const primeiro = pronto ? todos.find((item) => !foiFechado(item.id)) : undefined

  // Decide uma vez se o aviso aparece em cartão (primeira vez) ou em linha (já foi visto).
  useEffect(() => {
    if (fechado || !primeiro || escolhido?.id === primeiro.id) return
    let visto = false
    try {
      visto = window.localStorage.getItem(`tw:visto:${primeiro.id}`) !== null
      window.localStorage.setItem(`tw:visto:${primeiro.id}`, '1')
    } catch {
      // Sem armazenamento: fica em cartão.
    }
    setEscolhido({ id: primeiro.id, curto: visto })
  }, [primeiro, escolhido, fechado])

  async function permitir() {
    setOcupado(true)
    setErro(null)
    const resultado = await ativarPush(chave)
    setOcupado(false)
    if (resultado.ok) { setFolha(false); setPorLigar(false); setFechado(true) }
    else setErro(resultado.mensagem)
  }

  const item = !fechado && primeiro && escolhido?.id === primeiro.id ? primeiro : null
  const Icon = item?.icon
  // Depois de fechar, não entra outro aviso no lugar: o seguinte fica para a próxima visita.
  const close = () => { if (item) fechar(item.id, DIAS); setFechado(true) }
  const botao = 'inline-flex min-h-9 items-center gap-1 border-0 bg-transparent p-0 text-[13px] font-bold text-marca no-underline'
  const acao = item && (item.href ? (
    <Link href={item.href} className={botao}>{item.cta}<ArrowRight size={14} aria-hidden /></Link>
  ) : item.acao ? (
    <button type="button" onClick={item.acao} className={botao}>{item.cta}<ArrowRight size={14} aria-hidden /></button>
  ) : null)

  return (
    <>
      {item && Icon && (
        <section aria-label="Aviso" role={item.urgente ? 'alert' : undefined} className={`flex gap-3 rounded-2xl border bg-white pl-3 pr-1 ${item.urgente ? 'border-aviso' : 'border-linha'} ${escolhido!.curto ? 'items-center py-1' : 'items-start py-3'}`}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-marca-suave text-marca"><Icon size={17} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className={`text-[14px] font-semibold leading-5 text-texto ${escolhido!.curto ? 'truncate' : ''}`}>{item.title}</p>
            {!escolhido!.curto && item.text && <p className="line-clamp-3 text-[13px] leading-5 text-texto-2">{item.text}</p>}
            {!escolhido!.curto && acao}
          </div>
          {escolhido!.curto && <div className="shrink-0">{acao}</div>}
          <button type="button" onClick={close} aria-label="Fechar aviso" className="btn btn-icone shrink-0"><X size={18} aria-hidden /></button>
        </section>
      )}
      <MiniModal open={folha} onClose={() => setFolha(false)} title="Receber lembretes de estudo?">
        <p className="text-[14px] leading-5 text-texto-2">Um aviso curto quando fizer falta praticar, no máximo um por dia. Podes desligar quando quiseres, no perfil.</p>
        {erro && <p role="status" className="mt-3 text-[13px] text-aviso-texto">{erro}</p>}
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={permitir} disabled={ocupado} aria-busy={ocupado} className="btn btn-primario flex-1">{ocupado ? 'A ligar…' : 'Permitir notificações'}</button>
          <button type="button" onClick={() => { setFolha(false); close() }} className="btn btn-terciario">Agora não</button>
        </div>
      </MiniModal>
    </>
  )
}
