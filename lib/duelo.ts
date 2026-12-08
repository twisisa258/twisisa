import { randomBytes, randomUUID } from 'node:crypto'
import { pool } from '@/lib/db'
import type { PlayImage, PlayOption } from '@/lib/simulator-shared'
import { CONTAGEM_MS, MIN_QUESTOES, AMIGOS_PARA_PRO, DIAS_PRO_CONVITE, TETO_DIAS_PRO, type ConfigDuelo, type DisciplinaOpcao, type ModoDuelo } from '@/lib/duelo-regras'

export * from '@/lib/duelo-regras'

export type QuestaoDuelo = { id: string; disciplina: string; enunciado: string; imagens: PlayImage[]; opcoes: PlayOption[] }
export type AdversarioVista = { nome: string; respondidas: number; certas: number; terminou: boolean; tempoMs: number | null; desistiu: boolean }
export type RevisaoItem = { posicao: number; disciplina: string; enunciado: string; imagens: PlayImage[]; opcoes: PlayOption[]; certaId: string; minha: string | null; dele: string | null; explicacao: string | null; imagensExplicacao: PlayImage[] }
export type FaseDuelo = 'espera' | 'contagem' | 'a_jogar' | 'terminado' | 'expirado'
export type EstadoDuelo = {
  token: string
  fase: FaseDuelo
  /** criador: fez o duelo · adversario: já entrou · visitante: ainda não entrou */
  sou: 'criador' | 'adversario' | 'visitante'
  config: ConfigDuelo & { disciplina: string | null }
  criadorNome: string
  agora: string
  iniciaEm: string | null
  /** Só vêm quando o duelo começou (nunca antes de o adversário entrar). */
  questoes: QuestaoDuelo[]
  eu: { nome: string; respondidas: number; certas: number; terminou: boolean; tempoMs: number | null; desistiu: boolean } | null
  adversario: AdversarioVista | null
  /** Só no fim: todas as questões com a resposta certa, a de cada um e a explicação. */
  revisao: RevisaoItem[]
}

export const novoToken = () => randomBytes(9).toString('base64url')
export const primeiroNome = (nome: string | null | undefined) => (nome ?? '').trim().split(/\s+/)[0]?.slice(0, 40) || 'Jogador'


/** Disciplinas com questões publicadas para este aluno (o criador escolhe uma, ou «Mistura»). */
export async function disciplinasParaDuelo(userId: string): Promise<DisciplinaOpcao[]> {
  const perfil = (await pool.query(`SELECT institution_id FROM student_profiles WHERE user_id = $1`, [userId])).rows[0]
  const { rows } = await pool.query(
    `SELECT s.id, s.name, count(*)::int AS n FROM questions q JOIN library_subjects s ON s.id = q.subject_id
     WHERE q.status = 'publicada' AND (q.institution_id IS NULL OR q.institution_id = $1)
       AND (SELECT count(*) FROM question_options o WHERE o.question_id = q.id AND o.is_correct) = 1
     GROUP BY s.id, s.name HAVING count(*) >= $2 ORDER BY s.name`,
    [perfil?.institution_id ?? null, MIN_QUESTOES],
  )
  return rows.map((r) => ({ id: r.id as string, nome: r.name as string, questoes: r.n as number }))
}

