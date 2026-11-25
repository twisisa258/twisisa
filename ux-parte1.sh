#!/usr/bin/env bash
# Twisisa — UX Parte 1: base de botões (ícone obrigatório + sinal de processamento) e primeiros ecrãs.
# Aplicar na raiz do projecto:  mv ux-parte1.sh ~/twisisa && cd ~/twisisa && bash ux-parte1.sh
set -euo pipefail
cd "$(dirname "$0")"

[ -f package.json ] && [ -d components/ui ] && [ -d app/aluno ] || { echo "ERRO: corre este script na raiz do projecto twisisa."; exit 1; }
command -v node >/dev/null || { echo "ERRO: node não encontrado."; exit 1; }

echo "1/5 A criar components/ui/botao.tsx"
cat > components/ui/botao.tsx <<'EOF'
'use client'

// Botão de acção do Twisisa. Regras (docs/UX-REGRAS.md):
//  - o ícone é OBRIGATÓRIO (sem ícone, não compila);
//  - o rótulo é só texto curto (nada de frases explicativas dentro do botão);
//  - qualquer clique que demora mostra um spinner no lugar do ícone e bloqueia cliques repetidos;
//  - tamanho grande (52px) e largura total por defeito, para o polegar.
import Link from 'next/link'
import { useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

export type VarianteBotao = 'primario' | 'secundario' | 'perigo' | 'terciario'

const MAX_ROTULO = 24

function avisarRotuloLongo(rotulo: ReactNode) {
  if (process.env.NODE_ENV !== 'production' && typeof rotulo === 'string' && rotulo.length > MAX_ROTULO) {
    console.warn('[Botao] Rótulo com mais de ' + MAX_ROTULO + ' caracteres: «' + rotulo + '». Encurta, ou explica por etapas.')
  }
}

function classes(variante: VarianteBotao, cheio: boolean, extra?: string) {
  return cn('btn btn-grande', 'btn-' + variante, cheio && 'w-full', extra)
}

type BotaoProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> & {
  icon: LucideIcon
  children: string
  /** Força o estado de carregamento (ex.: quando a acção é controlada fora do botão). */
  loading?: boolean
  variante?: VarianteBotao
  cheio?: boolean
  /** Se devolver uma Promise, o botão mostra o spinner até ela terminar. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void | Promise<unknown>
}

export function Botao({ icon: Icon, children, loading = false, variante = 'primario', cheio = true, className, onClick, disabled, type = 'button', ...resto }: BotaoProps) {
  const [pendente, setPendente] = useState(false)
  const ocupado = loading || pendente
  avisarRotuloLongo(children)

  async function clicar(event: MouseEvent<HTMLButtonElement>) {
    if (!onClick || ocupado) return
    const resultado = onClick(event)
    if (resultado && typeof (resultado as Promise<unknown>).then === 'function') {
      setPendente(true)
      try { await resultado } finally { setPendente(false) }
    }
  }

  return (
    <button {...resto} type={type} disabled={disabled || ocupado} aria-busy={ocupado} onClick={clicar} className={classes(variante, cheio, className)}>
      {ocupado ? <Spinner className="size-[18px]" /> : <Icon size={18} aria-hidden />}
      <span>{children}</span>
    </button>
  )
}

type BotaoLinkProps = {
  href: string
  icon: LucideIcon
  children: string
  variante?: VarianteBotao
  cheio?: boolean
  className?: string
}

export function BotaoLink({ href, icon: Icon, children, variante = 'primario', cheio = true, className }: BotaoLinkProps) {
  avisarRotuloLongo(children)
  return (
    <Link href={href} className={classes(variante, cheio, className)}>
      <Icon size={18} aria-hidden />
      <span>{children}</span>
    </Link>
  )
}
EOF

echo "2/5 A criar docs/UX-REGRAS.md"
mkdir -p docs
cat > docs/UX-REGRAS.md <<'EOF'
# Twisisa — regras de UX (obrigatórias)

1. **Botões de acção grandes, perto do polegar, sempre com ícone.** Usar `Botao` / `BotaoLink` (`components/ui/botao.tsx`). O ícone é obrigatório.
2. **Nada de texto explicativo dentro de botões.** Rótulo curto (até 24 caracteres). Se algo precisa de explicação, fazer por **etapas** (passos), não por frases.
3. **Nenhuma área ou campo vazio sem ícone.** Estados vazios usam `EmptyState` com ícone próprio do contexto (não o genérico).
4. **Todo clique dá sinal.** Acções que demoram mostram spinner e bloqueiam cliques repetidos (`Botao` faz isto sozinho quando `onClick` devolve uma Promise, ou com `loading`).
5. Não poluir o ecrã para meter um botão novo: uma acção principal por ecrã.

## Estado da migração

### Feito (Parte 1)
- `Botao` e `BotaoLink` criados.
- `EmptyState`: o botão de acção passa a ter ícone (`actionIcon`, por defeito seta).
- Simulador (player de questões): Verificar / Seguinte / Ver resultado com ícone e spinner.
- Escolher curso (fluxo e cartão dos desafios): botões com ícone; «Não sei: teste vocacional» passa a «Descobre o teu curso».
- Histórico do Simulador: estado vazio com ícone próprio.

### Por fazer (documentado, não feito)
- Migrar os restantes `<button>` (cerca de 260) e `Link` com classe `btn` (52 ficheiros) para `Botao`/`BotaoLink`. Só 16 ficheiros usam `Spinner` hoje.
- Barra de acção fixa em baixo nos formulários e ecrãs longos do aluno (só o player do Simulador e o ranking têm).
- Campos de formulário com ícone (componente `Field` em `components/aluno/perfil/fields.tsx`; ~147 campos).
- Estados vazios do admin (cerca de 20) a usar o ícone genérico: escolher um ícone por contexto.
- Textos explicativos fora dos botões (parágrafos de apoio em cartões e fluxos): converter em etapas.
- Quizzes: variedade entre modos, significado dos pontos, temporizador com «vibe» (fora desta parte).
EOF

echo "3/5 A aplicar patches (falha se algum ponto não for encontrado)"
node - <<'JS'
const fs = require('fs')

function ler(f) { return fs.readFileSync(f, 'utf8') }
function trocar(src, antigo, novo, f) {
  const n = src.split(antigo).length - 1
  if (n !== 1) { console.error('ERRO: em ' + f + ' encontrei ' + n + ' ocorrências (esperava 1) de:\n' + antigo.slice(0, 120)); process.exit(1) }
  return src.replace(antigo, () => novo)
}
function addImport(src, linha) {
  const i = src.search(/^import /m)
  if (i < 0) { console.error('ERRO: sem imports'); process.exit(1) }
  return src.slice(0, i) + linha + '\n' + src.slice(i)
}
function limparSeNaoUsado(src, nome, linhaImport) {
  const usos = src.split(nome).length - 1
  const linhas = src.split('\n')
  const resto = linhas.filter((l) => l.trim() !== linhaImport).join('\n')
  const semImport = resto.includes('<' + nome) || resto.includes(nome + '(') || resto.includes('{' + nome + '}')
  return semImport ? src : src.split(linhaImport + '\n').join('')
}

// --- EmptyState: acção com ícone
{
  const f = 'components/states/empty-state.tsx'
  let s = ler(f)
  s = trocar(s, `import { Inbox } from 'lucide-react'`, `import { ArrowRight, Inbox } from 'lucide-react'`, f)
  s = trocar(s, `  icon: Icon = Inbox,\n  tone = 'marca',\n}: {`, `  icon: Icon = Inbox,\n  actionIcon: ActionIcon = ArrowRight,\n  tone = 'marca',\n}: {`, f)
  s = trocar(s, `  icon?: LucideIcon\n  tone?: EstadoTom`, `  icon?: LucideIcon\n  actionIcon?: LucideIcon\n  tone?: EstadoTom`, f)
  s = trocar(s, `          {actionLabel}\n        </Link>`, `          <ActionIcon size={18} aria-hidden />\n          {actionLabel}\n        </Link>`, f)
  fs.writeFileSync(f, s)
}

// --- Player do Simulador
{
  const f = 'components/simulador/session-player.tsx'
  let s = ler(f)
  s = trocar(s, `import { ArrowRight, Check, Clock, Flame, Sparkles, X } from 'lucide-react'`, `import { ArrowRight, Check, Clock, Flag, Flame, Sparkles, X } from 'lucide-react'\nimport { Botao } from '@/components/ui/botao'`, f)
  const antigo = `          {fb ? (
            <button type="button" disabled={finishing} onClick={() => advance(index)} className="btn btn-primario btn-grande w-full">
              {isLast ? (finishing ? 'A calcular…' : 'Ver resultado') : <>Seguinte<ArrowRight size={18} aria-hidden /></>}
            </button>
          ) : (
            <button type="button" disabled={!picked || busy || finishing || timeout} onClick={() => void verify()} className="btn btn-primario btn-grande w-full">
              {busy ? 'A verificar…' : 'Verificar'}
            </button>
          )}`
  const novo = `          {fb ? (
            <Botao icon={isLast ? Flag : ArrowRight} loading={finishing} onClick={() => advance(index)}>{isLast ? 'Ver resultado' : 'Seguinte'}</Botao>
          ) : (
            <Botao icon={Check} loading={busy} disabled={!picked || finishing || timeout} onClick={() => void verify()}>Verificar</Botao>
          )}`
  s = trocar(s, antigo, novo, f)
  fs.writeFileSync(f, s)
}

// --- Escolher curso (fluxo)
{
  const f = 'components/aluno/escolher-curso-flow.tsx'
  let s = ler(f)
  s = trocar(s, `      <button type="button" onClick={continuar} disabled={pending || !courseId} aria-busy={pending} className="btn btn-primario btn-grande w-full">{pending ? <><Spinner />A guardar…</> : 'Continuar'}</button>`,
    `      <Botao icon={ArrowRight} loading={pending} disabled={!courseId} onClick={continuar}>Continuar</Botao>`, f)
  s = trocar(s, `{orientacaoHref && <Link href={orientacaoHref} className="btn btn-secundario w-full">Não sei: teste vocacional</Link>}`,
    `{orientacaoHref && <BotaoLink href={orientacaoHref} icon={Compass} variante="secundario">Descobre o teu curso</BotaoLink>}`, f)
  s = addImport(s, `import { ArrowRight, Compass } from 'lucide-react'\nimport { Botao, BotaoLink } from '@/components/ui/botao'`)
  s = limparSeNaoUsado(s, 'Spinner', `import { Spinner } from '@/components/ui/spinner'`)
  s = limparSeNaoUsado(s, 'Link', `import Link from 'next/link'`)
  fs.writeFileSync(f, s)
}

// --- Cartão «Escolhe o teu curso» dos desafios
{
  const f = 'components/aluno/desafios/parts.tsx'
  let s = ler(f)
  s = trocar(s, `<Link href="/aluno/perfil#percurso" className="btn btn-primario">Escolher curso</Link>`,
    `<BotaoLink href="/aluno/perfil#percurso" icon={GraduationCap} className="sm:w-auto">Escolher curso</BotaoLink>`, f)
  s = trocar(s, `<Link href="/aluno/descobrir-curso" className="btn btn-secundario">Não sei: teste vocacional</Link>`,
    `<BotaoLink href="/aluno/descobrir-curso" icon={Compass} variante="secundario" className="sm:w-auto">Descobre o teu curso</BotaoLink>`, f)
  s = trocar(s, `import { CalendarCheck } from 'lucide-react'`, `import { CalendarCheck, Compass, GraduationCap } from 'lucide-react'\nimport { BotaoLink } from '@/components/ui/botao'`, f)
  s = limparSeNaoUsado(s, 'Link', `import Link from 'next/link'`)
  fs.writeFileSync(f, s)
}

// --- Histórico: estado vazio com ícone próprio
{
  const f = 'app/aluno/simulador/historico/page.tsx'
  let s = ler(f)
  s = trocar(s, `<EmptyState title="Ainda não tens sessões"`, `<EmptyState icon={History} title="Ainda não tens sessões"`, f)
  fs.writeFileSync(f, s)
}
console.log('patches ok')
JS

echo "4/5 Verificação rápida"
grep -rn "teste vocacional" app components --include=*.tsx -i | grep -v "Não sabes o curso" || echo "  (sem «teste vocacional» nos botões)"
for f in components/ui/botao.tsx docs/UX-REGRAS.md; do [ -s "$f" ] && echo "  ok $f"; done

echo "5/5 Feito. Recomendado: npx tsc --noEmit && npm run build"
echo "Parte 1 concluída. O que falta está em docs/UX-REGRAS.md (secção «Por fazer»)."
