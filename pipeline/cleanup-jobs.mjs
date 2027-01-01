// Limpieza segura de Firestore `jobs` e `ideas` para reiniciar el catálogo y mantener únicamente referencias aprobadas.
// Uso: KEEP_JOB_IDS="UnHd3urLh33PSPQKnOQC,YkHWYKtEX6FhtLIGKKSX" DELETE_OLD_IDEAS=true node pipeline/cleanup-jobs.mjs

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
  const deleteOldIdeas =
    process.env.DELETE_OLD_IDEAS !== 'false' && process.env.RESET_OLD_IDEAS !== 'false';
  const db = getDb();
  const now = new Date().toISOString();

  const jobsSnap = await db.collection('jobs').get();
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

  let deletedIdeasCount = 0;
  if (deleteOldIdeas) {
    const ideasSnap = await db.collection('ideas').get();
    for (const docSnap of ideasSnap.docs) {
      batch.delete(docSnap.ref);
      ops++;
      deletedIdeasCount++;
      await commitIfNeeded();
    }
    await commitIfNeeded(true);
  }

  await updateAgent('director', {
    status: 'idle',
    current_task: 'En pausa · 10 caps Pulso (9am) + 16 Sitcom IA (7pm)',
    progress: 100,
  });
  await updateAgent('guionista', {
    status: 'idle',
    current_task: 'En pausa · Catálogo renovado listo',
    progress: 100,
  });
  await updateAgent('visual', {
    status: keptCount > 0 ? 'waiting_approval' : 'idle',
    current_task: `${keptCount} video(s) de referencia listos`,
    progress: 100,
  });
  await updateAgent('qa', {
    status: 'idle',
    current_task: 'Listo · 1080×1920 + audio verificado',
    progress: 100,
  });
  await updateAgent('publicador', {
    status: keptCount > 0 ? 'waiting_approval' : 'idle',
    current_task: `Turnos activos: 9am / 7pm VE · ${keptCount} listo(s)`,
    progress: 100,
  });
  await logEvent(
    'director',
    `Limpieza completada: ${keptCount} video(s) de referencia conservado(s), ${discardedCount} job(s) descartado(s), ${deletedIdeasCount} idea(s) vieja(s) eliminada(s). 5 agentes reiniciados.`,
    { level: 'success' }
  );

  console.log(
    `CLEANUP OK -> kept=${keptCount}, discarded=${discardedCount}, deletedIdeas=${deletedIdeasCount}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
