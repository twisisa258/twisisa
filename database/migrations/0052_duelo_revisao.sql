-- Desistência (sair a meio) fica registada, para o adversário não ficar à espera.
ALTER TABLE duel_players ADD COLUMN IF NOT EXISTS desistiu boolean NOT NULL DEFAULT false;
