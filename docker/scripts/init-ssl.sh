#!/usr/bin/env bash
set -euo pipefail

FRONTEND_DOMAIN="transcript.aidsyr-sy.org"
API_DOMAIN="api.transcript.aidsyr-sy.org"
EMAIL="${CERTBOT_EMAIL:?Set CERTBOT_EMAIL}"
COMPOSE_FILE="docker/docker-compose.prod.yml"
CONF_DIR="docker/nginx/conf.d"
TEMPLATES_DIR="docker/nginx/templates"

cd "$(dirname "$0")/.."

echo "==> Phase 1: HTTP-only bootstrap"

rm -f "$CONF_DIR"/*.conf
cp "$TEMPLATES_DIR/bootstrap-http-only.conf" "$CONF_DIR/00-bootstrap.conf"

docker compose -f "$COMPOSE_FILE" up -d --build backend frontend nginx

sleep 5

echo "==> Requesting SSL certificates"

docker compose -f "$COMPOSE_FILE" run --rm certbot certbot certonly \
  --webroot -w /var/www/certbot \
  --email "$EMAIL" \
  --agree-tos --no-eff-email \
  -d "$FRONTEND_DOMAIN"

docker compose -f "$COMPOSE_FILE" run --rm certbot certbot certonly \
  --webroot -w /var/www/certbot \
  --email "$EMAIL" \
  --agree-tos --no-eff-email \
  -d "$API_DOMAIN"

echo "==> Phase 2: Enable HTTPS configs"

rm -f "$CONF_DIR"/*.conf
cp "$TEMPLATES_DIR/00-http.conf" "$CONF_DIR/"
cp "$TEMPLATES_DIR/10-frontend.conf" "$CONF_DIR/"
cp "$TEMPLATES_DIR/20-backend.conf" "$CONF_DIR/"

docker compose -f "$COMPOSE_FILE" up -d nginx certbot

echo "==> Deployment complete"
echo "Frontend: https://$FRONTEND_DOMAIN"
echo "API:      https://$API_DOMAIN/api/health"
