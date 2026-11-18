// Durante o `next build` a base de dados pode não estar acessível (por exemplo, previews sem DATABASE_URL).
// Nessa fase devolve-se o valor de reserva, para o build não falhar. Em execução o erro propaga-se:
// assim a Vercel mantém a versão anterior da página (ou do sitemap) em vez de guardar uma versão vazia.
export async function orFallbackAtBuild<T>(task: Promise<T>, fallback: T): Promise<T> {
  try {
    return await task
  } catch (error) {
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      console.error('[BUILD] consulta falhou durante o build; a usar o valor de reserva', error)
      return fallback
    }
    throw error
  }
}
