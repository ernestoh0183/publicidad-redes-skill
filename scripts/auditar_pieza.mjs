#!/usr/bin/env node
/**
 * auditar_pieza.mjs
 * Auditor Determinista Poka-Yoke de 100 Puntos para Piezas Publicitarias en Redes Sociales.
 *
 * Modo A (Completo): --image <png> --telemetry <telemetry.json> --formato <id> [--perfil <id>] --brand <brand_kit.json>
 * Modo B (Solo PNG): --image <png> --formato <id> [--perfil <id>] --brand <brand_kit.json>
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const profilesPath = path.resolve(__dirname, '../references/PERFILES_SECTOR_Y_FORMATOS.json');

const CRITICAL_ROLES = new Set(['headline', 'subheadline', 'body', 'cta', 'logo', 'badge', 'kicker', 'legal']);
const TEXT_ROLES = new Set(['headline', 'subheadline', 'body', 'cta', 'badge', 'kicker', 'legal']);
const ACTIVE_ROLES = new Set(['headline', 'subheadline', 'body', 'cta', 'badge', 'kicker']);
const NARRATIVE_ROLES = new Set(['headline', 'subheadline', 'kicker', 'body']);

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

function runAudit() {
  const args = parseArgs(process.argv);
  if (!args.image || !args.formato || !args.brand) {
    console.error('Uso: node auditar_pieza.mjs --image <pieza.png> --formato <id> --brand <brand_kit.json> [--perfil estandar_universal|minimalista_premium|promo_comercial] [--telemetry <telemetry.json>] [--json <reporte.json>]');
    process.exit(1);
  }

  const profiles = JSON.parse(fs.readFileSync(profilesPath, 'utf8'));
  const fmt = profiles.formatos[args.formato];
  if (!fmt) throw new Error(`Formato desconocido: ${args.formato}`);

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
  const png = decodePng(pngPath);
  const pixelMetrics = analyzeImageMetrics(png, fmt.safeZone);

  const telemetryPath = args.telemetry ? path.resolve(args.telemetry) : null;
  const isModeA = Boolean(telemetryPath && fs.existsSync(telemetryPath));
  const telemetry = isModeA ? JSON.parse(fs.readFileSync(telemetryPath, 'utf8')) : null;

  const allowedRgbs = (brandKit.palette?.allowedHexList || [])
    .map((hex) => ({ hex, rgb: parseCssColor(hex) }))
    .filter((x) => x.rgb);

  const checks = [];
  const observations = [];
  const dimScores = isModeA
    ? {
        D1_dimensiones_zonas: { nombre: 'Dimensiones, Zonas Seguras y Recortes', obtenidos: 0, maximos: 20 },
        D2_linea_grafica: { nombre: 'Fidelidad de Línea Gráfica y Regla 60-30-10', obtenidos: 0, maximos: 20 },
        D3_tipografia_wcag: { nombre: 'Tipografía, Jerarquía y Contraste WCAG Real', obtenidos: 0, maximos: 20 },
        D4_minimalismo: { nombre: 'Minimalismo, Espacio Negativo y Anti-Saturación', obtenidos: 0, maximos: 20 },
        D5_composicion_gestalt: { nombre: 'Composición Gestalt y Cero Colisiones', obtenidos: 0, maximos: 20 },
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
  console.log(`🔎 AUDITORÍA DETERMINISTA POKA-YOKE (${isModeA ? 'MODO A: PNG + DOM' : 'MODO B: SOLO PNG'})`);
  console.log(`Imagen: ${pngPath}`);
  console.log(`Formato: ${args.formato} (${fmt.width}×${fmt.height}) | Perfil: ${resolvedProfileId}`);
  console.log(`Meta de certificación: 100 / 100 puntos | Fallos críticos permitidos: 0`);
  console.log(`================================================================================\n`);

  if (isModeA) {
    const visibleEls = (telemetry.elements || []).filter((e) => e.visible);
    const criticalEls = visibleEls.filter((e) => CRITICAL_ROLES.has(e.role));
    const textEls = visibleEls.filter((e) => TEXT_ROLES.has(e.role) && e.text.length > 0);
    const activeEls = visibleEls.filter((e) => ACTIVE_ROLES.has(e.role));

    // --- D1 ---
    const dimPass = png.width === fmt.width && png.height === fmt.height;
    record({
      id: 'D1.1',
      dimension: 'D1_dimensiones_zonas',
      name: 'Resolución exacta del formato',
      severity: 'CRITICA',
      maxPoints: 5,
      pass: dimPass,
      measured: `${png.width}×${png.height}`,
      expected: `${fmt.width}×${fmt.height}`,
      action: `Renderizar el lienzo exactamente a ${fmt.width}×${fmt.height}px.`,
    });

    const sz = fmt.safeZone;
    const szViolations = [];
    for (const el of criticalEls) {
      const r = el.rect;
      const breaches = [];
      if (r.y < sz.top) breaches.push(`top=${r.y}<${sz.top}`);
      if (r.bottom > fmt.height - sz.bottom) breaches.push(`bottom=${r.bottom}>${fmt.height - sz.bottom}`);
      if (r.x < sz.left) breaches.push(`left=${r.x}<${sz.left}`);
      if (r.right > fmt.width - sz.right) breaches.push(`right=${r.right}>${fmt.width - sz.right}`);
      if (breaches.length > 0) szViolations.push(`${el.role}(${breaches.join(',')})`);
    }
    record({
      id: 'D1.2',
      dimension: 'D1_dimensiones_zonas',
      name: 'Respeto estricto de zonas seguras',
      severity: 'CRITICA',
      maxPoints: 6,
      pass: szViolations.length === 0,
      measured: szViolations.length ? szViolations.join('; ') : '0 invasiones',
      expected: `Dentro de x:[${sz.left},${fmt.width - sz.right}], y:[${sz.top},${fmt.height - sz.bottom}]`,
      action: `Mover los elementos fuera de zona segura (${szViolations.join(', ')}) hacia la caja útil [${sz.left}, ${sz.top}]–[${fmt.width - sz.right}, ${fmt.height - sz.bottom}].`,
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
    record({
      id: 'D1.3',
      dimension: 'D1_dimensiones_zonas',
      name: 'Cero desbordamiento ni recorte de lienzo',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: overflowIssues.length === 0,
      measured: overflowIssues.length ? overflowIssues.join('; ') : 'Sin desbordamiento',
      expected: `scroll <= ${fmt.width}×${fmt.height} y elementos dentro del lienzo`,
      action: `Corregir CSS/posicionamiento para eliminar desbordamiento: ${overflowIssues.join(', ')}.`,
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
      maxPoints: 2,
      pass: png.byteLength <= maxBytes && upscaledImgs.length === 0,
      measured: `${(png.byteLength / 1024).toFixed(1)} KB, upscaled=${upscaledImgs.length}`,
      expected: `<= ${fmt.maxFileSizeMB} MB, upscale <= 1.5x`,
      action: 'Usar imágenes de mayor resolución nativa o SVG vectoriales y comprimir PNG.',
    });

    // --- D2 ---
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
      action: `Reducir superficie de colores muy saturados al ${sector.maxAccentPct}% o menos reservando el acento solo al CTA o detalle puntual.`,
    });

    const logoEl = visibleEls.find((e) => e.role === 'logo');
    let logoRatioPass = false;
    let logoDetail = 'Sin logotipo visible';
    if (logoEl) {
      const wPct = (logoEl.rect.width / fmt.width) * 100;
      const dist = logoEl.mediaCheck ? logoEl.mediaCheck.aspectDistortionPct : 0;
      logoRatioPass = wPct >= (brandKit.logo_rules?.minWidthPct ?? 8) &&
        wPct <= (brandKit.logo_rules?.maxWidthPct ?? 26) &&
        dist <= (brandKit.logo_rules?.maxDistortionPct ?? 2);
      logoDetail = `ancho=${wPct.toFixed(1)}%, distorsión=${dist}%`;
    }
    record({
      id: 'D2.3',
      dimension: 'D2_linea_grafica',
      name: 'Presencia, proporción y escala del logotipo',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: Boolean(logoEl && logoRatioPass),
      measured: logoDetail,
      expected: 'Presente, ancho 8%–26% del lienzo, distorsión <= 2%',
      action: 'Incluir [data-role="logo"] sin deformar (distorsión <= 2%) con ancho entre 8% y 26% del lienzo.',
    });

    let clearSpacePass = false;
    let clearSpaceMsg = 'Sin logotipo';
    if (logoEl) {
      const reqSpace = (brandKit.logo_rules?.clearSpaceRatio ?? 0.25) * logoEl.rect.height;
      const invaders = [];
      for (const other of criticalEls) {
        if (other.index === logoEl.index) continue;
        const d = rectEdgeDistance(logoEl.rect, other.rect);
        if (d < reqSpace) invaders.push(`${other.role}(${d.toFixed(1)}px<${reqSpace.toFixed(1)}px)`);
      }
      clearSpacePass = invaders.length === 0;
      clearSpaceMsg = invaders.length ? invaders.join('; ') : `>= ${reqSpace.toFixed(1)}px respetado`;
    }
    record({
      id: 'D2.4',
      dimension: 'D2_linea_grafica',
      name: 'Área de respeto (Clear Space) del logotipo',
      severity: 'ALTA',
      maxPoints: 4,
      pass: clearSpacePass,
      measured: clearSpaceMsg,
      expected: 'Distancia >= 0.25 × altura del logo',
      action: `Alejar elementos que invaden el área de respeto del logotipo: ${clearSpaceMsg}.`,
    });

    let logoContrastPass = false;
    let logoContrastMsg = 'Sin logotipo';
    if (logoEl) {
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

    // --- D3 ---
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
      subheadline: Math.round(profiles.tipografia.subheadlineMinPx * scaleFactor),
      cta: Math.round(profiles.tipografia.ctaMinPx * scaleFactor),
      body: Math.round(profiles.tipografia.bodyMinPx * scaleFactor),
      kicker: Math.round(profiles.tipografia.kickerMinPx * scaleFactor),
      legal: Math.round(profiles.tipografia.legalMinPx * scaleFactor),
      badge: Math.round(profiles.tipografia.kickerMinPx * scaleFactor),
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
      expected: `headline>=${minSizes.headline}, sub>=${minSizes.subheadline}, cta>=${minSizes.cta}, body>=${minSizes.body}`,
      action: `Aumentar font-size de: ${smallTexts.join(', ')}.`,
    });

    const headlineEl = textEls.find((e) => e.role === 'headline');
    const subEl = textEls.find((e) => e.role === 'subheadline');
    const ctaEl = textEls.find((e) => e.role === 'cta');
    const nonLegalTiers = [...new Set(textEls.filter((e) => e.role !== 'legal').map((e) => Math.round(e.style.fontSize)))];
    let hierPass = true;
    const hierIssues = [];
    if (headlineEl && subEl) {
      const ratio = headlineEl.style.fontSize / Math.max(1, subEl.style.fontSize);
      if (ratio < profiles.tipografia.minHierarchyRatio) {
        hierPass = false;
        hierIssues.push(`ratio headline/sub=${ratio.toFixed(2)}<${profiles.tipografia.minHierarchyRatio}`);
      }
    }
    if (headlineEl && ctaEl && headlineEl.style.fontSize <= ctaEl.style.fontSize) {
      hierPass = false;
      hierIssues.push(`headline(${headlineEl.style.fontSize})<=cta(${ctaEl.style.fontSize})`);
    }
    if (nonLegalTiers.length > profiles.tipografia.maxHierarchyLevels) {
      hierPass = false;
      hierIssues.push(`${nonLegalTiers.length} niveles de tamaño>${profiles.tipografia.maxHierarchyLevels}`);
    }
    record({
      id: 'D3.3',
      dimension: 'D3_tipografia_wcag',
      name: 'Jerarquía modular clara',
      severity: 'ALTA',
      maxPoints: 4,
      pass: hierPass,
      measured: hierIssues.length ? hierIssues.join('; ') : `${nonLegalTiers.length} niveles, jerarquía válida`,
      expected: `headline/sub >= ${profiles.tipografia.minHierarchyRatio}x, <= ${profiles.tipografia.maxHierarchyLevels} niveles`,
      action: `Ajustar escala tipográfica para mantener máx. 3 niveles y ratio headline/subheadline >= 1.45x (${hierIssues.join(', ')}).`,
    });

    const microIssues = [];
    for (const el of textEls) {
      if (el.role === 'headline') {
        const [minL, maxL] = profiles.tipografia.headlineLeadingRange;
        if (el.style.leadingRatio < minL || el.style.leadingRatio > maxL) {
          microIssues.push(`headline leading=${el.style.leadingRatio} fuera [${minL},${maxL}]`);
        }
      } else if (el.role === 'subheadline' || el.role === 'body') {
        const [minL, maxL] = profiles.tipografia.bodyLeadingRange;
        if (el.style.leadingRatio < minL || el.style.leadingRatio > maxL) {
          microIssues.push(`${el.role} leading=${el.style.leadingRatio} fuera [${minL},${maxL}]`);
        }
      }
      if (el.style.textTransform === 'uppercase' && el.style.letterSpacingEm < profiles.tipografia.uppercaseMinTrackingEm) {
        microIssues.push(`${el.role} uppercase tracking=${el.style.letterSpacingEm}em<${profiles.tipografia.uppercaseMinTrackingEm}em`);
      }
    }
    record({
      id: 'D3.4',
      dimension: 'D3_tipografia_wcag',
      name: 'Micro-tipografía (leading y tracking)',
      severity: 'MEDIA',
      maxPoints: 3,
      pass: microIssues.length === 0,
      measured: microIssues.length ? microIssues.join('; ') : 'Leading y tracking correctos',
      expected: 'Headline leading 0.95–1.25, Body 1.20–1.55, uppercase tracking >= 0.03em',
      action: `Corregir interlineado/tracking: ${microIssues.join(', ')}.`,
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

    // --- D4 ---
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

    const totalWords = textEls.reduce((acc, e) => acc + e.wordCount, 0);
    const hlWords = headlineEl ? headlineEl.wordCount : 0;
    const wordsPass = totalWords <= sector.maxWords && hlWords <= sector.maxHeadlineWords;
    record({
      id: 'D4.2',
      dimension: 'D4_minimalismo',
      name: 'Presupuesto estricto de palabras',
      severity: 'CRITICA',
      maxPoints: 4,
      pass: wordsPass,
      measured: `total=${totalWords} palabras, headline=${hlWords} palabras`,
      expected: `total <= ${sector.maxWords}, headline <= ${sector.maxHeadlineWords}`,
      action: `Sintetizar el mensaje en la imagen (mover detalles al caption del post) hasta <= ${sector.maxWords} palabras totales y <= ${sector.maxHeadlineWords} en el titular.`,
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

    // --- D5 ---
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
        if (inter > 0) continue; // already reported in D5.1
        const d = rectEdgeDistance(a.rect, b.rect);
        if (d < 12) tooClose.push(`${a.role}↔${b.role}(${d.toFixed(1)}px<12px)`);
      }
    }
    record({
      id: 'D5.2',
      dimension: 'D5_composicion_gestalt',
      name: 'Proximidad Gestalt (separación mínima)',
      severity: 'ALTA',
      maxPoints: 4,
      pass: tooClose.length === 0 && collisions.length === 0,
      measured: tooClose.length ? tooClose.join('; ') : (collisions.length ? 'Tiene colisiones' : 'Separación >= 12px'),
      expected: '>= 12px entre elementos críticos',
      action: `Añadir al menos 12px de margen/gap entre: ${tooClose.join(', ') || 'elementos superpuestos'}.`,
    });

    const narrativeEls = textEls.filter((e) => NARRATIVE_ROLES.has(e.role));
    const alignments = [...new Set(narrativeEls.map((e) => e.style.textAlign === 'start' ? 'left' : e.style.textAlign))];
    const alignPass = alignments.length <= 1;
    record({
      id: 'D5.3',
      dimension: 'D5_composicion_gestalt',
      name: 'Consistencia de alineación narrativa',
      severity: 'ALTA',
      maxPoints: 4,
      pass: alignPass,
      measured: alignments.join(', ') || 'Sin bloques',
      expected: '1 solo eje de alineación entre kicker/headline/subheadline/body',
      action: `Unificar la alineación de texto (${alignments.join(' vs ')}) en un único eje consistente (ej. todo left o todo center).`,
    });

    const hlCount = visibleEls.filter((e) => e.role === 'headline').length;
    const ctaCount = visibleEls.filter((e) => e.role === 'cta').length;
    const heroCount = visibleEls.filter((e) => e.role === 'hero').length;
    const focalPass = hlCount === 1 && ctaCount <= 1 && heroCount >= 1;
    record({
      id: 'D5.4',
      dimension: 'D5_composicion_gestalt',
      name: 'Punto focal único',
      severity: 'ALTA',
      maxPoints: 4,
      pass: focalPass,
      measured: `headlines=${hlCount}, ctas=${ctaCount}, hero=${heroCount}`,
      expected: '1 headline, <= 1 cta, >= 1 hero',
      action: 'Garantizar exactamente 1 [data-role="headline"], máximo 1 [data-role="cta"] y al menos 1 [data-role="hero"].',
    });

    const hygieneIssues = [];
    for (const el of textEls) {
      if (el.style.textAlign === 'justify') hygieneIssues.push(`${el.role}:justify`);
      if (el.style.webkitTextStrokeWidth > 1) hygieneIssues.push(`${el.role}:stroke=${el.style.webkitTextStrokeWidth}px`);
      if (el.style.rotationDeg > 3) hygieneIssues.push(`${el.role}:rot=${el.style.rotationDeg}deg`);
      if ((el.role === 'headline' || el.role === 'subheadline') && el.maxCharsPerLine > profiles.tipografia.maxCharsPerLine) {
        hygieneIssues.push(`${el.role}:${el.maxCharsPerLine} chars/línea>${profiles.tipografia.maxCharsPerLine}`);
      }
    }
    record({
      id: 'D5.5',
      dimension: 'D5_composicion_gestalt',
      name: 'Higiene de composición tipográfica',
      severity: 'MEDIA',
      maxPoints: 3,
      pass: hygieneIssues.length === 0,
      measured: hygieneIssues.length ? hygieneIssues.join('; ') : 'Limpio',
      expected: 'Sin justify, sin stroke>1px, sin rotación>3°, <= 42 chars/línea',
      action: `Limpiar efectos tipográficos prohibidos: ${hygieneIssues.join(', ')}.`,
    });
  } else {
    // --- MODE B (Flat PNG pixel-only) ---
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
      name: 'Peso de archivo dentro del límite Meta',
      severity: 'MEDIA',
      maxPoints: 5,
      pass: png.byteLength <= maxBytes,
      measured: `${(png.byteLength / 1024).toFixed(1)} KB`,
      expected: `<= ${fmt.maxFileSizeMB} MB`,
      action: 'Optimizar compresión PNG sin pérdida de nitidez.',
    });

    const unsafeMax = Number((sector.maxEdgeDensityPct * 0.85).toFixed(2));
    record({
      id: 'B1.3',
      dimension: 'B_formato_y_zonas',
      name: 'Calma en zonas prohibidas de UI (Safe Zones)',
      severity: 'CRITICA',
      maxPoints: 15,
      pass: pixelMetrics.unsafeZoneEdgeDensityPct <= unsafeMax,
      measured: `${pixelMetrics.unsafeZoneEdgeDensityPct}% bordes en zona prohibida`,
      expected: `<= ${unsafeMax}%`,
      action: 'Mover texto, logos o detalles gráficos fuera de los márgenes UI de Reels/Stories.',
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
    modo: isModeA ? 'MODO_A_COMPLETO' : 'MODO_B_SOLO_PNG',
    imagen: (path.relative(process.cwd(), pngPath) || path.basename(pngPath)).replace(/\\/g, '/'),
    formato: args.formato,
    perfil: resolvedProfileId,
    sector: requestedProfile,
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

runAudit();
