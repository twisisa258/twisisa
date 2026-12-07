import { randomBytes, randomUUID } from 'node:crypto'
import { pool } from '@/lib/db'

export const QUESTOES_DUELO = 10
export const AMIGOS_PARA_PRO = 3
export const DIAS_PRO_CONVITE = 7
export const TETO_DIAS_PRO = 30
const VALIDADE_MS = 48 * 3_600_000

export type QuestaoDuelo = { id: string; enunciado: string; opcoes: { id: string; texto: string }[] }
export type JogadorVista = { nome: string; certas: number; respondidas: number; terminou: boolean; eu: boolean }
export type EstadoDuelo = {
  token: string
  expirado: boolean
  criadorNome: string
  questoes: QuestaoDuelo[]
  eu: { respondidas: number; certas: number; terminou: boolean } | null
  jogadores: JogadorVista[]
}

export const novoToken = () => randomBytes(9).toString('base64url')

/** Escolhe 10 questões publicadas com uma só resposta certa, da instituição do aluno (ou gerais). */
export async function criarDuelo(userId: string): Promise<string> {
  const perfil = (await pool.query(`SELECT institution_id FROM student_profiles WHERE user_id = $1`, [userId])).rows[0]
  const { rows } = await pool.query(
    `SELECT q.id FROM questions q
     WHERE q.status = 'publicada' AND (q.institution_id IS NULL OR q.institution_id = $1)
       AND (SELECT count(*) FROM question_options o WHERE o.question_id = q.id AND o.is_correct) = 1
       AND (SELECT count(*) FROM question_options o WHERE o.question_id = q.id AND o.body IS NOT NULL) >= 2
     ORDER BY random() LIMIT $2`,
    [perfil?.institution_id ?? null, QUESTOES_DUELO],
  )
  if (rows.length < QUESTOES_DUELO) throw new Error('POUCAS_QUESTOES')
  const token = novoToken()
  const id = `duelo_${randomUUID()}`
  const dono = (await pool.query(`SELECT name FROM "user" WHERE id = $1`, [userId])).rows[0]
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    await cliente.query(`INSERT INTO duels (id, token, creator_id, question_ids) VALUES ($1, $2, $3, $4)`, [id, token, userId, rows.map((r) => r.id)])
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

export const primeiroNome = (nome: string | null | undefined) => (nome ?? '').trim().split(/\s+/)[0]?.slice(0, 40) || 'Jogador'

type LinhaDuelo = { id: string; token: string; creator_id: string; question_ids: string[]; expires_at: Date }

async function lerDuelo(token: string): Promise<LinhaDuelo | null> {
  const { rows } = await pool.query<LinhaDuelo>(`SELECT id, token, creator_id, question_ids, expires_at FROM duels WHERE token = $1`, [token.slice(0, 40)])
  return rows[0] ?? null
}

/** Estado do duelo para um jogador (`chave` = id do utilizador ou o código do convidado). Nunca devolve as respostas certas. */
export async function estadoDuelo(token: string, chave: string | null): Promise<EstadoDuelo | null> {
  const duelo = await lerDuelo(token)
  if (!duelo) return null
  const [jogadores, criador, ops] = await Promise.all([
    pool.query(`SELECT player_key, nome, correct, answered, finished_at FROM duel_players WHERE duel_id = $1 ORDER BY joined_at`, [duelo.id]),
    pool.query(`SELECT name FROM "user" WHERE id = $1`, [duelo.creator_id]),
    pool.query(
      `SELECT q.id, q.statement, o.id AS oid, o.body, o.position FROM questions q JOIN question_options o ON o.question_id = q.id WHERE q.id = ANY($1) AND o.body IS NOT NULL ORDER BY o.position`,
      [duelo.question_ids],
    ),
  ])
  const porQuestao = new Map<string, QuestaoDuelo>()
  for (const r of ops.rows) {
    const q = porQuestao.get(r.id as string) ?? { id: r.id as string, enunciado: r.statement as string, opcoes: [] }
    q.opcoes.push({ id: r.oid as string, texto: r.body as string })
    porQuestao.set(q.id, q)
  }
  const meu = jogadores.rows.find((j) => j.player_key === chave)
  return {
    token: duelo.token,
    expirado: new Date(duelo.expires_at).getTime() < Date.now(),
    criadorNome: primeiroNome(criador.rows[0]?.name),
    questoes: duelo.question_ids.map((id) => porQuestao.get(id)).filter((q): q is QuestaoDuelo => Boolean(q)),
    eu: meu ? { respondidas: meu.answered as number, certas: meu.correct as number, terminou: Boolean(meu.finished_at) } : null,
    jogadores: jogadores.rows.map((j) => ({ nome: j.nome as string, certas: j.correct as number, respondidas: j.answered as number, terminou: Boolean(j.finished_at), eu: j.player_key === chave })),
  }
}

export type ResultadoEntrada = { ok: true } | { ok: false; motivo: 'nao_existe' | 'expirou' | 'cheio' }

/** Entra no duelo (máx. 2 jogadores). Utilizador com conta que não é o criador fica registado como convidado de quem o convidou. */
export async function entrarNoDuelo(token: string, chave: string, nome: string, userId: string | null): Promise<ResultadoEntrada> {
  const duelo = await lerDuelo(token)
  if (!duelo) return { ok: false, motivo: 'nao_existe' }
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
    if (!ja) await cliente.query(`INSERT INTO duel_players (duel_id, player_key, user_id, nome) VALUES ($1, $2, $3, $4)`, [duelo.id, chave, userId, nome.trim().slice(0, 40) || 'Convidado'])
    await cliente.query('COMMIT')
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => undefined)
    throw erro
  } finally {
    cliente.release()
  }
  if (userId && userId !== duelo.creator_id) await registarConvite(userId, duelo.creator_id, duelo.id)
  return { ok: true }
}

