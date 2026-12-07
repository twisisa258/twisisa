import assert from 'node:assert/strict'
import { test } from 'node:test'
import { diasAteExame, metaValida, notaEstimada, virgula } from '../lib/nota-estimada'

const d = (id: string, answered: number, correct: number) => ({ id, name: id, answered, correct })

test('sem respostas suficientes não há nota', () => {
  assert.equal(notaEstimada([d('bio', 10, 8)]), null)
  assert.equal(notaEstimada([]), null)
})

test('nota = média da percentagem por disciplina × 20', () => {
  const r = notaEstimada([d('bio', 20, 15), d('qui', 20, 10)], 14)
  assert.equal(r?.nota, 12.5)
  assert.deepEqual(r?.disciplinas.map((x) => x.nota), [15, 10])
  assert.equal(r?.falta, 1.5)
})

test('disciplinas com menos de 5 respostas ficam fora; meta cumprida não tem «falta»', () => {
  const r = notaEstimada([d('bio', 20, 20), d('qui', 3, 0)], 14)
  assert.equal(r?.nota, 20)
  assert.equal(r?.falta, null)
  assert.equal(r?.disciplinas.length, 1)
})

test('meta válida e vírgula decimal', () => {
  assert.equal(metaValida(14), 14)
  assert.equal(metaValida('16'), 16)
  assert.equal(metaValida(9), null)
  assert.equal(metaValida(14.5), null)
  assert.equal(virgula(11.2), '11,2')
})

test('dias até ao exame (Maputo)', () => {
  const agora = new Date('2026-12-07T10:00:00Z')
  assert.equal(diasAteExame('2026-12-08', agora), 1)
  assert.equal(diasAteExame('2027-01-23', agora), 47)
  assert.equal(diasAteExame('2026-12-07', agora), 0)
  assert.equal(diasAteExame('2026-12-01', agora), null)
  assert.equal(diasAteExame(null, agora), null)
})
