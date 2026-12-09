#!/usr/bin/env node
/**
 * auditar_pieza.mjs (v2.1)
 * Auditor Determinista Poka-Yoke de 100 Puntos para Piezas Publicitarias en Redes Sociales.
 *
 * Modo A (Completo): --image <png> --telemetry <telemetry.json> --formato <id> [--perfil <id>] [--arquetipo <id>] --brand <brand_kit.json>
 * Modo B (Solo PNG/JPG/WebP): --image <imagen> --formato <id> [--perfil <id>] [--arquetipo <id>] --brand <brand_kit.json>
 *
 * Regla de certificación estricta:
 *   - Puntaje === 100 / 100 Y fallos_criticos === 0  -> exit code 0
 *   - Cualquier otro caso                            -> exit code 2 + observaciones_para_corregir[]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  decodePng,
  analyzeImageMetrics,
  sampleRegionBackgroundContrast,
  parseCssColor,
  deltaE76,
  wcagContrast,
  rgbToHex,
  relativeLuminance,
  clamp,
} from './lib/png_analyzer.mjs';
import { ensurePngBuffer } from './lib/rasterize_image.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const profilesPath = path.resolve(__dirname, '../references/PERFILES_SECTOR_Y_FORMATOS.json');

const CRITICAL_ROLES = new Set(['headline', 'subheadline', 'body', 'cta', 'closing', 'logo', 'badge', 'kicker', 'legal', 'offer', 'meta']);
const TEXT_ROLES = new Set(['headline', 'subheadline', 'body', 'cta', 'closing', 'badge', 'kicker', 'legal', 'offer', 'meta']);
const ACTIVE_ROLES = new Set(['headline', 'subheadline', 'body', 'cta', 'closing', 'badge', 'kicker', 'offer', 'meta']);
const NARRATIVE_ROLES = new Set(['headline', 'subheadline', 'kicker', 'body', 'closing', 'meta']);
const TACKY_BORDER_STYLES = new Set(['dashed', 'dotted', 'double', 'groove', 'ridge', 'inset', 'outset']);

function countOpticalFontTiers(sizes, tolerancePx = 2) {
  if (!sizes || sizes.length === 0) return 0;
  const sorted = [...sizes].sort((a, b) => b - a);
  let tiers = 1;
  let tierAnchor = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (tierAnchor - sorted[i] > tolerancePx) {
      tiers++;
      tierAnchor = sorted[i];
    }
  }
  return tiers;
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      args[key] = val;
    }
  }
  return args;
}

/**
 * Exact 2D union area of an array of axis-aligned rectangles { x, y, right, bottom }.
 */
function unionArea(rects) {
  if (rects.length === 0) return 0;
  const xs = [...new Set(rects.flatMap((r) => [r.x, r.right]))].sort((a, b) => a - b);
  const ys = [...new Set(rects.flatMap((r) => [r.y, r.bottom]))].sort((a, b) => a - b);
  let total = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    if (dx <= 0) continue;
    const cx = (xs[i] + xs[i + 1]) / 2;
    for (let j = 0; j < ys.length - 1; j++) {
      const dy = ys[j + 1] - ys[j];
      if (dy <= 0) continue;
      const cy = (ys[j] + ys[j + 1]) / 2;
      if (rects.some((r) => cx >= r.x && cx <= r.right && cy >= r.y && cy <= r.bottom)) {
        total += dx * dy;
      }
    }
  }
  return total;
}

function rectIntersectionArea(a, b) {
  const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y));
  return ix * iy;
}

function rectEdgeDistance(a, b) {
  const dx = Math.max(0, a.x - b.right, b.x - a.right);
  const dy = Math.max(0, a.y - b.bottom, b.y - a.bottom);
  return Math.hypot(dx, dy);
}

function minDeltaEToPalette(rgb, allowedRgbs) {
  let minD = Infinity;
  let closestHex = null;
  for (const item of allowedRgbs) {
    const d = deltaE76(rgb, item.rgb);
    if (d < minD) {
      minD = d;
      closestHex = item.hex;
    }
  }
  return { deltaE: Number(minD.toFixed(2)), closestHex };
}

function sampleLogoPerimeterContrast(png, logoRect) {
  const { width, height, rgba } = png;
  const ring = 14;
  const ox0 = clamp(Math.floor(logoRect.x) - ring, 0, width - 1);
  const oy0 = clamp(Math.floor(logoRect.y) - ring, 0, height - 1);
  const ox1 = clamp(Math.ceil(logoRect.right) + ring, 1, width);
  const oy1 = clamp(Math.ceil(logoRect.bottom) + ring, 1, height);

  const outerPixels = [];
  for (let y = oy0; y < oy1; y += 2) {
    for (let x = ox0; x < ox1; x += 2) {
      const insideLogo = x >= logoRect.x && x <= logoRect.right && y >= logoRect.y && y <= logoRect.bottom;
      if (insideLogo) continue;
      const i = (y * width + x) * 4;
      outerPixels.push({ r: rgba[i], g: rgba[i + 1], b: rgba[i + 2], lum: relativeLuminance({ r: rgba[i], g: rgba[i + 1], b: rgba[i + 2] }) });
    }
  }
  if (outerPixels.length === 0) return { ratio: 1, bgHex: '#000000' };
  outerPixels.sort((a, b) => a.lum - b.lum);
  const bgMedian = outerPixels[Math.floor(outerPixels.length * 0.5)];

  // Sample inside logo rect pixel-by-pixel and measure top 4% most contrasting pixels (actual logo strokes/glyphs)
  const ix0 = clamp(Math.floor(logoRect.x), 0, width - 1);
  const iy0 = clamp(Math.floor(logoRect.y), 0, height - 1);
  const ix1 = clamp(Math.ceil(logoRect.right), 1, width);
  const iy1 = clamp(Math.ceil(logoRect.bottom), 1, height);

  const contrasts = [];
  for (let y = iy0; y < iy1; y++) {
    for (let x = ix0; x < ix1; x++) {
      const i = (y * width + x) * 4;
      const c = wcagContrast({ r: rgba[i], g: rgba[i + 1], b: rgba[i + 2] }, bgMedian);
      contrasts.push(c);
    }
  }
  contrasts.sort((a, b) => b - a);
  const topStroke = contrasts[Math.min(contrasts.length - 1, Math.floor(contrasts.length * 0.04))] || 1;
  return { ratio: Number(topStroke.toFixed(2)), bgHex: rgbToHex(bgMedian) };
}

