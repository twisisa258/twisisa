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
