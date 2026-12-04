-- Modelo integrado (UEM): compras e tentativas. Só acrescenta tabelas; não altera nem apaga nada.
CREATE TABLE IF NOT EXISTS integrated_purchases (
  id          text PRIMARY KEY,
  user_id     text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  amount_mt   integer NOT NULL CHECK (amount_mt >= 0),
  -- 'manual' enquanto não houver API de pagamentos.
  provider    text NOT NULL DEFAULT 'manual',
  reference   text,
  valid_until timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS integrated_purchases_user_idx ON integrated_purchases (user_id, valid_until);
CREATE UNIQUE INDEX IF NOT EXISTS integrated_purchases_reference_unique ON integrated_purchases (provider, reference) WHERE reference IS NOT NULL;

CREATE TABLE IF NOT EXISTS integrated_attempts (
  id               text PRIMARY KEY,
  user_id          text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  -- Vazio quando o acesso vem do Pro.
  purchase_id      text REFERENCES integrated_purchases(id) ON DELETE RESTRICT,
  option_id        text REFERENCES course_exam_options(id) ON DELETE SET NULL,
  status           text NOT NULL DEFAULT 'em_curso' CHECK (status IN ('em_curso','concluida','expirada')),
  started_at       timestamptz NOT NULL DEFAULT now(),
  pause_started_at timestamptz,
  pause_ended_at   timestamptz,
  finished_at      timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS integrated_attempts_one_open ON integrated_attempts (user_id) WHERE status = 'em_curso';
CREATE INDEX IF NOT EXISTS integrated_attempts_purchase_idx ON integrated_attempts (purchase_id);
