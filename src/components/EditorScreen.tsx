import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Download,
  Eraser,
  Paintbrush,
  RotateCcw,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  applyAlphaMask,
  applyBrushStroke,
  computeAlphaMask,
  computeTransparencyStats,
  sampleBorderColor,
  type RgbColor,
  type TransparencyStats,
} from '../utils/segmentation';
import {
  createLibraryId,
  estimateDataUrlBytes,
  formatFileSize,
  type AppPreferences,
  type LibraryItem,
} from '../utils/storage';

export interface EditorSource {
  id?: string;
  name: string;
  src: string;
  initialTolerance?: number;
  initialFeather?: number;
  initialRemoveInterior?: boolean;
}

interface EditorScreenProps {
  source: EditorSource;
  preferences: AppPreferences;
  onBack: () => void;
  onSaveToLibrary: (item: LibraryItem) => void;
  onNotify: (message: string) => void;
}

type EditorTool = 'compare' | 'erase' | 'restore';

const BG_SWATCHES: { id: string; label: string; value: string }[] = [
  { id: 'transparent', label: 'Transparent', value: 'transparent' },
  { id: 'white', label: 'White', value: '#ffffff' },
  { id: 'stone', label: 'Soft Gray', value: '#f1f5f9' },
  { id: 'sky', label: 'Sky Tint', value: '#e0f2fe' },
  { id: 'slate', label: 'Dark Slate', value: '#0f172a' },
];

const MAX_WORKING_DIM = 960;

