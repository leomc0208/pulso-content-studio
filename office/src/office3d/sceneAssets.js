import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Paleta Apple Dark Mode: Negro puro + Azul Apple (#0A84FF) + Verde iOS brillante (#30D158)
export const STATUS_COLORS = {
  working: {
    hex: 0x30d158,
    emissive: 0x22c55e,
    rug: 0x166534,
    css: '#30d158',
    lightIntensity: 12.5,
    lampIntensity: 2.6,
    coveIntensity: 2.4,
    washOpacity: 0.48,
  },
  paused: {
    hex: 0x2563eb,
    emissive: 0x1d4ed8,
    rug: 0x162235,
    css: '#0a84ff',
    lightIntensity: 3.2,
    lampIntensity: 0.68,
    coveIntensity: 0.58,
    washOpacity: 0.13,
  },
  waiting_approval: {
    hex: 0x0a84ff,
    emissive: 0x0066e6,
    rug: 0x0d366b,
    css: '#0a84ff',
    lightIntensity: 6.4,
    lampIntensity: 1.35,
    coveIntensity: 1.18,
    washOpacity: 0.26,
  },
  error: {
    hex: 0xff453a,
    emissive: 0xdc2626,
    rug: 0x6b1d1d,
    css: '#ff453a',
    lightIntensity: 6.4,
    lampIntensity: 1.3,
    coveIntensity: 1.1,
    washOpacity: 0.26,
  },
};

export function resolveRoomState(agent) {
  const s = agent?.status || 'idle';
  if (s === 'working') return 'working';
  if (s === 'error') return 'error';
  if (s === 'waiting_approval') return 'waiting_approval';
  return 'paused';
}

export function makeOakFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const plankColors = ['#c7a680', '#bfa07a', '#caa984', '#b89670', '#c4a27b', '#c9a781'];

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const splitX = ((r * 173 + 90) % 340) + 80;
    const drawPlank = (x, w, colorIdx) => {
      ctx.fillStyle = plankColors[colorIdx % plankColors.length];
      ctx.fillRect(x, y, w, rowH);
      // Vetas sutiles orgánicas
      for (let g = 0; g < 14; g++) {
        ctx.fillStyle = g % 2 === 0 ? 'rgba(95,62,32,0.09)' : 'rgba(255,240,218,0.12)';
        const gy = y + 3 + ((g * 9 + r * 5) % (rowH - 6));
        ctx.fillRect(x, gy, w, 1.4);
      }
    };
    drawPlank(0, splitX, r);
    drawPlank(splitX, 512 - splitX, r + 3);

    // Juntas finas entre tablones
    ctx.fillStyle = 'rgba(72, 48, 28, 0.28)';
    ctx.fillRect(0, y + rowH - 1.5, 512, 1.5);
    ctx.fillRect(splitX - 1, y, 1.5, rowH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
  return tex;
}

export function makeStoneSlabTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 512, 512);

  // Grano mineral oscuro estilo aluminio / pizarra Space Black
  for (let i = 0; i < 2400; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193 + (i % 7) * 31) % 512;
    const size = 1 + (i % 2);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(148,163,184,0.04)' : 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, y, size, size);
  }
  // Juntas de losa muy finas
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1.5;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

export function makeSlatWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2c2520';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#9e7450' : '#946b48';
    ctx.fillRect(x + 2, 0, 10, 256);
    ctx.fillStyle = 'rgba(255,235,205,0.14)';
    ctx.fillRect(x + 2, 0, 2.5, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1);
  return tex;
}

