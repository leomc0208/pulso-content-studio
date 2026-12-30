import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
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
    has_voice: true,
    voice: 'em_alex',
    duration_seconds: 33.2,
    created_at: new Date().toISOString(),
  },
];

const DEMO_LOGS = [
  { id: 1, agent_id: 'qa', level: 'success', message: 'QA activo: verifica HTML, 1080×1920, duración y audio no mudo', created_at: new Date().toISOString() },
  { id: 2, agent_id: 'visual', level: 'success', message: 'Plantilla iPhone real + voz masculina Alex (em_alex) + SFX listos', created_at: new Date().toISOString() },
];

const EPISODE_OPTIONS = [
  { id: 'abono-parcial', label: '#01 Cómo registrar un abono parcial (Capturas reales)' },
  { id: 'nuevo-cliente', label: '#02 Cómo agregar un cliente nuevo (Próximo)' },
  { id: 'recordatorios-whatsapp', label: '#03 Recordatorios por WhatsApp (Próximo)' },
  { id: 'conciliar-pago-movil', label: '#11 Conciliar Pago Móvil desde Excel (Próximo)' },
];

const TEAM_DIRECTORY = [
  {
    id: 'director',
    name: 'Planificador',
    role: 'Plan y Catálogo',
    does: 'Decide cuántos y qué videos salen hoy del catálogo real de 24 funcionalidades de Pulso-POS.',
    subtasks: [
      { label: 'Catálogo 24 episodios', active: true },
      { label: 'Cron diario VE', active: true },
      { label: 'Priorizar capturas', active: true },
    ],
  },
  {
    id: 'guionista',
    name: 'Guionista',
    role: 'Gemini Alto',
    does: 'El agente clave: crea hooks agresivos, transiciones fluidas sobre cada pantalla real y copies por red.',
    subtasks: [
      { label: 'Gemini 4 Carbon/Neon', active: true },
      { label: 'Fallback Helium/Lite', active: true },
      { label: 'Copies YT/IG/TT', active: true },
    ],
  },
  {
    id: 'visual',
    name: 'Productor',
    role: 'Video Real',
    does: 'Monta las capturas reales de Pulso-POS en un iPhone animado con zoom, toques, SFX y voz masculina Alex.',
    subtasks: [
      { label: 'iPhone 9:16 real', active: true },
      { label: 'Voz Alex (em_alex)', active: true },
      { label: 'SFX media-use', active: true },
    ],
  },
  {
    id: 'qa',
    name: 'QA',
    role: 'Corrector',
    does: 'Revisa placeholders HTML, resolución 1080×1920, duración y volumen real antes de subir. Si falla, reintenta.',
    subtasks: [
      { label: 'ffprobe + volumedetect', active: true },
      { label: 'Auto-reintento x1', active: true },
      { label: 'Bloqueo sin audio', active: true },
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
  waiting_approval: 'Por aprobar',
  approved: 'Aprobado',
  publishing: 'Publicando',
  published: 'Publicado',
  error: 'Error',
};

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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState('queue'); // queue | team | logs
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
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'approved',
        updated_at: new Date().toISOString(),
      });
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: 'published' } : j)));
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

  const visibleJobs = jobs.filter((j) => j.status !== 'discarded');
  const pendingCount = visibleJobs.filter((j) => j.status === 'waiting_approval').length;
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
      {/* Oficina 3D real interactiva (Three.js) con salas en verde/amarillo y mini-mensajes */}
      <Office3DStage
        agents={agents}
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

      {/* Al pulsar Guionista: checklist compacta (2 líneas) desplegable por módulos con check en orden */}
      {selectedMember && selectedMember.id === 'guionista' && !drawerOpen && (() => {
        const queuedIdeas = Object.values(ideasMap).filter((i) => i?.status === 'queued_script');
        const readyIdeas = Object.values(ideasMap).filter((i) => i?.status === 'script_ready');
        const queueCount = queuedIdeas.length;
        const readyCount = readyIdeas.length;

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

            <p className="ideas-sub">
              Marca el check en orden para generar el guion solo (sin repetir otros videos). Toca una fila para ver/ocultar más detalle.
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

      {/* Tarjeta compacta para Planificador, Productor, QA y Publicador */}
      {selectedMember && selectedMember.id !== 'guionista' && !drawerOpen && (
        <div className={`inspector-card state-${selectedState}`} role="dialog" aria-label={selectedMember.name}>
          <div className="inspector-head">
            <div className="inspector-title">
              <span className={`bubble-3d-dot state-${selectedState}`} style={{ width: 10, height: 10 }} />
              <div>
                <strong>{selectedMember.name}</strong>
                <span>{selectedMember.role}</span>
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

          <p className="inspector-task">
            {selectedAgent?.current_task || 'En espera de la próxima tarea.'}
          </p>
          <p className="inspector-role-desc">{selectedMember.does}</p>

          <div className="inspector-progress-track">
            <div
              className={`inspector-progress-fill state-${selectedState}`}
              style={{ width: `${Math.max(4, Math.min(100, selectedAgent?.progress ?? 0))}%` }}
            />
          </div>

          {selectedLogs.length > 0 && (
            <div className="inspector-logs">
              {selectedLogs.map((l) => (
                <div className="inspector-log" key={l.id}>{l.message}</div>
              ))}
            </div>
          )}

          <div className="inspector-actions">
            {(selectedMember.id === 'visual' || selectedMember.id === 'publicador' || selectedState === 'waiting_approval') && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setTab('queue');
                  setDrawerOpen(true);
                }}
              >
                <Video size={13} /> Ver videos
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setTab('team');
                setDrawerOpen(true);
              }}
            >
              Ver equipo
            </button>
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
                visibleJobs.length === 0 ? (
                  <div className="empty-state">No hay videos todavía.</div>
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
                      {job.video_url && (
                        <video
                          className="job-video"
                          src={job.video_url}
                          controls
                          playsInline
                          preload="metadata"
                        />
                      )}
                      <div className="job-actions">
                        {job.video_url && (
                          <a className="btn btn-sm" href={job.video_url} target="_blank" rel="noreferrer">
                            <ExternalLink size={12} /> Abrir MP4
                          </a>
                        )}
                        {job.status === 'waiting_approval' && (
                          <>
                            <button className="btn btn-primary" onClick={() => handleApprove(job)}>
                              <Check size={14} /> Aprobar
                            </button>
                            <button className="btn btn-danger" onClick={() => handleDiscard(job)} aria-label="Descartar">
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                        {job.status === 'published' && job.youtube_url && (
                          <a className="btn" href={job.youtube_url} target="_blank" rel="noreferrer">
                            <Play size={14} /> Ver Short
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )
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
