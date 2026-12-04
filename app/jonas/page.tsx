import Link from 'next/link'
import { Cartoes, Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Jonas, o explicador | Twisisa', description: 'O Jonas explica a matéria passo a passo durante a preparação.', path: '/jonas' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Assistente de estudo" title="Conhece o Jonas.">O Jonas é o explicador do Twisisa. É um assistente de inteligência artificial e pode errar: confirma o que for importante.</Topo>
      <div className="lp-w">
        <Cartoes items={[
          { icon: 'help', title: 'Tira dúvidas', text: 'Pergunta sobre um conceito ou um exercício.' },
          { icon: 'rep', title: 'Percebe os erros', text: 'Pede a explicação de uma questão que falhaste.' },
          { icon: 'bulb', title: 'Estuda com contexto', text: 'Escolhe a disciplina e continua conversas anteriores.' },
        ]} />
        <p className="lp-acts2"><Link className="lp-btn lp-main" href="/aluno/jonas">Falar com o Jonas</Link></p>
      </div>
    </Shell>
  )
}
