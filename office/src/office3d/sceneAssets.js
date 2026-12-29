import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const STATUS_COLORS = {
  working: {
    hex: 0x00d97e,
    emissive: 0x00c96e,
    css: '#10b981',
    lightIntensity: 6.5,
    rimIntensity: 0.95,
    washOpacity: 0.34,
  },
  paused: {
    hex: 0xf59e0b,
    emissive: 0xe68a00,
    css: '#f59e0b',
    lightIntensity: 4.5,
    rimIntensity: 0.85,
    washOpacity: 0.28,
  },
  waiting_approval: {
    hex: 0xfbbf24,
    emissive: 0xf59e0b,
    css: '#fbbf24',
    lightIntensity: 5.2,
    rimIntensity: 0.95,
    washOpacity: 0.32,
  },
  error: {
    hex: 0xef4444,
    emissive: 0xdc2626,
    css: '#ef4444',
    lightIntensity: 6.0,
    rimIntensity: 0.95,
    washOpacity: 0.35,
  },
};

export function resolveRoomState(agent) {
  const s = agent?.status || 'idle';
  if (s === 'working') return 'working';
  if (s === 'error') return 'error';
  if (s === 'waiting_approval') return 'waiting_approval';
  return 'paused';
}

export function makeWoodTexture(base = '#2b2019', grain = '#3c2b21') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = (y / 32) % 2 === 0 ? base : '#261c16';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = grain;
    for (let g = 0; g < 10; g++) {
      const gy = y + 3 + ((g * 7) % 24);
      ctx.globalAlpha = 0.22 + (g % 3) * 0.08;
      ctx.fillRect(0, gy, 256, 1.5);
    }
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#140e0b';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function makeDeckGridTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d1322';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  return tex;
}

export function makeScreenTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#071120';
  ctx.fillRect(0, 0, 256, 160);

  if (kind === 'director') {
    // Analytics charts + episode bars
    ctx.fillStyle = '#0f2342';
    ctx.fillRect(10, 10, 236, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(18, 18, 86, 10);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(190, 18, 46, 10);

    const bars = [44, 68, 52, 88, 72, 98, 60];
    bars.forEach((h, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#10b981' : '#38bdf8';
      ctx.fillRect(20 + i * 32, 142 - h, 20, h);
    });
  } else if (kind === 'guionista') {
    // Script editor lines with highlights
    ctx.fillStyle = '#131d36';
    ctx.fillRect(10, 10, 236, 140);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(22, 24, 92, 10);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i === 1 ? '#34d399' : i === 3 ? '#fbbf24' : '#94a3b8';
      const w = 135 + ((i * 37) % 68);
      ctx.fillRect(22, 48 + i * 16, w, 6);
    }
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(22, 134, 60, 8);
  } else if (kind === 'visual') {
    // Vertical 9:16 mobile timeline preview
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(0, 0, 256, 160);
    // Phone frame inside screen
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(92, 12, 72, 136);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(97, 18, 62, 124);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(102, 26, 25, 22);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(130, 26, 24, 22);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(102, 58, 52, 12);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(102, 76, 52, 10);
    ctx.fillRect(102, 92, 52, 10);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(102, 114, 52, 18);

    // Side timeline tracks
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(16, 40, 62, 12);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(16, 62, 52, 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(16, 84, 66, 12);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(178, 48, 62, 10);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(178, 68, 50, 10);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(178, 88, 60, 10);
  } else if (kind === 'qa') {
    // Checkmarks + audio spectrum waveform
    ctx.fillStyle = '#0b1829';
    ctx.fillRect(10, 10, 236, 140);
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(34, 34 + r * 28, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(52, 30 + r * 28, 120 + (r % 2) * 30, 8);
    }
    // Audio waveform
    for (let i = 0; i < 20; i++) {
      const h = 10 + Math.abs(Math.sin(i * 0.65)) * 28;
      ctx.fillStyle = '#34d399';
      ctx.fillRect(22 + i * 11, 134 - h, 6, h);
    }
  } else {
    // Publicador: YT / IG / TT cards
    const cols = ['#ef4444', '#ec4899', '#22d3ee'];
    cols.forEach((c, i) => {
      ctx.fillStyle = '#111c33';
      ctx.fillRect(18 + i * 78, 22, 66, 114);
      ctx.fillStyle = c;
      ctx.fillRect(18 + i * 78, 22, 66, 14);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(26 + i * 78, 54, 50, 8);
      ctx.fillRect(26 + i * 78, 68, 38, 6);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(26 + i * 78, 110, 50, 14);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlant(scale = 1) {
  const group = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3f2d21, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 12), potMat);
  pot.position.y = 0.14;
  pot.castShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 12), soilMat);
  soil.position.y = 0.27;
  group.add(soil);

  const offsets = [
    [0, 0.48, 0, 0.16, 0, 0],
    [0.12, 0.42, 0.08, 0.12, 0.4, -0.4],
    [-0.12, 0.43, 0.06, 0.12, -0.3, 0.45],
    [0.05, 0.4, -0.12, 0.11, 0.5, 0.25],
    [-0.08, 0.52, -0.05, 0.13, -0.4, -0.2],
  ];
  offsets.forEach(([x, y, z, r, rx, rz], i) => {
    const leaf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 0),
      i % 2 === 0 ? leafMat : leafLightMat
    );
    leaf.position.set(x, y, z);
    leaf.rotation.set(rx, i, rz);
    leaf.scale.set(1.1, 0.72, 1.1);
    leaf.castShadow = true;
    group.add(leaf);
  });

  group.scale.setScalar(scale);
  return group;
}

