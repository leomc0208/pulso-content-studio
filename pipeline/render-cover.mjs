// Generador automático de portadas TikTok 3:4 (1080×1440) para Pulso-POS (9 AM) y Sitcom Dev × Gemini (7 PM).
// Usa Chromium headless + la plantilla `video-templates/cover-3x4/index.html` ($0/mes, sin APIs externas).

import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { findEpisode } from './episodes.mjs';
import { buildKineticSpecForEpisode } from './pulso-kinetic-catalog.mjs';

const execFileAsync = promisify(execFile);

const scriptPath = process.env.SCRIPT_IN || path.resolve('renders/script.json');
const outDir = path.resolve(process.env.COVER_OUT_DIR || 'renders');
const outJpg = path.resolve(process.env.COVER_OUT || path.join(outDir, 'cover.jpg'));
const rawPng = path.join(outDir, 'cover-raw.png');

const templateHtmlPath = path.resolve('video-templates/cover-3x4/index.html');
const brandDir = path.resolve('video-templates/pulso-demo-kinetic/assets/brand');
const vendorDir = path.resolve('video-templates/sitcom-gemini/assets/vendor');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function splitHeadline(rawTitle = '') {
  const clean = String(rawTitle || '').replace(/\s+/g, ' ').trim().toUpperCase();
  if (!clean) return ['PULSO-POS', 'EN VIVO'];

  // Si tiene "=" o ":", cortar naturalmente en ese símbolo
  for (const sep of [' = ', ': ', ' · ', ' → ']) {
    const idx = clean.indexOf(sep);
    if (idx > 0 && idx < clean.length - sep.length) {
      return [clean.slice(0, idx).trim(), `${sep.trim() === '=' ? '= ' : ''}${clean.slice(idx + sep.length).trim()}`];
    }
  }

  const words = clean.split(' ');
  if (words.length === 1) return [words[0], 'EN VIVO'];
  if (words.length === 2) return [words[0], words[1]];

  // Partición equilibrada por longitud de caracteres en 2 líneas
  let bestIdx = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const diff = Math.abs(l1.length - l2.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
}

function buildCoverData(script, episode) {
  const series =
    script.series === 'sitcom_gemini' || script.pillar === 'sitcom_gemini'
      ? 'sitcom_gemini'
      : script.series === 'pulso_ad' || script.pillar === 'pulso_ad'
        ? 'pulso_ad'
        : 'pulso_demo';

  const epNum = String(episode?.number || script.episode_number || 1).padStart(2, '0');
  const rawTitle = script.cover_title || episode?.cover_title || script.topic || episode?.title || '';
  const [line1, line2] = splitHeadline(rawTitle);

  if (series === 'sitcom_gemini') {
    const screens = episode?.sitcom_spec?.screens || script.sitcom_spec?.screens || [];
    const chosen =
      screens.find((s) => /alert-box\s+error/.test(s.html || '')) ||
      screens[1] ||
      screens[0] || { title: 'terminal · zsh', html: '<div class="alert-box error">ERROR CRÍTICO</div>' };

    return {
      series: 'sitcom_gemini',
      badge: `DEV × GEMINI · EP ${epNum}`,
      line1,
      line2,
      screenTitle: chosen.title || 'terminal · zsh',
      screenHtml: chosen.html || '',
    };
  }

  // Pulso-POS 9:00 AM (o 2:00 PM si se reactiva)
  const spec = buildKineticSpecForEpisode(episode, script);
  const intro = spec.scenes?.find((s) => s.type === 'intro') || {};
  const summary = spec.scenes?.find((s) => s.type === 'summary_filter') || {};
  const section = String(spec.sectionLabel || episode?.module || 'PULSO-POS').split('·')[0].trim().toUpperCase();

  const rows = (intro.items || []).slice(0, 3).map((it) => ({
    avatar: it.avatar || '✓',
    title: it.title || '',
    sub: it.sub || '',
    value: it.value || '',
    tone: it.tone || '',
  }));

  return {
    series,
    badge: `CAP ${epNum} · ${section}`,
    line1,
    line2,
    cardTitle: episode?.title || script.topic || 'Pulso-POS',
    cardSub: episode?.module || 'Control total desde tu celular',
    kpiLabel: summary.kpiLeftLabel || 'TASA BCV',
    kpiValue: summary.kpiLeftValue || 'EN VIVO',
    rows: rows.length
      ? rows
      : [
          { avatar: '$', title: 'Dólares y Bolívares', sub: 'Cálculo automático BCV', value: 'Exacto', tone: 'green' },
          { avatar: 'WA', title: 'Avisos por WhatsApp', sub: 'Comprobantes en 1 toque', value: 'Rápido', tone: 'blue' },
          { avatar: '✓', title: 'Balance en tiempo real', sub: 'Cero cuadernos perdidos', value: '100%', tone: 'green' },
        ],
  };
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/opt/google/chrome/chrome',
  ].filter(Boolean);

  for (const bin of candidates) {
    if (await exists(bin)) return bin;
  }

  // Buscar en Playwright / HyperFrames cache
  try {
    const { stdout } = await execFileAsync('bash', [
      '-lc',
      'find /opt/ms-playwright ~/.cache/ms-playwright ~/.cache/hyperframes -maxdepth 5 -type f \\( -name chrome -o -name chromium -o -name chrome-headless-shell \\) 2>/dev/null | head -n 1',
    ]);
    const found = stdout.trim();
    if (found && (await exists(found))) return found;
  } catch {
    // ignore
  }
  throw new Error('No se encontró un binario de Chrome/Chromium para generar la portada 3:4.');
}

