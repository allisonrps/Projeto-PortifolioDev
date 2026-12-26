import { useEffect, useRef, useState } from 'react';
import { MdMic, MdStop, MdUploadFile, MdClose } from 'react-icons/md';
import toast from 'react-hot-toast';
import AudioPlayerBar from './AudioPlayerBar';
import {
  compressUploadedAudioFile,
  formatAudioBytes,
  formatAudioDuration,
  startVoiceRecording,
  type ActiveVoiceRecorder,
  type CompressedAudioResult
} from '../../utils/audioCompressor';
import { audioService } from '../../services/audioService';
import './AudioComponents.css';

interface AudioRecorderFieldProps {
  mode: 'professor' | 'student';
  contextType?: 'sheet' | 'question';
  activityId?: string;
  value?: string | null;
  onChange: (audioUrl: string | null, meta?: { sizeBytes: number; durationSeconds: number }) => void;
  title?: string;
  maxDurationSeconds?: number;
  requiredHint?: boolean;
}

export default function AudioRecorderField({
  mode,
  contextType = 'question',
  activityId,
  value,
  onChange,
  title,
  maxDurationSeconds = mode === 'professor' ? 150 : 90,
  requiredHint = false
}: AudioRecorderFieldProps) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [lastSizeBadge, setLastSizeBadge] = useState<string | undefined>(undefined);
  const recorderRef = useRef<ActiveVoiceRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
    };
  }, []);

  const uploadCompressedResult = async (result: CompressedAudioResult) => {
    setUploading(true);
    setStatusLabel('Enviando áudio otimizado...');
    try {
      const res =
        mode === 'professor'
          ? await audioService.uploadProfessorAudio(
              result.blob,
              result.fileName,
              result.durationSeconds,
              contextType,
              value
            )
          : await audioService.uploadStudentAnswerAudio(
              activityId || '',
              result.blob,
              result.fileName,
              result.durationSeconds,
              value
            );

      const savedPercent =
        result.originalBytes > result.compressedBytes
          ? ` (${formatAudioBytes(result.originalBytes)} → ${formatAudioBytes(res.data.sizeBytes)})`
          : '';
      setLastSizeBadge(`${formatAudioBytes(res.data.sizeBytes)}`);
      onChange(res.data.url, {
        sizeBytes: res.data.sizeBytes,
        durationSeconds: res.data.durationSeconds
      });
      toast.success(`Áudio pronto!${savedPercent}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Erro ao enviar áudio.';
      toast.error(msg);
    } finally {
      setUploading(false);
      setStatusLabel(null);
    }
  };

  const handleStartRecording = async () => {
    if (uploading || recording) return;
    try {
      setElapsed(0);
      const rec = await startVoiceRecording(
        maxDurationSeconds,
        sec => setElapsed(sec),
        autoResult => {
          setRecording(false);
          recorderRef.current = null;
          toast('Tempo máximo atingido. Salvando gravação...', { icon: '🎙️' });
          uploadCompressedResult(autoResult);
        }
      );
      recorderRef.current = rec;
      setRecording(true);
    } catch (err: any) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Permissão de microfone negada. Libere o microfone no cadeado da barra de endereço do navegador.'
          : err?.message || 'Não foi possível acessar o microfone.';
      toast.error(msg);
    }
  };

  const handleStopRecording = async () => {
    const rec = recorderRef.current;
    if (!rec) return;
    recorderRef.current = null;
    setRecording(false);
    try {
      const result = await rec.stop();
      await uploadCompressedResult(result);
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao finalizar gravação.');
    }
  };

  const handleCancelRecording = () => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    setRecording(false);
    setElapsed(0);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setStatusLabel('Comprimindo áudio no navegador...');
    try {
      const compressed = await compressUploadedAudioFile(file, Math.max(maxDurationSeconds, 240));
      await uploadCompressedResult(compressed);
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível processar este arquivo de áudio.');
      setUploading(false);
      setStatusLabel(null);
    }
  };

  const handleRemove = async () => {
    if (!value) return;
    if (mode === 'professor') {
      audioService.deleteAudioByUrlOrId(value).catch(() => {});
    }
    setLastSizeBadge(undefined);
    onChange(null);
  };

  return (
    <div className="aura-recorder-box">
      <div className="aura-recorder-header">
        <span className="aura-recorder-title">
          🎧 {title || (mode === 'professor' ? 'Áudio da Questão (Opcional)' : 'Sua Resposta em Áudio')}
          {requiredHint && <strong style={{ color: 'var(--danger)' }}> *</strong>}
        </span>
        {statusLabel && <span className="aura-recorder-hint">{statusLabel}</span>}
      </div>

      {value && !recording && (
        <AudioPlayerBar
          src={value}
          label={mode === 'professor' ? 'Áudio anexado' : 'Áudio gravado'}
          badgeText={lastSizeBadge}
          onRemove={handleRemove}
          removeTitle="Remover áudio e gravar/enviar outro"
        />
      )}

      {recording ? (
        <div className="aura-rec-live-bar">
          <div className="aura-rec-live-indicator">
            <span className="aura-rec-pulse-dot" />
            <span>
              Gravando... {formatAudioDuration(elapsed)} / {formatAudioDuration(maxDurationSeconds)}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="aura-rec-btn" onClick={handleCancelRecording} title="Cancelar gravação">
              <MdClose /> Cancelar
            </button>
            <button type="button" className="aura-rec-btn aura-rec-btn-stop" onClick={handleStopRecording}>
              <MdStop /> Concluir Gravação
            </button>
          </div>
        </div>
      ) : (
        <div className="aura-recorder-actions">
          <button
            type="button"
            className="aura-rec-btn aura-rec-btn-mic"
            onClick={handleStartRecording}
            disabled={uploading}
          >
            <MdMic size={16} />
            {value ? 'Regravar Áudio' : 'Gravar Áudio'}
          </button>

          <button
            type="button"
            className="aura-rec-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <MdUploadFile size={16} />
            {uploading ? 'Processando...' : value ? 'Trocar Arquivo' : 'Enviar Arquivo'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.aac"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <span className="aura-recorder-hint">
            Compressão automática leve (até {Math.round((maxDurationSeconds / 60) * 10) / 10} min)
          </span>
        </div>
      )}
    </div>
  );
}
