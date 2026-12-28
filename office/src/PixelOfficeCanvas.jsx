import { useEffect, useRef } from 'react';

// Oficina Virtual Pixel-Art renderizada en Canvas 2D (súper liviana para iPhone)
const W = 320;
const H = 200;

const DESKS = [
  { id: 'director', label: 'DIRECTOR', x: 54, y: 66, shirt: '#38bdf8', hair: '#1e293b', monitor: '#10b981' },
  { id: 'investigador', label: 'LUPA', x: 160, y: 66, shirt: '#a78bfa', hair: '#451a03', monitor: '#22d3ee' },
  { id: 'guionista', label: 'PLUMA', x: 266, y: 66, shirt: '#f59e0b', hair: '#0f172a', monitor: '#f59e0b' },
  { id: 'visual', label: 'FRAME', x: 54, y: 146, shirt: '#10b981', hair: '#312e81', monitor: '#3b82f6' },
  { id: 'audio', label: 'ONDA', x: 160, y: 146, shirt: '#ec4899', hair: '#1f2937', monitor: '#a855f7' },
  { id: 'publicador', label: 'COHETE', x: 266, y: 146, shirt: '#22d3ee', hair: '#3f1d1d', monitor: '#10b981' },
];

const STATUS_COLOR = {
  idle: '#64748b',
  working: '#22d3ee',
  waiting_approval: '#f59e0b',
  error: '#ef4444',
};

function drawRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPlant(ctx, x, y) {
  drawRect(ctx, x, y + 6, 8, 6, '#92400e');
  drawRect(ctx, x - 1, y + 5, 10, 2, '#b45309');
  drawRect(ctx, x + 2, y + 1, 4, 5, '#059669');
  drawRect(ctx, x, y + 2, 3, 3, '#10b981');
  drawRect(ctx, x + 5, y + 2, 3, 3, '#34d399');
}

function drawDeskAndAgent(ctx, desk, agent, tick, isSelected) {
  const status = agent?.status || 'idle';
  const progress = agent?.progress || 0;
  const x = desk.x;
  const y = desk.y;

  // Sombra
  drawRect(ctx, x - 34, y + 12, 68, 12, 'rgba(0,0,0,0.28)');

  // Halo si está seleccionado
  if (isSelected) {
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 36, y - 34, 72, 62);
  }

  // Alfombra de zona
  drawRect(ctx, x - 32, y - 10, 64, 30, '#131d33');
  drawRect(ctx, x - 31, y - 9, 62, 28, '#17233d');

  // Personaje pixel-art detrás del escritorio
  const bob = status === 'working' ? (Math.floor(tick / 6) % 2) : (Math.floor(tick / 22) % 2);
  const py = y - 22 + bob;

  // Cabello y cabeza
  drawRect(ctx, x - 5, py, 10, 4, desk.hair);
  drawRect(ctx, x - 4, py + 4, 8, 6, '#f1c27d');
  // Ojos
  drawRect(ctx, x - 3, py + 6, 1, 2, '#0f172a');
  drawRect(ctx, x + 2, py + 6, 1, 2, '#0f172a');
  // Torso
  drawRect(ctx, x - 6, py + 10, 12, 9, desk.shirt);
  // Brazos tecleando
  const armOffset = status === 'working' ? (Math.floor(tick / 4) % 2) : 0;
  drawRect(ctx, x - 8, py + 12 + armOffset, 2, 5, '#f1c27d');
  drawRect(ctx, x + 6, py + 12 + (1 - armOffset), 2, 5, '#f1c27d');

  // Escritorio
  drawRect(ctx, x - 26, y - 3, 52, 16, '#475569');
  drawRect(ctx, x - 26, y - 3, 52, 4, '#64748b');
  drawRect(ctx, x - 24, y + 13, 4, 5, '#334155');
  drawRect(ctx, x + 20, y + 13, 4, 5, '#334155');

  // Monitor
  drawRect(ctx, x - 11, y - 14, 22, 13, '#0f172a');
  const screenColor =
    status === 'working'
      ? (Math.floor(tick / 5) % 2 === 0 ? desk.monitor : '#0f172a')
      : status === 'error'
      ? '#ef4444'
      : status === 'waiting_approval'
      ? '#f59e0b'
      : '#1e293b';
  drawRect(ctx, x - 9, y - 12, 18, 9, screenColor);
  if (status === 'working') {
    drawRect(ctx, x - 7, y - 10, 10, 1, '#f8fafc');
    drawRect(ctx, x - 7, y - 8, 6, 1, '#f8fafc');
  }
  drawRect(ctx, x - 2, y - 1, 4, 2, '#94a3b8');

  // Taza de café cuando está idle
  if (status === 'idle') {
    drawRect(ctx, x + 15, y - 7, 4, 5, '#e2e8f0');
    drawRect(ctx, x + 16, y - 6, 2, 2, '#78350f');
  }

  // Barra de progreso si está trabajando
  if (status === 'working' && progress > 0) {
    drawRect(ctx, x - 18, y + 6, 36, 3, '#0f172a');
    drawRect(ctx, x - 18, y + 6, Math.round((36 * progress) / 100), 3, '#10b981');
  }

  // Indicador de estado / globo de aprobación
  const sc = STATUS_COLOR[status] || '#64748b';
  drawRect(ctx, x + 20, y - 24, 5, 5, sc);

  if (status === 'waiting_approval') {
    const bounce = Math.floor(tick / 8) % 2;
    drawRect(ctx, x - 7, y - 38 - bounce, 14, 11, '#f59e0b');
    drawRect(ctx, x - 6, y - 37 - bounce, 12, 9, '#fef3c7');
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 30 - bounce);
  }

  if (status === 'working') {
    const dots = '.'.repeat((Math.floor(tick / 10) % 3) + 1);
    drawRect(ctx, x - 11, y - 34, 22, 8, '#0f172a');
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(dots, x, y - 28);
  }

  // Etiqueta del agente
  ctx.fillStyle = isSelected ? '#10b981' : '#cbd5e1';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(desk.label, x, y + 25);
}

