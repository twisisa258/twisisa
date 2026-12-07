-- O que cada instituição oferece passa a vir da administração, não do código (antes: «UEM» escrito à mão).
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS has_integrado boolean NOT NULL DEFAULT false;
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS exam_date date;
-- Mantém o comportamento actual: a UEM já tinha o Integrado.
UPDATE institutions SET has_integrado = true WHERE short_name = 'UEM' AND has_integrado = false;
