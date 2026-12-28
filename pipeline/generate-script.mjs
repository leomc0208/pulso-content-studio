// Agente Investigador + Guionista: genera script.json estructurado para HyperFrames
// Usa Gemini API Free Tier si GEMINI_API_KEY está presente; si no, usa plantillas probadas.

import fs from 'node:fs/promises';
import path from 'node:path';
import { FALLBACK_TOPICS, PILLARS, pickPillarByRotation } from './config.mjs';
import { createJob, logEvent, seedAgentsIfNeeded, updateAgent, updateJob } from './firebase.mjs';

const requestedPillar = process.env.PILLAR || '';
const requestedTopic = process.env.TOPIC || '';
const outputPath = process.env.SCRIPT_OUT || path.resolve('renders/script.json');

async function generateWithGemini(pillar, topicHint) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = `Eres un guionista experto en videos verticales (Reels / TikTok / YouTube Shorts) para una cuenta en español (Venezuela/LatAm).
Pilar: ${pillar.label}
Tema sugerido: ${topicHint || 'Elige un dolor real y específico'}
Contexto de Pulso-POS: app móvil para negocios pequeños que venden al contado y fiado. Funciones: Cobranza en Checklist con WhatsApp en 1 toque, POS móvil rápido, Inventario con fotos de cámara y alerta "Por Reponer", Pulso de Caja real (ingresos - egresos) y Modo Demo 1-Tap.
CTA: "${pillar.cta}"

Devuelve SOLO JSON válido con esta estructura exacta (duración total entre 18 y 25 segundos):
{
  "topic": "string corto",
  "hook": "frase gancho max 12 palabras",
  "scenes": [
    { "title": "2-4 palabras", "body": "max 14 palabras", "duration": 4 }
  ],
  "caption_youtube": "título + descripción corta SEO",
  "caption_instagram": "copy cercano + CTA",
  "caption_tiktok": "copy directo + pregunta para comentarios",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      }),
    }
  );

  if (!res.ok) {
    console.warn(`Gemini API devolvió ${res.status}, usando plantilla local.`);
    return null;
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) return null;
  return JSON.parse(raw);
}

function pickFallback(pillar) {
  const list = FALLBACK_TOPICS[pillar.id] || FALLBACK_TOPICS.pulso;
  const pick = list[Math.floor(Date.now() / 1000) % list.length];
  return {
    topic: requestedTopic || pick.topic,
    hook: pick.hook,
    scenes: pick.scenes,
    caption_youtube: `${pick.hook} | ${pillar.label}`,
    caption_instagram: `${pick.hook}\n\n${pillar.cta}`,
    caption_tiktok: `${pick.hook} ¿Cómo lo haces hoy en tu negocio? ${pillar.cta}`,
    hashtags: pillar.defaultHashtags,
  };
}

async function main() {
  await seedAgentsIfNeeded();
  const pillar = requestedPillar && PILLARS[requestedPillar]
    ? PILLARS[requestedPillar]
    : pickPillarByRotation(new Date().getUTCDate() + new Date().getUTCHours());

  await updateAgent('director', { status: 'working', current_task: `Asignando video: ${pillar.label}`, progress: 20 });
  await logEvent('director', `Nuevo ciclo editorial (${pillar.label})`);

  const job = await createJob({
    pillar: pillar.id,
    topic: requestedTopic || `Contenido ${pillar.label}`,
    status: 'scripting',
  });

  await updateAgent('investigador', { status: 'working', current_task: 'Definiendo ángulo y dolor', progress: 50 });
  await logEvent('investigador', `Buscando gancho para ${pillar.label}`, { jobId: job.id });

  await updateAgent('guionista', { status: 'working', current_task: 'Escribiendo guion y captions', progress: 65 });
  const generated = (await generateWithGemini(pillar, requestedTopic)) || pickFallback(pillar);

  const payload = {
    job_id: job.id,
    pillar: pillar.id,
    pillar_label: pillar.label,
    palette: pillar.palette,
    cta: pillar.cta,
    ...generated,
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2), 'utf8');

  await updateJob(job.id, {
    topic: payload.topic,
    hook: payload.hook,
    script: payload,
    caption_youtube: payload.caption_youtube,
    caption_instagram: payload.caption_instagram,
    caption_tiktok: payload.caption_tiktok,
    hashtags: payload.hashtags || pillar.defaultHashtags,
    status: 'rendering',
  });

  await updateAgent('investigador', { status: 'idle', current_task: 'Brief entregado', progress: 100 });
  await updateAgent('guionista', { status: 'idle', current_task: `Guion listo: ${payload.topic}`, progress: 100 });
  await logEvent('guionista', `Guion generado: "${payload.hook}"`, { jobId: job.id, level: 'success' });

  console.log(`Script guardado en ${outputPath} (job=${job.id})`);
}

main().catch(async (err) => {
  console.error(err);
  await updateAgent('guionista', { status: 'error', current_task: err.message, progress: 0 });
  process.exit(1);
});
