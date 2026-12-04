import { Cartoes, Chamada, Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Modos de preparação | Twisisa', description: 'Prática, modo rápido e revisão dos erros para o exame de admissão.', path: '/modos' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Escolhe como treinar" title="Um modo para cada etapa.">Para treinar precisas de conta.</Topo>
      <section className="mk-w">
        <Cartoes items={[
          { title: 'Prática', text: 'Resolve questões sem pressão de tempo, com correcção a cada resposta.', tags: ['Até 40 questões', 'Ao teu ritmo'] },
          { title: 'Modo rápido', text: 'Treina a rapidez e decide sob pressão.', tags: ['10 questões', '90 segundos por questão'] },
          { title: 'Revisar erros', text: 'Volta às questões que falhaste.' },
          { title: 'Simulador', text: 'Uma experiência semelhante ao exame.', tags: ['Em breve', '40 questões', '3 horas por disciplina'] },
          { title: 'Modelo integrado (UEM)', text: 'Dois exames na mesma sessão.', tags: ['Em breve', '3 horas'], href: '/modelo-integrado', link: 'Saber mais' },
        ]} />
      </section>
      <Chamada title="Começa a treinar." />
    </Shell>
  )
}
