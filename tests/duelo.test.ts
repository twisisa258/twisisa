import assert from 'node:assert/strict'
import { test } from 'node:test'
import { configValida } from '../lib/duelo-regras'

test('duelo: 10 questões, tempo real e sem tempo por omissão', () => {
  assert.deepEqual(configValida({}), { disciplinaId: null, total: 10, modo: 'tempo_real', segundos: null })
  assert.deepEqual(configValida(null), { disciplinaId: null, total: 10, modo: 'tempo_real', segundos: null })
})

test('duelo: entre 5 e 40 questões', () => {
  assert.equal(configValida({ total: 4 }), null)
  assert.equal(configValida({ total: 41 }), null)
  assert.equal(configValida({ total: 5 })?.total, 5)
  assert.equal(configValida({ total: 40 })?.total, 40)
  assert.equal(configValida({ total: 12.5 }), null)
  assert.equal(configValida({ total: 'abc' }), null)
})

test('duelo: modo, disciplina e tempo por questão', () => {
  assert.equal(configValida({ modo: 'assincrono' })?.modo, 'assincrono')
  assert.equal(configValida({ modo: 'outro' })?.modo, 'tempo_real')
  assert.equal(configValida({ disciplinaId: 'mat' })?.disciplinaId, 'mat')
  assert.equal(configValida({ segundos: 0 })?.segundos, null)
  assert.equal(configValida({ segundos: 60 })?.segundos, 60)
  assert.equal(configValida({ segundos: 5 }), null)
  assert.equal(configValida({ segundos: 500 }), null)
})
