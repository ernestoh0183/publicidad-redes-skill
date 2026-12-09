#!/usr/bin/env node
/**
 * extraer_linea_grafica.mjs
 * Deriva una línea gráfica completa (brand_kit.json) de forma determinista
 * a partir del logotipo de cualquier empresa (.svg o .png) y su perfil de intensidad comunicativa.
 *
 * Uso:
 *   node extraer_linea_grafica.mjs --logo <ruta.svg|png|jpg|webp> --empresa "Nombre" [--perfil estandar_universal|minimalista_premium|promo_comercial] [--temporada navidad_invierno|black_friday|san_valentin|verano_calido|aniversario_gala] --out brand_kit.json [--armonia analoga] [--modo dark|light]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  decodePng,
  extractDominantColors,
  parseCssColor,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  wcagContrast,
  relativeLuminance,
  clamp,
} from './lib/png_analyzer.mjs';
import { ensurePngBuffer } from './lib/rasterize_image.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const profilesPath = path.resolve(__dirname, '../references/PERFILES_SECTOR_Y_FORMATOS.json');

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

function extractSvgMetadata(svgPath) {
  const raw = fs.readFileSync(svgPath, 'utf8');
  let width = 0;
  let height = 0;

  const vbMatch = raw.match(/viewBox\s*=\s*["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  if (vbMatch) {
    width = Number(vbMatch[1]);
    height = Number(vbMatch[2]);
  }
  if (!width || !height) {
    const wMatch = raw.match(/<svg[^>]*\bwidth\s*=\s*["']([\d.]+)(?:px)?["']/i);
    const hMatch = raw.match(/<svg[^>]*\bheight\s*=\s*["']([\d.]+)(?:px)?["']/i);
    if (wMatch) width = Number(wMatch[1]);
    if (hMatch) height = Number(hMatch[1]);
  }
  if (!width || !height) {
    width = 400;
    height = 120;
  }

  // Extract explicit fill / stroke / stop-color / CSS color declarations
  const colorCounts = new Map();
  const attrRegex = /(?:fill|stroke|stop-color|color)\s*[:=]\s*["']?\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/gi;
  let match;
  while ((match = attrRegex.exec(raw)) !== null) {
    const parsed = parseCssColor(match[1]);
    if (!parsed || parsed.a < 0.2) continue;
    const hex = rgbToHex(parsed);
    colorCounts.set(hex, (colorCounts.get(hex) || 0) + 1);
  }

  const total = [...colorCounts.values()].reduce((a, b) => a + b, 0) || 1;
  const extracted = [...colorCounts.entries()]
    .map(([hex, count]) => {
      const rgb = parseCssColor(hex);
      return {
        hex,
        rgb,
        hsl: rgbToHsl(rgb),
        pct: Number(((count / total) * 100).toFixed(2)),
      };
    })
    .sort((a, b) => b.pct - a.pct);

  return { width, height, extracted };
}

async function extractRasterMetadata(imgPath) {
  const pngBuf = await ensurePngBuffer(imgPath);
  const png = decodePng(pngBuf);
  const extracted = extractDominantColors(png.rgba, png.width, png.height, {
    k: 6,
    excludeTransparent: true,
  });
  return { width: png.width, height: png.height, extracted };
}

function deriveHarmonicColor(baseHsl, angleOffset, targetSat, targetLight) {
  return rgbToHex(
    hslToRgb({
      h: (baseHsl.h + angleOffset + 360) % 360,
      s: clamp(targetSat, 0.05, 0.95),
      l: clamp(targetLight, 0.05, 0.95),
    })
  );
}

function makeTint(hsl, l) {
  return rgbToHex(hslToRgb({ h: hsl.h, s: clamp(hsl.s * 0.85, 0.04, 0.85), l: clamp(l, 0.04, 0.96) }));
}

function ensureAccessiblePair(fgHex, bgHex, minRatio) {
  const bgRgb = parseCssColor(bgHex);
  const bgHsl = rgbToHsl(bgRgb);
  let fgRgb = parseCssColor(fgHex);
  let ratio = wcagContrast(fgRgb, bgRgb);
  if (ratio >= minRatio) {
    return { fgHex, ratio: Number(ratio.toFixed(2)) };
  }

  // Deterministically nudge lightness away from bg luminance until WCAG passes
  const fgHsl = rgbToHsl(fgRgb);
  const goLighter = bgHsl.l < 0.5;
  for (let step = 1; step <= 40; step++) {
    const newL = goLighter
      ? clamp(fgHsl.l + step * 0.025, 0.05, 0.97)
      : clamp(fgHsl.l - step * 0.025, 0.05, 0.97);
    const candidateHex = rgbToHex(hslToRgb({ h: fgHsl.h, s: fgHsl.s, l: newL }));
    const candidateRgb = parseCssColor(candidateHex);
    const r = wcagContrast(candidateRgb, bgRgb);
    if (r >= minRatio) {
      return { fgHex: candidateHex, ratio: Number(r.toFixed(2)) };
    }
  }
  const fallback = goLighter ? '#F5F7FA' : '#0E1116';
  return {
    fgHex: fallback,
    ratio: Number(wcagContrast(parseCssColor(fallback), bgRgb).toFixed(2)),
  };
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.logo || !args.out) {
    console.error('Uso: node extraer_linea_grafica.mjs --logo <archivo.svg|png|jpg|webp> --empresa <Nombre> [--perfil estandar_universal|minimalista_premium|promo_comercial] [--temporada id] --out <brand_kit.json> [--armonia analoga|complementaria|monocromatica|complementaria_dividida] [--modo dark|light]');
    process.exit(1);
  }

  const profiles = JSON.parse(fs.readFileSync(profilesPath, 'utf8'));
  const requestedProfile = args.perfil || args.sector || 'estandar_universal';
  const resolvedProfileId = profiles.perfiles[requestedProfile]
    ? requestedProfile
    : profiles.alias_sectores?.[requestedProfile];
  const profile = resolvedProfileId ? profiles.perfiles[resolvedProfileId] : null;
  if (!profile) {
    console.error(`Perfil desconocido "${requestedProfile}". Disponibles: ${Object.keys(profiles.perfiles).join(', ')}`);
    process.exit(1);
  }

  let seasonId = null;
  let seasonDef = null;
  if (args.temporada) {
    seasonId = args.temporada;
    seasonDef = profiles.capsulas_temporada?.[seasonId] || null;
    if (!seasonDef) {
      console.error(`Temporada desconocida "${seasonId}". Disponibles: ${Object.keys(profiles.capsulas_temporada || {}).join(', ')}`);
      process.exit(1);
    }
  }

  const logoPath = path.resolve(args.logo);
  const ext = path.extname(logoPath).toLowerCase();
  const meta = ext === '.svg' ? extractSvgMetadata(logoPath) : await extractRasterMetadata(logoPath);

  if (!meta.extracted || meta.extracted.length === 0) {
    console.error('No se pudieron extraer colores del logotipo proporcionado.');
    process.exit(1);
  }

  // Separate chromatic colors (S >= 0.18 and L between 0.10 and 0.90) from neutrals
  const chromatic = meta.extracted.filter((c) => c.hsl.s >= 0.18 && c.hsl.l >= 0.10 && c.hsl.l <= 0.90);
  const neutralsFromLogo = meta.extracted.filter((c) => c.hsl.s < 0.18 || c.hsl.l < 0.10 || c.hsl.l > 0.90);

  const primaryObj = chromatic[0] || meta.extracted[0];
  const primaryHex = primaryObj.hex;
  const primaryHsl = primaryObj.hsl;

  const harmony = args.armonia || profile.defaultHarmony || 'analoga';
  let accentHex;
  let secondaryHex;

  if (chromatic.length >= 2) {
    accentHex = chromatic[1].hex;
    secondaryHex = chromatic[2]?.hex || makeTint(primaryHsl, clamp(primaryHsl.l + 0.16, 0.25, 0.72));
  } else {
    if (harmony === 'complementaria') {
      accentHex = deriveHarmonicColor(primaryHsl, 180, Math.max(primaryHsl.s, 0.65), 0.52);
      secondaryHex = deriveHarmonicColor(primaryHsl, 25, primaryHsl.s * 0.7, 0.35);
    } else if (harmony === 'complementaria_dividida') {
      accentHex = deriveHarmonicColor(primaryHsl, 150, Math.max(primaryHsl.s, 0.60), 0.56);
      secondaryHex = deriveHarmonicColor(primaryHsl, 210, primaryHsl.s * 0.75, 0.42);
    } else if (harmony === 'monocromatica') {
      accentHex = makeTint(primaryHsl, 0.68);
      secondaryHex = makeTint(primaryHsl, 0.34);
    } else {
      // analoga default
      accentHex = deriveHarmonicColor(primaryHsl, 32, Math.max(primaryHsl.s * 0.9, 0.48), 0.58);
      secondaryHex = deriveHarmonicColor(primaryHsl, -28, primaryHsl.s * 0.75, 0.36);
    }
  }

  // Undertone neutrals derived directly from primary hue (6-12% saturation)
  const darkBg = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.14, l: 0.07 }));
  const darkSurface = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.13, l: 0.12 }));
  const darkMutedText = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.10, l: 0.74 }));
  const lightText = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.10, l: 0.95 }));

  const lightBg = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.10, l: 0.96 }));
  const lightSurface = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.12, l: 0.90 }));
  const lightMutedText = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.12, l: 0.32 }));
  const darkText = rgbToHex(hslToRgb({ h: primaryHsl.h, s: 0.16, l: 0.11 }));

  // Auto-detect recommended mode from logo luminance if --modo is omitted
  const totalPct = meta.extracted.reduce((acc, c) => acc + c.pct, 0) || 1;
  const weightedLum = meta.extracted.reduce((acc, c) => acc + relativeLuminance(c.rgb) * c.pct, 0) / totalPct;
  const hasBrightWhiteStroke = meta.extracted.some((c) => c.hsl.l > 0.85 && c.pct >= 8);
  const autoMode = hasBrightWhiteStroke ? 'dark' : (weightedLum < 0.32 ? 'light' : 'dark');
  const recommendedMode = args.modo || autoMode;

  // Verify accessible WCAG pairs
  const darkPrimaryText = ensureAccessiblePair(lightText, darkBg, 4.5);
  const darkSecondaryText = ensureAccessiblePair(darkMutedText, darkBg, 4.5);
  const darkCtaBg = ensureAccessiblePair(accentHex, darkBg, 3.0).fgHex;
  const darkCtaText = ensureAccessiblePair(darkBg, darkCtaBg, 4.5);

  const lightPrimaryText = ensureAccessiblePair(darkText, lightBg, 4.5);
  const lightSecondaryText = ensureAccessiblePair(lightMutedText, lightBg, 4.5);
  const lightCtaBg = ensureAccessiblePair(primaryHex, lightBg, 3.0).fgHex;
  const lightCtaText = ensureAccessiblePair(lightBg, lightCtaBg, 4.5);

  const tintsShades = {
    primary_tint_light: makeTint(primaryHsl, 0.85),
    primary_tint_mid: makeTint(primaryHsl, 0.56),
    primary_shade_deep: makeTint(primaryHsl, 0.16),
    accent_tint_soft: makeTint(rgbToHsl(parseCssColor(accentHex)), 0.76),
  };

  let seasonalCapsule = null;
  const seasonalAllowed = [];
  if (seasonDef) {
    const darkAcc = ensureAccessiblePair(seasonDef.accent, seasonDef.bg_dark, 3.0).fgHex;
    const darkInkOnAcc = ensureAccessiblePair(seasonDef.bg_dark, darkAcc, 4.5).fgHex;
    const darkInkPrimary = ensureAccessiblePair(lightText, seasonDef.bg_dark, 4.5).fgHex;
    const lightAcc = ensureAccessiblePair(seasonDef.accent, seasonDef.bg_light, 3.0).fgHex;
    const lightInkOnAcc = ensureAccessiblePair(seasonDef.bg_light, lightAcc, 4.5).fgHex;
    const lightInkPrimary = ensureAccessiblePair(darkText, seasonDef.bg_light, 4.5).fgHex;
    seasonalCapsule = {
      id: seasonId,
      nombre: seasonDef.nombre,
      dark_mode: {
        bg: seasonDef.bg_dark,
        surface: seasonDef.surface_dark,
        accent: darkAcc,
        ink_on_accent: darkInkOnAcc,
        text_primary: darkInkPrimary,
      },
      light_mode: {
        bg: seasonDef.bg_light,
        surface: seasonDef.surface_light,
        accent: lightAcc,
        ink_on_accent: lightInkOnAcc,
        text_primary: lightInkPrimary,
      },
    };
    seasonalAllowed.push(
      seasonDef.accent,
      seasonDef.bg_dark,
      seasonDef.surface_dark,
      seasonDef.bg_light,
      seasonDef.surface_light,
      darkAcc,
      darkInkOnAcc,
      darkInkPrimary,
      lightAcc,
      lightInkOnAcc,
      lightInkPrimary
    );
  }

  const allowedSet = new Set([
    primaryHex,
    secondaryHex,
    accentHex,
    darkBg,
    darkSurface,
    darkPrimaryText.fgHex,
    darkSecondaryText.fgHex,
    darkCtaBg,
    darkCtaText.fgHex,
    lightBg,
    lightSurface,
    lightPrimaryText.fgHex,
    lightSecondaryText.fgHex,
    lightCtaBg,
    lightCtaText.fgHex,
    ...seasonalAllowed,
    ...Object.values(tintsShades),
    ...meta.extracted.map((c) => c.hex),
    '#FFFFFF',
    '#000000',
  ]);

  const brandKit = {
    version: '2.1.0',
    company: args.empresa || path.basename(logoPath, ext),
    profile: resolvedProfileId,
    sector: requestedProfile,
    harmony,
    recommended_mode: recommendedMode,
    seasonal_capsule: seasonalCapsule,
    logo: {
      file: path.basename(logoPath),
      width: meta.width,
      height: meta.height,
      aspectRatio: Number((meta.width / meta.height).toFixed(4)),
      extractedColors: meta.extracted.map((c) => ({ hex: c.hex, pct: c.pct })),
      neutralsDetected: neutralsFromLogo.map((c) => c.hex),
    },
    palette: {
      primary: primaryHex,
      secondary: secondaryHex,
      accent: accentHex,
      tints_shades: tintsShades,
      neutrals: {
        dark_bg: darkBg,
        dark_surface: darkSurface,
        dark_text_primary: darkPrimaryText.fgHex,
        dark_text_muted: darkSecondaryText.fgHex,
        light_bg: lightBg,
        light_surface: lightSurface,
        light_text_primary: lightPrimaryText.fgHex,
        light_text_muted: lightSecondaryText.fgHex,
      },
      allowedHexList: [...allowedSet],
    },
    roles_60_30_10: {
      dark_mode: {
        dominant_60_bg: darkBg,
        structural_30_surface: darkSurface,
        structural_30_brand: primaryHex,
        accent_10_highlight: darkCtaBg,
        accent_10_surface: darkCtaBg,
        accent_10_ink_on_surface: darkCtaText.fgHex,
        accent_10_cta_bg: darkCtaBg,
        accent_10_cta_text: darkCtaText.fgHex,
        text_primary: darkPrimaryText.fgHex,
        text_secondary: darkSecondaryText.fgHex,
      },
      light_mode: {
        dominant_60_bg: lightBg,
        structural_30_surface: lightSurface,
        structural_30_brand: primaryHex,
        accent_10_highlight: lightCtaBg,
        accent_10_surface: lightCtaBg,
        accent_10_ink_on_surface: lightCtaText.fgHex,
        accent_10_cta_bg: lightCtaBg,
        accent_10_cta_text: lightCtaText.fgHex,
        text_primary: lightPrimaryText.fgHex,
        text_secondary: lightSecondaryText.fgHex,
      },
    },
    wcag_verified_pairs: [
      { nombre: 'dark_text_on_bg', fg: darkPrimaryText.fgHex, bg: darkBg, ratio: darkPrimaryText.ratio, minRequired: 4.5, pass: darkPrimaryText.ratio >= 4.5 },
      { nombre: 'dark_muted_on_bg', fg: darkSecondaryText.fgHex, bg: darkBg, ratio: darkSecondaryText.ratio, minRequired: 4.5, pass: darkSecondaryText.ratio >= 4.5 },
      { nombre: 'dark_cta_text_on_cta', fg: darkCtaText.fgHex, bg: darkCtaBg, ratio: darkCtaText.ratio, minRequired: 4.5, pass: darkCtaText.ratio >= 4.5 },
      { nombre: 'light_text_on_bg', fg: lightPrimaryText.fgHex, bg: lightBg, ratio: lightPrimaryText.ratio, minRequired: 4.5, pass: lightPrimaryText.ratio >= 4.5 },
      { nombre: 'light_muted_on_bg', fg: lightSecondaryText.fgHex, bg: lightBg, ratio: lightSecondaryText.ratio, minRequired: 4.5, pass: lightSecondaryText.ratio >= 4.5 },
      { nombre: 'light_cta_text_on_cta', fg: lightCtaText.fgHex, bg: lightCtaBg, ratio: lightCtaText.ratio, minRequired: 4.5, pass: lightCtaText.ratio >= 4.5 },
    ],
    typography: {
      maxFontFamilies: profile.maxFontFamilies,
      displayFamily: profile.recommendedFonts.display,
      bodyFamily: profile.recommendedFonts.body,
      scale_1080px: profiles.tipografia,
    },
    logo_rules: profiles.reglas_logo || {
      clearSpaceRatio: 0.25,
      minWidthPct: 8,
      maxWidthPct: 25,
      maxHeightPct: 10,
      maxAreaPct: 3.5,
      maxDistortionPct: 2,
      topAnchorMaxFraction: 0.25,
      bottomSignoffFraction: 0.18,
    },
    profile_thresholds: profile,
    sector_thresholds: profile,
  };

  const outPath = path.resolve(args.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(brandKit, null, 2), 'utf8');

  console.log(`\n✅ Línea gráfica generada para "${brandKit.company}" (Perfil: ${resolvedProfileId})`);
  console.log(`   Primario: ${primaryHex} | Secundario: ${secondaryHex} | Acento: ${accentHex} | Armonía: ${harmony}`);
  console.log(`   Modo recomendado: ${recommendedMode} | Fondo 60%: ${recommendedMode === 'dark' ? darkBg : lightBg}`);
  console.log(`   Archivo guardado: ${outPath}\n`);
}

main().catch((err) => {
  console.error('❌ Error en extraer_linea_grafica.mjs:', err.message);
  process.exit(1);
});