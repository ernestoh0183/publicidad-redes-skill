import fs from 'node:fs';
import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Decodes an 8-bit (or 16-bit downsampled) PNG buffer/file into raw RGBA pixels.
 * Zero external dependencies — uses built-in node:zlib.
 */
export function decodePng(filePathOrBuffer) {
  const buf = Buffer.isBuffer(filePathOrBuffer)
    ? filePathOrBuffer
    : fs.readFileSync(filePathOrBuffer);

  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Archivo no es un PNG válido (firma incorrecta).');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) break;
    const data = buf.subarray(dataStart, dataEnd);

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (width <= 0 || height <= 0) {
    throw new Error('IHDR PNG inválido.');
  }
  if (interlace !== 0) {
    throw new Error('PNG entrelazado (Adam7) no soportado; exporte sin entrelazado.');
  }
  if (bitDepth !== 8 && bitDepth !== 16) {
    throw new Error(`Profundidad de bits PNG no soportada: ${bitDepth} (se requiere 8 o 16 bits).`);
  }

  const channelsMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const channels = channelsMap[colorType];
  if (!channels) {
    throw new Error(`Tipo de color PNG no soportado: ${colorType}`);
  }

  const bytesPerChannel = bitDepth === 16 ? 2 : 1;
  const bpp = channels * bytesPerChannel;
  const stride = width * bpp;
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const raw = new Uint8Array(height * stride);

  let srcPos = 0;
  for (let y = 0; y < height; y++) {
    const filterType = inflated[srcPos++];
    const rowStart = y * stride;
    const prevRowStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const val = inflated[srcPos++];
      const a = x >= bpp ? raw[rowStart + x - bpp] : 0;
      const b = y > 0 ? raw[prevRowStart + x] : 0;
      const c = y > 0 && x >= bpp ? raw[prevRowStart + x - bpp] : 0;

      let recon = val;
      if (filterType === 1) {
        recon = (val + a) & 0xff;
      } else if (filterType === 2) {
        recon = (val + b) & 0xff;
      } else if (filterType === 3) {
        recon = (val + ((a + b) >> 1)) & 0xff;
      } else if (filterType === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        recon = (val + pr) & 0xff;
      }
      raw[rowStart + x] = recon;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  const step = bytesPerChannel;

  for (let y = 0; y < height; y++) {
    const rowBase = y * stride;
    for (let x = 0; x < width; x++) {
      const dstIdx = (y * width + x) * 4;
      const srcIdx = rowBase + x * bpp;
      if (colorType === 6) {
        rgba[dstIdx] = raw[srcIdx];
        rgba[dstIdx + 1] = raw[srcIdx + step];
        rgba[dstIdx + 2] = raw[srcIdx + step * 2];
        rgba[dstIdx + 3] = raw[srcIdx + step * 3];
      } else if (colorType === 2) {
        rgba[dstIdx] = raw[srcIdx];
        rgba[dstIdx + 1] = raw[srcIdx + step];
        rgba[dstIdx + 2] = raw[srcIdx + step * 2];
        rgba[dstIdx + 3] = 255;
      } else if (colorType === 0) {
        const g = raw[srcIdx];
        rgba[dstIdx] = g;
        rgba[dstIdx + 1] = g;
        rgba[dstIdx + 2] = g;
        rgba[dstIdx + 3] = 255;
      } else if (colorType === 4) {
        const g = raw[srcIdx];
        rgba[dstIdx] = g;
        rgba[dstIdx + 1] = g;
        rgba[dstIdx + 2] = g;
        rgba[dstIdx + 3] = raw[srcIdx + step];
      } else if (colorType === 3) {
        const idx = raw[srcIdx];
        if (palette && idx * 3 + 2 < palette.length) {
          rgba[dstIdx] = palette[idx * 3];
          rgba[dstIdx + 1] = palette[idx * 3 + 1];
          rgba[dstIdx + 2] = palette[idx * 3 + 2];
          rgba[dstIdx + 3] = trns && idx < trns.length ? trns[idx] : 255;
        }
      }
    }
  }

  return { width, height, rgba, byteLength: buf.length };
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgb(hex) {
  const clean = String(hex).trim().replace(/^#/, '');
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (clean.length >= 6) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

export function rgbToHex({ r, g, b }) {
  const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function parseCssColor(colorStr) {
  if (!colorStr) return null;
  const s = String(colorStr).trim().toLowerCase();
  if (s === 'none' || s === 'transparent') return null;
  if (s.startsWith('#')) {
    const rgb = hexToRgb(s);
    if (!rgb) return null;
    const alpha = s.length === 9 ? parseInt(s.slice(7, 9), 16) / 255 : 1;
    return { ...rgb, a: alpha };
  }
  const m = s.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/);
  if (m) {
    return {
      r: clamp(Number(m[1]), 0, 255),
      g: clamp(Number(m[2]), 0, 255),
      b: clamp(Number(m[3]), 0, 255),
      a: m[4] !== undefined ? clamp(Number(m[4]), 0, 1) : 1,
    };
  }
  const named = {
    black: { r: 0, g: 0, b: 0, a: 1 },
    white: { r: 255, g: 255, b: 255, a: 1 },
    red: { r: 255, g: 0, b: 0, a: 1 },
    blue: { r: 0, g: 0, b: 255, a: 1 },
    green: { r: 0, g: 128, b: 0, a: 1 },
    yellow: { r: 255, g: 255, b: 0, a: 1 },
  };
  return named[s] ?? null;
}

export function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return { h: (h + 360) % 360, s, l };
}

export function hslToRgb({ h, s, l }) {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 1);
  const ln = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0, gp = 0, bp = 0;
  if (hn < 60) { rp = c; gp = x; }
  else if (hn < 120) { rp = x; gp = c; }
  else if (hn < 180) { gp = c; bp = x; }
  else if (hn < 240) { gp = x; bp = c; }
  else if (hn < 300) { rp = x; bp = c; }
  else { rp = c; bp = x; }
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function relativeLuminance({ r, g, b }) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function wcagContrast(rgb1, rgb2) {
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function rgbToLab({ r, g, b }) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const rl = lin(r), gl = lin(g), bl = lin(b);
  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.00000;
  const z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function deltaE76(rgb1, rgb2) {
  const lab1 = rgbToLab(rgb1);
  const lab2 = rgbToLab(rgb2);
  return Math.sqrt(
    (lab1.L - lab2.L) ** 2 +
    (lab1.a - lab2.a) ** 2 +
    (lab1.b - lab2.b) ** 2
  );
}

/**
 * Deterministic color quantization + k-means clustering (zero Math.random).
 */
export function extractDominantColors(rgba, width, height, { k = 6, excludeTransparent = true } = {}) {
  const totalPixels = width * height;
  const stride = Math.max(1, Math.floor(Math.sqrt(totalPixels / 15000)));
  const buckets = new Map();

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const i = (y * width + x) * 4;
      const a = rgba[i + 3];
      if (excludeTransparent && a < 128) continue;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      // Quantize to 5-bit per channel for deterministic seeding
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      const entry = buckets.get(key) || { rSum: 0, gSum: 0, bSum: 0, count: 0 };
      entry.rSum += r;
      entry.gSum += g;
      entry.bSum += b;
      entry.count += 1;
      buckets.set(key, entry);
    }
  }

  const samples = [...buckets.values()].map((e) => ({
    r: e.rSum / e.count,
    g: e.gSum / e.count,
    b: e.bSum / e.count,
    weight: e.count,
  }));

  if (samples.length === 0) return [];
  samples.sort((a, b) => b.weight - a.weight);

  // Deterministic farthest-point seeding from top weighted buckets
  const centroids = [{ r: samples[0].r, g: samples[0].g, b: samples[0].b }];
  while (centroids.length < Math.min(k, samples.length)) {
    let bestSample = null;
    let bestScore = -1;
    for (let i = 0; i < Math.min(samples.length, 160); i++) {
      const s = samples[i];
      let minDist = Infinity;
      for (const c of centroids) {
        const d = (s.r - c.r) ** 2 + (s.g - c.g) ** 2 + (s.b - c.b) ** 2;
        if (d < minDist) minDist = d;
      }
      const score = minDist * Math.sqrt(s.weight);
      if (score > bestScore) {
        bestScore = score;
        bestSample = s;
      }
    }
    if (!bestSample) break;
    centroids.push({ r: bestSample.r, g: bestSample.g, b: bestSample.b });
  }

  // 8 deterministic k-means iterations
  const weights = new Array(centroids.length).fill(0);
  for (let iter = 0; iter < 8; iter++) {
    const acc = centroids.map(() => ({ r: 0, g: 0, b: 0, w: 0 }));
    for (const s of samples) {
      let bestIdx = 0;
      let bestD = Infinity;
      for (let ci = 0; ci < centroids.length; ci++) {
        const c = centroids[ci];
        const d = (s.r - c.r) ** 2 + (s.g - c.g) ** 2 + (s.b - c.b) ** 2;
        if (d < bestD) {
          bestD = d;
          bestIdx = ci;
        }
      }
      acc[bestIdx].r += s.r * s.weight;
      acc[bestIdx].g += s.g * s.weight;
      acc[bestIdx].b += s.b * s.weight;
      acc[bestIdx].w += s.weight;
    }
    for (let ci = 0; ci < centroids.length; ci++) {
      if (acc[ci].w > 0) {
        centroids[ci] = {
          r: acc[ci].r / acc[ci].w,
          g: acc[ci].g / acc[ci].w,
          b: acc[ci].b / acc[ci].w,
        };
      }
      weights[ci] = acc[ci].w;
    }
  }

  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  return centroids
    .map((c, idx) => {
      const rgb = { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) };
      return {
        hex: rgbToHex(rgb),
        rgb,
        hsl: rgbToHsl(rgb),
        pct: Number(((weights[idx] / totalW) * 100).toFixed(2)),
      };
    })
    .filter((c) => c.pct > 0)
    .sort((a, b) => b.pct - a.pct);
}

/**
 * Computes Sobel edge density, negative space ratio, high-saturation percentage,
 * safe-zone edge activity, and luminance dynamic range from decoded PNG.
 */
export function analyzeImageMetrics(png, safeZone, forbiddenRects = []) {
  const { width, height, rgba } = png;
  const targetW = Math.min(width, 360);
  const scale = targetW / width;
  const targetH = Math.max(16, Math.round(height * scale));
  const gray = new Float32Array(targetW * targetH);
  const lumList = [];

  let satCount = 0;
  let totalSampled = 0;

  for (let ty = 0; ty < targetH; ty++) {
    const sy = Math.min(height - 1, Math.floor((ty + 0.5) / scale));
    for (let tx = 0; tx < targetW; tx++) {
      const sx = Math.min(width - 1, Math.floor((tx + 0.5) / scale));
      const i = (sy * width + sx) * 4;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const yVal = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      gray[ty * targetW + tx] = yVal;
      lumList.push(yVal / 255);

      const { s, l } = rgbToHsl({ r, g, b });
      if (s >= 0.58 && l >= 0.26 && l <= 0.82) satCount++;
      totalSampled++;
    }
  }

  const edgeMask = new Uint8Array(targetW * targetH);
  let edgePixels = 0;
  let interiorPixels = 0;
  let unsafeEdgePixels = 0;
  let unsafeTotalPixels = 0;

  const sz = safeZone || { top: 0, bottom: 0, left: 0, right: 0 };
  const sTop = Math.round(sz.top * scale);
  const sBottom = Math.round((height - sz.bottom) * scale);
  const sLeft = Math.round(sz.left * scale);
  const sRight = Math.round((width - sz.right) * scale);
  const sForbidden = (forbiddenRects || []).map((fr) => ({
    x0: Math.round(fr.x * scale),
    y0: Math.round(fr.y * scale),
    x1: Math.round((fr.x + fr.width) * scale),
    y1: Math.round((fr.y + fr.height) * scale),
  }));

  for (let y = 1; y < targetH - 1; y++) {
    for (let x = 1; x < targetW - 1; x++) {
      const idx = y * targetW + x;
      const tl = gray[(y - 1) * targetW + (x - 1)];
      const tc = gray[(y - 1) * targetW + x];
      const tr = gray[(y - 1) * targetW + (x + 1)];
      const ml = gray[y * targetW + (x - 1)];
      const mr = gray[y * targetW + (x + 1)];
      const bl = gray[(y + 1) * targetW + (x - 1)];
      const bc = gray[(y + 1) * targetW + x];
      const br = gray[(y + 1) * targetW + (x + 1)];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.sqrt(gx * gx + gy * gy) / 4; // normalized ~0..255

      const isEdge = mag > 18 ? 1 : 0;
      edgeMask[idx] = isEdge;
      edgePixels += isEdge;
      interiorPixels++;

      const inMargin = y < sTop || y > sBottom || x < sLeft || x > sRight;
      const inRect = sForbidden.some((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
      if (inMargin || inRect) {
        unsafeEdgePixels += isEdge;
        unsafeTotalPixels++;
      }
    }
  }

  // Grid-based negative space ratio (16x16 grid cells)
  const gridCols = 16;
  const gridRows = Math.max(16, Math.round((16 * targetH) / targetW));
  let calmCells = 0;
  let totalCells = 0;

  for (let gy = 0; gy < gridRows; gy++) {
    const y0 = Math.floor((gy * targetH) / gridRows);
    const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * targetH) / gridRows));
    for (let gx = 0; gx < gridCols; gx++) {
      const x0 = Math.floor((gx * targetW) / gridCols);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * targetW) / gridCols));
      let sum = 0, sumSq = 0, eSum = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const val = gray[y * targetW + x];
          sum += val;
          sumSq += val * val;
          eSum += edgeMask[y * targetW + x];
          n++;
        }
      }
      if (n > 0) {
        const mean = sum / n;
        const variance = Math.max(0, sumSq / n - mean * mean);
        const stdDev = Math.sqrt(variance);
        const cellEdgePct = (eSum / n) * 100;
        if (stdDev < 18 && cellEdgePct < 10) calmCells++;
        totalCells++;
      }
    }
  }

  lumList.sort((a, b) => a - b);
  const p01 = lumList[Math.floor(lumList.length * 0.01)] ?? 0;
  const p99 = lumList[Math.floor(lumList.length * 0.99)] ?? 1;

  return {
    edgeDensityPct: Number(((edgePixels / Math.max(1, interiorPixels)) * 100).toFixed(2)),
    negativeSpacePct: Number(((calmCells / Math.max(1, totalCells)) * 100).toFixed(2)),
    highSaturationPct: Number(((satCount / Math.max(1, totalSampled)) * 100).toFixed(2)),
    unsafeZoneEdgeDensityPct: unsafeTotalPixels > 0
      ? Number(((unsafeEdgePixels / unsafeTotalPixels) * 100).toFixed(2))
      : 0,
    dynamicRange: Number((p99 - p01).toFixed(3)),
    dominantColors: extractDominantColors(rgba, width, height, { k: 6, excludeTransparent: false }),
  };
}

