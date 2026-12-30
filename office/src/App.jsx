import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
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
import { IDEAS_CATALOG, IDEA_MODULES } from './ideasCatalog.js';
import {
  auth,
  db,
  finishRedirectSignIn,
  isFirebaseEnabled,
  signInWithGoogle,
  signOutUser,
} from './firebaseClient.js';

const ACTIVE_AGENT_IDS = ['director', 'guionista', 'visual', 'qa', 'publicador'];

const DEMO_AGENTS = [
  { id: 'director', name: 'Planificador', role: 'Plan y Catálogo', status: 'idle', current_task: 'En pausa · 24 episodios listos', progress: 100 },
  { id: 'guionista', name: 'Guionista', role: 'Guiones Gemini 4', status: 'working', current_task: 'Escribiendo hook y transiciones del Ep #02', progress: 78 },
  { id: 'visual', name: 'Productor', role: 'HyperFrames + Alex', status: 'waiting_approval', current_task: 'Ep #01 listo para revisar y aprobar', progress: 100 },
  { id: 'qa', name: 'QA', role: 'Calidad y Corrector', status: 'idle', current_task: 'En pausa · Último QA OK (1080×1920, -23 dB)', progress: 100 },
  { id: 'publicador', name: 'Publicador', role: 'Multi-Red', status: 'idle', current_task: 'En pausa · Esperando aprobación', progress: 0 },
];

// En vista previa muestra el último render real (se actualiza tras cada piloto verificado)
const LATEST_REAL_VIDEO =
  'https://github.com/leomc0208/pulso-content-studio/releases/download/render-Q5CDAVu3mAEkEuKPFbxc/render-Q5CDAVu3mAEkEuKPFbxc.mp4';

const DEMO_JOBS = [
  {
    id: 'preview-real-voice',
    pillar: 'pulso',
    episode_id: 'abono-parcial',
    topic: 'Ep 01 · Cómo registrar un abono parcial',
    hook: '¿Un cliente te pagó solo parte del fiado? Así lo anotas en 4 segundos.',
    video_url: LATEST_REAL_VIDEO,
    status: 'waiting_approval',
    qa_status: 'passed',
    qa_metrics: { width: 1080, height: 1920, duration: 33.2, sizeMb: 9.6, meanVolumeDb: -23, visualQaPassed: true },
    has_voice: true,
    voice: 'es-VE-SebastianNeural',
    duration_seconds: 33.2,
    created_at: new Date().toISOString(),
  },
];

const DEMO_LOGS = [
  { id: 1, agent_id: 'qa', level: 'success', message: 'QA Visual activo: verifica frames RGB, movimiento real, 1080×1920 y audio no mudo', created_at: new Date().toISOString() },
  { id: 2, agent_id: 'visual', level: 'success', message: 'Demo híbrida en vivo + voz Sebastián VE (es-VE-SebastianNeural) + karaoke + SFX listos', created_at: new Date().toISOString() },
];

const EPISODE_OPTIONS = [
  { id: 'abono-parcial', label: '#01 Cómo registrar un abono parcial (Video en vivo)' },
  { id: 'nuevo-cliente', label: '#02 Cómo agregar un cliente nuevo (Guion listo)' },
  { id: 'recordatorios-whatsapp', label: '#03 Recordatorios por WhatsApp (Guion listo)' },
  { id: 'liquidar-deuda', label: '#04 Cómo liquidar una deuda total (Guion listo)' },
  { id: 'historial-abonos', label: '#05 Ver historial de abonos (Guion listo)' },
];

