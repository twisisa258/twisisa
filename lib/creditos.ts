import { pool } from '@/lib/db'
import { CREDITOS, creditosDoDia, diaMaputo, proximaRenovacao, saldoDeCreditos } from '@/lib/negocio'
import { estadoDoPlano } from '@/lib/plano'

// Créditos diários (só servidor). Dicas e perguntas ao Jonas gastam créditos; Prática, Simulador, Integrado e Duelo nunca.
// O dia é o de Maputo; os créditos não usados não acumulam. O gasto é uma só instrução na base de dados: dois pedidos
// ao mesmo tempo nunca passam do total do dia.

export type TipoGasto = 'dica' | 'jonas'
export type SaldoCreditos = { total: number; usados: number; restante: number; pro: boolean; renovaEm: string }

export async function ehPro(userId: string): Promise<boolean> {
  const sub = (await pool.query(`SELECT status, current_period_end FROM subscriptions WHERE user_id = $1`, [userId])).rows[0]
  return estadoDoPlano(sub?.status, sub?.current_period_end ? new Date(sub.current_period_end) : null) === 'ativo'
}

export async function saldoCreditos(userId: string, agora: Date = new Date()): Promise<SaldoCreditos> {
  const pro = await ehPro(userId)
  const usado = (await pool.query(`SELECT used FROM credit_usage WHERE user_id = $1 AND day = $2`, [userId, diaMaputo(agora)])).rows[0]?.used as number | undefined
  const usados = usado ?? 0
  return { total: creditosDoDia(pro), usados, restante: saldoDeCreditos(pro, usados), pro, renovaEm: proximaRenovacao(agora).toISOString() }
}

export async function gastarCreditos(userId: string, tipo: TipoGasto, agora: Date = new Date()): Promise<{ ok: true; restante: number } | { ok: false; restante: number; renovaEm: string }> {
  const custo = tipo === 'dica' ? CREDITOS.dica : CREDITOS.jonas
  const pro = await ehPro(userId)
  const total = creditosDoDia(pro)
  const dia = diaMaputo(agora)
  const feito = await pool.query(
    `INSERT INTO credit_usage (user_id, day, used) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, day) DO UPDATE SET used = credit_usage.used + $3 WHERE credit_usage.used + $3 <= $4
     RETURNING used`,
    [userId, dia, custo, total],
  )
  if (!feito.rowCount) {
    const atual = (await pool.query(`SELECT used FROM credit_usage WHERE user_id = $1 AND day = $2`, [userId, dia])).rows[0]?.used as number | undefined
    return { ok: false, restante: saldoDeCreditos(pro, atual ?? 0), renovaEm: proximaRenovacao(agora).toISOString() }
  }
  await pool.query(`INSERT INTO credit_events (user_id, day, kind, cost) VALUES ($1, $2, $3, $4)`, [userId, dia, tipo, custo]).catch(() => undefined)
  return { ok: true, restante: saldoDeCreditos(pro, feito.rows[0].used as number) }
}

/** Devolve o que se gastou quando o serviço falhou antes de responder (a pessoa não paga por uma resposta que não recebeu). */
export async function devolverCreditos(userId: string, tipo: TipoGasto, agora: Date = new Date()): Promise<void> {
  const custo = tipo === 'dica' ? CREDITOS.dica : CREDITOS.jonas
  const dia = diaMaputo(agora)
  await pool.query(`UPDATE credit_usage SET used = greatest(0, used - $3) WHERE user_id = $1 AND day = $2`, [userId, dia, custo]).catch(() => undefined)
  await pool.query(`INSERT INTO credit_events (user_id, day, kind, cost) VALUES ($1, $2, 'estorno', $3)`, [userId, dia, -custo]).catch(() => undefined)
}
