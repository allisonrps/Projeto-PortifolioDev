import { useEffect, useRef, useState } from 'react';
import { MdPlayArrow, MdPause, MdDelete } from 'react-icons/md';
import { formatAudioDuration, resolveAudioUrl } from '../../utils/audioCompressor';
import './AudioComponents.css';

interface AudioPlayerBarProps {
  src: string;
  label?: string;
  badgeText?: string;
  onRemove?: () => void;
  removeTitle?: string;
}

const SPEEDS = [1, 1.5, 2];

export default function AudioPlayerBar({
  src,
  label,
  badgeText,
  onRemove,
  removeTitle = 'Remover áudio'
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(0);

  const resolvedSrc = resolveAudioUrl(src) || src;

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [resolvedSrc]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      try {
        el.playbackRate = SPEEDS[speedIdx];
        await el.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const cycleSpeed = () => {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[nextIdx];
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = parseFloat(e.target.value);
    setCurrentTime(next);
    if (audioRef.current) {
      audioRef.current.currentTime = next;
    }
  };

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;

  return (
    <div className="aura-audio-player">
      {(label || badgeText) && (
        <div className="aura-audio-player-label">
          <span>{label}</span>
          {badgeText && <span className="aura-recorder-size-pill">{badgeText}</span>}
        </div>
      )}

      <audio
        ref={audioRef}
        src={resolvedSrc}
        preload="metadata"
        onLoadedMetadata={e => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onDurationChange={e => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
      />

      <div className="aura-audio-player-controls">
        <button
          type="button"
          className="aura-audio-play-btn"
          onClick={togglePlay}
          title={playing ? 'Pausar áudio' : 'Ouvir áudio'}
        >
          {playing ? <MdPause /> : <MdPlayArrow />}
        </button>

        <div className="aura-audio-timeline">
          <input
            type="range"
            className="aura-audio-range"
            min={0}
            max={safeDuration || Math.max(currentTime, 1)}
            step={0.1}
            value={Math.min(currentTime, safeDuration || Math.max(currentTime, 1))}
            onChange={handleSeek}
          />
          <span className="aura-audio-time">
            {formatAudioDuration(currentTime)}
            {safeDuration > 0 ? ` / ${formatAudioDuration(safeDuration)}` : ''}
          </span>
        </div>

        <button
          type="button"
          className="aura-audio-speed-btn"
          onClick={cycleSpeed}
          title="Alterar velocidade de reprodução"
        >
          {SPEEDS[speedIdx]}x
        </button>

        {onRemove && (
          <button
            type="button"
            className="aura-audio-remove-btn"
            onClick={onRemove}
            title={removeTitle}
          >
            <MdDelete />
          </button>
        )}
      </div>
    </div>
  );
}
