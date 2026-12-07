import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { assinaturaValida, estadoDoTexto, lerCobranca, valorDoNetshop, valorParaNetshop } from '../lib/netshop'

const assinar = (corpo: string, segredo: string) => createHmac('sha256', segredo).update(corpo).digest('hex')

test('assinatura do webhook: HMAC-SHA256 do corpo bruto', () => {
  const corpo = '{"event":"charge.paid","data":{"id":"ch_1"}}'
  const boa = assinar(corpo, 'segredo')
  assert.equal(assinaturaValida(corpo, boa, 'segredo'), true)
  assert.equal(assinaturaValida(corpo, `sha256=${boa}`, 'segredo'), true)
  assert.equal(assinaturaValida(corpo, boa.toUpperCase(), 'segredo'), true)
  assert.equal(assinaturaValida(corpo, boa, 'outro-segredo'), false)
  assert.equal(assinaturaValida(`${corpo} `, boa, 'segredo'), false)
  assert.equal(assinaturaValida(corpo, 'abc', 'segredo'), false)
  assert.equal(assinaturaValida(corpo, null, 'segredo'), false)
  assert.equal(assinaturaValida(corpo, boa, undefined), false)
  assert.equal(assinaturaValida(corpo, boa, ''), false)
})

test('estados do Netshop', () => {
  assert.equal(estadoDoTexto('paid'), 'paid')
  assert.equal(estadoDoTexto('PENDING'), 'pending')
  assert.equal(estadoDoTexto('failed'), 'failed')
  assert.equal(estadoDoTexto('expired'), 'failed')
  assert.equal(estadoDoTexto('qualquer'), 'unknown')
  assert.equal(estadoDoTexto(undefined), 'unknown')
})

test('lê a cobrança com ou sem envelope «data»', () => {
  const plano = lerCobranca({ id: 'ch_1', status: 'pending', amount: 248, reference: 'ord_x' })
  assert.deepEqual(plano, { id: 'ch_1', estado: 'pending', valorMt: 248, referencia: 'ord_x', urlPagamento: null })
  const envelope = lerCobranca({ event: 'charge.paid', data: { id: 'ch_2', status: 'paid', amount: '150', reference: 'ord_y', checkout_url: 'https://pay.example/x' } })
  assert.deepEqual(envelope, { id: 'ch_2', estado: 'paid', valorMt: 150, referencia: 'ord_y', urlPagamento: 'https://pay.example/x' })
  assert.equal(lerCobranca({ status: 'paid' }), null)
  assert.equal(lerCobranca(null), null)
  assert.equal(lerCobranca('texto'), null)
  assert.equal(lerCobranca([]), null)
})

test('valor sem campo «amount» fica nulo (não se inventa um valor)', () => {
  assert.equal(lerCobranca({ id: 'ch_3', status: 'paid' })?.valorMt, null)
})

test('unidade do valor: meticais por omissão', () => {
  assert.equal(valorParaNetshop(248), 248)
  assert.equal(valorDoNetshop(248), 248)
})
