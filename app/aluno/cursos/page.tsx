import { StudentFeatureShell } from '@/components/student-feature-shell'
import { ListaCursos, type InstituicaoVista } from '@/components/aluno/cursos/lista-cursos'
import { listStudentInstitutions } from '@/lib/institutions'
import { requireStudent } from '@/lib/require-student'
import { getCourseSubjects, listInstitutionCourses } from '@/lib/target-course'

export const metadata = { title: 'Cursos | Twisisa', description: 'Os cursos de cada instituição e as provas que pedem.' }
export const dynamic = 'force-dynamic'

export default async function CursosPage() {
  const session = await requireStudent('/aluno/cursos')
  const instituicoes = await listStudentInstitutions().catch(() => [])
  const dados: InstituicaoVista[] = await Promise.all(
    instituicoes.map(async (i) => {
      const cursos = await listInstitutionCourses(i.id).catch(() => [])
      return {
        id: i.id,
        sigla: i.shortName,
        nome: i.name,
        cursos: await Promise.all(cursos.map(async (c) => {
          const provas = await getCourseSubjects(c.id).catch(() => [])
          const total = provas.reduce((s, p) => s + p.weight, 0)
          return { id: c.id, nome: c.name, unidade: c.unit, provas: provas.map((p) => ({ nome: p.name, peso: total > 0 ? Math.round((p.weight / total) * 100) : p.weight })) }
        })),
      }
    }),
  )
  return (
    <StudentFeatureShell firstName={session.user.name.split(' ')[0]} eyebrow="Cursos" title="Cursos" hideTitle backHref="/aluno" backLabel="Voltar ao início">
      <div className="mx-auto flex max-w-[640px] flex-col gap-3">
        <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">Cursos</h1>
        <ListaCursos instituicoes={dados} />
      </div>
    </StudentFeatureShell>
  )
}
