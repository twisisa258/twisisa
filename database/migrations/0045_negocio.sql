-- Negócio: capacidades por instituição, encomendas (Netshop), concessões de acesso e créditos diários.
-- Só acrescenta; não apaga nem altera dados existentes (a UEM mantém o Integrado, que antes estava escrito no código).

-- Capacidades e data do exame vêm da base de dados e editam-se no admin: acrescentar uma instituição não exige código.
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS has_integrado boolean NOT NULL DEFAULT false;
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS exam_date date;
UPDATE institutions SET has_integrado = true WHERE upper(short_name) = 'UEM';

-- Encomendas. O número de telemóvel NÃO se guarda (só os 4 últimos dígitos para a pessoa se reconhecer).
-- Ao apagar a conta fica o registo financeiro sem dados pessoais (buyer_id passa a nulo).
CREATE TABLE IF NOT EXISTS orders (
  id                 text PRIMARY KEY,
  buyer_id           text REFERENCES "user"(id) ON DELETE SET NULL,
  product            text NOT NULL CHECK (product IN ('pro', 'integrado')),
  amount_mt          integer NOT NULL CHECK (amount_mt > 0),
  method             text NOT NULL CHECK (method IN ('mpesa', 'emola', 'mkesh', 'card')),
  msisdn_last4       text,
  status             text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'expired', 'review')),
  provider           text NOT NULL DEFAULT 'netshop',
  provider_charge_id text,
  failure_reason     text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  paid_at            timestamptz,
  expires_at         timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS orders_charge_unique ON orders (provider, provider_charge_id) WHERE provider_charge_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS orders_buyer_idx ON orders (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_pending_idx ON orders (created_at) WHERE status = 'pending';

-- Registo dos avisos do Netshop (só o resumo do corpo, sem dados pessoais): auditoria e repetições.
CREATE TABLE IF NOT EXISTS payment_events (
  id           bigserial PRIMARY KEY,
  provider     text NOT NULL DEFAULT 'netshop',
  event_key    text NOT NULL,
  type         text,
  order_id     text,
  outcome      text,
  received_at  timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (provider, event_key)
);

-- Cada acesso dado a alguém (pagamento, convite ou administração). O estado atual do Pro continua em "subscriptions".
CREATE TABLE IF NOT EXISTS access_grants (
  id         text PRIMARY KEY,
  user_id    text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('pro', 'integrado')),
  source     text NOT NULL CHECK (source IN ('pagamento', 'convite', 'admin')),
  order_id   text REFERENCES orders(id) ON DELETE SET NULL,
  days       integer,
  starts_at  timestamptz NOT NULL DEFAULT now(),
  ends_at    timestamptz NOT NULL,
  note       text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS access_grants_user_idx ON access_grants (user_id, ends_at DESC);

-- Créditos: o que se gastou em cada dia (dia de Maputo). O saldo é o total do dia menos o gasto; não acumula.
CREATE TABLE IF NOT EXISTS credit_usage (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  day     date NOT NULL,
  used    integer NOT NULL DEFAULT 0 CHECK (used >= 0),
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS credit_events (
  id         bigserial PRIMARY KEY,
  user_id    text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  day        date NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('dica', 'jonas', 'estorno')),
  cost       integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS credit_events_user_idx ON credit_events (user_id, created_at DESC);
