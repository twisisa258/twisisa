# Negócio e pagamentos (Passo 1+2)

## Regras
- Pro: 248 MT / 30 dias (renovar cedo soma ao fim actual).
- Passe Integrado: 150 MT, 2 tentativas, válido até ao dia do exame (Maputo). Só à venda com INTEGRADO_A_VENDA=1.
- Créditos: 2000/dia grátis, 10000/dia Pro, sem acumular, renovam às 00:00 de Maputo. Dica = 50, pergunta ao Jonas = 100.
- Prática, Simulador, Integrado e Duelo não gastam créditos. Simulador sem limite.

## Instalar
1. `npm run migrate` (aplica 0045_negocio.sql).
2. Variáveis na Vercel:
   - PAGAMENTOS_ATIVOS=1 (só quando o Netshop estiver pronto)
   - NETSHOP_API_KEY, NETSHOP_WEBHOOK_SECRET
   - opcionais: NETSHOP_BASE_URL, NETSHOP_AUTH_HEADER, NETSHOP_AUTH_PREFIX, NETSHOP_AMOUNT_UNIT (mt|centavos), INTEGRADO_A_VENDA
   - BETTER_AUTH_URL=https://twisisa.site, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
3. No painel Netshop registar o webhook: https://twisisa.site/api/pagamentos/netshop

## Segurança
- O webhook só identifica a cobrança; o estado é sempre reconfirmado por GET /charges/{id}.
- Acesso concedido uma só vez (transacção idempotente).
- Valor diferente do esperado → encomenda em «review». Reembolso → «review» (sem revogar automático).
- Guardamos só os últimos 4 dígitos do número. Tabela usa `buyer_id` para não ser apagada com a conta.

## NÃO VERIFICADO (confirmar com o Netshop antes de ligar)
- Cabeçalho/esquema de autenticação (NETSHOP_AUTH_HEADER/PREFIX).
- Nomes dos campos da resposta (id, status, amount, checkout_url).
- Unidade do valor (MT ou centavos).
- Se exigem NUIT e quais as taxas.
- O build Next e a migração SQL não foram executados neste ambiente: correr `npm run build` e `npm run migrate` num ambiente de teste primeiro.

## Passo 3 (visual)
- Migração 0046: `institutions.has_integrado` e `exam_date` (a UEM mantém o Integrado). Correr `npm run migrate`.
- Sem dourado (token `--conquista` agora é verde-menta), toasts em vez de janelas, barra fina de carregamento, navegação flutuante (telemóvel), Ranking com foto de fundo, cartão «Em curso» e chip de créditos no Início, cartão Pro quando os créditos acabam (Jonas).
- Ainda por fazer: onboarding novo, editar `has_integrado`/`exam_date` na administração, Duelo com convidados, dicas (50), Simulador por disciplinas.

## Passo 4 (telas portadas do HTML)
- Migração 0047: `student_profiles.target_score` (meta de nota). Correr `npm run migrate` (0045, 0046, 0047).
- Início: cartão «Se o exame fosse hoje» (nota estimada = média, por disciplina, de % certas × 20; só com 20+ respostas e 5+ por disciplina). Meta editável.
- Novo `/aluno/progresso`: barras verticais por semana, disciplinas, temas mais fracos (só Pro).
- Onboarding novo: boas-vindas, sobre ti, universidade (dias até ao exame), curso, meta, plano.
- Datas de exame e Integrado por instituição (ainda sem ecrã de admin). Exemplo:
  `UPDATE institutions SET exam_date = '2027-01-23', has_integrado = true WHERE short_name = 'UEM';`
- Cartão «Duelo» e dicas (50) continuam por fazer.

## Passo 5 (páginas novas)
- Migrações 0048 (feedback), 0049 (duelo), 0050 (módulos Estudo temático e Duelo ativos). Correr `npm run migrate`.
- Novas páginas: `/aluno/ajuda` (FAQ + feedback real), `/aluno/cursos`, `/aluno/estudo` (só Pro), `/aluno/duelo` e `/duelo/[token]` (público: convidados jogam sem conta).
- Duelo (migração 0051): o criador escolhe disciplina (ou mistura), 5 a 40 questões (10 por omissão), tempo real ou até 48 h, e tempo por questão. As questões só ficam visíveis quando o adversário entra (nunca ao criador antes); o criador não consegue jogar sozinho pelo próprio link. Placar do adversário ao vivo, resultado lado a lado (empate decidido pelo tempo), revanche. Usa o mesmo desenho de questão do Simulador (KaTeX e imagens). Convidados jogam sem conta; 3 amigos que criam conta e respondem a 10 questões = +7 dias de Pro (teto 30).
- Ainda por fazer: Integrado (prova), ecrã de feedback na administração, remover a 10ª/12ª por completo.

## Duelo — passo 7 (migração 0052)
- Convidado vê «Criar conta» e «Entrar» (com `next=/duelo/<token>`) no convite, contagem, espera e resultado.
- Ao entrar/criar conta no mesmo navegador, o duelo jogado como convidado passa para a conta (`reivindicarConvidado`); nunca no duelo que a pessoa criou nem em duelos onde já tem lugar.
- Depois de cada resposta: explicação (texto, KaTeX e imagens) e 20 s de leitura em tempo real (botão «Seguinte» só após 6 s); no assíncrono avança quando quiser.
- Fim do duelo: «Revê as questões» (a tua resposta, a do adversário, a certa, explicação).
- Sair: aviso do navegador ao fechar, botão «Desistir do duelo» com confirmação (`/api/duelo/[token]/desistir`); as questões em falta contam como erradas.

## Admin e modais — passo 8 (migração 0053)
- Admin → Questões → Publicadas: 10 cards de disciplinas; cada um abre as questões por variante («Biologia I»…), com pesquisa e botão Editar em cada linha.
- Apagar mesmo (só admin, escrevendo APAGAR): uma variante com todas as suas questões; ou todas as questões de uma disciplina sem variante / as sem variante. Apaga também opções, imagens, respostas em tentativas, estatísticas e duelos que as usaram; tentativas que ficam vazias são removidas.
- Admin → Definições: link do grupo de WhatsApp (app_settings, chave `whatsapp`).
- Modal de boas-vindas com confetes (uma vez, `student_profiles.boas_vindas_em`); quem já existia não o vê.
- Modal de área paga (`ModalPago`): Pro e Passe Integrado, com botão para o checkout (`/aluno/plano?produto=pro|integrado`). Ligado ao cartão do Jonas sem créditos e ao Progresso.
