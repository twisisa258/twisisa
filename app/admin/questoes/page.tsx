import Link from 'next/link'
import { QuestionStatement } from '@/components/simulador/question-statement'
import { redirect } from 'next/navigation'
import { Archive, ArchiveRestore, Check, CheckCircle2, CircleHelp, Copy, Download, Eye, Pencil, Trash2 } from 'lucide-react'
import { getStaffAccess } from '@/lib/staff'
import { listInstitutions, type InstitutionRow } from '@/lib/institutions'
import { listSubjects, type SubjectRow } from '@/lib/subjects'
import { listTopics, type TopicRow } from '@/lib/classification'
import { listVariants, type VariantRow } from '@/lib/variants'
import { idsInstituicoesComVariantes } from '@/lib/regras-db'
import { ANSWER_SOURCES, answerSourceLabel, countByStatus, countDraftReview, DIFFICULTIES, difficultyLabel, getQuestion, listQuestions, resumoPorDisciplina, type DisciplinaResumo, ORIGINS, originLabel, STATUSES, type QuestionDetail, type QuestionListItem, type QuestionStatus, type ReviewCounts } from '@/lib/questions'
import { examYearOptions } from '@/lib/years'
import { MathText, plainExcerpt } from '@/lib/math-text'
import { getOpenDraft, listOpenDrafts, type OpenDraft } from '@/lib/question-drafts'
import { relativeTime } from '@/lib/relative-time'
import { nomeComVariante } from '@/lib/apagar-questoes'
import { ApagarTudo } from '@/components/admin/apagar-tudo'
import { deleteSubjectQuestions, deleteVariantWithQuestions } from '../variantes/actions'
import { bulkManageQuestions, deleteQuestion, discardQuestionDraft, duplicateQuestion, importQuestionsCsv, saveQuestion, setQuestionStatus } from './actions'
import { QuestionBulkForm, SelectableRow } from '@/components/admin/question-bulk-form'
import { QuestionForm, type EditorValue } from './question-form'
import { RowMenu } from '@/components/admin/row-menu'
import { FormModal, RouteModal } from '@/components/admin/form-modal'
import { AdminListPanel, AdminLoadError, AdminPage, AdminPageHeader, AdminPager, AdminSearchBar, AdminTabs, normalizeSearch } from '@/components/admin/page-parts'
import { FeedbackForm } from '@/components/feedback-form'
import { EmptyState } from '@/components/states/empty-state'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Questões | Administração | Twisisa' }

const PAGE_SIZE = 15
const LETTERS = ['A', 'B', 'C', 'D', 'E']

function href(tab: string, q: string, page: number, extra = '', scope = '') {
  const params = new URLSearchParams(scope)
  if (tab !== 'rascunhos') params.set('estado', tab)
  if (q) params.set('q', q)
  if (page > 1) params.set('pagina', String(page))
  if (extra) params.set(extra.split('=')[0], extra.split('=')[1])
  const query = params.toString()
  return `/admin/questoes${query ? `?${query}` : ''}`
}

function toEditorValue(question: QuestionDetail): EditorValue {
  return {
    id: question.id,
    status: question.status,
    statement: question.statement,
    explanation: question.explanation ?? '',
    options: question.options,
    track: question.track,
    institutionId: question.institutionId ?? '',
    subjectId: question.subjectId,
    topicId: question.topicId ?? '',
    difficulty: question.difficulty,
    origin: question.origin,
    answerSource: question.answerSource,
    originLabel: question.originLabel ?? '',
    year: question.examYear ? String(question.examYear) : '',
    variant: question.variant ?? '',
  }
}

// Estado da revisão de um rascunho: «por rever» (resposta ainda sugerida) ou «revista» (confirmada ou gabarito oficial).
function reviewLabel(item: QuestionListItem) {
  if (item.status !== 'rascunho') return answerSourceLabel(item.answerSource)
  return item.answerSource === 'sugestao' ? 'Por rever' : item.answerSource === 'oficial' ? 'Gabarito oficial' : 'Revista'
}

// Item do menu ⋯ para marcar um rascunho como revisto (ou desfazer); o gabarito oficial não se mexe.
function reviewMenuItems(item: QuestionListItem) {
  if (item.status !== 'rascunho') return []
  if (item.answerSource === 'sugestao') return [{ label: 'Marcar como revista', icon: <Check size={16} />, action: bulkManageQuestions, fields: { id: item.id, mode: 'revista' } }]
  if (item.answerSource === 'confirmada') return [{ label: 'Voltar a por rever', icon: <CircleHelp size={16} />, action: bulkManageQuestions, fields: { id: item.id, mode: 'por_rever' } }]
  return []
}

