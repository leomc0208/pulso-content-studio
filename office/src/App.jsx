import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Menu,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import Office3DStage from './Office3DStage.jsx';
import {
  ALL_IDEAS_CATALOG,
  SERIES_BY_ID,
  TIKTOK_SERIES,
  getCatalogForSeries,
  resolveSeriesId,
} from './ideasCatalog.js';
import {
  auth,
  db,
  finishRedirectSignIn,
  isFirebaseEnabled,
  signInWithGoogle,
  signOutUser,
} from './firebaseClient.js';

const VE_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const VE_DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function buildUploadScheduleMap(allJobs = []) {
  const nowMs = Date.now();
  const veNow = new Date(nowMs - 4 * 3600 * 1000);
  const veYear = veNow.getUTCFullYear();
  const veMonth = veNow.getUTCMonth();
  const veDay = veNow.getUTCDate();
  const veMinutesNow = veNow.getUTCHours() * 60 + veNow.getUTCMinutes();

  const map = {};
  for (const series of ALL_TIKTOK_SERIES) {
    const [slotHStr, slotMStr] = String(series.slotCode || '09:00').split(':');
    const slotHour = Number(slotHStr || 9);
    const slotMin = Number(slotMStr || 0);
    const slotPassedToday = veMinutesNow >= slotHour * 60 + slotMin;
    const publishedToday = allJobs.some((j) => {
      if (j.status !== 'published' || !j.published_at) return false;
      if (resolveSeriesId(j) !== series.id) return false;
      const pubMs = Date.parse(j.published_at);
      if (!Number.isFinite(pubMs)) return false;
      const pubVe = new Date(pubMs - 4 * 3600 * 1000);
      return (
        pubVe.getUTCFullYear() === veYear &&
        pubVe.getUTCMonth() === veMonth &&
        pubVe.getUTCDate() === veDay
      );
    });
    const startDayOffset = slotPassedToday || publishedToday ? 1 : 0;

    const seenEp = new Set();
    const queue = allJobs
      .filter((j) => {
        if (j.status !== 'approved' || !j.video_url || j.qa_status !== 'passed') return false;
        if (resolveSeriesId(j) !== series.id) return false;
        if (j.episode_id) {
          if (seenEp.has(j.episode_id)) return false;
          seenEp.add(j.episode_id);
        }
        return true;
      })
      .sort((a, b) => {
        const ta = Date.parse(a.approved_at || a.created_at || 0);
        const tb = Date.parse(b.approved_at || b.created_at || 0);
        return ta - tb;
      });

    queue.forEach((job, idx) => {
      const dayOffset = startDayOffset + idx;
      const targetVe = new Date(Date.UTC(veYear, veMonth, veDay + dayOffset, slotHour, slotMin, 0));
      const dayWord =
        dayOffset === 0
          ? 'Hoy'
          : dayOffset === 1
            ? 'Mañana'
            : VE_DAYS[targetVe.getUTCDay()];
      const dateStr = `${targetVe.getUTCDate()} ${VE_MONTHS[targetVe.getUTCMonth()]}`;
      const shortDate = `${dayWord} ${dateStr}`;
      map[job.id] = {
        pos: idx + 1,
        total: queue.length,
        slot: series.slot,
        shortDate,
        label: `Cola #${idx + 1} · ${shortDate} · ${series.slot}`,
        timestampMs: targetVe.getTime() + 4 * 3600 * 1000,
      };
    });
  }
  return map;
}

const ACTIVE_AGENT_IDS = ['director', 'guionista', 'visual', 'qa', 'publicador'];

const DEMO_AGENTS = [
  { id: 'director', name: 'Planificador', role: 'Parrilla 9am · 7pm', status: 'idle', current_task: 'En pausa · 2 series TikTok (meta 5 c/u)', progress: 100 },
  { id: 'guionista', name: 'Guionista', role: 'Guiones Gemini', status: 'idle', current_task: 'En pausa · Listo para 9am Pulso y 7pm Sitcom', progress: 100 },
  { id: 'visual', name: 'Productor', role: 'HyperFrames + 3D', status: 'waiting_approval', current_task: '2 videos de anoche listos en biblioteca', progress: 100 },
  { id: 'qa', name: 'QA', role: 'Visual + Audio', status: 'idle', current_task: 'En pausa · Último QA OK (1080×1920)', progress: 100 },
  { id: 'publicador', name: 'Publicador', role: 'Solo TikTok', status: 'waiting_approval', current_task: 'Turnos activos: 9am / 7pm VE', progress: 100 },
];

// En modo vista previa muestra los últimos videos de referencia aprobados
const LATEST_DEMO_9AM =
  'https://github.com/leomc0208/pulso-content-studio/releases/download/render-UnHd3urLh33PSPQKnOQC/render-UnHd3urLh33PSPQKnOQC.mp4';
const LATEST_SITCOM_7PM =
  'https://github.com/leomc0208/pulso-content-studio/releases/download/render-YkHWYKtEX6FhtLIGKKSX/render-YkHWYKtEX6FhtLIGKKSX.mp4';

const DEMO_JOBS = [
  {
    id: 'demo-pulso-9am',
    series: 'pulso_demo',
    schedule_slot: '09:00',
    pillar: 'pulso',
    episode_id: 'mod-01-clientes-cartera',
    topic: 'Cap 01 · Clientes y Cartera en Orden',
    hook: '¿Aún anotas clientes en papeles sueltos y no sabes quién te vence hoy?',
    video_url: LATEST_DEMO_9AM,
    status: 'waiting_approval',
    qa_status: 'passed',
    qa_metrics: { width: 1080, height: 1920, duration: 64.6, sizeMb: 11.2, meanVolumeDb: -20, visualQaPassed: true },
    has_voice: true,
    voice: 'es-VE-SebastianNeural',
    duration_seconds: 64.6,
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-sitcom-7pm',
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    episode_id: 'sitcom-ep16-cache-css',
    topic: 'Ep 16 · 2 horas arreglando un botón (era caché)',
    hook: 'Gemini… llevo dos horas peleando con un botón y se niega a ponerse azul.',
    cover_title: '2 HORAS POR CACHÉ',
    caption_tiktok: 'Dos horas reescribiendo CSS, borrando node_modules y culpando a Chrome… y era caché 💀\n¿A quién no le ha pasado? Comenta 👇',
    hashtags: ['#Programacion', '#Frontend', '#CSS', '#GeminiAI', '#DevHumor'],
    video_url: LATEST_SITCOM_7PM,
    status: 'waiting_approval',
    qa_status: 'passed',
    qa_metrics: { width: 1080, height: 1920, duration: 64.0, sizeMb: 12.1, meanVolumeDb: -19, visualQaPassed: true },
    duration_seconds: 64.0,
    created_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
  },
];

const DEMO_LOGS = [
  { id: 1, agent_id: 'director', level: 'info', message: 'Parrilla TikTok activa: 9:00 AM Explicación Pulso (10 módulos) · 7:00 PM Sitcom Dev × IA (16 eps)', created_at: new Date().toISOString() },
  { id: 2, agent_id: 'qa', level: 'success', message: 'QA Visual OK: 1080×1920 verificado, movimiento real y audio nivelado para TikTok', created_at: new Date().toISOString() },
];

const TEAM_DIRECTORY = [
  {
    id: 'director',
    name: 'Planificador',
    role: 'Parrilla TikTok 2x/día',
    does: 'Organiza los 2 turnos diarios activos de TikTok (9am Explicación Pulso y 7pm Sitcom Gemini; anuncios 2pm en pausa).',
    subtasks: [
      { label: '9am · Pulso (10 módulos)', active: true },
      { label: '7pm · Sitcom IA (16 eps)', active: true },
      { label: '2pm · Anuncios (pausa)', active: false },
    ],
  },
  {
    id: 'guionista',
    name: 'Guionista',
    role: 'Guiones + Hooks',
    does: 'Redacta guiones autocontenidos siguiendo las skills pulso-9am-demo-style y sitcom-dev-gemini-style.',
    subtasks: [
      { label: 'Skills oficiales', active: true },
      { label: 'Hooks TikTok 1s', active: true },
      { label: 'Copy + 5 Hashtags', active: true },
    ],
  },
  {
    id: 'visual',
    name: 'Productor',
    role: 'HyperFrames + 3D',
    does: 'Renderiza las 2 líneas visuales activas: Demos Cinéticos de Pulso (9am) y Sitcom 3D Dev × IA (7pm).',
    subtasks: [
      { label: 'Demo Cinético 9:16', active: true },
      { label: 'Sitcom 3D · Dev × IA', active: true },
      { label: 'Anuncios 2pm (pausa)', active: false },
    ],
  },
  {
    id: 'qa',
    name: 'QA',
    role: 'Visual + Audio',
    does: 'Audita resolución 1080×1920, frames reales sin pantalla congelada, sincronía y volumen antes de pasar a TikTok.',
    subtasks: [
      { label: 'Inspección RGB', active: true },
      { label: 'Detector movimiento', active: true },
      { label: 'Audio -16/-23 dB', active: true },
    ],
  },
  {
    id: 'publicador',
    name: 'Publicador',
    role: 'Solo TikTok',
    does: 'Prepara vista previa final, portada sugerida y CopyKit en 1 toque para publicar en TikTok a las 9am y 7pm VE.',
    subtasks: [
      { label: 'TikTok 9am / 7pm', active: true },
      { label: 'CopyKit 1-Tap', active: true },
      { label: 'Auto-limpieza MP4', active: true },
    ],
  },
];

