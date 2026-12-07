import Link from 'next/link'
import { Cartoes, Chamada, Shell, Topo } from '@/components/marketing/shell'
import { SeloPlus } from '@/components/plano/selo-plus'
import { CREDITOS, PRODUTOS } from '@/lib/negocio'
import { PAGAMENTO_ATIVO } from '@/lib/plano'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Twisisa Pro | Twisisa', description: 'Twisisa Pro: mais créditos para o Jonas, por 248 MT durante 30 dias. A Prática e o Simulador são livres para todos.', path: '/pro' })

const milhares = (n: number) => n.toLocaleString('pt-PT')

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow={PAGAMENTO_ATIVO ? 'Twisisa Pro' : 'Em breve'} title="Twisisa Pro.">
        {PAGAMENTO_ATIVO ? 'Mais créditos para o Jonas e as dicas. A Prática, o Simulador e o Duelo continuam livres para todos.' : 'A subscrição ainda não está à venda. Estes são o preço e os benefícios previstos.'}
      </Topo>
      <div className="lp-w">
        <p className="lp-price"><SeloPlus decorativo className="lp-price-selo" /> {PRODUTOS.pro.precoMt} <small>MT / {PRODUTOS.pro.dias} dias</small></p>
        <Cartoes items={[
          { icon: 'bars', title: `${milhares(CREDITOS.proPorDia)} créditos por dia`, text: `Grátis tens ${milhares(CREDITOS.gratisPorDia)}. Cada pergunta ao Jonas custa ${CREDITOS.jonas}. Renovam às 00:00.` },
          { icon: 'doc', title: 'Modelo integrado', text: 'Acesso incluído quando abrir. Sem taxas adicionais.', href: '/modelo-integrado', link: 'Saber mais' },
          { icon: 'selo', title: 'Distintivo', text: 'Selo Plus junto à tua foto.' },
        ]} />
        {PAGAMENTO_ATIVO && <p><Link href="/aluno/plano" className="btn btn-primario">Subscrever o Pro</Link></p>}
      </div>
      <Chamada title="Cria a conta e começa grátis." />
    </Shell>
  )
}
