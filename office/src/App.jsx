import { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  LogIn,
  Play,
  Plus,
  RefreshCw,
  Trash2,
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
  updateDoc,
} from 'firebase/firestore';
import IsometricOfficeStage from './IsometricOfficeStage.jsx';
import {
  auth,
  db,
  finishRedirectSignIn,
  isFirebaseEnabled,
  signInWithGoogle,
  signOutUser,
} from './firebaseClient.js';

const DEMO_AGENTS = [
  { id: 'director', name: 'Director', role: 'Orquestador Editorial', status: 'working', current_task: 'Planificando 3 videos de hoy', progress: 45 },
  { id: 'investigador', name: 'Lupa', role: 'Investigador de Ideas', status: 'idle', current_task: 'Banco de temas listo', progress: 100 },
  { id: 'guionista', name: 'Pluma', role: 'Guionista & Hooks', status: 'working', current_task: 'Escribiendo hook de fiados', progress: 72 },
  { id: 'visual', name: 'Frame', role: 'Director HyperFrames', status: 'waiting_approval', current_task: 'Reel listo para aprobar', progress: 100 },
  { id: 'audio', name: 'Onda', role: 'Audio & Subtítulos', status: 'idle', current_task: 'Voz y SFX en espera', progress: 100 },
  { id: 'publicador', name: 'Cohete', role: 'Publicador Multi-Red', status: 'idle', current_task: 'YT / IG / TikTok listos', progress: 0 },
];

const DEMO_JOBS = [
  {
    id: 'demo-job-1',
    pillar: 'pulso',
    topic: 'Cobrar fiados por WhatsApp en 1 toque',
    hook: '¿Todavía llevas los fiados en un cuaderno y pierdes plata?',
    hashtags: ['#PulsoPOS', '#Bodega', '#Fiados'],
    video_url: null,
    status: 'waiting_approval',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-job-2',
    pillar: 'build_in_public',
    topic: 'Oficina virtual isométrica de agentes ($0/mes)',
    hook: 'Construí una oficina virtual que crea mis videos sola a $0/mes',
    hashtags: ['#BuildInPublic', '#AgentesIA'],
    video_url: null,
    status: 'published',
    created_at: new Date(Date.now() - 3600_000 * 5).toISOString(),
  },
];

const DEMO_LOGS = [
  { id: 1, agent_id: 'director', level: 'info', message: 'Rotación editorial: 50% Pulso · 30% Build in Public · 20% Dev', created_at: new Date().toISOString() },
  { id: 2, agent_id: 'visual', level: 'success', message: 'Render 1080×1920 listo para revisión', created_at: new Date().toISOString() },
];

