-- Modo Duelo: as mesmas 10 questões para dois jogadores; o adversário pode ser convidado sem conta.
CREATE TABLE IF NOT EXISTS duels (
  id           text PRIMARY KEY,
  token        text NOT NULL UNIQUE,
  creator_id   text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  question_ids text[] NOT NULL CHECK (array_length(question_ids, 1) = 10),
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '48 hours'
);
CREATE INDEX IF NOT EXISTS duels_creator_idx ON duels (creator_id, created_at DESC);

CREATE TABLE IF NOT EXISTS duel_players (
  duel_id      text NOT NULL REFERENCES duels(id) ON DELETE CASCADE,
  player_key   text NOT NULL,
  user_id      text REFERENCES "user"(id) ON DELETE SET NULL,
  nome         text NOT NULL CHECK (char_length(nome) BETWEEN 1 AND 40),
  answers      jsonb NOT NULL DEFAULT '{}'::jsonb,   -- posição → { option, ok }
  correct      integer NOT NULL DEFAULT 0,
  answered     integer NOT NULL DEFAULT 0,
  joined_at    timestamptz NOT NULL DEFAULT now(),
  finished_at  timestamptz,
  PRIMARY KEY (duel_id, player_key)
);
CREATE INDEX IF NOT EXISTS duel_players_user_idx ON duel_players (user_id);

-- Quem convidou quem (3 convidados que criam conta e respondem a 10 questões = 7 dias de Pro).
CREATE TABLE IF NOT EXISTS duel_referrals (
  invitee_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  inviter_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  duel_id    text REFERENCES duels(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS duel_referrals_inviter_idx ON duel_referrals (inviter_id);
