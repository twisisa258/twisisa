import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CREDITOS, PRODUTOS, creditosDoDia, diaMaputo, isProduto, normalizarMsisdn, novoFimPro, passeValidoAte, proximaRenovacao, saldoDeCreditos } from '../lib/negocio'

test('preços e créditos acordados', () => {
  assert.equal(PRODUTOS.pro.precoMt, 248)
  assert.equal(PRODUTOS.pro.dias, 30)
  assert.equal(PRODUTOS.integrado.precoMt, 150)
  assert.equal(PRODUTOS.integrado.tentativas, 2)
  assert.deepEqual([CREDITOS.gratisPorDia, CREDITOS.proPorDia, CREDITOS.dica, CREDITOS.jonas], [2000, 10000, 50, 100])
  assert.equal(isProduto('pro'), true)
  assert.equal(isProduto('integrado'), true)
  assert.equal(isProduto('outro'), false)
})

test('o dia muda à meia-noite de Maputo (UTC+2)', () => {
  assert.equal(diaMaputo(new Date('2026-12-06T21:59:59Z')), '2026-12-06')
  assert.equal(diaMaputo(new Date('2026-12-06T22:00:00Z')), '2026-12-07')
  assert.equal(diaMaputo(new Date('2026-12-31T23:30:00Z')), '2027-01-01')
})

test('os créditos voltam na próxima meia-noite de Maputo', () => {
  assert.equal(proximaRenovacao(new Date('2026-12-06T10:00:00Z')).toISOString(), '2026-12-06T22:00:00.000Z')
  assert.equal(proximaRenovacao(new Date('2026-12-06T22:00:00Z')).toISOString(), '2026-12-07T22:00:00.000Z')
  assert.equal(proximaRenovacao(new Date('2026-12-06T21:59:59Z')).toISOString(), '2026-12-06T22:00:00.000Z')
})

test('saldo: grátis 2 000, Pro 10 000, nunca negativo', () => {
  assert.equal(creditosDoDia(false), 2000)
  assert.equal(creditosDoDia(true), 10000)
  assert.equal(saldoDeCreditos(false, 350), 1650)
  assert.equal(saldoDeCreditos(false, 2000), 0)
  assert.equal(saldoDeCreditos(false, 2500), 0)
  assert.equal(saldoDeCreditos(true, 0), 10000)
  assert.equal(2000 / CREDITOS.jonas, 20)
  assert.equal(2000 / CREDITOS.dica, 40)
})

test('Pro: renovar cedo soma os 30 dias ao fim atual; expirado conta a partir de agora', () => {
  const agora = new Date('2026-12-06T10:00:00Z')
  assert.equal(novoFimPro(null, agora, 30).toISOString(), '2027-01-05T10:00:00.000Z')
  assert.equal(novoFimPro(undefined, agora, 30).toISOString(), '2027-01-05T10:00:00.000Z')
  assert.equal(novoFimPro(new Date('2026-12-10T10:00:00Z'), agora, 30).toISOString(), '2027-01-09T10:00:00.000Z')
  assert.equal(novoFimPro(new Date('2026-12-01T10:00:00Z'), agora, 30).toISOString(), '2027-01-05T10:00:00.000Z')
})

test('Passe Integrado vale até ao fim do dia do exame, em Maputo', () => {
  const agora = new Date('2026-12-06T10:00:00Z')
  assert.equal(passeValidoAte('2027-01-20', agora).toISOString(), '2027-01-20T21:59:59.999Z')
  assert.equal(passeValidoAte(new Date('2027-01-20T00:00:00Z'), agora).toISOString(), '2027-01-20T21:59:59.999Z')
})

test('Passe Integrado sem data (ou com data passada) usa a reserva de 180 dias', () => {
  const agora = new Date('2026-12-06T10:00:00Z')
  const reserva = new Date(agora.getTime() + 180 * 86_400_000).toISOString()
  assert.equal(passeValidoAte(null, agora).toISOString(), reserva)
  assert.equal(passeValidoAte('2026-11-01', agora).toISOString(), reserva)
  assert.equal(passeValidoAte('lixo', agora).toISOString(), reserva)
})

test('número de telemóvel de Moçambique', () => {
  assert.equal(normalizarMsisdn('84 123 4567'), '841234567')
  assert.equal(normalizarMsisdn('+258 84 123 4567'), '841234567')
  assert.equal(normalizarMsisdn('00258841234567'), '841234567')
  assert.equal(normalizarMsisdn('258841234567'), '841234567')
  assert.equal(normalizarMsisdn('81 123 4567'), null)
  assert.equal(normalizarMsisdn('84 123'), null)
  assert.equal(normalizarMsisdn(''), null)
  assert.equal(normalizarMsisdn('abc'), null)
})
