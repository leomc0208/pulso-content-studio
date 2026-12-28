import { useEffect, useState } from 'react';
import { Check, Play, Plus, RefreshCw, Trash2, Radio } from 'lucide-react';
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
import { db, isFirebaseEnabled } from './firebaseClient.js';

const INITIAL_AGENTS = [
  { id: 'director', name: 'Director', role: 'Orquestador Editorial', status: 'working', current_task: 'Planificando 3 videos de hoy', progress: 45 },
  { id: 'investigador', name: 'Lupa', role: 'Investigador de Ideas', status: 'idle', current_task: 'Banco de temas listo', progress: 100 },
  { id: 'guionista', name: 'Pluma', role: 'Guionista & Hooks', status: 'working', current_task: 'Escribiendo hook de fiados', progress: 72 },
  { id: 'visual', name: 'Frame', role: 'Director HyperFrames', status: 'waiting_approval', current_task: 'Reel listo para aprobar', progress: 100 },
  { id: 'audio', name: 'Onda', role: 'Audio & Subtítulos', status: 'idle', current_task: 'Voz y SFX en espera', progress: 100 },
  { id: 'publicador', name: 'Cohete', role: 'Publicador Multi-Red', status: 'idle', current_task: 'YT / IG / TikTok listos', progress: 0 },
];

// Mapa real de agentes y sub-módulos (qué está activo hoy vs. planeado)
const TEAM_DIRECTORY = [
  {
    id: 'director',
    name: 'Director',
    role: 'Orquestador Editorial',
    script: 'pipeline/generate-script.mjs + generate-content.yml',
    does: 'Elige el pilar del día (50% Pulso, 30% Build in Public, 20% Servicios Dev), crea el ticket en Firestore y coordina los turnos del cron 3×/día.',
    subtasks: [
      { label: 'Rotación editorial', active: true },
      { label: 'Cron 9am/2pm/7pm VE', active: true },
      { label: 'Analista de métricas (Fase 5)', active: false },
    ],
  },
  {
    id: 'investigador',
    name: 'Lupa',
    role: 'Investigador de Ideas',
    script: 'pipeline/config.mjs + generate-script.mjs',
    does: 'Selecciona el dolor real de comerciantes o tema dev y entrega el brief al guionista. Usa banco base curado (y Gemini al cargar GEMINI_API_KEY).',
    subtasks: [
      { label: 'Banco curado de dolores', active: true },
      { label: 'Scraping tendencias web', active: false },
    ],
  },
  {
    id: 'guionista',
    name: 'Pluma',
    role: 'Guionista & Hooks',
    script: 'pipeline/generate-script.mjs',
    does: 'Redacta el hook de los primeros 3 s, escenas de 4–5 s, CTA y los copies/hashtags específicos para YouTube, Instagram y TikTok.',
    subtasks: [
      { label: 'Gemini 2.5 Flash JSON', active: true },
      { label: 'Copy por plataforma', active: true },
      { label: 'Pruebas A/B de hooks', active: false },
    ],
  },
  {
    id: 'visual',
    name: 'Frame',
    role: 'Director HyperFrames',
    script: 'pipeline/render-video.mjs + video-templates/',
    does: 'Inyecta el guion en la plantilla vertical 1080×1920 con zonas seguras, renderiza MP4 con HyperFrames y lo sube temporalmente a GitHub Releases.',
    subtasks: [
      { label: 'Plantilla 9:16 GSAP', active: true },
      { label: 'Subida GitHub Releases', active: true },
      { label: 'Capturas reales de Pulso', active: false },
    ],
  },
  {
    id: 'audio',
    name: 'Onda',
    role: 'Audio & Subtítulos',
    script: 'pipeline/render-video.mjs (placeholder listo)',
    does: 'Reservado en el flujo para locución (TTS), música de fondo (BGM), efectos (SFX) y subtítulos sincronizados al frame.',
    subtasks: [
      { label: 'Estado en Oficina HQ', active: true },
      { label: 'Kokoro TTS local gratis', active: false },
      { label: 'BGM / SFX + Captions', active: false },
    ],
  },
  {
    id: 'publicador',
    name: 'Cohete',
    role: 'Publicador Multi-Red',
    script: 'pipeline/publish.mjs + publish-content.yml',
    does: 'Publica en YouTube Shorts (público), Instagram Reels (3 pasos HTTPS), manda borrador a TikTok (inbox) y borra el MP4 temporal.',
    subtasks: [
      { label: 'YouTube Data API v3', active: true },
      { label: 'IG Graph API Reels', active: true },
      { label: 'TikTok Inbox Draft', active: true },
      { label: 'Auto-limpieza Release', active: true },
    ],
  },
];

