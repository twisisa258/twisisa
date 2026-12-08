-- Duelo configurável: disciplina, 5 a 40 questões, tempo real ou assíncrono, tempo por questão.
-- As questões só ficam visíveis quando o adversário entra; o criador não as vê antes.
DO $$
DECLARE c text;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid = 'duels'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%array_length%' LOOP
    EXECUTE format('ALTER TABLE duels DROP CONSTRAINT %I', c);
  END LOOP;
END $$;
ALTER TABLE duels ADD CONSTRAINT duels_total_check CHECK (array_length(question_ids, 1) BETWEEN 5 AND 40);
ALTER TABLE duels ADD COLUMN IF NOT EXISTS modo text NOT NULL DEFAULT 'tempo_real' CHECK (modo IN ('tempo_real', 'assincrono'));
ALTER TABLE duels ADD COLUMN IF NOT EXISTS subject_id text REFERENCES library_subjects(id) ON DELETE SET NULL;
ALTER TABLE duels ADD COLUMN IF NOT EXISTS segundos_por_questao integer CHECK (segundos_por_questao IS NULL OR segundos_por_questao BETWEEN 10 AND 180);
-- Quando as questões ficam visíveis (entrada do adversário; no tempo real, + contagem de 5 s). Vazio = ainda à espera.
ALTER TABLE duels ADD COLUMN IF NOT EXISTS inicia_em timestamptz;
ALTER TABLE duel_players ADD COLUMN IF NOT EXISTS first_answer_at timestamptz;