export function makeScreenTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Estilo macOS / Linear limpio en pantallas
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 320);

  // Barra superior minimalista con semáforo
  ctx.fillStyle = '#e8edf3';
  ctx.fillRect(0, 0, 512, 30);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(20 + i * 18, 15, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  if (kind === 'director') {
    // Calendario editorial + métricas suaves
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(24, 52, 130, 14);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(24, 74, 90, 8);
    const cols = ['#e2e8f0', '#dbeafe', '#d1fae5', '#fef3c7'];
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(24 + c * 118, 102, 108, 192);
      ctx.fillStyle = cols[c];
      ctx.fillRect(34 + c * 118, 114, 88, 34);
      ctx.fillRect(34 + c * 118, 158, 88, 34);
      if (c % 2 === 0) ctx.fillRect(34 + c * 118, 202, 88, 34);
    }
  } else if (kind === 'guionista') {
    // Editor de guion tipo Notion limpio
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 30, 110, 290);
    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = s === 1 ? '#cbd5e1' : '#e2e8f0';
      ctx.fillRect(16, 56 + s * 28, 76, 10);
    }
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(138, 56, 190, 18);
    for (let l = 0; l < 8; l++) {
      ctx.fillStyle = l === 2 ? '#10b981' : l === 5 ? '#f59e0b' : '#94a3b8';
      ctx.fillRect(138, 96 + l * 24, l === 2 ? 210 : 280 + ((l * 31) % 60), 9);
    }
  } else if (kind === 'visual') {
    // Preview de app móvil Pulso-POS en el centro + timeline limpia
    ctx.fillStyle = '#141923';
    ctx.fillRect(0, 30, 512, 290);
    // Mockup teléfono blanco limpio
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(194, 42, 124, 232);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(202, 50, 108, 216);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(210, 62, 44, 34);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(258, 62, 44, 34);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(210, 110, 92, 16);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(210, 138, 92, 18);
    ctx.fillRect(210, 164, 92, 18);
    ctx.fillRect(210, 190, 92, 18);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(210, 226, 92, 26);
    // Pistas de línea de tiempo a los lados
    ['#38bdf8', '#10b981', '#f59e0b'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(24, 108 + i * 38, 138 - i * 18, 20);
      ctx.fillRect(346, 108 + i * 38, 122 + (i % 2) * 18, 20);
    });
    // Bottom scrubber
    ctx.fillStyle = '#334155';
    ctx.fillRect(24, 292, 464, 10);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(24, 292, 230, 10);
  } else if (kind === 'qa') {
    // Checklist de calidad + onda de audio
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(26, 52, 180, 14);
    for (let r = 0; r < 4; r++) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(42, 98 + r * 36, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(66, 92 + r * 36, 200 + (r % 2) * 70, 12);
    }
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(26, 238, 460, 62);
    for (let i = 0; i < 36; i++) {
      const h = 10 + Math.abs(Math.sin(i * 0.55)) * 36;
      ctx.fillStyle = '#10b981';
      ctx.fillRect(38 + i * 12, 286 - h, 7, h);
    }
  } else {
    // Publicador: tarjetas YT / IG / TT
    const labels = ['#ef4444', '#ec4899', '#0f172a'];
    labels.forEach((col, i) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(28 + i * 158, 58, 140, 230);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.strokeRect(28 + i * 158, 58, 140, 230);
      ctx.fillStyle = col;
      ctx.fillRect(42 + i * 158, 74, 112, 106);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(42 + i * 158, 198, 96, 10);
      ctx.fillRect(42 + i * 158, 218, 70, 8);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(42 + i * 158, 246, 112, 26);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlant(scale = 1, ceramicColor = 0xd6cdc2) {
  const group = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: ceramicColor, roughness: 0.45, metalness: 0.05 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x2f5e43, roughness: 0.62 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x447d58, roughness: 0.58 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5d4734, roughness: 0.9 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.135, 0.28, 18), potMat);
  pot.position.y = 0.14;
  pot.castShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.03, 16), soilMat);
  soil.position.y = 0.27;
  group.add(soil);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.34, 8), stemMat);
  stem.position.y = 0.42;
  group.add(stem);

  // Hojas estilizadas tipo fiddle-leaf / monstera
  const leaves = [
    [0, 0.62, 0, 0.16, 0.2, 0.1],
    [0.14, 0.5, 0.09, 0.13, 0.45, -0.55],
    [-0.14, 0.52, 0.07, 0.135, 0.35, 0.55],
    [0.08, 0.46, -0.12, 0.12, -0.5, -0.2],
    [-0.09, 0.45, -0.11, 0.12, -0.45, 0.25],
    [0.02, 0.55, 0.14, 0.115, 0.6, 0.08],
  ];
  leaves.forEach(([x, y, z, r, rx, rz], i) => {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      i % 2 === 0 ? leafDark : leafMid
    );
    leaf.position.set(x, y, z);
    leaf.rotation.set(rx, i * 0.9, rz);
    leaf.scale.set(1.15, 0.36, 0.85);
    leaf.castShadow = true;
    group.add(leaf);
  });

  group.scale.setScalar(scale);
  return group;
}

