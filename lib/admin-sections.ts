import { Bell, ClipboardCheck, BookOpen, BookOpenCheck, Copy, FileSearch, Flag, ListOrdered, GraduationCap, Landmark, Layers, LayoutDashboard, LayoutGrid, ListTree, Megaphone, Settings, Sparkles, Tags, Users, type LucideIcon } from 'lucide-react'

export type AdminSection = {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

export const adminOverview = { href: '/admin', label: 'Painel', icon: LayoutDashboard }

// Áreas de gestão que existem. Para acrescentar uma, cria a página em app/admin/<área>/ e junta-a aqui:
// aparece sozinha na navegação e na visão geral.
export const adminSections: AdminSection[] = [
  {
    href: '/admin/notificacoes',
    label: 'Notificações',
    description: 'Tudo o que acontece na administração, como importações e alterações.',
    icon: Bell,
  },
  {
    href: '/admin/revisao',
    label: 'Revisão',
    description: 'Questões a que falta ano, tema ou variante.',
    icon: ClipboardCheck,
  },
  {
    href: '/admin/questoes',
    label: 'Banco de questões',
    description: 'Cria, classifica e revê questões do Simulador.',
    icon: BookOpenCheck,
  },
  {
    href: '/admin/materiais',
    label: 'Materiais académicos',
    description: 'Publica, consulta e elimina exames, apontamentos e outros recursos da Biblioteca.',
    icon: BookOpen,
  },
  {
    href: '/admin/instituicoes',
    label: 'Instituições',
    description: 'Logótipo, sigla, tipo, estado e ordem das instituições de admissão ao ensino superior.',
    icon: Landmark,
  },
  {
    href: '/admin/cursos',
    label: 'Cursos',
    description: 'Cursos de cada instituição e as provas de admissão (disciplinas e pesos) de cada um.',
    icon: GraduationCap,
  },
  {
    href: '/admin/disciplinas',
    label: 'Disciplinas',
    description: 'Disciplinas por classe (10ª, 12ª) e por instituição.',
    icon: Layers,
  },
  {
    href: '/admin/anuncios',
    label: 'Anúncios',
    description: 'Cartões de novidades, eventos e avisos que os alunos veem no painel.',
    icon: Megaphone,
  },
  {
    href: '/admin/importar',
    label: 'Importar exames',
    description: 'O Jonas lê os exames da Biblioteca e propõe as questões como rascunho.',
    icon: FileSearch,
  },
  {
    href: '/admin/temas-principais',
    label: 'Temas principais',
    description: 'Os 10 temas principais de cada disciplina, por instituição, para o Google e o PDF de estudo.',
    icon: ListOrdered,
  },
  {
    href: '/admin/reportes',
    label: 'Reportes',
    description: 'Questões que os alunos assinalaram como erradas ou ilegíveis.',
    icon: Flag,
  },
  {
    href: '/admin/temas',
    label: 'Temas',
    description: 'Temas de cada disciplina, para ligar questões e materiais.',
    icon: ListTree,
  },
  {
    href: '/admin/variantes',
    label: 'Variantes',
    description: 'Versões do exame de cada disciplina (ex.: Matemática I, II, III) e a sua dificuldade.',
    icon: Copy,
  },
  {
    href: '/admin/classificacao',
    label: 'Classificação',
    description: 'Categorias e níveis da biblioteca.',
    icon: Tags,
  },
  {
    href: '/admin/modulos',
    label: 'Módulos',
    description: 'Estado dos módulos da página Exames por percurso: ativo, em breve ou oculto.',
    icon: LayoutGrid,
  },
  {
    href: '/admin/definicoes',
    label: 'Definições',
    description: 'O link do grupo de WhatsApp que aparece no modal de boas-vindas.',
    icon: Settings,
  },
  {
    href: '/admin/jonas',
    label: 'Jonas',
    description: 'Chave da Groq, modelo, estado do explicador e uso pelos alunos.',
    icon: Sparkles,
  },
  {
    href: '/admin/equipa',
    label: 'Equipa',
    description: 'Convida revisores por carta e gere quem tem acesso à administração.',
    icon: Users,
  },
]
