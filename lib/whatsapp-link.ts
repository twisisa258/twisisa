/** Só se aceitam ligações oficiais do WhatsApp: grupo, canal ou número. */
export function linkWhatsappValido(link: string): boolean {
  return /^https:\/\/(chat\.whatsapp\.com\/[A-Za-z0-9_-]{10,}|wa\.me\/(\d{8,15}|channel\/[A-Za-z0-9_-]+)|whatsapp\.com\/channel\/[A-Za-z0-9_-]+)(\?[^\s]*)?$/.test(link)
}