/**
 * Measures real WCAG contrast between a foreground RGB color and the actual rendered
 * pixels behind a bounding box (excluding pixels close to fgRgb itself).
 */
export function sampleRegionBackgroundContrast(png, rect, fgRgb, { bgHintRgb = null } = {}) {
  const { width, height, rgba } = png;
  const pad = 6;
  const x0 = clamp(Math.floor(rect.x) - pad, 0, width - 1);
  const y0 = clamp(Math.floor(rect.y) - pad, 0, height - 1);
  const x1 = clamp(Math.ceil(rect.x + rect.width) + pad, 1, width);
  const y1 = clamp(Math.ceil(rect.y + rect.height) + pad, 1, height);

  const area = (x1 - x0) * (y1 - y0);
  const stride = Math.max(1, Math.floor(Math.sqrt(area / 2500)));
  const bgSamples = [];
  const haloSamples = [];
  let totalSampled = 0;

  for (let y = y0; y < y1; y += stride) {
    for (let x = x0; x < x1; x += stride) {
      const i = (y * width + x) * 4;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const lum = relativeLuminance({ r, g, b });
      const insideRect = x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
      totalSampled++;
      if (!insideRect) {
        haloSamples.push({ r, g, b, lum });
      }
      const distToFg = Math.sqrt((r - fgRgb.r) ** 2 + (g - fgRgb.g) ** 2 + (b - fgRgb.b) ** 2);
      // Exclude glyph stroke/anti-aliasing pixels close to foreground color
      if (distToFg >= 42) {
        bgSamples.push({ r, g, b, lum });
      }
    }
  }

  // Guard against white-on-white / invisible-text blind spot where tiny border specks dominate bgSamples
  const effectiveSamples =
    bgSamples.length >= totalSampled * 0.35
      ? bgSamples
      : (haloSamples.length > 0 ? haloSamples : [{ ...fgRgb, lum: relativeLuminance(fgRgb) }]);

  if (effectiveSamples.length === 0) {
    if (bgHintRgb) {
      return {
        ratio: Number(wcagContrast(fgRgb, bgHintRgb).toFixed(2)),
        bgHex: rgbToHex(bgHintRgb),
        sampledPixels: 0,
      };
    }
    return { ratio: 1, bgHex: rgbToHex(fgRgb), sampledPixels: 0 };
  }

  effectiveSamples.sort((a, b) => a.lum - b.lum);
  const fgLum = relativeLuminance(fgRgb);
  // Evaluate conservative 25th/75th worst-case pixel toward fgLum as well as median
  const median = effectiveSamples[Math.floor(effectiveSamples.length * 0.5)];
  const conservative = fgLum > median.lum
    ? effectiveSamples[Math.floor(effectiveSamples.length * 0.80)] // brightest part of dark bg
    : effectiveSamples[Math.floor(effectiveSamples.length * 0.20)]; // darkest part of light bg

  const ratioMedian = wcagContrast(fgRgb, median);
  const ratioConservative = wcagContrast(fgRgb, conservative);
  const effectiveRatio = Math.min(ratioMedian, (ratioMedian + ratioConservative) / 2);

  return {
    ratio: Number(effectiveRatio.toFixed(2)),
    ratioMedian: Number(ratioMedian.toFixed(2)),
    bgHex: rgbToHex(median),
    sampledPixels: effectiveSamples.length,
  };
}