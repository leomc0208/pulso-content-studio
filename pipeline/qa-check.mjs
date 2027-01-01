// Agente 4: Control de Calidad / Corrector (QA Visual + Audio + HTML)
// Verifica:
// 1. HTML sin placeholders, assets existentes en disco y sin play()/pause() prohibidos en <video>.
// 2. MP4 final 1080×1920, duración válida, tamaño > 100 KB y audio real no mudo (volumedetect).
// 3. Inspección visual de frames con FFmpeg rawvideo RGB:
//    - Detecta recorte / borde gris (#808080) o pantallas vacías en clips demo-flow y dentro del iPhone.
//    - Detecta si el video dentro del iPhone se quedó congelado (motion delta entre 2 momentos).
// Sale con código != 0 si algo falla para bloquear la subida y no mostrar videos rotos en la Oficina 3D.

import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { logEvent, updateAgent, updateJob } from './firebase.mjs';

const execFileAsync = promisify(execFile);

const mp4Path = process.env.MP4_PATH || path.resolve('renders/output.mp4');
const projectDir = path.resolve(path.dirname(process.env.HTML_PATH || path.resolve('renders/project/index.html')));
const htmlPath = process.env.HTML_PATH || path.join(projectDir, 'index.html');
const scriptPath = process.env.SCRIPT_IN || path.resolve('renders/script.json');

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function checkHtml(errors, warnings, skipRender) {
  const html = await fs.readFile(htmlPath, 'utf8');
  const leftover = html.match(/__[A-Z0-9_]+__/g);
  if (leftover?.length) {
    errors.push(`Placeholders sin reemplazar en HTML: ${[...new Set(leftover)].join(', ')}`);
  }

  // Prohibido play()/pause()/crossorigin en <video> según contrato de HyperFrames
  if (/<video[^>]*crossorigin/i.test(html)) {
    errors.push('Se encontró crossorigin prohibido en etiqueta <video>');
  }
  if (/document\.querySelector.*\.play\(|vid-.*\.play\(/.test(html)) {
    errors.push('Se encontró .play() prohibido sobre <video> en HTML');
  }

  // Verificar que los assets locales referenciados existan en disco
  const srcMatches = [...html.matchAll(/(?:src)="(assets\/[^"]+)"/g)].map((m) => m[1]);
  const missing = [];
  for (const rel of new Set(srcMatches)) {
    if (skipRender && rel.startsWith('assets/clips/')) continue;
    if (!(await exists(path.join(projectDir, rel)))) {
      missing.push(rel);
    }
  }
  if (missing.length) {
    errors.push(`Assets faltantes en composición: ${missing.slice(0, 5).join(', ')}`);
  }

  // Extraer intervalos de pasos de video para la inspección visual del MP4
  const stepWindows = [];
  const videoRegex = /<video[^>]*id="(vid-[^"]+)"[^>]*data-start="([0-9.]+)"[^>]*data-duration="([0-9.]+)"/g;
  let m;
  while ((m = videoRegex.exec(html)) !== null) {
    stepWindows.push({
      id: m[1],
      start: parseFloat(m[2]),
      duration: parseFloat(m[3]),
    });
  }
  if (!stepWindows.length && /pulso-demo-live/.test(html)) {
    warnings.push('Composición híbrida sin etiquetas <video> detectadas');
  }
  return stepWindows;
}

async function extractRawFrame(videoFile, timeSec, outW, outH, cropExpr = null) {
  const vfParts = [];
  if (cropExpr) vfParts.push(cropExpr);
  vfParts.push(`scale=${outW}:${outH}:flags=bilinear`);
  const { stdout } = await execFileAsync(
    'ffmpeg',
    [
      '-v', 'error',
      '-ss', Math.max(0, timeSec).toFixed(3),
      '-i', videoFile,
      '-frames:v', '1',
      '-vf', vfParts.join(','),
      '-f', 'rawvideo',
      '-pix_fmt', 'rgb24',
      'pipe:1',
    ],
    { encoding: 'buffer', maxBuffer: outW * outH * 4 + 1024 }
  );
  if (!stdout || stdout.length < outW * outH * 3) {
    throw new Error(`No se pudo extraer frame (${timeSec.toFixed(2)}s) de ${path.basename(videoFile)}`);
  }
  return stdout;
}

