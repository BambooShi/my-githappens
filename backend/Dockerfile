FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
# Disable HuggingFace's Xet storage backend; falls back to standard HTTPS/LFS downloads.
# The Xet Rust channel errors with "receiver dropped" in constrained container environments.
ENV HF_HUB_DISABLE_XET=1

# Baked in at build time by CI; exposed via /api/healthcheck/ so deploys can be verified.
ARG GIT_COMMIT=unknown
ENV GIT_COMMIT=$GIT_COMMIT

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       gcc \
       g++ \
       python3-dev \
         poppler-utils \
       libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./

RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu \
       torch==2.2.0 \
       torchvision==0.17.0 \
       torchaudio==2.2.0 \
  && pip install --no-cache-dir -r requirements.txt \
  && pip install --no-cache-dir gunicorn

COPY . .

# gathers all admin/DRF assets into the 'staticfiles' folder for gunicorn to serve with WhiteNoise in production
RUN python manage.py collectstatic --noinput

RUN chmod +x /app/docker-entrypoint.sh

EXPOSE 8000

CMD ["/app/docker-entrypoint.sh"]