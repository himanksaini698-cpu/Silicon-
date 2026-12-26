import React, { useMemo, useState } from 'react';
import { Download, Film, ImagePlus, Trash2 } from 'lucide-react';
import {
  formatDuration,
  formatFileSize,
  formatRelativeDate,
  type AppPreferences,
  type LibraryItem,
} from '../utils/storage';

interface LibraryScreenProps {
  items: LibraryItem[];
  preferences: AppPreferences;
  onOpenItem: (item: LibraryItem) => void;
  onDeleteItem: (id: string) => void;
  onDownloadItem: (item: LibraryItem) => void;
  onGoConvert: () => void;
}

type FilterTab = 'all' | 'image' | 'video';

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  items,
  preferences,
  onOpenItem,
  onDeleteItem,
  onDownloadItem,
  onGoConvert,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.kind === filter);
  }, [items, filter]);

  const photoCount = items.filter((i) => i.kind === 'image').length;
  const videoCount = items.filter((i) => i.kind === 'video').length;
  const gridClass = preferences.highContrastGrid ? 'checkerboard-high' : 'checkerboard-light';

  return (
    <section
      aria-label="Saved library"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-4 pb-28 md:px-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-slate-900">
            Library
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500 tabular-nums">
            {items.length} saved · {photoCount} {photoCount === 1 ? 'photo' : 'photos'} · {videoCount} {videoCount === 1 ? 'video' : 'videos'}
          </p>
        </div>

        {/* Interactive Filter Segmented Bar */}
        <div
          role="tablist"
          aria-label="Filter library items"
          className="flex w-fit items-center gap-1 rounded-xl bg-slate-100 p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'image', label: 'Photos' },
              { id: 'video', label: 'Videos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`h-9 cursor-pointer whitespace-nowrap rounded-lg px-4 text-[13px] font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-12 flex flex-1 flex-col items-center justify-center rounded-3xl border border-slate-900/[0.08] bg-white/75 px-6 py-16 text-center backdrop-blur-md">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <ImagePlus className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[17px] font-bold text-slate-900">
            {items.length === 0 ? 'No saved cutouts yet' : `No ${filter === 'image' ? 'photos' : 'videos'} saved`}
          </h2>
          <p className="mt-1.5 max-w-sm text-[14px] text-slate-500">
            Remove a photo background or queue a video from Convert, and your saved items will appear here.
          </p>
          <button
            type="button"
            onClick={onGoConvert}
            className="mt-6 h-11 cursor-pointer rounded-full bg-slate-900 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Go to Convert
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-slate-900/[0.08] bg-white/85 p-3 shadow-xs backdrop-blur-md transition-all hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => onOpenItem(item)}
                disabled={item.kind === 'video'}
                aria-label={
                  item.kind === 'image' ? `Edit ${item.name}` : `Video item ${item.name}`
                }
                className={`relative aspect-square w-full overflow-hidden rounded-2xl text-left ${
                  item.kind === 'image'
                    ? `${gridClass} cursor-pointer`
                    : 'bg-slate-900 cursor-default'
                }`}
              >
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full ${
                      item.kind === 'image'
                        ? 'object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]'
                        : 'object-cover opacity-80'
                    }`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-white/60">
                    <Film className="h-10 w-10" />
                  </div>
                )}

                {item.kind === 'video' && (
                  <span className="absolute right-2.5 bottom-2.5 rounded-lg bg-slate-950/75 px-2 py-1 text-[11px] font-semibold text-white tabular-nums backdrop-blur-sm">
                    {formatDuration(item.durationSeconds)}
                  </span>
                )}
              </button>

              <div className="mt-3 flex items-start justify-between gap-2 px-1">
                <div className="min-w-0">
                  <h3 className="truncate text-[14px] font-semibold text-slate-900">
                    {item.name}
                  </h3>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-slate-500 tabular-nums">
                    <span>{item.kind === 'image' ? 'PNG cutout' : 'Video queue'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(item.createdAt)}</span>
                    {item.fileSizeBytes ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{formatFileSize(item.fileSizeBytes)}</span>
                      </>
                    ) : null}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {item.kind === 'image' && (
                    <button
                      type="button"
                      onClick={() => onDownloadItem(item)}
                      aria-label={`Download ${item.name}`}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