function analyzeRegion(buf, w, x0, y0, x1, y1) {
  let count = 0;
  let grayCount = 0;
  let sum = 0;
  let sumSq = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 3;
      const r = buf[i];
      const g = buf[i + 1];
      const b = buf[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      sum += lum;
      sumSq += lum * lum;
      // Detecta el típico relleno gris #808080 de Playwright record_video_size mismatch
      if (Math.abs(r - 128) <= 14 && Math.abs(g - 128) <= 14 && Math.abs(b - 128) <= 14) {
        grayCount++;
      }
      count++;
    }
  }
  const mean = sum / Math.max(1, count);
  const variance = Math.max(0, sumSq / Math.max(1, count) - mean * mean);
  return {
    grayRatio: grayCount / Math.max(1, count),
    mean,
    stdDev: Math.sqrt(variance),
  };
}

function frameMeanDiff(bufA, bufB) {
  const n = Math.min(bufA.length, bufB.length);
  if (!n) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) total += Math.abs(bufA[i] - bufB[i]);
  return total / n;
}

function checkFrameIntegrity(buf, w, h, label, errors) {
  const halfX = Math.floor(w / 2);
  const halfY = Math.floor(h / 2);
  const rightHalf = analyzeRegion(buf, w, halfX, 0, w, h);
  const bottomHalf = analyzeRegion(buf, w, 0, halfY, w, h);
  const topLeft = analyzeRegion(buf, w, 0, 0, halfX, halfY);
  const topRight = analyzeRegion(buf, w, halfX, 0, w, halfY);
  const bottomRight = analyzeRegion(buf, w, halfX, halfY, w, h);

  // Detecta cuadro miniatura arriba-izquierda rodeado de gris #808080
  if (rightHalf.grayRatio > 0.35 && bottomHalf.grayRatio > 0.35) {
    errors.push(
      `QA visual [${label}]: relleno gris masivo (derecha=${Math.round(rightHalf.grayRatio * 100)}%, abajo=${Math.round(bottomHalf.grayRatio * 100)}%) — posible video recortado o DPR mal configurado`
    );
    return false;
  }
  if (topRight.stdDev < 2.2 && bottomRight.stdDev < 2.2 && topLeft.stdDev > 8) {
    errors.push(
      `QA visual [${label}]: mitad derecha completamente plana (std=${topRight.stdDev.toFixed(1)}) mientras arriba-izquierda tiene contenido`
    );
    return false;
  }
  if (rightHalf.stdDev < 1.8 && bottomHalf.stdDev < 1.8 && topLeft.stdDev < 1.8) {
    errors.push(`QA visual [${label}]: pantalla completamente en blanco o sólida`);
    return false;
  }
  return true;
}

