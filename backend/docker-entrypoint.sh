#!/bin/sh
set -eu

# Build static assets so WhiteNoise can serve them in production.
python manage.py collectstatic --noinput

# Apply pending migrations before serving requests.
python manage.py migrate

# Run Django through Gunicorn with conservative settings for Azure memory limits.
# (switched away from runserver because it is not suitable for production)
exec gunicorn backend.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers 1 \
  --threads 4 \
  --timeout 300