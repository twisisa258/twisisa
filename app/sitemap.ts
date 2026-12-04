import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

// Só páginas explicativas. Exames e questões exigem conta e nunca entram aqui.
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/exames', '/modos', '/modelo-integrado', '/jonas', '/pro', '/termos', '/privacidade', '/cookies', '/acessibilidade'].map((path) => ({ url: `${SITE_URL}${path}` }))
}
