// Procesador de cola de ideas aprobadas por el usuario desde la Oficina 3D (Guionista).
// Lee Firestore `ideas` con status == 'queued_script' ordenadas por `order` asc,
// genera cada guion con Gemini (anti-solapamiento), lo guarda en `ideas/{id}` como
// `script_ready` y deja el estado de Guionista en verde mientras trabaja y amarillo al pausar.

import fs from 'node:fs/promises';
import path from 'node:path';
import admin from 'firebase-admin';
import { PILLARS } from './config.mjs';
import { findEpisode } from './episodes.mjs';
import { isFirebaseConfigured, logEvent, seedAgentsIfNeeded, updateAgent } from './firebase.mjs';
import { generateWithTopGemini, mergeEpisodeWithGenerated } from './generate-script.mjs';

const MAX_BATCH = Number(process.env.MAX_BATCH || 5);

function getDb() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  if (!admin.apps.length) {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  }
  return admin.firestore();
}

async function main() {
  if (!isFirebaseConfigured()) {
    console.log('[process-ideas] FIREBASE_SERVICE_ACCOUNT_JSON no configurado.');
    return;
  }

  await seedAgentsIfNeeded();
  const db = getDb();
  const snap = await db.collection('ideas').where('status', '==', 'queued_script').get();

  if (snap.empty) {
    console.log('[process-ideas] No hay ideas en cola.');
    return;
  }

  const queued = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999))
    .slice(0, MAX_BATCH);

  console.log(`[process-ideas] Procesando ${queued.length} idea(s) en orden...`);

  for (let i = 0; i < queued.length; i++) {
    const item = queued[i];
    const episode = findEpisode(item.episode_id || item.id);
    if (!episode) {
      await db.collection('ideas').doc(item.id).set(
        { status: 'error', error: 'Episodio no encontrado en catálogo', updated_at: new Date().toISOString() },
        { merge: true }
      );
      continue;
    }

    const pillar = PILLARS[episode.pillar] || PILLARS.pulso;
    const now = new Date().toISOString();

    await db.collection('ideas').doc(item.id).set(
      { status: 'scripting', updated_at: now },
      { merge: true }
    );
    await updateAgent('guionista', {
      status: 'working',
      current_task: `Guion #${episode.number}: ${episode.title}`,
      progress: Math.round(((i + 0.3) / queued.length) * 100),
    });

    const hasCuratedSeriesSpec = Boolean(episode.sitcom_spec || episode.ad_spec);
    const { script: generated, modelUsed } = hasCuratedSeriesSpec
      ? { script: null, modelUsed: 'curated-skill' }
      : await generateWithTopGemini(episode, pillar, episode.title);
    const payload = mergeEpisodeWithGenerated(episode, pillar, generated, modelUsed);

    const hasDir = await fs.access(path.resolve('video-assets/episodes', episode.id)).then(() => true).catch(() => false);
    const hasLiveWebm = await fs.access(path.resolve('video-assets/episodes', episode.id, 'demo-flow.webm')).then(() => true).catch(() => false);

    await db.collection('ideas').doc(item.id).set(
      {
        status: 'script_ready',
        script: payload,
        model_used: payload.model_used,
        has_real_captures: hasDir,
        has_live_video: hasLiveWebm,
        error: null,
        updated_at: new Date().toISOString(),
      },
      { merge: true }
    );

    await logEvent(
      'guionista',
      `Guion #${String(episode.number).padStart(2, '0')} listo (${payload.model_used}): "${payload.hook}"`,
      { level: 'success' }
    );
    console.log(`[process-ideas] OK #${episode.number} (${episode.id}) -> ${payload.model_used}`);
  }

  await updateAgent('guionista', {
    status: 'idle',
    current_task: `En pausa · ${queued.length} guion(es) listo(s)`,
    progress: 100,
  });
}

async function dispatchAutoProduction(db) {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !repo) {
    console.log('[auto-produce] Sin GITHUB_TOKEN/GITHUB_REPOSITORY; se omite disparo automático.');
    return;
  }

  const [ideasSnap, jobsSnap] = await Promise.all([
    db.collection('ideas').where('status', '==', 'script_ready').get(),
    db.collection('jobs').get(),
  ]);

  const busyEpisodes = new Set();
  for (const doc of jobsSnap.docs) {
    const j = doc.data();
    if (!j.episode_id || j.status === 'discarded') continue;
    if (['queued', 'scripting', 'rendering', 'waiting_approval', 'approved', 'publishing', 'published'].includes(j.status)) {
      // Si es waiting_approval/approved/published con QA aprobado o en progreso, no duplicar
      if (j.status === 'waiting_approval' && j.qa_status === 'failed') continue;
      busyEpisodes.add(j.episode_id);
    }
  }

  const readyIdeas = ideasSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((it) => {
      const epId = it.episode_id || it.id;
      const isPausedAd = it.series === 'pulso_ad' || String(epId || '').startsWith('ad-');
      return epId && !isPausedAd && !busyEpisodes.has(epId);
    })
    .sort((a, b) => {
      const ea = findEpisode(a.episode_id || a.id)?.number ?? 99;
      const eb = findEpisode(b.episode_id || b.id)?.number ?? 99;
      return ea - eb;
    });

  let dispatched = 0;
  for (const item of readyIdeas) {
    if (dispatched >= 5) break; // Hasta 5 renders automáticos por corrida
    const epId = item.episode_id || item.id;
    const epObj = findEpisode(epId);
    const seriesId = item.series || epObj?.series || 'pulso_demo';
    const isSelfContained =
      seriesId === 'pulso_demo' || seriesId === 'pulso_ad' || seriesId === 'sitcom_gemini';
    if (!isSelfContained) {
      const hasLiveWebm = await fs
        .access(path.resolve('video-assets/episodes', epId, 'demo-flow.webm'))
        .then(() => true)
        .catch(() => false);
      if (!hasLiveWebm) continue;
    }

    const pillarToSend =
      seriesId === 'pulso_ad' ? 'pulso_ad' : seriesId === 'sitcom_gemini' ? 'sitcom_gemini' : 'pulso';

    const res = await fetch(
      `https://api.github.com/repos/${repo}/actions/workflows/generate-content.yml/dispatches`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ref: 'main',
          inputs: {
            episode_id: epId,
            pillar: pillarToSend,
            skip_render: 'false',
            use_existing_script: 'true',
          },
        }),
      }
    );

    if (res.ok) {
      dispatched++;
      await logEvent('director', `Auto-encadenado a Productor: ${epId} (sin esperar confirmación)`, { level: 'info' });
      console.log(`[auto-produce] Disparado generate-content.yml para ${epId}`);
    } else {
      console.warn(`[auto-produce] Error HTTP ${res.status} para ${epId}: ${(await res.text()).slice(0, 180)}`);
    }
  }
}

async function run() {
  if (!isFirebaseConfigured()) {
    console.log('[process-ideas] FIREBASE_SERVICE_ACCOUNT_JSON no configurado.');
    return;
  }
  await seedAgentsIfNeeded();
  const db = getDb();
  await main();
  await dispatchAutoProduction(db);
}

run().catch(async (err) => {
  console.error(err);
  await updateAgent('guionista', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