const TEAM_DIRECTORY = [
  {
    id: 'director',
    name: 'Planificador',
    role: 'Plan y Catálogo',
    does: 'Decide cuántos y qué videos salen hoy del catálogo real de 26 funcionalidades de Pulso-POS.',
    subtasks: [
      { label: 'Catálogo 26 episodios', active: true },
      { label: 'Cron diario VE', active: true },
      { label: 'Priorizar capturas', active: true },
    ],
  },
  {
    id: 'guionista',
    name: 'Guionista',
    role: 'Gemini 4 Helium',
    does: 'El agente clave: crea hooks agresivos, transiciones fluidas sin solapamiento y copies por red.',
    subtasks: [
      { label: 'Gemini 4 Helium', active: true },
      { label: 'Anti-solapamiento', active: true },
      { label: 'Copies YT/IG/TT', active: true },
    ],
  },
  {
    id: 'visual',
    name: 'Productor',
    role: 'Video en Vivo',
    does: 'Combina la grabación real de Pulso-POS dentro de un iPhone 3D con callouts, karaoke, SFX y voz Sebastián VE.',
    subtasks: [
      { label: 'Grabación real 9:16', active: true },
      { label: 'Voz Sebastián VE', active: true },
      { label: 'Karaoke + SFX', active: true },
    ],
  },
  {
    id: 'qa',
    name: 'QA',
    role: 'Visual + Audio',
    does: 'Revisa cada frame real dentro del iPhone (detecta recorte gris o pantallas congeladas), 1080×1920 y audio.',
    subtasks: [
      { label: 'Inspección RGB', active: true },
      { label: 'Detector movimiento', active: true },
      { label: 'Auto-reintento x1', active: true },
    ],
  },
  {
    id: 'publicador',
    name: 'Publicador',
    role: 'Multi-Red',
    does: 'Sube el video aprobado a YouTube Shorts, Instagram Reels, borrador TikTok y limpia el Release temporal.',
    subtasks: [
      { label: 'YouTube API v3', active: true },
      { label: 'IG Graph API', active: true },
      { label: 'TikTok Inbox', active: true },
      { label: 'Auto-limpieza MP4', active: true },
    ],
  },
];

const STATUS_LABEL = {
  queued: 'En cola',
  scripting: 'Guionizando',
  rendering: 'Renderizando',
  waiting_approval: 'Listo · Por aprobar',
  approved: 'Aprobado',
  publishing: 'Publicando',
  published: 'Publicado',
  error: 'Error QA',
};

function getAgentCurrentJob(agentId, jobs = []) {
  const active = jobs.filter((j) => j.status !== 'discarded');
  if (agentId === 'director') {
    return active.find((j) => j.status === 'queued') || active.find((j) => j.status === 'scripting') || active[0] || null;
  }
  if (agentId === 'visual') {
    return (
      active.find((j) => j.status === 'rendering') ||
      active.find((j) => j.status === 'waiting_approval' && j.video_url && j.qa_status === 'passed') ||
      active.find((j) => j.video_url && j.qa_status !== 'failed') ||
      null
    );
  }
  if (agentId === 'qa') {
    return (
      active.find((j) => j.qa_status === 'failed') ||
      active.find((j) => j.qa_metrics) ||
      active.find((j) => j.video_url) ||
      null
    );
  }
  if (agentId === 'publicador') {
    return (
      active.find((j) => j.status === 'approved' || j.status === 'publishing') ||
      active.find((j) => j.status === 'waiting_approval' && j.video_url && j.qa_status === 'passed') ||
      active.find((j) => j.status === 'published') ||
      null
    );
  }
  return null;
}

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

