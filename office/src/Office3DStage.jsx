import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  STATUS_COLORS,
  createChair,
  createCharacter,
  createDesk,
  createMonitor,
  createPlant,
  createSoftboxLight,
  createStatusLamp,
  makeOakFloorTexture,
  makeScreenTexture,
  makeSlatWallTexture,
  makeStoneSlabTexture,
  resolveRoomState,
} from './office3d/sceneAssets.js';
import { resolveSeriesId } from './ideasCatalog.js';

const ROOM_SPECS = [
  {
    id: 'director',
    step: 1,
    name: 'Planificador',
    x: -3.0,
    z: -1.95,
    w: 2.58,
    d: 2.38,
    walls: { back: true, left: true, right: false },
    shirtColor: 0x334e68,
    hairColor: 0x2a2623,
    accessory: 'glasses',
    potColor: 0xe3dcd2,
    standing: false,
  },
  {
    id: 'guionista',
    step: 2,
    name: 'Guionista',
    x: 3.0,
    z: -1.95,
    w: 2.58,
    d: 2.38,
    walls: { back: true, left: false, right: true },
    shirtColor: 0x5c4d7d,
    hairColor: 0x3d2a1e,
    accessory: 'none',
    potColor: 0xc98a6b,
    standing: false,
  },
  {
    id: 'visual',
    step: 3,
    name: 'Productor',
    x: 0,
    z: -0.05,
    w: 3.02,
    d: 2.78,
    elevated: true,
    walls: { back: true, left: false, right: false },
    shirtColor: 0x1f6f63,
    hairColor: 0x232220,
    accessory: 'none',
    potColor: 0xd9d2c7,
    standing: true,
  },
  {
    id: 'qa',
    step: 4,
    name: 'QA',
    x: -2.85,
    z: 1.85,
    w: 2.52,
    d: 2.28,
    walls: { back: false, left: true, right: false },
    shirtColor: 0x3b6998,
    hairColor: 0x4f3222,
    accessory: 'glasses',
    potColor: 0xd4cdc2,
    standing: false,
  },
  {
    id: 'publicador',
    step: 5,
    name: 'Publicador',
    x: 2.85,
    z: 1.85,
    w: 2.52,
    d: 2.28,
    walls: { back: false, left: false, right: true },
    shirtColor: 0xa64b4b,
    hairColor: 0x262930,
    accessory: 'headphones',
    potColor: 0xd8d1c7,
    standing: false,
  },
];

function resolveLiveRoomState(specId, agent, jobs = [], ideasMap = {}) {
  const base = resolveRoomState(agent);
  if (base === 'working' || base === 'error') return base;

  const activeJobs = (jobs || []).filter((j) => j.status !== 'discarded');
  const ideasList = Object.values(ideasMap || {});

  if (specId === 'guionista') {
    if (ideasList.some((i) => i?.status === 'scripting')) return 'working';
  }
  if (specId === 'visual') {
    if (activeJobs.some((j) => j.status === 'rendering' || j.status === 'scripting')) return 'working';
  }
  if (specId === 'publicador') {
    if (activeJobs.some((j) => j.status === 'publishing')) return 'working';
  }
  return base;
}

function shortLabel(text, max = 16) {
  const clean = String(text || '')
    .replace(/^Ep\s*\d+\s*·\s*/i, '')
    .replace(/^Cómo\s+(registrar|agregar|ver|cobrar|liquidar)\s+(un|una|el|la|los|por)?\s*/i, '')
    .replace(/^Cómo\s+/i, '')
    .trim();
  if (!clean) return '';
  const titled = clean.charAt(0).toUpperCase() + clean.slice(1);
  return titled.length > max ? `${titled.slice(0, max - 1)}…` : titled;
}

