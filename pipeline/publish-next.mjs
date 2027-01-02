// Publicador programado: publica el SIGUIENTE video YA PREPARADO Y APROBADO
// cuando llega su día/hora (o en orden FIFO si no tiene fecha específica).
// Permite preparar todos los videos por adelantado sin esperar a que pasen los días.

import admin from 'firebase-admin';
import { spawn } from 'node:child_process';
import { isFirebaseConfigured, logEvent, updateAgent } from './firebase.mjs';

function runNode(scriptPath, env) {
  return new Promise((resolve, reject) => {
    const child = spawn('node', [scriptPath], { stdio: 'inherit', env });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${scriptPath} salió con código ${code}`));
    });
  });
}

function getDb() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  if (!admin.apps.length) {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  }
  return admin.firestore();
}

function hasAnySocialToken() {
  return Boolean(
    (process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET && process.env.YT_REFRESH_TOKEN) ||
    (process.env.IG_USER_ID && process.env.IG_ACCESS_TOKEN) ||
    process.env.TIKTOK_ACCESS_TOKEN ||
    (process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET && process.env.TIKTOK_REFRESH_TOKEN)
  );
}

function getVeParts(ms = Date.now()) {
  const ve = new Date(ms - 4 * 3600 * 1000);
  const y = ve.getUTCFullYear();
  const m = String(ve.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ve.getUTCDate()).padStart(2, '0');
  return { dateStr: `${y}-${m}-${d}`, hour: ve.getUTCHours() };
}

function getJobSlot(j) {
  return (
    j.schedule_slot ||
    (j.series === 'sitcom_gemini' ? '19:00' : j.series === 'pulso_ad' ? '14:00' : '09:00')
  );
}

async function main() {
  if (!isFirebaseConfigured()) {
    console.log('[publish-next] Firebase no configurado.');
    return;
  }

  const db = getDb();
  const explicitJobId = (process.env.JOB_ID || '').trim();
  const requestedSlot = (process.env.SLOT || '').trim();

  let targetJobId = explicitJobId;
  if (!targetJobId) {
    const nowMs = Date.now();
    const veNow = getVeParts(nowMs);

    let targetSlot = null;
    if (requestedSlot === '09:00' || requestedSlot === '19:00') {
      targetSlot = requestedSlot;
    } else if (veNow.hour >= 8 && veNow.hour <= 15) {
      targetSlot = '09:00';
    } else if (veNow.hour >= 18 || veNow.hour <= 1) {
      targetSlot = '19:00';
    } else {
      console.log(`[publish-next] Fuera de ventana de publicación VE (hora=${veNow.hour}); omitido.`);
      return;
    }

    const slotVeDate =
      targetSlot === '19:00' && veNow.hour <= 1
        ? getVeParts(nowMs - 12 * 3600 * 1000).dateStr
        : veNow.dateStr;

    const pubSnap = await db.collection('jobs').where('status', '==', 'published').get();
    const alreadyPublishedToday = pubSnap.docs.some((doc) => {
      const data = doc.data();
      if (getJobSlot(data) !== targetSlot || !data.published_at) return false;
      const pubMs = Date.parse(data.published_at);
      return Number.isFinite(pubMs) && getVeParts(pubMs).dateStr === slotVeDate;
    });
    if (alreadyPublishedToday) {
      console.log(`[publish-next] Turno ${targetSlot} ya publicado para ${slotVeDate}; se omite para no duplicar.`);
      return;
    }

    const snap = await db.collection('jobs').where('status', '==', 'approved').get();
    if (snap.empty) {
      console.log(`[publish-next] No hay videos aprobados en cola para el turno ${targetSlot}.`);
      return;
    }

    const due = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((j) => {
        if (!j.video_url) return false;
        if (getJobSlot(j) !== targetSlot) return false;
        if (!j.scheduled_for) return true;
        const t = Date.parse(j.scheduled_for);
        return Number.isNaN(t) || t <= nowMs;
      })
      .sort((a, b) => {
        const ta = Date.parse(a.approved_at || a.created_at || 0);
        const tb = Date.parse(b.approved_at || b.created_at || 0);
        return ta - tb;
      });

    if (due.length === 0) {
      console.log(`[publish-next] No hay videos aprobados en cola para el turno ${targetSlot}.`);
      return;
    }
    targetJobId = due[0].id;
  }

  if (!hasAnySocialToken()) {
    console.log(`[publish-next] Video ${targetJobId} listo en cola, pero faltan credenciales YT/IG/TikTok en Secrets.`);
    await updateAgent('publicador', {
      status: 'idle',
      current_task: 'En pausa · Falta conectar redes',
      progress: 0,
    });
    await logEvent('publicador', `Video ${targetJobId} esperando credenciales YT/IG/TikTok para publicar`, {
      jobId: targetJobId,
      level: 'warning',
    });
    return;
  }

  console.log(`[publish-next] Publicando siguiente video listo: ${targetJobId}`);
  await runNode('pipeline/publish.mjs', { ...process.env, JOB_ID: targetJobId });
}

main().catch(async (err) => {
  console.error(err);
  await updateAgent('publicador', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
