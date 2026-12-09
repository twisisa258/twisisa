import assert from 'node:assert/strict'
import { test } from 'node:test'
import { linkWhatsappValido } from '../lib/whatsapp-link'
import { nomeComVariante } from '../lib/variante-nome'

test('link do WhatsApp: só ligações oficiais', () => {
  assert.equal(linkWhatsappValido('https://chat.whatsapp.com/AbCdEfGhIjKlMn'), true)
  assert.equal(linkWhatsappValido('https://wa.me/258841234567'), true)
  assert.equal(linkWhatsappValido('http://chat.whatsapp.com/AbCdEfGhIjKlMn'), false)
  assert.equal(linkWhatsappValido('https://evil.com/chat.whatsapp.com/AbCdEfGhIjKlMn'), false)
  assert.equal(linkWhatsappValido('javascript:alert(1)'), false)
})

test('nome da variante vem com a disciplina', () => {
  assert.equal(nomeComVariante('Biologia', 'I'), 'Biologia I')
  assert.equal(nomeComVariante('Matemática', 'III'), 'Matemática III')
  assert.equal(nomeComVariante('Física', null), 'Física')
})