const INITIAL_JOBS = [
  {
    id: 'demo-job-1',
    pillar: 'pulso',
    topic: 'Cobrar fiados por WhatsApp en 1 toque',
    hook: '¿Todavía llevas los fiados en un cuaderno y pierdes plata?',
    caption_youtube: 'Cobrar fiados por WhatsApp en 1 toque | Pulso-POS',
    caption_instagram: 'Deja el cuaderno atrás. Envía el recordatorio exacto por WhatsApp desde Pulso.',
    caption_tiktok: '¿Cómo cobras tus fiados hoy? Te leo en comentarios 👇',
    hashtags: ['#PulsoPOS', '#Bodega', '#NegociosVenezuela', '#Fiados'],
    video_url: null,
    status: 'waiting_approval',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-job-2',
    pillar: 'build_in_public',
    topic: 'Oficina virtual isométrica de agentes ($0/mes)',
    hook: 'Construí una oficina virtual que crea mis videos sola a $0/mes',
    caption_youtube: 'Mi oficina virtual de agentes IA con GitHub Actions y HyperFrames',
    caption_instagram: 'GitHub Actions + Firebase + HyperFrames = fábrica de contenido $0.',
    caption_tiktok: '¿Quieres que suba el paso a paso? Comenta OFICINA',
    hashtags: ['#BuildInPublic', '#AgentesIA', '#Programador'],
    video_url: null,
    status: 'published',
    created_at: new Date(Date.now() - 3600_000 * 5).toISOString(),
  },
];

const INITIAL_LOGS = [
  { id: 1, agent_id: 'director', level: 'info', message: 'Rotación editorial: 50% Pulso · 30% Build in Public · 20% Dev', created_at: new Date().toISOString() },
  { id: 2, agent_id: 'visual', level: 'success', message: 'Render 1080×1920 listo para revisión en Oficina Virtual', created_at: new Date().toISOString() },
  { id: 3, agent_id: 'guionista', level: 'info', message: 'Redactando hook #2: Control real de caja diaria', created_at: new Date().toISOString() },
];

const STATUS_LABEL = {
  idle: 'En espera',
  working: 'Trabajando',
  waiting_approval: 'Por aprobar',
  error: 'Error',
  queued: 'En cola',
  scripting: 'Guionizando',
  rendering: 'Renderizando',
  approved: 'Aprobado',
  publishing: 'Publicando',
  published: 'Publicado',
  discarded: 'Descartado',
};