async function startServer(renderedHtml) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);

      if (pathname === '/' || pathname === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderedHtml);
        return;
      }

      if (pathname === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }

      let filePath = null;
      if (pathname.startsWith('/brand/')) {
        filePath = path.join(brandDir, path.basename(pathname));
      } else if (pathname.startsWith('/vendor/')) {
        filePath = path.join(vendorDir, path.basename(pathname));
      }

      if (filePath && (await exists(filePath))) {
        const ext = path.extname(filePath).toLowerCase();
        const buf = await fs.readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(buf);
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    } catch (err) {
      res.writeHead(500);
      res.end(String(err.message));
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}/` };
}

async function main() {
  const script = JSON.parse(await fs.readFile(scriptPath, 'utf8'));
  const episode = findEpisode(script.episode_id) || null;
  const coverData = buildCoverData(script, episode);

  const template = await fs.readFile(templateHtmlPath, 'utf8');
  const renderedHtml = template.replace('__COVER_DATA_JSON__', JSON.stringify(coverData));

  await fs.mkdir(outDir, { recursive: true });
  const chromeBin = await findChromeBinary();
  const { server, url } = await startServer(renderedHtml);

  try {
    console.log(`[cover] Generando portada 3:4 (${coverData.series}) con ${chromeBin}...`);
    await execFileAsync(chromeBin, [
      '--headless=new',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--hide-scrollbars',
      '--window-size=1080,1440',
      '--force-device-scale-factor=1',
      '--virtual-time-budget=4500',
      `--screenshot=${rawPng}`,
      url,
    ], { timeout: 60000 });

    await execFileAsync('ffmpeg', ['-v', 'error', '-y', '-i', rawPng, '-q:v', '2', outJpg]);
    await fs.rm(rawPng, { force: true });

    const stat = await fs.stat(outJpg);
    if (stat.size < 25_000) {
      throw new Error(`Portada demasiado pequeña (${stat.size} bytes)`);
    }

    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height',
      '-of', 'csv=s=x:p=0',
      outJpg,
    ]);
    const dims = stdout.trim();
    if (dims !== '1080x1440') {
      throw new Error(`Dimensiones inesperadas de portada: ${dims} (esperado 1080x1440)`);
    }

    console.log(`[cover] OK -> ${outJpg} (${dims}, ${Math.round(stat.size / 1024)} KB)`);
  } finally {
    await fs.rm(rawPng, { force: true }).catch(() => {});
    server.close();
  }
}

main().catch((err) => {
  console.error('[cover] ERROR:', err);
  process.exit(1);
});
