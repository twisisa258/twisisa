#!/usr/bin/env bash
# Auditoria de produção (production-readiness), correcções seguras e reversíveis:
#  - Indexação: um erro passageiro da base de dados deixa de virar «404» ou «página vazia» nas páginas de exames e no sitemap;
#    as páginas de exames e os artigos do blog passam a ficar mesmo em cache (o `revalidate` era ignorado nas rotas dinâmicas);
#  - Estabilidade: o pool da base de dados trata erros de ligações inactivas; a rota de ficheiros deixa de criar um Pool próprio;
#  - Segurança: o registo de push só aceita endereços dos serviços de push dos navegadores;
#  - Infraestrutura: .env.example (só nomes, sem valores).
# Corre na raiz do projeto:  mv aplicar-auditoria.sh ~/twisisa && cd ~/twisisa && bash aplicar-auditoria.sh
set -e
for f in lib/db/index.ts lib/exames.ts app/sitemap.ts app/api/push/route.ts "app/api/biblioteca/[id]/ficheiro/route.ts"; do
  [ -f "$f" ] || { echo "Falta $f. Corre na raiz do projeto (~/twisisa)."; exit 1; }
done

mkdir -p lib tests
cat > "lib/build-phase.ts" <<'TWISISA_AUD_EOF'
// Durante o `next build` a base de dados pode não estar acessível (por exemplo, previews sem DATABASE_URL).
// Nessa fase devolve-se o valor de reserva, para o build não falhar. Em execução o erro propaga-se:
// assim a Vercel mantém a versão anterior da página (ou do sitemap) em vez de guardar uma versão vazia.
export async function orFallbackAtBuild<T>(task: Promise<T>, fallback: T): Promise<T> {
  try {
    return await task
  } catch (error) {
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      console.error('[BUILD] consulta falhou durante o build; a usar o valor de reserva', error)
      return fallback
    }
    throw error
  }
}
TWISISA_AUD_EOF

cat > "lib/push-endpoint.ts" <<'TWISISA_AUD_EOF'
// Serviços de push dos navegadores. O servidor envia um pedido ao endereço guardado, por isso só se aceitam estes (evita que um
// endereço arbitrário faça o servidor ligar-se a onde não deve).
// Chrome/Edge/Opera/Brave/Samsung: FCM. Firefox: Mozilla autopush. Safari/iOS: Apple. Edge antigo/Windows: WNS.
const ALLOWED_HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']
const ALLOWED_SUFFIXES = ['.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com']

export function isAllowedPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1000) return false
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return false
  const host = url.hostname.toLowerCase()
  return ALLOWED_HOSTS.includes(host) || ALLOWED_SUFFIXES.some((suffix) => host.endsWith(suffix))
}
TWISISA_AUD_EOF

cat > "tests/push-endpoint.test.ts" <<'TWISISA_AUD_EOF'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedPushEndpoint } from '@/lib/push-endpoint'

test('aceita os serviços de push dos navegadores', () => {
  for (const url of [
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QAbc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ]) assert.equal(isAllowedPushEndpoint(url), true, url)
})

test('recusa endereços que não são de um serviço de push', () => {
  for (const url of [
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://evil.example.com/fcm.googleapis.com',
    'https://fcm.googleapis.com.evil.com/x',
    'https://notify.windows.com.evil.com/x',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/x',
    'https://user:pass@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    'não é um url',
    '',
  ]) assert.equal(isAllowedPushEndpoint(url), false, url)
  assert.equal(isAllowedPushEndpoint(undefined), false)
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/' + 'a'.repeat(1000)), false)
})
TWISISA_AUD_EOF

cat > ".env.example" <<'TWISISA_AUD_EOF'
# Variáveis de ambiente do Twisisa. Copia para .env (local) ou define na Vercel. NUNCA coloques valores reais neste ficheiro.
# Quem tem prefixo NEXT_PUBLIC_ vai para o browser: nunca ponhas segredos aí.

# --- Base de dados (Neon / PostgreSQL) ---
DATABASE_URL=