export default function PixelOfficeCanvas({ agents, selectedId, onSelect }) {
  const canvasRef = useRef(null);
  const agentsRef = useRef(agents);
  const selectedRef = useRef(selectedId);

  agentsRef.current = agents;
  selectedRef.current = selectedId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    let frame = 0;
    let rafId;

    const render = () => {
      frame += 1;

      // Fondo / Piso de oficina con baldosas pixel-art
      drawRect(ctx, 0, 0, W, H, '#0b1220');
      for (let ty = 24; ty < H; ty += 16) {
        for (let tx = 0; tx < W; tx += 16) {
          const alt = ((tx + ty) / 16) % 2 === 0;
          drawRect(ctx, tx, ty, 16, 16, alt ? '#101a2e' : '#0e1729');
        }
      }

      // Pared superior + ventanas
      drawRect(ctx, 0, 0, W, 24, '#1e293b');
      drawRect(ctx, 0, 22, W, 3, '#334155');
      [24, 128, 232].forEach((wx) => {
        drawRect(ctx, wx, 4, 62, 14, '#0f172a');
        drawRect(ctx, wx + 2, 6, 58, 10, '#1e3a8a');
        drawRect(ctx, wx + 2, 10, 58, 6, '#172554');
        drawRect(ctx, wx + 30, 6, 2, 10, '#334155');
      });

      // Letrero central PULSO HQ
      drawRect(ctx, 134, 28, 52, 11, '#0f172a');
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PULSO HQ', 160, 36);

      // Plantas decorativas
      drawPlant(ctx, 8, 26);
      drawPlant(ctx, 304, 26);
      drawPlant(ctx, 8, 178);
      drawPlant(ctx, 304, 178);

      // Cableado de conexión entre escritorios (flujo editorial)
      drawRect(ctx, 86, 66, 42, 2, '#1e3a8a');
      drawRect(ctx, 192, 66, 42, 2, '#1e3a8a');
      drawRect(ctx, 265, 86, 2, 34, '#1e3a8a');
      drawRect(ctx, 86, 146, 42, 2, '#10b981');
      drawRect(ctx, 192, 146, 42, 2, '#10b981');

      // Dibujar los 6 escritorios y agentes
      DESKS.forEach((desk) => {
        const agent = agentsRef.current.find((a) => a.id === desk.id);
        drawDeskAndAgent(ctx, desk, agent, frame, selectedRef.current === desk.id);
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;

    let closest = null;
    let bestDist = 42;
    for (const desk of DESKS) {
      const d = Math.hypot(x - desk.x, y - desk.y);
      if (d < bestDist) {
        bestDist = d;
        closest = desk.id;
      }
    }
    if (closest) onSelect(closest);
  };

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="pixel-canvas"
      onClick={handleClick}
      aria-label="Oficina virtual pixel-art de agentes"
    />
  );
}
