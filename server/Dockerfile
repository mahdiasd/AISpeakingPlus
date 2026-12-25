FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

# Install tools needed for native libs and model management
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    tar \
    bzip2 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy the fat jar produced by `./gradlew buildFatJar`
COPY build/libs/*-all.jar app.jar

# Default directories (models and audio are mounted via volumes in docker-compose)
RUN mkdir -p /app/native /app/models /app/audio_cache /app/logs

# Speech-to-Text (SenseVoice-Small) settings
ENV STT_MODEL_DIR=/app/models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17
ENV STT_MAX_STREAMS=6
ENV STT_NUM_THREADS=2
ENV STT_SAMPLE_RATE=16000
ENV STT_AUTO_DOWNLOAD=true

# Text-to-Speech (Kokoro-82M) settings
ENV TTS_MODEL_DIR=/app/models/kokoro-en-v0_19
ENV TTS_AUTO_DOWNLOAD=true
ENV TTS_NUM_THREADS=2
ENV TTS_DEFAULT_SID=0
ENV TTS_DEFAULT_SPEED=1.0
ENV TTS_CACHE_DIR=/app/audio_cache
ENV TTS_ENABLED=true

EXPOSE 8080

# JVM heap: configurable via JAVA_OPTS (default 512m for 2GB RAM servers)
ENV JAVA_OPTS="-Xmx512m -XX:+UseG1GC -XX:MaxGCPauseMillis=100"
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dsherpa_onnx.native.path=/app/native -jar app.jar"]
