import { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

// Exactamente los 5 agentes reales (sin relleno):
// 1. Planificador (director) · 2. Guionista (guionista) · 3. Productor (visual)
// 4. QA / Corrector (qa) · 5. Publicador (publicador)
const AGENT_BUBBLES = [
  { id: 'director', name: 'Planificador', bx: 24, by: 16.5, tx: 27, ty: 35, tail: 'bottom' },
  { id: 'qa', name: 'QA', bx: 50.5, by: 8.5, tx: 50.5, ty: 24, tail: 'bottom' },
  { id: 'guionista', name: 'Guionista', bx: 74, by: 14, tx: 72, ty: 28, tail: 'bottom' },
  { id: 'visual', name: 'Productor', bx: 49.8, by: 34.5, tx: 49.8, ty: 50, tail: 'bottom' },
  { id: 'publicador', name: 'Publicador', bx: 83.5, by: 29, tx: 82.5, ty: 43, tail: 'bottom' },
];

function createParticles(count = 18) {
  return Array.from({ length: count }, (_, i) => {
    const seed = (i * 73 + 19) % 100;
    return {
      id: i,
      left: `${6 + ((i * 37) % 88)}%`,
      top: `${8 + ((i * 29) % 84)}%`,
      size: 2 + (i % 3) * 0.7,
      delay: `${(seed % 60) / 10}s`,
      duration: `${4.2 + (seed % 32) / 10}s`,
    };
  });
}

function shortTask(agent) {
  const status = agent?.status || 'idle';
  const task = (agent?.current_task || '').trim();
  if (status === 'waiting_approval') return 'Listo · Por aprobar';
  if (status === 'error') return task ? task.slice(0, 22) : 'Error detectado';
  if (status === 'working') {
    if (!task) return 'Trabajando...';
    return task.length > 24 ? `${task.slice(0, 22)}…` : task;
  }
  if (agent?.progress === 100 && task) {
    return task.length > 22 ? `✓ ${task.slice(0, 20)}…` : `✓ ${task}`;
  }
  return 'En espera';
}

function statusStateKey(agent) {
  const status = agent?.status || 'idle';
  if (status === 'idle' && agent?.progress === 100) return 'done';
  return status;
}

export default function IsometricOfficeStage({ agents, selectedId, onSelectAgent }) {
  const particles = useMemo(() => createParticles(18), []);
  const frameAgent = agents.find((a) => a.id === 'visual');
  const frameStatus = frameAgent?.status || 'idle';

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  const clampPan = (nx, ny, z) => {
    if (z <= 1) return { x: 0, y: 0 };
    const limitX = (z - 1) * 180;
    const limitY = (z - 1) * 140;
    return {
      x: Math.max(-limitX, Math.min(limitX, nx)),
      y: Math.max(-limitY, Math.min(limitY, ny)),
    };
  };

  const applyZoom = (next) => {
    const z = Math.max(1, Math.min(2.2, Number(next.toFixed(2))));
    setZoom(z);
    setPan((prev) => clampPan(prev.x, prev.y, z));
  };

  const handlePointerDown = (e) => {
    if (zoom <= 1 || e.target.closest('button')) return;
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, baseX: pan.x, baseY: pan.y };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    setPan(
      clampPan(
        dragRef.current.baseX + (e.clientX - dragRef.current.startX),
        dragRef.current.baseY + (e.clientY - dragRef.current.startY),
        zoom
      )
    );
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      className={`fullscreen-stage ${zoom > 1 ? 'can-pan' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <div
        className="diorama-world"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
      >
        <img
          src="./office-diorama.jpg"
          alt="Oficina virtual 3D de Pulso HQ"
          className="diorama-img"
          draggable={false}
        />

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

        <div className={`holo-beam holo-${frameStatus}`} aria-hidden="true" />

        {AGENT_BUBBLES.map((spot) => {
          const agent = agents.find((a) => a.id === spot.id);
          const stateKey = statusStateKey(agent);
          const isSelected = selectedId === spot.id;
          const msg = shortTask(agent);

          return (
            <div key={spot.id}>
              <button
                type="button"
                className="agent-hit-zone"
                style={{ left: `${spot.tx}%`, top: `${spot.ty}%` }}
                onClick={() => onSelectAgent(spot.id)}
                aria-label={`Abrir ${spot.name}`}
              />
              <button
                type="button"
                className={`speech-bubble state-${stateKey} tail-${spot.tail} ${isSelected ? 'selected' : ''}`}
                style={{ left: `${spot.bx}%`, top: `${spot.by}%` }}
                onClick={() => onSelectAgent(spot.id)}
              >
                <span className="bubble-head">
                  <span className={`bubble-dot state-${stateKey}`} />
                  <strong>{spot.name}</strong>
                </span>
                <span className="bubble-msg">{msg}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="zoom-hud" aria-label="Controles de vista">
        <button
          type="button"
          className="zoom-btn"
          onClick={() => applyZoom(zoom - 0.35)}
          disabled={zoom <= 1}
          aria-label="Alejar"
        >
          <ZoomOut size={15} />
        </button>
        <button
          type="button"
          className="zoom-btn"
          onClick={() => applyZoom(zoom === 1 ? 1.55 : 1)}
          aria-label={zoom === 1 ? 'Acercar' : 'Restablecer vista'}
        >
          {zoom === 1 ? <ZoomIn size={15} /> : <Maximize2 size={14} />}
        </button>
      </div>
    </div>
  );
}
