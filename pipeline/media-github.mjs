// Almacenamiento temporal GRATIS ($0/mes, sin tarjeta) usando GitHub Releases
// en un repo público auxiliar (ej. leomc0208/pulso-temp-media).
// Los Releases se borran automáticamente en cuanto el video se publica.

const MEDIA_REPO = process.env.MEDIA_REPO || 'leomc0208/pulso-temp-media';
const MEDIA_TOKEN = process.env.MEDIA_GITHUB_TOKEN || process.env.GITHUB_TOKEN;

export function isGitHubMediaConfigured() {
  return Boolean(MEDIA_REPO && MEDIA_TOKEN);
}

function ghHeaders(extra = {}) {
  return {
    Authorization: `Bearer ${MEDIA_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...extra,
  };
}

export async function uploadRenderToGitHubRelease(jobId, buffer, coverBuffer = null, coverExt = 'jpg') {
  if (!isGitHubMediaConfigured()) {
    console.warn('[media-github] MEDIA_GITHUB_TOKEN no configurado; se omite subida a GitHub Releases.');
    return { videoUrl: null, coverUrl: null, releaseId: null, tagName: null };
  }

  const tagName = `render-${String(jobId).replace(/[^a-zA-Z0-9._-]/g, '-')}`;
  const assetName = `${tagName}.mp4`;

  // 1. Crear Release temporal en el repo público auxiliar
  const createRes = await fetch(`https://api.github.com/repos/${MEDIA_REPO}/releases`, {
    method: 'POST',
    headers: ghHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      tag_name: tagName,
      name: `Render ${tagName}`,
      body: 'Asset MP4 temporal y portada 3:4 para TikTok / Oficina Virtual. Se borra automáticamente al publicar.',
      draft: false,
      prerelease: true,
    }),
  });

  if (!createRes.ok) {
    throw new Error(`GitHub create release failed: ${createRes.status} ${await createRes.text()}`);
  }
  const release = await createRes.json();

  // 2. Subir el MP4 como asset del Release
  const uploadBase = release.upload_url.replace(/\{\?.*\}$/, '');
  const uploadRes = await fetch(`${uploadBase}?name=${encodeURIComponent(assetName)}`, {
    method: 'POST',
    headers: ghHeaders({
      'Content-Type': 'video/mp4',
      'Content-Length': String(buffer.length),
    }),
    body: buffer,
  });

  if (!uploadRes.ok) {
    // Limpiar el release vacío si falla la subida
    await deleteRenderGitHubRelease(release.id, tagName);
    throw new Error(`GitHub upload asset failed: ${uploadRes.status} ${await uploadRes.text()}`);
  }

  const asset = await uploadRes.json();
  let coverUrl = null;

  // 3. Subir portada 3:4 opcional junto al MP4
  if (coverBuffer && coverBuffer.length > 0) {
    const safeExt = coverExt === 'png' ? 'png' : 'jpg';
    const coverName = `${tagName}-cover.${safeExt}`;
    const coverRes = await fetch(`${uploadBase}?name=${encodeURIComponent(coverName)}`, {
      method: 'POST',
      headers: ghHeaders({
        'Content-Type': safeExt === 'png' ? 'image/png' : 'image/jpeg',
        'Content-Length': String(coverBuffer.length),
      }),
      body: coverBuffer,
    });
    if (coverRes.ok) {
      const coverAsset = await coverRes.json();
      coverUrl = coverAsset.browser_download_url || null;
    } else {
      console.warn(`[media-github] Cover upload warning: ${coverRes.status}`);
    }
  }

  return {
    videoUrl: asset.browser_download_url,
    coverUrl,
    releaseId: release.id,
    tagName,
  };
}

export async function deleteRenderGitHubRelease(releaseId, tagName = null) {
  if (!isGitHubMediaConfigured()) return;

  if (releaseId) {
    const delRes = await fetch(`https://api.github.com/repos/${MEDIA_REPO}/releases/${releaseId}`, {
      method: 'DELETE',
      headers: ghHeaders(),
    });
    if (!delRes.ok && delRes.status !== 404) {
      console.warn(`[media-github] delete release warning: ${delRes.status}`);
    }
  }

  // También borrar el tag git para dejar el repo completamente limpio
  if (tagName) {
    const tagRes = await fetch(`https://api.github.com/repos/${MEDIA_REPO}/git/refs/tags/${encodeURIComponent(tagName)}`, {
      method: 'DELETE',
      headers: ghHeaders(),
    });
    if (!tagRes.ok && tagRes.status !== 404) {
      console.warn(`[media-github] delete tag warning: ${tagRes.status}`);
    }
  }
}
