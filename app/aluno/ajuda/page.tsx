import { ChevronDown, Mail } from 'lucide-react'
import { StudentFeatureShell } from '@/components/student-feature-shell'
import { CopiarEmail, FeedbackBotao } from '@/components/aluno/ajuda/feedback-botao'
import { requireStudent } from '@/lib/require-student'

export const metadata = { title: 'Ajuda e feedback | Twisisa', description: 'Respostas rápidas e uma forma de falar connosco.' }
export const dynamic = 'force-dynamic'

const EMAIL = 'twisisa258@gmail.com'
const PERGUNTAS = [
  ['Como funciona a nota estimada?', 'Usamos as tuas respostas, por disciplina. A estimativa só aparece depois de 20 questões respondidas e fica mais certa quanto mais praticas.'],
  ['O que são os créditos?', 'São o que o Jonas e as dicas gastam. A conta grátis tem 2 000 por dia e o Pro 10 000. Voltam às 00:00 (hora de Maputo). Prática, Simulador, Integrado e Duelo nunca gastam créditos.'],
  ['Como funciona o Integrado?', 'São dois exames ao mesmo tempo, com um relógio de 3 horas que não pára. Tens uma pausa de 5 minutos para água, que não conta no tempo.'],
  ['Como pago e como recebo o acesso?', 'Escolhes o produto, pagas com M-Pesa, e-Mola, mKesh ou cartão e confirmas no telemóvel. O acesso liga-se sozinho, quando o pagamento é confirmado.'],
  ['Que dados guardam sobre mim?', 'Só o que precisas para estudar: conta, respostas e progresso. Podes pedir para apagar a tua conta nas Definições.'],
  ['Encontrei um erro numa questão.', 'Toca em Reportar questão durante a prática, ou envia feedback aqui. A equipa revê e corrige.'],
] as const

export default async function AjudaPage() {
  const session = await requireStudent('/aluno/ajuda')
  return (
    <StudentFeatureShell firstName={session.user.name.split(' ')[0]} eyebrow="Ajuda" title="Ajuda e feedback" hideTitle backHref="/aluno" backLabel="Voltar ao início">
      <div className="mx-auto flex max-w-[640px] flex-col gap-3">
        <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">Ajuda e feedback</h1>
        {PERGUNTAS.map(([pergunta, resposta]) => (
          <details key={pergunta} className="sf group p-4">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold"><span className="flex-1">{pergunta}</span><ChevronDown size={18} className="shrink-0 text-marca transition group-open:rotate-180" aria-hidden /></summary>
            <p className="mt-2 text-[14px] leading-6 text-texto-2">{resposta}</p>
          </details>
        ))}
        <section className="sf p-4" aria-label="Falar connosco">
          <b>Falar connosco</b>
          <p className="mb-2.5 mt-1 text-[13px] text-texto-2">Respondemos por e-mail.</p>
          <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-marca-suave text-marca"><Mail size={18} aria-hidden /></span><b className="flex-1 break-all">{EMAIL}</b><CopiarEmail email={EMAIL} /></div>
        </section>
        <FeedbackBotao />
      </div>
    </StudentFeatureShell>
  )
}
