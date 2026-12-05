-- Simulador (40 questões, 3 horas). Só acrescenta: um modo novo e o registo das saídas do ecrã. Não apaga dados.
ALTER TABLE attempts DROP CONSTRAINT IF EXISTS attempts_mode_check;
ALTER TABLE attempts ADD CONSTRAINT attempts_mode_check CHECK (mode IN ('pratica','rapido','revisao','simulado'));
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS exits integer NOT NULL DEFAULT 0 CHECK (exits >= 0);
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS away_seconds integer NOT NULL DEFAULT 0 CHECK (away_seconds >= 0);

INSERT INTO exam_modules (module_key, track, status) VALUES ('simulados', 'admissao', 'active')
ON CONFLICT (module_key, track) DO UPDATE SET status = 'active', updated_at = now();