export default async function AdminQuestoesPage({ searchParams }: { searchParams: Promise<{ disciplina?: string; variante?: string; estado?: string; q?: string; pagina?: string; editar?: string; ver?: string; continuar?: string }> }) {
  const access = await getStaffAccess()
  if (!access) redirect('/aluno')
  const admin = access.user
  // O revisor edita, pré-visualiza, publica e arquiva; criar, importar, duplicar, eliminar e ações em lote são do admin.
  const canManage = access.role === 'admin'
  const params = await searchParams
  const tab = STATUSES.find((item) => item.tab === params.estado) ?? STATUSES[0]
  const q = (params.q ?? '').trim().slice(0, 100)
  const disciplinaId = (params.disciplina ?? '').trim().slice(0, 80)
  const varianteSel = params.variante === undefined ? undefined : params.variante.trim().slice(0, 40)
  const scopeQs = disciplinaId ? new URLSearchParams({ disciplina: disciplinaId, ...(varianteSel !== undefined ? { variante: varianteSel } : {}) }).toString() : ''
  const H = (t: string, query: string, pg: number, extra = '') => href(t, query, pg, extra, scopeQs)
  const requested = Math.max(1, Number.parseInt(params.pagina ?? '1', 10) || 1)

  let list: { total: number; page: number; items: QuestionListItem[] } | null = null
  let review: ReviewCounts = { pending: 0, revised: 0 }
  let counts: Record<QuestionStatus, number> | null = null
  let subjects: SubjectRow[] = []
  let topics: TopicRow[] = []
  let variants: VariantRow[] = []
  let institutions: InstitutionRow[] = []
  let variantInstitutionIds: string[] = []
  let editing: QuestionDetail | null = null
  let preview: QuestionDetail | null = null
  let resumo: DisciplinaResumo[] = []
  let drafts: OpenDraft[] = []
  let resumed: OpenDraft | null = null
  try {
    ;[list, counts, subjects, topics, variants, institutions, review] = await Promise.all([
      listQuestions({ status: tab.value, term: normalizeSearch(q), page: requested, pageSize: PAGE_SIZE, subjectId: disciplinaId || undefined, variant: disciplinaId ? varianteSel : undefined }),
      countByStatus(),
      listSubjects(),
      listTopics(),
      listVariants(),
      listInstitutions(),
      tab.value === 'rascunho' ? countDraftReview(normalizeSearch(q)) : Promise.resolve<ReviewCounts>({ pending: 0, revised: 0 }),
    ])
    if (params.editar) editing = await getQuestion(params.editar)
    if (params.ver) preview = await getQuestion(params.ver)
    variantInstitutionIds = await idsInstituicoesComVariantes()
    resumo = await resumoPorDisciplina()
  } catch (error) {
    console.error('[ADMIN QUESTOES]', error)
  }
  // Questões por concluir: se a tabela ainda não existir (migração 0011 por correr) ou a consulta falhar, a página funciona na mesma.
  try {
    ;[drafts, resumed] = await Promise.all([listOpenDrafts(admin.id), params.continuar ? getOpenDraft(admin.id, params.continuar) : Promise.resolve(null)])
  } catch (error) {
    console.error('[ADMIN QUESTOES] questões por concluir', error)
  }

  const formProps = {
    action: saveQuestion,
    subjects: subjects.filter((subject) => subject.active || subject.id === editing?.subjectId).map((subject) => ({ id: subject.id, name: subject.name, scopes: subject.scopes.map((scope) => scope.key) })),
    topics: topics.filter((topic) => topic.active || topic.id === editing?.topicId).map((topic) => ({ id: topic.id, name: topic.name, subjectId: topic.subjectId })),
    variants: variants.map((item) => ({ name: item.name, subjectId: item.subjectId, active: item.active })),
    institutions: institutions.filter((item) => item.active || item.id === editing?.institutionId).map((item) => ({ value: item.id, label: `${item.shortName} · ${item.name}` })),
    variantInstitutionIds,
    years: examYearOptions('Sem ano'),
    difficulties: DIFFICULTIES.map((item) => ({ value: item.value, label: item.label })),
    origins: ORIGINS.map((item) => ({ value: item.value, label: item.label })),
    answerSources: ANSWER_SOURCES.map((item) => ({ value: item.value, label: item.label })),
  }
  const page = list?.page ?? 1
  const pages = list ? Math.max(1, Math.ceil(list.total / PAGE_SIZE)) : 1
  const countLabel = list ? (q ? `${list.total} ${list.total === 1 ? 'resultado' : 'resultados'}` : `${list.total} ${list.total === 1 ? 'questão' : 'questões'}`) : undefined
  const closeHref = H(tab.tab, q, page)
  const mostrarCards = tab.value === 'publicada' && !disciplinaId && !q
  const disciplina = resumo.find((d) => d.id === disciplinaId) ?? null
  const comVariantes = Boolean(disciplina && disciplina.variantes.length > 0)
  const hrefCtx = (dId: string, v?: string) => `/admin/questoes?estado=publicadas&disciplina=${encodeURIComponent(dId)}${v !== undefined ? `&variante=${encodeURIComponent(v)}` : ''}`
  const cartoes = (
    <section aria-label="Disciplinas" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {resumo.map((d) => (
        <Link key={d.id} href={hrefCtx(d.id)} className="group flex min-h-[112px] flex-col justify-between rounded-2xl border border-[#dfe3d9] bg-white p-4 transition hover:border-marca hover:shadow-sm">
          <span className="text-[16px] font-extrabold leading-tight tracking-[-0.02em] group-hover:text-marca">{d.nome}</span>
          <span>
            <span className="block text-[13px] font-semibold text-texto">{d.publicadas} {d.publicadas === 1 ? 'questão publicada' : 'questões publicadas'}</span>
            <span className="mt-0.5 block text-[12px] text-texto-2">{d.variantes.length > 0 ? d.variantes.map((v) => `${v.nome} ${v.publicadas}`).join(' · ') : 'Sem variantes'}</span>
          </span>
        </Link>
      ))}
    </section>
  )
  const blocoDisciplina = disciplina ? (
    <section aria-label={`Questões de ${disciplina.nome}`} className="shrink-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin/questoes?estado=publicadas" className="text-[13px] font-semibold text-marca hover:underline">← Todas as disciplinas</Link>
        <h2 className="w-full text-[1.15rem] font-extrabold tracking-[-0.03em]">{disciplina.nome}</h2>
      </div>
      {comVariantes && (
        <nav aria-label="Variantes" className="flex flex-wrap gap-2">
          {[{ v: undefined as string | undefined, rotulo: `Todas (${disciplina.publicadas})`, ativa: varianteSel === undefined }, ...disciplina.variantes.map((v) => ({ v: v.nome as string | undefined, rotulo: `${nomeComVariante(disciplina.nome, v.nome)} (${v.publicadas})`, ativa: varianteSel === v.nome })), ...(disciplina.semVariante.total > 0 ? [{ v: '' as string | undefined, rotulo: `Sem variante (${disciplina.semVariante.publicadas})`, ativa: varianteSel === '' }] : [])].map((c) => (
            <Link key={c.rotulo} href={hrefCtx(disciplina.id, c.v)} aria-current={c.ativa ? 'page' : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-[13px] font-semibold ${c.ativa ? 'border-marca bg-marca text-white' : 'border-[#dfe3d9] bg-white hover:border-marca'}`}>{c.rotulo}</Link>
          ))}
        </nav>
      )}
      {canManage && (
        <div className="flex flex-wrap gap-2">
          {varianteSel ? (
            <ApagarTudo action={deleteVariantWithQuestions} campos={{ subjectId: disciplina.id, variant: varianteSel }} rotulo={`Apagar ${nomeComVariante(disciplina.nome, varianteSel)}`} aviso={`Apaga a variante e todas as questões dela (${disciplina.variantes.find((v) => v.nome === varianteSel)?.total ?? 0}, contando rascunhos e arquivadas), com as respostas dos alunos a essas questões.`} />
          ) : !comVariantes ? (
            <ApagarTudo action={deleteSubjectQuestions} campos={{ subjectId: disciplina.id, modo: 'todas' }} rotulo={`Apagar todas as questões de ${disciplina.nome}`} aviso={`Apaga ${disciplina.total} questões (publicadas, rascunhos e arquivadas), com as respostas dos alunos a elas.`} />
          ) : varianteSel === '' || disciplina.semVariante.total > 0 ? (
            <ApagarTudo action={deleteSubjectQuestions} campos={{ subjectId: disciplina.id, modo: 'sem_variante' }} rotulo="Apagar as questões sem variante" aviso={`Apaga ${disciplina.semVariante.total} questões sem variante, com as respostas dos alunos a elas.`} />
          ) : null}
        </div>
      )}
    </section>
  ) : null

  return (
    <AdminPage>
      <AdminPageHeader
        icon={CircleHelp}
        title="Questões"
        description="O banco de questões do Simulador, da Prática e do Modo rápido."
        action={
          !canManage ? undefined : <Link href="/admin/questoes/nova" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-marca px-4 text-sm font-semibold text-white hover:bg-marca-escura">Criar questões</Link>
        }
      />
      {editing && (
        <RouteModal title="Editar questão" closeHref={closeHref}>
          <QuestionForm {...formProps} editing={toEditorValue(editing)} draft={null} />
        </RouteModal>
      )}
      {resumed && !editing && (
        <RouteModal title="Continuar questão" description="Retomada do ponto onde ficou." closeHref={closeHref}>
          <QuestionForm {...formProps} editing={null} draft={{ id: resumed.id, payload: resumed.payload }} />
        </RouteModal>
      )}
      {preview && (
        <RouteModal title="Como o aluno vê" description="A resposta certa e a explicação só aparecem ao aluno depois de responder." closeHref={closeHref}>
          <div className="grid gap-4">
            <QuestionStatement text={preview.statement} compact />
            <ul className="grid gap-2">
              {preview.options.map((option, index) => (
                <li key={index} className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${option.isCorrect ? 'border-marca bg-[#edf3ee]' : 'border-linha'}`}>
                  <span className="font-semibold text-marca">{LETTERS[index]}</span>
                  <span className="min-w-0 flex-1"><MathText text={option.body} /></span>
                  {option.isCorrect && <CheckCircle2 size={18} aria-label="Resposta correta" className="shrink-0 text-marca" />}
                </li>
              ))}
            </ul>
            {preview.explanation && (
              <div className="rounded-2xl bg-[#fafbf8] p-4 text-sm leading-6">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#9aa39c]">Explicação</p>
                <MathText text={preview.explanation} />
              </div>
            )}
          </div>
        </RouteModal>
      )}

      {drafts.length > 0 && (
        <section aria-label="Questões por concluir" className="shrink-0 rounded-2xl border border-[#ecdfb8] bg-[#faf5e6] px-4 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-aviso-texto">Por concluir ({drafts.length})</p>
          <ul className="divide-y divide-[#efe6c9]">
            {drafts.slice(0, 5).map((draft) => (
              <li key={draft.id} className="flex items-center gap-3 py-2">
                <Link href={H(tab.tab, q, page, `continuar=${draft.id}`)} className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{plainExcerpt(draft.payload.statement || draft.payload.options.find((option) => option.body.trim())?.body || 'Sem enunciado', 90)}</p>
                  <p className="mt-0.5 text-xs text-texto-2">Passo {draft.payload.step + 1} de 3 · {relativeTime(draft.updatedAt)}</p>
                </Link>
                <RowMenu
                  label="Ações da questão por concluir"
                  items={[
                    { label: 'Continuar', icon: <Pencil size={16} />, href: H(tab.tab, q, page, `continuar=${draft.id}`) },
                    { label: 'Descartar', icon: <Trash2 size={16} />, action: discardQuestionDraft, fields: { id: draft.id }, confirm: 'Descartar', tone: 'danger' as const },
                  ]}
                />
              </li>
            ))}
          </ul>
          {drafts.length > 5 && <p className="pb-0.5 text-xs text-texto-2">+ {drafts.length - 5} mais antigas: aparecem quando concluíres ou descartares estas.</p>}
        </section>
      )}

      <AdminTabs label="Estado das questões" tabs={STATUSES.map((item) => ({ href: H(item.tab, '', 1), label: item.label, count: counts?.[item.value], active: item.tab === tab.tab }))} />
      <AdminSearchBar q={q} placeholder="Pesquisar questão ou disciplina" countLabel={countLabel} hidden={{ ...(tab.tab === 'rascunhos' ? {} : { estado: tab.tab }), ...(disciplinaId ? { disciplina: disciplinaId } : {}), ...(disciplinaId && varianteSel !== undefined ? { variante: varianteSel } : {}) }} />

      {mostrarCards ? cartoes : (<>
      {blocoDisciplina}
      <AdminListPanel>
        {list === null ? (
          <AdminLoadError href={closeHref} />
        ) : list.items.length === 0 ? (
          <div className="m-4">
            {q ? (
              <EmptyState title="Sem resultados" description={`Nenhuma questão corresponde a “${q}”.`} actionLabel="Limpar pesquisa" actionHref={H(tab.tab, '', 1)} />
            ) : (
              <EmptyState title={`Sem ${tab.label.toLowerCase()}`} description={tab.value === 'rascunho' ? (canManage ? 'Usa o botão Adicionar para escrever a primeira, ou Importar CSV.' : 'Quando houver questões para rever, aparecem aqui.') : 'Quando houver, aparecem aqui.'} />
            )}
          </div>
        ) : (
          <QuestionBulkForm
            key={`${tab.tab}-${page}-${q}`}
            status={tab.value}
            q={q}
            rows={list.items.map((item) => ({ id: item.id, revised: item.answerSource !== 'sugestao' }))}
            pending={review.pending}
            revised={review.revised}
            canManage={canManage}
            action={bulkManageQuestions}
          >
            <ul className="min-h-0 flex-1 divide-y divide-[#edf0e9] overflow-y-auto px-4 sm:px-5">
              {list.items.map((item) => (
                <SelectableRow
                  key={item.id}
                  id={item.id}
                  label={plainExcerpt(item.statement).slice(0, 70)}
                  state={item.status === 'rascunho' ? (item.answerSource === 'sugestao' ? 'pending' : 'revised') : null}
                  menu={
                    <RowMenu
                      label="Ações da questão"
                      items={[
                        { label: 'Editar', icon: <Pencil size={16} />, href: H(tab.tab, q, page, `editar=${item.id}`) },
                        { label: 'Pré-visualizar', icon: <Eye size={16} />, href: H(tab.tab, q, page, `ver=${item.id}`) },
                        ...reviewMenuItems(item),
                        ...(canManage ? [{ label: 'Duplicar', icon: <Copy size={16} />, action: duplicateQuestion, fields: { id: item.id } }] : []),
                        ...(item.status === 'rascunho'
                          ? [
                              { label: 'Publicar', icon: <CheckCircle2 size={16} />, action: setQuestionStatus, fields: { id: item.id, to: 'publicada' } },
                              ...(canManage ? [{ label: 'Eliminar', icon: <Trash2 size={16} />, action: deleteQuestion, fields: { id: item.id }, confirm: 'Eliminar', tone: 'danger' as const }] : []),
                            ]
                          : item.status === 'publicada'
                            ? [{ label: 'Arquivar', icon: <Archive size={16} />, action: setQuestionStatus, fields: { id: item.id, to: 'arquivada' }, confirm: 'Arquivar' }]
                            : [{ label: 'Restaurar', icon: <ArchiveRestore size={16} />, action: setQuestionStatus, fields: { id: item.id, to: 'rascunho' } }]),
                      ]}
                    />
                  }
                >
                  <p className="line-clamp-2 text-sm font-medium leading-5">{plainExcerpt(item.statement)}</p>
                  <p className="mt-1 truncate text-xs text-texto-2">{nomeComVariante(item.subjectName, item.variant)} · {item.scopeLabel} · {difficultyLabel(item.difficulty)}{item.examYear ? ` · ${item.examYear}` : ''}</p>
                  {/* Marcas internas: só aqui, no admin. */}
                  <p className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#eef0ea] px-2 py-0.5 text-[10px] font-semibold text-[#5f6d63]">{originLabel(item.origin)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.answerSource === 'sugestao' ? 'bg-[#f4eddb] text-aviso-texto' : 'bg-[#e6f0e9] text-marca'}`}>{reviewLabel(item)}</span>
                    {item.version > 1 && <span className="rounded-full bg-[#eef0ea] px-2 py-0.5 text-[10px] font-semibold text-[#5f6d63]">v{item.version}</span>}
                    <Link href={H(tab.tab, q, page, `editar=${item.id}`)} className="inline-flex items-center gap-1 rounded-full bg-marca px-2.5 py-0.5 text-[10px] font-semibold text-white"><Pencil size={10} aria-hidden /> Editar</Link>
                  </p>
                </SelectableRow>
              ))}
            </ul>
          </QuestionBulkForm>
        )}
        {list && list.total > 0 && <AdminPager page={page} pages={pages} prevHref={H(tab.tab, q, page - 1)} nextHref={H(tab.tab, q, page + 1)} />}
      </AdminListPanel>
      </>)}
    </AdminPage>
  )
}
