#!/bin/bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

echo "=== PneuLog Setup ==="

if ! command -v node &>/dev/null; then
  echo "Node.js não encontrado. Instale Node.js 20 LTS primeiro."
  exit 1
fi

echo "→ Instalando dependências npm..."
npm install

echo "→ Inicializando banco de dados..."
npm run db:init

echo "→ Criando diretório de database..."
mkdir -p database

if command -v nginx &>/dev/null; then
  echo "→ Nginx detectado. Para configurar:"
  echo "  sudo cp config/nginx.conf /etc/nginx/sites-available/pneulog"
  echo "  sudo ln -sf /etc/nginx/sites-available/pneulog /etc/nginx/sites-enabled/"
  echo "  sudo nginx -t && sudo systemctl reload nginx"
fi

echo ""
echo "=== Setup concluído ==="
echo "Desenvolvimento: npm run dev"
echo "Produção:        npm run pm2:start"
echo "Acesse:          http://localhost:3000"
