// Helper de Firebase Admin SDK (SOLO Cloud Firestore — Plan Spark gratis, sin tarjeta)
// El almacenamiento temporal de videos se hace con GitHub Releases (ver media-github.mjs).

import admin from 'firebase-admin';

const SERVICE_ACCOUNT_RAW = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

let initialized = false;
let db = null;

export const SEED_AGENTS = [
  { id: 'director', name: 'Planificador', role: 'Plan y Calendario', zone: 'Mesa de Control', status: 'idle', current_task: 'Plan de 24 videos listo', progress: 0 },
  { id: 'guionista', name: 'Guionista', role: 'Gemini Pro · Guiones', zone: 'Sala de Guiones', status: 'idle', current_task: 'Esperando episodio', progress: 0 },
  { id: 'visual', name: 'Productor', role: 'HyperFrames + Voz Alex', zone: 'Estudio Central', status: 'idle', current_task: 'Mockup iPhone + SFX listos', progress: 0 },
  { id: 'qa', name: 'QA', role: 'Errores y Corrección', zone: 'Sala de Revisión', status: 'idle', current_task: 'ffprobe + audio check listos', progress: 0 },
  { id: 'publicador', name: 'Publicador', role: 'Redes Sociales', zone: 'Muelle de Publicación', status: 'idle', current_task: 'YT / IG / TikTok listos', progress: 0 },
];

export function isFirebaseConfigured() {
  return Boolean(SERVICE_ACCOUNT_RAW);
}

function ensureInit() {
  if (initialized) return true;
  if (!isFirebaseConfigured()) return false;
  const serviceAccount = JSON.parse(SERVICE_ACCOUNT_RAW);
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }
  db = admin.firestore();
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

export async function getPrivateDoc(docId) {
  if (!ensureInit()) return null;
  const snap = await db.collection('private_tokens').doc(docId).get();
  return snap.exists ? snap.data() : null;
}

export async function setPrivateDoc(docId, data) {
  const now = new Date().toISOString();
  if (!ensureInit()) return null;
  await db.collection('private_tokens').doc(docId).set({ ...data, updated_at: now }, { merge: true });
  return { id: docId, ...data, updated_at: now };
}
