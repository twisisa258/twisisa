import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estadoPush, type SinaisPush } from '../lib/push-estado'

const base: SinaisPush = { temChave: true, suporta: true, ios: false, instalada: false, permissao: 'default', registado: false }

test('cada situação tem um estado visível', () => {
  assert.equal(estadoPush(base), 'por-ligar')
  assert.equal(estadoPush({ ...base, temChave: false }), 'sem-chave')
  assert.equal(estadoPush({ ...base, ios: true, suporta: false }), 'instalar')
  assert.equal(estadoPush({ ...base, suporta: false }), 'sem-suporte')
  assert.equal(estadoPush({ ...base, permissao: 'denied' }), 'bloqueado')
  assert.equal(estadoPush({ ...base, permissao: 'granted', registado: true }), 'ligado')
})

test('permissão dada sem registo no servidor não conta como ligado', () => {
  assert.equal(estadoPush({ ...base, permissao: 'granted' }), 'por-ligar')
})
