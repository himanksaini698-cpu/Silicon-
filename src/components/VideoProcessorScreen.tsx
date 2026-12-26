import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Check, Film } from 'lucide-react';
import { GeminiWave } from './GeminiWave';
import {
  createLibraryId,
  formatDuration,
  formatFileSize,
  type LibraryItem,
} from '../utils/storage';

export interface VideoSource {
  name: string;
  previewUrl: string;
  durationSeconds: number;
  width: number;
  height: number;
  fileSizeBytes: number;
}

interface VideoProcessorScreenProps {
  source: VideoSource;
  onBack: () => void;
  onSaveMetadata: (item: LibraryItem) => void;
  onOpenLibrary: () => void;
}

const TOTAL_FRAMES_PREVIEW = 90;

export const VideoProcessorScreen: React.FC<VideoProcessorScreenProps> = ({
  source,
  onBack,
  onSaveMetadata,
  onOpenLibrary,
}) => {
  const [progress, setProgress] = useState(0);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const durationMs = 2600;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Smooth ease-out curve.
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [source]);

  const frameCount = Math.round((progress / 100) * TOTAL_FRAMES_PREVIEW);
  const isReady = progress >= 100;

  const handleSave = () => {
    const item: LibraryItem = {
      id: createLibraryId('video'),
      kind: 'video',
      name: source.name,
      createdAt: new Date().toISOString(),
      width: source.width || 1080,
      height: source.height || 1920,
      previewUrl: source.previewUrl,
      durationSeconds: source.durationSeconds,
      fileSizeBytes: source.fileSizeBytes,
      status: 'queued',
    };
    onSaveMetadata(item);
    setSaved(true);
  };

  return (
    <section
      aria-label="Video processing"
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-5 pt-4 pb-28"
    >
      <div className="flex w-full items-center gap-3 py-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Convert"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/80 text-slate-800 backdrop-blur-md transition-colors hover:bg-white"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </button>
        <div className="min-w-0">
          <h2 className="truncate text-[17px] font-bold text-slate-900">
            {source.name}
          </h2>
          <p className="flex items-center gap-1.5 text-[12px] text-slate-500 tabular-nums">
            <span>{source.width} × {source.height}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDuration(source.durationSeconds)}</span>
            {source.fileSizeBytes > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatFileSize(source.fileSizeBytes)}</span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mt-6 w-full overflow-hidden rounded-3xl border border-slate-900/[0.08] bg-white/80 p-6 shadow-xs backdrop-blur-xl">
        <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl bg-slate-950">
          {source.previewUrl ? (
            <img
              src={source.previewUrl}
              alt={source.name}
              className="h-full w-full object-cover opacity-55"
            />
          ) : (
            <Film className="h-12 w-12 text-white/60" />
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-slate-950/45 px-6">
            <div className="w-full max-w-[300px]">
              <GeminiWave height={90} active={!isReady} />
            </div>
            <p className="mt-2 text-[15px] font-semibold text-white">
              {isReady ? 'Frame metadata ready' : 'Preparing frame-by-frame queue…'}
            </p>
            <p className="mt-1 text-[12px] text-white/75 tabular-nums">
              {frameCount} / {TOTAL_FRAMES_PREVIEW} frames · {progress}%
            </p>
          </div>
        </div>

        {/* Clean Progress Track */}
        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${progress}%`,
              background:
                'linear-gradient(90deg, #06b6d4 0%, #3b82f6 38%, #8b5cf6 70%, #ec4899 100%)',
            }}
          />
        </div>

        <p className="mt-4 text-[13px] leading-relaxed text-slate-600">
          Video subject segmentation runs frame-by-frame on the Android app using ML Kit. Save this clip&apos;s metadata to your Library now so it is ready for batch export.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          {!saved ? (
            <button
              type="button"
              onClick={handleSave}
              data-testid="save-video-library-button"
              className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-slate-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.98]"
            >
              <Bookmark className="h-[18px] w-[18px]" />
              Save to Library
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLibrary}
              className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-slate-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.98]"
            >
              <Check className="h-[18px] w-[18px]" />
              View in Library
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