export default function App() {
  const [agents, setAgents] = useState(INITIAL_AGENTS);
  const [jobs, setJobs] = useState(INITIAL_JOBS);
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [selectedId, setSelectedId] = useState('visual');
  const [tab, setTab] = useState('queue'); // queue | new | team | logs
  const [newPillar, setNewPillar] = useState('pulso');
  const [newTopic, setNewTopic] = useState('');
  const [dbError, setDbError] = useState(null);

  // Suscripción en tiempo real a Cloud Firestore si está configurado
  useEffect(() => {
    if (!isFirebaseEnabled || !db) return;

    const handleErr = (err) => {
      console.warn('Firestore error:', err);
      setDbError(
        err?.code === 'permission-denied'
          ? 'Firestore conectado, pero tus reglas piden login (Firebase Auth). Mientras tanto se muestran datos de vista previa.'
          : `Error Firestore: ${err?.message || 'desconocido'}`
      );
    };

    const unsubAgents = onSnapshot(
      collection(db, 'agents'),
      (snap) => {
        setDbError(null);
        if (!snap.empty) {
          setAgents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      },
      handleErr
    );

    const unsubJobs = onSnapshot(
      query(collection(db, 'jobs'), orderBy('created_at', 'desc'), limit(20)),
      (snap) => {
        if (!snap.empty) {
          setJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      },
      handleErr
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'agent_events'), orderBy('created_at', 'desc'), limit(40)),
      (snap) => {
        if (!snap.empty) {
          setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      },
      handleErr
    );

    return () => {
      unsubAgents();
      unsubJobs();
      unsubLogs();
    };
  }, []);

  const addLocalLog = (agent_id, message, level = 'info') => {
    setLogs((prev) => [{ id: Date.now() + Math.random(), agent_id, level, message, created_at: new Date().toISOString() }, ...prev].slice(0, 40));
  };

  const handleApprove = async (job) => {
    if (isFirebaseEnabled && db && !dbError) {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'approved',
        updated_at: new Date().toISOString(),
      });
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: 'published' } : j)));
    setAgents((prev) =>
      prev.map((a) =>
        a.id === 'publicador'
          ? { ...a, status: 'working', current_task: `Publicando: ${job.topic}`, progress: 85 }
          : a.id === 'visual' || a.id === 'director'
          ? { ...a, status: 'idle', current_task: 'Esperando próximo turno', progress: 0 }
          : a
      )
    );
    addLocalLog('publicador', `Aprobado y enviado a YT Shorts, IG Reels y borrador TikTok: "${job.topic}"`, 'success');
    setTimeout(() => {
      setAgents((prev) => prev.map((a) => (a.id === 'publicador' ? { ...a, status: 'idle', current_task: 'Último envío OK', progress: 100 } : a)));
    }, 2200);
  };

  const handleDiscard = async (job) => {
    if (isFirebaseEnabled && db && !dbError) {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'discarded',
        updated_at: new Date().toISOString(),
      });
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: 'discarded' } : j)));
    addLocalLog('director', `Video descartado: "${job.topic}"`, 'warning');
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    const topic = newTopic.trim() || (newPillar === 'pulso' ? 'Tip rápido de Pulso-POS' : 'Avance Build in Public');

    if (isFirebaseEnabled && db && !dbError) {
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
      const id = `demo-${Date.now()}`;
      setJobs((prev) => [
        {
          id,
          pillar: newPillar,
          topic,
          hook: `Nuevo guion en camino sobre: ${topic}`,
          hashtags: ['#PulsoPOS'],
          status: 'waiting_approval',
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setAgents((prev) => prev.map((a) => (a.id === 'guionista' ? { ...a, status: 'working', current_task: topic, progress: 60 } : a)));
      addLocalLog('director', `Nuevo ticket creado (${newPillar}): "${topic}"`, 'info');
    }
    setNewTopic('');
    setTab('queue');
  };

  const selectedAgent = agents.find((a) => a.id === selectedId) || agents[0];
  const pendingCount = jobs.filter((j) => j.status === 'waiting_approval').length;
  const publishedCount = jobs.filter((j) => j.status === 'published').length;

  const statusPillLabel = !isFirebaseEnabled
    ? 'Modo Demo'
    : dbError
    ? 'Auth pendiente'
    : 'Firebase Live';

  const statusPillClass = !isFirebaseEnabled
    ? ''
    : dbError
    ? 'warn'
    : 'live';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">P</div>
          <div>
            <h1>Pulso HQ</h1>
            <span>Oficina Virtual 3D · Firebase</span>
          </div>
        </div>
        <div className="topbar-actions">
          <span className={`mode-pill ${statusPillClass}`}>
            <Radio size={10} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {statusPillLabel}
          </span>
          <button className="btn btn-primary" onClick={() => setTab('new')}>
            <Plus size={14} /> Video
          </button>
        </div>
      </header>

      <main className="workspace">
        <section className="stage-card">
          <div className="stage-header">
            <span>Toca una sala o agente para inspeccionar</span>
            <span><strong>{pendingCount}</strong> por aprobar · <strong>{publishedCount}</strong> pub.</span>
          </div>

          <IsometricOfficeStage
            agents={agents}
            selectedId={selectedId}
            pendingCount={pendingCount}
            onSelectAgent={setSelectedId}
            onOpenTab={setTab}
          />

          <div className="legend">
            <span className="legend-item"><i className="dot idle" /> En espera</span>
            <span className="legend-item"><i className="dot working" /> Trabajando</span>
            <span className="legend-item"><i className="dot waiting_approval" /> Por aprobar</span>
            <span className="legend-item"><i className="dot error" /> Error</span>
          </div>

          <div className="agents-strip">
            {agents.map((a) => (
              <button
                key={a.id}
                className={`agent-chip ${selectedId === a.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(a.id)}
              >
                <div className="agent-chip-top">
                  <span>{a.name}</span>
                  <i className={`dot ${a.status}`} />
                </div>
                <div className="agent-chip-task">{a.current_task || a.role}</div>
              </button>
            ))}
          </div>
        </section>

        <aside className="sidebar">
          {dbError && (
            <div className="notice-banner">
              {dbError}
            </div>
          )}

          <div className="card">
            <div className="kpi-grid">
              <div className="kpi">
                <strong>{pendingCount}</strong>
                <span>Por aprobar</span>
              </div>
              <div className="kpi">
                <strong>{publishedCount}</strong>
                <span>Publicados</span>
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.45 }}>
              <strong style={{ color: 'var(--text)' }}>{selectedAgent?.name}</strong> — {selectedAgent?.role}
              <br />
              Estado: <strong style={{ color: '#e2e8f0' }}>{STATUS_LABEL[selectedAgent?.status] || selectedAgent?.status}</strong>
              {selectedAgent?.current_task ? ` · ${selectedAgent.current_task}` : ''}
            </div>
          </div>

          <div className="tabs">
            <button className={`tab-btn ${tab === 'queue' ? 'active' : ''}`} onClick={() => setTab('queue')}>
              Cola ({jobs.filter((j) => j.status !== 'discarded').length})
            </button>
            <button className={`tab-btn ${tab === 'new' ? 'active' : ''}`} onClick={() => setTab('new')}>
              + Crear
            </button>
            <button className={`tab-btn ${tab === 'team' ? 'active' : ''}`} onClick={() => setTab('team')}>
              Equipo
            </button>
            <button className={`tab-btn ${tab === 'logs' ? 'active' : ''}`} onClick={() => setTab('logs')}>
              Logs
            </button>
          </div>

          {tab === 'queue' && (
            <div className="card">
              <h2>Cola de contenido</h2>
              {jobs.filter((j) => j.status !== 'discarded').map((job) => (
                <div className="job-item" key={job.id}>
                  <div className="job-top">
                    <span className={`badge ${job.pillar}`}>{(job.pillar || 'pulso').replace(/_/g, ' ')}</span>
                    <span className={`badge ${job.status}`}>{STATUS_LABEL[job.status] || job.status}</span>
                  </div>
                  <p className="job-title">{job.topic}</p>
                  <p className="job-hook">{job.hook}</p>
                  {job.video_url && (
                    <video className="job-video" src={job.video_url} controls playsInline preload="metadata" />
                  )}
                  <div className="job-actions">
                    {job.status === 'waiting_approval' && (
                      <>
                        <button className="btn btn-primary" onClick={() => handleApprove(job)}>
                          <Check size={14} /> Aprobar y Publicar
                        </button>
                        <button className="btn btn-danger" onClick={() => handleDiscard(job)}>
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
              ))}
            </div>
          )}

          {tab === 'new' && (
            <form className="card" onSubmit={handleCreateJob}>
              <h2>Nuevo ticket de video</h2>
              <div className="field">
                <label htmlFor="pillar">Pilar editorial</label>
                <select id="pillar" value={newPillar} onChange={(e) => setNewPillar(e.target.value)}>
                  <option value="pulso">Pulso-POS (50%)</option>
                  <option value="build_in_public">Build in Public (30%)</option>
                  <option value="dev_services">Servicios Dev (20%)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="topic">Tema o dolor a atacar</label>
                <input
                  id="topic"
                  placeholder="Ej: Cómo evitar perder dinero en fiados"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} type="submit">
                <RefreshCw size={14} /> Enviar al Director
              </button>
            </form>
          )}

          {tab === 'team' && (
            <div className="card">
              <h2>Equipo de agentes (6 roles)</h2>
              <div className="team-list">
                {TEAM_DIRECTORY.map((member) => (
                  <div className="team-card" key={member.id}>
                    <div className="team-card-head">
                      <strong>{member.name}</strong>
                      <span className="team-role">{member.role}</span>
                    </div>
                    <p className="team-desc">{member.does}</p>
                    <div className="team-file">{member.script}</div>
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
            </div>
          )}

          {tab === 'logs' && (
            <div className="card">
              <h2>Actividad en vivo</h2>
              <div className="log-list">
                {logs.map((log) => (
                  <div className={`log-row ${log.level || 'info'}`} key={log.id}>
                    <div className="log-meta">
                      <span>{log.agent_id}</span>
                      <span>{new Date(log.created_at).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div>{log.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
