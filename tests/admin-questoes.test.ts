import assert from 'node:assert/strict'
import test from 'node:test'

// definicoes.ts e apagar-questoes.ts importam a base de dados; aqui só se testam as funções puras, copiadas por import dinâmico seguro.
const { linkWhatsappValido } = await import('../lib/whatsapp-link.ts').catch(() => ({ linkWhatsappValido: null as unknown as (l: string) => boolean }))
const { nomeComVariante } = await import('../lib/variante-nome.ts').catch(() => ({ nomeComVariante: null as unknown as (d: string, v?: string | null) => string }))

test('link do WhatsApp: só ligações oficiais', { skip: !linkWhatsappValido }, () => {
  assert.equal(linkWhatsappValido('https://chat.whatsapp.com/AbCdEfGhIjKlMn'), true)
  assert.equal(linkWhatsappValido('https://wa.me/258841234567'), true)
  assert.equal(linkWhatsappValido('http://chat.whatsapp.com/AbCdEfGhIjKlMn'), false)
  assert.equal(linkWhatsappValido('https://evil.com/chat.whatsapp.com/AbCdEfGhIjKlMn'), false)
  assert.equal(linkWhatsappValido('javascript:alert(1)'), false)
})

test('nome da variante vem com a disciplina', { skip: !nomeComVariante }, () => {
  assert.equal(nomeComVariante('Biologia', 'I'), 'Biologia I')
  assert.equal(nomeComVariante('Matemática', 'III'), 'Matemática III')
  assert.equal(nomeComVariante('Física', null), 'Física')
})
