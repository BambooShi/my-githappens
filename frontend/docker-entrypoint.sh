#!/bin/sh
set -eu

# Use Azure/local value when provided, else fallback to safe local default.
BACKEND_ORIGIN="${BACKEND_ORIGIN:-http://backend:8000}"
echo "Using BACKEND_ORIGIN=${BACKEND_ORIGIN}"

# Render nginx config from template with the selected backend origin.
envsubst '$BACKEND_ORIGIN' \
  < /etc/nginx/templates/default.conf.template \
  > /etc/nginx/conf.d/default.conf

# Validate config before starting nginx to fail fast with clear logs.
nginx -t

# Start nginx as PID 1.
exec nginx -g 'daemon off;'