const STATUS_LABEL = {
  queued: 'En cola',
  scripting: 'Guionizando',
  rendering: 'Renderizando',
  waiting_approval: 'Por aprobar',
  approved: 'Aprobado',
  publishing: 'Publicando',
  published: 'Publicado',
  error: 'Error QA',
};

const MARKETING_FALLBACKS = {
  'mod-01-clientes-cartera': {
    cover_title: 'CLIENTES EN ORDEN',
    caption_tiktok: 'Control de clientes y fiados en Venezuela: adiós a hojas sueltas y cuentas perdidas. 📇\nCrea fichas con WhatsApp +58, filtra Vencidos u Hoy y revisa saldos en $ y Bs. al instante.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#ControlDeFiados', '#Cobranza', '#NegociosVenezuela', '#BodegasVenezuela'],
  },
  'mod-02-fiados-abonos': {
    cover_title: 'FIADOS Y ABONOS',
    caption_tiktok: 'Control de fiados y Pago Móvil en Venezuela: registra abonos, historial y liquidaciones en segundos. 💸\nBs. exactos a tasa BCV, cero discusiones y cierre directo en tu caja.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#ControlDeFiados', '#PagoMovil', '#NegociosVenezuela', '#PuntoDeVenta'],
  },
  'mod-03-cobranza-whatsapp': {
    cover_title: 'COBRA POR WHATSAPP',
    caption_tiktok: 'Cobranza por WhatsApp para bodegas en Venezuela: cobra a tiempo sin pena. 📲\nFiltra vencidos, dispara el mensaje con $/Bs. BCV en 1 toque y suma directo a caja.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#Cobranza', '#WhatsAppBusiness', '#NegociosVenezuela', '#ComerciosVenezuela'],
  },
  'mod-04-ventas-tickets': {
    cover_title: 'VENTAS Y TICKETS',
    caption_tiktok: 'Sistema de ventas POS en tu celular: cobra en hora pico sin calculadora ni impresora. 🧾\nTotal exacto en $ y Bs. BCV y ticket profesional directo a WhatsApp en 1 toque.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#PuntoDeVenta', '#TasaBCV', '#NegociosVenezuela', '#BodegasVenezuela'],
  },
  'mod-05-fiado-entregas': {
    cover_title: 'FIADOS Y ENTREGAS',
    caption_tiktok: 'Ventas fiadas y entregas parciales para comercios en Venezuela: cero confusiones en el mostrador. 📦\nFecha acordada de pago, progreso 1/3 → 3/3 y comprobante directo por WhatsApp.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#ControlDeFiados', '#SistemaDeVentas', '#NegociosVenezuela', '#ComerciosVenezuela'],
  },
  'mod-06-bcv-pago-movil': {
    cover_title: 'BCV Y PAGO MÓVIL',
    caption_tiktok: 'Tasa BCV automática y datos de Pago Móvil en 1 toque para negocios en Venezuela. 🇻🇪\nNadie modifica tu tasa sin PIN y nunca más buscas tu cédula en el chat.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#TasaBCV', '#PagoMovil', '#NegociosVenezuela', '#EmprendedoresVenezuela'],
  },
  'mod-07-antifraude-conciliacion': {
    cover_title: 'PAGO MÓVIL SEGURO',
    caption_tiktok: 'Pago Móvil anti-estafa en Venezuela: bloquea capturas repetidas en milisegundos. 🛡️\nSube tu Excel o CSV del banco y concilia todo el día en segundos.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#PagoMovil', '#Cobranza', '#NegociosVenezuela', '#BodegasVenezuela'],
  },
  'mod-08-inventario-rapido': {
    cover_title: 'INVENTARIO RÁPIDO',
    caption_tiktok: 'Control de inventario desde tu celular en Venezuela: foto, escáner de barras e importación Excel. 📦\nMira tu ganancia real y tus precios actualizados en $ y Bs. BCV.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#Inventario', '#PuntoDeVenta', '#NegociosVenezuela', '#LicoreriasVenezuela'],
  },
  'mod-09-reposicion-mermas': {
    cover_title: 'STOCK Y PROVEEDORES',
    caption_tiktok: 'Inventario inteligente para bodegas en Venezuela: Por Reponer, pedidos WA y mermas reales. 📊\nEvita quedarte sin aceite o harina y descubre qué producto deja más ganancia.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#Inventario', '#WhatsAppBusiness', '#NegociosVenezuela', '#BodegasVenezuela'],
  },
  'mod-10-caja-pulsi-negocio': {
    cover_title: 'CAJA, PIN Y PULSI IA',
    caption_tiktok: 'Cierre de caja e inteligencia artificial para tu negocio en Venezuela. 🤖\nRegistra gastos, protege con PIN, pregúntale a Pulsi cuánto vendiste y personaliza tus recibos.\nComenta PULSO o prueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#CierreDeCaja', '#PuntoDeVenta', '#NegociosVenezuela', '#ComerciosVenezuela'],
  },
  'ad-cuaderno-no-mas': {
    cover_title: '¿CUADERNO? NO MÁS',
    caption_tiktok: '¿Todavía llevas los fiados en cuaderno? 📒❌\nFiados, Tasa BCV automática y recordatorios por WhatsApp en un solo toque.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#AppParaNegocios', '#NegociosVenezuela', '#PagoMovil', '#BodegasVenezuela'],
  },
  'sitcom-ep01-vibe-coding-db': {
    cover_title: 'VIBE CODING = DROP DB',
    cover_url: 'https://raw.githubusercontent.com/leomc0208/pulso-content-studio/main/covers/ep01-vibe-coding.jpg',
    caption_tiktok: 'Cuando haces vibe coding sin leer el diff y pides "solo centra este botón" 💀🔥\nSpoiler: la base de datos ya no existe.\n¿Qué es lo más loco que te hizo una IA programando? 👇',
    hashtags: ['#Programacion', '#GeminiAI', '#InteligenciaArtificial', '#DevHumor', '#TechTikTok'],
  },
  'sitcom-ep16-cache-css': {
    cover_title: '2 HORAS POR CACHÉ',
    caption_tiktok: 'Dos horas reescribiendo CSS, borrando node_modules y culpando a Chrome… y era caché 💀\n¿A quién no le ha pasado? Comenta 👇',
    hashtags: ['#Programacion', '#Frontend', '#CSS', '#GeminiAI', '#DevHumor'],
  },
};

function SmartVideo({ url, className = 'job-video', compact = false }) {
  const [failed, setFailed] = useState(false);

  if (!url) return null;
  if (failed) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className={`smart-video-fallback ${compact ? 'compact' : ''}`}
      >
        <span className="smart-video-play"><Play size={18} fill="currentColor" /></span>
        <span>Reproducir MP4</span>
        <span className="smart-video-sub">Abrir video en Safari</span>
      </a>
    );
  }

  return (
    <video
      className={className}
      controls
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
    >
      <source src={url} type="video/mp4" onError={() => setFailed(true)} />
    </video>
  );
}

async function copyTextSafe(text) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback for iOS Safari / non-secure contexts
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } finally {
    document.body.removeChild(ta);
  }
  return ok;
}

