import { test } from 'node:test'
import assert from 'node:assert/strict'
import { podeFazerSimulado, relogioLongo } from '../lib/simulado-regras'
import { pickQuestions } from '../lib/quiz-engine'

test('Simulador livre para todos (sem limite semanal)', () => {
  assert.equal(podeFazerSimulado(false, 0), true)
  assert.equal(podeFazerSimulado(false, 1), true)
  assert.equal(podeFazerSimulado(false, 50), true)
  assert.equal(podeFazerSimulado(true, 9), true)
})

test('relógio de 3 horas', () => {
  assert.equal(relogioLongo(10800), '3:00:00')
  assert.equal(relogioLongo(59), '0:00:59')
  assert.equal(relogioLongo(-1), '0:00:00')
})

test('com 40 questões já vistas, certas e erradas, continua a haver prova completa', () => {
  const todas = Array.from({ length: 40 }, (_, i) => ({ id: `q${i}`, examYear: 2020, topicId: null, variant: null, timesShown: 3, lastResult: i % 2 ? ('right' as const) : ('wrong' as const), lastShownAt: Date.now() }))
  const escolhidas = pickQuestions(todas, { size: 40, wantsVariant: false, auxiliary: 'mixed', retryCooldownMs: 0, retryShare: 1 })
  assert.equal(new Set(escolhidas).size, 40)
})