export async function criarDuelo(userId: string, config: ConfigDuelo): Promise<string> {
  const perfil = (await pool.query(`SELECT institution_id FROM student_profiles WHERE user_id = $1`, [userId])).rows[0]
  const { rows } = await pool.query(
    `SELECT q.id FROM questions q
     WHERE q.status = 'publicada' AND (q.institution_id IS NULL OR q.institution_id = $1) AND ($2::text IS NULL OR q.subject_id = $2)
       AND (SELECT count(*) FROM question_options o WHERE o.question_id = q.id AND o.is_correct) = 1
       AND (SELECT count(*) FROM question_options o WHERE o.question_id = q.id) >= 2
     ORDER BY random() LIMIT $3`,
    [perfil?.institution_id ?? null, config.disciplinaId, config.total],
  )
  if (rows.length < config.total) throw new Error('POUCAS_QUESTOES')
  const token = novoToken()
  const id = `duelo_${randomUUID()}`
  const dono = (await pool.query(`SELECT name FROM "user" WHERE id = $1`, [userId])).rows[0]
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    await cliente.query(
      `INSERT INTO duels (id, token, creator_id, question_ids, modo, subject_id, segundos_por_questao) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, token, userId, rows.map((r) => r.id), config.modo, config.disciplinaId, config.segundos],
    )
    await cliente.query(`INSERT INTO duel_players (duel_id, player_key, user_id, nome) VALUES ($1, $2, $3, $4)`, [id, userId, userId, primeiroNome(dono?.name)])
    await cliente.query('COMMIT')
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => undefined)
    throw erro
  } finally {
    cliente.release()
  }
  return token
}

type LinhaDuelo = { id: string; token: string; creator_id: string; question_ids: string[]; expires_at: Date; modo: ModoDuelo; subject_id: string | null; segundos_por_questao: number | null; inicia_em: Date | null }
const lerDuelo = async (token: string): Promise<LinhaDuelo | null> =>
  (await pool.query<LinhaDuelo>(`SELECT id, token, creator_id, question_ids, expires_at, modo, subject_id, segundos_por_questao, inicia_em FROM duels WHERE token = $1`, [token.slice(0, 40)])).rows[0] ?? null

const toImage = (r: { url: string; alt_text: string; caption: string | null; width: number | null; height: number | null }): PlayImage => ({ url: r.url, alt: r.alt_text, caption: r.caption, width: r.width, height: r.height })

type LinhaJogador = { player_key: string; nome: string; correct: number; answered: number; finished_at: Date | null; first_answer_at: Date | null; desistiu: boolean; answers: Record<string, { option: string | null; ok: boolean }> }
const tempoDe = (j: LinhaJogador | undefined) => (j?.finished_at && j.first_answer_at ? Math.max(0, new Date(j.finished_at).getTime() - new Date(j.first_answer_at).getTime()) : null)

/** Estado do duelo para um jogador. Nunca devolve respostas certas e só devolve questões depois de o duelo começar. */
export async function estadoDuelo(token: string, chave: string | null): Promise<EstadoDuelo | null> {
  const duelo = await lerDuelo(token)
  if (!duelo) return null
  const [jogadoresRes, criador, disciplina] = await Promise.all([
    pool.query<LinhaJogador>(`SELECT player_key, nome, correct, answered, finished_at, first_answer_at, desistiu, answers FROM duel_players WHERE duel_id = $1 ORDER BY joined_at`, [duelo.id]),
    pool.query(`SELECT name FROM "user" WHERE id = $1`, [duelo.creator_id]),
    duelo.subject_id ? pool.query(`SELECT name FROM library_subjects WHERE id = $1`, [duelo.subject_id]) : Promise.resolve({ rows: [] as { name: string }[] }),
  ])
  const jogadores = jogadoresRes.rows
  const meu = chave ? jogadores.find((j) => j.player_key === chave) : undefined
  const outro = jogadores.find((j) => j !== meu && (meu ? true : j.player_key === duelo.creator_id))
  const agora = Date.now()
  const total = duelo.question_ids.length
  const todosTerminaram = jogadores.length >= 2 && jogadores.every((j) => j.finished_at)
  let fase: FaseDuelo
  if (todosTerminaram) fase = 'terminado'
  else if (new Date(duelo.expires_at).getTime() < agora) fase = 'expirado'
  else if (!duelo.inicia_em || jogadores.length < 2) fase = 'espera'
  else if (new Date(duelo.inicia_em).getTime() > agora) fase = 'contagem'
  else fase = 'a_jogar'

  let questoes: QuestaoDuelo[] = []
  // As questões só saem para quem já é jogador, e só depois do início: o criador não as vê antes de o adversário chegar.
  if (meu && fase === 'a_jogar') questoes = await carregarQuestoes(duelo.question_ids)
  const revisao = meu && fase === 'terminado' ? await montarRevisao(duelo.question_ids, meu, outro) : []

  return {
    token: duelo.token,
    fase,
    sou: !meu ? 'visitante' : meu.player_key === duelo.creator_id ? 'criador' : 'adversario',
    config: { disciplinaId: duelo.subject_id, disciplina: (disciplina.rows[0]?.name as string | undefined) ?? null, total, modo: duelo.modo, segundos: duelo.segundos_por_questao },
    criadorNome: primeiroNome(criador.rows[0]?.name),
    agora: new Date(agora).toISOString(),
    iniciaEm: duelo.inicia_em ? new Date(duelo.inicia_em).toISOString() : null,
    questoes,
    eu: meu ? { nome: meu.nome, respondidas: meu.answered, certas: meu.correct, terminou: Boolean(meu.finished_at), tempoMs: tempoDe(meu), desistiu: meu.desistiu } : null,
    adversario: outro ? { nome: outro.nome, respondidas: outro.answered, certas: outro.correct, terminou: Boolean(outro.finished_at), tempoMs: tempoDe(outro), desistiu: outro.desistiu } : null,
    revisao,
  }
}

async function montarRevisao(ids: string[], meu: LinhaJogador, outro: LinhaJogador | undefined): Promise<RevisaoItem[]> {
  const [base, certas, expl] = await Promise.all([
    carregarQuestoes(ids),
    pool.query(`SELECT question_id, id FROM question_options WHERE question_id = ANY($1::text[]) AND is_correct`, [ids]),
    pool.query(
      `SELECT q.id, q.explanation, (SELECT json_agg(json_build_object('url', m.url, 'alt_text', m.alt_text, 'caption', m.caption, 'width', m.width, 'height', m.height) ORDER BY l.position)
         FROM question_media_links l JOIN question_media m ON m.id = l.media_id WHERE l.question_id = q.id AND l.usage = 'explanation') AS imagens
       FROM questions q WHERE q.id = ANY($1::text[])`,
      [ids],
    ),
  ])
  const certaDe = new Map(certas.rows.map((r) => [r.question_id as string, r.id as string]))
  const explDe = new Map(expl.rows.map((r) => [r.id as string, r]))
  return base.map((q, posicao) => {
    const e = explDe.get(q.id)
    return {
      posicao, disciplina: q.disciplina, enunciado: q.enunciado, imagens: q.imagens, opcoes: q.opcoes,
      certaId: certaDe.get(q.id) ?? '',
      minha: meu.answers?.[String(posicao)]?.option ?? null,
      dele: outro?.answers?.[String(posicao)]?.option ?? null,
      explicacao: (e?.explanation as string | null) ?? null,
      imagensExplicacao: ((e?.imagens as { url: string; alt_text: string; caption: string | null; width: number | null; height: number | null }[] | null) ?? []).map(toImage),
    }
  })
}

async function carregarQuestoes(ids: string[]): Promise<QuestaoDuelo[]> {
  const [q, ops, media] = await Promise.all([
    pool.query(`SELECT q.id, q.statement, s.name AS subject FROM questions q JOIN library_subjects s ON s.id = q.subject_id WHERE q.id = ANY($1::text[])`, [ids]),
    pool.query(
      `SELECT o.id, o.question_id, o.position, o.body, m.url, m.alt_text, m.caption, m.width, m.height
       FROM question_options o LEFT JOIN question_media m ON m.id = o.media_id WHERE o.question_id = ANY($1::text[]) ORDER BY o.position`,
      [ids],
    ),
    pool.query(
      `SELECT l.question_id, m.url, m.alt_text, m.caption, m.width, m.height FROM question_media_links l JOIN question_media m ON m.id = l.media_id
       WHERE l.question_id = ANY($1::text[]) AND l.usage = 'statement' ORDER BY l.position`,
      [ids],
    ),
  ])
  const porId = new Map(q.rows.map((r) => [r.id as string, r]))
  return ids.flatMap((id) => {
    const r = porId.get(id)
    if (!r) return []
    return [{
      id,
      disciplina: r.subject as string,
      enunciado: r.statement as string,
      imagens: media.rows.filter((m) => m.question_id === id).map(toImage),
      opcoes: ops.rows.filter((o) => o.question_id === id).map((o) => ({ id: o.id as string, body: (o.body as string | null) ?? null, image: o.url ? toImage(o) : null })),
    }]
  })
}

export type ResultadoEntrada = { ok: true } | { ok: false; motivo: 'nao_existe' | 'expirou' | 'cheio' | 'proprio' }

/** O adversário entra (máx. 2 jogadores). Nunca o próprio criador. Entrar é o que desbloqueia as questões. */
export async function entrarNoDuelo(token: string, chave: string, nome: string, userId: string | null): Promise<ResultadoEntrada> {
  const duelo = await lerDuelo(token)
  if (!duelo) return { ok: false, motivo: 'nao_existe' }
  if (chave === duelo.creator_id) return { ok: false, motivo: 'proprio' }
  if (new Date(duelo.expires_at).getTime() < Date.now()) return { ok: false, motivo: 'expirou' }
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    await cliente.query(`SELECT 1 FROM duels WHERE id = $1 FOR UPDATE`, [duelo.id])
    const { rows } = await cliente.query(`SELECT player_key FROM duel_players WHERE duel_id = $1`, [duelo.id])
    const ja = rows.some((r) => r.player_key === chave)
    if (!ja && rows.length >= 2) {
      await cliente.query('ROLLBACK')
      return { ok: false, motivo: 'cheio' }
    }
    if (!ja) {
      await cliente.query(`INSERT INTO duel_players (duel_id, player_key, user_id, nome) VALUES ($1, $2, $3, $4)`, [duelo.id, chave, userId, nome.trim().slice(0, 40) || 'Convidado'])
      // Tempo real: contagem de 5 s para os dois. Assíncrono: começa já, cada um joga quando puder.
      await cliente.query(`UPDATE duels SET inicia_em = now() + ($2::int * interval '1 millisecond') WHERE id = $1`, [duelo.id, duelo.modo === 'tempo_real' ? CONTAGEM_MS : 0])
    }
    await cliente.query('COMMIT')
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => undefined)
    throw erro
  } finally {
    cliente.release()
  }
  if (userId) await registarConvite(userId, duelo.creator_id, duelo.id)
  return { ok: true }
}

/** Associa um convidado novo a quem o convidou. Só conta quem ainda não tinha respondido a nada (conta nova). */
export async function registarConvite(inviteeId: string, inviterId: string, duelId: string) {
  if (inviteeId === inviterId) return
  await pool.query(
    `INSERT INTO duel_referrals (invitee_id, inviter_id, duel_id)
     SELECT $1, $2, $3 WHERE NOT EXISTS (SELECT 1 FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id WHERE a.user_id = $1 AND i.answered_at IS NOT NULL)
     ON CONFLICT (invitee_id) DO NOTHING`,
    [inviteeId, inviterId, duelId],
  )
}

/** Verifica a resposta no servidor. `opcaoId` nulo = acabou o tempo (conta como errada). A posição já respondida não se repete. */
export async function responderDuelo(token: string, chave: string, posicao: number, opcaoId: string | null): Promise<{ certa: boolean; opcaoCertaId: string; terminou: boolean; explicacao: string | null; imagensExplicacao: PlayImage[] } | null> {
  const duelo = await lerDuelo(token)
  if (!duelo || !duelo.inicia_em || new Date(duelo.inicia_em).getTime() > Date.now() || new Date(duelo.expires_at).getTime() < Date.now()) return null
  const jogadores = (await pool.query(`SELECT player_key FROM duel_players WHERE duel_id = $1`, [duelo.id])).rows
  if (jogadores.length < 2 || !jogadores.some((j) => j.player_key === chave)) return null
  const questaoId = Number.isInteger(posicao) ? duelo.question_ids[posicao] : undefined
  if (!questaoId) return null
  const opcoes = (await pool.query(`SELECT id, is_correct FROM question_options WHERE question_id = $1`, [questaoId])).rows
  const certaOpcao = opcoes.find((o) => o.is_correct)
  const escolhida = opcaoId === null ? null : opcoes.find((o) => o.id === opcaoId)
  if (!certaOpcao || (opcaoId !== null && !escolhida)) return null
  const certa = Boolean(escolhida?.is_correct)
  const total = duelo.question_ids.length
  const atualizado = await pool.query(
    `UPDATE duel_players SET answers = answers || jsonb_build_object($3::text, jsonb_build_object('option', $4::text, 'ok', $5::boolean)),
            answered = answered + 1, correct = correct + $6::int, first_answer_at = COALESCE(first_answer_at, now()),
            finished_at = CASE WHEN answered + 1 >= $7::int THEN now() ELSE finished_at END
     WHERE duel_id = $1 AND player_key = $2 AND NOT (answers ? $3::text) RETURNING finished_at`,
    [duelo.id, chave, String(posicao), opcaoId, certa, certa ? 1 : 0, total],
  )
  if (atualizado.rowCount === 0) return null
  const [ex, im] = await Promise.all([
    pool.query(`SELECT explanation FROM questions WHERE id = $1`, [questaoId]),
    pool.query(`SELECT m.url, m.alt_text, m.caption, m.width, m.height FROM question_media_links l JOIN question_media m ON m.id = l.media_id WHERE l.question_id = $1 AND l.usage = 'explanation' ORDER BY l.position`, [questaoId]),
  ])
  return { certa, opcaoCertaId: certaOpcao.id as string, terminou: Boolean(atualizado.rows[0].finished_at), explicacao: (ex.rows[0]?.explanation as string | null) ?? null, imagensExplicacao: im.rows.map(toImage) }
}

export type DueloResumo = { token: string; contra: string | null; minhas: number; deles: number | null; total: number; estado: 'espera' | 'a_jogar' | 'aguarda' | 'ganho' | 'perdido' | 'empate' | 'expirado' }

export async function meusDuelos(userId: string): Promise<DueloResumo[]> {
  const { rows } = await pool.query(
    `SELECT d.token, d.expires_at, d.inicia_em, array_length(d.question_ids, 1) AS total, me.correct AS minhas, me.finished_at AS meu_fim, op.nome AS contra, op.correct AS deles, op.finished_at AS fim_deles
     FROM duel_players me JOIN duels d ON d.id = me.duel_id
     LEFT JOIN duel_players op ON op.duel_id = d.id AND op.player_key <> me.player_key
     WHERE me.player_key = $1 ORDER BY d.created_at DESC LIMIT 15`,
    [userId],
  )
  return rows.map((r) => {
    const expirado = new Date(r.expires_at).getTime() < Date.now()
    let estado: DueloResumo['estado']
    if (r.meu_fim && r.fim_deles) estado = r.minhas > r.deles ? 'ganho' : r.minhas < r.deles ? 'perdido' : 'empate'
    else if (expirado) estado = 'expirado'
    else if (!r.contra) estado = 'espera'
    else estado = r.meu_fim ? 'aguarda' : 'a_jogar'
    return { token: r.token as string, contra: (r.contra as string | null) ?? null, minhas: r.minhas as number, deles: r.fim_deles ? (r.deles as number) : null, total: r.total as number, estado }
  })
}

/** Convites que contam: o convidado criou conta e já respondeu a 10 questões. */
export async function progressoConvites(userId: string): Promise<{ contam: number; faltam: number }> {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM duel_referrals r
     WHERE r.inviter_id = $1 AND (SELECT count(*) FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id WHERE a.user_id = r.invitee_id AND i.answered_at IS NOT NULL) >= 10`,
    [userId],
  )
  const contam = rows[0]?.n ?? 0
  return { contam, faltam: AMIGOS_PARA_PRO - (contam % AMIGOS_PARA_PRO) }
}