async function checkVisualFrames(stepWindows, errors, warnings) {
  const checked = [];
  let maxMotionDiff = 0;

  // 1) Si existen clips reales de demo en assets/clips/, revisar cada uno directamente
  const clipsDir = path.join(projectDir, 'assets/clips');
  if (await exists(clipsDir)) {
    const clipFiles = (await fs.readdir(clipsDir)).filter((f) => f.endsWith('.mp4')).sort();
    for (const f of clipFiles) {
      const full = path.join(clipsDir, f);
      try {
        const frame = await extractRawFrame(full, 0.8, 160, 346);
        const ok = checkFrameIntegrity(frame, 160, 346, `clip:${f}`, errors);
        checked.push({ target: `clip:${f}`, ok });
        // Revisión estricta de splash/logo fantasma al inicio del primer clip (t=0.05s)
        if (f === clipFiles[0]) {
          const first = await extractRawFrame(full, 0.05, 160, 346);
          const headerCard = analyzeRegion(first, 160, 8, 38, 72, 70);
          if (headerCard.mean > 115 && headerCard.stdDev < 65) {
            errors.push(
              `QA visual [clip:${f}@0.05s]: posible pantalla lavada o logo splash a medio cargar (luma=${headerCard.mean.toFixed(1)}, std=${headerCard.stdDev.toFixed(1)})`
            );
          }
        }
      } catch (err) {
        errors.push(`QA visual [clip:${f}]: ${err.message}`);
      }
    }
  }

  // 1b) Revisar que el póster del hook (01-*.png) no esté lavado a mitad del splash
  const screensDir = path.join(projectDir, 'assets/screens');
  if (await exists(screensDir)) {
    const posters = (await fs.readdir(screensDir)).filter((f) => /^01-.*\.png$/i.test(f));
    for (const f of posters) {
      const full = path.join(screensDir, f);
      try {
        const pf = await extractRawFrame(full, 0, 160, 346);
        const ok = checkFrameIntegrity(pf, 160, 346, `poster:${f}`, errors);
        const headerCard = analyzeRegion(pf, 160, 8, 38, 72, 70);
        if (headerCard.mean > 115 && headerCard.stdDev < 65) {
          errors.push(
            `QA visual [poster:${f}]: posible splash fantasma o baja opacidad (luma=${headerCard.mean.toFixed(1)}, std=${headerCard.stdDev.toFixed(1)})`
          );
        }
        checked.push({ target: `poster:${f}`, ok });
      } catch (err) {
        errors.push(`QA visual [poster:${f}]: ${err.message}`);
      }
    }
  }

  // 2) Revisar la pantalla interior del iPhone dentro del MP4 final (1080×1920)
  // .phone-perspective: left 50% (w=536 -> 272..808), top=274, h=1122, bezel=16px
  const phoneCrop = 'crop=488:1060:296:302';
  const sampleTargets = stepWindows.length
    ? [stepWindows[0], stepWindows[Math.floor(stepWindows.length / 2)], stepWindows[stepWindows.length - 1]]
    : [];

  for (const win of sampleTargets) {
    const tMid = win.start + Math.min(win.duration * 0.5, Math.max(0.6, win.duration - 0.5));
    try {
      const frame = await extractRawFrame(mp4Path, tMid, 160, 348, phoneCrop);
      const ok = checkFrameIntegrity(frame, 160, 348, `phone:${win.id}@${tMid.toFixed(1)}s`, errors);
      checked.push({ target: `phone:${win.id}`, t: Number(tMid.toFixed(2)), ok });
    } catch (err) {
      errors.push(`QA visual [phone:${win.id}]: ${err.message}`);
    }
  }

  // 3) Comprobar movimiento real
  if (stepWindows.length >= 2) {
    const win = stepWindows[Math.min(2, stepWindows.length - 1)];
    if (win.duration >= 1.6) {
      try {
        const a = await extractRawFrame(mp4Path, win.start + 0.35, 120, 260, phoneCrop);
        const b = await extractRawFrame(mp4Path, win.start + win.duration - 0.45, 120, 260, phoneCrop);
        maxMotionDiff = frameMeanDiff(a, b);
        if (maxMotionDiff < 0.35) {
          warnings.push(`Bajo movimiento detectado en ${win.id} (diff=${maxMotionDiff.toFixed(2)})`);
        }
      } catch (err) {
        warnings.push(`No se pudo medir movimiento en ${win.id}: ${err.message}`);
      }
    }
  } else {
    // Composiciones 100% Motion Graphics / 3D (Anuncio Opal 2pm o Sitcom Dev × Gemini 7pm)
    try {
      const a = await extractRawFrame(mp4Path, 1.2, 180, 320);
      const b = await extractRawFrame(mp4Path, 4.5, 180, 320);
      const okA = checkFrameIntegrity(a, 180, 320, 'motion@1.2s', errors);
      const okB = checkFrameIntegrity(b, 180, 320, 'motion@4.5s', errors);
      checked.push({ target: 'motion@1.2s', ok: okA }, { target: 'motion@4.5s', ok: okB });
      maxMotionDiff = frameMeanDiff(a, b);
      if (maxMotionDiff < 0.5) {
        errors.push(`QA visual [motion]: escena congelada entre 1.2s y 4.5s (diff=${maxMotionDiff.toFixed(2)})`);
      }
    } catch (err) {
      warnings.push(`No se pudo medir movimiento full-frame: ${err.message}`);
    }
  }

  return {
    checkedCount: checked.length,
    allOk: checked.every((c) => c.ok),
    motionDiff: Math.round(maxMotionDiff * 100) / 100,
  };
}

