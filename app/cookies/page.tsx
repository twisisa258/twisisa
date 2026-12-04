import { Cartoes, Shell, Topo } from '@/components/marketing/shell'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({ title: 'Cookies | Twisisa', description: 'Que dados o Twisisa guarda no teu navegador.', path: '/cookies' })

export default function Page() {
  return (
    <Shell>
      <Topo eyebrow="Legal" title="Cookies.">O que fica guardado no teu navegador.</Topo>
      <div className="lp-w">
        <Cartoes items={[
          { icon: 'in', title: 'Sessão', text: 'Um cookie mantém a tua sessão iniciada. É necessário para usar a conta.' },
          { icon: 'cookie', title: 'Preferências', text: 'O navegador guarda escolhas como o tema e a resposta sobre cookies.' },
          { icon: 'bars', title: 'Estatísticas', text: 'Os cookies do Google Analytics só são guardados se aceitares.', href: '/privacidade', link: 'Gerir na privacidade' },
        ]} />
      </div>
    </Shell>
  )
}