export function createCharacter({ shirtColor, hairColor, skinColor = 0xe8bc98, standing = false, accessory = 'none' }) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Acabado vinilo/cerámica mate de figura de colección (nada cuadrado)
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.52, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b3342, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.46 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.25 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });

  // Piernas redondeadas
  const legGeo = new RoundedBoxGeometry(0.125, standing ? 0.34 : 0.25, 0.135, 4, 0.055);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  const rightLeg = leftLeg.clone();
  if (standing) {
    leftLeg.position.set(-0.088, 0.19, 0);
    rightLeg.position.set(0.088, 0.19, 0);
    const shoeGeo = new RoundedBoxGeometry(0.13, 0.075, 0.19, 3, 0.03);
    const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
    shoeL.position.set(-0.088, 0.04, 0.025);
    const shoeR = shoeL.clone();
    shoeR.position.x = 0.088;
    bodyPivot.add(shoeL, shoeR);
  } else {
    leftLeg.rotation.x = Math.PI / 2.25;
    rightLeg.rotation.x = Math.PI / 2.25;
    leftLeg.position.set(-0.088, 0.25, 0.11);
    rightLeg.position.set(0.088, 0.25, 0.11);
  }
  leftLeg.castShadow = true;
  rightLeg.castShadow = true;
  bodyPivot.add(leftLeg, rightLeg);

  // Torso redondeado tipo suéter
  const torsoY = standing ? 0.54 : 0.48;
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.39, 0.24, 4, 0.11), shirtMat);
  torso.position.y = torsoY;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Brazos articulados
  const armGeo = new RoundedBoxGeometry(0.105, 0.29, 0.105, 4, 0.05);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.225, torsoY + 0.12, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.y = -0.11;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), skinMat);
  leftHand.position.y = -0.255;
  leftArmPivot.add(leftArm, leftHand);
  bodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.225, torsoY + 0.12, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.y = -0.11;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), skinMat);
  rightHand.position.y = -0.255;
  rightArmPivot.add(rightArm, rightHand);
  bodyPivot.add(rightArmPivot);

  // Cabeza esculpida estilizada (proporción amigable tipo diseñador)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, torsoY + 0.37, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.33, 0.32, 5, 0.15), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  // Peinado redondeado orgánico
  const hair = new THREE.Mesh(new RoundedBoxGeometry(0.39, 0.19, 0.35, 5, 0.11), hairMat);
  hair.position.set(0, 0.105, -0.025);
  hair.castShadow = true;
  headPivot.add(hair);

  // Orejitas sutiles
  const earGeo = new THREE.SphereGeometry(0.048, 10, 10);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.185, -0.015, 0);
  const earR = earL.clone();
  earR.position.x = 0.185;
  headPivot.add(earL, earR);

  // Ojos minimalistas
  const eyeGeo = new THREE.SphereGeometry(0.026, 10, 10);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.072, -0.01, 0.155);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.072;
  headPivot.add(leftEye, rightEye);

  if (accessory === 'headphones') {
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.5 });
    const cupMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.35 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 10, 22, Math.PI), bandMat);
    band.position.y = 0.06;
    headPivot.add(band);
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.052, 14), cupMat);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.2, 0.0, 0);
    const cupR = cupL.clone();
    cupR.position.x = 0.2;
    headPivot.add(cupL, cupR);
  } else if (accessory === 'glasses') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.25, metalness: 0.65 });
    const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 8, 16), frameMat);
    rimL.position.set(-0.072, -0.01, 0.165);
    const rimR = rimL.clone();
    rimR.position.x = 0.072;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.01), frameMat);
    bridge.position.set(0, -0.005, 0.165);
    headPivot.add(rimL, rimR, bridge);
  }

  return { root, bodyPivot, headPivot, leftArmPivot, rightArmPivot, standing };
}

