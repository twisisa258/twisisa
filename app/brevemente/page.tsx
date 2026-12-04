import Link from 'next/link'
import { Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Brevemente | Twisisa', description: 'As questões de demonstração ainda não estão disponíveis.', path: '/brevemente', index: false })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Questões sem conta" title="Brevemente.">Ainda não há questões de demonstração. As questões e os exames estão na área do estudante, com sessão iniciada.</Topo>
      <div className="lp-w">
        <p className="lp-acts2"><Link className="lp-btn lp-main" href="/sign-up">Criar conta</Link><Link className="lp-btn lp-ol" href="/">Voltar ao início</Link></p>
      </div>
    </Shell>
  )
}
