// Agente 4: Control de Calidad / Corrector (QA)
// Verifica el HTML generado y el MP4 final con ffprobe + volumedetect (audio no mudo),
// resolución exacta 1080x1920, duración y tamaño. Sale con código != 0 si algo está mal
// para permitir auto-corrección / reintento antes de subir o aprobar.

import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { logEvent, updateAgent, updateJob } from './firebase.mjs';

const execFileAsync = promisify(execFile);

const mp4Path = process.env.MP4_PATH || path.resolve('renders/output.mp4');
const htmlPath = process.env.HTML_PATH || path.resolve('renders/project/index.html');
const scriptPath = process.env.SCRIPT_IN || path.resolve('renders/script.json');

async function checkHtml(errors) {
  const html = await fs.readFile(htmlPath, 'utf8');
  const leftover = html.match(/__[A-Z0-9_]+__/g);
  if (leftover?.length) {
    errors.push(`Placeholders sin reemplazar en HTML: ${[...new Set(leftover)].join(', ')}`);
  }
}

async function checkMp4(errors, warnings, expectedVoice) {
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

  if (duration < 6 || duration > 90) {
    errors.push(`Duración fuera de rango para Short/Reel: ${duration.toFixed(2)}s`);
  }

  let meanVolume = null;
  if (expectedVoice) {
    if (!audio) {
      errors.push('Se esperaba voz (em_alex) pero el MP4 NO tiene pista de audio');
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

  return {
    sizeMb: Math.round((stat.size / 1024 / 1024) * 100) / 100,
    width: video?.width,
    height: video?.height,
    duration: Math.round(duration * 100) / 100,
    hasAudio: Boolean(audio),
    meanVolumeDb: meanVolume,
  };
}

async function main() {
  const script = JSON.parse(await fs.readFile(scriptPath, 'utf8'));
  const skipRender = process.env.SKIP_RENDER === 'true';
  const expectedVoice = process.env.SKIP_TTS !== 'true' && !skipRender;

  await updateAgent('qa', {
    status: 'working',
    current_task: 'Revisando HTML, audio y frames...',
    progress: 40,
  });

  const errors = [];
  const warnings = [];
  await checkHtml(errors);

  let metrics = null;
  if (!skipRender) {
    metrics = await checkMp4(errors, warnings, expectedVoice);
  }

  if (errors.length > 0) {
    const msg = errors.join(' | ');
    await updateAgent('qa', { status: 'error', current_task: `Bloqueado: ${errors[0]}`, progress: 100 });
    await logEvent('qa', `QA falló: ${msg}`, { jobId: script.job_id, level: 'error' });
    await updateJob(script.job_id, { qa_status: 'failed', qa_errors: errors });
    console.error('QA FAILED:', msg);
    process.exit(1);
  }

  const summary = metrics
    ? `OK · ${metrics.width}×${metrics.height} · ${metrics.duration}s · ${metrics.sizeMb} MB${metrics.meanVolumeDb !== null ? ` · ${metrics.meanVolumeDb} dB` : ''}`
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
