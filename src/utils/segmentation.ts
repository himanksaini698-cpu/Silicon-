export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface SegmentationOptions {
  /** Perceptual distance threshold (5 - 120, default 34). */
  tolerance: number;
  /** Soft edge ramp width in perceptual distance (0 - 40, default 14). */
  feather: number;
  /** When true, also removes interior pockets matching the backdrop (e.g. gaps in headphones or spokes). */
  removeInterior: boolean;
  /** Optional override for background key color. If omitted, sampled from borders. */
  keyColor?: RgbColor;
}

export interface TransparencyStats {
  width: number;
  height: number;
  transparentPercent: number;
  subjectPercent: number;
}

/**
 * Weighted perceptual RGB distance ("redmean" approximation).
 * Range is roughly 0 (identical) to ~765 (black vs white).
 */
export function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db
  );
}

/**
 * Estimates the dominant background color by taking a median over border pixels.
 * Sampling borders robustly avoids being skewed by foreground subjects touching one side.
 */
export function sampleBorderColor(
  data: Uint8ClampedArray,
  width: number,
  height: number
): RgbColor {
  if (width <= 0 || height <= 0) {
    return { r: 255, g: 255, b: 255 };
  }

  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];

  const stepX = Math.max(1, Math.floor(width / 48));
  const stepY = Math.max(1, Math.floor(height / 48));

  const pushPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] < 16) return;
    rs.push(data[idx]);
    gs.push(data[idx + 1]);
    bs.push(data[idx + 2]);
  };

  for (let x = 0; x < width; x += stepX) {
    pushPixel(x, 0);
    if (height > 1) pushPixel(x, height - 1);
  }
  for (let y = stepY; y < height - 1; y += stepY) {
    pushPixel(0, y);
    if (width > 1) pushPixel(width - 1, y);
  }

  if (rs.length === 0) {
    return { r: 255, g: 255, b: 255 };
  }

  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = Math.floor(rs.length / 2);

  return { r: rs[mid], g: gs[mid], b: bs[mid] };
}

/**
 * Computes a per-pixel alpha mask (0 = transparent background, 255 = opaque foreground)
 * using border-seeded flood-fill against the dominant border color with soft edge feathering.
 */
export function computeAlphaMask(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: SegmentationOptions
): Uint8ClampedArray {
  const total = width * height;
  const alpha = new Uint8ClampedArray(total);
  alpha.fill(255);

  if (total === 0) return alpha;

  const bg = options.keyColor ?? sampleBorderColor(data, width, height);
  // Scale tolerance into redmean distance range.
  const hardDist = Math.max(4, options.tolerance * 2.15);
  const softSpan = Math.max(1, options.feather * 2.15);
  const maxFloodDist = hardDist + softSpan;
  const localStepLimit = Math.max(22, hardDist * 0.85);

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number, prevR: number, prevG: number, prevB: number, isSeed: boolean) => {
    const p = y * width + x;
    if (visited[p]) return;
    const idx = p * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];

    if (a < 16) {
      visited[p] = 1;
      alpha[p] = 0;
      queue[tail++] = p;
      return;
    }

    const distBg = colorDistance(r, g, b, bg.r, bg.g, bg.b);
    if (distBg > maxFloodDist) return;

    if (!isSeed) {
      const distLocal = colorDistance(r, g, b, prevR, prevG, prevB);
      if (distLocal > localStepLimit) return;
    }

    visited[p] = 1;
    if (distBg <= hardDist) {
      alpha[p] = 0;
    } else {
      const t = (distBg - hardDist) / softSpan;
      alpha[p] = Math.round(Math.min(1, Math.max(0, t)) * 255);
    }

    // Only propagate through mostly-background pixels to prevent leaking across thin outlines.
    if (distBg <= hardDist + softSpan * 0.55) {
      queue[tail++] = p;
    }
  };

  // Seed flood-fill from all 4 image edges.
  for (let x = 0; x < width; x++) {
    enqueue(x, 0, bg.r, bg.g, bg.b, true);
    if (height > 1) enqueue(x, height - 1, bg.r, bg.g, bg.b, true);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(0, y, bg.r, bg.g, bg.b, true);
    if (width > 1) enqueue(width - 1, y, bg.r, bg.g, bg.b, true);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    const idx = p * 4;
    const pr = data[idx];
    const pg = data[idx + 1];
    const pb = data[idx + 2];

    if (x > 0) enqueue(x - 1, y, pr, pg, pb, false);
    if (x + 1 < width) enqueue(x + 1, y, pr, pg, pb, false);
    if (y > 0) enqueue(x, y - 1, pr, pg, pb, false);
    if (y + 1 < height) enqueue(x, y + 1, pr, pg, pb, false);
  }

  // Optional interior pocket removal (cuts holes inside arches, handles, or between straps).
  if (options.removeInterior) {
    for (let p = 0; p < total; p++) {
      if (alpha[p] === 0) continue;
      const idx = p * 4;
      const distBg = colorDistance(data[idx], data[idx + 1], data[idx + 2], bg.r, bg.g, bg.b);
      if (distBg <= hardDist * 0.92) {
        alpha[p] = 0;
      } else if (distBg <= hardDist * 0.92 + softSpan * 0.7) {
        const t = (distBg - hardDist * 0.92) / (softSpan * 0.7);
        alpha[p] = Math.min(alpha[p], Math.round(Math.min(1, Math.max(0, t)) * 255));
      }
    }
  }

  // Smooth one-pass anti-aliasing along boundary pixels when feather > 0.
  if (options.feather > 0 && width > 2 && height > 2) {
    const smoothed = new Uint8ClampedArray(alpha);
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const p = row + x;
        const c = alpha[p];
        const n = alpha[p - width];
        const s = alpha[p + width];
        const w = alpha[p - 1];
        const e = alpha[p + 1];

        const minNeighbor = Math.min(n, s, w, e);
        const maxNeighbor = Math.max(n, s, w, e);
        if (minNeighbor !== maxNeighbor) {
          smoothed[p] = Math.round((c * 2 + n + s + w + e) / 6);
        }
      }
    }
    return smoothed;
  }

  return alpha;
}

