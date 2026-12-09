#!/usr/bin/env node
/**
 * renderizar_pieza.mjs
 * Renderiza una pieza publicitaria HTML/CSS/SVG a PNG de resolución exacta usando
 * Chrome/Edge headless vía CDP nativo (Node 24 fetch + WebSocket, cero dependencias).
 * Extrae telemetría exacta del DOM y opcionalmente genera una vista debug de zonas seguras.
 *
 * Uso:
 *   node renderizar_pieza.mjs --html pieza.html --formato ig_reel_story --out salida.png [--telemetry salida.telemetry.json] [--debug-safezone debug.png]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findBrowserExecutable } from './lib/rasterize_image.mjs';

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

// findBrowserExecutable imported from ./lib/rasterize_image.mjs

async function launchBrowserAndConnect(browserPath, width, height, userDataDir) {
  const proc = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--remote-debugging-port=0',
      '--remote-allow-origins=*',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${width},${height}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  const wsEndpoint = await new Promise((resolve, reject) => {
    let stderrBuf = '';
    const timeout = setTimeout(() => {
      reject(new Error(`Timeout esperando puerto CDP de navegador. stderr:\n${stderrBuf}`));
    }, 15000);

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[^\s\r\n]+)/);
      if (m) {
        clearTimeout(timeout);
        resolve(m[1]);
      }
    });

    proc.on('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`Navegador terminó prematuramente con código ${code}.\n${stderrBuf}`));
    });
  });

  const portMatch = wsEndpoint.match(/127\.0\.0\.1:(\d+)/);
  const port = portMatch[1];

  let pageWsUrl = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await res.json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    if (pageTarget && pageTarget.webSocketDebuggerUrl) {
      pageWsUrl = pageTarget.webSocketDebuggerUrl;
      break;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!pageWsUrl) {
    throw new Error('No se encontró target de página CDP.');
  }

  const ws = new WebSocket(pageWsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', (e) => reject(new Error(`Error WebSocket CDP: ${e.message || e}`)), { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const eventListeners = new Map();

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`CDP error (${msg.error.code}): ${msg.error.message}`));
      else resolve(msg.result);
    } else if (msg.method && eventListeners.has(msg.method)) {
      for (const cb of eventListeners.get(msg.method)) cb(msg.params);
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function once(method) {
    return new Promise((resolve) => {
      const list = eventListeners.get(method) || [];
      const wrapper = (params) => {
        const remaining = (eventListeners.get(method) || []).filter((fn) => fn !== wrapper);
        eventListeners.set(method, remaining);
        resolve(params);
      };
      list.push(wrapper);
      eventListeners.set(method, list);
    });
  }

  return { proc, ws, send, once };
}

function buildTelemetryScript(expectedW, expectedH) {
  return `(async () => {
    await document.fonts.ready;
    const imgs = Array.from(document.images || []);
    await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; })));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    const docEl = document.documentElement;
    const bodyEl = document.body;
    const canvasEl = document.querySelector('.canvas');
    const getAttr = (name) =>
      canvasEl?.getAttribute(name) || bodyEl.getAttribute(name) || docEl.getAttribute(name) || null;
    const canvasW = ${expectedW};
    const canvasH = ${expectedH};

    const roleEls = Array.from(document.querySelectorAll('[data-role]'));
    const elements = roleEls.map((el, idx) => {
      const role = el.getAttribute('data-role');
      const rect = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const rawLines = (el.innerText || el.textContent || '').split(/\\r?\\n/).map((l) => l.trim()).filter(Boolean);
      const listLineCount = rawLines.filter((l) => /^([-–—*•✓✔☑★]|\\d+[.)])\\s+/.test(l)).length;
      const rawText = rawLines.join(' ').replace(/\\s+/g, ' ').trim();
      const words = rawText ? rawText.split(/\\s+/).filter(Boolean) : [];
      const fontSize = parseFloat(cs.fontSize) || 0;
      const lineHeightRaw = cs.lineHeight === 'normal' ? fontSize * 1.2 : parseFloat(cs.lineHeight) || fontSize * 1.2;
      const letterSpacingRaw = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) || 0;
      const fontWeightNum = parseInt(cs.fontWeight, 10) || (cs.fontWeight === 'bold' ? 700 : 400);

      // Estimate max chars per visual line using inner height minus vertical padding
      let maxCharsPerLine = rawText.length;
      if (rawText.length > 0 && fontSize > 0 && rect.width > 0) {
        const padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
        const contentH = Math.max(lineHeightRaw, rect.height - padV);
        const estLines = Math.max(1, Math.round(contentH / Math.max(1, lineHeightRaw)));
        maxCharsPerLine = Math.ceil(rawText.length / estLines);
      }

      // Parse rotation angle from computed transform matrix
      let rotationDeg = 0;
      if (cs.transform && cs.transform !== 'none') {
        const m = cs.transform.match(/matrix\\(([^)]+)\\)/);
        if (m) {
          const vals = m[1].split(',').map(Number);
          rotationDeg = Math.abs(Math.atan2(vals[1], vals[0]) * (180 / Math.PI));
        }
      }

      // Natural vs rendered dimensions for img or svg
      let mediaCheck = null;
      const imgEl = el.tagName.toLowerCase() === 'img' ? el : el.querySelector('img');
      const svgEl = el.tagName.toLowerCase() === 'svg' ? el : el.querySelector('svg');
      if (imgEl) {
        const ir = imgEl.getBoundingClientRect();
        const natRatio = imgEl.naturalHeight ? imgEl.naturalWidth / imgEl.naturalHeight : 1;
        const renRatio = ir.height ? ir.width / ir.height : 1;
        mediaCheck = {
          kind: 'img',
          naturalWidth: imgEl.naturalWidth,
          naturalHeight: imgEl.naturalHeight,
          renderedWidth: ir.width,
          renderedHeight: ir.height,
          upscaleFactor: imgEl.naturalWidth ? Number((ir.width / imgEl.naturalWidth).toFixed(3)) : 1,
          aspectDistortionPct: Number((Math.abs(renRatio - natRatio) / Math.max(0.001, natRatio) * 100).toFixed(2))
        };
      } else if (svgEl) {
        const sr = svgEl.getBoundingClientRect();
        const vb = svgEl.viewBox && svgEl.viewBox.baseVal && svgEl.viewBox.baseVal.width > 0
          ? svgEl.viewBox.baseVal
          : { width: parseFloat(svgEl.getAttribute('width')) || sr.width, height: parseFloat(svgEl.getAttribute('height')) || sr.height };
        const natRatio = vb.height ? vb.width / vb.height : 1;
        const renRatio = sr.height ? sr.width / sr.height : 1;
        mediaCheck = {
          kind: 'svg',
          naturalWidth: vb.width,
          naturalHeight: vb.height,
          renderedWidth: sr.width,
          renderedHeight: sr.height,
          upscaleFactor: 1,
          aspectDistortionPct: Number((Math.abs(renRatio - natRatio) / Math.max(0.001, natRatio) * 100).toFixed(2))
        };
      }

      const primaryFont = (cs.fontFamily || '').split(',')[0].replace(/["']/g, '').trim();

      const parseAlpha = (cStr) => {
        if (!cStr || cStr === 'transparent') return 0;
        const m = cStr.match(/rgba?\\([^,]+[,\\s]+[^,]+[,\\s]+[^,/)]+(?:,|\\/)\\s*([\\d.]+)\\)/i);
        return m ? parseFloat(m[1]) : 1;
      };
      const bgAlpha = Number(parseAlpha(cs.backgroundColor).toFixed(3));
      const borderWidths = [
        parseFloat(cs.borderTopWidth) || 0,
        parseFloat(cs.borderRightWidth) || 0,
        parseFloat(cs.borderBottomWidth) || 0,
        parseFloat(cs.borderLeftWidth) || 0,
      ];
      const borderSidesCount = borderWidths.filter((w) => w >= 1).length;
      const borderRadiusPx = Number((parseFloat(cs.borderTopLeftRadius) || 0).toFixed(2));
      const hasBoxShadow = Boolean(cs.boxShadow && cs.boxShadow !== 'none');
      const isFakeButtonBox = (role === 'cta' || role === 'closing') && (bgAlpha >= 0.45 || borderSidesCount >= 3);

      return {
        index: idx,
        id: el.id || null,
        role,
        tag: el.tagName.toLowerCase(),
        visible: cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 && rect.width > 0 && rect.height > 0,
        rect: {
          x: Number(rect.left.toFixed(2)),
          y: Number(rect.top.toFixed(2)),
          width: Number(rect.width.toFixed(2)),
          height: Number(rect.height.toFixed(2)),
          right: Number(rect.right.toFixed(2)),
          bottom: Number(rect.bottom.toFixed(2))
        },
        text: rawText,
        wordCount: words.length,
        charCount: rawText.length,
        listLineCount,
        maxCharsPerLine,
        style: {
          fontFamily: primaryFont,
          fontSize,
          fontWeight: fontWeightNum,
          lineHeightPx: Number(lineHeightRaw.toFixed(2)),
          leadingRatio: fontSize ? Number((lineHeightRaw / fontSize).toFixed(3)) : 1.2,
          letterSpacingPx: Number(letterSpacingRaw.toFixed(2)),
          letterSpacingEm: fontSize ? Number((letterSpacingRaw / fontSize).toFixed(3)) : 0,
          textTransform: cs.textTransform,
          textAlign: cs.textAlign,
          color: cs.color,
          backgroundColor: cs.backgroundColor,
          bgAlpha,
          borderColor: cs.borderColor,
          borderStyle: cs.borderTopStyle || 'none',
          borderSidesCount,
          borderRadiusPx,
          hasBoxShadow,
          isFakeButtonBox,
          fontVariantNumeric: cs.fontVariantNumeric || 'normal',
          webkitTextStrokeWidth: parseFloat(cs.webkitTextStrokeWidth) || 0,
          rotationDeg: Number(rotationDeg.toFixed(2))
        },
        mediaCheck
      };
    });

    // Collect explicit graphic colors from visible elements
    const colorSamples = [];
    const rootBg = getComputedStyle(bodyEl).backgroundColor;
    if (rootBg && rootBg !== 'rgba(0, 0, 0, 0)') colorSamples.push({ source: 'body.backgroundColor', color: rootBg });
    if (canvasEl) {
      const cBg = getComputedStyle(canvasEl).backgroundColor;
      if (cBg && cBg !== 'rgba(0, 0, 0, 0)' && cBg !== 'transparent') {
        colorSamples.push({ source: 'canvas.backgroundColor', color: cBg });
      }
    }
    for (const el of elements) {
      if (!el.visible || el.role === 'hero' || el.role === 'scrim') continue;
      if (el.text && el.style.color) colorSamples.push({ source: el.role + '.color', color: el.style.color });
      if (el.style.backgroundColor && el.style.backgroundColor !== 'rgba(0, 0, 0, 0)' && el.style.backgroundColor !== 'transparent') {
        colorSamples.push({ source: el.role + '.backgroundColor', color: el.style.backgroundColor });
      }
      if (el.style.borderSidesCount > 0 && el.style.borderColor) {
        colorSamples.push({ source: el.role + '.borderColor', color: el.style.borderColor });
      }
    }

    return {
      canvas: {
        expectedWidth: canvasW,
        expectedHeight: canvasH,
        scrollWidth: Math.max(docEl.scrollWidth, bodyEl.scrollWidth),
        scrollHeight: Math.max(docEl.scrollHeight, bodyEl.scrollHeight),
        allowNoLogo: getAttr('data-no-logo') === 'true',
        logoPositionIntent: getAttr('data-logo-position') || 'top',
        archetype: getAttr('data-arquetipo') || null
      },
      elements,
      colorSamples
    };
  })()`;
}

function buildSafeZoneOverlayScript(fmt) {
  const sz = fmt.safeZone;
  const w = fmt.width;
  const h = fmt.height;
  const forbiddenHtml = (fmt.forbiddenRects || [])
    .map(
      (fr) =>
        `<div style="position:absolute;left:${fr.x}px;top:${fr.y}px;width:${fr.width}px;height:${fr.height}px;background:rgba(217,45,140,0.28);border:2px dashed #FF66B2;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:12px;text-align:center;color:#fff;font:700 18px sans-serif;">${fr.label || 'ZONA ICONOS UI'}</div>`
    )
    .join('');

  return `(() => {
    const o = document.createElement('div');
    o.id = '__safezone_debug_overlay__';
    o.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:999999;';
    o.innerHTML = \`
      <div style="position:absolute;top:0;left:0;right:0;height:${sz.top}px;background:rgba(255,40,40,0.28);border-bottom:3px dashed #FF4D4D;display:flex;align-items:flex-end;justify-content:center;color:#fff;font:700 22px sans-serif;padding-bottom:10px;">ZONA PROHIBIDA SUPERIOR (${sz.top}px)</div>
      <div style="position:absolute;bottom:0;left:0;right:0;height:${sz.bottom}px;background:rgba(255,40,40,0.28);border-top:3px dashed #FF4D4D;display:flex;align-items:flex-start;justify-content:center;color:#fff;font:700 22px sans-serif;padding-top:12px;">ZONA PROHIBIDA INFERIOR (${sz.bottom}px — Caption / Audio / CTA Plataforma)</div>
      <div style="position:absolute;top:${sz.top}px;bottom:${sz.bottom}px;left:0;width:${sz.left}px;background:rgba(255,165,0,0.22);border-right:2px dashed #FFA500;"></div>
      <div style="position:absolute;top:${sz.top}px;bottom:${sz.bottom}px;right:0;width:${sz.right}px;background:rgba(255,165,0,0.22);border-left:2px dashed #FFA500;"></div>
      ${forbiddenHtml}
      <div style="position:absolute;top:${sz.top}px;left:${sz.left}px;width:${w - sz.left - sz.right}px;height:${h - sz.top - sz.bottom}px;border:3px solid #2EE59D;box-sizing:border-box;"></div>
    \`;
    document.body.appendChild(o);
  })()`;
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.html || !args.formato || !args.out) {
    console.error('Uso: node renderizar_pieza.mjs --html <pieza.html> --formato <formato> --out <salida.png> [--telemetry salida.telemetry.json] [--debug-safezone debug.png]');
    process.exit(1);
  }

  const profiles = JSON.parse(fs.readFileSync(profilesPath, 'utf8'));
  const resolvedFmtId = profiles.formatos[args.formato]
    ? args.formato
    : profiles.alias_formatos?.[args.formato];
  const fmt = resolvedFmtId ? profiles.formatos[resolvedFmtId] : null;
  if (!fmt) {
    console.error(`Formato desconocido "${args.formato}". Disponibles: ${Object.keys(profiles.formatos).join(', ')}`);
    process.exit(1);
  }

  const htmlPath = path.resolve(args.html);
  const outPngPath = path.resolve(args.out);
  const telemetryPath = args.telemetry ? path.resolve(args.telemetry) : outPngPath.replace(/\.png$/i, '.telemetry.json');
  const debugPngPath = args['debug-safezone'] ? path.resolve(args['debug-safezone']) : null;

  const browserPath = findBrowserExecutable();
  const tempUserDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ad-render-'));
  let session = null;

  try {
    session = await launchBrowserAndConnect(browserPath, fmt.width, fmt.height, tempUserDir);
    const { send, once } = session;

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: fmt.width,
      height: fmt.height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const loadDone = once('Page.loadEventFired');
    await send('Page.navigate', { url: pathToFileURL(htmlPath).href });
    await loadDone;

    const evalRes = await send('Runtime.evaluate', {
      expression: buildTelemetryScript(fmt.width, fmt.height),
      awaitPromise: true,
      returnByValue: true,
    });

    if (evalRes.exceptionDetails) {
      throw new Error(`Error evaluando telemetría DOM: ${JSON.stringify(evalRes.exceptionDetails)}`);
    }

    const telemetry = evalRes.result.value;
    telemetry.formato = resolvedFmtId;
    telemetry.formatoSolicitado = args.formato;
    telemetry.htmlFile = path.basename(htmlPath);

    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: fmt.width, height: fmt.height, scale: 1 },
    });

    fs.mkdirSync(path.dirname(outPngPath), { recursive: true });
    fs.writeFileSync(outPngPath, Buffer.from(shot.data, 'base64'));
    fs.writeFileSync(telemetryPath, JSON.stringify(telemetry, null, 2), 'utf8');

    if (debugPngPath) {
      await send('Runtime.evaluate', {
        expression: buildSafeZoneOverlayScript(fmt),
        returnByValue: true,
      });
      const debugShot = await send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 0, width: fmt.width, height: fmt.height, scale: 1 },
      });
      fs.writeFileSync(debugPngPath, Buffer.from(debugShot.data, 'base64'));
    }

    console.log(`✅ Renderizado ${fmt.width}×${fmt.height}px (${args.formato}) -> ${outPngPath}`);
    console.log(`   Telemetría DOM -> ${telemetryPath}`);
    if (debugPngPath) console.log(`   Overlay SafeZone -> ${debugPngPath}`);
  } finally {
    if (session) {
      try { session.ws.close(); } catch {}
      try { session.proc.kill('SIGKILL'); } catch {}
    }
    try { fs.rmSync(tempUserDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error('❌ Error en renderizar_pieza.mjs:', err.message);
  process.exit(1);
});