/** A cada 3 amigos que contam, +7 dias de Pro (nunca mais de 30 dias à frente). Chamada ao abrir o Duelo; não repete prémios. */
export async function atribuirPremiosDeConvite(userId: string): Promise<number> {
  const { contam } = await progressoConvites(userId)
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    await cliente.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`convite:${userId}`])
    const ja = (await cliente.query(`SELECT count(*)::int AS n FROM access_grants WHERE user_id = $1 AND source = 'convite'`, [userId])).rows[0]
    const devidos = Math.floor(contam / AMIGOS_PARA_PRO) - (ja?.n ?? 0)
    let dias = 0
    for (let k = 0; k < devidos; k++) {
      const agora = new Date()
      const sub = (await cliente.query(`SELECT current_period_end FROM subscriptions WHERE user_id = $1 FOR UPDATE`, [userId])).rows[0]
      const base = sub?.current_period_end && new Date(sub.current_period_end) > agora ? new Date(sub.current_period_end) : agora
      const teto = new Date(agora.getTime() + TETO_DIAS_PRO * 86_400_000)
      const fim = new Date(Math.min(base.getTime() + DIAS_PRO_CONVITE * 86_400_000, Math.max(teto.getTime(), base.getTime())))
      await cliente.query(
        `INSERT INTO subscriptions (user_id, product_id, status, provider, reference, current_period_end) VALUES ($1, 'pro', 'active', 'convite', $2, $3)
         ON CONFLICT (user_id) DO UPDATE SET product_id = 'pro', status = 'active', current_period_end = $3, updated_at = now()`,
        [userId, `convite_${Date.now()}_${k}`, fim],
      )
      await cliente.query(`INSERT INTO access_grants (id, user_id, kind, source, days, ends_at) VALUES ($1, $2, 'pro', 'convite', $3, $4)`, [`grant_${randomUUID()}`, userId, DIAS_PRO_CONVITE, fim])
      dias += DIAS_PRO_CONVITE
    }
    await cliente.query('COMMIT')
    return dias
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => undefined)
    console.error('[DUELO] prémios', erro)
    return 0
  } finally {
    cliente.release()
  }
}

