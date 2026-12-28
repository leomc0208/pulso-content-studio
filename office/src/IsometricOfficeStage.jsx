import { useMemo } from 'react';
import { Sparkles, AlertTriangle, Bell, Users, Clock } from 'lucide-react';

// Coordenadas (%) medidas directamente sobre public/office-diorama.jpg (976x696)
const AGENT_SPOTS = [
  {
    id: 'director',
    label: 'Director',
    badgeX: 24,
    badgeY: 12.5,
    glowX: 27,
    glowY: 36,
    glowSize: 16,
    accent: '#38bdf8',
  },
  {
    id: 'investigador',
    label: 'Lupa',
    badgeX: 50,
    badgeY: 8,
    glowX: 50.5,
    glowY: 24,
    glowSize: 13,
    accent: '#a78bfa',
  },
  {
    id: 'guionista',
    label: 'Pluma',
    badgeX: 74,
    badgeY: 12.5,
    glowX: 72,
    glowY: 28,
    glowSize: 13,
    accent: '#f59e0b',
  },
  {
    id: 'visual',
    label: 'Frame',
    badgeX: 50,
    badgeY: 33.5,
    glowX: 49.8,
    glowY: 50,
    glowSize: 19,
    accent: '#22d3ee',
    isStudio: true,
  },
  {
    id: 'publicador',
    label: 'Cohete',
    badgeX: 86.5,
    badgeY: 26.5,
    glowX: 82.5,
    glowY: 43,
    glowSize: 14,
    accent: '#10b981',
  },
  {
    id: 'audio',
    label: 'Onda',
    badgeX: 51.5,
    badgeY: 89,
    glowX: 52,
    glowY: 74,
    glowSize: 15,
    accent: '#ec4899',
  },
];

const EXTRA_SPOTS = [
  {
    id: 'equipo',
    label: 'Mesa Estrategia',
    badgeX: 26,
    badgeY: 86,
    glowX: 28,
    glowY: 70,
    glowSize: 15,
    targetTab: 'team',
    icon: Users,
  },
  {
    id: 'lounge',
    label: 'Por aprobar',
    badgeX: 77,
    badgeY: 86,
    glowX: 76,
    glowY: 72,
    glowSize: 14,
    targetTab: 'queue',
    icon: Clock,
  },
];

// Partículas doradas deterministas (sin Math.random en render)
function createParticles(count = 20) {
  return Array.from({ length: count }, (_, i) => {
    const seed = (i * 73 + 19) % 100;
    return {
      id: i,
      left: `${6 + ((i * 37) % 88)}%`,
      top: `${8 + ((i * 29) % 84)}%`,
      size: 2 + (i % 3),
      delay: `${(seed % 60) / 10}s`,
      duration: `${3.8 + (seed % 32) / 10}s`,
    };
  });
}

const STATUS_BADGE_CLASS = {
  idle: 'iso-status-idle',
  working: 'iso-status-working',
  waiting_approval: 'iso-status-waiting',
  error: 'iso-status-error',
};

export default function IsometricOfficeStage({
  agents,
  selectedId,
  pendingCount,
  onSelectAgent,
  onOpenTab,
}) {
  const particles = useMemo(() => createParticles(22), []);
  const selectedAgent = agents.find((a) => a.id === selectedId);
  const frameAgent = agents.find((a) => a.id === 'visual');
  const frameStatus = frameAgent?.status || 'idle';

  return (
    <div className="diorama-viewport">
      <div className="diorama-stage">
        <img
          src="./office-diorama.jpg"
          alt="Oficina virtual isométrica 3D de Pulso HQ"
          className="diorama-img"
          draggable={false}
        />

        {/* Partículas cálidas flotando (look miniatura diorama) */}
        <div className="diorama-particles" aria-hidden="true">
          {particles.map((p) => (
            <span
              key={p.id}
              className="dust-mote"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>

        {/* Pulso holográfico animado en el estudio central HyperFrames (Frame) */}
        <div
          className={`holo-beam holo-${frameStatus}`}
          aria-hidden="true"
        />

        {/* Halos y zonas táctiles para los 6 agentes */}
        {AGENT_SPOTS.map((spot) => {
          const agent = agents.find((a) => a.id === spot.id);
          const status = agent?.status || 'idle';
          const isSelected = selectedId === spot.id;
          const progress = agent?.progress || 0;

          return (
            <div key={spot.id}>
              {/* Halo luminoso sobre el escritorio/personaje */}
              <button
                type="button"
                className={`room-hotspot room-${status} ${isSelected ? 'selected' : ''}`}
                style={{
                  left: `${spot.glowX}%`,
                  top: `${spot.glowY}%`,
                  width: `${spot.glowSize}%`,
                  '--spot-accent': spot.accent,
                }}
                onClick={() => onSelectAgent(spot.id)}
                aria-label={`Inspeccionar a ${spot.label}`}
              >
                {status === 'working' && progress > 0 && (
                  <span className="spot-progress">
                    <span style={{ width: `${progress}%` }} />
                  </span>
                )}
              </button>

              {/* Pill compacta flotante con estado en vivo */}
              <button
                type="button"
                className={`room-pill ${STATUS_BADGE_CLASS[status] || ''} ${isSelected ? 'selected' : ''}`}
                style={{
                  left: `${spot.badgeX}%`,
                  top: `${spot.badgeY}%`,
                  '--spot-accent': spot.accent,
                }}
                onClick={() => onSelectAgent(spot.id)}
              >
                <span className={`pill-dot ${status}`} />
                <span className="pill-name">{spot.label}</span>
                {status === 'working' && <Sparkles size={10} className="pill-icon spin-soft" />}
                {status === 'waiting_approval' && <Bell size={10} className="pill-icon bounce-soft" />}
                {status === 'error' && <AlertTriangle size={10} className="pill-icon" />}
              </button>
            </div>
          );
        })}

        {/* Salas extra clicables: Mesa de Estrategia (Equipo/Subagentes) y Lounge (Por aprobar) */}
        {EXTRA_SPOTS.map((extra) => {
          const Icon = extra.icon;
          const showCount = extra.id === 'lounge' && pendingCount > 0;
          return (
            <div key={extra.id}>
              <button
                type="button"
                className={`room-hotspot extra ${showCount ? 'room-waiting_approval' : ''}`}
                style={{
                  left: `${extra.glowX}%`,
                  top: `${extra.glowY}%`,
                  width: `${extra.glowSize}%`,
                }}
                onClick={() => onOpenTab(extra.targetTab)}
                aria-label={extra.label}
              />
              <button
                type="button"
                className={`room-pill extra-pill ${showCount ? 'iso-status-waiting' : ''}`}
                style={{
                  left: `${extra.badgeX}%`,
                  top: `${extra.badgeY}%`,
                }}
                onClick={() => onOpenTab(extra.targetTab)}
              >
                <Icon size={10} />
                <span className="pill-name">{extra.label}</span>
                {showCount && <span className="pill-count">{pendingCount}</span>}
              </button>
            </div>
          );
        })}

        {/* Overlay inferior sutil con la tarea del agente seleccionado */}
        {selectedAgent && (
          <div className="diorama-caption">
            <span className={`dot ${selectedAgent.status}`} />
            <strong>{selectedAgent.name}:</strong>
            <span className="diorama-caption-task">
              {selectedAgent.current_task || selectedAgent.role}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