export function createChair() {
  const group = new THREE.Group();
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0x3a4352, roughness: 0.78 });
  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x7c5538, roughness: 0.55 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.78 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.27, 10), alumMat);
  pole.position.y = 0.145;
  group.add(pole);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.035, 16), alumMat);
  foot.position.y = 0.035;
  group.add(foot);

  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.47, 0.09, 0.45, 4, 0.04), fabricMat);
  seat.position.y = 0.31;
  seat.castShadow = true;
  group.add(seat);

  const back = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.44, 0.08, 4, 0.04), walnutMat);
  back.position.set(0, 0.54, -0.2);
  back.rotation.x = -0.08;
  back.castShadow = true;
  group.add(back);

  return group;
}

export function createDesk(width = 1.62, depth = 0.72, oakTex = null) {
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakTex || null,
    roughness: 0.48,
    metalness: 0.04,
  });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.55 });

  const top = new THREE.Mesh(new RoundedBoxGeometry(width, 0.075, depth, 4, 0.03), topMat);
  top.position.y = 0.67;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Patas finas estilizadas en aluminio claro
  const legGeo = new THREE.CylinderGeometry(0.03, 0.025, 0.65, 10);
  const corners = [
    [-width / 2 + 0.14, -depth / 2 + 0.12],
    [width / 2 - 0.14, -depth / 2 + 0.12],
    [-width / 2 + 0.14, depth / 2 - 0.12],
    [width / 2 - 0.14, depth / 2 - 0.12],
  ];
  corners.forEach(([cx, cz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(cx, 0.325, cz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Teclado minimalista + taza de cerámica
  const kbMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.35, metalness: 0.3 });
  const kb = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.02, 0.15, 2, 0.008), kbMat);
  kb.position.set(-0.04, 0.72, 0.12);
  group.add(kb);

  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.038, 0.085, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.3 })
  );
  mug.position.set(width / 2 - 0.25, 0.745, 0.14);
  mug.castShadow = true;
  group.add(mug);

  return group;
}

export function createMonitor(screenTex, width = 0.78, height = 0.48) {
  const group = new THREE.Group();
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.8 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.35 });

  // Chasis fino estilo Apple Studio Display
  const backShell = new THREE.Mesh(new RoundedBoxGeometry(width + 0.02, height + 0.02, 0.038, 3, 0.02), alumMat);
  backShell.position.y = height / 2 + 0.17;
  backShell.castShadow = true;
  group.add(backShell);

  const bezel = new THREE.Mesh(new RoundedBoxGeometry(width, height, 0.015, 2, 0.015), bezelMat);
  bezel.position.set(0, height / 2 + 0.17, 0.016);
  group.add(bezel);

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 0.38,
    roughness: 0.18,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.035, height - 0.035), screenMat);
  screen.position.set(0, height / 2 + 0.17, 0.026);
  group.add(screen);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.19, 0.03), alumMat);
  stand.position.set(0, 0.095, -0.022);
  group.add(stand);

  const base = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.018, 0.16, 2, 0.008), alumMat);
  base.position.set(0, 0.009, -0.01);
  group.add(base);

  return { group, screenMat };
}

export function createStatusLamp() {
  // Lámpara arquitectónica tipo esfera de vidrio esmerilado que irradia verde/amarillo real
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.35, metalness: 0.7 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 10), baseMat);
  stem.position.y = 0.36;
  group.add(stem);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.04, 14), baseMat);
  foot.position.y = 0.02;
  group.add(foot);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: STATUS_COLORS.paused.hex,
    emissive: STATUS_COLORS.paused.emissive,
    emissiveIntensity: 1.0,
    roughness: 0.15,
    toneMapped: false,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), bulbMat);
  bulb.position.y = 0.78;
  group.add(bulb);

  return { group, bulbMat };
}

export function createSoftboxLight() {
  const group = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({ color: 0x2d3644, roughness: 0.4, metalness: 0.65 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf2,
    emissive: 0xfff2dc,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.32, 10), standMat);
  pole.position.y = 0.66;
  group.add(pole);

  const legGeo = new THREE.BoxGeometry(0.026, 0.026, 0.4);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(legGeo, standMat);
    leg.position.y = 0.04;
    leg.rotation.y = (i * Math.PI * 2) / 3;
    group.add(leg);
  }

  const box = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.14, 3, 0.03), standMat);
  box.position.y = 1.34;
  group.add(box);

  const diffuser = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), headMat);
  diffuser.position.set(0, 1.34, 0.075);
  group.add(diffuser);

  return group;
}