/**
 * Applies an alpha mask onto a copy of RGBA pixel data with light edge decontamination
 * to suppress pale halos along anti-aliased silhouettes.
 */
export function applyAlphaMask(
  sourceData: Uint8ClampedArray,
  alphaMask: Uint8ClampedArray,
  width: number,
  height: number,
  bgColor?: RgbColor
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(sourceData.length);
  const bg = bgColor ?? sampleBorderColor(sourceData, width, height);
  const total = width * height;

  for (let p = 0; p < total; p++) {
    const idx = p * 4;
    const origA = sourceData[idx + 3];
    const maskA = alphaMask[p];
    const finalA = Math.round((origA * maskA) / 255);

    if (finalA === 0) {
      out[idx] = 0;
      out[idx + 1] = 0;
      out[idx + 2] = 0;
      out[idx + 3] = 0;
      continue;
    }

    let r = sourceData[idx];
    let g = sourceData[idx + 1];
    let b = sourceData[idx + 2];

    // Gentle color decontamination on semi-transparent boundary pixels.
    if (maskA > 0 && maskA < 235) {
      const aNorm = Math.max(0.25, maskA / 255);
      r = Math.min(255, Math.max(0, Math.round((r - bg.r * (1 - aNorm)) / aNorm)));
      g = Math.min(255, Math.max(0, Math.round((g - bg.g * (1 - aNorm)) / aNorm)));
      b = Math.min(255, Math.max(0, Math.round((b - bg.b * (1 - aNorm)) / aNorm)));
    }

    out[idx] = r;
    out[idx + 1] = g;
    out[idx + 2] = b;
    out[idx + 3] = finalA;
  }

  return out;
}

/**
 * Applies a soft circular erase or restore brush directly to an alpha mask.
 */
export function applyBrushStroke(
  alphaMask: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  mode: 'erase' | 'restore'
): void {
  const r = Math.max(1, radius);
  const rSq = r * r;
  const minX = Math.max(0, Math.floor(cx - r));
  const maxX = Math.min(width - 1, Math.ceil(cx + r));
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(height - 1, Math.ceil(cy + r));

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    const row = y * width;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const distSq = dx * dx + dy * dy;
      if (distSq > rSq) continue;

      const distNorm = Math.sqrt(distSq) / r;
      const strength = distNorm < 0.65 ? 1 : 1 - (distNorm - 0.65) / 0.35;
      const p = row + x;
      if (mode === 'erase') {
        alphaMask[p] = Math.min(alphaMask[p], Math.round((1 - strength) * 255));
      } else {
        alphaMask[p] = Math.max(alphaMask[p], Math.round(strength * 255));
      }
    }
  }
}

/**
 * Computes transparent vs. subject pixel coverage for display in the editor.
 */
export function computeTransparencyStats(
  rgbaData: Uint8ClampedArray,
  width: number,
  height: number
): TransparencyStats {
  const total = width * height;
  if (total === 0) {
    return { width: 0, height: 0, transparentPercent: 0, subjectPercent: 0 };
  }

  let transparentPixels = 0;
  for (let p = 0; p < total; p++) {
    if (rgbaData[p * 4 + 3] < 24) {
      transparentPixels++;
    }
  }

  const transparentPercent = Math.round((transparentPixels / total) * 100);
  return {
    width,
    height,
    transparentPercent,
    subjectPercent: Math.max(0, 100 - transparentPercent),
  };
}
