// Agentes 1 & 2:
// - Planificador (director): elige cuántos/qué videos producir del catálogo real de Pulso-POS.
// - Guionista (guionista): usa el modelo más alto de Gemini disponible (cascada Gemini 4 Carbon → Neon → Helium)
//   para escribir guiones naturales con transiciones exactas sobre cada pantalla real.

import fs from 'node:fs/promises';
import path from 'node:path';
import { PILLARS } from './config.mjs';
import { EPISODES, findEpisode, pickNextEpisode } from './episodes.mjs';
import { createJob, logEvent, seedAgentsIfNeeded, updateAgent, updateJob } from './firebase.mjs';

const requestedPillar = process.env.PILLAR || '';
const requestedTopic = process.env.TOPIC || '';
const requestedEpisode = process.env.EPISODE_ID || '';
const outputPath = process.env.SCRIPT_OUT || path.resolve('renders/script.json');

// Cascada priorizando los modelos altos que tienen cuota activa (override con GEMINI_MODEL)
const MODEL_CASCADE = [
  process.env.GEMINI_MODEL,
  'gemini-4-helium',
  'gemini-helium',
  'gemini-3.5-flash',
  'gemini-3.1-pro-preview',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
].filter(Boolean);

// Cache por proceso para no reintentar modelos sin cuota/caídos en cada idea del lote
const skippedModels = new Set();
let preferredModel = null;