export function createCharacter({ shirtColor, hairColor, skinColor = 0xf1c27d, standing = false, accessory = 'none' }) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.7 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  const seatY = standing ? 0 : -0.14;

  // Legs
  const leftLeg = new THREE.Mesh(new RoundedBoxGeometry(0.13, standing ? 0.36 : 0.26, 0.14, 2, 0.04), pantsMat);
  const rightLeg = leftLeg.clone();
  if (standing) {
    leftLeg.position.set(-0.09, 0.18, 0);
    rightLeg.position.set(0.09, 0.18, 0);
  } else {
    leftLeg.rotation.x = Math.PI / 2.2;
    rightLeg.rotation.x = Math.PI / 2.2;
    leftLeg.position.set(-0.09, 0.26, 0.1);
    rightLeg.position.set(0.09, 0.26, 0.1);
  }
  leftLeg.castShadow = true;
  rightLeg.castShadow = true;
  bodyPivot.add(leftLeg, rightLeg);

  // Torso
  const torsoY = standing ? 0.56 : 0.48 + seatY * -0.15;
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.42, 0.22, 3, 0.08), shirtMat);
  torso.position.y = torsoY;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Arms (pivoted at shoulder for typing/waving animation)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.23, torsoY + 0.14, 0);
  const armGeo = new RoundedBoxGeometry(0.11, 0.30, 0.11, 2, 0.04);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.y = -0.12;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
  leftHand.position.y = -0.28;
  leftArmPivot.add(leftArm, leftHand);
  bodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.23, torsoY + 0.14, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.y = -0.12;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
  rightHand.position.y = -0.28;
  rightArmPivot.add(rightArm, rightHand);
  bodyPivot.add(rightArmPivot);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, torsoY + 0.38, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.32, 0.30, 3, 0.11), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  // Hair cap
  const hair = new THREE.Mesh(new RoundedBoxGeometry(0.37, 0.18, 0.33, 3, 0.09), hairMat);
  hair.position.set(0, 0.10, -0.02);
  hair.castShadow = true;
  headPivot.add(hair);

  // Expressive eyes
  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.075, -0.01, 0.145);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.075;
  headPivot.add(leftEye, rightEye);

  // Optional headphones / glasses
  if (accessory === 'headphones') {
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.4 });
    const cupMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.4 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 18, Math.PI), bandMat);
    band.position.y = 0.06;
    headPivot.add(band);
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), cupMat);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.19, 0.0, 0);
    const cupR = cupL.clone();
    cupR.position.x = 0.19;
    headPivot.add(cupL, cupR);
  } else if (accessory === 'glasses') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.5 });
    const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.01, 6, 12), frameMat);
    rimL.position.set(-0.075, -0.01, 0.155);
    const rimR = rimL.clone();
    rimR.position.x = 0.075;
    headPivot.add(rimL, rimR);
  }

  return { root, bodyPivot, headPivot, leftArmPivot, rightArmPivot, standing };
}

export function createChair() {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), baseMat);
  pole.position.y = 0.14;
  group.add(pole);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 5), baseMat);
  foot.position.y = 0.04;
  group.add(foot);

  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.09, 0.44, 2, 0.03), darkMat);
  seat.position.y = 0.31;
  seat.castShadow = true;
  group.add(seat);

  const back = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.48, 0.08, 2, 0.03), darkMat);
  back.position.set(0, 0.56, -0.2);
  back.castShadow = true;
  group.add(back);

  return group;
}

export function createDesk(width = 1.65, depth = 0.72, woodTex = null) {
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xffffff : 0x5c4033,
    map: woodTex || null,
    roughness: 0.65,
  });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.45 });

  const top = new THREE.Mesh(new RoundedBoxGeometry(width, 0.09, depth, 2, 0.03), topMat);
  top.position.y = 0.66;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const legGeo = new THREE.BoxGeometry(0.08, 0.64, depth - 0.1);
  const legL = new THREE.Mesh(legGeo, legMat);
  legL.position.set(-width / 2 + 0.1, 0.32, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = width / 2 - 0.1;
  group.add(legL, legR);

  return group;
}

export function createMonitor(screenTex, width = 0.72, height = 0.44) {
  const group = new THREE.Group();
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 });
  const frame = new THREE.Mesh(new RoundedBoxGeometry(width, height, 0.045, 2, 0.02), bezelMat);
  frame.position.y = height / 2 + 0.16;
  frame.castShadow = true;
  group.add(frame);

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.06, height - 0.06), screenMat);
  screen.position.set(0, height / 2 + 0.16, 0.026);
  group.add(screen);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.05), bezelMat);
  stand.position.set(0, 0.09, -0.02);
  group.add(stand);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.16), bezelMat);
  base.position.set(0, 0.012, 0);
  group.add(base);

  return { group, screenMat };
}

export function createSoftboxLight() {
  const group = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.35, 8), standMat);
  pole.position.y = 0.675;
  group.add(pole);

  const legGeo = new THREE.BoxGeometry(0.03, 0.03, 0.42);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(legGeo, standMat);
    leg.position.y = 0.05;
    leg.rotation.y = (i * Math.PI * 2) / 3;
    group.add(leg);
  }

  const box = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.34, 0.18, 2, 0.03), standMat);
  box.position.y = 1.38;
  group.add(box);

  const diffuser = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.28), headMat);
  diffuser.position.set(0, 1.38, 0.095);
  group.add(diffuser);

  return group;
}
