import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classificacao, emPausa, INTEGRADO, podeComecar, podePausar, restanteMs, type Relogio } from '../lib/integrado-regras'

const MIN = 60_000
const r: Relogio = { inicio: 0, pausaInicio: null, pausaFim: null }

test('o relógio não pára fora da pausa', () => {
  assert.equal(restanteMs(r, 60 * MIN), 120 * MIN)
  assert.equal(restanteMs(r, 999 * MIN), 0)
})

test('a pausa não conta, até 5 minutos', () => {
  const p = { ...r, pausaInicio: 10 * MIN }
  assert.equal(restanteMs(p, 13 * MIN), 170 * MIN)
  assert.equal(emPausa(p, 13 * MIN), true)
  assert.equal(restanteMs(p, 20 * MIN), 165 * MIN)
  assert.equal(emPausa(p, 20 * MIN), false)
  assert.equal(restanteMs({ ...p, pausaFim: 12 * MIN }, 20 * MIN), 162 * MIN)
})

test('só há uma pausa', () => {
  assert.equal(podePausar(r, MIN), true)
  assert.equal(podePausar({ ...r, pausaInicio: 0, pausaFim: MIN }, 2 * MIN), false)
})

test('150 MT: duas tentativas, até ao exame', () => {
  assert.equal(INTEGRADO.tentativas, 2)
  assert.equal(podeComecar({ pro: false, compra: null }, 0), false)
  assert.equal(podeComecar({ pro: false, compra: { validaAte: 10, usadas: 1 } }, 5), true)
  assert.equal(podeComecar({ pro: false, compra: { validaAte: 10, usadas: 2 } }, 5), false)
  assert.equal(podeComecar({ pro: false, compra: { validaAte: 10, usadas: 0 } }, 11), false)
  assert.equal(podeComecar({ pro: true, compra: null }, 0), true)
})

test('classificação pelos pesos do curso', () => {
  assert.equal(classificacao([{ nota: 14, peso: 70 }, { nota: 10, peso: 30 }]), 12.8)
  assert.throws(() => classificacao([{ nota: 14, peso: 70 }]))
})
