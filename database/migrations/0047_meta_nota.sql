-- Meta de nota (0–20) escolhida pelo aluno; vazio = 14 por omissão.
ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS target_score smallint CHECK (target_score BETWEEN 10 AND 20);
