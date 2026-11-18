import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedPushEndpoint } from '@/lib/push-endpoint'

test('aceita os serviços de push dos navegadores', () => {
  for (const url of [
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QAbc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ]) assert.equal(isAllowedPushEndpoint(url), true, url)
})

test('recusa endereços que não são de um serviço de push', () => {
  for (const url of [
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://evil.example.com/fcm.googleapis.com',
    'https://fcm.googleapis.com.evil.com/x',
    'https://notify.windows.com.evil.com/x',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/x',
    'https://user:pass@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    'não é um url',
    '',
  ]) assert.equal(isAllowedPushEndpoint(url), false, url)
  assert.equal(isAllowedPushEndpoint(undefined), false)
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/' + 'a'.repeat(1000)), false)
})
