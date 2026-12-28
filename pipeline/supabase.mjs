// Cliente ligero para Supabase REST (Node 22+ fetch nativo, cero dependencias)

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SERVICE_ROLE_KEY);
}

function headers(extra = {}) {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function updateAgent(id, patch) {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/agents?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Supabase updateAgent failed: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function logEvent(agentId, message, { jobId = null, level = 'info' } = {}) {
  console.log(`[${agentId}][${level}] ${message}`);
  if (!isSupabaseConfigured()) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/agent_events`, {
    method: 'POST',
    headers: headers({ Prefer: 'return=minimal' }),
    body: JSON.stringify({ agent_id: agentId, job_id: jobId, level, message }),
  });
  if (!res.ok) console.warn(`logEvent warning: ${res.status}`);
}

export async function createJob(job) {
  if (!isSupabaseConfigured()) return { id: `local-${Date.now()}`, ...job };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/jobs`, {
    method: 'POST',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify(job),
  });
  if (!res.ok) throw new Error(`Supabase createJob failed: ${res.status} ${await res.text()}`);
  const rows = await res.json();
  return rows[0];
}

export async function getJob(jobId) {
  if (!isSupabaseConfigured()) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY no configurados');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}&limit=1`, {
    headers: headers(),
  });
  if (!res.ok) throw new Error(`Supabase getJob failed: ${res.status}`);
  const rows = await res.json();
  if (!rows.length) throw new Error(`Job no encontrado: ${jobId}`);
  return rows[0];
}

export async function updateJob(jobId, patch) {
  if (!isSupabaseConfigured()) return { id: jobId, ...patch };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}`, {
    method: 'PATCH',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Supabase updateJob failed: ${res.status} ${await res.text()}`);
  const rows = await res.json();
  return rows[0];
}

export async function uploadRenderToStorage(storagePath, buffer) {
  if (!isSupabaseConfigured()) return null;
  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/renders/${storagePath}`;
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'video/mp4',
      'x-upsert': 'true',
    },
    body: buffer,
  });
  if (!res.ok) throw new Error(`Storage upload failed: ${res.status} ${await res.text()}`);
  return `${SUPABASE_URL}/storage/v1/object/public/renders/${storagePath}`;
}

export async function deleteRenderFromStorage(storagePath) {
  if (!isSupabaseConfigured() || !storagePath) return;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/renders/${storagePath}`, {
    method: 'DELETE',
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    },
  });
  if (!res.ok) console.warn(`Storage cleanup warning: ${res.status}`);
}
