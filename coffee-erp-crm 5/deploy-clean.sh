#!/bin/bash
set -e
echo "=== Coffee ERP+CRM — Clean Deploy ==="

echo "1. Stopping all containers..."
docker compose down --remove-orphans

echo "2. Removing old backend image to force full rebuild..."
docker rmi coffee-erp-crm-backend coffee_erp_backend 2>/dev/null || true
docker rmi $(docker images | grep 'coffee' | awk '{print $3}') 2>/dev/null || true

echo "3. Pruning build cache..."
docker builder prune -f

echo "4. Building with --no-cache..."
docker compose build --no-cache backend

echo "5. Starting all services..."
docker compose up -d

echo ""
echo "=== Done! ==="
echo "App:      http://localhost"
echo "API docs: http://localhost/api/docs"
echo "Login:    admin / secret"
echo ""
echo "Tailing backend logs (Ctrl+C to stop)..."
docker compose logs -f backend
