// Helper de Firebase Admin SDK (Firestore + Firebase Storage) para GitHub Actions
// Si FIREBASE_SERVICE_ACCOUNT_JSON no está configurado, funciona en modo local sin fallar.

import admin from 'firebase-admin';

const SERVICE_ACCOUNT_RAW = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET;

let initialized = false;
let db = null;
let bucket = null;

export const SEED_AGENTS = [
  { id: 'director', name: 'Director', role: 'Orquestador Editorial', zone: 'Mesa del Director', status: 'idle', current_task: 'Esperando próximo turno', progress: 0 },
  { id: 'investigador', name: 'Lupa', role: 'Investigador de Ideas', zone: 'Zona Investigación', status: 'idle', current_task: 'Banco de temas listo', progress: 0 },
  { id: 'guionista', name: 'Pluma', role: 'Guionista & Hooks', zone: 'Sala de Guiones', status: 'idle', current_task: 'Esperando brief', progress: 0 },
  { id: 'visual', name: 'Frame', role: 'Director HyperFrames', zone: 'Estudio HyperFrames', status: 'idle', current_task: 'Plantilla 9:16 lista', progress: 0 },
  { id: 'audio', name: 'Onda', role: 'Audio & Subtítulos', zone: 'Cabina de Audio', status: 'idle', current_task: 'SFX y voz en espera', progress: 0 },
  { id: 'publicador', name: 'Cohete', role: 'Publicador Multi-Red', zone: 'Muelle de Publicación', status: 'idle', current_task: 'YT / IG / TikTok listos', progress: 0 },
];

export function isFirebaseConfigured() {
  return Boolean(SERVICE_ACCOUNT_RAW);
}

function ensureInit() {
  if (initialized || !isFirebaseConfigured()) return false;
  const serviceAccount = JSON.parse(SERVICE_ACCOUNT_RAW);
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: STORAGE_BUCKET || `${serviceAccount.project_id}.firebasestorage.app`,
    });
  }
  db = admin.firestore();
  bucket = admin.storage().bucket();
  initialized = true;
  return true;
}

export async function seedAgentsIfNeeded() {
  if (!ensureInit()) return;
  const batch = db.batch();
  for (const agent of SEED_AGENTS) {
    const ref = db.collection('agents').doc(agent.id);
    const snap = await ref.get();
    if (!snap.exists) {
      batch.set(ref, { ...agent, updated_at: new Date().toISOString() });
    }
  }
  await batch.commit();
}

export async function updateAgent(id, patch) {
  if (!ensureInit()) return null;
  const ref = db.collection('agents').doc(id);
  const data = { ...patch, updated_at: new Date().toISOString() };
  await ref.set(data, { merge: true });
  return { id, ...data };
}

export async function logEvent(agentId, message, { jobId = null, level = 'info' } = {}) {
  console.log(`[${agentId}][${level}] ${message}`);
  if (!ensureInit()) return null;
  await db.collection('agent_events').add({
    agent_id: agentId,
    job_id: jobId,
    level,
    message,
    created_at: new Date().toISOString(),
  });
}

export async function createJob(job) {
  const now = new Date().toISOString();
  if (!ensureInit()) return { id: `local-${Date.now()}`, ...job, created_at: now, updated_at: now };
  const ref = await db.collection('jobs').add({
    ...job,
    created_at: now,
    updated_at: now,
  });
  return { id: ref.id, ...job, created_at: now, updated_at: now };
}

export async function getJob(jobId) {
  if (!ensureInit()) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON no configurado');
  const snap = await db.collection('jobs').doc(jobId).get();
  if (!snap.exists) throw new Error(`Job no encontrado: ${jobId}`);
  return { id: snap.id, ...snap.data() };
}

export async function updateJob(jobId, patch) {
  const now = new Date().toISOString();
  if (!ensureInit()) return { id: jobId, ...patch, updated_at: now };
  await db.collection('jobs').doc(jobId).set({ ...patch, updated_at: now }, { merge: true });
  return { id: jobId, ...patch, updated_at: now };
}

export async function uploadRenderToStorage(storagePath, buffer) {
  if (!ensureInit() || !bucket) return null;
  const file = bucket.file(`renders/${storagePath}`);
  await file.save(buffer, {
    contentType: 'video/mp4',
    resumable: false,
    public: true,
    metadata: { cacheControl: 'public, max-age=86400' },
  });
  return `https://storage.googleapis.com/${bucket.name}/renders/${storagePath}`;
}

export async function deleteRenderFromStorage(storagePath) {
  if (!ensureInit() || !bucket || !storagePath) return;
  try {
    await bucket.file(`renders/${storagePath}`).delete({ ignoreNotFound: true });
  } catch (err) {
    console.warn(`Storage cleanup warning: ${err.message}`);
  }
}