# --- Autenticação (better-auth) ---
# Segredo longo e aleatório (ex.: openssl rand -base64 32). Só no servidor.
BETTER_AUTH_SECRET=
# Endereço público do site, sem barra no fim (ex.: https://twisisa.site)
BETTER_AUTH_URL=
# E-mails com acesso total ao /admin, separados por vírgula
ADMIN_EMAILS=
# Entrar com Google (opcional: sem as duas chaves o botão fica desactivado)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# --- Site e SEO ---
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
NEXT_PUBLIC_GA_ID=

# --- Cron (Vercel e GitHub Actions) ---
# O mesmo valor na Vercel e no segredo CRON_SECRET do GitHub
CRON_SECRET=

# --- Ficheiros (Cloudinary) ---
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# --- IA (Groq) ---
GROQ_API_KEY=
GROQ_MODEL=
GROQ_BASE_URL=

# --- E-mail (Resend) ---
RESEND_API_KEY=
EMAIL_FROM=
EMAIL_REPLY_TO=

# --- Notificações push (par de chaves VAPID) ---
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=
TWISISA_AUD_EOF

cat > .auditoria-patches.json <<'TWISISA_AUD_EOF'
[
 {
  "file": "app/sitemap.ts",
  "old": "import { blogSubjectPath, blogTagPath } from '@/lib/blog-pure'\nimport { listExamSitemapPaths } from '@/lib/exames'\n",
  "new": "import { blogSubjectPath, blogTagPath } from '@/lib/blog-pure'\nimport { orFallbackAtBuild } from '@/lib/build-phase'\nimport { listExamSitemapPaths } from '@/lib/exames'\n"
 },
 {
  "file": "app/sitemap.ts",
  "old": "export default async function sitemap(): Promise<MetadataRoute.Sitemap> {\n  const exams = await listExamSitemapPaths().catch(() => [])\n  // Só artigos publicados (o que se despublica ou apaga sai daqui na revalidação).\n",
  "new": "export default async function sitemap(): Promise<MetadataRoute.Sitemap> {\n  // Se a base de dados falhar em execução, o erro propaga-se e a Vercel mantém o sitemap anterior (em vez de guardar um sem exames durante uma hora).\n  const exams = await orFallbackAtBuild(listExamSitemapPaths(), [])\n  // Só artigos publicados (o que se despublica ou apaga sai daqui na revalidação).\n"
 },
 {
  "file": "app/exames/page.tsx",
  "old": "import { Crumbs, PublicShell } from '@/components/exames/public-shell'\nimport { faqHub, faqJsonLd } from '@/lib/exames-pure'\n",
  "new": "import { Crumbs, PublicShell } from '@/components/exames/public-shell'\nimport { orFallbackAtBuild } from '@/lib/build-phase'\nimport { faqHub, faqJsonLd } from '@/lib/exames-pure'\n"
 },
 {
  "file": "app/exames/page.tsx",
  "old": "export const revalidate = 3600\n\n",
  "new": "export const revalidate = 3600\n\n// Sem .catch nas consultas: um erro da base de dados não pode ficar guardado durante uma hora como página «vazia».\n// Se a revalidação falhar, a Vercel continua a servir a versão anterior (e o Google nunca vê uma página sem links).\n\n"
 },
 {
  "file": "app/exames/page.tsx",
  "old": "  const [institutions, recent, others] = await Promise.all([\n    listPublicInstitutions().catch(() => []),\n    findExams({ limit: 6 }).catch(() => ({ items: [], total: 0 })),\n    listOtherCategories().catch(() => []),\n  ])\n",
  "new": "  const [institutions, recent, others] = await Promise.all([\n    orFallbackAtBuild(listPublicInstitutions(), []),\n    orFallbackAtBuild(findExams({ limit: 6 }), { items: [], total: 0 }),\n    orFallbackAtBuild(listOtherCategories(), []),\n  ])\n"
 },
 {
  "file": "app/exames/[inst]/page.tsx",
  "old": "import type { Metadata } from 'next'\n",
  "new": "import { cache } from 'react'\nimport type { Metadata } from 'next'\n"
 },
 {
  "file": "app/exames/[inst]/page.tsx",
  "old": "\ntype Props = { params: Promise<{ inst: string }> }\n",
  "new": "\n// Sem generateStaticParams, o Next trata esta rota como dinâmica e ignora `revalidate`: cada visita (e cada passagem do Google) repetia as\n// consultas à base de dados. Devolvendo [], nada é gerado no build; cada página é gerada no primeiro pedido e guardada em cache.\nexport async function generateStaticParams() {\n  return []\n}\n\ntype Props = { params: Promise<{ inst: string }> }\n"
 },
 {
  "file": "app/exames/[inst]/page.tsx",
  "old": "\nexport async function generateMetadata({ params }: Props): Promise<Metadata> {\n",
  "new": "\n// Uma só leitura por pedido (os metadados e a página pedem a mesma coisa). Erros da base de dados propagam-se: só «não existe» dá 404.\nconst loadInstitution = cache((slug: string) => getPublicInstitution(slug))\n\nexport async function generateMetadata({ params }: Props): Promise<Metadata> {\n"
 },
 {
  "file": "app/exames/[inst]/page.tsx",
  "old": "export async function generateMetadata({ params }: Props): Promise<Metadata> {\n  const institution = await getPublicInstitution((await params).inst).catch(() => null)\n  if (!institution) return { title: 'Página não encontrada | Twisisa', robots: { index: false, follow: false } }\n",
  "new": "export async function generateMetadata({ params }: Props): Promise<Metadata> {\n  const institution = await loadInstitution((await params).inst)\n  if (!institution) return { title: 'Página não encontrada | Twisisa', robots: { index: false, follow: false } }\n"
 },
 {
  "file": "app/exames/[inst]/page.tsx",
  "old": "  const { inst } = await params\n  const institution = await getPublicInstitution(inst).catch(() => null)\n  if (!institution) notFound()\n",
  "new": "  const { inst } = await params\n  const institution = await loadInstitution(inst)\n  if (!institution) notFound()\n"
 },
 {
  "file": "app/exames/[inst]/page.tsx",
  "old": "  const [subjects, years, recent] = await Promise.all([\n    listPublicSubjects(institution).catch(() => []),\n    listExamYears(institution.id).catch(() => []),\n    findExams({ institutionId: institution.id, limit: 8 }).catch(() => ({ items: [], total: 0 })),\n  ])\n",
  "new": "  const [subjects, years, recent] = await Promise.all([\n    listPublicSubjects(institution),\n    listExamYears(institution.id),\n    findExams({ institutionId: institution.id, limit: 8 }),\n  ])\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/page.tsx",
  "old": "import type { CSSProperties } from 'react'\nimport type { Metadata } from 'next'\n",
  "new": "import { cache, type CSSProperties } from 'react'\nimport type { Metadata } from 'next'\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/page.tsx",
  "old": "\ntype Props = { params: Promise<{ inst: string; disc: string }> }\n",
  "new": "\n// Sem generateStaticParams, o Next trata esta rota como dinâmica e ignora `revalidate`: cada visita (e cada passagem do Google) repetia as\n// consultas à base de dados. Devolvendo [], nada é gerado no build; cada página é gerada no primeiro pedido e guardada em cache.\nexport async function generateStaticParams() {\n  return []\n}\n\ntype Props = { params: Promise<{ inst: string; disc: string }> }\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/page.tsx",
  "old": "type Props = { params: Promise<{ inst: string; disc: string }> }\n\n",
  "new": "type Props = { params: Promise<{ inst: string; disc: string }> }\n\n// Uma só leitura por pedido. Erros da base de dados propagam-se (a Vercel mantém a versão anterior); só «não existe» dá 404.\nconst loadSubject = cache((inst: string, disc: string) => getSubjectPage(inst, disc))\n\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/page.tsx",
  "old": "  const { inst, disc } = await params\n  const page = await getSubjectPage(inst, disc).catch(() => null)\n  if (!page) return { title: 'Página não encontrada | Twisisa', robots: { index: false, follow: false } }\n",
  "new": "  const { inst, disc } = await params\n  const page = await loadSubject(inst, disc)\n  if (!page) return { title: 'Página não encontrada | Twisisa', robots: { index: false, follow: false } }\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/page.tsx",
  "old": "  const { inst, disc } = await params\n  const page = await getSubjectPage(inst, disc).catch(() => null)\n  if (!page) notFound()\n",
  "new": "  const { inst, disc } = await params\n  const page = await loadSubject(inst, disc)\n  if (!page) notFound()\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/page.tsx",
  "old": "  const base = `/exames/${institution.slug}/${subject.slug}`\n  const otherSubjects = (await listPublicSubjects(institution).catch(() => [])).filter((item) => item.slug !== subject.slug)\n  const groups = groupCourses(courses)\n",
  "new": "  const base = `/exames/${institution.slug}/${subject.slug}`\n  const otherSubjects = (await listPublicSubjects(institution)).filter((item) => item.slug !== subject.slug)\n  const groups = groupCourses(courses)\n"
 },
 {
  "file": "app/exames/[inst]/ano/[ano]/page.tsx",
  "old": "import type { Metadata } from 'next'\n",
  "new": "import { cache } from 'react'\nimport type { Metadata } from 'next'\n"
 },
 {
  "file": "app/exames/[inst]/ano/[ano]/page.tsx",
  "old": "\ntype Props = { params: Promise<{ inst: string; ano: string }> }\n",
  "new": "\n// Sem generateStaticParams, o Next trata esta rota como dinâmica e ignora `revalidate`: cada visita (e cada passagem do Google) repetia as\n// consultas à base de dados. Devolvendo [], nada é gerado no build; cada página é gerada no primeiro pedido e guardada em cache.\nexport async function generateStaticParams() {\n  return []\n}\n\ntype Props = { params: Promise<{ inst: string; ano: string }> }\n"
 },
 {
  "file": "app/exames/[inst]/ano/[ano]/page.tsx",
  "old": "\nasync function load(params: Props['params']) {\n",
  "new": "\nconst loadYear = cache((inst: string, ano: string) => getYearPage(inst, Number(ano)))\n\n// Erros da base de dados propagam-se (a Vercel mantém a versão anterior); só «não existe» dá 404.\nasync function load(params: Props['params']) {\n"
 },
 {
  "file": "app/exames/[inst]/ano/[ano]/page.tsx",
  "old": "  if (!isYear(ano)) return null\n  return getYearPage(inst, Number(ano)).catch(() => null)\n}\n",
  "new": "  if (!isYear(ano)) return null\n  return loadYear(inst, ano)\n}\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/[id]/page.tsx",
  "old": "import type { Metadata } from 'next'\n",
  "new": "import { cache } from 'react'\nimport type { Metadata } from 'next'\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/[id]/page.tsx",
  "old": "\ntype Props = { params: Promise<{ inst: string; disc: string; id: string }> }\n",
  "new": "\n// Sem generateStaticParams, o Next trata esta rota como dinâmica e ignora `revalidate`: cada visita (e cada passagem do Google) repetia as\n// consultas à base de dados. Devolvendo [], nada é gerado no build; cada página é gerada no primeiro pedido e guardada em cache.\nexport async function generateStaticParams() {\n  return []\n}\n\ntype Props = { params: Promise<{ inst: string; disc: string; id: string }> }\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/[id]/page.tsx",
  "old": "\nasync function load(params: Props['params']) {\n",
  "new": "\nconst loadExam = cache((id: string) => getPublicExam(id))\n\n// Só «não existe» dá 404. Um erro da base de dados propaga-se: se virasse 404, ficava guardado uma hora e o Google via a página desaparecer.\nasync function load(params: Props['params']) {\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/[id]/page.tsx",
  "old": "  if (!/^[\\w-]{1,100}$/.test(id)) return null\n  const exam = await getPublicExam(id).catch(() => null)\n  // O endereço tem de bater com o documento: evita páginas duplicadas.\n",
  "new": "  if (!/^[\\w-]{1,100}$/.test(id)) return null\n  const exam = await loadExam(id)\n  // O endereço tem de bater com o documento: evita páginas duplicadas.\n"
 },
 {
  "file": "app/exames/[inst]/[disc]/[id]/page.tsx",
  "old": "  // Outros anos da mesma disciplina e universidade (inclui este): liga as páginas entre si e ajuda quem procura outro ano.\n  const sameSubject = (await findExams({ institutionId: exam.institution.id, subjectId: exam.subject.id, limit: 12 }).catch(() => ({ items: [], total: 0 }))).items\n  const examText = await getExamText(exam.id)\n",
  "new": "  // Outros anos da mesma disciplina e universidade (inclui este): liga as páginas entre si e ajuda quem procura outro ano.\n  const sameSubject = (await findExams({ institutionId: exam.institution.id, subjectId: exam.subject.id, limit: 12 })).items\n  const examText = await getExamText(exam.id)\n"
 },
 {
  "file": "app/blog/[slug]/page.tsx",
  "old": "export const revalidate = 600\n\n",
  "new": "export const revalidate = 600\n\n// Sem generateStaticParams, o Next trata esta rota como dinâmica e ignora `revalidate`: cada visita (e cada passagem do Google) repetia as\n// consultas à base de dados. Devolvendo [], nada é gerado no build; cada página é gerada no primeiro pedido e guardada em cache.\nexport async function generateStaticParams() {\n  return []\n}\n\n"
 },
 {
  "file": "lib/exames.ts",
  "old": "export async function getExamText(id: string): Promise<string[]> {\n  const result = await pool.query(`SELECT left(extracted_text, 40000) AS texto FROM material_imports WHERE material_id = $1 LIMIT 1`, [id]).catch(() => null)\n  const raw = result?.rows[0]?.texto\n  return typeof raw === 'string' ? examTextParagraphs(raw) : []\n",
  "new": "export async function getExamText(id: string): Promise<string[]> {\n  // Sem .catch: um erro aqui não pode virar «exame sem texto» guardado uma hora (é o texto que o Google lê).\n  const result = await pool.query(`SELECT left(extracted_text, 40000) AS texto FROM material_imports WHERE material_id = $1 LIMIT 1`, [id])\n  const raw = result.rows[0]?.texto\n  return typeof raw === 'string' ? examTextParagraphs(raw) : []\n"
 },
 {
  "file": "lib/db/index.ts",
  "old": "export const pool = new Pool({ connectionString: process.env.DATABASE_URL })\nexport const db = drizzle(pool, { schema })\n",
  "new": "export const pool = new Pool({ connectionString: process.env.DATABASE_URL })\n\n// O Neon fecha ligações inactivas. Sem este ouvinte, o erro de uma ligação parada é uma excepção não tratada e deita abaixo o processo.\npool.on('error', (error) => {\n  console.error('[DB] erro numa ligação inactiva do pool', error.message)\n})\nexport const db = drizzle(pool, { schema })\n"
 },
 {
  "file": "app/api/biblioteca/[id]/ficheiro/route.ts",
  "old": "import { randomUUID } from 'node:crypto'\nimport { Pool } from 'pg'\nimport { auth } from '@/lib/auth'\n",
  "new": "import { randomUUID } from 'node:crypto'\nimport { auth } from '@/lib/auth'\n"
 },
 {
  "file": "app/api/biblioteca/[id]/ficheiro/route.ts",
  "old": "import { auth } from '@/lib/auth'\nimport { DeliveryError, fetchMaterialFile } from '@/lib/cloudinary-server'\n",
  "new": "import { auth } from '@/lib/auth'\nimport { pool } from '@/lib/db'\nimport { DeliveryError, fetchMaterialFile } from '@/lib/cloudinary-server'\n"
 },
 {
  "file": "app/api/biblioteca/[id]/ficheiro/route.ts",
  "old": "export const dynamic = 'force-dynamic'\n\nconst pool = new Pool({ connectionString: process.env.DATABASE_URL })\n\n",
  "new": "export const dynamic = 'force-dynamic'\n\n"
 },
 {
  "file": "app/api/push/route.ts",
  "old": "import { removeSubscription, saveSubscription } from '@/lib/push'\n\n",
  "new": "import { removeSubscription, saveSubscription } from '@/lib/push'\nimport { isAllowedPushEndpoint } from '@/lib/push-endpoint'\n\n"
 },
 {
  "file": "app/api/push/route.ts",
  "old": "  const authKey = body?.keys?.auth\n  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || endpoint.length > 1000 || typeof p256dh !== 'string' || typeof authKey !== 'string' || p256dh.length > 200 || authKey.length > 100) return bad('Registo inválido.')\n  await saveSubscription(session.user.id, { endpoint, p256dh, auth: authKey, userAgent: request.headers.get('user-agent')?.slice(0, 200) ?? null })\n",
  "new": "  const authKey = body?.keys?.auth\n  if (!isAllowedPushEndpoint(endpoint) || typeof p256dh !== 'string' || typeof authKey !== 'string' || p256dh.length > 200 || authKey.length > 100) return bad('Registo inválido.')\n  await saveSubscription(session.user.id, { endpoint, p256dh, auth: authKey, userAgent: request.headers.get('user-agent')?.slice(0, 200) ?? null })\n"
 }
]
TWISISA_AUD_EOF