/** Sair a meio: as questões que faltam contam como erradas e o adversário deixa de esperar. */
export async function desistirDuelo(token: string, chave: string): Promise<boolean> {
  const duelo = await lerDuelo(token)
  if (!duelo) return false
  const r = await pool.query(
    `UPDATE duel_players SET desistiu = true, answered = $3::int, finished_at = now(), first_answer_at = COALESCE(first_answer_at, now())
     WHERE duel_id = $1 AND player_key = $2 AND finished_at IS NULL`,
    [duelo.id, chave, duelo.question_ids.length],
  )
  return (r.rowCount ?? 0) > 0
}

/** Associa o que o convidado jogou (neste navegador) à conta, quando ele entra ou cria conta. Não repete nem mistura duelos. */
export async function reivindicarConvidado(userId: string, nome: string, chaveConvidado: string): Promise<number> {
  const r = await pool.query(
    `UPDATE duel_players p SET player_key = $1, user_id = $1, nome = $3
     WHERE p.player_key = $2 AND NOT EXISTS (SELECT 1 FROM duel_players x WHERE x.duel_id = p.duel_id AND x.player_key = $1)
       AND (SELECT creator_id FROM duels d WHERE d.id = p.duel_id) <> $1
     RETURNING p.duel_id`,
    [userId, chaveConvidado, nome],
  )
  for (const linha of r.rows) {
    const d = (await pool.query(`SELECT creator_id FROM duels WHERE id = $1`, [linha.duel_id])).rows[0]
    if (d) await registarConvite(userId, d.creator_id as string, linha.duel_id as string)
  }
  return r.rows.length
}
