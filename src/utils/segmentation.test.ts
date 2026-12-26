import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAlphaMask,
  applyBrushStroke,
  colorDistance,
  computeAlphaMask,
  computeTransparencyStats,
  sampleBorderColor,
} from './segmentation';
import { formatDuration, formatFileSize } from './storage';

function makeImage(
  width: number,
  height: number,
  bg: [number, number, number],
  draw?: (set: (x: number, y: number, r: number, g: number, b: number, a?: number) => void) => void
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    data[idx] = bg[0];
    data[idx + 1] = bg[1];
    data[idx + 2] = bg[2];
    data[idx + 3] = 255;
  }
  const set = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
    const idx = (y * width + x) * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = a;
  };
  draw?.(set);
  return data;
}

test('colorDistance returns 0 for identical colors and higher values for distinct hues', () => {
  assert.equal(colorDistance(240, 240, 240, 240, 240, 240), 0);
  const close = colorDistance(240, 240, 240, 232, 235, 238);
  const far = colorDistance(240, 240, 240, 25, 90, 210);
  assert.ok(close < 25);
  assert.ok(far > 300);
});

test('sampleBorderColor ignores isolated outlier pixels using median', () => {
  const img = makeImage(20, 20, [238, 240, 244], (set) => {
    set(0, 0, 10, 10, 10);
    set(19, 0, 255, 0, 0);
  });
  const sampled = sampleBorderColor(img, 20, 20);
  assert.deepEqual(sampled, { r: 238, g: 240, b: 244 });
});

test('computeAlphaMask removes border backdrop while keeping enclosed matching interior', () => {
  const img = makeImage(12, 12, [240, 242, 245], (set) => {
    // Draw a solid blue ring enclosing a background-colored center hole.
    for (let y = 3; y <= 8; y++) {
      for (let x = 3; x <= 8; x++) {
        const isRingBorder = x === 3 || x === 8 || y === 3 || y === 8;
        if (isRingBorder) {
          set(x, y, 30, 80, 220);
        }
      }
    }
  });

  const maskConnected = computeAlphaMask(img, 12, 12, {
    tolerance: 24,
    feather: 0,
    removeInterior: false,
  });

  // Outer corner is removed
  assert.equal(maskConnected[0], 0);
  // Blue ring pixel is preserved
  assert.equal(maskConnected[3 * 12 + 3], 255);
  // Enclosed center pixel stays opaque when removeInterior is false
  assert.equal(maskConnected[5 * 12 + 5], 255);

  const maskInterior = computeAlphaMask(img, 12, 12, {
    tolerance: 24,
    feather: 0,
    removeInterior: true,
  });
  // Enclosed center pixel is removed when removeInterior is true
  assert.equal(maskInterior[5 * 12 + 5], 0);
});

test('applyBrushStroke erases and restores targeted alpha regions', () => {
  const mask = new Uint8ClampedArray(10 * 10).fill(255);
  applyBrushStroke(mask, 10, 10, 5, 5, 2, 'erase');
  assert.equal(mask[5 * 10 + 5], 0);
  assert.equal(mask[0], 255);

  applyBrushStroke(mask, 10, 10, 5, 5, 2, 'restore');
  assert.equal(mask[5 * 10 + 5], 255);
});

test('applyAlphaMask and computeTransparencyStats compute accurate coverage', () => {
  const img = makeImage(4, 4, [245, 245, 245], (set) => {
    for (let y = 1; y <= 2; y++) {
      for (let x = 1; x <= 2; x++) {
        set(x, y, 20, 60, 200);
      }
    }
  });
  const mask = computeAlphaMask(img, 4, 4, {
    tolerance: 24,
    feather: 0,
    removeInterior: false,
  });
  const out = applyAlphaMask(img, mask, 4, 4);
  const stats = computeTransparencyStats(out, 4, 4);

  assert.equal(stats.width, 4);
  assert.equal(stats.height, 4);
  assert.equal(stats.transparentPercent, 75);
  assert.equal(stats.subjectPercent, 25);
});

test('formatting helpers return readable units', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(0), '0:00');
});
