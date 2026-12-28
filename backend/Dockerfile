# ==============================================================================
# Privacy Eye — Production FastAPI Backend Dockerfile
# Optimized multi-stage/slim container with OpenCV, FFmpeg, and non-root execution
# ==============================================================================
FROM public.ecr.aws/docker/library/python:3.11-slim

# Prevent Python from writing .pyc files and enable unbuffered output
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    APP_ENV=production

WORKDIR /app

# Install essential system libraries for OpenCV, audio DSP, dlib compilation, and health probes
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    cmake \
    python3-dev \
    libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libsndfile1 \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies: install CPU-only PyTorch wheels + prebuilt dlib-bin wheel cleanly
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    grep -vE '^(dlib|dlib-bin|face_recognition|face-recognition-models|torch|torchvision|torchaudio|mypy|ruff|pytest)' requirements.txt > /tmp/requirements-runtime.txt && \
    pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu \
        torch==2.3.1+cpu torchvision==0.18.1+cpu torchaudio==2.3.1+cpu \
        -r /tmp/requirements-runtime.txt && \
    pip install --no-cache-dir dlib-bin==20.0.1.post1 face-recognition-models==0.3.0 click && \
    pip install --no-cache-dir --no-deps face_recognition==1.3.0

# Copy application source code
COPY . /app

# Verify full runtime + FastAPI app imports cleanly on CPU build before finalizing image
RUN python -c "import torch, torchvision, dlib, face_recognition, fastapi, cv2, aiosqlite, email_validator, app.main; assert '+cpu' in torch.__version__, torch.__version__; print('Verified CPU app image:', torch.__version__)" && \
    rm -f /app/*.db*

# Create non-privileged runtime user and allocate workspace directories
RUN useradd -m -u 1000 appuser && \
    mkdir -p /app/tmp/uploads /app/models_cache /app/app/data/training/real_faces && \
    chown -R appuser:appuser /app

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
    CMD curl -f http://localhost:${PORT}/health || exit 1

# Initialize SQLite/Postgres schema via Alembic before starting Uvicorn
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