function CopyKit({ job, onCopied }) {
  const [copied, setCopied] = useState(false);

  if (!job) return null;
  const seriesId = resolveSeriesId(job);
  const seriesInfo = SERIES_BY_ID[seriesId];
  const fb = MARKETING_FALLBACKS[job.episode_id] || null;
  const hasNewSeo = Boolean(job.cover_title);

  const coverTitle = job.cover_title || fb?.cover_title || '';
  const coverUrl = job.cover_url || fb?.cover_url || '';
  const tagsRaw =
    hasNewSeo && Array.isArray(job.hashtags) && job.hashtags.length
      ? job.hashtags
      : fb?.hashtags || job.hashtags || seriesInfo.defaultHashtags;
  const tagsText = tagsRaw.slice(0, 5).join(' ');

  const rawCaption =
    (hasNewSeo && job.caption_tiktok ? job.caption_tiktok : fb?.caption_tiktok || job.caption_tiktok) ||
    (seriesId === 'sitcom_gemini'
      ? `${job.topic || 'Dev × Gemini'}\n${job.hook || 'Nuevo episodio de comedia tech con Gemini.'}`
      : `${job.topic || 'Pulso-POS'}\nPruébalo 7 días gratis en PulsoPOS.web.app.`);

  const fullText = `${rawCaption}\n\n${tagsText}`;

  const handleCopy = async () => {
    const ok = await copyTextSafe(fullText);
    if (ok) {
      setCopied(true);
      onCopied?.(`Copy de TikTok (${seriesInfo.slot}) copiado ✓`);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="copy-kit">
      <div className="copy-kit-head">
        <span className="copy-tiktok-label">
          <span>TikTok Copy</span>
          <span className="copy-slot-chip">{seriesInfo.slot}</span>
        </span>
        <button
          type="button"
          className={`copy-btn ${copied ? 'done' : ''}`}
          onClick={handleCopy}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      {coverUrl ? (
        <div className="copy-cover-preview">
          <img className="copy-cover-thumb" src={coverUrl} alt={coverTitle || 'Portada TikTok 3:4'} loading="lazy" />
          <div className="copy-cover-meta">
            <span>Portada TikTok 3:4</span>
            <strong>{coverTitle || job.topic}</strong>
          </div>
          <a className="copy-cover-dl" href={coverUrl} target="_blank" rel="noreferrer">
            <ImageIcon size={12} /> Abrir 3:4
          </a>
        </div>
      ) : coverTitle ? (
        <div className="copy-cover-row">
          <span>Portada TikTok:</span>
          <strong>{coverTitle}</strong>
        </div>
      ) : null}
      <p className="copy-preview">{fullText}</p>
    </div>
  );
}

function buildPlannerPills(jobs = [], ideasMap = {}, activeSeries = 'all') {
  const activeJobs = jobs
    .filter((j) => j.status !== 'discarded')
    .filter((j) => activeSeries === 'all' || resolveSeriesId(j) === activeSeries);
  const items = [];
  const usedEpisodes = new Set();

  // 1) Episodios del catálogo con guion listo, en cola o escribiéndose
  const ideaEntries = Object.values(ideasMap || {})
    .filter((it) => it && ['script_ready', 'scripting', 'queued_script'].includes(it.status))
    .map((it) => {
      const cat = ALL_IDEAS_CATALOG.find((c) => c.id === (it.episode_id || it.id));
      const seriesId = resolveSeriesId({ ...it, series: it.series || cat?.series });
      return {
        ...it,
        seriesId,
        epId: it.episode_id || it.id,
        number: cat?.number ?? 99,
        title: cat?.title || it.title || it.id,
        hook: it.script?.hook || '',
      };
    })
    .filter((it) => activeSeries === 'all' || it.seriesId === activeSeries)
    .sort((a, b) => a.number - b.number);

  for (const idea of ideaEntries) {
    usedEpisodes.add(idea.epId);
    const matchingReady = activeJobs.find(
      (j) => j.episode_id === idea.epId && j.status === 'waiting_approval' && j.video_url && j.qa_status === 'passed'
    );
    const matchingActive = activeJobs.find(
      (j) => j.episode_id === idea.epId && ['rendering', 'queued', 'scripting', 'approved', 'publishing'].includes(j.status)
    );
    const matchingError = activeJobs.find(
      (j) => j.episode_id === idea.epId && (j.status === 'error' || j.qa_status === 'failed')
    );
    const slotTag = SERIES_BY_ID[idea.seriesId]?.shortSlot || '9 AM';

    if (matchingReady) {
      items.push({
        key: `ep-${idea.epId}`,
        kind: 'job',
        job: matchingReady,
        epId: idea.epId,
        seriesId: idea.seriesId,
        slotTag,
        label: `#${String(idea.number).padStart(2, '0')} ${idea.title}`,
        statusText: 'Listo',
        tone: 'ready',
        hook: matchingReady.hook || idea.hook,
        isReady: true,
      });
    } else if (matchingActive) {
      items.push({
        key: `ep-${idea.epId}`,
        kind: 'job',
        job: matchingActive,
        epId: idea.epId,
        seriesId: idea.seriesId,
        slotTag,
        label: `#${String(idea.number).padStart(2, '0')} ${idea.title}`,
        statusText: STATUS_LABEL[matchingActive.status] || matchingActive.status,
        tone: 'working',
        hook: matchingActive.hook || idea.hook,
        isReady: false,
      });
    } else if (idea.status === 'scripting') {
      items.push({
        key: `idea-${idea.epId}`,
        kind: 'idea',
        idea,
        epId: idea.epId,
        seriesId: idea.seriesId,
        slotTag,
        label: `#${String(idea.number).padStart(2, '0')} ${idea.title}`,
        statusText: 'Guionizando…',
        tone: 'working',
        hook: idea.hook,
        isReady: false,
      });
    } else if (idea.status === 'queued_script') {
      items.push({
        key: `idea-${idea.epId}`,
        kind: 'idea',
        idea,
        epId: idea.epId,
        seriesId: idea.seriesId,
        slotTag,
        label: `#${String(idea.number).padStart(2, '0')} ${idea.title}`,
        statusText: idea.order ? `En cola #${idea.order}` : 'En cola',
        tone: 'ready',
        hook: idea.hook,
        isReady: false,
      });
    } else if (matchingError) {
      items.push({
        key: `ep-${idea.epId}`,
        kind: 'job',
        job: matchingError,
        epId: idea.epId,
        seriesId: idea.seriesId,
        slotTag,
        label: `#${String(idea.number).padStart(2, '0')} ${idea.title}`,
        statusText: 'Error QA',
        tone: 'error',
        hook: matchingError.hook || idea.hook,
        isReady: false,
      });
    } else {
      items.push({
        key: `idea-${idea.epId}`,
        kind: 'idea',
        idea,
        epId: idea.epId,
        seriesId: idea.seriesId,
        slotTag,
        label: `#${String(idea.number).padStart(2, '0')} ${idea.title}`,
        statusText: 'Guion · Por producir',
        tone: 'cyan',
        hook: idea.hook,
        isReady: false,
      });
    }
  }

  // 2) Jobs reales que no estén ya cubiertos arriba (incluye listos de demo/anuncio/sitcom)
  const extraJobs = activeJobs.filter(
    (j) =>
      ['waiting_approval', 'queued', 'scripting', 'rendering', 'approved', 'publishing', 'error'].includes(j.status) &&
      (!j.episode_id || !usedEpisodes.has(j.episode_id))
  );
  for (const job of extraJobs) {
    const seriesId = resolveSeriesId(job);
    const slotTag = SERIES_BY_ID[seriesId]?.shortSlot || '9 AM';
    const isReady = job.status === 'waiting_approval' && Boolean(job.video_url) && job.qa_status === 'passed';
    items.push({
      key: `job-${job.id}`,
      kind: 'job',
      job,
      epId: job.episode_id,
      seriesId,
      slotTag,
      label: job.topic,
      statusText: isReady ? 'Listo' : STATUS_LABEL[job.status] || job.status,
      tone:
        job.status === 'error' || job.qa_status === 'failed'
          ? 'error'
          : isReady
          ? 'ready'
          : 'working',
      hook: job.hook || '',
      isReady,
    });
  }

  return items;
}

function friendlyAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/unauthorized-domain') {
    return 'Agrega "leomc0208.github.io" en Firebase Auth → Dominios autorizados.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Activa Google en Firebase → Authentication → Sign-in method.';
  }
  if (code === 'auth/popup-closed-by-user') return null;
  return err?.message || 'No se pudo iniciar sesión.';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseEnabled);
  const [authBusy, setAuthBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const [agents, setAgents] = useState(DEMO_AGENTS);
  const [jobs, setJobs] = useState(isFirebaseEnabled ? [] : DEMO_JOBS);
  const [logs, setLogs] = useState(isFirebaseEnabled ? [] : DEMO_LOGS);
  const [ideasMap, setIdeasMap] = useState({});
  const [ideasError, setIdeasError] = useState(null);
  const [expandedIdeaId, setExpandedIdeaId] = useState(null);

  const [activeSeries, setActiveSeries] = useState('all'); // all | pulso_demo | pulso_ad | sitcom_gemini
  const [guionistaSeries, setGuionistaSeries] = useState('pulso_demo');
  const [selectedId, setSelectedId] = useState(null);
  const [publisherJobId, setPublisherJobId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState('queue'); // queue | team | logs
  const [videosFilter, setVideosFilter] = useState('ready'); // ready | in_progress | published
  const [expandedVideoIds, setExpandedVideoIds] = useState({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newSeries, setNewSeries] = useState('pulso_demo');
  const [newEpisode, setNewEpisode] = useState('mod-01-clientes-cartera');
  const [newTopic, setNewTopic] = useState('');
  const [isLiveSynced, setIsLiveSynced] = useState(false);

  const toggleVideoCard = (id) => {
    setExpandedVideoIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleChangeSeries = (seriesId) => {
    setActiveSeries(seriesId);
    if (seriesId !== 'all') {
      setGuionistaSeries(seriesId);
      setNewSeries(seriesId);
      const firstItem = getCatalogForSeries(seriesId).items[0];
      if (firstItem) setNewEpisode(firstItem.id);
    }
  };

  const handleSelectNewSeries = (seriesId) => {
    setNewSeries(seriesId);
    const firstItem = getCatalogForSeries(seriesId).items[0];
    setNewEpisode(firstItem ? firstItem.id : '');
  };

  useEffect(() => {
    if (!isFirebaseEnabled || !auth) return;
    let active = true;
    finishRedirectSignIn().then(({ error }) => {
      if (!active || !error) return;
      const msg = friendlyAuthError(error);
      if (msg) setToast(msg);
    });
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setSelectedId(null);
      setDrawerOpen(false);
      setSheetOpen(false);
      if (!currentUser) {
        setIsLiveSynced(false);
        setJobs([]);
        setLogs([]);
        setIdeasMap({});
        setIdeasError(null);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseEnabled || !db || !user) return;

    const onSnapError = (err) => {
      setIsLiveSynced(false);
      setToast(
        err?.code === 'permission-denied'
          ? 'Tu usuario no tiene permiso en Firestore. Revisa las reglas.'
          : err?.message || 'Error conectando con Firestore.'
      );
    };

    const unsubAgents = onSnapshot(
      collection(db, 'agents'),
      (snap) => {
        setIsLiveSynced(true);
        if (!snap.empty) {
          const liveDocs = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((a) => ACTIVE_AGENT_IDS.includes(a.id));
          const merged = ACTIVE_AGENT_IDS.map(
            (id) => liveDocs.find((a) => a.id === id) || DEMO_AGENTS.find((a) => a.id === id)
          ).filter(Boolean);
          setAgents(merged);
        }
      },
      onSnapError
    );

    const unsubJobs = onSnapshot(
      query(collection(db, 'jobs'), orderBy('created_at', 'desc'), limit(25)),
      (snap) => {
        setJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      onSnapError
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'agent_events'), orderBy('created_at', 'desc'), limit(40)),
      (snap) => {
        setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      onSnapError
    );

    const unsubIdeas = onSnapshot(
      collection(db, 'ideas'),
      (snap) => {
        const next = {};
        snap.docs.forEach((d) => {
          next[d.id] = { id: d.id, ...d.data() };
        });
        setIdeasMap(next);
        setIdeasError(null);
      },
      (err) => {
        setIdeasError(
          err?.code === 'permission-denied'
            ? 'Falta permiso para la colección "ideas" en Firestore Rules.'
            : err?.message || 'No se pudo leer la cola de ideas.'
        );
      }
    );

    return () => {
      unsubAgents();
      unsubJobs();
      unsubLogs();
      unsubIdeas();
    };
  }, [user]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setToast(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = friendlyAuthError(err);
      if (msg) setToast(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  const canWriteLive = isFirebaseEnabled && db && user && isLiveSynced;

  const handleSelectAgent = (id) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const agentStateKey = (agent) => {
    const s = agent?.status || 'idle';
    if (s === 'working') return 'working';
    if (s === 'error') return 'error';
    if (s === 'waiting_approval') return 'waiting_approval';
    return 'paused';
  };

  const agentStateLabel = {
    working: 'Trabajando',
    paused: 'En pausa',
    waiting_approval: 'Por aprobar',
    error: 'Error',
  };

  const handleApprove = async (job) => {
    const seriesInfo = SERIES_BY_ID[resolveSeriesId(job)];
    const now = new Date().toISOString();
    const previewMap = buildUploadScheduleMap(
      jobs.map((j) => (j.id === job.id ? { ...j, status: 'approved', approved_at: now } : j))
    );
    const sched = previewMap[job.id];
    const okMsg = sched
      ? `Aprobado (${sched.label}): "${job.topic}".`
      : `Aprobado para TikTok (${seriesInfo.slot}): "${job.topic}".`;

    if (canWriteLive) {
      try {
        await updateDoc(doc(db, 'jobs', job.id), {
          status: 'approved',
          approved_at: now,
          updated_at: now,
        });
        setToast(okMsg);
        setPublisherJobId(job.id);
      } catch (err) {
        setToast(err?.message || 'No se pudo aprobar el video.');
      }
      return;
    }
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, status: 'approved', approved_at: now } : j))
    );
    setToast(okMsg);
  };

  const handleDiscard = async (job) => {
    const matchingIds = new Set(
      jobs
        .filter((j) => j.status !== 'discarded' && (j.id === job.id || (job.episode_id && j.episode_id === job.episode_id)))
        .map((j) => j.id)
    );
    matchingIds.add(job.id);
    const now = new Date().toISOString();

    if (canWriteLive) {
      await Promise.all(
        Array.from(matchingIds).map((id) =>
          updateDoc(doc(db, 'jobs', id), {
            status: 'discarded',
            updated_at: now,
          })
        )
      );
      return;
    }
    setJobs((prev) => prev.map((j) => (matchingIds.has(j.id) ? { ...j, status: 'discarded' } : j)));
  };

  const handleToggleIdea = async (idea) => {
    const existing = ideasMap[idea.id];
    const isQueued = existing?.status === 'queued_script';
    const isReady = existing?.status === 'script_ready';
    if (existing?.status === 'scripting') return;

    const currentMaxOrder = Object.values(ideasMap).reduce(
      (max, it) => (it?.status === 'queued_script' && typeof it.order === 'number' ? Math.max(max, it.order) : max),
      0
    );
    const now = new Date().toISOString();
    const seriesInfo = SERIES_BY_ID[idea.series || 'pulso_demo'];

    const nextDoc =
      isQueued || isReady
        ? {
            episode_id: idea.id,
            series: seriesInfo.id,
            schedule_slot: seriesInfo.slotCode,
            title: idea.title,
            module: idea.module,
            approved: false,
            status: 'idle',
            order: null,
            updated_at: now,
          }
        : {
            episode_id: idea.id,
            series: seriesInfo.id,
            schedule_slot: seriesInfo.slotCode,
            title: idea.title,
            module: idea.module,
            approved: true,
            status: 'queued_script',
            order: currentMaxOrder + 1,
            updated_at: now,
          };

    if (canWriteLive) {
      try {
        await setDoc(doc(db, 'ideas', idea.id), nextDoc, { merge: true });
        setIdeasError(null);
      } catch (err) {
        setIdeasError(
          err?.code === 'permission-denied'
            ? 'Falta permiso para escribir en "ideas" en Firestore Rules.'
            : err?.message || 'No se pudo guardar el check.'
        );
      }
      return;
    }

    setIdeasMap((prev) => ({
      ...prev,
      [idea.id]: { ...prev[idea.id], ...nextDoc, id: idea.id },
    }));
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    const seriesInfo = SERIES_BY_ID[newSeries] || SERIES_BY_ID.pulso_demo;
    const seriesItems = getCatalogForSeries(seriesInfo.id).items;
    const chosenItem = seriesItems.find((ep) => ep.id === newEpisode) || null;
    const topic =
      newTopic.trim() ||
      (chosenItem ? `#${String(chosenItem.number).padStart(2, '0')} · ${chosenItem.title}` : seriesInfo.name);

    if (canWriteLive) {
      const now = new Date().toISOString();
      await addDoc(collection(db, 'jobs'), {
        series: seriesInfo.id,
        schedule_slot: seriesInfo.slotCode,
        pillar: seriesInfo.pillar,
        episode_id: chosenItem?.id || null,
        topic,
        hook: '',
        hashtags: seriesInfo.defaultHashtags,
        status: 'queued',
        created_at: now,
        updated_at: now,
      });
    } else {
      setJobs((prev) => [
        {
          id: `demo-${Date.now()}`,
          series: seriesInfo.id,
          schedule_slot: seriesInfo.slotCode,
          pillar: seriesInfo.pillar,
          episode_id: chosenItem?.id || null,
          topic,
          hook: chosenItem?.context || `Nuevo video TikTok (${seriesInfo.slot}): ${topic}`,
          hashtags: seriesInfo.defaultHashtags,
          status: 'waiting_approval',
          qa_status: 'passed',
          qa_metrics: { width: 1080, height: 1920, duration: seriesInfo.id === 'pulso_ad' ? 12 : seriesInfo.id === 'sitcom_gemini' ? 60 : 65, visualQaPassed: true },
          video_url: seriesInfo.id === 'sitcom_gemini' ? LATEST_SITCOM_7PM : LATEST_DEMO_9AM,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    setNewTopic('');
    setSheetOpen(false);
    setTab('queue');
    setVideosFilter('ready');
    setDrawerOpen(true);
  };

  // Filtrado por serie activa de TikTok
  const allActiveJobs = jobs.filter((j) => j.status !== 'discarded');
  const activeJobs = allActiveJobs.filter(
    (j) => activeSeries === 'all' || resolveSeriesId(j) === activeSeries
  );

  const uploadScheduleMap = buildUploadScheduleMap(allActiveJobs);

  const readyRaw = activeJobs.filter(
    (j) => ['waiting_approval', 'approved', 'publishing'].includes(j.status) && Boolean(j.video_url) && j.qa_status === 'passed'
  );
  const seenEpisodes = new Set();
  const readyVideos = readyRaw
    .filter((j) => {
      if (!j.episode_id) return true;
      if (seenEpisodes.has(j.episode_id)) return false;
      seenEpisodes.add(j.episode_id);
      return true;
    })
    .sort((a, b) => {
      const sa = uploadScheduleMap[a.id];
      const sb = uploadScheduleMap[b.id];
      if (!sa && !sb) return 0;
      if (!sa) return -1;
      if (!sb) return 1;
      return sa.timestampMs - sb.timestampMs;
    });

  const allReadyCountBySeries = Object.fromEntries(
    TIKTOK_SERIES.map((s) => [
      s.id,
      allActiveJobs.filter(
        (j) =>
          resolveSeriesId(j) === s.id &&
          ['waiting_approval', 'approved', 'publishing'].includes(j.status) &&
          Boolean(j.video_url) &&
          j.qa_status === 'passed'
      ).length,
    ])
  );

  const pendingApprovalCount = readyVideos.filter((j) => j.status === 'waiting_approval').length;
  const publishedVideos = activeJobs.filter((j) => j.status === 'published');
  const plannerPills = buildPlannerPills(jobs, ideasMap, activeSeries);
  const inProgressItems = plannerPills.filter((it) => !it.isReady);

  const productorPills = plannerPills.filter(
    (it) =>
      it.statusText === 'Renderizando' ||
      it.statusText === 'Guion · Por producir' ||
      it.isReady ||
      it.statusText === 'En cola'
  );

  const qaPills = activeJobs
    .filter((j) => j.qa_status === 'passed' || j.qa_status === 'failed')
    .reduce((acc, j) => {
      if (j.episode_id && acc.some((x) => x.episode_id === j.episode_id)) return acc;
      acc.push(j);
      return acc;
    }, []);

  const publisherJobs = [...readyVideos, ...publishedVideos.slice(0, 3)];
  const activePublisherJob =
    publisherJobs.find((j) => j.id === publisherJobId) || publisherJobs[0] || null;

  const visibleJobs = videosFilter === 'published' ? publishedVideos : readyVideos;
  const pendingCount = pendingApprovalCount || readyVideos.length;
  const connClass = !isFirebaseEnabled ? '' : isLiveSynced ? 'live' : 'warn';

  const selectedMember = selectedId ? TEAM_DIRECTORY.find((m) => m.id === selectedId) : null;
  const selectedAgent = selectedId ? agents.find((a) => a.id === selectedId) : null;
  const selectedState = selectedAgent ? agentStateKey(selectedAgent) : 'paused';

  const activeSeriesObj = activeSeries === 'all' ? null : SERIES_BY_ID[activeSeries];

  // Pantalla de carga / Login Apple Dark Mode
  if (isFirebaseEnabled && !authReady) {
    return (
      <div className="app-viewport">
        <div className="login-screen">
          <div className="login-card" style={{ padding: '26px 24px' }}>
            <div className="login-logo">P</div>
            <p className="login-subtitle" style={{ margin: 0 }}>Cargando Pulso HQ…</p>
          </div>
        </div>
      </div>
    );
  }

  if (isFirebaseEnabled && !user) {
    return (
      <div className="app-viewport">
        <div className="login-screen">
          <div className="login-card">
            <div className="login-logo">P</div>
            <h1>Pulso HQ</h1>
            <p className="login-subtitle">
              Inicia sesión para entrar a tu estudio 3D de TikTok (9am · 7pm).
            </p>

            {toast && (
              <div className="inline-toast is-error" style={{ marginBottom: 16, textAlign: 'left' }}>
                <span>{toast}</span>
                <button type="button" onClick={() => setToast(null)} aria-label="Cerrar">
                  <X size={14} />
                </button>
              </div>
            )}

            <button
              type="button"
              className="google-btn"
              onClick={handleSignIn}
              disabled={authBusy}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>{authBusy ? 'Conectando…' : 'Continuar con Google'}</span>
            </button>

            <p className="login-hint">
              Si ves error de dominio autorizado, agrega <strong>leomc0208.github.io</strong> en Firebase → Authentication → Authorized domains.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      {/* Oficina 3D interactiva sobre fondo negro puro OLED */}
      <Office3DStage
        agents={agents}
        jobs={jobs}
        ideasMap={ideasMap}
        activeSeries={activeSeries}
        selectedId={selectedId}
        onSelectAgent={handleSelectAgent}
      />

      {/* HUD superior Apple Dark Mode */}
      <div className="floating-hud">
        <button
          type="button"
          className="hud-brand"
          onClick={() => {
            setTab('team');
            setDrawerOpen(true);
          }}
        >
          <span className="brand-mark">P</span>
          <span className="hud-brand-text">
            <span className="hud-title">Pulso HQ</span>
            <span className="hud-subtitle">TikTok · 9am / 7pm</span>
          </span>
          <span className={`conn-dot ${connClass}`} />
        </button>

        <div className="hud-actions">
          <button
            type="button"
            className="hud-icon-btn hud-icon-primary"
            onClick={() => setSheetOpen(true)}
            aria-label="Nuevo video TikTok"
          >
            <Plus size={19} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menú lateral"
          >
            <Menu size={18} />
            {pendingCount > 0 && <span className="hud-badge">{pendingCount}</span>}
          </button>
        </div>
      </div>

      {/* Selector diario de las 2 Series activas de TikTok (9am · 7pm) */}
      <div className="series-bar-wrap">
        <div className="series-segmented" role="tablist" aria-label="Series diarias de TikTok">
          <button
            type="button"
            role="tab"
            aria-selected={activeSeries === 'all'}
            className={`series-seg-btn ${activeSeries === 'all' ? 'active' : ''}`}
            onClick={() => handleChangeSeries('all')}
          >
            <span className="series-seg-slot">2x</span>
            <span className="series-seg-name">Todas</span>
          </button>
          {TIKTOK_SERIES.map((series) => (
            <button
              key={series.id}
              type="button"
              role="tab"
              aria-selected={activeSeries === series.id}
              className={`series-seg-btn ${activeSeries === series.id ? 'active' : ''}`}
              onClick={() => handleChangeSeries(series.id)}
            >
              {allReadyCountBySeries[series.id] > 0 && <span className="series-seg-dot" />}
              <span className="series-seg-slot">{series.shortSlot}</span>
              <span className="series-seg-name">{series.shortName}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Guionista: catálogo interactivo de las 3 series TikTok */}
      {selectedMember && selectedMember.id === 'guionista' && !drawerOpen && (() => {
        const currentSeriesInfo = SERIES_BY_ID[guionistaSeries] || SERIES_BY_ID.pulso_demo;
        const { modules, items: catalogItems } = getCatalogForSeries(currentSeriesInfo.id);

        const seriesIdeas = Object.values(ideasMap).filter(
          (i) => i && resolveSeriesId(i) === currentSeriesInfo.id
        );
        const queuedIdeas = seriesIdeas
          .filter((i) => i.status === 'queued_script')
          .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
        const scriptingIdea = seriesIdeas.find((i) => i.status === 'scripting');
        const readyIdeas = seriesIdeas.filter((i) => i.status === 'script_ready');
        const activeBanner = scriptingIdea || queuedIdeas[0] || null;

        return (
          <div className={`ideas-card state-${selectedState}`} role="dialog" aria-label="Ideas del Guionista">
            <div className="sheet-grabber" />
            <div className="inspector-head" style={{ marginBottom: 8 }}>
              <div className="inspector-title">
                <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 9, height: 9 }} />
                <div>
                  <strong>2. Guionista · {currentSeriesInfo.slot}</strong>
                  <span>{queuedIdeas.length} en cola · {readyIdeas.length} listos</span>
                </div>
              </div>
              <button
                type="button"
                className="inspector-close"
                onClick={() => setSelectedId(null)}
                aria-label="Cerrar lista"
              >
                <X size={14} />
              </button>
            </div>

            <div className="inline-series-tabs" role="tablist" aria-label="Serie del guionista">
              {TIKTOK_SERIES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={guionistaSeries === s.id}
                  className={`inline-series-tab ${guionistaSeries === s.id ? 'active' : ''}`}
                  onClick={() => setGuionistaSeries(s.id)}
                >
                  {s.shortSlot} · {s.shortName}
                </button>
              ))}
            </div>

            {activeBanner && (
              <div className={`guionista-active-banner ${scriptingIdea ? 'is-live' : ''}`}>
                <div style={{ flex: 1 }}>
                  <strong>{scriptingIdea ? '🟢 Escribiendo ahora:' : '⏳ En cola (cron automático):'}</strong>{' '}
                  {activeBanner.title}
                </div>
                {!scriptingIdea && (
                  <a
                    className="banner-mini-link"
                    href="https://github.com/leomc0208/pulso-content-studio/actions/workflows/process-ideas.yml"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Actions ↗
                  </a>
                )}
              </div>
            )}

            <p className="ideas-sub">
              {currentSeriesInfo.format} — Marca el check en orden para guionizar sin repetir temas.
            </p>

            {ideasError && (
              <div className="inline-toast is-error" style={{ marginBottom: 8 }}>
                <span>{ideasError}</span>
                <button type="button" onClick={() => setIdeasError(null)} aria-label="Cerrar">
                  <X size={13} />
                </button>
              </div>
            )}

            <div className="ideas-scroll">
              {modules.map((mod) => {
                const modIdeas = catalogItems.filter((it) => it.module === mod);
                return (
                  <div key={mod}>
                    <div className="idea-module-label">{mod}</div>
                    {modIdeas.map((idea) => {
                      const state = ideasMap[idea.id];
                      const st = state?.status || 'idle';
                      const isExpanded = expandedIdeaId === idea.id;
                      const orderNum = st === 'queued_script' ? state?.order : null;

                      return (
                        <div className={`idea-item status-${st}`} key={idea.id} style={{ marginBottom: 5 }}>
                          <div className="idea-row">
                            <button
                              type="button"
                              className={`idea-check status-${st}`}
                              onClick={() => handleToggleIdea(idea)}
                              aria-label={st === 'queued_script' ? `Quitar ${idea.title} de la cola` : `Marcar ${idea.title}`}
                              aria-pressed={st === 'queued_script' || st === 'script_ready'}
                            >
                              {st === 'script_ready' ? (
                                <Check size={14} strokeWidth={2.8} />
                              ) : st === 'queued_script' && orderNum ? (
                                <span>{orderNum}</span>
                              ) : st === 'scripting' ? (
                                <span className="bubble-3d-dot state-working" />
                              ) : st === 'error' ? (
                                <span>!</span>
                              ) : null}
                            </button>

                            <button
                              type="button"
                              className="idea-main"
                              onClick={() => setExpandedIdeaId((prev) => (prev === idea.id ? null : idea.id))}
                              aria-expanded={isExpanded}
                            >
                              <span className="idea-texts">
                                <span className="idea-title">#{idea.number} {idea.title}</span>
                                {' · '}
                                <span className="idea-preview">{idea.context}</span>
                              </span>
                              <span className="idea-chevron">
                                {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                              </span>
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="idea-expand">
                              <div>{idea.context}</div>
                              <div className="idea-scope"><strong>Enfoque:</strong> {idea.scope}</div>
                              <div className="idea-exclude"><strong>Evitar:</strong> {idea.exclude}</div>
                              {state?.script?.hook && (
                                <div className="idea-script-box">
                                  <strong>Hook ({state.model_used || 'Gemini'}):</strong> {state.script.hook}
                                </div>
                              )}
                              {st === 'queued_script' && (
                                <div style={{ color: '#409cff' }}>En cola #{orderNum} · Turno {currentSeriesInfo.slot} TikTok.</div>
                              )}
                              {st === 'error' && state?.error && (
                                <div style={{ color: '#ff453a' }}>Error: {state.error}</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Planificador: parrilla 9am / 2pm / 7pm + cola */}
      {selectedMember && selectedMember.id === 'director' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label="Planificador">
          <div className="sheet-grabber" />
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 9, height: 9 }} />
              <div>
                <strong>Planificador</strong>
                <span>{plannerPills.length} en plan · Parrilla TikTok</span>
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className={`inspector-state-pill state-${selectedState}`}>
                {agentStateLabel[selectedState]}
              </span>
              <button
                type="button"
                className="inspector-close"
                onClick={() => setSelectedId(null)}
                aria-label="Cerrar tarjeta"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="schedule-strip">
            {TIKTOK_SERIES.map((s) => {
              const readyN = allReadyCountBySeries[s.id] || 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`schedule-slot-card ${activeSeries === s.id ? 'active' : ''}`}
                  onClick={() => handleChangeSeries(activeSeries === s.id ? 'all' : s.id)}
                >
                  <span className="schedule-slot-time">{s.slot}</span>
                  <span className="schedule-slot-name">{s.shortName}</span>
                  <span className="schedule-slot-meta">
                    {readyN > 0 ? `${readyN} listo${readyN === 1 ? '' : 's'}` : 'Sin video'}
                  </span>
                </button>
              );
            })}
          </div>

          {plannerPills.length === 0 ? (
            <p className="inspector-task">
              No hay videos en plan para {activeSeriesObj ? `${activeSeriesObj.slot} (${activeSeriesObj.name})` : 'hoy'}. Marca ideas en Guionista.
            </p>
          ) : (
            <div className="planner-pills-list">
              {plannerPills.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  className={`planner-pill tone-${pill.tone}`}
                  onClick={() => {
                    setTab('queue');
                    setVideosFilter(pill.isReady ? 'ready' : 'in_progress');
                    setDrawerOpen(true);
                  }}
                >
                  <span className="planner-pill-left">
                    <span className="planner-slot-tag">{pill.slotTag}</span>
                    <span className="planner-pill-title">{pill.label}</span>
                  </span>
                  <span className="planner-pill-status">{pill.statusText}</span>
                </button>
              ))}
            </div>
          )}

          <div className="inspector-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                if (activeSeries !== 'all') setGuionistaSeries(activeSeries);
                setSelectedId('guionista');
              }}
            >
              Ver ideas
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setTab('queue');
                setVideosFilter(readyVideos.length > 0 ? 'ready' : 'in_progress');
                setDrawerOpen(true);
              }}
            >
              <Video size={13} /> Cola ({plannerPills.length})
            </button>
          </div>
        </div>
      )}

      {/* Productor: estado por serie (Demo / Motion Graphics / Sitcom 3D) */}
      {selectedMember && selectedMember.id === 'visual' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label="Productor">
          <div className="sheet-grabber" />
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 9, height: 9 }} />
              <div>
                <strong>Productor</strong>
                <span>{productorPills.length} en producción · HyperFrames</span>
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className={`inspector-state-pill state-${selectedState}`}>
                {agentStateLabel[selectedState]}
              </span>
              <button type="button" className="inspector-close" onClick={() => setSelectedId(null)} aria-label="Cerrar tarjeta">
                <X size={14} />
              </button>
            </div>
          </div>

          {productorPills.length === 0 ? (
            <p className="inspector-task">Sin guiones listos en esta serie. Marca ideas en Guionista.</p>
          ) : (
            <div className="planner-pills-list">
              {productorPills.map((pill) => {
                const statusLabel = pill.isReady
                  ? 'Pasó a QA / Pub.'
                  : pill.statusText === 'Renderizando'
                  ? 'Renderizando…'
                  : 'Pendiente';
                return (
                  <button
                    key={pill.key}
                    type="button"
                    className={`planner-pill tone-${pill.isReady ? 'working' : pill.tone}`}
                    onClick={() => {
                      if (pill.isReady && pill.job) {
                        setPublisherJobId(pill.job.id);
                        setSelectedId('publicador');
                      } else {
                        setTab('queue');
                        setVideosFilter('in_progress');
                        setDrawerOpen(true);
                      }
                    }}
                  >
                    <span className="planner-pill-left">
                      <span className="planner-slot-tag">{pill.slotTag}</span>
                      <span className="planner-pill-title">{pill.label}</span>
                    </span>
                    <span className="planner-pill-status">{statusLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="inspector-actions">
            <button type="button" className="btn btn-sm" onClick={() => setSelectedId('qa')}>
              Ver QA
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelectedId('publicador')}>
              <Video size={13} /> Ir a Publicador
            </button>
          </div>
        </div>
      )}

      {/* QA */}
      {selectedMember && selectedMember.id === 'qa' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label="QA">
          <div className="sheet-grabber" />
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 9, height: 9 }} />
              <div>
                <strong>QA</strong>
                <span>{qaPills.length} auditado{qaPills.length === 1 ? '' : 's'} · 9:16 TikTok</span>
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className={`inspector-state-pill state-${selectedState}`}>
                {agentStateLabel[selectedState]}
              </span>
              <button type="button" className="inspector-close" onClick={() => setSelectedId(null)} aria-label="Cerrar tarjeta">
                <X size={14} />
              </button>
            </div>
          </div>

          {qaPills.length === 0 ? (
            <p className="inspector-task">Aún no hay videos renderizados para auditar en esta serie.</p>
          ) : (
            <div className="planner-pills-list">
              {qaPills.map((job) => {
                const ok = job.qa_status === 'passed';
                const slotTag = SERIES_BY_ID[resolveSeriesId(job)]?.shortSlot || '9 AM';
                const statusLabel = ok
                  ? job.qa_metrics?.motionDiff != null
                    ? `OK · Δ${job.qa_metrics.motionDiff}`
                    : 'QA OK'
                  : 'Bloqueado QA';
                return (
                  <button
                    key={job.id}
                    type="button"
                    className={`planner-pill tone-${ok ? 'working' : 'error'}`}
                    onClick={() => {
                      if (ok && job.video_url) {
                        setPublisherJobId(job.id);
                        setSelectedId('publicador');
                      } else if (job.qa_errors?.[0]) {
                        setToast(job.qa_errors[0]);
                      }
                    }}
                  >
                    <span className="planner-pill-left">
                      <span className="planner-slot-tag">{slotTag}</span>
                      <span className="planner-pill-title">{job.topic}</span>
                    </span>
                    <span className="planner-pill-status">{statusLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="inspector-actions">
            <button type="button" className="btn btn-sm" onClick={() => setSelectedId('visual')}>
              Ver Productor
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelectedId('publicador')}>
              <Video size={13} /> Ir a Publicador
            </button>
          </div>
        </div>
      )}

      {/* Publicador: 100% TikTok (vista previa + CopyKit TikTok + aprobar) */}
      {selectedMember && selectedMember.id === 'publicador' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label="Publicador TikTok">
          <div className="sheet-grabber" />
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 9, height: 9 }} />
              <div>
                <strong>Publicador · TikTok</strong>
                <span>Revisión final · 9am / 7pm VE</span>
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className={`inspector-state-pill state-${selectedState}`}>
                {agentStateLabel[selectedState]}
              </span>
              <button type="button" className="inspector-close" onClick={() => setSelectedId(null)} aria-label="Cerrar tarjeta">
                <X size={14} />
              </button>
            </div>
          </div>

          {publisherJobs.length > 1 && (
            <div className="pub-selector-pills">
              {publisherJobs.map((j) => {
                const sInfo = SERIES_BY_ID[resolveSeriesId(j)];
                return (
                  <button
                    key={j.id}
                    type="button"
                    className={`pub-sel-pill ${activePublisherJob?.id === j.id ? 'active' : ''}`}
                    onClick={() => setPublisherJobId(j.id)}
                  >
                    {sInfo.shortSlot} · {j.topic.replace(/^Ep\s*\d+\s*·\s*/i, '').slice(0, 14)}
                  </button>
                );
              })}
            </div>
          )}

          {toast && (
            <div className="guionista-active-banner" style={{ marginBottom: 8 }}>
              {toast}
            </div>
          )}

          {activePublisherJob ? (() => {
            const jobSeries = SERIES_BY_ID[resolveSeriesId(activePublisherJob)];
            return (
              <div className="inspector-job-box">
                <div className="inspector-job-head">
                  <span className={`badge series-${jobSeries.id}`}>
                    {jobSeries.slot} · {jobSeries.name}
                  </span>
                  <span className="qa-chip ok">
                    {activePublisherJob.qa_metrics?.visualQaPassed ? 'QA Visual OK' : 'QA OK'}
                  </span>
                </div>
                <p className="inspector-job-title">{activePublisherJob.topic}</p>
                {activePublisherJob.hook && <p className="inspector-job-hook">{activePublisherJob.hook}</p>}
                {activePublisherJob.qa_metrics && (
                  <div className="qa-meta-row" style={{ marginBottom: 0 }}>
                    {activePublisherJob.qa_metrics.width && (
                      <span className="qa-chip">{activePublisherJob.qa_metrics.width}×{activePublisherJob.qa_metrics.height}</span>
                    )}
                    {activePublisherJob.qa_metrics.duration && (
                      <span className="qa-chip">{activePublisherJob.qa_metrics.duration}s</span>
                    )}
                    {activePublisherJob.qa_metrics.meanVolumeDb != null && (
                      <span className="qa-chip">{activePublisherJob.qa_metrics.meanVolumeDb} dB</span>
                    )}
                  </div>
                )}
                {activePublisherJob.video_url && (
                  <SmartVideo url={activePublisherJob.video_url} className="inspector-job-video" compact />
                )}
                <CopyKit job={activePublisherJob} onCopied={setToast} />
              </div>
            );
          })() : (
            <p className="inspector-task">
              No hay videos terminados todavía para TikTok en esta serie.
            </p>
          )}

          <div className="inspector-actions">
            {activePublisherJob?.video_url && (
              <a className="btn btn-sm" href={activePublisherJob.video_url} target="_blank" rel="noreferrer">
                <ExternalLink size={12} /> MP4
              </a>
            )}
            {(activePublisherJob?.cover_url || MARKETING_FALLBACKS[activePublisherJob?.episode_id]?.cover_url) && (
              <a
                className="btn btn-sm"
                href={activePublisherJob?.cover_url || MARKETING_FALLBACKS[activePublisherJob?.episode_id]?.cover_url}
                target="_blank"
                rel="noreferrer"
              >
                <ImageIcon size={12} /> Portada
              </a>
            )}
            {activePublisherJob?.status === 'waiting_approval' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleApprove(activePublisherJob)}
              >
                <Check size={13} /> Aprobar TikTok
              </button>
            )}
            {activePublisherJob?.status === 'approved' && (
              <span className="qa-chip ok" style={{ flex: 1, textAlign: 'center', padding: '8px 10px' }}>
                ✓ {uploadScheduleMap[activePublisherJob.id]?.label || 'Programado para TikTok'}
              </span>
            )}
            {activePublisherJob && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ width: 36, minHeight: 34 }}
                onClick={() => handleDiscard(activePublisherJob)}
                aria-label="Descartar"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Acceso rápido inferior a videos listos */}
      {pendingCount > 0 && !drawerOpen && (
        <button
          type="button"
          className="bottom-quick-pill"
          onClick={() => {
            setTab('queue');
            setVideosFilter('ready');
            setDrawerOpen(true);
          }}
        >
          <Video size={15} />
          <span>{pendingCount === 1 ? '1 video listo' : `${pendingCount} videos listos`}</span>
        </button>
      )}

      {/* Menú lateral Apple Dark Mode */}
      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <div>
                <h2>Pulso HQ</h2>
                <div className="drawer-head-sub">Estudio TikTok · 9am / 7pm</div>
              </div>
              <button
                type="button"
                className="inspector-close"
                style={{ width: 32, height: 32 }}
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar menú"
              >
                <X size={16} />
              </button>
            </div>

            {isFirebaseEnabled && authReady && (
              <div className="drawer-account">
                {user ? (
                  <>
                    <div className="drawer-account-info">
                      {user.photoURL && <img src={user.photoURL} alt={user.displayName || 'Cuenta'} />}
                      <span>{user.email}</span>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={handleSignOut}>
                      <LogOut size={12} /> Salir
                    </button>
                  </>
                ) : (
                  <>
                    <span style={{ color: 'var(--text-secondary)' }}>Modo vista previa</span>
                    <button type="button" className="btn btn-sm btn-primary" style={{ flex: 'none' }} onClick={handleSignIn} disabled={authBusy}>
                      <LogIn size={12} /> {authBusy ? '...' : 'Entrar'}
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="tabs">
              <button className={`tab-btn ${tab === 'queue' ? 'active' : ''}`} onClick={() => setTab('queue')}>
                Videos
                {pendingCount > 0 && <span className="tab-count">{pendingCount}</span>}
              </button>
              <button className={`tab-btn ${tab === 'team' ? 'active' : ''}`} onClick={() => setTab('team')}>
                Equipo
              </button>
              <button className={`tab-btn ${tab === 'logs' ? 'active' : ''}`} onClick={() => setTab('logs')}>
                Logs
              </button>
            </div>

            <div className="drawer-body">
              {toast && (
                <div className="inline-toast">
                  <span>{toast}</span>
                  <button type="button" onClick={() => setToast(null)} aria-label="Cerrar">
                    <X size={14} />
                  </button>
                </div>
              )}

              {tab === 'queue' && (
                <>
                  <div className="drawer-series-pills">
                    <button
                      type="button"
                      className={`drawer-series-pill ${activeSeries === 'all' ? 'active' : ''}`}
                      onClick={() => handleChangeSeries('all')}
                    >
                      Todas
                    </button>
                    {TIKTOK_SERIES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`drawer-series-pill ${activeSeries === s.id ? 'active' : ''}`}
                        onClick={() => handleChangeSeries(s.id)}
                      >
                        {s.shortSlot} · {s.shortName}
                      </button>
                    ))}
                  </div>

                  <div className="videos-subfilter" role="tablist" aria-label="Filtrar videos">
                    <button
                      type="button"
                      className={`videos-sub-btn ${videosFilter === 'ready' ? 'active' : ''}`}
                      onClick={() => setVideosFilter('ready')}
                    >
                      Listos ({readyVideos.length})
                    </button>
                    <button
                      type="button"
                      className={`videos-sub-btn ${videosFilter === 'in_progress' ? 'active' : ''}`}
                      onClick={() => setVideosFilter('in_progress')}
                    >
                      En proceso ({inProgressItems.length})
                    </button>
                    <button
                      type="button"
                      className={`videos-sub-btn ${videosFilter === 'published' ? 'active' : ''}`}
                      onClick={() => setVideosFilter('published')}
                    >
                      Subidos ({publishedVideos.length})
                    </button>
                  </div>

                  {videosFilter === 'in_progress' ? (
                    inProgressItems.length === 0 ? (
                      <div className="empty-state">No hay videos en cola ni guiones pendientes para esta serie.</div>
                    ) : (
                      inProgressItems.map((item) => {
                        const sInfo = SERIES_BY_ID[item.seriesId] || SERIES_BY_ID.pulso_demo;
                        return (
                          <div className="job-item" key={item.key}>
                            <div className="job-top">
                              <span className={`badge series-${sInfo.id}`}>
                                {sInfo.slot} · {sInfo.shortName}
                              </span>
                              <span className={`badge ${item.tone === 'error' ? 'error' : 'rendering'}`}>
                                {item.statusText}
                              </span>
                            </div>
                            <p className="job-title">{item.label}</p>
                            {item.hook && <p className="job-hook">{item.hook}</p>}
                            <div className="job-actions">
                              {item.kind === 'idea' ? (
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() => {
                                    setDrawerOpen(false);
                                    setGuionistaSeries(sInfo.id);
                                    setExpandedIdeaId(item.epId);
                                    setSelectedId('guionista');
                                  }}
                                >
                                  Ver guion en Guionista
                                </button>
                              ) : (
                                <>
                                  {item.job?.qa_errors?.[0] && (
                                    <span style={{ fontSize: 11, color: '#ff453a', flex: 1 }}>
                                      {item.job.qa_errors[0]}
                                    </span>
                                  )}
                                  <button className="btn btn-danger" onClick={() => handleDiscard(item.job)} aria-label="Descartar">
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )
                  ) : visibleJobs.length === 0 ? (
                    <div className="empty-state">
                      {videosFilter === 'published'
                        ? 'Aún no hay videos publicados en TikTok.'
                        : 'Solo aparecen aquí videos terminados y aprobados por QA Visual.'}
                    </div>
                  ) : (
                    visibleJobs.map((job) => {
                      const sInfo = SERIES_BY_ID[resolveSeriesId(job)] || SERIES_BY_ID.pulso_demo;
                      const isExpanded = Boolean(expandedVideoIds[job.id]);
                      const durText = job.qa_metrics?.duration || job.duration_seconds;
                      const sched = uploadScheduleMap[job.id];
                      return (
                        <div className={`video-pill-card ${isExpanded ? 'is-expanded' : ''}`} key={job.id}>
                          <button
                            type="button"
                            className="video-pill-head"
                            onClick={() => toggleVideoCard(job.id)}
                            aria-expanded={isExpanded}
                          >
                            <div className="video-pill-main">
                              <div className="video-pill-tags">
                                <span className={`badge series-${sInfo.id}`}>
                                  {sInfo.shortSlot} · {sInfo.shortName}
                                </span>
                                <span className={`badge ${job.status}`}>
                                  {STATUS_LABEL[job.status] || job.status}
                                </span>
                                {durText && <span className="video-pill-dur">{durText}s</span>}
                              </div>
                              <span className="video-pill-title">{job.topic}</span>
                              {sched && (
                                <span className="video-pill-schedule">
                                  📅 {sched.label}
                                </span>
                              )}
                            </div>
                            <span className={`video-pill-toggle ${isExpanded ? 'open' : ''}`}>
                              <span>{isExpanded ? 'Ocultar' : 'Ver'}</span>
                              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="video-pill-body">
                              {job.hook && <p className="job-hook">{job.hook}</p>}
                              {job.qa_metrics && (
                                <div className="qa-meta-row">
                                  <span className="qa-chip ok">
                                    {job.qa_metrics.visualQaPassed ? 'QA Visual OK' : 'QA OK'}
                                  </span>
                                  {job.qa_metrics.width && (
                                    <span className="qa-chip">{job.qa_metrics.width}×{job.qa_metrics.height}</span>
                                  )}
                                  {job.qa_metrics.duration && (
                                    <span className="qa-chip">{job.qa_metrics.duration}s</span>
                                  )}
                                  {job.qa_metrics.sizeMb && (
                                    <span className="qa-chip">{job.qa_metrics.sizeMb} MB</span>
                                  )}
                                </div>
                              )}
                              {job.video_url && <SmartVideo url={job.video_url} className="job-video" />}
                              <CopyKit job={job} onCopied={setToast} />
                              <div className="job-actions" style={{ marginTop: 10 }}>
                                {job.video_url && (
                                  <a className="btn btn-sm" href={job.video_url} target="_blank" rel="noreferrer">
                                    <ExternalLink size={12} /> MP4
                                  </a>
                                )}
                                {(job.cover_url || MARKETING_FALLBACKS[job.episode_id]?.cover_url) && (
                                  <a
                                    className="btn btn-sm"
                                    href={job.cover_url || MARKETING_FALLBACKS[job.episode_id]?.cover_url}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    <ImageIcon size={12} /> Portada
                                  </a>
                                )}
                                {job.status === 'waiting_approval' && (
                                  <button className="btn btn-primary" onClick={() => handleApprove(job)}>
                                    <Check size={14} /> Aprobar TikTok
                                  </button>
                                )}
                                {job.status === 'approved' && (
                                  <span className="qa-chip ok" style={{ flex: 1, textAlign: 'center', padding: '8px 10px' }}>
                                    ✓ {sched ? sched.label : `Programado ${sInfo.slot}`}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() => toggleVideoCard(job.id)}
                                  aria-label="Ocultar video"
                                >
                                  <ChevronUp size={13} /> Ocultar
                                </button>
                                <button className="btn btn-danger" onClick={() => handleDiscard(job)} aria-label="Descartar">
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}

                  {videosFilter === 'ready' && inProgressItems.length > 0 && (
                    <button
                      type="button"
                      className="videos-hidden-note"
                      onClick={() => setVideosFilter('in_progress')}
                    >
                      Ver {inProgressItems.length} en proceso / con guion listo →
                    </button>
                  )}
                </>
              )}

              {tab === 'team' &&
                TEAM_DIRECTORY.map((member, idx) => {
                  const live = agents.find((a) => a.id === member.id);
                  return (
                    <div className="team-card" key={member.id}>
                      <div className="team-card-head">
                        <strong>{idx + 1}. {member.name}</strong>
                        <span className="team-role">{member.role}</span>
                      </div>
                      <p className="team-desc">
                        {live?.current_task ? `Ahora: ${live.current_task} — ` : ''}
                        {member.does}
                      </p>
                      <div className="subagent-grid">
                        {member.subtasks.map((st) => (
                          <span key={st.label} className={`subagent-tag ${st.active ? 'active' : ''}`}>
                            {st.active ? '● ' : '○ '}{st.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}

              {tab === 'logs' &&
                logs.map((log) => (
                  <div className={`log-row ${log.level || 'info'}`} key={log.id}>
                    <div className="log-meta">
                      <span>{log.agent_id}</span>
                      <span>
                        {new Date(log.created_at).toLocaleTimeString('es-VE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div>{log.message}</div>
                  </div>
                ))}
            </div>
          </aside>
        </div>
      )}

      {/* Modal Nuevo Video orientado a las 3 Series TikTok */}
      {sheetOpen && (
        <div className="sheet-backdrop" onClick={() => setSheetOpen(false)}>
          <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateJob}>
            <div className="sheet-grabber" />
            <div className="sheet-head">
              <h2>Nuevo video TikTok</h2>
              <button
                type="button"
                className="inspector-close"
                style={{ width: 32, height: 32 }}
                onClick={() => setSheetOpen(false)}
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="field">
              <label>Elige la serie y horario (hora VE)</label>
              <div className="series-picker-grid">
                {TIKTOK_SERIES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`series-picker-card ${newSeries === s.id ? 'active' : ''}`}
                    onClick={() => handleSelectNewSeries(s.id)}
                  >
                    <span className="series-picker-time">{s.slot}</span>
                    <span className="series-picker-title">{s.shortName}</span>
                    <span className="series-picker-sub">{s.format.split(' · ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="episode">
                {newSeries === 'pulso_demo'
                  ? 'Área de Pulso-POS'
                  : newSeries === 'pulso_ad'
                  ? 'Plantilla de anuncio'
                  : 'Episodio de Sitcom Dev × Gemini'}
              </label>
              <select
                id="episode"
                value={newEpisode}
                onChange={(e) => setNewEpisode(e.target.value)}
              >
                {getCatalogForSeries(newSeries).items.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    #{String(ep.number).padStart(2, '0')} · {ep.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="topic">Tema o variación personalizada (opcional)</label>
              <input
                id="topic"
                placeholder={
                  newSeries === 'pulso_demo'
                    ? 'Ej: Cómo cobrar un fiado vencido en 5 segundos'
                    : newSeries === 'pulso_ad'
                    ? 'Ej: Anuncio corto de Tasa BCV automática'
                    : 'Ej: Ep 02 · Gemini explica por qué falló el deploy el viernes'
                }
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
              />
            </div>

            <button className="btn btn-primary" style={{ width: '100%' }} type="submit">
              <RefreshCw size={14} /> Enviar al Planificador ({SERIES_BY_ID[newSeries]?.slot})
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