export const EditorScreen: React.FC<EditorScreenProps> = ({
  source,
  preferences,
  onBack,
  onSaveToLibrary,
  onNotify,
}) => {
  const [tolerance, setTolerance] = useState(
    source.initialTolerance ?? preferences.defaultTolerance
  );
  const [feather, setFeather] = useState(
    source.initialFeather ?? preferences.defaultFeather
  );
  const [removeInterior, setRemoveInterior] = useState(
    source.initialRemoveInterior ?? false
  );
  const [tool, setTool] = useState<EditorTool>('compare');
  const [brushSize, setBrushSize] = useState(26);
  const [splitPos, setSplitPos] = useState(50);
  const [bgSwatch, setBgSwatch] = useState('transparent');
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasBrushEdits, setHasBrushEdits] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);
  const [stats, setStats] = useState<TransparencyStats>({
    width: 0,
    height: 0,
    transparentPercent: 0,
    subjectPercent: 100,
  });
  const [originalDataUrl, setOriginalDataUrl] = useState<string>('');
  const [processedDataUrl, setProcessedDataUrl] = useState<string>('');

  // Working pixel buffers stored in refs to stay fast and avoid re-renders at 60Hz.
  const dimsRef = useRef({ width: 0, height: 0 });
  const sourcePixelsRef = useRef<Uint8ClampedArray | null>(null);
  const bgColorRef = useRef<RgbColor>({ r: 245, g: 245, b: 245 });
  const alphaMaskRef = useRef<Uint8ClampedArray | null>(null);
  const outputCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isDrawingRef = useRef(false);
  const isDraggingSplitRef = useRef(false);

  const renderMaskToCanvas = useCallback((shouldSnapshotUrl: boolean) => {
    const src = sourcePixelsRef.current;
    const mask = alphaMaskRef.current;
    const canvas = outputCanvasRef.current;
    const { width, height } = dimsRef.current;
    if (!src || !mask || !canvas || width === 0 || height === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const outRgba = applyAlphaMask(src, mask, width, height, bgColorRef.current);
    const imgData = new ImageData(new Uint8ClampedArray(outRgba), width, height);
    ctx.putImageData(imgData, 0, 0);

    setStats(computeTransparencyStats(outRgba, width, height));
    if (shouldSnapshotUrl) {
      setProcessedDataUrl(canvas.toDataURL('image/png'));
    }
  }, []);

  const recomputeAutoMask = useCallback(
    (nextTolerance: number, nextFeather: number, nextInterior: boolean) => {
      const src = sourcePixelsRef.current;
      const { width, height } = dimsRef.current;
      if (!src || width === 0 || height === 0) return;

      const bg = sampleBorderColor(src, width, height);
      bgColorRef.current = bg;
      const mask = computeAlphaMask(src, width, height, {
        tolerance: nextTolerance,
        feather: nextFeather,
        removeInterior: nextInterior,
        keyColor: bg,
      });
      alphaMaskRef.current = mask;
      setHasBrushEdits(false);
      renderMaskToCanvas(true);
    },
    [renderMaskToCanvas]
  );

  // Load image into offscreen canvas & extract pixel buffer.
  useEffect(() => {
    let cancelled = false;
    setIsLoaded(false);
    setLoadError(null);
    setSavedOnce(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const ratio = Math.min(1, MAX_WORKING_DIM / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * ratio));
      const h = Math.max(1, Math.round(img.naturalHeight * ratio));

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      if (!ctx) {
        setLoadError('Unable to read image pixels on this browser.');
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);

      dimsRef.current = { width: w, height: h };
      sourcePixelsRef.current = new Uint8ClampedArray(imageData.data);
      setOriginalDataUrl(off.toDataURL('image/jpeg', 0.9));
      setIsLoaded(true);

      const bg = sampleBorderColor(imageData.data, w, h);
      bgColorRef.current = bg;
      alphaMaskRef.current = computeAlphaMask(imageData.data, w, h, {
        tolerance,
        feather,
        removeInterior,
        keyColor: bg,
      });
      renderMaskToCanvas(true);
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadError('Could not load that image. Please try another photo.');
      }
    };
    img.src = source.src;

    return () => {
      cancelled = true;
    };
    // Run only when source changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.src]);

  // Re-run automatic segmentation when sliders/toggles change.
  const handleToleranceChange = (val: number) => {
    setTolerance(val);
    setSavedOnce(false);
    recomputeAutoMask(val, feather, removeInterior);
  };

  const handleFeatherChange = (val: number) => {
    setFeather(val);
    setSavedOnce(false);
    recomputeAutoMask(tolerance, val, removeInterior);
  };

  const handleInteriorToggle = () => {
    const next = !removeInterior;
    setRemoveInterior(next);
    setSavedOnce(false);
    recomputeAutoMask(tolerance, feather, next);
  };

  const handleReset = () => {
    const nextTol = source.initialTolerance ?? preferences.defaultTolerance;
    const nextFea = source.initialFeather ?? preferences.defaultFeather;
    const nextInt = source.initialRemoveInterior ?? false;
    setTolerance(nextTol);
    setFeather(nextFea);
    setRemoveInterior(nextInt);
    setSplitPos(50);
    setSavedOnce(false);
    recomputeAutoMask(nextTol, nextFea, nextInt);
    onNotify('Reset cutout to automatic segmentation');
  };

  // Convert pointer coordinates into working canvas pixel space.
  const pointerToImagePoint = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    const canvas = outputCanvasRef.current;
    if (!stage || !canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    return {
      x: nx * dimsRef.current.width,
      y: ny * dimsRef.current.height,
      nx: Math.min(1, Math.max(0, nx)),
    };
  };

  const paintAt = (clientX: number, clientY: number) => {
    const mask = alphaMaskRef.current;
    if (!mask || (tool !== 'erase' && tool !== 'restore')) return;
    const pt = pointerToImagePoint(clientX, clientY);
    if (!pt) return;
    applyBrushStroke(
      mask,
      dimsRef.current.width,
      dimsRef.current.height,
      pt.x,
      pt.y,
      brushSize,
      tool
    );
    setHasBrushEdits(true);
    setSavedOnce(false);
    renderMaskToCanvas(false);
  };

  const updateSplitFromClientX = (clientX: number, fallbackEl: HTMLDivElement) => {
    const canvas = outputCanvasRef.current;
    const rect = canvas ? canvas.getBoundingClientRect() : fallbackEl.getBoundingClientRect();
    if (rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.min(100, Math.max(0, pct)));
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isLoaded) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'compare') {
      isDraggingSplitRef.current = true;
      updateSplitFromClientX(e.clientX, e.currentTarget);
    } else {
      isDrawingRef.current = true;
      paintAt(e.clientX, e.clientY);
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingSplitRef.current && tool === 'compare') {
      updateSplitFromClientX(e.clientX, e.currentTarget);
    } else if (isDrawingRef.current && (tool === 'erase' || tool === 'restore')) {
      paintAt(e.clientX, e.clientY);
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      renderMaskToCanvas(true);
    }
    isDraggingSplitRef.current = false;
  };

  // Build final export PNG (with optional selected background color or true alpha transparency).
  const buildExportBlob = async (withBgColor: boolean): Promise<{ blob: Blob; dataUrl: string } | null> => {
    const srcCanvas = outputCanvasRef.current;
    if (!srcCanvas || dimsRef.current.width === 0) return null;

    const scale = preferences.exportScale;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = dimsRef.current.width * scale;
    outCanvas.height = dimsRef.current.height * scale;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return null;

    if (withBgColor && bgSwatch !== 'transparent') {
      ctx.fillStyle = bgSwatch;
      ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(srcCanvas, 0, 0, outCanvas.width, outCanvas.height);

    const dataUrl = outCanvas.toDataURL('image/png');
    const blob = await new Promise<Blob | null>((resolve) =>
      outCanvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return null;
    return { blob, dataUrl };
  };

  const handleSavePng = async () => {
    const exported = await buildExportBlob(bgSwatch !== 'transparent');
    if (!exported) {
      onNotify('Unable to export PNG yet.');
      return;
    }

    const safeName = source.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'silicon-cutout';
    const url = URL.createObjectURL(exported.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    // Also persist to library on save.
    const item: LibraryItem = {
      id: source.id ?? createLibraryId('image'),
      kind: 'image',
      name: source.name,
      createdAt: new Date().toISOString(),
      width: dimsRef.current.width * preferences.exportScale,
      height: dimsRef.current.height * preferences.exportScale,
      previewUrl: processedDataUrl || exported.dataUrl,
      originalUrl: originalDataUrl || undefined,
      removedPercent: stats.transparentPercent,
      tolerance,
      feather,
      fileSizeBytes: exported.blob.size,
      status: 'completed',
    };
    onSaveToLibrary(item);
    setSavedOnce(true);
    onNotify(`Saved ${safeName}.png to downloads & Library`);
  };

  const handleAddToLibraryOnly = () => {
    const currentUrl =
      processedDataUrl || outputCanvasRef.current?.toDataURL('image/png') || '';
    if (!currentUrl) return;
    const item: LibraryItem = {
      id: source.id ?? createLibraryId('image'),
      kind: 'image',
      name: source.name,
      createdAt: new Date().toISOString(),
      width: dimsRef.current.width,
      height: dimsRef.current.height,
      previewUrl: currentUrl,
      originalUrl: originalDataUrl || undefined,
      removedPercent: stats.transparentPercent,
      tolerance,
      feather,
      fileSizeBytes: estimateDataUrlBytes(currentUrl),
      status: 'completed',
    };
    onSaveToLibrary(item);
    setSavedOnce(true);
    onNotify(`Saved "${source.name}" to Library`);
  };

  const handleShare = async () => {
    const exported = await buildExportBlob(bgSwatch !== 'transparent');
    if (!exported) {
      onNotify('Image is still preparing.');
      return;
    }

    const file = new File([exported.blob], 'silicon-cutout.png', { type: 'image/png' });
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: source.name,
          text: 'Background removed with Silicon BG Remover',
          files: [file],
        });
        return;
      } catch {
        // User cancelled or share failed; fall through to friendly message.
      }
    }

    onNotify('Sharing is unavailable on this browser — use Save PNG to download.');
  };

  const estimatedBytes = processedDataUrl ? estimateDataUrlBytes(processedDataUrl) : 0;
  const checkerboardClass = preferences.highContrastGrid
    ? 'checkerboard-high'
    : 'checkerboard-light';

  return (
    <section
      aria-label="Cutout editor"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-2 pb-28 sm:px-6 lg:px-8"
    >
      {/* Editor Sub-Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Convert"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/80 text-slate-800 backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <ArrowLeft className="h-[18px] w-[18px]" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-bold tracking-[-0.02em] text-slate-900">
              {source.name}
            </h2>
            <p className="flex items-center gap-1.5 text-[12px] text-slate-500 tabular-nums">
              <span>{stats.width > 0 ? `${stats.width} × ${stats.height}` : 'Preparing'}</span>
              <span aria-hidden="true">·</span>
              <span>{stats.transparentPercent}% removed</span>
              {estimatedBytes > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatFileSize(estimatedBytes)}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-900/10 bg-white/80 px-3.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-white"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>

          <button
            type="button"
            onClick={handleAddToLibraryOnly}
            aria-label="Save to Library"
            className="flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-900/10 bg-white/80 px-3.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-white"
          >
            {savedOnce ? <Check className="h-4 w-4 text-emerald-600" /> : <Bookmark className="h-4 w-4" />}
            {savedOnce ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      {/* Main Responsive Split: Preview Canvas + Refinement Controls */}
      <div className="mt-2 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Canvas Viewport */}
        <div className="lg:col-span-8">
          <div
            ref={stageRef}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            className={`relative flex min-h-[360px] w-full touch-none select-none items-center justify-center overflow-hidden rounded-3xl border border-slate-900/10 shadow-sm sm:min-h-[460px] ${
              bgSwatch === 'transparent' ? checkerboardClass : ''
            } ${tool === 'compare' ? 'cursor-ew-resize' : 'cursor-crosshair'}`}
            style={bgSwatch !== 'transparent' ? { backgroundColor: bgSwatch } : undefined}
            data-testid="editor-canvas-stage"
          >
            {loadError ? (
              <div className="px-6 text-center text-[14px] text-rose-600">{loadError}</div>
            ) : (
              <div className="relative flex max-h-[540px] max-w-full items-center justify-center p-4">
                <div className="relative overflow-hidden rounded-xl">
                  {/* Processed transparent PNG canvas */}
                  <canvas
                    ref={outputCanvasRef}
                    data-testid="editor-output-canvas"
                    className={`block max-h-[480px] max-w-full h-auto w-auto transition-opacity duration-200 ${
                      isLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Original before-image overlay clipped by split handle in compare mode */}
                  {isLoaded && originalDataUrl && tool === 'compare' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                    >
                      <img
                        src={originalDataUrl}
                        alt=""
                        className="block h-full w-full object-contain"
                      />
                    </div>
                  )}

                  {/* Vertical comparison divider line & thumb */}
                  {isLoaded && tool === 'compare' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 z-10 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.18)]"
                      style={{ left: `${splitPos}%` }}
                    >
                      <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-slate-900/15 bg-white/95 text-slate-900 shadow-md">
                        <span className="flex items-center gap-0.5 text-[11px] font-bold">
                          ‹›
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {!isLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-sm">
                    <span className="text-[14px] font-medium text-slate-600">
                      Segmenting subject…
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Quiet corner labels in Compare mode */}
            {isLoaded && tool === 'compare' && (
              <div className="pointer-events-none absolute right-4 bottom-3 left-4 flex items-center justify-between text-[11px] font-semibold tracking-wide text-slate-700">
                <span className="rounded-md bg-white/85 px-2 py-0.5 shadow-xs backdrop-blur-sm">
                  Before
                </span>
                <span className="rounded-md bg-white/85 px-2 py-0.5 shadow-xs backdrop-blur-sm">
                  After
                </span>
              </div>
            )}
          </div>

          {/* Primary Save PNG & Share Action Bar */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleSavePng}
              data-testid="save-png-button"
              className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-slate-900 px-6 text-[15px] font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.98]"
            >
              <Download className="h-[18px] w-[18px]" />
              Save PNG
            </button>
            <button
              type="button"
              onClick={handleShare}
              data-testid="share-button"
              className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-900/12 bg-white/85 px-6 text-[15px] font-semibold text-slate-900 backdrop-blur-md transition-all hover:bg-white active:scale-[0.98] sm:w-44"
            >
              <Share2 className="h-[18px] w-[18px]" />
              Share
            </button>
          </div>
        </div>

        {/* Right Controls Panel */}
        <aside className="flex flex-col gap-5 rounded-3xl border border-slate-900/[0.08] bg-white/80 p-5 shadow-xs backdrop-blur-xl lg:col-span-4">
          {/* Tool Mode Segmented Switch */}
          <div>
            <p className="mb-2 text-[13px] font-semibold text-slate-800">Preview & Brush</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTool('compare')}
                className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                  tool === 'compare'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Compare
              </button>
              <button
                type="button"
                onClick={() => setTool('erase')}
                className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                  tool === 'erase'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                Erase
              </button>
              <button
                type="button"
                onClick={() => setTool('restore')}
                className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                  tool === 'restore'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Paintbrush className="h-3.5 w-3.5" />
                Restore
              </button>
            </div>
            {tool !== 'compare' && (
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[12px] text-slate-600">
                  <span>Brush size</span>
                  <span className="font-mono tabular-nums">{brushSize}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={80}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  aria-label="Brush size"
                  className="studio-slider w-full"
                />
              </div>
            )}
          </div>

          <hr className="border-slate-900/[0.06]" />

          {/* Segmentation Refinement */}
          <div className="flex flex-col gap-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[13px]">
                <label htmlFor="tolerance-slider" className="font-semibold text-slate-800">
                  Sensitivity
                </label>
                <span className="font-mono text-[12px] text-slate-500 tabular-nums">
                  {tolerance}
                </span>
              </div>
              <input
                id="tolerance-slider"
                type="range"
                min={6}
                max={75}
                value={tolerance}
                onChange={(e) => handleToleranceChange(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-[13px]">
                <label htmlFor="feather-slider" className="font-semibold text-slate-800">
                  Edge softness
                </label>
                <span className="font-mono text-[12px] text-slate-500 tabular-nums">
                  {feather}
                </span>
              </div>
              <input
                id="feather-slider"
                type="range"
                min={0}
                max={32}
                value={feather}
                onChange={(e) => handleFeatherChange(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
              <div>
                <p className="text-[13px] font-semibold text-slate-800">Remove inner gaps</p>
                <p className="text-[12px] text-slate-500">
                  Cuts matching holes inside frames or handles
                </p>
              </div>
              <input
                type="checkbox"
                checked={removeInterior}
                onChange={handleInteriorToggle}
                className="h-5 w-5 cursor-pointer rounded accent-slate-900"
              />
            </label>

            {hasBrushEdits && (
              <p className="text-[12px] text-slate-500">
                Manual brush edits active. Moving Sensitivity resets the mask.
              </p>
            )}
          </div>

          <hr className="border-slate-900/[0.06]" />

          {/* Background Preview Swatches */}
          <div>
            <p className="mb-2.5 text-[13px] font-semibold text-slate-800">Backdrop</p>
            <div className="flex flex-wrap items-center gap-2.5">
              {BG_SWATCHES.map((swatch) => {
                const selected = bgSwatch === swatch.value;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => setBgSwatch(swatch.value)}
                    aria-label={`${swatch.label} backdrop`}
                    title={swatch.label}
                    className={`h-9 w-9 cursor-pointer rounded-full border transition-transform hover:scale-105 ${
                      swatch.value === 'transparent' ? 'checkerboard-light' : ''
                    } ${
                      selected
                        ? 'scale-105 border-slate-900 ring-2 ring-slate-900/20'
                        : 'border-slate-900/15'
                    }`}
                    style={
                      swatch.value !== 'transparent'
                        ? { backgroundColor: swatch.value }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
