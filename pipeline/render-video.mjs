// Agente Visual (HyperFrames) + Audio: inyecta script.json en la plantilla 9:16,
// renderiza MP4 (1080x1920), sube a GitHub Releases (temporal) y notifica a Telegram.

import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { logEvent, updateAgent, updateJob } from './firebase.mjs';
import { uploadRenderToGitHubRelease } from './media-github.mjs';

const scriptPath = process.env.SCRIPT_IN || path.resolve('renders/script.json');
const templateDir = path.resolve('video-templates/pulso-vertical');
const workDir = path.resolve('renders/project');
const outputMp4 = path.resolve('renders/output.mp4');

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

async function notifyTelegram(script, videoUrl) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const caption = [
    `🎬 *Nuevo video listo para aprobar*`,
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

  await updateAgent('visual', {
    status: 'working',
    current_task: `Armando composición: ${script.topic}`,
    progress: 25,
  });
  await logEvent('visual', `Preparando plantilla HyperFrames 9:16`, { jobId: script.job_id });

  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(templateDir, workDir, { recursive: true });

  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');

  const totalDuration = 3 + script.scenes.reduce((acc, s) => acc + (Number(s.duration) || 4), 0) + 3;

  const sceneHtml = script.scenes
    .map((scene, i) => {
      const start = 3 + script.scenes.slice(0, i).reduce((acc, s) => acc + (Number(s.duration) || 4), 0);
      const dur = Number(scene.duration) || 4;
      return `
      <div id="scene-${i + 1}" class="clip scene" data-start="${start}" data-duration="${dur}" data-track-index="1">
        <div class="scene-inner">
          <div class="step-badge">0${i + 1}</div>
          <h2>${escapeHtml(scene.title)}</h2>
          <p>${escapeHtml(scene.body)}</p>
        </div>
      </div>`;
    })
    .join('\n');

  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replaceAll('__CTA_START__', String(totalDuration - 3))
    .replaceAll('__PILLAR_LABEL__', escapeHtml(script.pillar_label))
    .replaceAll('__HOOK__', escapeHtml(script.hook))
    .replaceAll('__CTA__', escapeHtml(script.cta))
    .replaceAll('__BG__', script.palette?.bg || '#0F172A')
    .replaceAll('__SURFACE__', script.palette?.surface || '#1E293B')
    .replaceAll('__PRIMARY__', script.palette?.primary || '#1E3A8A')
    .replaceAll('__ACCENT__', script.palette?.accent || '#10B981')
    .replace('<!-- __SCENES__ -->', sceneHtml);

  await fs.writeFile(indexPath, html, 'utf8');

  await updateAgent('audio', {
    status: 'working',
    current_task: 'Sincronizando ritmo y audio',
    progress: 50,
  });

  // Render con HyperFrames CLI si no está en modo skip_render
  const shouldRender = process.env.SKIP_RENDER !== 'true';
  let videoUrl = null;
  let releaseId = null;
  let releaseTag = null;

  if (shouldRender) {
    await updateAgent('visual', {
      status: 'working',
      current_task: 'Renderizando MP4 1080×1920...',
      progress: 70,
    });
    const hfBin = process.env.HYPERFRAMES_BIN || 'npx';
    const hfPkg = process.env.HYPERFRAMES_PKG || 'hyperframes@0.10.80';
    const hfArgs = hfBin === 'npx' ? ['--yes', hfPkg] : [];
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
        ? `MP4 subido a GitHub Releases (${Math.round((buffer.length / 1024 / 1024) * 10) / 10} MB)`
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
  });

  await updateAgent('audio', { status: 'idle', current_task: 'Audio listo', progress: 100 });
  await updateAgent('visual', {
    status: 'waiting_approval',
    current_task: `Esperando aprobación: ${script.topic}`,
    progress: 100,
  });
  await updateAgent('director', {
    status: 'waiting_approval',
    current_task: `Revisar en Oficina Virtual`,
    progress: 100,
  });

  await notifyTelegram(script, videoUrl);
  console.log(`Listo para aprobación: ${script.job_id}`);
}

main().catch(async (err) => {
  console.error(err);
  await updateAgent('visual', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
