import { Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Acessibilidade | Twisisa', description: 'Acessibilidade no Twisisa.', path: '/acessibilidade' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Legal" title="Acessibilidade.">Queremos que o Twisisa se leia bem no telemóvel e se use com teclado. Ainda não fizemos uma auditoria formal de acessibilidade.</Topo>
      <div className="lp-w" style={{ paddingBottom: 40 }} />
    </Shell>
  )
}
