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

RUN chmod +x /app/docker-entrypoint.sh

# Pre-download heavy ML models at image build time.
# This bakes the model weights into the image so the container never attempts a
# runtime download, eliminating xet channel errors and OOM crashes on first OCR
# request
RUN python -c "import easyocr; easyocr.Reader(['en'])" \
 && python -c "from gliner import GLiNER; GLiNER.from_pretrained('urchade/gliner_small-v2.1')"

EXPOSE 8000

CMD ["/app/docker-entrypoint.sh"]