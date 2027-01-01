// Limpieza segura de Firestore `jobs` e `ideas` para mantener únicamente los videos aprobados/vigentes.
// Uso: KEEP_JOB_IDS="RDTXAVTnQHXXr8N19BAc,yru5NyCltmBUtEt1vGp0" node pipeline/cleanup-jobs.mjs

import admin from 'firebase-admin';
import { isFirebaseConfigured, logEvent, updateAgent } from './firebase.mjs';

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
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON no configurado');
  }

  const keepIds = new Set(
    String(process.env.KEEP_JOB_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const resetIdeas = process.env.RESET_OLD_IDEAS !== 'false';
  const db = getDb();
  const now = new Date().toISOString();

  const jobsSnap = await db.collection('jobs').get();
  const keptEpisodes = new Set();
  let keptCount = 0;
  let discardedCount = 0;

  let batch = db.batch();
  let ops = 0;
  const commitIfNeeded = async (force = false) => {
    if (ops >= 400 || (force && ops > 0)) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  };

  for (const docSnap of jobsSnap.docs) {
    const data = docSnap.data();
    if (keepIds.has(docSnap.id)) {
      keptCount++;
      if (data.episode_id) keptEpisodes.add(data.episode_id);
      console.log(`KEEP job: ${docSnap.id} (${data.episode_id || data.topic || 'sin-ep'}) [${data.status}]`);
      continue;
    }
    if (data.status !== 'discarded') {
      batch.set(docSnap.ref, { status: 'discarded', updated_at: now }, { merge: true });
      ops++;
      discardedCount++;
      await commitIfNeeded();
    }
  }
  await commitIfNeeded(true);

  let resetIdeasCount = 0;
  if (resetIdeas) {
    const ideasSnap = await db.collection('ideas').get();
    for (const docSnap of ideasSnap.docs) {
      const data = docSnap.data();
      const epId = data.episode_id || docSnap.id;
      const isPausedAd = data.series === 'pulso_ad' || String(epId).startsWith('ad-');
      if (keptEpisodes.has(epId) && !isPausedAd) continue;
      if (data.status && data.status !== 'idle') {
        batch.set(
          docSnap.ref,
          { status: 'idle', order: null, updated_at: now },
          { merge: true }
        );
        ops++;
        resetIdeasCount++;
        await commitIfNeeded();
      }
    }
    await commitIfNeeded(true);
  }

  await updateAgent('director', {
    status: 'idle',
    current_task: 'En pausa · 9am Pulso + 7pm Sitcom (meta 5 c/u)',
    progress: 100,
  });
  await updateAgent('visual', {
    status: keptCount > 0 ? 'waiting_approval' : 'idle',
    current_task: `${keptCount} video(s) de anoche listos en biblioteca`,
    progress: 100,
  });
  await updateAgent('publicador', {
    status: keptCount > 0 ? 'waiting_approval' : 'idle',
    current_task: `Turnos activos: 9am / 7pm VE · ${keptCount} video(s) listos`,
    progress: 100,
  });
  await logEvent(
    'director',
    `Limpieza completada: ${keptCount} video(s) conservado(s), ${discardedCount} job(s) viejo(s) descartado(s), ${resetIdeasCount} idea(s) reiniciada(s). Anuncios 2pm en pausa.`,
    { level: 'success' }
  );

  console.log(
    `CLEANUP OK -> kept=${keptCount}, discarded=${discardedCount}, resetIdeas=${resetIdeasCount}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