async function callGeminiModel(model, apiKey, prompt) {
  const isGemini4 = model.startsWith('gemini-4') || model === 'gemini-helium';
  const generationConfig = {
    responseMimeType: 'application/json',
    temperature: 0.72,
    ...(isGemini4 ? {} : { maxOutputTokens: 2048 }),
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(110000),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`${model} -> HTTP ${res.status}: ${errText.slice(0, 180)}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error(`${model} devolvió respuesta vacía`);
  return JSON.parse(raw);
}

export async function generateWithTopGemini(episode, pillar, topicHint = '') {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { script: null, modelUsed: null };

  const stepSummary = (episode?.steps || [])
    .map((s, idx) => `Paso ${idx + 1} (img=${s.img}): badge="${s.badge}", acción="${s.caption}"`)
    .join('\n');

  const siblingTitles = EPISODES
    .filter((e) => e.id !== episode?.id)
    .map((e) => `#${e.number} ${e.title}`)
    .join(' | ');

  const expectedSteps = (episode?.steps || []).length || 4;

  const prompt = `Eres un director creativo y guionista senior de Reels / TikTok / YouTube Shorts para una app POS real en Venezuela y LatAm llamada "Pulso-POS".
El video lo narra una voz masculina en español (Alex), tono cercano, ágil, cero robótico, como un dueño de negocio o dev mostrándote el truco en su teléfono.

EPISODIO #${episode?.number || 0}: "${topicHint || episode?.title}"
MÓDULO: ${episode?.module || 'Pulso-POS'}
CONTEXTO / DOLOR: ${episode?.context || 'Ahorrar tiempo y evitar errores en el negocio'}
FUNCIONALIDAD REAL: ${episode?.feature || 'Flujo real dentro de Pulso-POS'}
ALCANCE EXCLUSIVO (SOLO explica esto): ${episode?.scope || episode?.feature || episode?.title}
REGLA ANTI-SOLAPAMIENTO (PROHIBIDO explicar a fondo): ${episode?.exclude || 'No explicar funciones que pertenezcan a otros episodios.'}
OTROS VIDEOS QUE YA EXISTEN EN LA SERIE: ${siblingTitles}

PASOS VISUALES REALES EN PANTALLA:
${stepSummary || 'Hook -> Abrir pantalla -> Acción principal -> Resultado en vivo -> CTA'}

OBJETIVO:
- Formato de **10 CAPÍTULOS por módulo** (ej. "CAP 01 · Clientes y Cartera en Orden"): cada video es denso en valor y cubre TODO su módulo con fluidez.
- Arranca en los primeros 2 segundos con un **ejemplo concreto de la vida cotidiana** en una bodega/abasto/licorería en Venezuela (ej: "Llega Carlos con $32.50 en efectivo para saldar toda su cuenta...", "Son las 6pm y Doña Rosa te pregunta cuánto te debe..."), y muestra **cómo Pulso resuelve todo el módulo paso a paso**.
- Que el video se entienda 100% SOLO (autocontenido), SIN detenerte a explicar módulos que tienen su propio capítulo.
- Cada paso debe sonar CONECTADO con el anterior usando transiciones naturales ("Mira lo que pasa...", "En un toque...", "Y listo, al instante...").
- Subtítulo corto por paso (máx. 10 palabras) y palabra clave a resaltar.
- Cierre obligatorio hablado y escrito: "Así de simple dominas <área> en Pulso. Tienes 7 días de prueba gratis en PulsoPOS.web.app, después eliges si pagas tu plan para seguir usándolo." (NO digas "link en bio" ni "modo demo 1-tap"). Usa: "${pillar.cta}".
- "chapter_label": etiqueta corta de capítulo (ej: "CAP 01").
- "cover_title": 3 o 4 palabras cortas en MAYÚSCULAS para la portada 3:4 de TikTok (ej: "CLIENTES EN ORDEN", "COBRA POR WHATSAPP").
- Copies nativos optimizados para marketing en Venezuela:
  * "caption_tiktok": 3 líneas cortas. Línea 1 (máx 90 chars) con keyword SEO real (control de fiados, tasa BCV, Pago Móvil, bodega, licorería o sistema de ventas). Línea 2 con resultado concreto. Línea 3 con CTA doble: comenta "PULSO" + menciona PulsoPOS.web.app (sin https://).
  * "caption_instagram": copy cercano con resultado claro + PulsoPOS.web.app (link en perfil).
  * "caption_youtube": título SEO directo + #Shorts.
  * "hashtags": EXACTAMENTE 5 hashtags de nicho venezolano B2B: 1 de marca ("#PulsoPOS") + 2 del problema (ej. #ControlDeFiados, #PagoMovil, #TasaBCV, #Cobranza, #Inventario) + 2 de comprador real en Venezuela (ej. #NegociosVenezuela, #BodegasVenezuela, #LicoreriasVenezuela, #ComerciosVenezuela, #PuntoDeVenta). PROHIBIDO usar #fyp, #viral o #parati.

Devuelve SOLO JSON válido con esta forma exacta:
{
  "topic": "${episode?.title || topicHint}",
  "chapter_label": "CAP ${String(episode?.number || 1).padStart(2, '0')}",
  "cover_title": "3-4 PALABRAS MAYUSCULAS",
  "hook": "situación cotidiana real + promesa (max 15 palabras)",
  "steps": [
    {
      "badge": "etiqueta corta (max 24 chars)",
      "caption": "subtítulo corto en pantalla (max 10 palabras)",
      "highlight": "1-3 palabras del caption para resaltar",
      "speech": "frase natural hablada con transición fluida (12-22 palabras)"
    }
  ],
  "cta": "frase final corta con PulsoPOS.web.app (max 12 palabras)",
  "caption_youtube": "título SEO + #Shorts",
  "caption_instagram": "copy cercano + resultado + PulsoPOS.web.app",
  "caption_tiktok": "linea 1 SEO\\nlinea 2 resultado\\nlinea 3 comenta PULSO + PulsoPOS.web.app",
  "hashtags": ["#PulsoPOS", "#Problema1", "#Problema2", "#NichoVE1", "#NichoVE2"]
}
Asegúrate de devolver exactamente ${expectedSteps} elementos en "steps" en el mismo orden de las pantallas.`;

  const candidates = [
    ...(preferredModel ? [preferredModel] : []),
    ...MODEL_CASCADE.filter((m) => m !== preferredModel && !skippedModels.has(m)),
  ];

  for (const model of candidates) {
    try {
      console.log(`[guionista] Probando modelo: ${model}`);
      const parsed = await callGeminiModel(model, apiKey, prompt);
      if (parsed?.hook && Array.isArray(parsed?.steps) && parsed.steps.length > 0) {
        preferredModel = model;
        return { script: parsed, modelUsed: model };
      }
    } catch (err) {
      if (err.status === 404 || err.status === 429) {
        skippedModels.add(model);
      }
      console.warn(`[guionista] Fallback desde ${model}: ${err.message}`);
    }
  }
  return { script: null, modelUsed: null };
}

export function mergeEpisodeWithGenerated(episode, pillar, generated, modelUsed) {
  const baseSteps = episode.steps && episode.steps.length > 0
    ? episode.steps
    : (generated?.steps || []).map((s, idx) => ({
        id: `step-${idx + 1}`,
        badge: s.badge || `Paso ${idx + 1}`,
        caption: s.caption || '',
        highlight: s.highlight || '',
        speech: s.speech || '',
      }));

  const mergedSteps = baseSteps.map((base, idx) => {
    const gen = generated?.steps?.[idx] || {};
    return {
      ...base,
      badge: gen.badge || base.badge,
      caption: gen.caption || base.caption,
      highlight: gen.highlight || base.highlight,
      speech: gen.speech || base.speech,
    };
  });

  const rawTags = generated?.hashtags || episode.hashtags || pillar.defaultHashtags;
  const bannedTags = new Set(['#fyp', '#viral', '#parati', '#foryou', '#foryoupage']);
  const cleanTags = (Array.isArray(rawTags) ? rawTags : [])
    .map((t) => String(t || '').trim())
    .filter((t) => t.startsWith('#') && !bannedTags.has(t.toLowerCase()))
    .slice(0, 5);

  const resolvedSeries =
    episode.series === 'pulso_ad' || pillar.id === 'pulso_ad'
      ? 'pulso_ad'
      : episode.series === 'sitcom_gemini' || pillar.id === 'sitcom_gemini'
        ? 'sitcom_gemini'
        : 'pulso_demo';
  const scheduleSlot =
    episode.schedule_slot ||
    (resolvedSeries === 'pulso_ad' ? '14:00' : resolvedSeries === 'sitcom_gemini' ? '19:00' : '09:00');

  return {
    episode_id: episode.id,
    episode_number: episode.number,
    series: resolvedSeries,
    schedule_slot: scheduleSlot,
    module: episode.module || '',
    pillar: pillar.id,
    pillar_label: pillar.label,
    palette: pillar.palette,
    has_real_captures: Boolean(episode.hasRealCaptures),
    model_used: modelUsed || 'episode-curated',
    topic: generated?.topic || episode.title,
    chapter_label: generated?.chapter_label || episode.chapter_label || `CAP ${String(episode.number || 1).padStart(2, '0')}`,
    cover_title: generated?.cover_title || episode.cover_title || '',
    hook: generated?.hook || episode.hook || episode.context || episode.title,
    cta: generated?.cta || episode.cta || pillar.cta,
    steps: mergedSteps,
    ad_spec: generated?.ad_spec || episode.ad_spec || null,
    sitcom_spec: generated?.sitcom_spec || episode.sitcom_spec || null,
    caption_youtube: generated?.caption_youtube || episode.caption_youtube || `${episode.title} | Pulso-POS #Shorts`,
    caption_instagram: generated?.caption_instagram || episode.caption_instagram || `${episode.context || episode.title}\n\n${pillar.cta}`,
    caption_tiktok: generated?.caption_tiktok || episode.caption_tiktok || `${episode.context || episode.title}\nPruébalo en PulsoPOS.web.app`,
    hashtags: cleanTags.length ? cleanTags : pillar.defaultHashtags.slice(0, 5),
  };
}

async function main() {
  await seedAgentsIfNeeded();

  // AGENTE 1: Planificador — elige el episodio real de las 3 series TikTok
  await updateAgent('director', {
    status: 'working',
    current_task: 'Seleccionando episodio del plan...',
    progress: 25,
  });

  let episode = findEpisode(requestedEpisode);
  if (!episode && requestedPillar === 'pulso_ad') {
    episode = findEpisode('ad-cuaderno-no-mas');
  } else if (!episode && requestedPillar === 'sitcom_gemini') {
    episode = findEpisode('sitcom-ep01-vibe-coding-db');
  }
  if (!episode) {
    episode = pickNextEpisode(new Date().getUTCDate() + new Date().getUTCHours());
  }
  const pillarId = requestedPillar && PILLARS[requestedPillar] ? requestedPillar : episode.pillar;
  const pillar = PILLARS[pillarId] || PILLARS.pulso;
  const resolvedSeries =
    episode.series === 'pulso_ad' || pillar.id === 'pulso_ad'
      ? 'pulso_ad'
      : episode.series === 'sitcom_gemini' || pillar.id === 'sitcom_gemini'
        ? 'sitcom_gemini'
        : 'pulso_demo';
  const scheduleSlot =
    episode.schedule_slot ||
    (resolvedSeries === 'pulso_ad' ? '14:00' : resolvedSeries === 'sitcom_gemini' ? '19:00' : '09:00');

  const totalCatalog = EPISODES.length;
  const readyCount = EPISODES.filter((e) => e.hasRealCaptures).length;
  await logEvent(
    'director',
    `Plan (${scheduleSlot}): #${String(episode.number).padStart(2, '0')} "${episode.title}" [${resolvedSeries}]`
  );

  const job = await createJob({
    series: resolvedSeries,
    schedule_slot: scheduleSlot,
    pillar: pillar.id,
    episode_id: episode.id,
    topic: requestedTopic || episode.title,
    status: 'scripting',
  });

  await updateAgent('director', {
    status: 'idle',
    current_task: `#${String(episode.number).padStart(2, '0')} ${episode.title}`,
    progress: 100,
  });

  // AGENTE 2: Guionista (reutiliza guion ya redactado en Firestore si existe y se pidió auto-encadenado)
  let generated = null;
  let modelUsed = null;
  if (process.env.USE_EXISTING_SCRIPT === 'true' && process.env.FIREBASE_SERVICE_ACCOUNT_JSON && episode.id) {
    try {
      const adminMod = await import('firebase-admin');
      const admin = adminMod.default;
      if (!admin.apps.length) {
        admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) });
      }
      const snap = await admin.firestore().collection('ideas').doc(episode.id).get();
      const existing = snap.exists ? snap.data()?.script : null;
      if (existing?.hook && (Array.isArray(existing?.steps) || existing?.ad_spec || existing?.sitcom_spec)) {
        generated = existing;
        modelUsed = existing.model_used || snap.data()?.model_used || 'firestore-script';
        console.log(`[guionista] Reutilizando guion ya aprobado de Firestore para ${episode.id} (${modelUsed})`);
      }
    } catch (err) {
      console.warn(`[guionista] No se pudo leer guion previo de Firestore: ${err.message}`);
    }
  }

  // Para pulso_ad y sitcom_gemini con spec curado, respetar su spec visual/diálogo (evitar prompt de Pulso demo)
  const hasCuratedSeriesSpec = Boolean(episode.ad_spec || episode.sitcom_spec);
  if (!generated && !hasCuratedSeriesSpec) {
    await updateAgent('guionista', {
      status: 'working',
      current_task: `Escribiendo guion (${process.env.GEMINI_API_KEY ? 'Gemini 4' : 'curado'})...`,
      progress: 55,
    });
    const res = await generateWithTopGemini(episode, pillar, requestedTopic);
    generated = res.script;
    modelUsed = res.modelUsed;
  }

  const payload = {
    job_id: job.id,
    ...mergeEpisodeWithGenerated(episode, pillar, generated, modelUsed),
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2), 'utf8');

  await updateJob(job.id, {
    series: payload.series,
    schedule_slot: payload.schedule_slot,
    topic: payload.topic,
    chapter_label: payload.chapter_label || '',
    cover_title: payload.cover_title || '',
    hook: payload.hook,
    script: payload,
    model_used: payload.model_used,
    caption_youtube: payload.caption_youtube,
    caption_instagram: payload.caption_instagram,
    caption_tiktok: payload.caption_tiktok,
    hashtags: payload.hashtags,
    status: 'rendering',
  });

  await updateAgent('guionista', {
    status: 'idle',
    current_task: `Guion listo (${payload.model_used})`,
    progress: 100,
  });
  await logEvent('guionista', `Guion listo con ${payload.model_used}: "${payload.hook}"`, {
    jobId: job.id,
    level: 'success',
  });

  console.log(`Script guardado en ${outputPath} (job=${job.id}, ep=${episode.id}, model=${payload.model_used})`);
}

// Solo ejecutar main() cuando se invoca directamente como script CLI
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  main().catch(async (err) => {
    console.error(err);
    await updateAgent('guionista', { status: 'error', current_task: err.message, progress: 0 });
    process.exit(1);
  });
}