async function runAudit() {
  const args = parseArgs(process.argv);
  if (!args.image || !args.formato || !args.brand) {
    console.error('Uso: node auditar_pieza.mjs --image <pieza.png|jpg|webp> --formato <id> --brand <brand_kit.json> [--perfil estandar_universal|minimalista_premium|promo_comercial] [--telemetry <telemetry.json>] [--json <reporte.json>]');
    process.exit(1);
  }

  const profiles = JSON.parse(fs.readFileSync(profilesPath, 'utf8'));
  const resolvedFmtId = profiles.formatos[args.formato]
    ? args.formato
    : profiles.alias_formatos?.[args.formato];
  const fmt = resolvedFmtId ? profiles.formatos[resolvedFmtId] : null;
  if (!fmt) {
    throw new Error(`Formato desconocido "${args.formato}". Disponibles: ${Object.keys(profiles.formatos).join(', ')}`);
  }

  const brandKit = JSON.parse(fs.readFileSync(path.resolve(args.brand), 'utf8'));
  const requestedProfile = args.perfil || args.sector || brandKit.profile || brandKit.sector || 'estandar_universal';
  const resolvedProfileId = profiles.perfiles[requestedProfile]
    ? requestedProfile
    : profiles.alias_sectores?.[requestedProfile];
  const sector = resolvedProfileId ? profiles.perfiles[resolvedProfileId] : null;
  if (!sector) {
    throw new Error(`Perfil desconocido "${requestedProfile}". Disponibles: ${Object.keys(profiles.perfiles).join(', ')}`);
  }

  const pngPath = path.resolve(args.image);
  const originalFileBytes = fs.statSync(pngPath).size;
  const pngBuffer = await ensurePngBuffer(pngPath);
  const png = decodePng(pngBuffer);
  const pixelMetrics = analyzeImageMetrics(png, fmt.safeZone, fmt.forbiddenRects || []);

  const telemetryPath = args.telemetry ? path.resolve(args.telemetry) : null;
  const isModeA = Boolean(telemetryPath && fs.existsSync(telemetryPath));
  const telemetry = isModeA ? JSON.parse(fs.readFileSync(telemetryPath, 'utf8')) : null;

  const archetypeId = args.arquetipo || telemetry?.canvas?.archetype || null;
  const archetypeDef = archetypeId ? profiles.arquetipos?.[archetypeId] : null;
  if (archetypeId && !archetypeDef) {
    throw new Error(`Arquetipo desconocido "${archetypeId}". Disponibles: ${Object.keys(profiles.arquetipos || {}).join(', ')}`);
  }

  const allowedRgbs = (brandKit.palette?.allowedHexList || [])
    .map((hex) => ({ hex, rgb: parseCssColor(hex) }))
    .filter((x) => x.rgb);

  const logoRules = { ...(profiles.reglas_logo || {}), ...(brandKit.logo_rules || {}) };

  const checks = [];
  const observations = [];
  const dimScores = isModeA
    ? {
        D1_dimensiones_zonas: { nombre: 'Dimensiones, Zonas Seguras y Sangrado', obtenidos: 0, maximos: 20 },
        D2_linea_grafica: { nombre: 'Línea Gráfica, Ubicación y Peso del Logo', obtenidos: 0, maximos: 20 },
        D3_tipografia_wcag: { nombre: 'Tipografía, Jerarquía y Contraste WCAG Real', obtenidos: 0, maximos: 20 },
        D4_minimalismo: { nombre: 'Minimalismo, Espacio Negativo y Anti-Saturación', obtenidos: 0, maximos: 20 },
        D5_composicion_gestalt: { nombre: 'Buen Gusto Editorial, Gestalt y Cero Botones Falsos', obtenidos: 0, maximos: 20 },
      }
    : {
        B_formato_y_zonas: { nombre: 'Formato y Zonas Seguras (Solo Píxeles)', obtenidos: 0, maximos: 35 },
        B_marca_y_color: { nombre: 'Línea Gráfica y Contención 60-30-10', obtenidos: 0, maximos: 25 },
        B_minimalismo_y_contraste: { nombre: 'Minimalismo, Sobel y Rango Dinámico', obtenidos: 0, maximos: 40 },
      };

  let criticalFailures = 0;

  function record({ id, dimension, name, severity, maxPoints, pass, measured, expected, action }) {
    const pts = pass ? maxPoints : 0;
    dimScores[dimension].obtenidos += pts;
    checks.push({
      id,
      dimension,
      name,
      severity,
      puntos_asignados: pts,
      puntos_maximos: maxPoints,
      pass,
      medido: measured,
      esperado: expected,
    });
    if (!pass) {
      if (severity === 'CRITICA') criticalFailures++;
      observations.push({
        id,
        severidad: severity,
        nombre: name,
        medido: measured,
        esperado: expected,
        accion_correctiva: action,
      });
    }
  }

  console.log(`\n================================================================================`);
  console.log(`🔎 AUDITORÍA DETERMINISTA POKA-YOKE v2.1 (${isModeA ? 'MODO A: PNG + DOM' : 'MODO B: SOLO RASTER'})`);
  console.log(`Imagen: ${pngPath}`);
  console.log(`Formato: ${resolvedFmtId} (${fmt.width}×${fmt.height}) | Perfil: ${resolvedProfileId}${archetypeId ? ` | Arquetipo: ${archetypeId}` : ''}`);
  console.log(`Meta de certificación: 100 / 100 puntos | Fallos críticos permitidos: 0`);
  console.log(`================================================================================\n`);

  if (isModeA) {
    const visibleEls = (telemetry.elements || []).filter((e) => e.visible);
    const criticalEls = visibleEls.filter((e) => CRITICAL_ROLES.has(e.role));
    const textEls = visibleEls.filter((e) => TEXT_ROLES.has(e.role) && e.text.length > 0);
    const activeEls = visibleEls.filter((e) => ACTIVE_ROLES.has(e.role));
    const organicNoLogoActive = Boolean(fmt.allowOrganicNoLogo && telemetry.canvas?.allowNoLogo);

    // --- D1 (4 + 6 + 4 + 3 + 3 = 20 pts) ---
    const dimPass = png.width === fmt.width && png.height === fmt.height;
    record({
      id: 'D1.1',
      dimension: 'D1_dimensiones_zonas',
      name: 'Resolución exacta del formato',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: dimPass,
      measured: `${png.width}×${png.height}`,
      expected: `${fmt.width}×${fmt.height}`,
      action: `Renderizar el lienzo exactamente a ${fmt.width}×${fmt.height}px.`,
    });

    const sz = fmt.safeZone;
    const forbiddenRects = (fmt.forbiddenRects || []).map((fr) => ({
      ...fr,
      right: fr.x + fr.width,
      bottom: fr.y + fr.height,
    }));
    const szViolations = [];
    for (const el of criticalEls) {
      const r = el.rect;
      const breaches = [];
      if (r.y < sz.top) breaches.push(`top=${r.y}<${sz.top}`);
      if (r.bottom > fmt.height - sz.bottom) breaches.push(`bottom=${r.bottom}>${fmt.height - sz.bottom}`);
      if (r.x < sz.left) breaches.push(`left=${r.x}<${sz.left}`);
      if (r.right > fmt.width - sz.right) breaches.push(`right=${r.right}>${fmt.width - sz.right}`);
      for (const fr of forbiddenRects) {
        if (rectIntersectionArea(r, fr) > 0) {
          breaches.push(`invade:${fr.label || 'UI_iconos'}`);
        }
      }
      if (breaches.length > 0) szViolations.push(`${el.role}(${breaches.join(',')})`);
    }
    record({
      id: 'D1.2',
      dimension: 'D1_dimensiones_zonas',
      name: 'Respeto estricto de zonas seguras y columna de iconos UI',
      severity: 'CRITICA',
      maxPoints: 6,
      pass: szViolations.length === 0,
      measured: szViolations.length ? szViolations.join('; ') : '0 invasiones',
      expected: `Dentro de x:[${sz.left},${fmt.width - sz.right}], y:[${sz.top},${fmt.height - sz.bottom}] y fuera de columnas UI`,
      action: `Mover los elementos fuera de zona segura (${szViolations.join(', ')}) hacia la caja útil sin tocar la columna lateral de iconos.`,
    });

    const overflowIssues = [];
    if (telemetry.canvas.scrollWidth > fmt.width) overflowIssues.push(`scrollWidth=${telemetry.canvas.scrollWidth}>${fmt.width}`);
    if (telemetry.canvas.scrollHeight > fmt.height) overflowIssues.push(`scrollHeight=${telemetry.canvas.scrollHeight}>${fmt.height}`);
    for (const el of criticalEls) {
      const r = el.rect;
      if (r.x < 0 || r.y < 0 || r.right > fmt.width || r.bottom > fmt.height) {
        overflowIssues.push(`${el.role} fuera de lienzo`);
      }
    }
    // Full-bleed / sangrado hygiene on hero/bg elements: prevent 2..35px accidental edge slivers
    for (const el of visibleEls.filter((e) => e.role === 'hero' || e.role === 'bg')) {
      const r = el.rect;
      const gaps = [
        ['left', r.x],
        ['top', r.y],
        ['right', fmt.width - r.right],
        ['bottom', fmt.height - r.bottom],
      ];
      for (const [edge, g] of gaps) {
        if (g > 1 && g < 36) {
          overflowIssues.push(`${el.role} sangrado incompleto en borde ${edge} (${g.toFixed(1)}px)`);
        }
      }
    }
    record({
      id: 'D1.3',
      dimension: 'D1_dimensiones_zonas',
      name: 'Cero desbordamiento e higiene de sangrado (Full-Bleed)',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: overflowIssues.length === 0,
      measured: overflowIssues.length ? overflowIssues.join('; ') : 'Sin desbordamiento ni bordes huérfanos',
      expected: `scroll <= ${fmt.width}×${fmt.height} y hero a sangre (<=1px) o enmarcado (>=36px)`,
      action: `Corregir CSS/posicionamiento: ${overflowIssues.join(', ')}.`,
    });

    const gridViolations = [];
    if (fmt.gridCropBox) {
      const gc = fmt.gridCropBox;
      for (const el of criticalEls) {
        if (el.rect.x < gc.left || el.rect.right > fmt.width - gc.right) {
          gridViolations.push(`${el.role}(x:${el.rect.x}..${el.rect.right})`);
        }
      }
    }
    record({
      id: 'D1.4',
      dimension: 'D1_dimensiones_zonas',
      name: 'Seguridad en grilla 3:4 del perfil',
      severity: 'ALTA',
      maxPoints: 3,
      pass: gridViolations.length === 0,
      measured: gridViolations.length ? gridViolations.join('; ') : 'Protegido',
      expected: fmt.gridCropBox ? `x:[${fmt.gridCropBox.left},${fmt.width - fmt.gridCropBox.right}]` : 'No aplica',
      action: `Centrar o aumentar padding lateral para proteger ${gridViolations.join(', ')} del recorte 3:4 en el perfil.`,
    });

    const maxBytes = fmt.maxFileSizeMB * 1024 * 1024;
    const upscaledImgs = visibleEls
      .filter((e) => e.mediaCheck && e.mediaCheck.kind === 'img' && e.mediaCheck.upscaleFactor > 1.5)
      .map((e) => `${e.role}(${e.mediaCheck.upscaleFactor}x)`);
    record({
      id: 'D1.5',
      dimension: 'D1_dimensiones_zonas',
      name: 'Peso de archivo y nitidez raster',
      severity: 'MEDIA',
      maxPoints: 3,
      pass: originalFileBytes <= maxBytes && upscaledImgs.length === 0,
      measured: `${(originalFileBytes / 1024).toFixed(1)} KB, upscaled=${upscaledImgs.length}`,
      expected: `<= ${fmt.maxFileSizeMB} MB, upscale <= 1.5x`,
      action: 'Usar imágenes de mayor resolución nativa o SVG vectoriales y comprimir PNG.',
    });

    // --- D2 (5 + 4 + 4 + 4 + 3 = 20 pts) ---
    const offBrandColors = [];
    for (const cs of telemetry.colorSamples || []) {
      const parsed = parseCssColor(cs.color);
      if (!parsed || parsed.a < 0.15) continue;
      const { deltaE, closestHex } = minDeltaEToPalette(parsed, allowedRgbs);
      if (deltaE > 12) {
        offBrandColors.push(`${cs.source}=${rgbToHex(parsed)}(ΔE=${deltaE} vs ${closestHex})`);
      }
    }
    record({
      id: 'D2.1',
      dimension: 'D2_linea_grafica',
      name: 'Adherencia cromática CIELAB al Brand Kit',
      severity: 'CRITICA',
      maxPoints: 5,
      pass: offBrandColors.length === 0,
      measured: offBrandColors.length ? offBrandColors.join('; ') : '100% dentro de paleta',
      expected: 'ΔE76 <= 12 contra brand_kit.palette.allowedHexList',
      action: `Reemplazar colores fuera de línea gráfica (${offBrandColors.join(', ')}) por tokens de brand_kit.json.`,
    });

    const accentPass = pixelMetrics.highSaturationPct <= sector.maxAccentPct;
    record({
      id: 'D2.2',
      dimension: 'D2_linea_grafica',
      name: 'Contención cromática 60-30-10',
      severity: 'ALTA',
      maxPoints: 4,
      pass: accentPass,
      measured: `${pixelMetrics.highSaturationPct}% píxeles saturados`,
      expected: `<= ${sector.maxAccentPct}%`,
      action: `Reducir superficie de colores muy saturados al ${sector.maxAccentPct}% o menos reservando el acento a un detalle puntual.`,
    });

    const logoEl = visibleEls.find((e) => e.role === 'logo');
    let logoRatioPass = false;
    let logoDetail = 'Sin logotipo visible';
    if (!logoEl && organicNoLogoActive) {
      logoRatioPass = true;
      logoDetail = 'Omitido intencionalmente (Historia/Estado orgánico)';
    } else if (logoEl) {
      const wPct = (logoEl.rect.width / fmt.width) * 100;
      const hPct = (logoEl.rect.height / fmt.height) * 100;
      const areaPct = ((logoEl.rect.width * logoEl.rect.height) / (fmt.width * fmt.height)) * 100;
      const dist = logoEl.mediaCheck ? logoEl.mediaCheck.aspectDistortionPct : 0;
      const minW = logoRules.minWidthPct ?? 8;
      const maxW = logoRules.maxWidthPct ?? 25;
      const maxH = logoRules.maxHeightPct ?? 10;
      const maxArea = logoRules.maxAreaPct ?? 3.5;
      const maxDist = logoRules.maxDistortionPct ?? 2;

      logoRatioPass = wPct >= minW && wPct <= maxW && hPct <= maxH && areaPct <= maxArea && dist <= maxDist;
      logoDetail = `ancho=${wPct.toFixed(1)}%, alto=${hPct.toFixed(1)}%, área=${areaPct.toFixed(2)}%, distorsión=${dist}%`;
    }
    record({
      id: 'D2.3',
      dimension: 'D2_linea_grafica',
      name: 'Presencia, proporción y peso óptico del logotipo',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: logoRatioPass,
      measured: logoDetail,
      expected: organicNoLogoActive
        ? 'Opcional en formato orgánico o dentro de escala óptica'
        : `ancho 8%–${logoRules.maxWidthPct ?? 25}%, alto <= ${logoRules.maxHeightPct ?? 10}%, área <= ${logoRules.maxAreaPct ?? 3.5}%, distorsión <= 2%`,
      action: 'Ajustar tamaño del logotipo [data-role="logo"] sin deformar (ancho 8%–25%, alto <= 10%, área <= 3.5% del lienzo).',
    });

    let logoPlacementPass = false;
    let logoPlacementMsg = 'Sin logotipo';
    if (!logoEl && organicNoLogoActive) {
      logoPlacementPass = true;
      logoPlacementMsg = 'Omitido intencionalmente (formato orgánico)';
    } else if (logoEl) {
      const issues = [];
      const reqSpace = (logoRules.clearSpaceRatio ?? 0.25) * logoEl.rect.height;
      for (const other of criticalEls) {
        if (other.index === logoEl.index) continue;
        const d = rectEdgeDistance(logoEl.rect, other.rect);
        if (d < reqSpace) issues.push(`clearSpace(${other.role}:${d.toFixed(1)}px<${reqSpace.toFixed(1)}px)`);
      }

      const usableH = fmt.height - sz.top - sz.bottom;
      const topMaxY = sz.top + usableH * (logoRules.topAnchorMaxFraction ?? 0.25);
      const bottomMinY = (fmt.height - sz.bottom) - usableH * (logoRules.bottomSignoffFraction ?? 0.18);
      const intent = telemetry.canvas?.logoPositionIntent || 'top';
      const allowBottom = Boolean(fmt.allowBottomLogoSignoff && intent === 'bottom-signoff');

      if (allowBottom) {
        if (logoEl.rect.bottom < bottomMinY) {
          issues.push(`firma inferior flotando en zona media (bottom=${logoEl.rect.bottom}<${bottomMinY.toFixed(0)})`);
        }
      } else if (logoEl.rect.y > topMaxY) {
        issues.push(`logo abajo/flotando (y=${logoEl.rect.y}>${topMaxY.toFixed(0)}; debe anclarse en el cuarto superior)`);
      }

      // Horizontal axis alignment snap (±20px)
      const headlineElForAlign = textEls.find((e) => e.role === 'headline');
      const logoCenter = logoEl.rect.x + logoEl.rect.width / 2;
      const alignedLeftMargin = Math.abs(logoEl.rect.x - sz.left) <= 20;
      const alignedCopyAxis = headlineElForAlign ? Math.abs(logoEl.rect.x - headlineElForAlign.rect.x) <= 20 : false;
      const alignedCenter = Math.abs(logoCenter - fmt.width / 2) <= 20;
      const alignedRightAxis = Math.abs(logoEl.rect.right - (fmt.width - sz.right)) <= 20;
      if (!alignedLeftMargin && !alignedCopyAxis && !alignedCenter && !alignedRightAxis) {
        issues.push(`desalineado horizontalmente (x=${logoEl.rect.x}; alinear a eje del titular, centro o margen derecho)`);
      }

      logoPlacementPass = issues.length === 0;
      logoPlacementMsg = issues.length ? issues.join('; ') : `Anclado en cuadrante superior + clear space >= ${reqSpace.toFixed(1)}px`;
    }
    record({
      id: 'D2.4',
      dimension: 'D2_linea_grafica',
      name: 'Ubicación de buen gusto, eje y área de respeto del logotipo',
      severity: 'ALTA',
      maxPoints: 4,
      pass: logoPlacementPass,
      measured: logoPlacementMsg,
      expected: 'Clear space >= 0.25×h, anclado en cuarto superior (salvo firma inferior en Feed) y alineado a eje',
      action: `Corregir posición del logotipo: ${logoPlacementMsg}.`,
    });

    let logoContrastPass = false;
    let logoContrastMsg = 'Sin logotipo';
    if (!logoEl && organicNoLogoActive) {
      logoContrastPass = true;
      logoContrastMsg = 'Omitido intencionalmente';
    } else if (logoEl) {
      const lc = sampleLogoPerimeterContrast(png, logoEl.rect);
      logoContrastPass = lc.ratio >= 2.5;
      logoContrastMsg = `${lc.ratio}:1 sobre ${lc.bgHex}`;
    }
    record({
      id: 'D2.5',
      dimension: 'D2_linea_grafica',
      name: 'Visibilidad real del logotipo sobre su fondo',
      severity: 'ALTA',
      maxPoints: 3,
      pass: logoContrastPass,
      measured: logoContrastMsg,
      expected: '>= 2.5:1',
      action: 'Aumentar el contraste del logotipo usando variante monocromática clara/oscura o añadiendo scrim protector detrás.',
    });

    // --- D3 (4 + 4 + 4 + 3 + 5 = 20 pts) ---
    const uniqueFonts = [...new Set(textEls.map((e) => e.style.fontFamily).filter(Boolean))];
    record({
      id: 'D3.1',
      dimension: 'D3_tipografia_wcag',
      name: 'Economía tipográfica (máx. 2 familias)',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: uniqueFonts.length <= sector.maxFontFamilies && uniqueFonts.length >= 1,
      measured: `${uniqueFonts.length} (${uniqueFonts.join(', ')})`,
      expected: `1–${sector.maxFontFamilies} familias`,
      action: `Unificar fuentes tipográficas a máximo ${sector.maxFontFamilies} familias del Brand Kit.`,
    });

    const scaleFactor = clamp(Math.min(fmt.width, fmt.height) / 1080, 0.75, 1.25);
    const minSizes = {
      headline: Math.round(profiles.tipografia.headlineMinPx * scaleFactor),
      offer: Math.round((profiles.tipografia.offerMinPx ?? 34) * scaleFactor),
      subheadline: Math.round(profiles.tipografia.subheadlineMinPx * scaleFactor),
      cta: Math.round((profiles.tipografia.ctaMinPx ?? 24) * scaleFactor),
      closing: Math.round((profiles.tipografia.closingMinPx ?? 24) * scaleFactor),
      body: Math.round(profiles.tipografia.bodyMinPx * scaleFactor),
      meta: Math.round((profiles.tipografia.metaMinPx ?? 22) * scaleFactor),
      kicker: Math.round((profiles.tipografia.kickerMinPx ?? 20) * scaleFactor),
      legal: Math.round(profiles.tipografia.legalMinPx * scaleFactor),
      badge: Math.round((profiles.tipografia.kickerMinPx ?? 20) * scaleFactor),
    };
    const smallTexts = [];
    for (const el of textEls) {
      const req = minSizes[el.role] || 22;
      if (el.style.fontSize < req) {
        smallTexts.push(`${el.role}=${el.style.fontSize}px<${req}px`);
      }
    }
    record({
      id: 'D3.2',
      dimension: 'D3_tipografia_wcag',
      name: 'Tamaños mínimos para lectura móvil',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: smallTexts.length === 0,
      measured: smallTexts.length ? smallTexts.join('; ') : 'Todos sobre mínimo móvil',
      expected: `headline>=${minSizes.headline}, offer>=${minSizes.offer}, sub>=${minSizes.subheadline}, meta>=${minSizes.meta}, closing/cta>=${minSizes.closing}, legal>=${minSizes.legal}`,
      action: `Aumentar font-size de: ${smallTexts.join(', ')}.`,
    });

    const headlineEl = textEls.find((e) => e.role === 'headline');
    const offerEl = textEls.find((e) => e.role === 'offer');
    const subEl = textEls.find((e) => e.role === 'subheadline');
    const metaEl = textEls.find((e) => e.role === 'meta');
    const actionEl = textEls.find((e) => e.role === 'closing' || e.role === 'cta');
    const rawTierSizes = textEls
      .filter((e) => e.role !== 'legal' && e.role !== 'offer')
      .map((e) => Math.round(e.style.fontSize));
    const opticalTierCount = countOpticalFontTiers(rawTierSizes, 2);
    let hierPass = true;
    const hierIssues = [];
    if (headlineEl && subEl) {
      const ratio = headlineEl.style.fontSize / Math.max(1, subEl.style.fontSize);
      if (ratio < profiles.tipografia.minHierarchyRatio) {
        hierPass = false;
        hierIssues.push(`ratio headline/sub=${ratio.toFixed(2)}<${profiles.tipografia.minHierarchyRatio}`);
      }
    }
    if (headlineEl && actionEl && headlineEl.style.fontSize <= actionEl.style.fontSize) {
      hierPass = false;
      hierIssues.push(`headline(${headlineEl.style.fontSize})<=${actionEl.role}(${actionEl.style.fontSize})`);
    }
    if (headlineEl && metaEl && headlineEl.style.fontSize <= metaEl.style.fontSize) {
      hierPass = false;
      hierIssues.push(`headline(${headlineEl.style.fontSize})<=meta(${metaEl.style.fontSize})`);
    }
    const maxOfferRatio = profiles.tipografia.maxOfferToHeadlineRatio ?? 1.45;
    if (headlineEl && offerEl && offerEl.style.fontSize > headlineEl.style.fontSize * maxOfferRatio) {
      hierPass = false;
      hierIssues.push(`offer(${offerEl.style.fontSize})>${maxOfferRatio}x headline(${headlineEl.style.fontSize})`);
    }
    if (opticalTierCount > profiles.tipografia.maxHierarchyLevels) {
      hierPass = false;
      hierIssues.push(`${opticalTierCount} niveles de tamaño>${profiles.tipografia.maxHierarchyLevels}`);
    }
    record({
      id: 'D3.3',
      dimension: 'D3_tipografia_wcag',
      name: 'Jerarquía modular clara',
      severity: 'ALTA',
      maxPoints: 4,
      pass: hierPass,
      measured: hierIssues.length ? hierIssues.join('; ') : `${opticalTierCount} niveles, jerarquía válida`,
      expected: `headline/sub >= ${profiles.tipografia.minHierarchyRatio}x, <= ${profiles.tipografia.maxHierarchyLevels} niveles ópticos`,
      action: `Ajustar escala tipográfica para mantener máx. 3 niveles y ratio headline/subheadline >= 1.45x (${hierIssues.join(', ')}).`,
    });

    const microIssues = [];
    for (const el of textEls) {
      if (el.role === 'headline') {
        const [minL, maxL] = profiles.tipografia.headlineLeadingRange;
        if (el.style.leadingRatio < minL || el.style.leadingRatio > maxL) {
          microIssues.push(`headline leading=${el.style.leadingRatio} fuera [${minL},${maxL}]`);
        }
      } else if (el.role === 'subheadline' || el.role === 'body' || el.role === 'meta' || el.role === 'legal') {
        if (el.role === 'subheadline' || el.role === 'body') {
          const [minL, maxL] = profiles.tipografia.bodyLeadingRange;
          if (el.style.leadingRatio < minL || el.style.leadingRatio > maxL) {
            microIssues.push(`${el.role} leading=${el.style.leadingRatio} fuera [${minL},${maxL}]`);
          }
        }
        const isAllCaps = el.style.textTransform === 'uppercase' || (el.text === el.text.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(el.text));
        if (el.wordCount > 4 && isAllCaps) {
          microIssues.push(`${el.role} escrito todo en MAYÚSCULAS (${el.wordCount} palabras)`);
        }
      }
      if (el.style.textTransform === 'uppercase' && el.style.letterSpacingEm < profiles.tipografia.uppercaseMinTrackingEm) {
        microIssues.push(`${el.role} uppercase tracking=${el.style.letterSpacingEm}em<${profiles.tipografia.uppercaseMinTrackingEm}em`);
      }
    }
    record({
      id: 'D3.4',
      dimension: 'D3_tipografia_wcag',
      name: 'Micro-tipografía (leading, tracking y tono sin gritos)',
      severity: 'MEDIA',
      maxPoints: 3,
      pass: microIssues.length === 0,
      measured: microIssues.length ? microIssues.join('; ') : 'Leading, tracking y tono correctos',
      expected: 'Headline leading 0.95–1.25, Body 1.20–1.55, uppercase tracking >= 0.03em, sin párrafos en ALL CAPS',
      action: `Corregir micro-tipografía: ${microIssues.join(', ')}.`,
    });

    const wcagFailures = [];
    for (const el of textEls) {
      const fg = parseCssColor(el.style.color);
      if (!fg) continue;
      const bgParsed = parseCssColor(el.style.backgroundColor);
      const bgHint = bgParsed && bgParsed.a > 0.85 ? bgParsed : null;
      const sample = sampleRegionBackgroundContrast(png, el.rect, fg, { bgHintRgb: bgHint });
      const isLarge = el.style.fontSize >= 36 || (el.style.fontSize >= 28 && el.style.fontWeight >= 700);
      const req = isLarge ? 3.0 : 4.5;
      if (sample.ratio < req) {
        wcagFailures.push(`${el.role}=${sample.ratio}:1<${req}:1 (fg:${rgbToHex(fg)} sobre bg:${sample.bgHex})`);
      }
    }
    record({
      id: 'D3.5',
      dimension: 'D3_tipografia_wcag',
      name: 'Contraste WCAG 2.1 medido sobre píxeles reales',
      severity: 'CRITICA',
      maxPoints: 5,
      pass: wcagFailures.length === 0,
      measured: wcagFailures.length ? wcagFailures.join('; ') : 'Todos los textos superan WCAG AA',
      expected: '>= 4.5:1 texto normal, >= 3.0:1 texto grande',
      action: `Aumentar contraste de ${wcagFailures.join(', ')} mediante color de texto del Brand Kit o scrim oscuro/claro detrás del bloque.`,
    });

    // --- D4 (5 + 4 + 4 + 4 + 3 = 20 pts) ---
    const textRects = textEls.map((e) => e.rect);
    const textCovPct = Number(((unionArea(textRects) / (fmt.width * fmt.height)) * 100).toFixed(2));
    record({
      id: 'D4.1',
      dimension: 'D4_minimalismo',
      name: 'Cobertura máxima de área textual',
      severity: 'CRITICA',
      maxPoints: 5,
      pass: textCovPct <= sector.maxTextCoveragePct,
      measured: `${textCovPct}%`,
      expected: `<= ${sector.maxTextCoveragePct}%`,
      action: `Reducir texto o compactar cajas de texto para bajar cobertura del ${textCovPct}% a <= ${sector.maxTextCoveragePct}%.`,
    });

    const legalEls = textEls.filter((e) => e.role === 'legal');
    const nonLegalWordEls = textEls.filter((e) => e.role !== 'legal');
    const totalWords = nonLegalWordEls.reduce((acc, e) => acc + e.wordCount, 0);
    const hlWords = headlineEl ? headlineEl.wordCount : 0;
    const maxLegalWords = profiles.tipografia.maxLegalWords ?? 12;
    const maxLegalAreaPct = profiles.tipografia.maxLegalAreaPct ?? 3.5;
    const legalWords = legalEls.reduce((acc, e) => acc + e.wordCount, 0);
    const legalAreaPct = Number(((unionArea(legalEls.map((e) => e.rect)) / (fmt.width * fmt.height)) * 100).toFixed(2));

    const budgetIssues = [];
    if (totalWords > sector.maxWords) budgetIssues.push(`editorial=${totalWords}>${sector.maxWords}`);
    if (hlWords > sector.maxHeadlineWords) budgetIssues.push(`headline=${hlWords}>${sector.maxHeadlineWords}`);
    if (legalEls.length > 1) budgetIssues.push(`legales=${legalEls.length}>1`);
    if (legalWords > maxLegalWords) budgetIssues.push(`legal=${legalWords} palabras>${maxLegalWords}`);
    if (legalAreaPct > maxLegalAreaPct) budgetIssues.push(`legalÁrea=${legalAreaPct}%>${maxLegalAreaPct}%`);

    const wordsPass = budgetIssues.length === 0;
    record({
      id: 'D4.2',
      dimension: 'D4_minimalismo',
      name: 'Presupuesto estricto de palabras y micro-aviso legal',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: wordsPass,
      measured: `total=${totalWords} palabras, headline=${hlWords} palabras${legalEls.length ? `, legal=${legalWords}w (${legalAreaPct}%)` : ''}`,
      expected: `editorial <= ${sector.maxWords}, headline <= ${sector.maxHeadlineWords}, legal <= ${maxLegalWords}w / <= ${maxLegalAreaPct}%`,
      action: `Sintetizar el mensaje (${budgetIssues.join(', ')}) moviendo detalles secundarios al caption del post.`,
    });

    const badgeCount = visibleEls.filter((e) => e.role === 'badge').length;
    const elemPass = activeEls.length <= sector.maxElements && badgeCount <= sector.maxBadges;
    record({
      id: 'D4.3',
      dimension: 'D4_minimalismo',
      name: 'Límite de elementos activos y badges',
      severity: 'ALTA',
      maxPoints: 4,
      pass: elemPass,
      measured: `activos=${activeEls.length}, badges=${badgeCount}`,
      expected: `activos <= ${sector.maxElements}, badges <= ${sector.maxBadges}`,
      action: `Eliminar sellos/badges y bloques secundarios redundantes hasta <= ${sector.maxElements} elementos activos y <= ${sector.maxBadges} badge(s).`,
    });

    record({
      id: 'D4.4',
      dimension: 'D4_minimalismo',
      name: 'Ratio mínimo de espacio negativo (píxeles)',
      severity: 'ALTA',
      maxPoints: 4,
      pass: pixelMetrics.negativeSpacePct >= sector.minNegativeSpacePct,
      measured: `${pixelMetrics.negativeSpacePct}%`,
      expected: `>= ${sector.minNegativeSpacePct}%`,
      action: `Liberar espacio limpio/negativo en el lienzo (actual ${pixelMetrics.negativeSpacePct}%, requerido >= ${sector.minNegativeSpacePct}%).`,
    });

    record({
      id: 'D4.5',
      dimension: 'D4_minimalismo',
      name: 'Densidad máxima de bordes Sobel (ruido visual)',
      severity: 'ALTA',
      maxPoints: 3,
      pass: pixelMetrics.edgeDensityPct <= sector.maxEdgeDensityPct,
      measured: `${pixelMetrics.edgeDensityPct}%`,
      expected: `<= ${sector.maxEdgeDensityPct}%`,
      action: `Simplificar fondo, texturas y número de gráficos para reducir densidad de bordes de ${pixelMetrics.edgeDensityPct}% a <= ${sector.maxEdgeDensityPct}%.`,
    });

    // --- D5 (5 + 3 + 4 + 5 + 3 = 20 pts) ---
    const collisions = [];
    for (let i = 0; i < criticalEls.length; i++) {
      for (let j = i + 1; j < criticalEls.length; j++) {
        const a = criticalEls[i], b = criticalEls[j];
        const inter = rectIntersectionArea(a.rect, b.rect);
        if (inter > 0) collisions.push(`${a.role}×${b.role}(${Math.round(inter)}px²)`);
      }
    }
    record({
      id: 'D5.1',
      dimension: 'D5_composicion_gestalt',
      name: 'Cero colisiones entre elementos críticos',
      severity: 'CRITICA',
      maxPoints: 5,
      pass: collisions.length === 0,
      measured: collisions.length ? collisions.join('; ') : '0 colisiones',
      expected: '0 px² de intersección',
      action: `Separar elementos superpuestos: ${collisions.join(', ')}.`,
    });

    const tooClose = [];
    for (let i = 0; i < criticalEls.length; i++) {
      for (let j = i + 1; j < criticalEls.length; j++) {
        const a = criticalEls[i], b = criticalEls[j];
        const inter = rectIntersectionArea(a.rect, b.rect);
        if (inter > 0) continue;
        const d = rectEdgeDistance(a.rect, b.rect);
        if (d < 12) tooClose.push(`${a.role}↔${b.role}(${d.toFixed(1)}px<12px)`);
      }
    }
    record({
      id: 'D5.2',
      dimension: 'D5_composicion_gestalt',
      name: 'Proximidad Gestalt (separación mínima)',
      severity: 'ALTA',
      maxPoints: 3,
      pass: tooClose.length === 0 && collisions.length === 0,
      measured: tooClose.length ? tooClose.join('; ') : (collisions.length ? 'Tiene colisiones' : 'Separación >= 12px'),
      expected: '>= 12px entre elementos críticos',
      action: `Añadir al menos 12px de margen/gap entre: ${tooClose.join(', ') || 'elementos superpuestos'}.`,
    });

    const narrativeEls = textEls.filter(
      (e) => NARRATIVE_ROLES.has(e.role) || (e.role === 'cta' && !e.style.isFakeButtonBox)
    );
    const alignments = [...new Set(narrativeEls.map((e) => (e.style.textAlign === 'start' ? 'left' : e.style.textAlign)))];
    const alignIssues = [];
    if (alignments.length > 1) alignIssues.push(`ejes=${alignments.join(' vs ')}`);
    if (alignments.length === 1 && narrativeEls.length > 1) {
      const mode = alignments[0];
      const anchors = narrativeEls.map((e) => {
        if (mode === 'center') return e.rect.x + e.rect.width / 2;
        if (mode === 'right' || mode === 'end') return e.rect.right;
        return e.rect.x;
      });
      const drift = Math.max(...anchors) - Math.min(...anchors);
      if (drift > 28) alignIssues.push(`desfase geométrico=${Math.round(drift)}px>28px`);
    }
    const alignPass = alignIssues.length === 0;
    record({
      id: 'D5.3',
      dimension: 'D5_composicion_gestalt',
      name: 'Consistencia de alineación narrativa',
      severity: 'ALTA',
      maxPoints: 4,
      pass: alignPass,
      measured: alignIssues.length ? alignIssues.join('; ') : (alignments[0] || 'Sin bloques'),
      expected: '1 solo eje de alineación entre bloques narrativos con coherencia geométrica <= 28px',
      action: `Unificar alineación y eje vertical (${alignIssues.join(', ')}).`,
    });

    const hlCount = visibleEls.filter((e) => e.role === 'headline').length;
    const actionEls = visibleEls.filter((e) => e.role === 'cta' || e.role === 'closing');
    const offerEls = visibleEls.filter((e) => e.role === 'offer');
    const metaEls = visibleEls.filter((e) => e.role === 'meta');
    const heroCount = visibleEls.filter((e) => e.role === 'hero').length;
    const tasteIssues = [];
    if (hlCount !== 1) tasteIssues.push(`headlines=${hlCount}`);
    if (heroCount < 1) tasteIssues.push(`hero=${heroCount}`);
    if (actionEls.length > 1) tasteIssues.push(`ctas/closing=${actionEls.length}>1`);
    if (offerEls.length > 1) tasteIssues.push(`offer=${offerEls.length}>1`);
    if (metaEls.length > 1) tasteIssues.push(`meta=${metaEls.length}>1`);

    if (archetypeDef && Array.isArray(archetypeDef.requiredAnyRoles) && archetypeDef.requiredAnyRoles.length > 0) {
      const visibleRoles = new Set(visibleEls.map((e) => e.role));
      const hasRequired = archetypeDef.requiredAnyRoles.some((r) => visibleRoles.has(r));
      if (!hasRequired) {
        tasteIssues.push(`arquetipo ${archetypeId} requiere [${archetypeDef.requiredAnyRoles.join(' o ')}]`);
      }
    }

    for (const ae of actionEls) {
      if (resolvedProfileId !== 'promo_comercial' && ae.style.isFakeButtonBox) {
        tasteIssues.push(`botón web falso pintado en imagen estática (${ae.role})`);
      } else if (resolvedProfileId === 'promo_comercial') {
        if (ae.style.hasBoxShadow) tasteIssues.push(`${ae.role} con box-shadow pesado`);
        if (ae.rect.width > fmt.width * 0.50) tasteIssues.push(`${ae.role} demasiado ancho (>50% del lienzo)`);
      }
    }
    if (resolvedProfileId !== 'promo_comercial') {
      for (const el of visibleEls.filter((e) => e.role === 'cta' || e.role === 'closing' || e.role === 'offer' || e.role === 'badge')) {
        if (TACKY_BORDER_STYLES.has(el.style.borderStyle)) {
          tasteIssues.push(`borde tipo cupón (${el.style.borderStyle}) en ${el.role}`);
        }
      }
    }
    record({
      id: 'D5.4',
      dimension: 'D5_composicion_gestalt',
      name: 'Punto focal único, arquetipo y cero botones/cupones falsos',
      severity: 'ALTA',
      maxPoints: 5,
      pass: tasteIssues.length === 0,
      measured: tasteIssues.length ? tasteIssues.join('; ') : `headlines=${hlCount}, cierres=${actionEls.length}, hero=${heroCount}, offer=${offerEls.length}, meta=${metaEls.length} (limpio)`,
      expected: '1 headline, >=1 hero, 0..1 cierre sin botón falso, 0..1 offer, 0..1 meta y sin bordes de cupón',
      action: `Corregir estética/arquetipo (${tasteIssues.join(', ')}): evita botones web falsos, bordes discontinuos de cupón y respeta roles del escenario.`,
    });

    const hygieneIssues = [];
    const maxBullets = profiles.tipografia.maxBulletsInCopy ?? 2;
    const maxMetaChars = profiles.tipografia.maxMetaCharsPerLine ?? 54;
    for (const el of criticalEls) {
      if (el.style.rotationDeg > 3) hygieneIssues.push(`${el.role}:rot=${el.style.rotationDeg}deg`);
    }
    for (const el of textEls) {
      if (el.style.textAlign === 'justify') hygieneIssues.push(`${el.role}:justify`);
      if (el.style.webkitTextStrokeWidth > 1) hygieneIssues.push(`${el.role}:stroke=${el.style.webkitTextStrokeWidth}px`);
      if (/!{2,}|\?{2,}|\${3,}|%{2,}/.test(el.text)) hygieneIssues.push(`${el.role}:puntuación/símbolos spam`);
      if (el.role === 'subheadline' || el.role === 'body') {
        const inlineBullets = (el.text.match(/[•✓✔☑★]/g) || []).length;
        const bulletTotal = Math.max(inlineBullets, el.listLineCount || 0);
        if (bulletTotal > maxBullets) {
          hygieneIssues.push(`${el.role}:lista tipo flyer (${bulletTotal} ítems>${maxBullets})`);
        }
      }
      if ((el.role === 'headline' || el.role === 'subheadline') && el.maxCharsPerLine > profiles.tipografia.maxCharsPerLine) {
        hygieneIssues.push(`${el.role}:${el.maxCharsPerLine} chars/línea>${profiles.tipografia.maxCharsPerLine}`);
      }
      if ((el.role === 'meta' || el.role === 'legal') && el.maxCharsPerLine > maxMetaChars) {
        hygieneIssues.push(`${el.role}:${el.maxCharsPerLine} chars/línea>${maxMetaChars}`);
      }
    }
    record({
      id: 'D5.5',
      dimension: 'D5_composicion_gestalt',
      name: 'Higiene tipográfica, cero viñetas y cero rotación clipart',
      severity: 'MEDIA',
      maxPoints: 3,
      pass: hygieneIssues.length === 0,
      measured: hygieneIssues.length ? hygieneIssues.join('; ') : 'Limpio',
      expected: `Sin justify, stroke<=1px, rotación<=3°, sin viñetas>${maxBullets}, sin spam !!/??/$$$/%%, <=42/54 chars/línea`,
      action: `Limpiar composición editorial: ${hygieneIssues.join(', ')}.`,
    });
  } else {
    // --- MODE B (Flat raster PNG/JPG/WebP pixel-only) ---
    record({
      id: 'B1.1',
      dimension: 'B_formato_y_zonas',
      name: 'Resolución y relación de aspecto exactas',
      severity: 'CRITICA',
      maxPoints: 15,
      pass: png.width === fmt.width && png.height === fmt.height,
      measured: `${png.width}×${png.height}`,
      expected: `${fmt.width}×${fmt.height}`,
      action: `Redimensionar o regenerar la imagen a ${fmt.width}×${fmt.height}px.`,
    });

    const maxBytes = fmt.maxFileSizeMB * 1024 * 1024;
    record({
      id: 'B1.2',
      dimension: 'B_formato_y_zonas',
      name: 'Peso de archivo dentro del límite de plataforma',
      severity: 'MEDIA',
      maxPoints: 5,
      pass: originalFileBytes <= maxBytes,
      measured: `${(originalFileBytes / 1024).toFixed(1)} KB`,
      expected: `<= ${fmt.maxFileSizeMB} MB`,
      action: 'Optimizar compresión de la imagen sin pérdida de nitidez.',
    });

    const unsafeMax = Number((sector.maxEdgeDensityPct * 0.85).toFixed(2));
    record({
      id: 'B1.3',
      dimension: 'B_formato_y_zonas',
      name: 'Calma en zonas prohibidas de UI (Márgenes + Columnas de iconos)',
      severity: 'CRITICA',
      maxPoints: 15,
      pass: pixelMetrics.unsafeZoneEdgeDensityPct <= unsafeMax,
      measured: `${pixelMetrics.unsafeZoneEdgeDensityPct}% bordes en zona prohibida`,
      expected: `<= ${unsafeMax}%`,
      action: 'Mover texto, logos o detalles gráficos fuera de los márgenes UI y de la columna derecha de iconos.',
    });

    const offBrandDom = pixelMetrics.dominantColors
      .filter((c) => c.pct >= 8)
      .map((c) => ({ ...c, match: minDeltaEToPalette(c.rgb, allowedRgbs) }))
      .filter((c) => c.match.deltaE > 18);
    record({
      id: 'B2.1',
      dimension: 'B_marca_y_color',
      name: 'Adherencia cromática CIELAB al Brand Kit',
      severity: 'CRITICA',
      maxPoints: 15,
      pass: offBrandDom.length === 0,
      measured: offBrandDom.length ? offBrandDom.map((c) => `${c.hex}(ΔE=${c.match.deltaE})`).join(', ') : 'Alineado',
      expected: 'Colores dominantes >= 8% con ΔE76 <= 18',
      action: 'Ajustar gradación cromática a la paleta del Brand Kit.',
    });

    record({
      id: 'B2.2',
      dimension: 'B_marca_y_color',
      name: 'Contención cromática 60-30-10',
      severity: 'ALTA',
      maxPoints: 10,
      pass: pixelMetrics.highSaturationPct <= sector.maxAccentPct,
      measured: `${pixelMetrics.highSaturationPct}%`,
      expected: `<= ${sector.maxAccentPct}%`,
      action: 'Reducir áreas de saturación excesiva.',
    });

    record({
      id: 'B4.4',
      dimension: 'B_minimalismo_y_contraste',
      name: 'Ratio mínimo de espacio negativo',
      severity: 'ALTA',
      maxPoints: 15,
      pass: pixelMetrics.negativeSpacePct >= sector.minNegativeSpacePct,
      measured: `${pixelMetrics.negativeSpacePct}%`,
      expected: `>= ${sector.minNegativeSpacePct}%`,
      action: 'Incrementar áreas limpias sin textura ni texto.',
    });

    record({
      id: 'B4.5',
      dimension: 'B_minimalismo_y_contraste',
      name: 'Densidad máxima de bordes Sobel (anti-saturación)',
      severity: 'ALTA',
      maxPoints: 15,
      pass: pixelMetrics.edgeDensityPct <= sector.maxEdgeDensityPct,
      measured: `${pixelMetrics.edgeDensityPct}%`,
      expected: `<= ${sector.maxEdgeDensityPct}%`,
      action: 'Reducir ruido visual y complejidad gráfica.',
    });

    record({
      id: 'B5.1',
      dimension: 'B_minimalismo_y_contraste',
      name: 'Rango dinámico y contraste global suficiente',
      severity: 'ALTA',
      maxPoints: 10,
      pass: pixelMetrics.dynamicRange >= 0.28,
      measured: `${pixelMetrics.dynamicRange}`,
      expected: '>= 0.28',
      action: 'Aumentar separación tonal entre sujeto, texto y fondo.',
    });
  }

  for (const c of checks) {
    const icon = c.pass ? '✅' : (c.severity === 'CRITICA' ? '🚨' : '⚠️');
    const pts = `[${c.puntos_asignados}/${c.puntos_maximos}]`;
    console.log(`  ${icon} ${pts.padEnd(8)} ${c.id.padEnd(5)} ${c.name}: ${c.pass ? 'OK' : 'FALLO'} (${c.medido})`);
  }

  const totalScore = Object.values(dimScores).reduce((acc, d) => acc + d.obtenidos, 0);
  const certified = totalScore === 100 && criticalFailures === 0;

  console.log(`\n--------------------------------------------------------------------------------`);
  for (const [k, d] of Object.entries(dimScores)) {
    console.log(`  • ${d.nombre}: ${d.obtenidos} / ${d.maximos}`);
  }
  console.log(`--------------------------------------------------------------------------------`);
  console.log(`📊 PUNTAJE FINAL: ${totalScore} / 100 | Fallos críticos: ${criticalFailures}`);
  console.log(certified ? `🏆 CERTIFICADA 100/100 — Lista para publicación.` : `🔁 NO CERTIFICADA — Corregir ${observations.length} observación(es) y re-auditar.`);
  console.log(`================================================================================\n`);

  const report = {
    version_auditor: '2.1.0',
    modo: isModeA ? 'MODO_A_COMPLETO' : 'MODO_B_SOLO_RASTER',
    imagen: (path.relative(process.cwd(), pngPath) || path.basename(pngPath)).replace(/\\/g, '/'),
    formato: resolvedFmtId,
    formato_solicitado: args.formato,
    perfil: resolvedProfileId,
    sector: requestedProfile,
    arquetipo: archetypeId,
    puntaje_total: totalScore,
    fallos_criticos: criticalFailures,
    certificado: certified,
    metricas_pixel: pixelMetrics,
    dimensiones: dimScores,
    checks,
    observaciones_para_corregir: observations,
  };

  if (args.json) {
    const outJson = path.resolve(args.json);
    fs.mkdirSync(path.dirname(outJson), { recursive: true });
    fs.writeFileSync(outJson, JSON.stringify(report, null, 2), 'utf8');
  }

  process.exit(certified ? 0 : 2);
}

runAudit().catch((err) => {
  console.error('❌ Error en auditar_pieza.mjs:', err.message);
  process.exit(1);
});