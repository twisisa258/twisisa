'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { OperadoraLogo } from '@/components/plano/operadoras'
import { PRODUTOS, normalizarMsisdn, type ProdutoId } from '@/lib/negocio'
import { OPERADORAS, formatarNumero, operadoraDoNumero, operadoraPorId, soDigitos, type OperadoraId } from '@/lib/plano'

// Escolha do meio de pagamento e do número. O operador é reconhecido pelo prefixo e escolhe-se sozinho.
// O pedido vai ao servidor, que cobra no telemóvel (Netshop). O acesso só liga depois de o servidor confirmar o pagamento;
// esta página limita-se a perguntar de tempos a tempos. Sem `ativo`, nada se cobra e o botão fica desativado.
type Fase = 'form' | 'enviando' | 'espera' | 'pago' | 'falhou'
type Vista = { id: string; estado: 'pending' | 'paid' | 'failed' | 'expired' | 'review' }

const INTERVALO_MS = 3500
const LIMITE_ESPERA_MS = 5 * 60_000

export function PagarForm({ titulo = 'Pagar com', produto = 'pro', ativo = false }: { titulo?: string; produto?: ProdutoId; ativo?: boolean }) {
  const router = useRouter()
  const [operadora, setOperadora] = useState<OperadoraId>('mpesa')
  const [digitos, setDigitos] = useState('')
  const [fase, setFase] = useState<Fase>('form')
  const [mensagem, setMensagem] = useState('')
  const [encomenda, setEncomenda] = useState<string | null>(null)
  const inicioEspera = useRef(0)
  const detetada = operadoraDoNumero(digitos)
  const preco = PRODUTOS[produto].precoMt
  const numeroValido = normalizarMsisdn(digitos) !== null && detetada === operadora

  function escrever(texto: string) {
    const novos = soDigitos(texto)
    setDigitos(novos)
    const nova = operadoraDoNumero(novos)
    if (nova) setOperadora(nova)
  }

  const aviso =
    digitos.length >= 2 && !detetada
      ? 'Este número não é M-Pesa, e-Mola nem mKesh.'
      : detetada && detetada !== operadora
        ? `Este número é ${operadoraPorId(detetada)?.nome}.`
        : detetada
          ? `Número ${operadoraPorId(detetada)?.nome}.`
          : ''

  // Enquanto espera, pergunta ao servidor de poucos em poucos segundos. Quem decide é o servidor.
  useEffect(() => {
    if (fase !== 'espera' || !encomenda) return
    let parado = false
    const verificar = async () => {
      if (Date.now() - inicioEspera.current > LIMITE_ESPERA_MS) {
        setMensagem('Ainda não recebemos a confirmação. Se já pagaste, o acesso liga-se sozinho dentro de instantes; podes sair desta página.')
        return
      }
      try {
        const resposta = await fetch(`/api/pagamentos/${encomenda}`, { cache: 'no-store' })
        const dados = (await resposta.json().catch(() => null)) as { encomenda?: Vista } | null
        if (parado || !dados?.encomenda) return
        const estado = dados.encomenda.estado
        if (estado === 'paid') {
          setFase('pago')
          router.refresh()
        } else if (estado === 'failed' || estado === 'expired') {
          setFase('falhou')
          setMensagem(estado === 'expired' ? 'O pedido caducou sem pagamento. Podes tentar de novo.' : 'O pagamento não foi concluído. Não foste cobrado. Podes tentar de novo.')
        } else if (estado === 'review') {
          setMensagem('Estamos a confirmar o teu pagamento. Não precisas de pagar outra vez.')
        }
      } catch {
        /* sem ligação por um instante: tenta na próxima volta */
      }
    }
    const timer = setInterval(verificar, INTERVALO_MS)
    return () => {
      parado = true
      clearInterval(timer)
    }
  }, [fase, encomenda, router])

  async function pagar() {
    if (!ativo || !numeroValido || fase === 'enviando') return
    setFase('enviando')
    setMensagem('')
    try {
      const resposta = await fetch('/api/pagamentos/criar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ produto, metodo: operadora, numero: digitos }) })
      const dados = (await resposta.json().catch(() => null)) as { encomenda?: Vista; error?: string } | null
      if (!resposta.ok || !dados?.encomenda) {
        setFase('form')
        setMensagem(dados?.error ?? 'Não foi possível iniciar o pagamento. Tenta outra vez.')
        return
      }
      setEncomenda(dados.encomenda.id)
      if (dados.encomenda.estado === 'paid') {
        setFase('pago')
        router.refresh()
        return
      }
      inicioEspera.current = Date.now()
      setFase('espera')
    } catch {
      setFase('form')
      setMensagem('Sem ligação. Verifica a internet e tenta outra vez.')
    }
  }

  function recomecar() {
    setFase('form')
    setEncomenda(null)
    setMensagem('')
  }

  if (fase === 'pago') {
    return (
      <div className="pl-caixa" role="status">
        <p className="pl-titulo">Pagamento confirmado</p>
        <p className="pl-apoio">O teu acesso já está ligado. Obrigado por apoiares o Twisisa.</p>
      </div>
    )
  }

  if (fase === 'espera') {
    return (
      <div className="pl-caixa" role="status" aria-live="polite">
        <p className="pl-titulo">Confirma no teu telemóvel</p>
        <p className="pl-apoio">Foi enviado um pedido de {preco} MT para o {operadoraPorId(operadora)?.nome}. Introduz o teu PIN para concluir. Podes sair desta página: o acesso liga-se sozinho quando o pagamento chegar.</p>
        {mensagem && <p className="pl-aviso">{mensagem}</p>}
      </div>
    )
  }

  const ocupado = fase === 'enviando'
  return (
    <div className="pl-caixa">
      <fieldset className="pl-campo">
        <legend>{titulo}</legend>
        <div className="pl-meios">
          {OPERADORAS.map((item) => (
            <label key={item.id} className="pl-meio">
              <input type="radio" name="meio" value={item.id} checked={operadora === item.id} onChange={() => setOperadora(item.id)} disabled={ocupado} />
              <OperadoraLogo id={item.id} tamanho="g" />
              <small>{item.prefixos.join(' · ')}</small>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="pl-campo">
        <label htmlFor="pl-numero">Número</label>
        <div className="pl-tel">
          <span aria-hidden="true">+258</span>
          <input id="pl-numero" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={11} placeholder="84 000 0000" value={formatarNumero(digitos)} onChange={(event) => escrever(event.target.value)} aria-describedby="pl-aviso" disabled={ocupado} />
        </div>
        <p id="pl-aviso" className="pl-aviso" aria-live="polite">{aviso}</p>
      </div>

      {mensagem && <p className="pl-aviso" role="alert">{mensagem}</p>}
      <button type="button" className="btn btn-primario w-full" disabled={!ativo || !numeroValido || ocupado} aria-busy={ocupado} onClick={pagar}>
        {ocupado ? 'A enviar o pedido…' : fase === 'falhou' ? `Tentar de novo · ${preco} MT` : `Pagar ${preco} MT`}
      </button>
      {fase === 'falhou' && <button type="button" className="btn btn-secundario w-full" onClick={recomecar}>Mudar o número</button>}
      <p className="pl-nota">{ativo ? 'Confirmamos o pagamento com o operador antes de ligar o acesso. Sem cobrança duplicada.' : 'Pagamento por meios locais disponível em breve.'}</p>
    </div>
  )
}
