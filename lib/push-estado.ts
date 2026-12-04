// Estado das notificações NESTE aparelho. Puro, para se poder testar: nenhum estado esconde o problema em silêncio.
export type EstadoPush = 'ligado' | 'por-ligar' | 'bloqueado' | 'instalar' | 'sem-suporte' | 'sem-chave'

export type SinaisPush = { temChave: boolean; suporta: boolean; ios: boolean; instalada: boolean; permissao: 'default' | 'granted' | 'denied'; registado: boolean }

export function estadoPush(s: SinaisPush): EstadoPush {
  if (!s.temChave) return 'sem-chave'
  // No iPhone o push só existe com a app no ecrã principal.
  if (s.ios && !s.instalada) return 'instalar'
  if (!s.suporta) return 'sem-suporte'
  if (s.permissao === 'denied') return 'bloqueado'
  return s.permissao === 'granted' && s.registado ? 'ligado' : 'por-ligar'
}