const MARKETING_FALLBACKS = {
  'abono-parcial': {
    cover_title: 'ABONO EN 4 SEG',
    caption_tiktok: 'Cómo registrar un abono parcial con Pago Móvil y tasa BCV en segundos. 💸\nCalcula bolívares exactos, guarda el saldo y suma directo a Caja sin calculadora.\nComenta PULSO si quieres probarlo o entra a PulsoPOS.web.app.',
    caption_instagram: 'Control de fiados en Venezuela: registra abonos parciales con Pago Móvil y tasa BCV automática.\nBaja Por Cobrar, suma en Caja y manda el comprobante por WhatsApp en 1 toque.\n\nPruébalo en PulsoPOS.web.app (link en perfil).',
    caption_youtube: 'Cómo registrar un abono parcial con Pago Móvil y tasa BCV | Pulso-POS #Shorts',
    hashtags: ['#PulsoPOS', '#PagoMovil', '#TasaBCV', '#NegociosVenezuela', '#PuntoDeVenta'],
  },
  'nuevo-cliente': {
    cover_title: 'CLIENTES EN ORDEN',
    caption_tiktok: 'Control de fiados en Venezuela: registra tus clientes con WhatsApp y cédula en segundos. 📇\nOlvídate de hojas sueltas o números perdidos.\nComenta PULSO o pruébalo gratis en PulsoPOS.web.app. ¿Dónde anotas tus clientes hoy?',
    caption_instagram: 'Deja de perder teléfonos y cuentas en cuadernos. Crea la ficha de cada cliente con WhatsApp (+58) y cédula lista para cobrar.\n\nPruébalo en PulsoPOS.web.app (link en perfil).',
    caption_youtube: 'Cómo organizar tus clientes y fiados en tu celular | Pulso-POS #Shorts',
    hashtags: ['#PulsoPOS', '#ControlDeFiados', '#SistemaDeVentas', '#NegociosVenezuela', '#BodegasVenezuela'],
  },
  'recordatorios-whatsapp': {
    cover_title: 'COBRA POR WHATSAPP',
    caption_tiktok: 'Cobranza por WhatsApp para bodegas y comercios en Venezuela: manda el aviso en 1 toque. 📲\nFiltra quién venció o vence hoy y envía el mensaje listo sin pena.\nComenta PULSO o entra a PulsoPOS.web.app.',
    caption_instagram: '¿Te cuesta escribirle uno por uno a los clientes con deudas vencidas? Pulso filtra vencidos y te redacta el mensaje de WhatsApp en 1 segundo.\n\nPruébalo en PulsoPOS.web.app.',
    caption_youtube: 'Cómo cobrar deudas vencidas por WhatsApp en 1 toque | Pulso-POS #Shorts',
    hashtags: ['#PulsoPOS', '#Cobranza', '#WhatsAppBusiness', '#NegociosVenezuela', '#ComerciosVenezuela'],
  },
  'liquidar-deuda': {
    cover_title: 'LIQUIDA EN 1 TOQUE',
    caption_tiktok: 'Control de fiados: liquida una deuda completa en 1 toque y cuadra tu Caja al instante. ✅\nEl cliente pasa a Al Día y el monto suma directo en Cobrado Hoy.\nComenta PULSO o pruébalo en PulsoPOS.web.app.',
    caption_instagram: 'Cuando un cliente salda todo, liquida su cuenta en 1 toque: baja Por Cobrar y suma directo en tu caja del día.\n\nPruébalo en PulsoPOS.web.app.',
    caption_youtube: 'Cómo liquidar una deuda completa en 1 toque | Pulso-POS #Shorts',
    hashtags: ['#PulsoPOS', '#ControlDeFiados', '#Cobranza', '#NegociosVenezuela', '#PuntoDeVenta'],
  },
  'historial-abonos': {
    cover_title: 'HISTORIAL DE FIADOS',
    caption_tiktok: 'Control de fiados en Venezuela: mira cada abono de un cliente sin buscar en cuadernos. 📒❌\nTotal abonado, fecha y saldo pendiente exacto al instante.\nPruébalo en PulsoPOS.web.app. ¿Todavía anotas en cuaderno o Excel? Te leo 👇',
    caption_instagram: 'Evita malentendidos con tus clientes: muestra cada abono con fecha, monto y saldo pendiente exacto desde tu celular.\n\nPruébalo en PulsoPOS.web.app (link en perfil).',
    caption_youtube: 'Cómo ver el historial de abonos de un cliente | Pulso-POS #Shorts',
    hashtags: ['#PulsoPOS', '#ControlDeFiados', '#Cobranza', '#NegociosVenezuela', '#BodegasVenezuela'],
  },
  'filtros-cobranza': {
    cover_title: 'QUIÉN TE DEBE HOY',
    caption_tiktok: 'Sistema de cobranza para comercios: mira en segundos quién venció y quién vence hoy. 🎯\nEmpieza tu día cobrando primero lo urgente sin revisar listas eternas.\nComenta PULSO o entra a PulsoPOS.web.app.',
    caption_instagram: 'Abre Cobranza y filtra con un toque: Todos, Vencen Hoy, Vencidos o Sin Deuda. Prioriza tu caja en segundos.\n\nPruébalo en PulsoPOS.web.app.',
    caption_youtube: 'Cómo priorizar cobros vencidos vs. vencen hoy | Pulso-POS #Shorts',
    hashtags: ['#PulsoPOS', '#Cobranza', '#ControlDeFiados', '#NegociosVenezuela', '#EmprendedoresVenezuela'],
  },
};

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
  const [net, setNet] = useState('tiktok');
  const [copied, setCopied] = useState(false);

  if (!job) return null;
  const fb = MARKETING_FALLBACKS[job.episode_id] || null;
  const hasNewSeo = Boolean(job.cover_title);

  const coverTitle = job.cover_title || fb?.cover_title || '';
  const tagsRaw = hasNewSeo && Array.isArray(job.hashtags) && job.hashtags.length
    ? job.hashtags
    : (fb?.hashtags || job.hashtags || ['#PulsoPOS', '#ControlDeFiados', '#NegociosVenezuela', '#PuntoDeVenta']);
  const tagsText = tagsRaw.slice(0, 5).join(' ');

  const rawCaption =
    net === 'tiktok'
      ? (hasNewSeo && job.caption_tiktok ? job.caption_tiktok : fb?.caption_tiktok || job.caption_tiktok)
      : net === 'instagram'
        ? (hasNewSeo && job.caption_instagram ? job.caption_instagram : fb?.caption_instagram || job.caption_instagram)
        : (hasNewSeo && job.caption_youtube ? job.caption_youtube : fb?.caption_youtube || job.caption_youtube);

  const captionBody = rawCaption || `${job.topic || 'Pulso-POS'}\nPruébalo en PulsoPOS.web.app`;
  const fullText = net === 'youtube' ? captionBody : `${captionBody}\n\n${tagsText}`;

  const handleCopy = async () => {
    const ok = await copyTextSafe(fullText);
    if (ok) {
      setCopied(true);
      onCopied?.(`Copy de ${net === 'tiktok' ? 'TikTok' : net === 'instagram' ? 'Instagram' : 'YouTube'} copiado ✓`);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="copy-kit">
      <div className="copy-kit-head">
        <div className="copy-net-pills">
          {[
            { id: 'tiktok', label: 'TikTok' },
            { id: 'instagram', label: 'IG' },
            { id: 'youtube', label: 'YT' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`copy-net-pill ${net === item.id ? 'active' : ''}`}
              onClick={() => setNet(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`copy-btn ${copied ? 'done' : ''}`}
          onClick={handleCopy}
        >
          {copied ? <Check size={11} /> : <Copy size={11} />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      {coverTitle && (
        <div className="copy-cover-row">
          <span>Portada sugerida:</span>
          <strong>{coverTitle}</strong>
        </div>
      )}
      <p className="copy-preview">{fullText}</p>
    </div>
  );
}

function buildPlannerPills(jobs = [], ideasMap = {}) {
  const activeJobs = jobs.filter((j) => j.status !== 'discarded');
  const items = [];
  const usedEpisodes = new Set();

  // 1) Episodios del catálogo con guion listo, en cola o escribiéndose
  const ideaEntries = Object.values(ideasMap || {})
    .filter((it) => it && ['script_ready', 'scripting', 'queued_script'].includes(it.status))
    .map((it) => {
      const cat = IDEAS_CATALOG.find((c) => c.id === (it.episode_id || it.id));
      return {
        ...it,
        epId: it.episode_id || it.id,
        number: cat?.number ?? 99,
        title: cat?.title || it.title || it.id,
        hook: it.script?.hook || '',
      };
    })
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

    if (matchingReady) {
      items.push({
        key: `ep-${idea.epId}`,
        kind: 'job',
        job: matchingReady,
        epId: idea.epId,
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
        label: `#${String(idea.number).padStart(2, '0')} ${idea.title}`,
        statusText: 'Guion · Falta grabar',
        tone: 'cyan',
        hook: idea.hook,
        isReady: false,
      });
    }
  }

  // 2) Jobs reales que no estén ya cubiertos arriba (excluye duplicados y publicados)
  const inProgressJobs = activeJobs.filter(
    (j) =>
      ['queued', 'scripting', 'rendering', 'approved', 'publishing', 'error'].includes(j.status) &&
      (!j.episode_id || !usedEpisodes.has(j.episode_id))
  );
  for (const job of inProgressJobs) {
    items.push({
      key: `job-${job.id}`,
      kind: 'job',
      job,
      epId: job.episode_id,
      label: job.topic,
      statusText: STATUS_LABEL[job.status] || job.status,
      tone: job.status === 'error' || job.qa_status === 'failed' ? 'error' : 'working',
      hook: job.hook || '',
      isReady: false,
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

  const [selectedId, setSelectedId] = useState(null);
  const [publisherJobId, setPublisherJobId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState('queue'); // queue | team | logs
  const [videosFilter, setVideosFilter] = useState('ready'); // ready | published
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newPillar, setNewPillar] = useState('pulso');
  const [newEpisode, setNewEpisode] = useState('abono-parcial');
  const [newTopic, setNewTopic] = useState('');
  const [isLiveSynced, setIsLiveSynced] = useState(false);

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
      query(collection(db, 'jobs'), orderBy('created_at', 'desc'), limit(20)),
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
    if (canWriteLive) {
      try {
        await updateDoc(doc(db, 'jobs', job.id), {
          status: 'approved',
          updated_at: new Date().toISOString(),
        });
        setToast(`Aprobado: "${job.topic}" → en cola del Publicador (9am / 2pm / 7pm VE).`);
        setPublisherJobId(job.id);
      } catch (err) {
        setToast(err?.message || 'No se pudo aprobar el video.');
      }
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: 'approved' } : j)));
    setToast(`Aprobado: "${job.topic}" → en cola del Publicador.`);
  };

  const handleDiscard = async (job) => {
    if (canWriteLive) {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'discarded',
        updated_at: new Date().toISOString(),
      });
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: 'discarded' } : j)));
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

    const nextDoc = isQueued || isReady
      ? {
          episode_id: idea.id,
          title: idea.title,
          module: idea.module,
          approved: false,
          status: 'idle',
          order: null,
          updated_at: now,
        }
      : {
          episode_id: idea.id,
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
    const chosenEpisode = newPillar === 'pulso' ? newEpisode : '';
    const epObj = EPISODE_OPTIONS.find((ep) => ep.id === chosenEpisode);
    const topic =
      newTopic.trim() ||
      (epObj ? epObj.label.replace(/\s*\(.*\)$/, '') : newPillar === 'pulso' ? 'Tip rápido de Pulso-POS' : 'Avance Build in Public');

    if (canWriteLive) {
      const now = new Date().toISOString();
      await addDoc(collection(db, 'jobs'), {
        pillar: newPillar,
        episode_id: chosenEpisode || null,
        topic,
        hook: '',
        hashtags: [],
        status: 'queued',
        created_at: now,
        updated_at: now,
      });
    } else {
      setJobs((prev) => [
        {
          id: `demo-${Date.now()}`,
          pillar: newPillar,
          episode_id: chosenEpisode || null,
          topic,
          hook: `Nuevo guion sobre: ${topic}`,
          hashtags: ['#PulsoPOS'],
          status: 'waiting_approval',
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    setNewTopic('');
    setSheetOpen(false);
    setTab('queue');
    setDrawerOpen(true);
  };

  const activeJobs = jobs.filter((j) => j.status !== 'discarded');
  const readyRaw = activeJobs.filter(
    (j) => ['waiting_approval', 'approved', 'publishing'].includes(j.status) && Boolean(j.video_url) && j.qa_status === 'passed'
  );
  // Deduplicar por episode_id dejando solo el render verificado más reciente
  const seenEpisodes = new Set();
  const readyVideos = readyRaw.filter((j) => {
    if (!j.episode_id) return true;
    if (seenEpisodes.has(j.episode_id)) return false;
    seenEpisodes.add(j.episode_id);
    return true;
  });
  const pendingApprovalCount = readyVideos.filter((j) => j.status === 'waiting_approval').length;
  const publishedVideos = activeJobs.filter((j) => j.status === 'published');
  const plannerPills = buildPlannerPills(jobs, ideasMap);
  const inProgressItems = plannerPills.filter((it) => !it.isReady);

  // Listas específicas por etapa (solo pastillas, sin video fuera de Publicador)
  const productorPills = plannerPills.filter(
    (it) => it.statusText === 'Renderizando' || it.statusText === 'Guion · Falta grabar' || it.isReady || it.statusText === 'En cola'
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
  const selectedLogs = selectedId
    ? logs.filter((l) => l.agent_id === selectedId).slice(0, 2)
    : [];

  // Pantalla separada de carga / login: no muestra nada de la oficina ni videos antes de iniciar sesión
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
              Inicia sesión para entrar a tu oficina 3D y ver tus videos en vivo.
            </p>

            {toast && (
              <div className="inline-toast" style={{ marginBottom: 16, textAlign: 'left' }}>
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
              Si ves error de dominio autorizado, agrega <strong>leomc0208.github.io</strong> en Firebase → Authentication → Settings → Authorized domains.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      {/* Oficina 3D real interactiva (Three.js) con salas en verde/amarillo y notificaciones en vivo */}
      <Office3DStage
        agents={agents}
        jobs={jobs}
        ideasMap={ideasMap}
        selectedId={selectedId}
        onSelectAgent={handleSelectAgent}
      />

      {/* HUD flotante mínimo */}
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
          <span className="hud-title">Pulso HQ</span>
          <span className={`conn-dot ${connClass}`} />
        </button>

        <div className="hud-actions">
          <button
            type="button"
            className="hud-icon-btn hud-icon-primary"
            onClick={() => setSheetOpen(true)}
            aria-label="Nuevo video"
          >
            <Plus size={19} strokeWidth={2.6} />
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

      {/* Al pulsar Guionista: banner del guion actual + checklist compacta desplegable */}
      {selectedMember && selectedMember.id === 'guionista' && !drawerOpen && (() => {
        const queuedIdeas = Object.values(ideasMap)
          .filter((i) => i?.status === 'queued_script')
          .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
        const scriptingIdea = Object.values(ideasMap).find((i) => i?.status === 'scripting');
        const readyIdeas = Object.values(ideasMap).filter((i) => i?.status === 'script_ready');
        const queueCount = queuedIdeas.length;
        const readyCount = readyIdeas.length;
        const activeBanner = scriptingIdea || queuedIdeas[0] || null;

        return (
          <div className={`ideas-card state-${selectedState}`} role="dialog" aria-label="Lista de ideas del Guionista">
            <div className="inspector-head" style={{ marginBottom: 6 }}>
              <div className="inspector-title">
                <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 10, height: 10 }} />
                <div>
                  <strong>Guionista · Ideas</strong>
                  <span>{queueCount} en cola · {readyCount} listos</span>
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

            {activeBanner && (
              <div className="guionista-active-banner">
                <strong>{scriptingIdea ? 'Escribiendo ahora:' : 'Siguiente en cola:'}</strong> {activeBanner.title}
              </div>
            )}

            <p className="ideas-sub">
              Marca el check en orden para redactar el guion (sin repetir otros videos). Toca una fila para ver/ocultar más detalle.
            </p>

            {ideasError && (
              <div className="inline-toast" style={{ marginBottom: 8 }}>
                <span>{ideasError}</span>
                <button type="button" onClick={() => setIdeasError(null)} aria-label="Cerrar">
                  <X size={13} />
                </button>
              </div>
            )}

            <div className="ideas-scroll">
              {IDEA_MODULES.map((mod) => {
                const modIdeas = IDEAS_CATALOG.filter((it) => it.module === mod);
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
                              <div className="idea-scope"><strong>Solo cubre:</strong> {idea.scope}</div>
                              <div className="idea-exclude"><strong>No explica:</strong> {idea.exclude}</div>
                              {state?.script?.hook && (
                                <div className="idea-script-box">
                                  <strong>Hook generado ({state.model_used || 'Gemini'}):</strong> {state.script.hook}
                                </div>
                              )}
                              {st === 'queued_script' && (
                                <div style={{ color: '#fde68a' }}>En cola #{orderNum} · Se redactará solo en orden.</div>
                              )}
                              {st === 'error' && state?.error && (
                                <div style={{ color: '#fca5a5' }}>Error: {state.error}</div>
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

      {/* Tarjeta al pulsar Planificador: lista en pastillas de todo lo que está en plan */}
      {selectedMember && selectedMember.id === 'director' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label={selectedMember.name}>
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 10, height: 10 }} />
              <div>
                <strong>{selectedMember.name}</strong>
                <span>{plannerPills.length} en plan · Catálogo 26</span>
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

          {plannerPills.length === 0 ? (
            <p className="inspector-task">
              No hay videos en plan todavía. Marca ideas en Guionista para armar la cola.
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
                  <span className="planner-pill-title">{pill.label}</span>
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
                setVideosFilter('in_progress');
                setDrawerOpen(true);
              }}
            >
              <Video size={13} /> En proceso ({inProgressItems.length})
            </button>
          </div>
        </div>
      )}

      {/* Tarjeta al pulsar Productor: lista en pastillas (SIN video) */}
      {selectedMember && selectedMember.id === 'visual' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label="Productor">
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 10, height: 10 }} />
              <div>
                <strong>Productor</strong>
                <span>{productorPills.length} en producción</span>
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
            <p className="inspector-task">Sin guiones listos todavía. Marca ideas en Guionista.</p>
          ) : (
            <div className="planner-pills-list">
              {productorPills.map((pill) => {
                const statusLabel = pill.isReady
                  ? 'Pasó a QA / Pub.'
                  : pill.statusText === 'Renderizando'
                  ? 'Renderizando…'
                  : 'Esperando grabación';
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
                    <span className="planner-pill-title">{pill.label}</span>
                    <span className="planner-pill-status">{statusLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="inspector-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSelectedId('qa')}
            >
              Ver QA
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setSelectedId('publicador')}
            >
              <Video size={13} /> Ir a Publicador
            </button>
          </div>
        </div>
      )}

      {/* Tarjeta al pulsar QA: lista en pastillas (SIN video) */}
      {selectedMember && selectedMember.id === 'qa' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label="QA">
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 10, height: 10 }} />
              <div>
                <strong>QA</strong>
                <span>{qaPills.length} auditado{qaPills.length === 1 ? '' : 's'}</span>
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
            <p className="inspector-task">Aún no hay videos renderizados para auditar.</p>
          ) : (
            <div className="planner-pills-list">
              {qaPills.map((job) => {
                const ok = job.qa_status === 'passed';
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
                    <span className="planner-pill-title">{job.topic}</span>
                    <span className="planner-pill-status">{statusLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="inspector-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSelectedId('visual')}
            >
              Ver Productor
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setSelectedId('publicador')}
            >
              <Video size={13} /> Ir a Publicador
            </button>
          </div>
        </div>
      )}

      {/* Tarjeta al pulsar Publicador: ÚNICO agente con vista previa de video para probar y aprobar */}
      {selectedMember && selectedMember.id === 'publicador' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label="Publicador">
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 10, height: 10 }} />
              <div>
                <strong>Publicador</strong>
                <span>Revisión final · YT / IG / TikTok</span>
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
              {publisherJobs.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  className={`pub-sel-pill ${activePublisherJob?.id === j.id ? 'active' : ''}`}
                  onClick={() => setPublisherJobId(j.id)}
                >
                  {j.topic.replace(/^Ep\s*\d+\s*·\s*/i, '').slice(0, 18)}
                </button>
              ))}
            </div>
          )}

          {toast && (
            <div className="guionista-active-banner" style={{ marginBottom: 8 }}>
              {toast}
            </div>
          )}

          {activePublisherJob ? (
            <div className="inspector-job-box">
              <div className="inspector-job-head">
                <span className={`badge ${activePublisherJob.status}`}>
                  {activePublisherJob.status === 'approved'
                    ? 'Aprobado · Turno 9am/2pm/7pm VE'
                    : STATUS_LABEL[activePublisherJob.status] || activePublisherJob.status}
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
          ) : (
            <p className="inspector-task">
              No hay videos terminados todavía para probar o publicar.
            </p>
          )}

          <div className="inspector-actions">
            {activePublisherJob?.video_url && (
              <a className="btn btn-sm" href={activePublisherJob.video_url} target="_blank" rel="noreferrer">
                <ExternalLink size={12} /> MP4
              </a>
            )}
            {activePublisherJob?.status === 'waiting_approval' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleApprove(activePublisherJob)}
              >
                <Check size={13} /> Aprobar
              </button>
            )}
            {activePublisherJob?.status === 'approved' && (
              <span className="qa-chip ok" style={{ flex: 1, textAlign: 'center', padding: '8px 10px' }}>
                ✓ Aprobado en cola
              </span>
            )}
            {activePublisherJob && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ width: 34, minHeight: 34 }}
                onClick={() => handleDiscard(activePublisherJob)}
                aria-label="Descartar"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Acceso rápido discreto para ver el video listo */}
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
          <Video size={14} />
          <span>{pendingCount === 1 ? 'Ver video listo' : `${pendingCount} videos listos`}</span>
        </button>
      )}

      {/* Menú lateral deslizante */}
      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>Pulso HQ</h2>
              <button
                type="button"
                className="hud-icon-btn"
                style={{ width: 34, height: 34 }}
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
                    <span style={{ color: 'var(--muted)' }}>Modo vista previa</span>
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
                      <div className="empty-state">No hay videos en cola ni con guion pendiente de grabar.</div>
                    ) : (
                      inProgressItems.map((item) => (
                        <div className="job-item" key={item.key}>
                          <div className="job-top">
                            <span className="badge pulso">
                              {item.kind === 'idea' ? 'guion' : (item.job?.pillar || 'pulso').replace(/_/g, ' ')}
                            </span>
                            <span className={`badge ${item.tone === 'error' ? 'error' : item.tone === 'cyan' ? 'script_ready' : item.tone === 'ready' ? 'queued_script' : 'rendering'}`}>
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
                                  setExpandedIdeaId(item.epId);
                                  setSelectedId('guionista');
                                }}
                              >
                                Ver guion en Guionista
                              </button>
                            ) : (
                              <>
                                {item.job?.qa_errors?.[0] && (
                                  <span style={{ fontSize: 11, color: '#fca5a5', flex: 1 }}>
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
                      ))
                    )
                  ) : visibleJobs.length === 0 ? (
                    <div className="empty-state">
                      {videosFilter === 'published'
                        ? 'Aún no hay videos publicados.'
                        : 'Solo aparecen aquí videos terminados y aprobados por QA Visual.'}
                    </div>
                  ) : (
                    visibleJobs.map((job) => (
                      <div className="job-item" key={job.id}>
                        <div className="job-top">
                          <span className={`badge ${job.pillar || 'pulso'}`}>
                            {(job.pillar || 'pulso').replace(/_/g, ' ')}
                          </span>
                          <span className={`badge ${job.status}`}>
                            {STATUS_LABEL[job.status] || job.status}
                          </span>
                        </div>
                        <p className="job-title">{job.topic}</p>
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
                        <div className="job-actions">
                          {job.video_url && (
                            <a className="btn btn-sm" href={job.video_url} target="_blank" rel="noreferrer">
                              <ExternalLink size={12} /> Abrir MP4
                            </a>
                          )}
                          {job.status === 'waiting_approval' && (
                            <button className="btn btn-primary" onClick={() => handleApprove(job)}>
                              <Check size={14} /> Aprobar
                            </button>
                          )}
                          {job.status === 'approved' && (
                            <span className="qa-chip ok" style={{ flex: 1, textAlign: 'center', padding: '8px 10px' }}>
                              ✓ Aprobado en cola
                            </span>
                          )}
                          {job.status === 'published' && job.youtube_url && (
                            <a className="btn" href={job.youtube_url} target="_blank" rel="noreferrer">
                              <Play size={14} /> Ver Short
                            </a>
                          )}
                          <button className="btn btn-danger" onClick={() => handleDiscard(job)} aria-label="Descartar">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))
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

              {tab === 'team' && (
                TEAM_DIRECTORY.map((member) => {
                  const live = agents.find((a) => a.id === member.id);
                  return (
                    <div className="team-card" key={member.id}>
                      <div className="team-card-head">
                        <strong>{member.name}</strong>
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
                })
              )}

              {tab === 'logs' && (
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
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Modal nuevo video */}
      {sheetOpen && (
        <div className="sheet-backdrop" onClick={() => setSheetOpen(false)}>
          <form
            className="sheet"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateJob}
          >
            <div className="sheet-head">
              <h2>Nuevo video</h2>
              <button
                type="button"
                className="hud-icon-btn"
                style={{ width: 34, height: 34 }}
                onClick={() => setSheetOpen(false)}
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>
            <div className="field">
              <label htmlFor="pillar">Pilar</label>
              <select id="pillar" value={newPillar} onChange={(e) => setNewPillar(e.target.value)}>
                <option value="pulso">Pulso-POS (50%)</option>
                <option value="build_in_public">Build in Public (30%)</option>
                <option value="dev_services">Servicios Dev (20%)</option>
              </select>
            </div>
            {newPillar === 'pulso' && (
              <div className="field">
                <label htmlFor="episode">Episodio</label>
                <select id="episode" value={newEpisode} onChange={(e) => setNewEpisode(e.target.value)}>
                  {EPISODE_OPTIONS.map((ep) => (
                    <option key={ep.id} value={ep.id}>{ep.label}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="field">
              <label htmlFor="topic">Tema opcional</label>
              <input
                id="topic"
                placeholder="Ej: Cómo evitar perder dinero en fiados"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} type="submit">
              <RefreshCw size={14} /> Enviar al Planificador
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