function getAgentNotif(specId, agent, jobs = [], ideasMap = {}, activeSeries = 'all') {
  const state = resolveLiveRoomState(specId, agent, jobs, ideasMap);
  const activeJobs = jobs
    .filter((j) => j.status !== 'discarded')
    .filter((j) => activeSeries === 'all' || resolveSeriesId(j) === activeSeries);
  const readyPassed = activeJobs.filter(
    (j) => j.status === 'waiting_approval' && j.video_url && j.qa_status === 'passed'
  );
  const ideasList = Object.values(ideasMap || {}).filter(
    (i) => i && (activeSeries === 'all' || resolveSeriesId(i) === activeSeries)
  );

  if (specId === 'director') {
    const queued = activeJobs.filter((j) => j.status === 'queued');
    if (state === 'working') {
      return { text: shortLabel(agent?.current_task || 'Planificando…'), badge: '●', tone: 'green' };
    }
    if (queued.length > 0) {
      return { text: shortLabel(queued[0].topic), badge: String(queued.length), tone: 'blue' };
    }
    const nextReadyIdea = ideasList.filter((i) => i?.status === 'script_ready').length;
    return {
      text: nextReadyIdea > 0 ? `${nextReadyIdea} con guion` : 'En pausa',
      badge: nextReadyIdea > 0 ? String(nextReadyIdea) : '',
      tone: nextReadyIdea > 0 ? 'blue' : 'idle',
    };
  }

  if (specId === 'guionista') {
    const scripting = ideasList.find((i) => i?.status === 'scripting');
    const queuedCount = ideasList.filter((i) => i?.status === 'queued_script').length;
    const readyCount = ideasList.filter((i) => i?.status === 'script_ready').length;
    if (scripting || state === 'working') {
      return {
        text: scripting ? `Escribiendo: ${shortLabel(scripting.title, 11)}` : 'Escribiendo…',
        badge: String(Math.max(1, queuedCount + (scripting ? 1 : 0))),
        tone: 'green',
      };
    }
    if (queuedCount > 0) {
      return { text: `${queuedCount} en cola`, badge: String(queuedCount), tone: 'blue' };
    }
    if (readyCount > 0) {
      return { text: `${readyCount} guiones`, badge: String(readyCount), tone: 'green' };
    }
    return { text: 'Ver ideas', badge: '', tone: 'idle' };
  }

  if (specId === 'visual') {
    const rendering = activeJobs.filter((j) => j.status === 'rendering' || j.status === 'scripting');
    if (rendering.length > 0 || state === 'working') {
      return {
        text: rendering[0] ? `Render: ${shortLabel(rendering[0].topic, 10)}` : 'Renderizando…',
        badge: String(Math.max(1, rendering.length)),
        tone: 'green',
      };
    }
    if (readyPassed.length > 0) {
      return { text: shortLabel(readyPassed[0].topic), badge: String(readyPassed.length), tone: 'blue' };
    }
    if (state === 'error') {
      return { text: 'Revisar error', badge: '!', tone: 'error' };
    }
    return { text: 'En pausa', badge: '', tone: 'idle' };
  }

  if (specId === 'qa') {
    const failed = activeJobs.filter((j) => j.qa_status === 'failed');
    if (state === 'working') {
      return { text: 'Auditando…', badge: '●', tone: 'green' };
    }
    if (failed.length > 0 && state === 'error') {
      return { text: shortLabel(failed[0].topic), badge: '!', tone: 'error' };
    }
    const lastQa = activeJobs.find((j) => j.qa_metrics);
    if (lastQa?.qa_status === 'passed') {
      return { text: shortLabel(lastQa.topic), badge: '✓', tone: 'green' };
    }
    return { text: 'QA listo', badge: '', tone: 'idle' };
  }

  if (specId === 'publicador') {
    const publishing = activeJobs.filter((j) => j.status === 'approved' || j.status === 'publishing');
    if (state === 'working') {
      return { text: 'Publicando…', badge: '●', tone: 'green' };
    }
    if (publishing.length > 0) {
      return { text: shortLabel(publishing[0].topic), badge: String(publishing.length), tone: 'green' };
    }
    if (readyPassed.length > 0) {
      return { text: 'Por aprobar', badge: String(readyPassed.length), tone: 'blue' };
    }
    const published = activeJobs.filter((j) => j.status === 'published').length;
    if (published > 0) {
      return { text: `${published} subido${published === 1 ? '' : 's'}`, badge: '', tone: 'green' };
    }
    return { text: 'En pausa', badge: '', tone: 'idle' };
  }

  return { text: 'En pausa', badge: '', tone: 'idle' };
}

function getIdealCameraPos(width, height) {
  const aspect = Math.max(0.35, width / Math.max(1, height));
  if (aspect < 0.78) {
    const scale = Math.min(1.38, Math.max(1.08, 0.58 / aspect));
    return {
      fov: 45,
      pos: new THREE.Vector3(0.45, 14.2 * scale, 16.8 * scale),
      target: new THREE.Vector3(0, 0.3, -0.05),
    };
  }
  if (aspect < 1.15) {
    return {
      fov: 38,
      pos: new THREE.Vector3(2.4, 11.4, 13.4),
      target: new THREE.Vector3(0, 0.25, 0.0),
    };
  }
  return {
    fov: 35,
    pos: new THREE.Vector3(3.1, 8.6, 11.0),
    target: new THREE.Vector3(0, 0.3, 0.1),
  };
}

