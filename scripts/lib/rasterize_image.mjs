import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function detectMimeType(filePath, raw) {
  if (raw.length >= 3 && raw[0] === 0xff && raw[1] === 0xd8 && raw[2] === 0xff) return 'image/jpeg';
  if (raw.length >= 12 && raw.subarray(0, 4).toString('ascii') === 'RIFF' && raw.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.avif') return 'image/avif';
  return 'image/png';
}

export function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No se encontró Chrome ni Edge instalado. Defina CHROME_PATH.');
}

/**
 * Ensures any raster image (.png, .jpg, .jpeg, .webp) is returned as a PNG Buffer.
 * If the file is already PNG, returns the buffer immediately with zero overhead.
 */
export async function ensurePngBuffer(filePath) {
  const absPath = path.resolve(filePath);
  const raw = fs.readFileSync(absPath);
  if (raw.length >= 8 && raw.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return raw;
  }

  const browserPath = findBrowserExecutable();
  const tempUserDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-raster-'));
  let proc = null;
  let ws = null;

  try {
    proc = spawn(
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
        `--user-data-dir=${tempUserDir}`,
        'about:blank',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );

    const wsEndpoint = await new Promise((resolve, reject) => {
      let stderrBuf = '';
      const timeout = setTimeout(() => {
        reject(new Error(`Timeout esperando navegador para convertir ${path.basename(absPath)} a PNG.`));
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
        reject(new Error(`Navegador terminó con código ${code}.`));
      });
    });

    const port = wsEndpoint.match(/127\.0\.0\.1:(\d+)/)[1];
    let pageWsUrl = null;
    for (let i = 0; i < 20; i++) {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
      if (pageTarget?.webSocketDebuggerUrl) {
        pageWsUrl = pageTarget.webSocketDebuggerUrl;
        break;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!pageWsUrl) throw new Error('No se encontró target CDP para rasterizar imagen.');

    ws = new WebSocket(pageWsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', (e) => reject(new Error(`WebSocket CDP error: ${e.message || e}`)), { once: true });
    });

    let nextId = 1;
    const pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
    const send = (method, params = {}) => {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    };

    await send('Runtime.enable');
    const mime = detectMimeType(absPath, raw);
    const dataUri = JSON.stringify(`data:${mime};base64,${raw.toString('base64')}`);
    const res = await send('Runtime.evaluate', {
      expression: `(async () => {
        const img = new Image();
        img.src = ${dataUri};
        await new Promise((ok, fail) => { img.onload = ok; img.onerror = () => fail(new Error('No se pudo cargar la imagen')); });
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        return c.toDataURL('image/png').split(',')[1];
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });

    if (res.exceptionDetails) {
      throw new Error(`No se pudo convertir imagen a PNG: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return Buffer.from(res.result.value, 'base64');
  } finally {
    try { ws?.close(); } catch {}
    try { proc?.kill('SIGKILL'); } catch {}
    try { fs.rmSync(tempUserDir, { recursive: true, force: true }); } catch {}
  }
}