import { Cartoes, Chamada, Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Twisisa Pro | Twisisa', description: 'O que vai incluir o Twisisa Pro. Em breve.', path: '/pro' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Em breve" title="Twisisa Pro.">A subscrição ainda não está à venda. Estes são o preço e os benefícios previstos.</Topo>
      <section className="mk-w">
        <p className="mk-price">248 <small>MT / mês</small></p>
        <Cartoes items={[
          { title: 'Modelo integrado', text: 'Sem taxas adicionais.', href: '/modelo-integrado', link: 'Saber mais' },
          { title: 'Área VIP', text: 'Número de questões configurável.' },
          { title: 'Distintivo', text: 'Distintivo de protecção no perfil.' },
        ]} />
      </section>
      <Chamada title="Cria a conta e começa grátis." />
    </Shell>
  )
}
