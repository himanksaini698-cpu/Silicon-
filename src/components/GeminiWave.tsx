import React, { useEffect, useRef } from 'react';

interface GeminiWaveProps {
  className?: string;
  height?: number;
  /** Gently boosts amplitude while processing media. */
  active?: boolean;
}

interface WaveLayer {
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  lineWidth: number;
  alpha: number;
  stops: [string, string, string];
}

const WAVE_LAYERS: WaveLayer[] = [
  {
    amp: 0.34,
    freq: 1.85,
    speed: 1.15,
    phase: 0.0,
    lineWidth: 2.6,
    alpha: 0.85,
    stops: ['#06b6d4', '#3b82f6', '#8b5cf6'],
  },
  {
    amp: 0.28,
    freq: 2.35,
    speed: -0.95,
    phase: 1.4,
    lineWidth: 2.2,
    alpha: 0.78,
    stops: ['#84cc16', '#06b6d4', '#ec4899'],
  },
  {
    amp: 0.22,
    freq: 2.9,
    speed: 1.45,
    phase: 2.8,
    lineWidth: 2.0,
    alpha: 0.72,
    stops: ['#ec4899', '#8b5cf6', '#3b82f6'],
  },
  {
    amp: 0.16,
    freq: 1.45,
    speed: -0.75,
    phase: 4.1,
    lineWidth: 1.6,
    alpha: 0.52,
    stops: ['#22d3ee', '#a3e635', '#7c3aed'],
  },
];

/**
 * Multi-color animated sine-wave / audio-ribbon visualizer rendered on HTML5 Canvas
 * with crisp DPR scaling and smooth tapered edges.
 */
export const GeminiWave: React.FC<GeminiWaveProps> = ({
  className = '',
  height = 148,
  active = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let startTime = performance.now();
    let width = 0;
    let h = height;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(240, Math.floor(rect.width));
      h = height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const drawFrame = (now: number) => {
      const elapsed = prefersReducedMotion ? 1.2 : (now - startTime) * 0.001;
      const ampBoost = activeRef.current ? 1.25 : 1.0;

      ctx.clearRect(0, 0, width, h);
      const midY = h * 0.5;
      const steps = Math.min(180, Math.max(90, Math.floor(width / 4)));

      // Draw translucent glowing ribbons first.
      WAVE_LAYERS.forEach((layer, layerIdx) => {
        const grad = ctx.createLinearGradient(0, 0, width, 0);
        grad.addColorStop(0, `${layer.stops[0]}00`);
        grad.addColorStop(0.18, layer.stops[0]);
        grad.addColorStop(0.5, layer.stops[1]);
        grad.addColorStop(0.82, layer.stops[2]);
        grad.addColorStop(1, `${layer.stops[2]}00`);

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = t * width;
          // Smooth bell-curve window tapers wave gently to zero at both edges.
          const envelope = Math.pow(Math.sin(t * Math.PI), 1.45);
          const harmonic =
            Math.sin(t * Math.PI * 2 * layer.freq + elapsed * layer.speed + layer.phase) * 0.72 +
            Math.sin(t * Math.PI * 2 * (layer.freq * 0.55) - elapsed * (layer.speed * 0.6) + layer.phase) * 0.28;
          const y = midY + harmonic * h * layer.amp * ampBoost * envelope;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        // Soft ribbon glow pass
        if (layerIdx < 2) {
          ctx.save();
          ctx.strokeStyle = grad;
          ctx.lineWidth = layer.lineWidth * 5.2;
          ctx.globalAlpha = 0.14;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }

        // Crisp foreground stroke
        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = layer.lineWidth;
        ctx.globalAlpha = layer.alpha;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      });

      // Subtle glowing center ribbon fill bridging top & bottom sine waves.
      ctx.save();
      const fillGrad = ctx.createLinearGradient(0, 0, width, 0);
      fillGrad.addColorStop(0, 'rgba(6, 182, 212, 0)');
      fillGrad.addColorStop(0.25, 'rgba(59, 130, 246, 0.1)');
      fillGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.14)');
      fillGrad.addColorStop(0.75, 'rgba(236, 72, 153, 0.1)');
      fillGrad.addColorStop(1, 'rgba(132, 204, 22, 0)');
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * width;
        const env = Math.pow(Math.sin(t * Math.PI), 1.45);
        const yTop = midY + Math.sin(t * Math.PI * 3.7 + elapsed * 1.15) * h * 0.28 * ampBoost * env;
        if (i === 0) ctx.moveTo(x, yTop);
        else ctx.lineTo(x, yTop);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const x = t * width;
        const env = Math.pow(Math.sin(t * Math.PI), 1.45);
        const yBot = midY + Math.sin(t * Math.PI * 4.7 - elapsed * 0.95 + 1.4) * h * 0.24 * ampBoost * env;
        ctx.lineTo(x, yBot);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [height]);

  return (
    <div className={`w-full select-none ${className}`} data-testid="gemini-wave-visualizer">
      <canvas ref={canvasRef} className="block w-full" aria-hidden="true" />
    </div>
  );
};
