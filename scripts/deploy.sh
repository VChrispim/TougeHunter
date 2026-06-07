#!/bin/bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

echo "=== PneuLog Deploy ==="

echo "→ Backup do banco..."
if [ -f database/pneulog.db ]; then
  npm run backup
fi

echo "→ Instalando dependências..."
npm install --production

echo "→ Inicializando/migrando banco..."
npm run db:init

if command -v pm2 &>/dev/null; then
  echo "→ Reiniciando PM2..."
  pm2 restart pneulog 2>/dev/null || npm run pm2:start
  pm2 save 2>/dev/null || true
else
  echo "PM2 não encontrado. Inicie manualmente: npm start"
fi

if command -v nginx &>/dev/null; then
  echo "→ Recarregando Nginx..."
  sudo nginx -t && sudo systemctl reload nginx
fi

echo ""
echo "=== Deploy concluído ==="
pm2 status 2>/dev/null || echo "Servidor: npm start"
