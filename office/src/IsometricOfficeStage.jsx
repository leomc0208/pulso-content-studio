import { useMemo } from 'react';

// Coordenadas (%) medidas sobre public/office-diorama.jpg (976x696)
// Diseño limpio: sin etiquetas fijas ni círculos gruesos encima del arte 3D.
const AGENT_SPOTS = [
  { id: 'director', label: 'Director', x: 27, y: 36, size: 20, dotX: 27, dotY: 23.5 },
  { id: 'investigador', label: 'Lupa', x: 50.5, y: 24, size: 17, dotX: 50.5, dotY: 14.5 },
  { id: 'guionista', label: 'Pluma', x: 72, y: 28, size: 17, dotX: 72, dotY: 18 },
  { id: 'visual', label: 'Frame', x: 49.8, y: 50, size: 23, dotX: 49.8, dotY: 36.5 },
  { id: 'publicador', label: 'Cohete', x: 82.5, y: 43, size: 17, dotX: 82.5, dotY: 33 },
  { id: 'audio', label: 'Onda', x: 52, y: 74, size: 19, dotX: 52, dotY: 62 },
];

const EXTRA_SPOTS = [
  { id: 'equipo', label: 'Equipo', x: 28, y: 70, size: 19, targetTab: 'team' },
  { id: 'lounge', label: 'Cola', x: 76, y: 72, size: 19, targetTab: 'queue', dotX: 76, dotY: 62 },
];

// Partículas cálidas deterministas (sin Math.random en render)
function createParticles(count = 16) {
  return Array.from({ length: count }, (_, i) => {
    const seed = (i * 73 + 19) % 100;
    return {
      id: i,
      left: `${8 + ((i * 37) % 84)}%`,
      top: `${10 + ((i * 29) % 80)}%`,
      size: 1.8 + (i % 3) * 0.8,
      delay: `${(seed % 60) / 10}s`,
      duration: `${4.2 + (seed % 32) / 10}s`,
    };
  });
}

export default function IsometricOfficeStage({
  agents,
  selectedId,
  pendingCount,
  onSelectAgent,
  onOpenTab,
}) {
  const particles = useMemo(() => createParticles(16), []);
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

        {/* Partículas cálidas sutiles */}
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

        {/* Haz holográfico sutil en el estudio central green-screen */}
        <div className={`holo-beam holo-${frameStatus}`} aria-hidden="true" />

        {/* Zonas táctiles limpias para los 6 agentes (sin texto ni bordes fijos) */}
        {AGENT_SPOTS.map((spot) => {
          const agent = agents.find((a) => a.id === spot.id);
          const status = agent?.status || 'idle';
          const isSelected = selectedId === spot.id;

          return (
            <div key={spot.id}>
              <button
                type="button"
                className={`spot-zone ${isSelected ? 'selected' : ''}`}
                style={{
                  left: `${spot.x}%`,
                  top: `${spot.y}%`,
                  width: `${spot.size}%`,
                }}
                onClick={() => onSelectAgent(spot.id)}
                aria-label={`Inspeccionar a ${spot.label}`}
              />

              {/* Solo muestra un indicador mínimo cuando hay actividad o alerta */}
              {status === 'working' && (
                <span
                  className="beacon beacon-working"
                  style={{ left: `${spot.dotX}%`, top: `${spot.dotY}%` }}
                  aria-hidden="true"
                />
              )}
              {status === 'waiting_approval' && (
                <button
                  type="button"
                  className="beacon-badge beacon-waiting"
                  style={{ left: `${spot.dotX}%`, top: `${spot.dotY}%` }}
                  onClick={() => onSelectAgent(spot.id)}
                  aria-label={`${spot.label} requiere aprobación`}
                >
                  !
                </button>
              )}
              {status === 'error' && (
                <span
                  className="beacon beacon-error"
                  style={{ left: `${spot.dotX}%`, top: `${spot.dotY}%` }}
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}

        {/* Salas extra tocables sin etiquetas encima */}
        {EXTRA_SPOTS.map((extra) => (
          <div key={extra.id}>
            <button
              type="button"
              className="spot-zone"
              style={{
                left: `${extra.x}%`,
                top: `${extra.y}%`,
                width: `${extra.size}%`,
              }}
              onClick={() => onOpenTab(extra.targetTab)}
              aria-label={extra.label}
            />
            {extra.id === 'lounge' && pendingCount > 0 && (
              <button
                type="button"
                className="beacon-badge beacon-waiting"
                style={{ left: `${extra.dotX}%`, top: `${extra.dotY}%` }}
                onClick={() => onOpenTab('queue')}
                aria-label={`${pendingCount} por aprobar`}
              >
                {pendingCount}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
