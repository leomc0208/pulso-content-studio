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

    const { script: generated, modelUsed } = await generateWithTopGemini(episode, pillar, episode.title);
    const payload = mergeEpisodeWithGenerated(episode, pillar, generated, modelUsed);

    const hasDir = await fs.access(path.resolve('video-assets/episodes', episode.id)).then(() => true).catch(() => false);

    await db.collection('ideas').doc(item.id).set(
      {
        status: 'script_ready',
        script: payload,
        model_used: payload.model_used,
        has_real_captures: hasDir,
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

main().catch(async (err) => {
  console.error(err);
  await updateAgent('guionista', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
