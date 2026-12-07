#!/bin/sh
# Corrige o erro de tipos em lib/pagamentos.ts. Corre na raiz do projeto (~/twisisa).
set -e
F=lib/pagamentos.ts
[ -f "$F" ] || { echo "Corre na raiz do projeto (não encontrei $F)"; exit 1; }
if ! grep -q "import type { PoolClient } from 'pg'" "$F"; then
  sed -i "1a import type { PoolClient } from 'pg'" "$F"
fi
sed -i "s/^type Cliente = .*/type Cliente = PoolClient/" "$F"
echo "Corrigido. A correr o build..."
npm run build
