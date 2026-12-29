// Agente Visual (HyperFrames) + Audio (Onda: Kokoro TTS español gratis):
// genera narración por escena, ajusta duraciones al audio real, renderiza MP4 1080x1920,
// sube temporalmente a GitHub Releases y notifica a Telegram.

import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { logEvent, updateAgent, updateJob } from './firebase.mjs';
import { uploadRenderToGitHubRelease } from './media-github.mjs';

const execFileAsync = promisify(execFile);

const scriptPath = process.env.SCRIPT_IN || path.resolve('renders/script.json');
const templateDir = path.resolve('video-templates/pulso-vertical');
const workDir = path.resolve('renders/project');
const outputMp4 = path.resolve('renders/output.mp4');

const hfBin = process.env.HYPERFRAMES_BIN || 'npx';
const hfPkg = process.env.HYPERFRAMES_PKG || 'hyperframes@0.10.80';
const hfArgs = hfBin === 'npx' ? ['--yes', hfPkg] : [];
const ttsVoice = process.env.TTS_VOICE || 'em_alex';
const ttsSpeed = process.env.TTS_SPEED || '1.05';

function runCmd(bin, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: 'inherit', ...opts });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${bin} ${args.join(' ')} salió con código ${code}`));
    });
  });
}

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cleanSpeechText(text = '') {
  return String(text)
    .replace(/[→👇🚀🎬✨●○]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

async function probeAudioDuration(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  const dur = parseFloat(stdout.trim());
  if (!Number.isFinite(dur) || dur <= 0) {
    throw new Error(`No se pudo medir duración de ${filePath}`);
  }
  return dur;
}

async function synthesizeSegment(id, text, assetsDir, fallbackDuration) {
  const clean = cleanSpeechText(text);
  const fileName = `voice-${id}.wav`;
  const outPath = path.join(assetsDir, fileName);

  await runCmd(hfBin, [
    ...hfArgs,
    'tts',
    clean,
    '--voice', ttsVoice,
    '--lang', 'es',
    '--speed', String(ttsSpeed),
    '-o', outPath,
  ]);

  const audioDur = await probeAudioDuration(outPath).catch(() => fallbackDuration);
  return {
    id,
    src: `assets/${fileName}`,
    audioDuration: round2(audioDur),
    // Pequeño respiro visual antes del cambio de escena
    clipDuration: round2(Math.max(fallbackDuration, audioDur + 0.35)),
  };
}

async function notifyTelegram(script, videoUrl) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const caption = [
    `🎬 *Nuevo video con voz listo para aprobar*`,
    `• Pilar: *${script.pillar_label}*`,
    `• Tema: ${script.topic}`,
    `• Hook: _"${script.hook}"_`,
    videoUrl ? `\n[Ver video](${videoUrl})` : '',
  ]
    .filter(Boolean)
    .join('\n');

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: caption,
      parse_mode: 'Markdown',
    }),
  });
}

async function main() {
  const raw = await fs.readFile(scriptPath, 'utf8');
  const script = JSON.parse(raw);
  const shouldRender = process.env.SKIP_RENDER !== 'true';
  const enableTts = shouldRender && process.env.SKIP_TTS !== 'true';

  await updateAgent('visual', {
    status: 'working',
    current_task: `Armando composición: ${script.topic}`,
    progress: 20,
  });
  await logEvent('visual', `Preparando plantilla HyperFrames 9:16`, { jobId: script.job_id });

  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(templateDir, workDir, { recursive: true });
  const assetsDir = path.join(workDir, 'assets');
  await fs.mkdir(assetsDir, { recursive: true });

  // Definir segmentos narrativos (hook + escenas + cta)
  const segments = [
    { kind: 'hook', id: 'hook', speech: script.hook, fallbackDur: 3 },
    ...script.scenes.map((scene, i) => ({
      kind: 'scene',
      id: `scene-${i + 1}`,
      index: i + 1,
      title: scene.title,
      body: scene.body,
      speech: `${scene.title}. ${scene.body}`,
      fallbackDur: Number(scene.duration) || 4,
    })),
    { kind: 'cta', id: 'cta', speech: script.cta, fallbackDur: 3 },
  ];

  // Agente Onda: generar voz en español gratis con Kokoro TTS si corresponde
  const audioTracks = [];
  if (enableTts) {
    await updateAgent('audio', {
      status: 'working',
      current_task: `Generando voz (${ttsVoice})...`,
      progress: 35,
    });
    await logEvent('audio', `Sintetizando ${segments.length} locuciones con Kokoro (${ttsVoice})`, {
      jobId: script.job_id,
    });

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const result = await synthesizeSegment(seg.id, seg.speech, assetsDir, seg.fallbackDur);
      seg.duration = result.clipDuration;
      audioTracks.push({
        id: `audio-${seg.id}`,
        src: result.src,
        audioDuration: result.audioDuration,
        segRef: seg,
      });
      await updateAgent('audio', {
        status: 'working',
        current_task: `Voz ${i + 1}/${segments.length} lista`,
        progress: Math.round(35 + ((i + 1) / segments.length) * 60),
      });
    }
    await logEvent('audio', `Narración en español lista (${audioTracks.length} pistas)`, {
      jobId: script.job_id,
      level: 'success',
    });
  } else {
    segments.forEach((seg) => {
      seg.duration = seg.fallbackDur;
    });
    await updateAgent('audio', { status: 'idle', current_task: 'TTS omitido en esta corrida', progress: 0 });
  }

  // Calcular línea de tiempo exacta sincronizada con la duración real de cada voz
  let cursor = 0;
  for (const seg of segments) {
    seg.start = round2(cursor);
    cursor += seg.duration;
  }
  const totalDuration = round2(cursor);

  const hookSeg = segments[0];
  const sceneSegs = segments.filter((s) => s.kind === 'scene');
  const ctaSeg = segments[segments.length - 1];

  const sceneHtml = sceneSegs
    .map(
      (scene) => `
      <div id="${scene.id}" class="clip scene" data-start="${scene.start}" data-duration="${scene.duration}" data-track-index="1">
        <div class="scene-inner">
          <div class="step-badge">0${scene.index}</div>
          <h2>${escapeHtml(scene.title)}</h2>
          <p>${escapeHtml(scene.body)}</p>
        </div>
      </div>`
    )
    .join('\n');

  const audioHtml = audioTracks
    .map(
      (t) =>
        `      <audio id="${t.id}" class="clip" src="${t.src}" data-start="${t.segRef.start}" data-duration="${t.audioDuration}" data-track-index="2"></audio>`
    )
    .join('\n');

  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');

  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replaceAll('__HOOK_DUR__', String(hookSeg.duration))
    .replaceAll('__CTA_START__', String(ctaSeg.start))
    .replaceAll('__CTA_DUR__', String(ctaSeg.duration))
    .replaceAll('__PILLAR_LABEL__', escapeHtml(script.pillar_label))
    .replaceAll('__HOOK__', escapeHtml(script.hook))
    .replaceAll('__CTA__', escapeHtml(script.cta))
    .replaceAll('__BG__', script.palette?.bg || '#0F172A')
    .replaceAll('__SURFACE__', script.palette?.surface || '#1E293B')
    .replaceAll('__PRIMARY__', script.palette?.primary || '#1E3A8A')
    .replaceAll('__ACCENT__', script.palette?.accent || '#10B981')
    .replace('<!-- __SCENES__ -->', sceneHtml)
    .replace('<!-- __AUDIO__ -->', audioHtml);

  await fs.writeFile(indexPath, html, 'utf8');

  await updateAgent('audio', {
    status: 'idle',
    current_task: enableTts ? `Voz lista (${ttsVoice})` : 'En espera',
    progress: 100,
  });

  let videoUrl = null;
  let releaseId = null;
  let releaseTag = null;

  if (shouldRender) {
    await updateAgent('visual', {
      status: 'working',
      current_task: 'Renderizando MP4 1080×1920 con voz...',
      progress: 75,
    });
    await runCmd(hfBin, [...hfArgs, 'browser', 'ensure']);
    await runCmd(hfBin, [...hfArgs, 'render', '--quality', 'looks', '-o', outputMp4], {
      cwd: workDir,
    });

    const buffer = await fs.readFile(outputMp4);
    const uploaded = await uploadRenderToGitHubRelease(script.job_id || Date.now(), buffer);
    videoUrl = uploaded.videoUrl;
    releaseId = uploaded.releaseId;
    releaseTag = uploaded.tagName;
    await logEvent(
      'visual',
      videoUrl
        ? `MP4 con voz subido (${Math.round((buffer.length / 1024 / 1024) * 10) / 10} MB, ${totalDuration}s)`
        : 'MP4 renderizado (falta MEDIA_GITHUB_TOKEN para subir)',
      { jobId: script.job_id, level: videoUrl ? 'success' : 'warning' }
    );
  } else {
    await logEvent('visual', `Composición HTML lista (render omitido por SKIP_RENDER=true)`, {
      jobId: script.job_id,
    });
  }

  await updateJob(script.job_id, {
    status: 'waiting_approval',
    video_url: videoUrl,
    release_id: releaseId,
    release_tag: releaseTag,
    has_voice: enableTts,
    duration_seconds: totalDuration,
  });

  await updateAgent('visual', {
    status: 'waiting_approval',
    current_task: `Listo para aprobar: ${script.topic}`,
    progress: 100,
  });
  await updateAgent('director', {
    status: 'waiting_approval',
    current_task: `Revisar en Oficina Virtual`,
    progress: 100,
  });

  await notifyTelegram(script, videoUrl);
  console.log(`Listo para aprobación: ${script.job_id} (${totalDuration}s, voz=${enableTts})`);
}

main().catch(async (err) => {
  console.error(err);
  await updateAgent('audio', { status: 'error', current_task: err.message, progress: 0 });
  await updateAgent('visual', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
