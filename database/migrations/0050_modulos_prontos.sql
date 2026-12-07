-- Estudo temático e Duelo já existem: passam a «Ativo» onde estavam «Em breve».
INSERT INTO exam_modules (module_key, track, status)
SELECT m.k, 'admissao', 'active' FROM (VALUES ('estudo-tematico'), ('modo-duelo')) AS m(k)
ON CONFLICT (module_key, track) DO UPDATE SET status = 'active', updated_at = now() WHERE exam_modules.status = 'soon';
