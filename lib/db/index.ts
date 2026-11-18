import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

export const pool = new Pool({ connectionString: process.env.DATABASE_URL })

// O Neon fecha ligações inactivas. Sem este ouvinte, o erro de uma ligação parada é uma excepção não tratada e deita abaixo o processo.
pool.on('error', (error) => {
  console.error('[DB] erro numa ligação inactiva do pool', error.message)
})
export const db = drizzle(pool, { schema })
