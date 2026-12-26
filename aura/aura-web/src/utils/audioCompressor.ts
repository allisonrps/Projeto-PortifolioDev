export interface CompressedAudioResult {
  blob: Blob;
  fileName: string;
  durationSeconds: number;
  originalBytes: number;
  compressedBytes: number;
  mimeType: string;
}

export interface ActiveVoiceRecorder {
  stop: () => Promise<CompressedAudioResult>;
  cancel: () => void;
}

export function getCleanApiOrigin(): string {
  const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  return rawApiUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');
}

export function resolveAudioUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  const origin = getCleanApiOrigin();
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${origin}${path}`;
}

export function normalizeRelativeAudioHtml(html: string): string {
  const origin = getCleanApiOrigin().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return html.replace(new RegExp(`${origin}(/api/public/audio/[0-9a-fA-F-]+)`, 'g'), '$1');
}

export function formatAudioBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatAudioDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickBestRecordingMimeType(): { mimeType: string; extension: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', extension: 'webm' };
  }
  const candidates: { mimeType: string; extension: string }[] = [
    { mimeType: 'audio/webm;codecs=opus', extension: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', extension: 'ogg' },
    { mimeType: 'audio/mp4', extension: 'm4a' },
    { mimeType: 'audio/webm', extension: 'webm' }
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) {
        return c;
      }
    } catch {
      // ignore unsupported check
    }
  }
  return { mimeType: '', extension: 'webm' };
}

/**
 * Inicia gravação de voz ultra-leve direto no navegador (~20 kbps Mono Opus/MP4 -> ~150 KB por minuto).
 */
export async function startVoiceRecording(
  maxDurationSeconds: number,
  onTick?: (elapsedSeconds: number) => void,
  onAutoStop?: (result: CompressedAudioResult) => void
): Promise<ActiveVoiceRecorder> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Seu navegador não suporta gravação de microfone.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: 24000
    }
  });

  const { mimeType, extension } = pickBestRecordingMimeType();
  const options: MediaRecorderOptions = {
    audioBitsPerSecond: 20000 // 20 kbps Mono: voz cristalina com ~2.5 KB/s (~150 KB/min)
  };
  if (mimeType) {
    options.mimeType = mimeType;
  }

  const recorder = new MediaRecorder(stream, options);
  const chunks: BlobPart[] = [];
  const startedAt = Date.now();
  let stopped = false;
  let tickTimer: ReturnType<typeof setInterval> | null = null;
  let autoStopTimer: ReturnType<typeof setTimeout> | null = null;

  recorder.ondataavailable = (e: BlobEvent) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const cleanupTimersAndTracks = () => {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    if (autoStopTimer) {
      clearTimeout(autoStopTimer);
      autoStopTimer = null;
    }
    stream.getTracks().forEach(t => t.stop());
  };

  const finalizeStop = (): Promise<CompressedAudioResult> =>
    new Promise((resolve, reject) => {
      if (stopped && recorder.state === 'inactive') {
        reject(new Error('Gravação já encerrada.'));
        return;
      }
      stopped = true;

      recorder.onstop = () => {
        cleanupTimersAndTracks();
        const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const finalMime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(chunks, { type: finalMime });
        resolve({
          blob,
          fileName: `gravacao-${Date.now()}.${extension}`,
          durationSeconds: Math.min(elapsed, maxDurationSeconds),
          originalBytes: blob.size,
          compressedBytes: blob.size,
          mimeType: finalMime
        });
      };

      recorder.onerror = () => {
        cleanupTimersAndTracks();
        reject(new Error('Falha durante a gravação do áudio.'));
      };

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    });

  recorder.start(250);

  if (onTick) {
    tickTimer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      onTick(Math.min(elapsed, maxDurationSeconds));
    }, 300);
  }

  autoStopTimer = setTimeout(() => {
    if (!stopped && recorder.state !== 'inactive') {
      finalizeStop()
        .then(res => {
          if (onAutoStop) onAutoStop(res);
        })
        .catch(() => {});
    }
  }, maxDurationSeconds * 1000);

  return {
    stop: finalizeStop,
    cancel: () => {
      stopped = true;
      try {
        if (recorder.state !== 'inactive') {
          recorder.onstop = null;
          recorder.stop();
        }
      } catch {
        // ignore
      }
      cleanupTimersAndTracks();
    }
  };
}

/**
 * Comprime arquivos de áudio enviados (.wav, .mp3, .m4a, .ogg, .aac) direto no navegador
 * usando OfflineAudioContext (Mono 22.05 kHz) + codificador MP3 24 kbps (~180 KB por minuto em <0.4s!).
 */
export async function compressUploadedAudioFile(
  file: File,
  maxDurationSeconds = 240
): Promise<CompressedAudioResult> {
  if (file.size > 35 * 1024 * 1024) {
    throw new Error('Selecione um arquivo de áudio de até 35 MB.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const decodeCtx = new AudioCtx();

  let decodedBuffer: AudioBuffer;
  try {
    decodedBuffer = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await decodeCtx.close().catch(() => {});
  }

  const rawDuration = decodedBuffer.duration;
  if (rawDuration > maxDurationSeconds + 2) {
    const maxMin = Math.round((maxDurationSeconds / 60) * 10) / 10;
    throw new Error(`O áudio tem ${formatAudioDuration(rawDuration)}, acima do limite de ${maxMin} min (${maxDurationSeconds}s).`);
  }

  const durationSeconds = Math.max(1, Math.round(rawDuration));

  // Se o arquivo já estiver super compacto (<= 220 KB) e num formato web nativo, envia sem reencodar
  const lowerName = file.name.toLowerCase();
  const isWebFriendly =
    lowerName.endsWith('.mp3') ||
    lowerName.endsWith('.webm') ||
    lowerName.endsWith('.ogg') ||
    lowerName.endsWith('.m4a');
  if (file.size <= 220 * 1024 && isWebFriendly) {
    return {
      blob: file,
      fileName: file.name,
      durationSeconds,
      originalBytes: file.size,
      compressedBytes: file.size,
      mimeType: file.type || 'audio/mpeg'
    };
  }

  // Downmix para Mono 22050 Hz usando OfflineAudioContext (ultra rápido, ~30ms)
  const targetSampleRate = 22050;
  const targetLength = Math.max(1, Math.ceil(rawDuration * targetSampleRate));
  const offlineCtx = new OfflineAudioContext(1, targetLength, targetSampleRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = decodedBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);

  const renderedBuffer = await offlineCtx.startRendering();
  const floatSamples = renderedBuffer.getChannelData(0);

  // Normalização leve + conversão Float32 -> Int16 PCM
  const pcm16 = new Int16Array(floatSamples.length);
  for (let i = 0; i < floatSamples.length; i++) {
    const s = Math.max(-1, Math.min(1, floatSamples[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  // Codifica em MP3 Mono 24 kbps (universal para iOS Safari, Android e Desktop: ~180 KB/min)
  const lameModule = await import('@breezystack/lamejs');
  const Mp3EncoderCtor = (lameModule as unknown as { Mp3Encoder: new (ch: number, sr: number, kbps: number) => { encodeBuffer: (pcm: Int16Array) => Uint8Array; flush: () => Uint8Array } }).Mp3Encoder;
  const encoder = new Mp3EncoderCtor(1, targetSampleRate, 24);

  const mp3Chunks: BlobPart[] = [];
  const blockSize = 1152;
  for (let i = 0; i < pcm16.length; i += blockSize) {
    const slice = pcm16.subarray(i, i + blockSize);
    const mp3buf = encoder.encodeBuffer(slice);
    if (mp3buf.length > 0) {
      mp3Chunks.push(new Uint8Array(mp3buf));
    }
  }
  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    mp3Chunks.push(new Uint8Array(endBuf));
  }

  const mp3Blob = new Blob(mp3Chunks, { type: 'audio/mpeg' });

  // Se o arquivo original já era menor que o MP3 recodificado (ex: um Opus 16kbps), mantém o menor!
  if (file.size < mp3Blob.size && isWebFriendly) {
    return {
      blob: file,
      fileName: file.name,
      durationSeconds,
      originalBytes: file.size,
      compressedBytes: file.size,
      mimeType: file.type || 'audio/mpeg'
    };
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '') || 'audio';
  return {
    blob: mp3Blob,
    fileName: `${baseName}.mp3`,
    durationSeconds,
    originalBytes: file.size,
    compressedBytes: mp3Blob.size,
    mimeType: 'audio/mpeg'
  };
}
