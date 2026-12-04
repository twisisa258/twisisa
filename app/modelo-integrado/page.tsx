import { Cartoes, Chamada, Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Modelo integrado da UEM | Twisisa', description: 'O formato integrado dos exames da UEM. Em breve no Twisisa.', path: '/modelo-integrado' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Só UEM · Em breve" title="Modelo integrado.">Na UEM, o exame integrado junta dois exames numa sessão de 3 horas. Este modo ainda está em preparação.</Topo>
      <div className="lp-w">
        <Cartoes items={[
          { icon: 'doc', title: 'Formato previsto', text: 'Dois exames na mesma sessão.', tags: ['Em breve', '3 horas'] },
          { icon: 'timer', title: 'Acesso previsto', text: 'Disponível 10 dias antes do exame. 150 MT em separado, ou incluído no Twisisa Pro.', href: '/pro', link: 'Ver o Pro' },
          { icon: 'pen', title: 'Enquanto isso', text: 'Treina cada disciplina com a Prática e o modo rápido.', href: '/modos', link: 'Ver os modos' },
        ]} />
      </div>
      <Chamada title="Começa já pelas tuas disciplinas." />
    </Shell>
  )
}
