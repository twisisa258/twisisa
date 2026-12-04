import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Cartoes, Chamada, Shell } from '@/components/marketing/shell'
import { SITE_DESCRIPTION, SITE_TITLE, pageMetadata } from '@/lib/seo'

export const metadata: Metadata = { ...pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: '/' }), title: { absolute: SITE_TITLE } }

export default function Page() {
  return (
    <Shell hero>
      <section className="mk-hero">
        <Image src="/images/inicio-hero.jpg" alt="" fill priority sizes="100vw" />
        <div className="mk-w">
          <h1>Entra no exame com confiança.</h1>
          <p>Treina hoje. Reconhece as tuas dificuldades. Chega mais confiante.</p>
          <div className="mk-acts"><Link className="mk-btn" href="/sign-up">Criar conta</Link><Link className="mk-btn mk-ol" href="/modos">Ver como treinar</Link></div>
        </div>
      </section>

      <section className="mk-w mk-sec">
        <p className="mk-eye">Dentro do Twisisa</p>
        <h2>Estuda. Pratica. Percebe o que falta.</h2>
        <Cartoes items={[
          { title: 'Exames', text: 'Exames de admissão por instituição, disciplina e ano, com a tua conta.', href: '/exames', link: 'Como funciona' },
          { title: 'Modos de preparação', text: 'Prática, modo rápido e revisão dos erros.', href: '/modos', link: 'Ver os modos' },
          { title: 'Jonas', text: 'Explicações passo a passo durante o estudo.', href: '/jonas', link: 'Conhecer o Jonas' },
        ]} />
      </section>

      <section className="mk-w mk-sec" id="progresso">
        <p className="mk-eye">Conhece o teu nível</p>
        <h2>O teu esforço merece respostas.</h2>
        <p className="mk-lead">Vês os teus resultados por disciplina e identificas onde insistir. Os números aparecem na tua conta depois de começares a treinar.</p>
        <h3 style={{ marginTop: 32 }}>Missões</h3>
        <p className="mk-lead">Responde a questões para cumprir a meta do dia. O progresso é contado automaticamente pelas tuas respostas, sem marcar nada à mão.</p>
      </section>

      <section className="mk-w mk-sec" id="instituicoes">
        <p className="mk-eye">Instituições abrangidas</p>
        <h2>UEM e UP</h2>
        <Cartoes items={[
          { title: 'UEM', text: 'Universidade Eduardo Mondlane.', href: '/exames', link: 'Preparar para a UEM' },
          { title: 'UP', text: 'Universidade Pedagógica de Maputo.', href: '/exames', link: 'Preparar para a UP' },
        ]} />
      </section>

      <section className="mk-w mk-sec">
        <div className="mk-panel">
          <p className="mk-eye">Em breve</p>
          <h2>Twisisa Pro</h2>
          <p className="mk-lead">Mais opções de preparação numa subscrição mensal.</p>
          <p className="mk-price">248 <small>MT / mês</small></p>
          <p className="mk-acts"><Link className="mk-btn" href="/pro">Conhecer o Twisisa Pro</Link></p>
        </div>
      </section>

      <section className="mk-w mk-sec mk-faq">
        <h2>Ainda tens dúvidas?</h2>
        <details><summary>Preciso de conta para ver os exames?</summary><p>Sim. Os exames e as questões só estão disponíveis com sessão iniciada.</p></details>
        <details><summary>Como começo a praticar?</summary><p>Cria a conta, escolhe o curso e a disciplina e começa.</p></details>
        <details><summary>Como descubro onde preciso de melhorar?</summary><p>Consulta o teu desempenho por disciplina depois dos treinos.</p></details>
        <details><summary>Já posso subscrever o Pro?</summary><p>Ainda não. A subscrição abre quando os pagamentos estiverem disponíveis.</p></details>
      </section>

      <Chamada title="Prepara-te com mais clareza." />
    </Shell>
  )
}
