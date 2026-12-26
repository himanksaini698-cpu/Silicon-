import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Download, SlidersHorizontal, X } from 'lucide-react';
import {
  FLUTTER_BUILD_COMMANDS,
  FLUTTER_PROJECT_FILES,
} from '../data/flutterProject';
import type { AppPreferences } from '../utils/storage';

interface FlutterSourceModalProps {
  open: boolean;
  onClose: () => void;
  preferences: AppPreferences;
  onUpdatePreferences: (next: AppPreferences) => void;
  onNotify: (msg: string) => void;
}

export const FlutterSourceModal: React.FC<FlutterSourceModalProps> = ({
  open,
  onClose,
  preferences,
  onUpdatePreferences,
  onNotify,
}) => {
  const [section, setSection] = useState<'flutter' | 'settings'>('flutter');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeFile = FLUTTER_PROJECT_FILES[selectedIdx] ?? FLUTTER_PROJECT_FILES[0];

  const copyText = async (text: string, id: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
      onNotify(`Copied ${label}`);
    } catch {
      onNotify('Copy failed — select text manually.');
    }
  };

  const handleDownloadActiveFile = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.label;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify(`Downloaded ${activeFile.label}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Flutter Android source and settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-900/10 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-900/[0.07] px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-slate-900">
              Studio &amp; Flutter Source
            </h2>
            <div className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 sm:flex">
              <button
                type="button"
                onClick={() => setSection('flutter')}
                className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                  section === 'flutter'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Flutter APK
              </button>
              <button
                type="button"
                onClick={() => setSection('settings')}
                className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                  section === 'settings'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Preferences
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Mobile section switcher */}
        <div className="flex items-center gap-1 border-b border-slate-900/[0.06] bg-slate-50 px-5 py-2 sm:hidden">
          <button
            type="button"
            onClick={() => setSection('flutter')}
            className={`h-8 flex-1 cursor-pointer rounded-lg text-[12px] font-semibold ${
              section === 'flutter' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Flutter APK
          </button>
          <button
            type="button"
            onClick={() => setSection('settings')}
            className={`h-8 flex-1 cursor-pointer rounded-lg text-[12px] font-semibold ${
              section === 'settings' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Preferences
          </button>
        </div>

        {section === 'flutter' ? (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            {/* File Sidebar */}
            <nav
              aria-label="Flutter project files"
              className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-900/[0.07] bg-slate-50/80 p-3 md:w-64 md:flex-col md:overflow-y-auto md:border-r md:border-b-0"
            >
              {FLUTTER_PROJECT_FILES.map((file, idx) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex cursor-pointer items-center whitespace-nowrap rounded-xl px-3 py-2 text-left text-[12.5px] font-medium transition-colors ${
                    idx === selectedIdx
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  <span className="truncate font-mono">{file.label}</span>
                </button>
              ))}
            </nav>

            {/* Code View + Build Command */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.07] px-4 py-2.5">
                <span className="truncate font-mono text-[12px] text-slate-600">
                  {activeFile.path}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadActiveFile}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-900/10 bg-white px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(activeFile.content, activeFile.path, activeFile.label)}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-[12px] font-medium text-white hover:bg-slate-800"
                  >
                    {copiedId === activeFile.path ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === activeFile.path ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto bg-slate-950 p-4 text-[12px] leading-relaxed text-slate-100">
                <pre className="font-mono whitespace-pre">{activeFile.content}</pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/[0.07] bg-slate-50 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Release APK build command
                  </p>
                  <code className="block truncate font-mono text-[12px] text-slate-900">
                    flutter build apk --release
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(FLUTTER_BUILD_COMMANDS, 'build-cmd', 'build commands')
                  }
                  className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-900/10 bg-white px-3 text-[12px] font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {copiedId === 'build-cmd' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy commands
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-6">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="pref-tolerance" className="text-[14px] font-semibold text-slate-900">
                  Default sensitivity
                </label>
                <span className="font-mono text-[12px] text-slate-500 tabular-nums">
                  {preferences.defaultTolerance}
                </span>
              </div>
              <input
                id="pref-tolerance"
                type="range"
                min={6}
                max={60}
                value={preferences.defaultTolerance}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    defaultTolerance: Number(e.target.value),
                  })
                }
                className="studio-slider w-full"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="pref-feather" className="text-[14px] font-semibold text-slate-900">
                  Default edge softness
                </label>
                <span className="font-mono text-[12px] text-slate-500 tabular-nums">
                  {preferences.defaultFeather}
                </span>
              </div>
              <input
                id="pref-feather"
                type="range"
                min={0}
                max={30}
                value={preferences.defaultFeather}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    defaultFeather: Number(e.target.value),
                  })
                }
                className="studio-slider w-full"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-slate-900/[0.06] pt-5">
              <div>
                <p className="text-[14px] font-semibold text-slate-900">
                  High-contrast transparency grid
                </p>
                <p className="text-[13px] text-slate-500">
                  Darker checkerboard squares for inspecting white subjects
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.highContrastGrid}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    highContrastGrid: e.target.checked,
                  })
                }
                className="h-5 w-5 cursor-pointer rounded accent-slate-900"
              />
            </label>

            <div className="flex items-center justify-between gap-4 border-t border-slate-900/[0.06] pt-5">
              <div>
                <p className="text-[14px] font-semibold text-slate-900">PNG export scale</p>
                <p className="text-[13px] text-slate-500">
                  Choose standard 1× or upscaled 2× resolution on download
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                {([1, 2] as const).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() =>
                      onUpdatePreferences({ ...preferences, exportScale: scale })
                    }
                    className={`h-8 cursor-pointer rounded-lg px-3 text-[13px] font-semibold ${
                      preferences.exportScale === scale
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {scale}×
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
