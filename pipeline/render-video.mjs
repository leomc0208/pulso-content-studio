// Agente 3: Productor de Video (HyperFrames + Voz masculina Sebastián VE + Mockup iPhone real + SFX)
// Toma script.json (con steps[] y capturas reales en video-assets/episodes/<id>/),
// genera narración en español (es-VE-SebastianNeural vía edge-tts con timestamps por palabra),
// mide duraciones reales con ffprobe, inyecta karaoke/SFX y renderiza MP4 1080x1920.

import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { logEvent, updateAgent, updateJob } from './firebase.mjs';
import { uploadRenderToGitHubRelease } from './media-github.mjs';
import { findEpisode } from './episodes.mjs';
import { buildKineticSpecForEpisode } from './pulso-kinetic-catalog.mjs';

const execFileAsync = promisify(execFile);

const scriptPath = process.env.SCRIPT_IN || path.resolve('renders/script.json');
const kineticTemplateDir = path.resolve('video-templates/pulso-demo-kinetic');
const liveTemplateDir = path.resolve('video-templates/pulso-demo-live');
const demoTemplateDir = path.resolve('video-templates/pulso-demo-iphone');
const adOpalTemplateDir = path.resolve('video-templates/pulso-ad-opal');
const sitcomTemplateDir = path.resolve('video-templates/sitcom-gemini');
const fallbackTemplateDir = path.resolve('video-templates/pulso-vertical');
const workDir = path.resolve('renders/project');
const outputMp4 = path.resolve('renders/output.mp4');

const hfBin = process.env.HYPERFRAMES_BIN || 'npx';
const hfPkg = process.env.HYPERFRAMES_PKG || 'hyperframes@0.10.80';
const hfArgs = hfBin === 'npx' ? ['--yes', hfPkg] : [];
const ttsEngine = process.env.TTS_ENGINE || 'edge-tts';
const ttsVoice = process.env.TTS_VOICE || (ttsEngine === 'kokoro' ? 'em_alex' : 'es-VE-SebastianNeural');
const sitcomGeminiVoice = process.env.SITCOM_GEMINI_VOICE || 'es-MX-DaliaNeural';
const ttsSpeed = process.env.TTS_SPEED || '1.08';
const ttsRate = process.env.TTS_RATE || '+6%';
const edgeTtsPython = process.env.EDGE_TTS_PYTHON || 'python3';
const edgeTtsScript = path.resolve('pipeline/edge_tts_synth.py');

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

function highlightText(caption = '', highlight = '') {
  const safeCap = escapeHtml(caption);
  if (!highlight) return safeCap;
  const safeHl = escapeHtml(highlight);
  const idx = safeCap.toLowerCase().indexOf(safeHl.toLowerCase());
  if (idx === -1) return safeCap;
  return (
    safeCap.slice(0, idx) +
    `<span class="hl">${safeCap.slice(idx, idx + safeHl.length)}</span>` +
    safeCap.slice(idx + safeHl.length)
  );
}