/** Associa um convidado novo a quem o convidou. Só conta quem ainda não tinha respondido a nada (conta nova). */
export async function registarConvite(inviteeId: string, inviterId: string, duelId: string) {
  await pool.query(
    `INSERT INTO duel_referrals (invitee_id, inviter_id, duel_id)
     SELECT $1, $2, $3 WHERE NOT EXISTS (SELECT 1 FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id WHERE a.user_id = $1 AND i.answered_at IS NOT NULL)
     ON CONFLICT (invitee_id) DO NOTHING`,
    [inviteeId, inviterId, duelId],
  )
}

/** Verifica a resposta no servidor e guarda-a. A posição já respondida não se repete. */
export async function responderDuelo(token: string, chave: string, posicao: number, opcaoId: string): Promise<{ certa: boolean; opcaoCertaId: string; terminou: boolean } | null> {
  const duelo = await lerDuelo(token)
  if (!duelo || new Date(duelo.expires_at).getTime() < Date.now()) return null
  const questaoId = Number.isInteger(posicao) ? duelo.question_ids[posicao] : undefined
  if (!questaoId) return null
  const opcoes = (await pool.query(`SELECT id, is_correct FROM question_options WHERE question_id = $1`, [questaoId])).rows
  const escolhida = opcoes.find((o) => o.id === opcaoId)
  const certaOpcao = opcoes.find((o) => o.is_correct)
  if (!escolhida || !certaOpcao) return null
  const certa = Boolean(escolhida.is_correct)
  const atualizado = await pool.query(
    `UPDATE duel_players SET answers = answers || jsonb_build_object($3::text, jsonb_build_object('option', $4::text, 'ok', $5::boolean)),
            answered = answered + 1, correct = correct + $6,
            finished_at = CASE WHEN answered + 1 >= $7 THEN now() ELSE finished_at END
     WHERE duel_id = $1 AND player_key = $2 AND NOT (answers ? $3::text) RETURNING finished_at`,
    [duelo.id, chave, String(posicao), opcaoId, certa, certa ? 1 : 0, QUESTOES_DUELO],
  )
  if (atualizado.rowCount === 0) return null
  return { certa, opcaoCertaId: certaOpcao.id as string, terminou: Boolean(atualizado.rows[0].finished_at) }
}

export type DueloResumo = { token: string; contra: string | null; minhas: number; deles: number | null; estado: 'a_jogar' | 'espera' | 'ganho' | 'perdido' | 'empate' | 'expirado' }

export async function meusDuelos(userId: string): Promise<DueloResumo[]> {
  const { rows } = await pool.query(
    `SELECT d.token, d.expires_at, me.correct AS minhas, me.finished_at AS meu_fim, op.nome AS contra, op.correct AS deles, op.finished_at AS fim_deles
     FROM duel_players me JOIN duels d ON d.id = me.duel_id
     LEFT JOIN duel_players op ON op.duel_id = d.id AND op.player_key <> me.player_key
     WHERE me.player_key = $1 ORDER BY d.created_at DESC LIMIT 15`,
    [userId],
  )
  return rows.map((r) => {
    const expirado = new Date(r.expires_at).getTime() < Date.now()
    let estado: DueloResumo['estado'] = 'a_jogar'
    if (r.meu_fim && r.fim_deles) estado = r.minhas > r.deles ? 'ganho' : r.minhas < r.deles ? 'perdido' : 'empate'
    else if (r.meu_fim) estado = expirado ? 'expirado' : 'espera'
    else if (expirado) estado = 'expirado'
    return { token: r.token as string, contra: (r.contra as string | null) ?? null, minhas: r.minhas as number, deles: r.fim_deles ? (r.deles as number) : null, estado }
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
    const dados = (await cliente.query(`SELECT count(*)::int AS n FROM access_grants WHERE user_id = $1 AND source = 'convite'`, [userId])).rows[0]
    const devidos = Math.floor(contam / AMIGOS_PARA_PRO) - (dados?.n ?? 0)
    let dados_dias = 0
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
      dados_dias += DIAS_PRO_CONVITE
    }
    await cliente.query('COMMIT')
    return dados_dias
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => undefined)
    console.error('[DUELO] prémios', erro)
    return 0
  } finally {
    cliente.release()
  }
}