export default function Office3DStage({ agents, jobs = [], ideasMap = {}, activeSeries = 'all', selectedId, onSelectAgent }) {
  const mountRef = useRef(null);
  const agentsRef = useRef(agents);
  const jobsRef = useRef(jobs);
  const ideasMapRef = useRef(ideasMap);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelectAgent);
  const bubbleRefs = useRef({});
  const controlsApiRef = useRef({ reset: () => {}, zoom: () => {} });
  const [webglError, setWebglError] = useState(null);

  useEffect(() => {
    agentsRef.current = agents;
  }, [agents]);

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  useEffect(() => {
    ideasMapRef.current = ideasMap;
  }, [ideasMap]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    onSelectRef.current = onSelectAgent;
  }, [onSelectAgent]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('Tu navegador no pudo iniciar WebGL para la vista 3D.');
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    // Reflejos físicos suaves de estudio real (sin descargar HDR externo)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.36;

    const ideal = getIdealCameraPos(width, height);
    const camera = new THREE.PerspectiveCamera(ideal.fov, width / Math.max(1, height), 0.1, 100);
    camera.position.copy(ideal.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(ideal.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 5.5;
    controls.maxDistance = 36;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = 1.24;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.9;
    controls.update();

    let cameraGoal = null;
    controls.addEventListener('start', () => {
      cameraGoal = null;
    });

    controlsApiRef.current = {
      reset: () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const nextIdeal = getIdealCameraPos(w, h);
        cameraGoal = { pos: nextIdeal.pos.clone(), target: nextIdeal.target.clone() };
      },
      zoom: (factor) => {
        cameraGoal = null;
        const offset = camera.position.clone().sub(controls.target);
        const nextLen = Math.max(controls.minDistance, Math.min(controls.maxDistance, offset.length() * factor));
        offset.setLength(nextLen);
        camera.position.copy(controls.target.clone().add(offset));
        controls.update();
      },
    };

    // Iluminación limpia de estudio sobre fondo negro puro
    const hemi = new THREE.HemisphereLight(0xf0f6ff, 0x161b24, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.32);
    keyLight.position.set(8, 14, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x8ec5ff, 0.45);
    fillLight.position.set(-9, 7, -8);
    scene.add(fillLight);

    // Texturas procedurales
    const oakTex = makeOakFloorTexture();
    const deskTex = makeOakFloorTexture();
    deskTex.repeat.set(0.8, 0.5);
    const stoneTex = makeStoneSlabTexture();
    const slatTex = makeSlatWallTexture();
    const texturesToDispose = [oakTex, deskTex, stoneTex, slatTex];

    // Base arquitectónica Space Black con bisel metálico oscuro
    const plinth = new THREE.Mesh(
      new RoundedBoxGeometry(9.55, 0.44, 7.0, 4, 0.16),
      new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.62, metalness: 0.18 })
    );
    plinth.position.set(0, -0.22, -0.05);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    scene.add(plinth);

    const plinthLip = new THREE.Mesh(
      new RoundedBoxGeometry(9.64, 0.06, 7.09, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x0e1726, roughness: 0.35, metalness: 0.65 })
    );
    plinthLip.position.set(0, -0.39, -0.05);
    scene.add(plinthLip);

    // Pasarelas sutiles en grafito oscuro conectando las salas al set central
    const walkwayMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.65, metalness: 0.2 });
    const walkways = [
      [-1.7, -1.05, 0.86, 0.44, -0.58],
      [1.7, -1.05, 0.86, 0.44, 0.58],
      [-1.7, 0.95, 0.86, 0.44, 0.55],
      [1.7, 0.95, 0.86, 0.44, -0.55],
    ];
    walkways.forEach(([wx, wz, ww, wd, ry]) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.03, wd), walkwayMat);
      strip.position.set(wx, 0.015, wz);
      strip.rotation.y = ry;
      strip.receiveShadow = true;
      scene.add(strip);
    });

    // Materiales arquitectónicos compartidos
    const plasterWallMat = new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.88 });
    const woodCapMat = new THREE.MeshStandardMaterial({ color: 0x7c583c, roughness: 0.58 });
    const slatMat = new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.7 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2eef7,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      metalness: 0.05,
      reflectivity: 0.9,
    });
    const alumTrimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.78 });

    const roomRefs = {};
    const clickableMeshes = [];

    ROOM_SPECS.forEach((spec) => {
      const group = new THREE.Group();
      const baseY = spec.elevated ? 0.14 : 0;
      group.position.set(spec.x, baseY, spec.z);
      scene.add(group);

      const floorH = spec.elevated ? 0.22 : 0.1;
      const floor = new THREE.Mesh(
        new RoundedBoxGeometry(spec.w, floorH, spec.d, 3, 0.05),
        new THREE.MeshStandardMaterial({
          color: spec.id === 'visual' ? 0xdad5cc : 0xffffff,
          map: spec.id === 'visual' ? null : oakTex,
          roughness: 0.62,
        })
      );
      floor.position.y = -floorH / 2 + 0.06;
      floor.receiveShadow = true;
      floor.castShadow = true;
      floor.userData.agentId = spec.id;
      group.add(floor);
      clickableMeshes.push(floor);

      // Alfombra / tapete arquitectónico suave que toma el color de estado (verde o amarillo cálido)
      const rugMat = new THREE.MeshStandardMaterial({
        color: STATUS_COLORS.paused.rug,
        roughness: 0.95,
        metalness: 0,
      });
      const rug = new THREE.Mesh(new RoundedBoxGeometry(spec.w - 0.42, 0.02, spec.d - 0.42, 2, 0.01), rugMat);
      rug.position.y = 0.068;
      rug.receiveShadow = true;
      group.add(rug);

      // Velo suave de luz de estado en el piso (sin bordes gruesos tipo neón)
      const washMat = new THREE.MeshBasicMaterial({
        color: STATUS_COLORS.paused.hex,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      });
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(spec.w - 0.16, spec.d - 0.16), washMat);
      wash.rotation.x = -Math.PI / 2;
      wash.position.y = 0.08;
      group.add(wash);

      // Zócalo LED empotrado ultra fino (elegante, 0.028 de grosor)
      const coveMat = new THREE.MeshStandardMaterial({
        color: STATUS_COLORS.paused.hex,
        emissive: STATUS_COLORS.paused.emissive,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        toneMapped: false,
      });
      const cThick = 0.032;
      const cY = 0.082;
      const cFront = new THREE.Mesh(new THREE.BoxGeometry(spec.w - 0.06, 0.022, cThick), coveMat);
      cFront.position.set(0, cY, spec.d / 2 - 0.06);
      const cBack = cFront.clone();
      cBack.position.z = -spec.d / 2 + 0.06;
      const cLeft = new THREE.Mesh(new THREE.BoxGeometry(cThick, 0.022, spec.d - 0.06), coveMat);
      cLeft.position.set(-spec.w / 2 + 0.06, cY, 0);
      const cRight = cLeft.clone();
      cRight.position.x = spec.w / 2 - 0.06;
      group.add(cFront, cBack, cLeft, cRight);

      // Aro de selección cuando se pulsa la sala
      const selectRingMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const selectRing = new THREE.Mesh(
        new THREE.RingGeometry(Math.min(spec.w, spec.d) * 0.43, Math.min(spec.w, spec.d) * 0.47, 40),
        selectRingMat
      );
      selectRing.rotation.x = -Math.PI / 2;
      selectRing.position.y = 0.095;
      group.add(selectRing);

      // Muros de yeso cálido con remate superior en madera de nogal
      const wallH = 1.48;
      const wallThick = 0.11;
      if (spec.walls.back) {
        const bw = new THREE.Mesh(new RoundedBoxGeometry(spec.w, wallH, wallThick, 2, 0.02), plasterWallMat);
        bw.position.set(0, wallH / 2 + 0.05, -spec.d / 2 + wallThick / 2);
        bw.receiveShadow = true;
        bw.castShadow = true;
        bw.userData.agentId = spec.id;
        group.add(bw);
        clickableMeshes.push(bw);

        const cap = new THREE.Mesh(new RoundedBoxGeometry(spec.w + 0.02, 0.055, wallThick + 0.03, 2, 0.015), woodCapMat);
        cap.position.set(0, wallH + 0.06, -spec.d / 2 + wallThick / 2);
        group.add(cap);

        // Panel acústico de listones de madera en pared trasera
        const panelW = spec.id === 'visual' ? 2.4 : 1.5;
        const slatPanel = new THREE.Mesh(new THREE.BoxGeometry(panelW, 1.15, 0.035), slatMat);
        slatPanel.position.set(0, 0.68, -spec.d / 2 + wallThick + 0.018);
        slatPanel.receiveShadow = true;
        group.add(slatPanel);
      }
      if (spec.walls.left) {
        const lw = new THREE.Mesh(new RoundedBoxGeometry(wallThick, wallH, spec.d, 2, 0.02), plasterWallMat);
        lw.position.set(-spec.w / 2 + wallThick / 2, wallH / 2 + 0.05, 0);
        lw.receiveShadow = true;
        lw.castShadow = true;
        lw.userData.agentId = spec.id;
        group.add(lw);
        clickableMeshes.push(lw);

        const cap = new THREE.Mesh(new RoundedBoxGeometry(wallThick + 0.03, 0.055, spec.d + 0.02, 2, 0.015), woodCapMat);
        cap.position.set(-spec.w / 2 + wallThick / 2, wallH + 0.06, 0);
        group.add(cap);
      }
      if (spec.walls.right) {
        const rw = new THREE.Mesh(new RoundedBoxGeometry(wallThick, wallH, spec.d, 2, 0.02), plasterWallMat);
        rw.position.set(spec.w / 2 - wallThick / 2, wallH / 2 + 0.05, 0);
        rw.receiveShadow = true;
        rw.castShadow = true;
        rw.userData.agentId = spec.id;
        group.add(rw);
        clickableMeshes.push(rw);

        const cap = new THREE.Mesh(new RoundedBoxGeometry(wallThick + 0.03, 0.055, spec.d + 0.02, 2, 0.015), woodCapMat);
        cap.position.set(spec.w / 2 - wallThick / 2, wallH + 0.06, 0);
        group.add(cap);
      }

      // Mampara baja de vidrio arquitectónico con perfil fino de aluminio
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.42, 0.34, 0.024), glassMat);
      frontGlass.position.set(-spec.w * 0.27, 0.22, spec.d / 2 - 0.045);
      group.add(frontGlass);
      const glassRail = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.43, 0.022, 0.034), alumTrimMat);
      glassRail.position.set(-spec.w * 0.27, 0.39, spec.d / 2 - 0.045);
      group.add(glassRail);

      // Lámpara de estado física (esfera esmerilada verde/amarilla) + luz interior real
      const lamp = createStatusLamp();
      const lampPos = spec.id === 'visual'
        ? [1.14, 0.06, 0.92]
        : spec.x < 0
        ? [-0.98, 0.06, 0.72]
        : [0.98, 0.06, 0.72];
      lamp.group.position.set(...lampPos);
      group.add(lamp.group);

      const roomLight = new THREE.PointLight(STATUS_COLORS.paused.hex, STATUS_COLORS.paused.lightIntensity, 5.2, 1.5);
      roomLight.position.set(0, 1.72, 0.12);
      group.add(roomLight);

      const screenTex = makeScreenTexture(spec.id);
      texturesToDispose.push(screenTex);

      let charObj;
      let spinProp = null;

      if (spec.id === 'visual') {
        // Set central de producción de video
        const pedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.74, 0.13, 36),
          new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.42, metalness: 0.35 })
        );
        pedestal.position.set(0, 0.12, 0.12);
        pedestal.receiveShadow = true;
        pedestal.userData.agentId = spec.id;
        group.add(pedestal);
        clickableMeshes.push(pedestal);

        const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.022, 12, 48), coveMat);
        haloRing.rotation.x = Math.PI / 2;
        haloRing.position.set(0, 0.19, 0.12);
        group.add(haloRing);
        spinProp = haloRing;

        const bigMon = createMonitor(screenTex, 1.72, 0.98);
        bigMon.group.position.set(0, 0.48, -1.16);
        group.add(bigMon.group);

        const sbL = createSoftboxLight();
        sbL.position.set(-1.05, 0.05, -0.35);
        sbL.rotation.y = 0.72;
        const sbR = createSoftboxLight();
        sbR.position.set(1.05, 0.05, -0.35);
        sbR.rotation.y = -0.72;
        group.add(sbL, sbR);

        charObj = createCharacter({
          shirtColor: spec.shirtColor,
          hairColor: spec.hairColor,
          standing: true,
        });
        charObj.root.position.set(0, 0.185, 0.14);
        group.add(charObj.root);
      } else {
        const desk = createDesk(1.56, 0.68, deskTex);
        desk.position.set(0, 0.06, -0.45);
        group.add(desk);

        const mon = createMonitor(screenTex, spec.id === 'director' ? 1.12 : 0.88, 0.54);
        mon.group.position.set(0, 0.73, -0.62);
        group.add(mon.group);

        if (spec.id === 'director') {
          const sideMon = createMonitor(screenTex, 0.52, 0.36);
          sideMon.group.position.set(-0.68, 0.73, -0.5);
          sideMon.group.rotation.y = 0.42;
          group.add(sideMon.group);
          const plant = createPlant(0.84, spec.potColor);
          plant.position.set(-0.98, 0.06, -0.18);
          group.add(plant);
        } else if (spec.id === 'guionista') {
          // Tablero de guiones con notas pastel minimalistas
          const board = new THREE.Mesh(
            new RoundedBoxGeometry(0.92, 0.58, 0.04, 2, 0.015),
            new THREE.MeshStandardMaterial({ color: 0xc2a88d, roughness: 0.92 })
          );
          board.position.set(0.58, 1.08, -1.04);
          group.add(board);
          const notesColors = [0xfef08a, 0xa7f3d0, 0xfecdd3, 0xbae6fd];
          notesColors.forEach((nc, i) => {
            const note = new THREE.Mesh(
              new THREE.BoxGeometry(0.15, 0.15, 0.018),
              new THREE.MeshStandardMaterial({ color: nc, roughness: 0.75 })
            );
            note.position.set(0.32 + (i % 2) * 0.24, 1.16 - Math.floor(i / 2) * 0.2, -1.01);
            group.add(note);
          });
          const plant = createPlant(0.8, spec.potColor);
          plant.position.set(0.96, 0.06, -0.16);
          group.add(plant);
        } else if (spec.id === 'qa') {
          // Estante minimalista / torre de análisis de calidad
          const rack = new THREE.Mesh(
            new RoundedBoxGeometry(0.44, 1.14, 0.44, 3, 0.05),
            new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.42, metalness: 0.45 })
          );
          rack.position.set(-0.92, 0.63, -0.52);
          rack.castShadow = true;
          group.add(rack);
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.025), coveMat);
          led.position.set(-0.92, 0.96, -0.29);
          group.add(led);
        } else if (spec.id === 'publicador') {
          const plant = createPlant(0.76, spec.potColor);
          plant.position.set(-0.92, 0.06, 0.62);
          group.add(plant);
          // Escultura/baliza de envío
          const base = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.24, 0.15, 18),
            new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.6 })
          );
          base.position.set(0.94, 0.135, -0.56);
          group.add(base);
          const spire = new THREE.Mesh(
            new THREE.ConeGeometry(0.11, 0.42, 18),
            new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 })
          );
          spire.position.set(0.94, 0.42, -0.56);
          group.add(spire);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), coveMat);
          orb.position.set(0.94, 0.68, -0.56);
          group.add(orb);
          spinProp = orb;
        }

        const chair = createChair();
        chair.position.set(0, 0.06, 0.26);
        chair.rotation.y = Math.PI;
        group.add(chair);

        charObj = createCharacter({
          shirtColor: spec.shirtColor,
          hairColor: spec.hairColor,
          accessory: spec.accessory,
          standing: false,
        });
        charObj.root.position.set(0, 0.21, 0.24);
        charObj.root.rotation.y = Math.PI;
        group.add(charObj.root);
      }

      // Hitbox invisible para pulsar fácilmente cualquier sala desde iPhone
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w, 1.85, spec.d),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.y = 0.92;
      hitBox.userData.agentId = spec.id;
      group.add(hitBox);
      clickableMeshes.push(hitBox);

      const anchor = new THREE.Vector3(spec.x, baseY + (spec.elevated ? 2.24 : 2.08), spec.z - 0.12);

      roomRefs[spec.id] = {
        spec,
        rugMat,
        washMat,
        coveMat,
        bulbMat: lamp.bulbMat,
        roomLight,
        selectRingMat,
        charObj,
        spinProp,
        anchor,
        curColor: new THREE.Color(STATUS_COLORS.paused.hex),
        curEmissive: new THREE.Color(STATUS_COLORS.paused.emissive),
        curRug: new THREE.Color(STATUS_COLORS.paused.rug),
      };
    });

    // Raycasting limpio (no confunde arrastrar cámara con pulsar sala)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = null;

    const handlePointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const handlePointerUp = (e) => {
      if (!downPos) return;
      const dx = e.clientX - downPos.x;
      const dy = e.clientY - downPos.y;
      downPos = null;
      if (Math.hypot(dx, dy) > 8) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData?.agentId;
        if (id && onSelectRef.current) onSelectRef.current(id);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    let lastPortrait = width < height;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (!w || !h) return;
      const nextIdeal = getIdealCameraPos(w, h);
      const isPortrait = w < h;
      camera.fov = nextIdeal.fov;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (isPortrait !== lastPortrait) {
        lastPortrait = isPortrait;
        cameraGoal = null;
        camera.position.copy(nextIdeal.pos);
        controls.target.copy(nextIdeal.target);
        controls.update();
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    const targetColor = new THREE.Color();
    const targetEmissive = new THREE.Color();
    const targetRug = new THREE.Color();
    const projVec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (cameraGoal) {
        camera.position.lerp(cameraGoal.pos, 0.1);
        controls.target.lerp(cameraGoal.target, 0.1);
        if (camera.position.distanceTo(cameraGoal.pos) < 0.08) cameraGoal = null;
      }

      controls.update();

      const curAgents = agentsRef.current || [];
      const curJobs = jobsRef.current || [];
      const curIdeas = ideasMapRef.current || {};
      const activeId = selectedIdRef.current;
      const canvasW = renderer.domElement.clientWidth || 1;
      const canvasH = renderer.domElement.clientHeight || 1;

      ROOM_SPECS.forEach((spec, idx) => {
        const ref = roomRefs[spec.id];
        const agent = curAgents.find((a) => a.id === spec.id);
        const stateKey = resolveLiveRoomState(spec.id, agent, curJobs, curIdeas);
        const palette = STATUS_COLORS[stateKey];
        const pulse =
          stateKey === 'working'
            ? 0.92 + Math.sin(t * 4.4 + idx) * 0.24
            : stateKey === 'waiting_approval'
            ? 0.9 + Math.sin(t * 2.8 + idx) * 0.14
            : stateKey === 'error'
            ? 0.72 + Math.abs(Math.sin(t * 6)) * 0.38
            : 0.96 + Math.sin(t * 1.2 + idx) * 0.05;

        targetColor.setHex(palette.hex);
        targetEmissive.setHex(palette.emissive);
        targetRug.setHex(palette.rug);
        ref.curColor.lerp(targetColor, 0.09);
        ref.curEmissive.lerp(targetEmissive, 0.09);
        ref.curRug.lerp(targetRug, 0.09);

        ref.rugMat.color.copy(ref.curRug);
        ref.coveMat.color.copy(ref.curColor);
        ref.coveMat.emissive.copy(ref.curEmissive);
        ref.coveMat.emissiveIntensity = palette.coveIntensity * pulse;

        ref.bulbMat.color.copy(ref.curColor);
        ref.bulbMat.emissive.copy(ref.curEmissive);
        ref.bulbMat.emissiveIntensity = palette.lampIntensity * pulse;

        ref.washMat.color.copy(ref.curColor);
        ref.washMat.opacity = palette.washOpacity * pulse;

        ref.roomLight.color.copy(ref.curColor);
        ref.roomLight.intensity = palette.lightIntensity * pulse;

        ref.selectRingMat.opacity = activeId === spec.id ? 0.65 + Math.sin(t * 3.5) * 0.18 : 0;

        const c = ref.charObj;
        if (stateKey === 'working') {
          c.bodyPivot.position.y = Math.abs(Math.sin(t * 4.8 + idx)) * 0.025;
          c.headPivot.rotation.x = 0.08 + Math.sin(t * 5 + idx) * 0.05;
          c.headPivot.rotation.y = Math.sin(t * 1.7 + idx) * 0.12;
          c.leftArmPivot.rotation.x = -0.82 + Math.sin(t * 10 + idx) * 0.22;
          c.rightArmPivot.rotation.x = -0.82 + Math.cos(t * 10 + idx) * 0.22;
          c.rightArmPivot.rotation.z = 0;
        } else if (stateKey === 'waiting_approval') {
          c.bodyPivot.position.y = Math.sin(t * 2.2) * 0.02;
          c.headPivot.rotation.x = -0.03;
          c.headPivot.rotation.y = Math.sin(t * 1.4) * 0.16;
          c.leftArmPivot.rotation.x = -0.15;
          c.rightArmPivot.rotation.x = -2.35;
          c.rightArmPivot.rotation.z = -0.35 + Math.sin(t * 5.0) * 0.26;
        } else if (stateKey === 'error') {
          c.bodyPivot.position.y = 0;
          c.headPivot.rotation.y = Math.sin(t * 10) * 0.18;
          c.headPivot.rotation.x = 0.06;
          c.leftArmPivot.rotation.x = -0.45;
          c.rightArmPivot.rotation.x = -0.45;
          c.rightArmPivot.rotation.z = 0;
        } else {
          c.bodyPivot.position.y = Math.sin(t * 1.5 + idx) * 0.012;
          c.headPivot.rotation.x = 0.02;
          c.headPivot.rotation.y = Math.sin(t * 0.8 + idx) * 0.08;
          c.leftArmPivot.rotation.x = -0.2;
          c.rightArmPivot.rotation.x = -0.2;
          c.rightArmPivot.rotation.z = 0;
        }

        if (ref.spinProp) {
          if (spec.id === 'visual') {
            ref.spinProp.scale.setScalar(1 + Math.sin(t * (stateKey === 'working' ? 4 : 1.6)) * 0.035);
          } else {
            ref.spinProp.position.y = 0.68 + Math.sin(t * 2.8) * 0.04;
          }
        }

        const el = bubbleRefs.current[spec.id];
        if (el) {
          projVec.copy(ref.anchor).project(camera);
          const behind = projVec.z > 1 || projVec.z < -1;
          if (behind) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            const sx = (projVec.x * 0.5 + 0.5) * canvasW;
            const sy = (-projVec.y * 0.5 + 0.5) * canvasH;
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      texturesToDispose.forEach((tx) => tx.dispose());
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="webgl-fallback">
        <p>{webglError}</p>
      </div>
    );
  }

  const workingSpecs = ROOM_SPECS.filter((spec) => {
    const agent = agents.find((a) => a.id === spec.id);
    return resolveLiveRoomState(spec.id, agent, jobs, ideasMap) === 'working';
  });

  return (
    <div className="stage-3d-root">
      <div ref={mountRef} className="stage-3d-canvas" />

      {/* Etiquetas Apple Dark Mode numeradas (1→5) flotando encima de cada sala */}
      <div className="bubbles-3d-layer">
        {ROOM_SPECS.map((spec) => {
          const agent = agents.find((a) => a.id === spec.id);
          const stateKey = resolveLiveRoomState(spec.id, agent, jobs, ideasMap);
          const isSelected = selectedId === spec.id;
          const notif = getAgentNotif(spec.id, agent, jobs, ideasMap, activeSeries);
          return (
            <button
              key={spec.id}
              type="button"
              ref={(node) => {
                bubbleRefs.current[spec.id] = node;
              }}
              className={`bubble-3d state-${stateKey} ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectAgent(spec.id)}
              aria-label={`Abrir panel de ${spec.step}. ${spec.name}`}
            >
              <span className={`bubble-step-num state-${stateKey}`} aria-hidden="true">
                {spec.step}
              </span>
              {notif.badge && (
                <span className={`bubble-notif-badge tone-${notif.tone}`}>
                  {notif.badge}
                </span>
              )}
              <span className="bubble-3d-head">
                <span className={`bubble-3d-dot state-${stateKey}`} />
                <strong>{spec.name}</strong>
              </span>
              <span className="bubble-3d-msg">{notif.text}</span>
            </button>
          );
        })}
      </div>

      {/* Leyenda minimalista + estado en vivo */}
      <div className="legend-row">
        <div className="legend-pill" aria-hidden="true">
          <span><i className="leg-dot green" /> Trabajando</span>
          <span><i className="leg-dot blue" /> En pausa</span>
        </div>
        {workingSpecs.length > 0 && (
          <div className="legend-live-pill">
            <span className="live-pulse-dot" />
            <span>
              {workingSpecs.map((s) => `${s.step}. ${s.name}`).join(' · ')}
            </span>
          </div>
        )}
      </div>

      {/* Controles de cámara 3D */}
      <div className="zoom-cluster" role="group" aria-label="Controles de cámara 3D">
        <button
          type="button"
          className="zoom-seg-btn"
          onClick={() => controlsApiRef.current.reset()}
          aria-label="Centrar vista 3D"
        >
          <RotateCcw size={15} />
        </button>
        <span className="zoom-divider" aria-hidden="true" />
        <button
          type="button"
          className="zoom-seg-btn"
          onClick={() => controlsApiRef.current.zoom(1.22)}
          aria-label="Alejar"
        >
          <ZoomOut size={16} />
        </button>
        <span className="zoom-divider" aria-hidden="true" />
        <button
          type="button"
          className="zoom-seg-btn"
          onClick={() => controlsApiRef.current.zoom(0.82)}
          aria-label="Acercar"
        >
          <ZoomIn size={16} />
        </button>
      </div>
    </div>
  );
}
