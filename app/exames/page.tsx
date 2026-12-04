import Link from 'next/link'
import { Cartoes, Chamada, Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Exames de admissão da UEM e UP | Twisisa', description: 'Como preparar os exames de admissão da UEM e da UP no Twisisa.', path: '/exames' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Exames de admissão" title="Encontra o teu exame.">Os exames da UEM e da UP estão na área do estudante. Para os consultar precisas de conta.</Topo>
      <section className="mk-w">
        <Cartoes items={[
          { title: '1. Cria a conta', text: 'Indica a instituição e o curso a que te candidatas.' },
          { title: '2. Escolhe a disciplina', text: 'O teu curso define as disciplinas do exame.' },
          { title: '3. Começa a preparar', text: 'Consulta os exames disponíveis e treina com questões.' },
        ]} />
        <p className="mk-acts"><Link className="mk-btn" href="/biblioteca/exames">Abrir os exames</Link><Link className="mk-btn mk-ol" href="/sign-up">Criar conta</Link></p>
      </section>
    </Shell>
  )
}
