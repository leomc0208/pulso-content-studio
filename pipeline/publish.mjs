// Agente Publicador: YouTube Shorts (Data API v3), Instagram Reels (Graph API),
// TikTok (upload-to-inbox borrador gratis) y limpieza automática de GitHub Releases.

import crypto from 'node:crypto';
import { getJob, getPrivateDoc, logEvent, setPrivateDoc, updateAgent, updateJob } from './firebase.mjs';
import { deleteRenderGitHubRelease } from './media-github.mjs';

const jobId = process.env.JOB_ID;
if (!jobId) {
  console.error('Falta JOB_ID');
  process.exit(1);
}

async function publishYouTube(job) {
  const refreshToken = process.env.YT_REFRESH_TOKEN;
  const clientId = process.env.YT_CLIENT_ID;
  const clientSecret = process.env.YT_CLIENT_SECRET;
  if (!refreshToken || !clientId || !clientSecret || !job.video_url) {
    return { skipped: true, reason: 'Credenciales YT o video_url faltantes' };
  }

  // 1. Obtener access_token fresco
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!tokenRes.ok) throw new Error(`YouTube OAuth error: ${tokenRes.status}`);
  const { access_token: accessToken } = await tokenRes.json();

  // 2. Descargar MP4 temporal
  const videoRes = await fetch(job.video_url);
  if (!videoRes.ok) throw new Error(`No se pudo descargar MP4: ${videoRes.status}`);
  const videoBuffer = Buffer.from(await videoRes.arrayBuffer());

  // 3. Iniciar sesión resumable upload (privacyStatus explícito!)
  const metadata = {
    snippet: {
      title: (job.caption_youtube || job.hook || job.topic).slice(0, 95),
      description: `${job.caption_instagram || job.hook}\n\n${(job.hashtags || []).join(' ')}`,
      tags: (job.hashtags || []).map((t) => t.replace(/^#/, '')),
      categoryId: '28', // Science & Technology
    },
    status: {
      privacyStatus: process.env.YT_PRIVACY_STATUS || 'public',
      selfDeclaredMadeForKids: false,
    },
  };

  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(videoBuffer.length),
        'X-Upload-Content-Type': 'video/mp4',
      },
      body: JSON.stringify(metadata),
    }
  );
  if (!initRes.ok) throw new Error(`YouTube init error: ${initRes.status} ${await initRes.text()}`);
  const uploadUrl = initRes.headers.get('location');

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'video/mp4' },
    body: videoBuffer,
  });
  if (!putRes.ok) throw new Error(`YouTube upload error: ${putRes.status} ${await putRes.text()}`);
  const uploaded = await putRes.json();
  return { url: `https://youtube.com/shorts/${uploaded.id}` };
}

async function publishInstagramReel(job) {
  const igUserId = process.env.IG_USER_ID;
  const igToken = process.env.IG_ACCESS_TOKEN;
  if (!igUserId || !igToken || !job.video_url) {
    return { skipped: true, reason: 'Credenciales IG o video_url faltantes' };
  }

  const caption = `${job.caption_instagram || job.hook}\n\n${(job.hashtags || []).join(' ')}`;

  // Paso 1: Crear contenedor Reel
  const createRes = await fetch(`https://graph.instagram.com/v21.0/${igUserId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      media_type: 'REELS',
      video_url: job.video_url,
      caption,
      share_to_feed: true,
      access_token: igToken,
    }),
  });
  if (!createRes.ok) throw new Error(`IG create error: ${createRes.status} ${await createRes.text()}`);
  const { id: containerId } = await createRes.json();

  // Paso 2: Polling hasta FINISHED
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const stRes = await fetch(
      `https://graph.instagram.com/v21.0/${containerId}?fields=status_code&access_token=${encodeURIComponent(igToken)}`
    );
    const stData = await stRes.json();
    if (stData.status_code === 'FINISHED') break;
    if (stData.status_code === 'ERROR') throw new Error(`IG container ERROR: ${JSON.stringify(stData)}`);
  }

  // Paso 3: Publicar
  const pubRes = await fetch(`https://graph.instagram.com/v21.0/${igUserId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      creation_id: containerId,
      access_token: igToken,
    }),
  });
  if (!pubRes.ok) throw new Error(`IG publish error: ${pubRes.status} ${await pubRes.text()}`);
  const published = await pubRes.json();
  return { url: `https://www.instagram.com/reel/${published.id}/` };
}

