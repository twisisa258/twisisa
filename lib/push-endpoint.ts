// Serviços de push dos navegadores. O servidor envia um pedido ao endereço guardado, por isso só se aceitam estes (evita que um
// endereço arbitrário faça o servidor ligar-se a onde não deve).
// Chrome/Edge/Opera/Brave/Samsung: FCM. Firefox: Mozilla autopush. Safari/iOS: Apple. Edge antigo/Windows: WNS.
const ALLOWED_HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']
const ALLOWED_SUFFIXES = ['.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com']

export function isAllowedPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1000) return false
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return false
  const host = url.hostname.toLowerCase()
  return ALLOWED_HOSTS.includes(host) || ALLOWED_SUFFIXES.some((suffix) => host.endsWith(suffix))
}
