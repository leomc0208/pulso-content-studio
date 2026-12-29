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

// Cascada de modelos altos de Gemini (2026: gemini-2.5-pro fue deprecado el 1 dic 2026)
const MODEL_CASCADE = [
  process.env.GEMINI_MODEL,
  'gemini-4-carbon',
  'gemini-4-neon',
  'gemini-helium',
  'gemini-3.5-flash-lite',
].filter(Boolean);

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
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`${model} -> HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error(`${model} devolvió respuesta vacía`);
  return JSON.parse(raw);
}

async function generateWithTopGemini(episode, pillar, topicHint) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { script: null, modelUsed: null };

  const stepSummary = (episode?.steps || [])
    .map((s, idx) => `Paso ${idx + 1} (img=${s.img}): badge="${s.badge}", acción="${s.caption}"`)
    .join('\n');

  const prompt = `Eres un director creativo y guionista senior de Reels / TikTok / YouTube Shorts para una app POS real en Venezuela y LatAm llamada "Pulso-POS".
El video lo narra una voz masculina en español (Alex), tono cercano, ágil, cero robótico, como un dueño de negocio o dev mostrándote el truco en su teléfono.

EPISODIO: "${topicHint || episode?.title}"
FUNCIONALIDAD REAL: ${episode?.feature || 'Flujo real dentro de Pulso-POS'}
PASOS VISUALES REALES EN PANTALLA:
${stepSummary || 'Hook -> Demo paso a paso -> Resultado en vivo -> CTA'}

OBJETIVO:
- Un hook brutal en los primeros 2 segundos que ataque el dolor real (máx. 14 palabras).
- Cada paso debe sonar CONECTADO con el anterior usando transiciones naturales ("Ahora fíjate...", "En un toque...", "Y lo mejor..."), señalando exactamente qué ocurre en pantalla.
- Subtítulo corto por paso (máx. 10 palabras) y palabra clave a resaltar.
- CTA final claro: "${pillar.cta}".
- Copies nativos diferentes para YouTube Shorts, Instagram Reels y TikTok.

Devuelve SOLO JSON válido con esta forma exacta:
{
  "topic": "${episode?.title || topicHint}",
  "hook": "frase gancho hablada y escrita (max 14 palabras)",
  "steps": [
    {
      "badge": "etiqueta corta (max 24 chars)",
      "caption": "subtítulo corto en pantalla (max 10 palabras)",
      "highlight": "1-3 palabras del caption para resaltar",
      "speech": "frase natural hablada con transición fluida (12-22 palabras)"
    }
  ],
  "cta": "frase final corta (max 12 palabras)",
  "caption_youtube": "título SEO + #Shorts",
  "caption_instagram": "copy cercano + CTA",
  "caption_tiktok": "copy directo + pregunta para comentarios",
  "hashtags": ["#PulsoPOS", "#tag2", "#tag3", "#tag4", "#tag5"]
}
Asegúrate de devolver exactamente ${(episode?.steps || []).length || 4} elementos en "steps" en el mismo orden de las pantallas.`;

  for (const model of MODEL_CASCADE) {
    try {
      console.log(`[guionista] Probando modelo alto: ${model}`);
      const parsed = await callGeminiModel(model, apiKey, prompt);
      if (parsed?.hook && Array.isArray(parsed?.steps) && parsed.steps.length > 0) {
        return { script: parsed, modelUsed: model };
      }
    } catch (err) {
      console.warn(`[guionista] Fallback desde ${model}: ${err.message}`);
    }
  }
  return { script: null, modelUsed: null };
}

function mergeEpisodeWithGenerated(episode, pillar, generated, modelUsed) {
  const baseSteps = episode.steps || [];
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

  return {
    episode_id: episode.id,
    episode_number: episode.number,
    pillar: pillar.id,
    pillar_label: pillar.label,
    palette: pillar.palette,
    has_real_captures: Boolean(episode.hasRealCaptures),
    model_used: modelUsed || 'episode-curated',
    topic: generated?.topic || episode.title,
    hook: generated?.hook || episode.hook,
    cta: generated?.cta || episode.cta || pillar.cta,
    steps: mergedSteps,
    caption_youtube: generated?.caption_youtube || episode.caption_youtube || `${episode.title} | Pulso-POS #Shorts`,
    caption_instagram: generated?.caption_instagram || episode.caption_instagram || `${episode.hook}\n\n${pillar.cta}`,
    caption_tiktok: generated?.caption_tiktok || episode.caption_tiktok || `${episode.hook} ¿Cómo lo haces hoy?`,
    hashtags: generated?.hashtags || episode.hashtags || pillar.defaultHashtags,
  };
}

async function main() {
  await seedAgentsIfNeeded();

  // AGENTE 1: Planificador — elige el episodio real de Pulso-POS
  await updateAgent('director', {
    status: 'working',
    current_task: 'Seleccionando episodio del plan...',
    progress: 25,
  });

  const episode =
    findEpisode(requestedEpisode) ||
    pickNextEpisode(new Date().getUTCDate() + new Date().getUTCHours());
  const pillarId = requestedPillar && PILLARS[requestedPillar] ? requestedPillar : episode.pillar;
  const pillar = PILLARS[pillarId] || PILLARS.pulso;

  const totalCatalog = EPISODES.length;
  const readyCount = EPISODES.filter((e) => e.hasRealCaptures).length;
  await logEvent(
    'director',
    `Plan: Episodio #${String(episode.number).padStart(2, '0')} "${episode.title}" (${readyCount}/${totalCatalog} con capturas reales)`
  );

  const job = await createJob({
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

  // AGENTE 2: Guionista (Gemini modelo alto)
  await updateAgent('guionista', {
    status: 'working',
    current_task: `Escribiendo guion (${process.env.GEMINI_API_KEY ? 'Gemini Pro' : 'curado'})...`,
    progress: 55,
  });

  const { script: generated, modelUsed } = await generateWithTopGemini(episode, pillar, requestedTopic);
  const payload = {
    job_id: job.id,
    ...mergeEpisodeWithGenerated(episode, pillar, generated, modelUsed),
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2), 'utf8');

  await updateJob(job.id, {
    topic: payload.topic,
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

main().catch(async (err) => {
  console.error(err);
  await updateAgent('guionista', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