const TEAM_DIRECTORY = [
  {
    id: 'director',
    name: 'Director',
    role: 'Orquestador',
    does: 'Elige el pilar (50% Pulso, 30% Build in Public, 20% Dev) y coordina el cron 3×/día.',
    subtasks: [
      { label: 'Rotación editorial', active: true },
      { label: 'Cron 9/14/19h VE', active: true },
      { label: 'Métricas (Fase 5)', active: false },
    ],
  },
  {
    id: 'investigador',
    name: 'Lupa',
    role: 'Investigador',
    does: 'Selecciona el dolor real de comerciantes o tema dev y prepara el brief.',
    subtasks: [
      { label: 'Banco curado', active: true },
      { label: 'Tendencias web', active: false },
    ],
  },
  {
    id: 'guionista',
    name: 'Pluma',
    role: 'Guionista',
    does: 'Redacta hook (3 s), escenas, CTA y copies/hashtags por red.',
    subtasks: [
      { label: 'Gemini 2.5 Flash', active: true },
      { label: 'Copies YT/IG/TT', active: true },
      { label: 'A/B hooks', active: false },
    ],
  },
  {
    id: 'visual',
    name: 'Frame',
    role: 'HyperFrames',
    does: 'Arma el video vertical 1080×1920 y sube el MP4 temporal a GitHub Releases.',
    subtasks: [
      { label: 'Plantilla 9:16', active: true },
      { label: 'GitHub Releases', active: true },
      { label: 'Capturas de Pulso', active: false },
    ],
  },
  {
    id: 'audio',
    name: 'Onda',
    role: 'Audio',
    does: 'Genera la narración en español gratis con Kokoro TTS y ajusta el tiempo de cada escena a la voz.',
    subtasks: [
      { label: 'Kokoro TTS gratis', active: true },
      { label: 'Sync por escena', active: true },
      { label: 'BGM/SFX + subs', active: false },
    ],
  },
  {
    id: 'publicador',
    name: 'Cohete',
    role: 'Publicador',
    does: 'Publica en YT Shorts e IG Reels, manda borrador a TikTok y borra el MP4 temporal.',
    subtasks: [
      { label: 'YouTube API v3', active: true },
      { label: 'IG Graph API', active: true },
      { label: 'TikTok Inbox', active: true },
      { label: 'Auto-limpieza', active: true },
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
  const [jobs, setJobs] = useState(DEMO_JOBS);
  const [logs, setLogs] = useState(DEMO_LOGS);

  const [selectedId, setSelectedId] = useState('visual');
  const [tab, setTab] = useState('queue'); // queue | team | logs
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newPillar, setNewPillar] = useState('pulso');
  const [newTopic, setNewTopic] = useState('');
  const [isLiveSynced, setIsLiveSynced] = useState(false);

  // Escucha sesión de Firebase Auth
  useEffect(() => {
    if (!isFirebaseEnabled || !auth) return;
    finishRedirectSignIn();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setIsLiveSynced(false);
        setAgents(DEMO_AGENTS);
        setJobs(DEMO_JOBS);
        setLogs(DEMO_LOGS);
      }
    });
    return unsub;
  }, []);

  // Solo suscribirse a Firestore cuando el usuario inició sesión (evita permission-denied)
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
          setAgents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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

    return () => {
      unsubAgents();
      unsubJobs();
      unsubLogs();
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
    if (!window.confirm(`¿Cerrar sesión de ${user?.email || 'Google'}?`)) return;
    await signOutUser();
  };

  const canWriteLive = isFirebaseEnabled && db && user && isLiveSynced;

  const handleApprove = async (job) => {
    if (canWriteLive) {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'approved',
        updated_at: new Date().toISOString(),
      });
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: 'published' } : j)));
    setLogs((prev) => [
      { id: Date.now(), agent_id: 'publicador', level: 'success', message: `Aprobado: "${job.topic}"`, created_at: new Date().toISOString() },
      ...prev,
    ]);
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

  const handleCreateJob = async (e) => {
    e.preventDefault();
    const topic = newTopic.trim() || (newPillar === 'pulso' ? 'Tip rápido de Pulso-POS' : 'Avance Build in Public');

    if (canWriteLive) {
      const now = new Date().toISOString();
      await addDoc(collection(db, 'jobs'), {
        pillar: newPillar,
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
  };

  const selectedAgent = agents.find((a) => a.id === selectedId) || agents[0];
  const visibleJobs = jobs.filter((j) => j.status !== 'discarded');
  const pendingCount = visibleJobs.filter((j) => j.status === 'waiting_approval').length;
  const connClass = !isFirebaseEnabled ? '' : isLiveSynced ? 'live' : 'warn';

  const handleAgentBarClick = () => {
    if (selectedAgent?.status === 'waiting_approval' || pendingCount > 0) {
      setTab('queue');
    } else {
      setTab('team');
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">P</div>
          <h1>Pulso HQ</h1>
          <span
            className={`conn-dot ${connClass}`}
            title={isLiveSynced ? 'Firebase Live' : isFirebaseEnabled ? 'Inicia sesión' : 'Demo'}
          />
        </div>

        <div className="topbar-actions">
          {isFirebaseEnabled && authReady && !user && (
            <button className="auth-btn" onClick={handleSignIn} disabled={authBusy}>
              <LogIn size={13} /> {authBusy ? '...' : 'Entrar'}
            </button>
          )}
          {isFirebaseEnabled && user && (
            <button
              className="avatar-btn"
              onClick={handleSignOut}
              title={`Conectado: ${user.email}`}
              aria-label="Cuenta conectada"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'Cuenta'} />
              ) : (
                (user.displayName || user.email || 'U')[0].toUpperCase()
              )}
            </button>
          )}
          <button
            className="icon-btn icon-btn-primary"
            onClick={() => setSheetOpen(true)}
            aria-label="Crear video"
            title="Crear video"
          >
            <Plus size={18} strokeWidth={2.6} />
          </button>
        </div>
      </header>

      <main className="workspace">
        <section className="stage-col">
          <IsometricOfficeStage
            agents={agents}
            selectedId={selectedId}
            pendingCount={pendingCount}
            onSelectAgent={setSelectedId}
            onOpenTab={setTab}
          />

          <button type="button" className="agent-bar" onClick={handleAgentBarClick}>
            <div className="agent-bar-left">
              <span className={`dot ${selectedAgent?.status || 'idle'}`} />
              <div className="agent-bar-text">
                <strong>{selectedAgent?.name}</strong>
                <span className="agent-bar-sep">·</span>
                <span className="agent-bar-task">
                  {selectedAgent?.current_task || selectedAgent?.role}
                </span>
              </div>
            </div>
            <span className="agent-bar-cta">
              {selectedAgent?.status === 'waiting_approval' ? 'Ver' : 'Equipo'}
              <ChevronRight size={14} />
            </span>
          </button>
        </section>

        <aside className="sidebar">
          {toast && (
            <div className="inline-toast">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast(null)} aria-label="Cerrar">
                <X size={14} />
              </button>
            </div>
          )}

          {isFirebaseEnabled && authReady && !user && (
            <div className="inline-hint">
              <span>Vista previa · Conecta tu cuenta para datos en vivo</span>
              <button type="button" onClick={handleSignIn} disabled={authBusy}>
                Entrar
              </button>
            </div>
          )}

          <div className="tabs">
            <button className={`tab-btn ${tab === 'queue' ? 'active' : ''}`} onClick={() => setTab('queue')}>
              Cola
              {pendingCount > 0 && <span className="tab-count">{pendingCount}</span>}
            </button>
            <button className={`tab-btn ${tab === 'team' ? 'active' : ''}`} onClick={() => setTab('team')}>
              Equipo
            </button>
            <button className={`tab-btn ${tab === 'logs' ? 'active' : ''}`} onClick={() => setTab('logs')}>
              Logs
            </button>
          </div>

          {tab === 'queue' && (
            <div className="panel-list">
              {visibleJobs.length === 0 ? (
                <div className="empty-state">No hay videos en la cola todavía.</div>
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
                      <video className="job-video" src={job.video_url} controls playsInline preload="metadata" />
                    )}
                    <div className="job-actions">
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
              )}
            </div>
          )}

          {tab === 'team' && (
            <div className="panel-list">
              {TEAM_DIRECTORY.map((member) => (
                <div className="team-card" key={member.id}>
                  <div className="team-card-head">
                    <strong>{member.name}</strong>
                    <span className="team-role">{member.role}</span>
                  </div>
                  <p className="team-desc">{member.does}</p>
                  <div className="subagent-grid">
                    {member.subtasks.map((st) => (
                      <span key={st.label} className={`subagent-tag ${st.active ? 'active' : ''}`}>
                        {st.active ? '● ' : '○ '}{st.label}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'logs' && (
            <div className="log-list">
              {logs.map((log) => (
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
          )}
        </aside>
      </main>

      {sheetOpen && (
        <div className="sheet-backdrop" onClick={() => setSheetOpen(false)}>
          <form
            className="sheet"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateJob}
          >
            <div className="sheet-head">
              <h2>Nuevo video</h2>
              <button type="button" className="icon-btn" onClick={() => setSheetOpen(false)} aria-label="Cerrar">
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
            <div className="field">
              <label htmlFor="topic">Tema</label>
              <input
                id="topic"
                placeholder="Ej: Cómo evitar perder dinero en fiados"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                autoFocus
              />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} type="submit">
              <RefreshCw size={14} /> Enviar al Director
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
