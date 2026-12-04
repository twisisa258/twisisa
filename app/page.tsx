import Link from 'next/link'
import { Grafico } from '@/components/marketing/grafico'
import { MenuBotao } from '@/components/marketing/menu'
import { Frame, Rodape } from '@/components/marketing/shell'
import { Ic } from '@/components/marketing/sprite'
import { SeloPlus } from '@/components/plano/selo-plus'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: 'Exames de Admissão UEM e UP | Twisisa',
  description: 'Prepara os exames de admissão da UEM e da UP: pratica, percebe as dificuldades e acompanha a evolução.',
  path: '/',
})

// Conversão fiel da Twisisa_Landing_Reestruturada_v3.html. Classes com prefixo lp- (CSS em components/marketing/landing.css).
export default function Page() {
  return (
    <Frame>
      <div className="lp-hero"><img alt="" className="lp-bg" src="/images/inicio-hero.jpg"/>
      <header><Link className="lp-brand" href="/"><img alt="" src="/images/landing-logo.png"/>Twisisa</Link><MenuBotao /></header>
      <div className="lp-copy"><h1>Entra no exame com confiança.</h1>
      <p>Treina hoje. Reconhece as tuas dificuldades. Chega mais confiante.</p>
      <div className="lp-acts"><Link className="lp-btn lp-main" href="/sign-up"><Ic n="plus" />Criar conta</Link><Link className="lp-btn lp-line" href="/brevemente">Experimentar</Link></div></div></div>
      <section className="lp-statement" id="como">
      <p className="lp-eyebrow">A tua preparação começa aqui</p>
      <h2 className="lp-giant">Confiança não aparece no dia do exame.<br /><span>Constrói-se antes.</span></h2>
      <p className="lp-tx">Cada questão respondida ajuda-te a chegar mais preparado.</p>
      </section>
      <section className="lp-product-intro" id="explorar">
      <div className="lp-eyebrow">Dentro do Twisisa</div>
      <h2>Estuda. Pratica. Percebe o que falta.</h2>
      <p className="lp-intro">Encontra exames, treina com intenção e tira dúvidas enquanto estudas.</p>
      <div className="lp-path-grid">
      <article className="lp-path-card"><div aria-hidden="true" className="lp-path-icon"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M4 4.5h16v15H4z"></path><path d="M8 8h8M8 12h8M8 16h5"></path></svg></div><h3>Exames</h3><p>Pesquisa por instituição, disciplina e ano.</p><Link href="/exames">Explorar exames →</Link></article>
      <article className="lp-path-card"><div aria-hidden="true" className="lp-path-icon"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M5 3.5h14v17H5z"></path><path d="m8 12 2.5 2.5L16 9"></path></svg></div><h3>Simulador <span className="lp-soon">Em breve</span></h3><p>Pratica questões e acompanha os resultados.</p><Link href="/modos">Experimentar →</Link></article>
      <article className="lp-path-card"><div aria-hidden="true" className="lp-path-icon"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M12 3a8 8 0 0 0-4.7 14.5L8 20h8l.7-2.5A8 8 0 0 0 12 3Z"></path><path d="M9 20h6M9 8.5c1.5-1.5 4.5-1.5 6 0"></path></svg></div><h3>Jonas</h3><p>Recebe explicações passo a passo durante o estudo.</p><Link href="/jonas">Falar com o Jonas →</Link></article>
      </div>
      <section aria-labelledby="modelo-title" className="lp-model-panel">
      <div><span className="lp-model-tag">Preparação UEM</span> <span className="lp-soon">Em breve</span><h3 id="modelo-title">Modelo integrado para a UEM.</h3><p>Uma preparação específica para o formato integrado dos exames da UEM</p><Link className="lp-btn lp-main" href="/exames">Explorar exames UEM</Link></div>
      <div aria-label="Áreas de preparação" className="lp-model-visual">
      <div className="lp-model-mini"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z"></path><path d="m4 7 8 4 8-4M12 11v10"></path></svg><strong>Conteúdos integrados</strong></div>
      <div className="lp-model-mini"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M5 4h14v16H5z"></path><path d="M8 8h8M8 12h8M8 16h5"></path></svg><strong>Prática orientada</strong></div>
      </div>
      </section><section className="lp-modes-section" id="modos-preparacao">
      <div className="lp-eyebrow">Escolhe como treinar</div>
      <h2>Um modo para cada etapa da preparação</h2>
      <p className="lp-section-intro">Pratica questões, ganha rapidez e testa os teus conhecimentos antes do exame de admissão</p>
      <div className="lp-modes-grid">
      <article className="lp-mode-card">
      <div aria-hidden="true" className="lp-mode-icon"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M5 4h14v16H5z"></path><path d="M8 8h8M8 12h8M8 16h5"></path></svg></div>
      <div><h3>Modo Prática</h3><p>Resolve questões sem pressão de tempo</p><div className="lp-mode-specs"><span>40 questões</span><span>Ao teu ritmo</span></div></div>
      </article>
      <article className="lp-mode-card">
      <div aria-hidden="true" className="lp-mode-icon"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg></div>
      <div><h3>Modo Rápido</h3><p>Treina a rapidez e decide sob pressão</p><div className="lp-mode-specs"><span>10 questões</span><span>90 segundos</span></div></div>
      </article>
      <article className="lp-mode-card">
      <div aria-hidden="true" className="lp-mode-icon"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M4 5h16v14H4z"></path><path d="M8 9h8M8 13h8M8 17h4"></path></svg></div>
      <div><h3>Simulador</h3><p>Prepara-te com uma experiência semelhante ao exame</p><div className="lp-mode-specs"><span className="lp-soon">Em breve</span><span>40 questões</span><span>3 horas por disciplina</span></div></div>
      </article>
      <article className="lp-mode-card">
      <div aria-hidden="true" className="lp-mode-icon"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M12 3 19 6v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3Z"></path><path d="m9 12 2 2 4-4"></path></svg></div>
      <div><h3>Modelo integrado</h3><p>Treina com o formato integrado específico dos exames da UEM</p><div className="lp-mode-specs"><span className="lp-soon">Em breve</span><span>2 exames simultâneos</span><span>3 horas</span><span>Disponível 10 dias antes do exame</span><span className="lp-mode-price">150 MT se adquirido separadamente</span></div></div>
      </article>
      </div>

      <Link className="lp-btn lp-main" href="/exames">Explorar exames</Link>
      </section>
      </section>
      <section className="lp-two lp-rev" id="pontos">
      <div><p className="lp-eyebrow">Conhece o teu nível</p><h2 className="lp-md">O teu esforço merece respostas.</h2>
      <p className="lp-tx">Compara os resultados por disciplina e acompanha a tua evolução ao longo dos treinos</p>
      </div>
      <Grafico />
      </section>
      <section className="lp-two">
      <div><p className="lp-eyebrow">Pequenos passos, progresso real</p><h2 className="lp-md">Cumpre a missão de hoje.</h2>
      <p className="lp-tx">Depois de terminares uma sessão de estudo, marca o dia como concluído. Ao completares 5 dias de treino, desbloqueias a recompensa</p></div>
      <div><p className="lp-wkm"><Ic n="flag" />Missão: treinar 5 dias. Treinaste 3.</p><div className="lp-wk" role="img" aria-label="Exemplo: 3 de 5 dias cumpridos"><span className="lp-on"><Ic n="ck" /></span><span className="lp-on"><Ic n="ck" /></span><span className="lp-on"><Ic n="ck" /></span><span>Q</span><span>S</span><span>S</span><span>D</span></div><button type="button" className="lp-rw" disabled><Ic n="gift" />Faltam 2 dias</button></div></section>
      <section id="inst">
      <p className="lp-eyebrow">Preparação para exames de admissão</p><h2 className="lp-big">Escolhe a tua instituição</h2><p className="lp-institution-intro">Explora os exames disponíveis para a UEM e a UP</p>
      <div className="lp-uni-grid"><article className="lp-uni" aria-label="Universidade Eduardo Mondlane"><span className="lp-uni-wm" aria-hidden="true">UEM</span><div className="lp-uni-top"><div className="lp-uni-ic"><Ic n="bank" /></div><span className="lp-uni-tags"><span>Exames</span><span>Questões</span></span></div><div className="lp-uni-body"><strong>UEM</strong><p>Universidade Eduardo Mondlane</p></div><Link className="lp-btn lp-uni-btn" href="/exames">Preparar para a UEM<Ic n="arrow" /></Link></article><article className="lp-uni" aria-label="Universidade Pedagógica de Maputo"><span className="lp-uni-wm" aria-hidden="true">UP</span><div className="lp-uni-top"><div className="lp-uni-ic"><Ic n="bank" /></div><span className="lp-uni-tags"><span>Exames</span><span>Questões</span></span></div><div className="lp-uni-body"><strong>UP</strong><p>Universidade Pedagógica de Maputo</p></div><Link className="lp-btn lp-uni-btn" href="/exames">Preparar para a UP<Ic n="arrow" /></Link></article></div>
      </section>
      <section className="lp-faq" id="faq"><h2 className="lp-md">Ainda tens dúvidas?</h2>
      <details><summary>Como começo a praticar?</summary><p>Cria a tua conta, escolhe o que queres treinar e começa.</p></details>
      <details><summary>Como descubro onde preciso melhorar?</summary><p>Consulta o teu desempenho e identifica onde deves insistir.</p></details>
      <details><summary>Posso preparar-me para diferentes instituições?</summary><p>Encontra conteúdos associados à instituição do teu exame, quando disponíveis.</p></details>
      <details><summary>Como funcionam as missões?</summary><p>Cada missão apresenta um objectivo de treino que podes acompanhar.</p></details>
      <details><summary>Os resultados apresentados são reais?</summary><p>Os gráficos desta página são exemplos ilustrativos, não resultados reais.</p></details></section>
      <section className="lp-pro-section" id="twisisa-pro">
      <div className="lp-eyebrow">Mais possibilidades para estudar</div>
      <h2>Twisisa Pro</h2>
      <div className="lp-pro-feature-panel">
      <div>
      <div className="lp-pro-badge"><SeloPlus decorativo />Em breve</div>
      <p className="lp-pro-copy">A subscrição mensal dá-te acesso a recursos adicionais para adaptares a preparação às tuas necessidades</p>
      <div className="lp-pro-benefits">
      <div className="lp-pro-benefit"><SeloPlus decorativo /><span>Distintivo de proteção incluído</span></div>
      <div className="lp-pro-benefit"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M5 4h14v16H5z"></path><path d="M8 8h8M8 12h8M8 16h5"></path></svg><span>Acesso ao Modelo integrado sem taxas adicionais</span></div>
      <div className="lp-pro-benefit"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M4 5h16v14H4z"></path><path d="M8 9h8M8 13h5"></path></svg><span>Área VIP com número de questões configurável</span></div>
      <div className="lp-pro-benefit"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M12 3a8 8 0 0 0-4.7 14.5L8 20h8l.7-2.5A8 8 0 0 0 12 3Z"></path><path d="M9 20h6"></path></svg><span>Acesso a outras funcionalidades do Twisisa</span></div>
      </div>
      </div>
      <aside className="lp-pro-price-box">
      <div className="lp-price">248 <small>MT / mês</small></div>
      <p>Uma subscrição para ampliar as tuas opções de preparação</p>
      <Link className="lp-btn lp-main" href="/pro">Conhecer o Twisisa Pro</Link>
      </aside>
      </div>
      </section>
      <section className="lp-final">
      <div className="lp-eyebrow">Começa por aqui</div><h2>Prepara-te com mais clareza.</h2>
      <p>Escolhe um exame, resolve questões e descobre onde insistir.</p>
      <div className="lp-cta"><Link className="lp-btn lp-main" href="/sign-up">Criar conta grátis</Link><Link className="lp-btn" href="/exames">Explorar exames</Link></div>
      </section>
      <Rodape />
    </Frame>
  )
}
