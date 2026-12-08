-- Modal de boas-vindas (confetes + grupo de WhatsApp): aparece uma vez por aluno novo.
-- Quem já existe não o vê: fica marcado como visto.
ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS boas_vindas_em timestamptz;
UPDATE student_profiles SET boas_vindas_em = now() WHERE boas_vindas_em IS NULL;