async function checkMp4(errors, warnings, expectedVoice, stepWindows) {
  const stat = await fs.stat(mp4Path).catch(() => null);
  if (!stat || stat.size < 100_000) {
    errors.push(`MP4 ausente o demasiado pequeño (${stat?.size || 0} bytes)`);
    return null;
  }

  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-print_format', 'json',
    '-show_streams',
    '-show_format',
    mp4Path,
  ]);
  const info = JSON.parse(stdout);
  const video = info.streams?.find((s) => s.codec_type === 'video');
  const audio = info.streams?.find((s) => s.codec_type === 'audio');
  const duration = parseFloat(info.format?.duration || '0');

  if (!video) errors.push('El MP4 no tiene pista de video');
  else if (video.width !== 1080 || video.height !== 1920) {
    errors.push(`Resolución incorrecta: ${video.width}x${video.height} (se esperaba 1080x1920)`);
  }

  if (duration < 6 || duration > 120) {
    errors.push(`Duración fuera de rango para Short/Reel: ${duration.toFixed(2)}s`);
  }

  let meanVolume = null;
  if (expectedVoice) {
    if (!audio) {
      errors.push(`Se esperaba voz (${process.env.TTS_VOICE || 'es-VE-SebastianNeural'}) pero el MP4 NO tiene pista de audio`);
    } else {
      const { stderr } = await execFileAsync('ffmpeg', [
        '-i', mp4Path,
        '-af', 'volumedetect',
        '-f', 'null',
        '-',
      ]);
      const match = stderr.match(/mean_volume:\s*(-?\d+(\.\d+)?)\s*dB/);
      meanVolume = match ? parseFloat(match[1]) : null;
      if (meanVolume !== null && meanVolume < -55) {
        errors.push(`Pista de audio prácticamente muda (${meanVolume} dB)`);
      } else if (meanVolume !== null && meanVolume < -38) {
        warnings.push(`Volumen medio bajo (${meanVolume} dB)`);
      }
    }
  }

  const visual = await checkVisualFrames(stepWindows, errors, warnings);

  return {
    sizeMb: Math.round((stat.size / 1024 / 1024) * 100) / 100,
    width: video?.width,
    height: video?.height,
    duration: Math.round(duration * 100) / 100,
    hasAudio: Boolean(audio),
    meanVolumeDb: meanVolume,
    visualQaPassed: visual.allOk && errors.every((e) => !e.startsWith('QA visual')),
    visualChecks: visual.checkedCount,
    motionDiff: visual.motionDiff,
  };
}

async function main() {
  const script = JSON.parse(await fs.readFile(scriptPath, 'utf8'));
  const skipRender = process.env.SKIP_RENDER === 'true';
  const expectedVoice = process.env.SKIP_TTS !== 'true' && !skipRender;

  await updateAgent('qa', {
    status: 'working',
    current_task: `Revisando ${script.topic || 'video'} (visual + audio)…`,
    progress: 40,
  });

  const errors = [];
  const warnings = [];
  const stepWindows = await checkHtml(errors, warnings, skipRender);

  let metrics = null;
  if (!skipRender) {
    metrics = await checkMp4(errors, warnings, expectedVoice, stepWindows);
  }

  if (errors.length > 0) {
    const msg = errors.join(' | ');
    await updateAgent('qa', { status: 'error', current_task: `Bloqueado: ${errors[0]}`, progress: 100 });
    await logEvent('qa', `QA falló: ${msg}`, { jobId: script.job_id, level: 'error' });
    await updateJob(script.job_id, {
      status: 'error',
      qa_status: 'failed',
      qa_errors: errors,
      qa_metrics: metrics,
    });
    console.error('QA FAILED:', msg);
    process.exit(1);
  }

  const summary = metrics
    ? `QA Visual OK · ${metrics.width}×${metrics.height} · ${metrics.duration}s · ${metrics.sizeMb} MB${metrics.meanVolumeDb !== null ? ` · ${metrics.meanVolumeDb} dB` : ''} · Δ${metrics.motionDiff}`
    : 'OK · HTML validado';

  if (warnings.length) {
    await logEvent('qa', `QA con aviso: ${warnings.join(' | ')}`, { jobId: script.job_id, level: 'warning' });
  }
  await updateAgent('qa', { status: 'idle', current_task: summary, progress: 100 });
  await logEvent('qa', summary, { jobId: script.job_id, level: 'success' });
  await updateJob(script.job_id, { qa_status: 'passed', qa_metrics: metrics });
  console.log('QA PASSED:', summary);
}

main().catch(async (err) => {
  console.error(err);
  await updateAgent('qa', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
