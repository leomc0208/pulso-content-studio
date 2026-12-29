import { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

// Coordenadas (%) medidas sobre public/office-diorama.jpg (976x696).
// tail: 'bottom' (burbuja arriba del agente) | 'top' (burbuja debajo si arriba está el estudio central).
const AGENT_BUBBLES = [
  { id: 'director', name: 'Director', bx: 24, by: 16.5, tx: 27, ty: 35, tail: 'bottom' },
  { id: 'investigador', name: 'Lupa', bx: 50.5, by: 8.5, tx: 50.5, ty: 24, tail: 'bottom' },
  { id: 'guionista', name: 'Pluma', bx: 74, by: 14, tx: 72, ty: 28, tail: 'bottom' },
  { id: 'visual', name: 'Frame', bx: 49.8, by: 34.5, tx: 49.8, ty: 50, tail: 'bottom' },
  { id: 'publicador', name: 'Cohete', bx: 84.5, by: 29, tx: 82.5, ty: 43, tail: 'bottom' },
  { id: 'audio', name: 'Onda', bx: 51.5, by: 87.5, tx: 52, ty: 74, tail: 'top' },
];

function createParticles(count = 20) {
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
  if (status === 'error') return task ? task.slice(0, 22) : 'Error en tarea';
  if (status === 'working') {
    if (!task) return 'Trabajando...';
    return task.length > 24 ? `${task.slice(0, 22)}…` : task;
  }
  // idle: mostrar si completó algo recientemente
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

export default function IsometricOfficeStage({
  agents,
  selectedId,
  onSelectAgent,
}) {
  const particles = useMemo(() => createParticles(20), []);
  const frameAgent = agents.find((a) => a.id === 'visual');
  const frameStatus = frameAgent?.status || 'idle';

  // Zoom y arrastre táctil para explorar la oficina en pantalla completa en iPhone
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0, moved: false });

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
    if (zoom <= 1) return;
    if (e.target.closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: pan.x,
      baseY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
    setPan(clampPan(dragRef.current.baseX + dx, dragRef.current.baseY + dy, zoom));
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
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        <img
          src="./office-diorama.jpg"
          alt="Oficina virtual 3D de Pulso HQ"
          className="diorama-img"
          draggable={false}
        />

        {/* Partículas cálidas flotando */}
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

        {/* Haz holográfico animado en el estudio central */}
        <div className={`holo-beam holo-${frameStatus}`} aria-hidden="true" />

        {/* Tarjetas/globos de mensaje arriba de cada agente */}
        {AGENT_BUBBLES.map((spot) => {
          const agent = agents.find((a) => a.id === spot.id);
          const stateKey = statusStateKey(agent);
          const isSelected = selectedId === spot.id;
          const msg = shortTask(agent);

          return (
            <div key={spot.id}>
              {/* Área táctil sobre el propio personaje/escritorio */}
              <button
                type="button"
                className="agent-hit-zone"
                style={{ left: `${spot.tx}%`, top: `${spot.ty}%` }}
                onClick={() => onSelectAgent(spot.id)}
                aria-label={`Abrir ${spot.name}`}
              />

              {/* Globo de mensaje con estado en vivo */}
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

      {/* Control discreto de zoom en esquina inferior derecha */}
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