node - <<'TWISISA_AUD_NODE'
const fs = require('fs')
const patches = JSON.parse(fs.readFileSync('.auditoria-patches.json', 'utf8'))
let applied = 0, skipped = 0
for (const { file, old, new: novo } of patches) {
  const text = fs.readFileSync(file, 'utf8')
  // Já aplicado? Se «novo» contém «old» (só se acrescentou texto), basta «novo» estar lá; senão, «old» já não pode estar.
  const jaAplicado = novo.includes(old) ? text.includes(novo) : !text.includes(old) && text.includes(novo)
  if (jaAplicado) { skipped++; continue }
  const found = text.split(old).length - 1
  if (found === 1) { fs.writeFileSync(file, text.replace(old, () => novo)); applied++; continue }
  console.error(`Não consegui aplicar uma alteração em ${file} (o ficheiro difere do esperado). Nada mais foi alterado depois deste ponto.`)
  process.exit(1)
}
console.log(`Alterações aplicadas: ${applied}. Já presentes: ${skipped}.`)
TWISISA_AUD_NODE
rm -f .auditoria-patches.json

# Só segue para o git se o código compila e os testes passam
npx tsc --noEmit
npm test

# Registo no State.md (se existir)
if [ -f State.md ] && ! grep -q "## Auditoria de produção" State.md; then
  cat >> State.md <<'TWISISA_AUD_STATE'

## Auditoria de produção (18/11/2026), FEITO
- Exames e sitemap: erro da base de dados deixou de virar 404/página vazia em cache (`lib/build-phase.ts`); páginas de exames e `/blog/[slug]` com `generateStaticParams` para o `revalidate` funcionar.
- `lib/db/index.ts`: o pool trata erros de ligações inactivas. `app/api/biblioteca/[id]/ficheiro`: usa o pool partilhado.
- `lib/push-endpoint.ts`: o registo de push só aceita os serviços de push dos navegadores.
- `.env.example` com os nomes de todas as variáveis.
- Pendentes que dependem de ti: ver o relatório da auditoria (Search Console, ADMIN_EMAILS verificado, região da Vercel, CSP).
TWISISA_AUD_STATE
fi

echo "Auditoria aplicada."

# Git
if [ -d .git ]; then
  git add -A lib app tests .env.example
  [ -f State.md ] && git add State.md
  git commit -m "Auditoria de produção: erros da base de dados não viram 404 nos exames e no sitemap, cache das páginas dinâmicas, pool estável, validação do endpoint de push, .env.example"
  git push origin main
fi
