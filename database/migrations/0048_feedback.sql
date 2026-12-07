-- Feedback dos alunos (erro, ideia, elogio). O pedido de apagar a conta não apaga o texto, só desliga o utilizador.
CREATE TABLE IF NOT EXISTS feedback (
  id         text PRIMARY KEY,
  user_id    text REFERENCES "user"(id) ON DELETE SET NULL,
  tipo       text NOT NULL CHECK (tipo IN ('erro', 'ideia', 'elogio', 'outro')),
  mensagem   text NOT NULL CHECK (char_length(mensagem) BETWEEN 5 AND 2000),
  pagina     text,
  estado     text NOT NULL DEFAULT 'novo' CHECK (estado IN ('novo', 'visto', 'resolvido')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS feedback_estado_idx ON feedback (estado, created_at DESC);