function cleanSpeechText(text = '') {
  return String(text)
    .replace(/PulsoPOS\.web\.app/gi, 'Pulso P O S punto web punto app')
    .replace(/\bBCV\b/g, 'B C V')
    .replace(/[→👇🚀🎬✨●○✓]/g, ' ')
    .replace(/\+/g, 'más ')
    .replace(/\$/g, 'dólares ')
    .replace(/\s+/g, ' ')
    .trim();
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function chunkKaraokeWords(words = [], maxWords = 3, maxChars = 22) {
  const chunks = [];
  let cur = [];
  let curLen = 0;
  for (const w of words) {
    const token = String(w.w || '').trim();
    if (!token) continue;
    const nextLen = curLen + token.length + (cur.length ? 1 : 0);
    if (cur.length >= maxWords || (cur.length > 0 && nextLen > maxChars)) {
      chunks.push(cur);
      cur = [];
      curLen = 0;
    }
    cur.push({ t: Number(w.t || 0), d: Math.max(0.08, Number(w.d || 0.2)), w: token });
    curLen += token.length + (cur.length > 1 ? 1 : 0);
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

function buildKaraokeHtml(words = [], segStart = 0, segDur = 3, fallbackCaption = '', fallbackHighlight = '') {
  if (!Array.isArray(words) || words.length === 0) {
    return `<div class="caption-box">${highlightText(fallbackCaption, fallbackHighlight)}</div>`;
  }
  const chunks = chunkKaraokeWords(words, 3, 22);
  const segEnd = round2(segStart + segDur);
  const chunkHtml = chunks
    .map((chunk, ci) => {
      const kStart = round2(segStart + Math.max(0, chunk[0].t - 0.04));
      const nextChunkFirst = chunks[ci + 1]?.[0]?.t;
      const lastWord = chunk[chunk.length - 1];
      const kEnd = round2(
        nextChunkFirst !== undefined
          ? Math.max(kStart + 0.16, segStart + nextChunkFirst - 0.02)
          : Math.min(segEnd - 0.06, segStart + lastWord.t + lastWord.d + 0.45)
      );
      const wordSpans = chunk
        .map((w, wi) => {
          const wStart = round2(segStart + w.t);
          const nextWordT = chunk[wi + 1]?.t;
          const wEnd = round2(
            nextWordT !== undefined
              ? Math.max(wStart + 0.06, segStart + nextWordT)
              : kEnd
          );
          return `<span class="kw" data-w-start="${wStart}" data-w-end="${wEnd}">${escapeHtml(w.w)}</span>`;
        })
        .join(' ');
      return `<div class="k-chunk" data-k-start="${kStart}" data-k-end="${kEnd}"><div class="karaoke-pill">${wordSpans}</div></div>`;
    })
    .join('\n');
  return `<div class="karaoke-stage">${chunkHtml}</div>`;
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function probeAudioDuration(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  const dur = parseFloat(stdout.trim());
  if (!Number.isFinite(dur) || dur <= 0) throw new Error(`Duración inválida: ${filePath}`);
  return dur;
}

async function synthesizeSegment(id, text, assetsDir, fallbackDuration) {
  const clean = cleanSpeechText(text);
  const useEdge = ttsEngine !== 'kokoro';
  const fileName = useEdge ? `voice-${id}.mp3` : `voice-${id}.wav`;
  const outPath = path.join(assetsDir, fileName);
  const wordsPath = path.join(assetsDir, `voice-${id}.words.json`);
  let words = [];

  if (useEdge) {
    await runCmd(edgeTtsPython, [
      edgeTtsScript,
      '--text', clean,
      '--voice', ttsVoice,
      '--rate', ttsRate,
      '--out', outPath,
      '--words', wordsPath,
    ]);
    try {
      words = JSON.parse(await fs.readFile(wordsPath, 'utf8'));
    } catch {
      words = [];
    }
  } else {
    await runCmd(hfBin, [
      ...hfArgs,
      'tts',
      clean,
      '--voice', ttsVoice,
      '--lang', 'es',
      '--speed', String(ttsSpeed),
      '-o', outPath,
    ]);
  }

  const audioDur = await probeAudioDuration(outPath).catch(() => fallbackDuration);
  return {
    id,
    src: `assets/${fileName}`,
    audioDuration: round2(audioDur),
    clipDuration: round2(Math.max(fallbackDuration, audioDur + 0.35)),
    words,
  };
}

async function notifyTelegram(script, videoUrl) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const caption = [
    `🎬 *Nuevo video real listo para aprobar*`,
    `• Episodio: *#${String(script.episode_number || 0).padStart(2, '0')} ${script.topic}*`,
    `• Guion: \`${script.model_used || 'curated'}\``,
    `• Voz: \`${ttsVoice}\``,
    videoUrl ? `\n[Ver / descargar MP4](${videoUrl})` : '',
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

async function sliceLiveClip(srcVideo, startSec, endSec, targetDur, outPath) {
  const srcDur = Math.max(0.4, endSec - startSec);
  const timingFilter =
    targetDur > srcDur
      ? `tpad=stop_mode=clone:stop_duration=${(targetDur - srcDur + 0.3).toFixed(3)}`
      : `setpts=${(targetDur / srcDur).toFixed(4)}*PTS`;
  const vf = `trim=start=${startSec.toFixed(3)}:end=${endSec.toFixed(3)},setpts=PTS-STARTPTS,${timingFilter},fps=30,scale=780:1688:flags=lanczos`;
  await runCmd('ffmpeg', [
    '-y',
    '-i', srcVideo,
    '-vf', vf,
    '-t', targetDur.toFixed(3),
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '20',
    '-g', '15',
    '-pix_fmt', 'yuv420p',
    '-an',
    '-movflags', '+faststart',
    outPath,
  ]);
}

async function buildLiveHybridDemo(script, shouldRender, enableTts, meta, liveVideoPath) {
  const episodeDir = path.resolve('video-assets/episodes', script.episode_id || '');

  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(liveTemplateDir, workDir, { recursive: true });

  const assetsDir = path.join(workDir, 'assets');
  const screensDir = path.join(assetsDir, 'screens');
  const clipsDir = path.join(assetsDir, 'clips');
  await fs.mkdir(screensDir, { recursive: true });
  await fs.mkdir(clipsDir, { recursive: true });

  const posterFile = meta?.steps?.[0]?.img || script.steps?.[0]?.img || '01-cobranza.png';
  await fs.copyFile(path.join(episodeDir, posterFile), path.join(screensDir, posterFile));

  const liveClips = meta?.live_clips || [];
  const defaultSfx = (i, total) => (i === 0 ? 'whoosh-short.mp3' : i === total - 1 ? 'chime.mp3' : i % 2 === 1 ? 'click-soft.mp3' : 'pop.mp3');
  const scriptSteps = script.steps || [];
  const steps = scriptSteps.map((step, i) => {
    const fallbackIdx = Math.min(i, Math.max(0, liveClips.length - 1));
    const metaClip = liveClips.find((c) => c.id === (step.id || `step-${i + 1}`)) || liveClips[fallbackIdx] || {};
    return {
      ...step,
      id: step.id || `step-${i + 1}`,
      index: i + 1,
      sfx: step.sfx || defaultSfx(i, scriptSteps.length),
      liveStart: Number(metaClip.start ?? i * 3),
      liveEnd: Number(metaClip.end ?? (i + 1) * 3),
      callouts: metaClip.callouts || step.callouts || [],
    };
  });

  const segments = [
    { kind: 'hook', id: 'hook', speech: script.hook, fallbackDur: 3.4 },
    ...steps.map((s) => ({
      ...s,
      kind: 'step',
      fallbackDur: Math.max(3.2, round2(s.liveEnd - s.liveStart)),
    })),
    { kind: 'cta', id: 'cta', speech: script.cta, fallbackDur: 3.2 },
  ];

  const voiceTracks = [];
  const sfxTracks = [];

  if (enableTts) {
    await logEvent('visual', `Productor sintetizando ${segments.length} locuciones (${ttsVoice}) para demo híbrida`, {
      jobId: script.job_id,
    });
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const res = await synthesizeSegment(seg.id, seg.speech, assetsDir, seg.fallbackDur);
      seg.duration = res.clipDuration;
      seg.words = res.words || [];
      voiceTracks.push({ id: `voice-${seg.id}`, src: res.src, audioDuration: res.audioDuration, segRef: seg });
      await updateAgent('visual', {
        status: 'working',
        current_task: `Voz ${ttsVoice} ${i + 1}/${segments.length}`,
        progress: Math.round(15 + ((i + 1) / segments.length) * 35),
      });
    }
  } else {
    segments.forEach((seg) => {
      seg.duration = seg.fallbackDur;
    });
  }

  let cursor = 0;
  for (const seg of segments) {
    seg.start = round2(cursor);
    cursor += seg.duration;
  }
  const totalDuration = round2(cursor);

  const hookSeg = segments[0];
  const stepSegs = segments.filter((s) => s.kind === 'step');
  const ctaSeg = segments[segments.length - 1];

  // Cortar video real de Playwright en clips sincronizados exactamente a la voz de Alex
  if (shouldRender) {
    await updateAgent('visual', {
      status: 'working',
      current_task: `Cortando ${stepSegs.length} clips reales de Pulso-POS...`,
      progress: 56,
    });
    for (const s of stepSegs) {
      const outClip = path.join(clipsDir, `${s.id}.mp4`);
      await sliceLiveClip(liveVideoPath, s.liveStart, s.liveEnd, s.duration, outClip);
    }
  }

  // Duraciones reales de los MP3 en assets/sfx/ para evitar warnings de HyperFrames
  const SFX_DURATIONS = {
    'whoosh-short.mp3': 0.56,
    'click-soft.mp3': 0.36,
    'pop.mp3': 0.71,
    'chime.mp3': 1.4,
    'notification.mp3': 1.4,
  };

  // SFX reales sincronizados
  sfxTracks.push({
    id: 'sfx-hook-in',
    src: 'assets/sfx/whoosh-short.mp3',
    start: 0.02,
    duration: SFX_DURATIONS['whoosh-short.mp3'],
    volume: 0.35,
  });

  stepSegs.forEach((s) => {
    if (s.sfx) {
      const isTap = s.sfx === 'click-soft.mp3' || s.sfx === 'pop.mp3';
      const sfxStart = isTap
        ? round2(s.start + Math.min(1.1, s.duration * 0.38))
        : round2(s.start + (s.sfx === 'chime.mp3' ? 0.35 : 0.05));
      sfxTracks.push({
        id: `sfx-${s.id}`,
        src: `assets/sfx/${s.sfx}`,
        start: sfxStart,
        duration: SFX_DURATIONS[s.sfx] || 0.7,
        volume: s.sfx === 'chime.mp3' ? 0.42 : 0.30,
      });
    }
  });

  sfxTracks.push({
    id: 'sfx-cta',
    src: 'assets/sfx/chime.mp3',
    start: round2(ctaSeg.start + 0.05),
    duration: SFX_DURATIONS['chime.mp3'],
    volume: 0.36,
  });

  const videosHtml = stepSegs
    .map(
      (s, idx) =>
        `            <video id="vid-${s.id}" class="clip screen-video" src="assets/clips/${s.id}.mp4" data-start="${s.start}" data-duration="${s.duration}" data-track-index="1" muted style="z-index:${2 + idx}"></video>`
    )
    .join('\n');

  const overlaysHtml = stepSegs
    .map((s) => {
      const calloutsHtml = (s.callouts || [])
        .slice(0, 2)
        .map((c) => {
          const side = c.side === 'left' ? 'left' : 'right';
          const textHtml = escapeHtml(c.text || '').replace(/\n/g, '<br />');
          return `          <div class="side-callout ${side}">${textHtml}</div>`;
        })
        .join('\n');

      return `
      <div
        id="${s.id}"
        class="clip step-overlay-clip"
        data-start="${s.start}"
        data-duration="${s.duration}"
        data-track-index="2"
        style="z-index: 26;"
      >
        <div>
          <div class="step-badge-wrap">
            <div class="step-pill">
              <span class="step-num">${s.index}</span>
              <span>${escapeHtml(String(s.badge || '').replace(/^(Paso\s*\d+|Listo)\s*[·:\-]\s*/i, '').replace(/^\d+\.\s*/, ''))}</span>
            </div>
          </div>
${calloutsHtml}
          <div class="caption-wrap">
            ${buildKaraokeHtml(s.words, s.start, s.duration, s.caption, s.highlight)}
          </div>
        </div>
      </div>`;
    })
    .join('\n');

  const audioHtml = [
    ...voiceTracks.map(
      (t) =>
        `      <audio id="${t.id}" class="clip" src="${t.src}" data-start="${t.segRef.start}" data-duration="${t.audioDuration}" data-track-index="3"></audio>`
    ),
    ...sfxTracks.map(
      (s) =>
        `      <audio id="${s.id}" class="clip" src="${s.src}" data-start="${s.start}" data-duration="${s.duration}" data-volume="${s.volume}" data-track-index="4"></audio>`
    ),
  ].join('\n');

  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');
  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replaceAll('__HOOK_DUR__', String(hookSeg.duration))
    .replaceAll('__CTA_START__', String(ctaSeg.start))
    .replaceAll('__CTA_DUR__', String(ctaSeg.duration))
    .replaceAll('__PILLAR_LABEL__', escapeHtml(script.pillar_label || 'Pulso-POS'))
    .replaceAll('__EPISODE_TAG__', escapeHtml(`EP ${String(script.episode_number || 1).padStart(2, '0')} · EN VIVO`))
    .replaceAll('__HOOK_HTML__', highlightText(script.hook, '4 segundos'))
    .replaceAll('__POSTER_IMG__', `assets/screens/${escapeHtml(posterFile)}`)
    .replaceAll('__CTA__', escapeHtml(script.cta))
    .replace('<!-- __LIVE_VIDEOS__ -->', videosHtml)
    .replace('<!-- __STEP_OVERLAYS__ -->', overlaysHtml)
    .replace('<!-- __AUDIO__ -->', audioHtml);

  await fs.writeFile(indexPath, html, 'utf8');
  return totalDuration;
}

async function buildIphoneDemo(script, shouldRender, enableTts) {
  const episodeDir = path.resolve('video-assets/episodes', script.episode_id || '');
  const hasDir = await exists(episodeDir);
  if (!hasDir) throw new Error(`Faltan capturas reales en ${episodeDir}`);

  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(demoTemplateDir, workDir, { recursive: true });

  const assetsDir = path.join(workDir, 'assets');
  const screensDir = path.join(assetsDir, 'screens');
  await fs.mkdir(screensDir, { recursive: true });
  await fs.cp(episodeDir, screensDir, { recursive: true });

  // Si existe meta.json generado por Playwright, aplicar coordenadas reales exactas
  const metaPath = path.join(episodeDir, 'meta.json');
  let meta = null;
  if (await exists(metaPath)) {
    meta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
  }

  const steps = (script.steps || []).map((step, i) => {
    const metaStep = meta?.steps?.[i] || {};
    return {
      ...step,
      img: metaStep.img || step.img,
      focus: metaStep.focus || step.focus || { scale: 1.08, x: 0, y: 0 },
      tap: metaStep.tap !== undefined ? metaStep.tap : step.tap,
    };
  });

  // Segmentos de narración (Hook + Pasos reales + CTA)
  const segments = [
    { kind: 'hook', id: 'hook', speech: script.hook, fallbackDur: 3.2 },
    ...steps.map((s, i) => ({
      ...s,
      kind: 'step',
      id: `step-${i + 1}`,
      index: i + 1,
      fallbackDur: 4.0,
    })),
    { kind: 'cta', id: 'cta', speech: script.cta, fallbackDur: 3.0 },
  ];

  const voiceTracks = [];
  const sfxTracks = [];

  if (enableTts) {
    await logEvent('visual', `Productor sintetizando ${segments.length} locuciones con voz ${ttsVoice}`, {
      jobId: script.job_id,
    });
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const res = await synthesizeSegment(seg.id, seg.speech, assetsDir, seg.fallbackDur);
      seg.duration = res.clipDuration;
      voiceTracks.push({ id: `voice-${seg.id}`, src: res.src, audioDuration: res.audioDuration, segRef: seg });
      await updateAgent('visual', {
        status: 'working',
        current_task: `Voz ${ttsVoice} ${i + 1}/${segments.length}`,
        progress: Math.round(15 + ((i + 1) / segments.length) * 45),
      });
    }
  } else {
    segments.forEach((seg) => {
      seg.duration = seg.fallbackDur;
    });
  }

  let cursor = 0;
  for (const seg of segments) {
    seg.start = round2(cursor);
    cursor += seg.duration;
  }
  const totalDuration = round2(cursor);

  const hookSeg = segments[0];
  const stepSegs = segments.filter((s) => s.kind === 'step');
  const ctaSeg = segments[segments.length - 1];

  // Agregar SFX reales en cada transición y toque táctil
  sfxTracks.push({
    id: 'sfx-hook-in',
    src: 'assets/sfx/whoosh-short.mp3',
    start: 0.02,
    duration: 0.8,
    volume: 0.35,
  });

  stepSegs.forEach((s) => {
    if (s.sfx) {
      const isTap = s.sfx === 'click-soft.mp3' || s.sfx === 'pop.mp3';
      const sfxStart = isTap
        ? round2(s.start + Math.min(1.35, s.duration * 0.45))
        : round2(s.start + (s.sfx === 'chime.mp3' ? 0.45 : 0.05));
      sfxTracks.push({
        id: `sfx-${s.id}`,
        src: `assets/sfx/${s.sfx}`,
        start: sfxStart,
        duration: 1.4,
        volume: s.sfx === 'chime.mp3' ? 0.42 : 0.32,
      });
    }
  });

  sfxTracks.push({
    id: 'sfx-cta',
    src: 'assets/sfx/chime.mp3',
    start: round2(ctaSeg.start + 0.05),
    duration: 1.8,
    volume: 0.36,
  });

  const stepsHtml = stepSegs
    .map((s, idx) => {
      const isLast = idx === stepSegs.length - 1;
      const tapHtml = s.tap
        ? `<div class="tap-marker" style="left:${s.tap.x}%;top:${s.tap.y}%"><div class="tap-ring"></div><div class="tap-core"></div></div>`
        : '';
      const toastHtml = isLast
        ? `<div class="success-toast"><span>✓</span><span>Registrado en Pulso</span></div>`
        : '';
      return `
      <div
        id="${s.id}"
        class="clip step-clip"
        data-start="${s.start}"
        data-duration="${s.duration}"
        data-track-index="1"
        data-focus-scale="${s.focus?.scale || 1}"
        data-focus-x="${s.focus?.x || 0}"
        data-focus-y="${s.focus?.y || 0}"
      >
        <div>
          <div class="step-badge-wrap">
            <div class="step-pill">
              <span class="step-num">${s.index}</span>
              <span>${escapeHtml(s.badge)}</span>
            </div>
          </div>
          <div class="phone-stage">
            <div class="phone-shell">
              <div class="phone-screen">
                <div class="phone-island"></div>
                <div class="screen-zoom-wrap">
                  <img class="screen-img" src="assets/screens/${escapeHtml(s.img)}" alt="${escapeHtml(s.badge)}" />
                  ${tapHtml}
                </div>
              </div>
            </div>
          </div>
          ${toastHtml}
          <div class="caption-wrap">
            <div class="caption-box">${highlightText(s.caption, s.highlight)}</div>
          </div>
        </div>
      </div>`;
    })
    .join('\n');

  const audioHtml = [
    ...voiceTracks.map(
      (t) =>
        `      <audio id="${t.id}" class="clip" src="${t.src}" data-start="${t.segRef.start}" data-duration="${t.audioDuration}" data-track-index="2"></audio>`
    ),
    ...sfxTracks.map(
      (s) =>
        `      <audio id="${s.id}" class="clip" src="${s.src}" data-start="${s.start}" data-duration="${s.duration}" data-volume="${s.volume}" data-track-index="3"></audio>`
    ),
  ].join('\n');

  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');
  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replaceAll('__HOOK_DUR__', String(hookSeg.duration))
    .replaceAll('__CTA_START__', String(ctaSeg.start))
    .replaceAll('__CTA_DUR__', String(ctaSeg.duration))
    .replaceAll('__PILLAR_LABEL__', escapeHtml(script.pillar_label || 'Pulso-POS'))
    .replaceAll('__EPISODE_TAG__', escapeHtml(`EP ${String(script.episode_number || 1).padStart(2, '0')}`))
    .replaceAll('__HOOK_HTML__', highlightText(script.hook, '4 segundos'))
    .replaceAll('__HOOK_IMG__', `assets/screens/${escapeHtml(steps[0]?.img || '01-cobranza.png')}`)
    .replaceAll('__CTA__', escapeHtml(script.cta))
    .replace('<!-- __STEPS__ -->', stepsHtml)
    .replace('<!-- __AUDIO__ -->', audioHtml);

  await fs.writeFile(indexPath, html, 'utf8');
  return totalDuration;
}

async function buildFallbackTemplate(script) {
  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(fallbackTemplateDir, workDir, { recursive: true });
  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');
  const scenes = script.steps || [];
  let cursor = 3;
  const sceneHtml = scenes
    .map((s, i) => {
      const start = cursor;
      cursor += 4;
      return `<div id="scene-${i + 1}" class="clip scene" data-start="${start}" data-duration="4" data-track-index="1"><div class="scene-inner"><div class="step-badge">0${i + 1}</div><h2>${escapeHtml(s.badge || '')}</h2><p>${escapeHtml(s.caption || '')}</p></div></div>`;
    })
    .join('\n');
  const totalDuration = cursor + 3;
  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replaceAll('__HOOK_DUR__', '3')
    .replaceAll('__CTA_START__', String(cursor))
    .replaceAll('__CTA_DUR__', '3')
    .replaceAll('__PILLAR_LABEL__', escapeHtml(script.pillar_label || 'Pulso-POS'))
    .replaceAll('__HOOK__', escapeHtml(script.hook))
    .replaceAll('__CTA__', escapeHtml(script.cta))
    .replaceAll('__BG__', '#0F172A')
    .replaceAll('__SURFACE__', '#1E293B')
    .replaceAll('__PRIMARY__', '#1E3A8A')
    .replaceAll('__ACCENT__', '#10B981')
    .replace('<!-- __SCENES__ -->', sceneHtml)
    .replace('<!-- __AUDIO__ -->', '');
  await fs.writeFile(indexPath, html, 'utf8');
  return totalDuration;
}

async function extractAudioEnvelope(filePath, fps = 24) {
  const sampleRate = fps * 100; // 2400 Hz -> 100 muestras por frame exacto a 24fps
  try {
    const { stdout } = await execFileAsync(
      'ffmpeg',
      ['-v', 'error', '-i', filePath, '-ac', '1', '-ar', String(sampleRate), '-f', 'f32le', 'pipe:1'],
      { encoding: 'buffer', maxBuffer: 8 * 1024 * 1024 }
    );
    const samplesPerFrame = 100;
    const totalSamples = Math.floor(stdout.length / 4);
    const frameCount = Math.ceil(totalSamples / samplesPerFrame);
    const raw = [];
    let peak = 0.001;
    for (let f = 0; f < frameCount; f++) {
      const start = f * samplesPerFrame;
      const end = Math.min(totalSamples, start + samplesPerFrame);
      let sumSq = 0;
      for (let s = start; s < end; s++) {
        const v = stdout.readFloatLE(s * 4);
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / Math.max(1, end - start));
      raw.push(rms);
      if (rms > peak) peak = rms;
    }
    return raw.map((r) => {
      const norm = r / peak;
      if (norm < 0.065) return 0;
      return Math.min(100, Math.round(Math.pow((norm - 0.065) / 0.935, 0.72) * 100));
    });
  } catch {
    return [];
  }
}

async function synthesizeSegmentWithVoice(id, text, assetsDir, fallbackDuration, voiceName, rate = '+4%') {
  const clean = cleanSpeechText(text);
  const fileName = `voice-${id}.mp3`;
  const outPath = path.join(assetsDir, fileName);
  const wordsPath = path.join(assetsDir, `voice-${id}.words.json`);
  await runCmd(edgeTtsPython, [
    edgeTtsScript,
    '--text', clean,
    '--voice', voiceName,
    '--rate', rate,
    '--out', outPath,
    '--words', wordsPath,
  ]);
  let words = [];
  try {
    words = JSON.parse(await fs.readFile(wordsPath, 'utf8'));
  } catch {
    words = [];
  }
  const audioDur = await probeAudioDuration(outPath).catch(() => fallbackDuration);
  const env = await extractAudioEnvelope(outPath, 24);
  return {
    id,
    src: `assets/${fileName}`,
    audioDuration: round2(audioDur),
    clipDuration: round2(Math.max(1.1, audioDur + 0.24)),
    words,
    env,
  };
}

async function buildOpalAd(script) {
  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(adOpalTemplateDir, workDir, { recursive: true });
  const totalDuration = 12;
  const adSpec = script.ad_spec || {
    eyebrow: 'Pulso-POS · Control de Fiados',
    modulePill: 'Tasa BCV auto',
    sheetTitle: 'Registrar Abono',
    ctaButton: '7 días gratis',
    url: 'PulsoPOS.web.app',
  };
  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');
  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replace('__AD_DATA_JSON__', JSON.stringify(adSpec))
    .replace('<!-- __AUDIO__ -->', '');
  await fs.writeFile(indexPath, html, 'utf8');
  return totalDuration;
}

async function buildSitcomGemini(script, enableTts) {
  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(sitcomTemplateDir, workDir, { recursive: true });
  const assetsDir = path.join(workDir, 'assets');
  const spec = script.sitcom_spec || {
    footer: `DEV × GEMINI · EP ${String(script.episode_number || 1).padStart(2, '0')}`,
    screens: [{ id: 'code-1', title: 'console.js', html: `<div class="console-big">${escapeHtml(script.topic)}</div>` }],
    lines: [
      { speaker: 'dev', camera: 'wide', screen: 'code-1', emotion: 'confused', text: script.hook || script.topic, speech: script.hook || script.topic, duration: 3.2 },
    ],
  };

  let cursor = 0.25;
  const timedLines = [];
  const audioTags = [];

  for (let i = 0; i < (spec.lines || []).length; i++) {
    const line = spec.lines[i];
    const id = `line-${String(i + 1).padStart(2, '0')}`;
    let lineDur = Number(line.duration || 2.8);
    let audioDur = lineDur;
    let words = [];
    let env = [];

    if (enableTts) {
      const voice = line.speaker === 'gemini' ? sitcomGeminiVoice : ttsVoice;
      const rate = line.speaker === 'gemini' ? '+4%' : '+6%';
      const seg = await synthesizeSegmentWithVoice(id, line.speech || line.text, assetsDir, lineDur, voice, rate);
      lineDur = seg.clipDuration;
      audioDur = seg.audioDuration;
      words = seg.words || [];
      env = seg.env || [];
      audioTags.push(
        `      <audio id="${id}" class="clip" src="${seg.src}" data-start="${round2(cursor)}" data-duration="${seg.audioDuration}" data-volume="1.0" data-track-index="2"></audio>`
      );
    }

    timedLines.push({
      ...line,
      start: round2(cursor),
      duration: round2(lineDur),
      audioDuration: round2(audioDur),
      words,
      env,
    });
    cursor = round2(cursor + lineDur + 0.14);
  }

  const totalDuration = round2(Math.max(10, cursor + 0.6));
  const payload = {
    screens: spec.screens || [],
    lines: timedLines,
  };

  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');
  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replaceAll('__BGM_DURATION__', String(round2(Math.min(totalDuration, 65.5))))
    .replaceAll('__EPISODE_FOOTER__', escapeHtml(spec.footer || `DEV × GEMINI · EP ${String(script.episode_number || 1).padStart(2, '0')}`))
    .replace('__SITCOM_DATA_JSON__', JSON.stringify(payload))
    .replace('<!-- __AUDIO__ -->', audioTags.join('\n'));
  await fs.writeFile(indexPath, html, 'utf8');
  return totalDuration;
}

async function buildKineticPulsoDemo(script, enableTts) {
  await fs.rm(workDir, { recursive: true, force: true });
  await fs.cp(kineticTemplateDir, workDir, { recursive: true });
  const assetsDir = path.join(workDir, 'assets');
  const episode = findEpisode(script.episode_id) || null;
  const spec = buildKineticSpecForEpisode(episode, script);

  let cursor = 0.25;
  const timedScenes = [];
  const audioTags = [];

  for (let i = 0; i < (spec.scenes || []).length; i++) {
    const sc = spec.scenes[i];
    const id = `scene-${String(i + 1).padStart(2, '0')}`;
    let sceneDur = Number(sc.duration || 8.0);
    let words = [];

    if (enableTts && sc.speech) {
      const seg = await synthesizeSegmentWithVoice(id, sc.speech, assetsDir, sceneDur, ttsVoice, '+4%');
      sceneDur = round2(Math.max(sc.type === 'outro' ? 7.8 : 6.0, seg.audioDuration + 0.55));
      words = seg.words || [];
      audioTags.push(
        `      <audio id="${id}" class="clip" src="${seg.src}" data-start="${round2(cursor)}" data-duration="${seg.audioDuration}" data-volume="1.0" data-track-index="2"></audio>`
      );
    }

    // SFX táctiles relativos al inicio de la escena
    (sc.sfx || []).forEach((fx, fi) => {
      const sfxStart = round2(cursor + Number(fx.at || 0));
      if (sfxStart < cursor + sceneDur - 0.1) {
        audioTags.push(
          `      <audio id="${id}-sfx-${fi}" class="clip" src="assets/sfx/${escapeHtml(fx.file)}" data-start="${sfxStart}" data-duration="0.7" data-volume="${fx.volume ?? 0.4}" data-track-index="3"></audio>`
        );
      }
    });

    timedScenes.push({
      ...sc,
      start: round2(cursor),
      duration: round2(sceneDur),
      words,
    });
    cursor = round2(cursor + sceneDur + 0.12);
  }

  const totalDuration = round2(Math.max(20, cursor + 0.45));
  const payload = {
    chapterNum: spec.chapterNum || script.episode_number || 1,
    sectionLabel: spec.sectionLabel || 'PULSO-POS',
    scenes: timedScenes,
  };

  const indexPath = path.join(workDir, 'index.html');
  let html = await fs.readFile(indexPath, 'utf8');
  html = html
    .replaceAll('__TOTAL_DURATION__', String(totalDuration))
    .replaceAll('__BGM_DURATION__', String(round2(Math.min(totalDuration, 94.5))))
    .replace('__KINETIC_DATA_JSON__', JSON.stringify(payload))
    .replace('<!-- __AUDIO__ -->', audioTags.join('\n'));
  await fs.writeFile(indexPath, html, 'utf8');
  return totalDuration;
}

async function main() {
  const script = JSON.parse(await fs.readFile(scriptPath, 'utf8'));
  const shouldRender = process.env.SKIP_RENDER !== 'true';
  const enableTts = shouldRender && process.env.SKIP_TTS !== 'true';
  const useUpload = process.env.SKIP_UPLOAD !== 'true';

  await updateAgent('visual', {
    status: 'working',
    current_task: `Produciendo #${String(script.episode_number || 1).padStart(2, '0')} ${script.topic}`,
    progress: 15,
  });

  const seriesId =
    script.series === 'pulso_ad' || script.pillar === 'pulso_ad'
      ? 'pulso_ad'
      : script.series === 'sitcom_gemini' || script.pillar === 'sitcom_gemini'
        ? 'sitcom_gemini'
        : 'pulso_demo';

  let hasReal = false;
  let hasLiveVideo = false;
  let renderMode = 'plantilla base';
  let totalDuration = 12;

  if (seriesId === 'pulso_ad') {
    renderMode = 'anuncio Opal Motion Graphics (2pm)';
    totalDuration = await buildOpalAd(script);
  } else if (seriesId === 'sitcom_gemini') {
    renderMode = 'sitcom 3D Dev × Gemini (7pm)';
    totalDuration = await buildSitcomGemini(script, enableTts);
  } else {
    renderMode = 'demo cinético Pulso-POS (9am)';
    hasReal = true;
    totalDuration = await buildKineticPulsoDemo(script, enableTts);
  }

  if (!shouldRender) {
    await logEvent('visual', `Composición HTML lista (${renderMode})`, {
      jobId: script.job_id,
    });
    console.log(`HTML listo (${totalDuration}s, real=${hasReal}, live=${hasLiveVideo})`);
    return;
  }

  await updateAgent('visual', {
    status: 'working',
    current_task: 'Renderizando MP4 1080×1920 con HyperFrames...',
    progress: 72,
  });
  await runCmd(hfBin, [...hfArgs, 'browser', 'ensure']);
  await runCmd(hfBin, [...hfArgs, 'render', '--quality', 'looks', '-o', outputMp4], {
    cwd: workDir,
  });

  if (useUpload) {
    const buffer = await fs.readFile(outputMp4);
    const uploaded = await uploadRenderToGitHubRelease(script.job_id || Date.now(), buffer);
    await updateJob(script.job_id, {
      status: 'waiting_approval',
      video_url: uploaded.videoUrl,
      release_id: uploaded.releaseId,
      release_tag: uploaded.tagName,
      has_voice: enableTts,
      voice: ttsVoice,
      has_real_captures: hasReal,
      has_live_video: hasLiveVideo,
      duration_seconds: totalDuration,
    });
    await logEvent(
      'visual',
      uploaded.videoUrl
        ? `MP4 ${renderMode} listo (${Math.round((buffer.length / 1024 / 1024) * 10) / 10} MB, ${totalDuration}s, voz=${ttsVoice})`
        : 'MP4 renderizado localmente',
      { jobId: script.job_id, level: 'success' }
    );
    await notifyTelegram(script, uploaded.videoUrl);
  }

  await updateAgent('visual', {
    status: 'waiting_approval',
    current_task: `Listo: #${String(script.episode_number || 1).padStart(2, '0')} ${script.topic}`,
    progress: 100,
  });
  console.log(`Render listo: ${script.job_id} (${totalDuration}s, voz=${ttsVoice}, real=${hasReal}, live=${hasLiveVideo})`);
}

main().catch(async (err) => {
  console.error(err);
  await updateAgent('visual', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