async function getTikTokAccessToken() {
  const clientKey = (process.env.TIKTOK_CLIENT_KEY || '').trim();
  const clientSecret = (process.env.TIKTOK_CLIENT_SECRET || '').trim();
  const envRefresh = (process.env.TIKTOK_REFRESH_TOKEN || '').trim();
  const envAccess = (process.env.TIKTOK_ACCESS_TOKEN || '').trim();

  const seedHash = envRefresh
    ? crypto.createHash('sha256').update(envRefresh).digest('hex').slice(0, 16)
    : '';
  const stored = await getPrivateDoc('tiktok');
  const secretUpdated = Boolean(envRefresh) && stored?.seed_hash !== seedHash;

  if (
    !secretUpdated &&
    stored?.access_token &&
    stored?.expires_at &&
    Date.parse(stored.expires_at) > Date.now() + 10 * 60 * 1000
  ) {
    console.log('[tiktok] Reutilizando access_token vigente guardado en Firestore.');
    return stored.access_token;
  }

  const activeRefresh = secretUpdated ? envRefresh : (stored?.refresh_token || envRefresh);

  if (clientKey && clientSecret && activeRefresh) {
    const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cache-Control': 'no-cache',
      },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: activeRefresh,
      }),
    });

    const data = await res.json().catch(() => ({}));
    const newAccess = data?.access_token || data?.data?.access_token || '';
    const newRefresh = data?.refresh_token || data?.data?.refresh_token || '';
    const expiresIn = Number(data?.expires_in || data?.data?.expires_in || 7200);
    const refreshExpiresIn = Number(data?.refresh_expires_in || data?.data?.refresh_expires_in || 15552000);

    if (res.ok && newAccess) {
      await setPrivateDoc('tiktok', {
        access_token: newAccess,
        refresh_token: newRefresh || activeRefresh,
        seed_hash: seedHash,
        expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
        refresh_expires_at: new Date(Date.now() + refreshExpiresIn * 1000).toISOString(),
      });
      const rotated = Boolean(newRefresh && newRefresh !== activeRefresh);
      console.log(`[tiktok] Token refrescado OK (rotado=${rotated}, expira en ${Math.round(expiresIn / 60)} min).`);
      return newAccess;
    }

    const errCode = data?.error || data?.data?.error_code || 'no_access_token';
    const errDesc = data?.error_description || data?.message || '';
    console.error(`[tiktok] Refresh falló (HTTP ${res.status}): ${errCode} ${errDesc}`);
    throw new Error(
      `TikTok OAuth refresh falló (${errCode}): ${errDesc || 'refresh_token expirado o rotado — requiere reconectar TikTok OAuth'}`
    );
  }

  return envAccess;
}

async function sendTikTokDraft(job) {
  const ttToken = await getTikTokAccessToken();
  if (!ttToken || !job.video_url) {
    return { status: 'skipped_manual_telegram' };
  }

  // Descargar MP4 temporal en memoria (5-8 MB) para subir por bytes sin verificar dominio
  const videoRes = await fetch(job.video_url);
  if (!videoRes.ok) throw new Error(`No se pudo descargar MP4 para TikTok: ${videoRes.status}`);
  const videoBuffer = Buffer.from(await videoRes.arrayBuffer());
  const videoSize = videoBuffer.length;

  // Paso 1: Iniciar subida de borrador (upload-to-inbox FILE_UPLOAD, gratis y sin auditoría)
  const initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ttToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: videoSize,
        chunk_size: videoSize,
        total_chunk_count: 1,
      },
    }),
  });
  if (!initRes.ok) throw new Error(`TikTok draft init error: ${initRes.status} ${await initRes.text()}`);
  const data = await initRes.json();
  const uploadUrl = data?.data?.upload_url;
  const publishId = data?.data?.publish_id;
  if (!uploadUrl) {
    throw new Error(`TikTok no devolvió upload_url: ${JSON.stringify(data)}`);
  }

  // Paso 2: Enviar bytes del MP4 directo a upload_url
  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(videoSize),
      'Content-Range': `bytes 0-${videoSize - 1}/${videoSize}`,
    },
    body: videoBuffer,
  });
  if (!putRes.ok) throw new Error(`TikTok file upload error: ${putRes.status} ${await putRes.text()}`);

  return { status: 'draft_sent', publish_id: publishId };
}

async function main() {
  const job = await getJob(jobId);
  await updateJob(jobId, { status: 'publishing' });
  await updateAgent('publicador', { status: 'working', current_task: `Publicando: ${job.topic}`, progress: 20 });

  const yt = await publishYouTube(job);
  await updateAgent('publicador', { status: 'working', current_task: 'Subiendo Instagram Reel', progress: 55 });

  const ig = await publishInstagramReel(job);
  await updateAgent('publicador', { status: 'working', current_task: 'Enviando borrador a TikTok', progress: 80 });

  const tt = await sendTikTokDraft(job);

  // Borrar el Release temporal y tag en pulso-temp-media tras publicar
  if (job.release_id || job.release_tag) {
    await deleteRenderGitHubRelease(job.release_id, job.release_tag);
  }

  await updateJob(jobId, {
    status: 'published',
    youtube_url: yt.url || null,
    instagram_url: ig.url || null,
    tiktok_status: tt.status,
    published_at: new Date().toISOString(),
  });

  await updateAgent('publicador', { status: 'idle', current_task: 'Publicación completada', progress: 100 });
  await updateAgent('director', { status: 'idle', current_task: 'Esperando próximo turno', progress: 0 });
  await logEvent('publicador', `Publicado: YT=${yt.url || 'skip'} IG=${ig.url || 'skip'} TT=${tt.status}`, {
    jobId,
    level: 'success',
  });
}

main().catch(async (err) => {
  console.error(err);
  const isAuthError = /access_token_invalid|invalid_grant|TikTok OAuth refresh|scope_not_authorized/i.test(
    err.message
  );
  if (isAuthError) {
    await updateJob(jobId, { status: 'approved', last_publish_error: err.message });
    await updateAgent('publicador', {
      status: 'error',
      current_task: 'Token TikTok vencido · Reconectar OAuth',
      progress: 0,
    });
  } else {
    await updateJob(jobId, { status: 'error', error_message: err.message });
    await updateAgent('publicador', { status: 'error', current_task: err.message, progress: 0 });
  }
  await logEvent('publicador', `Error publicando: ${err.message}`, { jobId, level: 'error' });
  process.exit(1);
});
