import { Cartoes, Chamada, Shell, Topo } from '@/components/marketing/shell'
import { SeloPlus } from '@/components/plano/selo-plus'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Twisisa Pro | Twisisa', description: 'O que vai incluir o Twisisa Pro. Em breve.', path: '/pro' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Em breve" title="Twisisa Pro.">A subscrição ainda não está à venda. Estes são o preço e os benefícios previstos.</Topo>
      <div className="lp-w">
        <p className="lp-price"><SeloPlus decorativo className="lp-price-selo" /> 248 <small>MT / mês</small></p>
        <Cartoes items={[
          { icon: 'doc', title: 'Modelo integrado', text: 'Sem taxas adicionais.', href: '/modelo-integrado', link: 'Saber mais' },
          { icon: 'bars', title: 'Área VIP', text: 'Número de questões configurável.' },
          { icon: 'selo', title: 'Distintivo', text: 'Distintivo de protecção no perfil.' },
        ]} />
      </div>
      <Chamada title="Cria a conta e começa grátis." />
    </Shell>
  )
}
