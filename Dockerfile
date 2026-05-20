FROM python:3.11-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
      libglib2.0-0 \
      libsm6 \
      libxrender1 \
      libxext6 \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend /app/backend

WORKDIR /app/backend

ENV PORT=5055
EXPOSE 5055

ENTRYPOINT ["bash", "-lc", "exec gunicorn deepface_server:app --bind 0.0.0.0:${PORT:-5055} --workers 2 --threads 4"]
