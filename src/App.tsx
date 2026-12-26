/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FolderHeart, Sparkles, WandSparkles } from 'lucide-react';
import { GeminiBackground } from './components/GeminiBackground';
import { GeminiGradientText } from './components/GeminiGradientText';
import { HomeScreen } from './components/HomeScreen';
import { EditorScreen, type EditorSource } from './components/EditorScreen';
import {
  VideoProcessorScreen,
  type VideoSource,
} from './components/VideoProcessorScreen';
import { LibraryScreen } from './components/LibraryScreen';
import { FlutterSourceModal } from './components/FlutterSourceModal';
import type { SampleAsset } from './data/samples';
import {
  loadLibraryFromStorage,
  loadPreferencesFromStorage,
  saveLibraryToStorage,
  savePreferencesToStorage,
  type AppPreferences,
  type LibraryItem,
} from './utils/storage';

type AppTab = 'convert' | 'library';
type ActiveScreen = 'home' | 'editor' | 'video';

export default function App() {
  const [tab, setTab] = useState<AppTab>('convert');
  const [screen, setScreen] = useState<ActiveScreen>('home');
  const [editorSource, setEditorSource] = useState<EditorSource | null>(null);
  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [library, setLibrary] = useState<LibraryItem[]>(() => loadLibraryFromStorage());
  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    loadPreferencesFromStorage()
  );
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleUpdatePreferences = (next: AppPreferences) => {
    setPreferences(next);
    savePreferencesToStorage(next);
  };

  const handleSaveToLibrary = (item: LibraryItem) => {
    setLibrary((prev) => {
      const next = [item, ...prev.filter((existing) => existing.id !== item.id)];
      saveLibraryToStorage(next);
      return next;
    });
  };

  const handleDeleteLibraryItem = (id: string) => {
    setLibrary((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveLibraryToStorage(next);
      return next;
    });
    notify('Removed from Library');
  };

  const handleDownloadLibraryItem = (item: LibraryItem) => {
    if (!item.previewUrl) return;
    const safeName =
      item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
      'silicon-cutout';
    const a = document.createElement('a');
    a.href = item.previewUrl;
    a.download = `${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    notify(`Downloaded ${safeName}.png`);
  };

  const handleOpenLibraryItem = (item: LibraryItem) => {
    if (item.kind !== 'image') return;
    setEditorSource({
      id: item.id,
      name: item.name,
      src: item.originalUrl || item.previewUrl,
      initialTolerance: item.tolerance ?? preferences.defaultTolerance,
      initialFeather: item.feather ?? preferences.defaultFeather,
    });
    setTab('convert');
    setScreen('editor');
  };

  const handleImagePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setIsProcessing(false);
      if (!dataUrl) {
        notify('Could not read that image file.');
        return;
      }
      const cleanName = file.name.replace(/\.[^.]+$/, '') || 'Photo cutout';
      setEditorSource({
        name: cleanName,
        src: dataUrl,
        initialTolerance: preferences.defaultTolerance,
        initialFeather: preferences.defaultFeather,
      });
      setTab('convert');
      setScreen('editor');
    };
    reader.onerror = () => {
      setIsProcessing(false);
      notify('Could not read that image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleVideoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const videoEl = document.createElement('video');
    videoEl.preload = 'metadata';
    videoEl.muted = true;
    videoEl.playsInline = true;

    const finish = (previewUrl: string, duration: number, w: number, h: number) => {
      URL.revokeObjectURL(objectUrl);
      setVideoSource({
        name: file.name,
        previewUrl,
        durationSeconds: duration,
        width: w,
        height: h,
        fileSizeBytes: file.size,
      });
      setTab('convert');
      setScreen('video');
    };

    videoEl.onloadedmetadata = () => {
      videoEl.currentTime = Math.min(0.4, (videoEl.duration || 0) * 0.1);
    };

    videoEl.onseeked = () => {
      try {
        const c = document.createElement('canvas');
        c.width = Math.min(640, videoEl.videoWidth || 640);
        c.height = Math.round(
          c.width * ((videoEl.videoHeight || 360) / Math.max(1, videoEl.videoWidth || 640))
        );
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(videoEl, 0, 0, c.width, c.height);
          finish(
            c.toDataURL('image/jpeg', 0.8),
            videoEl.duration || 0,
            videoEl.videoWidth || 1080,
            videoEl.videoHeight || 1920
          );
          return;
        }
      } catch {
        // Fallback without thumbnail
      }
      finish('', videoEl.duration || 0, videoEl.videoWidth || 1080, videoEl.videoHeight || 1920);
    };

    videoEl.onerror = () => {
      finish('', 0, 1080, 1920);
    };

    videoEl.src = objectUrl;
  };

  const handleSelectSample = (sample: SampleAsset) => {
    setEditorSource({
      name: sample.name,
      src: sample.url,
      initialTolerance: sample.recommendedTolerance,
      initialFeather: sample.recommendedFeather,
      initialRemoveInterior: sample.removeInterior,
    });
    setTab('convert');
    setScreen('editor');
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-white text-slate-900">
      <GeminiBackground />

      {/* Hidden native file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Upload image file"
        onChange={handleImagePicked}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        aria-label="Upload video file"
        onChange={handleVideoPicked}
      />

      {/* Top Bar: Silicon gradient wordmark left + minimal glassy sparkle/settings icon button right */}
      <header className="sticky top-0 z-30 flex h-[60px] w-full items-center justify-between px-5 sm:px-8">
        <button
          type="button"
          onClick={() => {
            setTab('convert');
            setScreen('home');
          }}
          aria-label="Silicon home"
          className="cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          <GeminiGradientText className="text-[26px] leading-none font-extrabold tracking-[-0.035em]">
            Silicon
          </GeminiGradientText>
        </button>

        <button
          type="button"
          onClick={() => setSourceModalOpen(true)}
          aria-label="Open Flutter source code and settings"
          title="Flutter source & settings"
          data-testid="open-source-button"
          className="glass-surface flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-slate-900 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Sparkles className="h-[19px] w-[19px]" strokeWidth={2} />
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-1 flex-col">
        {tab === 'library' ? (
          <LibraryScreen
            items={library}
            preferences={preferences}
            onOpenItem={handleOpenLibraryItem}
            onDeleteItem={handleDeleteLibraryItem}
            onDownloadItem={handleDownloadLibraryItem}
            onGoConvert={() => {
              setTab('convert');
              setScreen('home');
            }}
          />
        ) : screen === 'editor' && editorSource ? (
          <EditorScreen
            source={editorSource}
            preferences={preferences}
            onBack={() => setScreen('home')}
            onSaveToLibrary={handleSaveToLibrary}
            onNotify={notify}
          />
        ) : screen === 'video' && videoSource ? (
          <VideoProcessorScreen
            source={videoSource}
            onBack={() => setScreen('home')}
            onSaveMetadata={handleSaveToLibrary}
            onOpenLibrary={() => setTab('library')}
          />
        ) : (
          <HomeScreen
            onSelectPic={() => imageInputRef.current?.click()}
            onSelectVideo={() => videoInputRef.current?.click()}
            onSelectSample={handleSelectSample}
            isProcessing={isProcessing}
          />
        )}
      </main>

      {/* Bottom Glassy Navigation Bar: Convert (left) & Library (right) */}
      <nav
        aria-label="Primary navigation"
        className="pointer-events-none fixed right-0 bottom-4 left-0 z-30 flex justify-center px-5"
      >
        <div className="glass-surface pointer-events-auto grid h-[58px] w-full max-w-[340px] grid-cols-2 gap-1 rounded-full p-1.5">
          <button
            type="button"
            onClick={() => {
              setTab('convert');
              setScreen('home');
            }}
            aria-current={tab === 'convert' ? 'page' : undefined}
            className={`flex h-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-[14px] font-semibold transition-all duration-200 ${
              tab === 'convert'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <WandSparkles className="h-[17px] w-[17px]" />
            Convert
          </button>

          <button
            type="button"
            onClick={() => setTab('library')}
            aria-current={tab === 'library' ? 'page' : undefined}
            className={`flex h-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-[14px] font-semibold transition-all duration-200 ${
              tab === 'library'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderHeart className="h-[17px] w-[17px]" />
            <span>Library</span>
            {library.length > 0 && (
              <span className="font-mono text-[11px] opacity-75 tabular-nums">
                {library.length}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Flutter Source & Preferences Modal */}
      <FlutterSourceModal
        open={sourceModalOpen}
        onClose={() => setSourceModalOpen(false)}
        preferences={preferences}
        onUpdatePreferences={handleUpdatePreferences}
        onNotify={notify}
      />

      {/* Subtle transient toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-5 py-2.5 text-[13px] font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
