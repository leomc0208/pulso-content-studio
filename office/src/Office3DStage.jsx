import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  STATUS_COLORS,
  createChair,
  createCharacter,
  createDesk,
  createMonitor,
  createPlant,
  createSoftboxLight,
  makeDeckGridTexture,
  makeScreenTexture,
  makeWoodTexture,
  resolveRoomState,
} from './office3d/sceneAssets.js';

const ROOM_SPECS = [
  {
    id: 'director',
    name: 'Planificador',
    x: -3.0,
    z: -1.95,
    w: 2.55,
    d: 2.35,
    walls: { back: true, left: true, right: false },
    shirtColor: 0x1e3a8a,
    hairColor: 0x1f2937,
    accessory: 'glasses',
    standing: false,
  },
  {
    id: 'guionista',
    name: 'Guionista',
    x: 3.0,
    z: -1.95,
    w: 2.55,
    d: 2.35,
    walls: { back: true, left: false, right: true },
    shirtColor: 0x6d28d9,
    hairColor: 0x3b2314,
    accessory: 'none',
    standing: false,
  },
  {
    id: 'visual',
    name: 'Productor',
    x: 0,
    z: -0.05,
    w: 3.0,
    d: 2.75,
    elevated: true,
    walls: { back: true, left: false, right: false },
    shirtColor: 0x0f766e,
    hairColor: 0x111827,
    accessory: 'none',
    standing: true,
  },
  {
    id: 'qa',
    name: 'QA',
    x: -2.85,
    z: 1.85,
    w: 2.5,
    d: 2.25,
    walls: { back: false, left: true, right: false },
    shirtColor: 0x0369a1,
    hairColor: 0x451a03,
    accessory: 'glasses',
    standing: false,
  },
  {
    id: 'publicador',
    name: 'Publicador',
    x: 2.85,
    z: 1.85,
    w: 2.5,
    d: 2.25,
    walls: { back: false, left: false, right: true },
    shirtColor: 0xbe123c,
    hairColor: 0x1e293b,
    accessory: 'headphones',
    standing: false,
  },
];

function shortMiniMessage(agent) {
  const state = resolveRoomState(agent);
  const task = (agent?.current_task || '').trim();
  if (state === 'working') {
    if (!task) return 'Trabajando…';
    return task.length > 18 ? `${task.slice(0, 16)}…` : task;
  }
  if (state === 'waiting_approval') return 'Por aprobar';
  if (state === 'error') return 'Error detectado';
  return 'En pausa';
}

function getIdealCameraPos(width, height) {
  const aspect = Math.max(0.35, width / Math.max(1, height));
  if (aspect < 0.78) {
    // Portrait iPhone framing: fill screen width nicely with 5 bold rooms + crisp floating bubbles
    const scale = Math.min(1.26, Math.max(0.96, 0.51 / aspect));
    return {
      fov: 46,
      pos: new THREE.Vector3(0.4, 14.0 * scale, 16.4 * scale),
      target: new THREE.Vector3(0, 0.35, -0.05),
    };
  }
  if (aspect < 1.15) {
    return {
      fov: 40,
      pos: new THREE.Vector3(2.2, 11.8, 13.8),
      target: new THREE.Vector3(0, 0.25, 0.0),
    };
  }
  return {
    fov: 36,
    pos: new THREE.Vector3(2.8, 8.8, 11.2),
    target: new THREE.Vector3(0, 0.3, 0.1),
  };
}

export default function Office3DStage({ agents, selectedId, onSelectAgent }) {
  const mountRef = useRef(null);
  const agentsRef = useRef(agents);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelectAgent);
  const bubbleRefs = useRef({});
  const controlsApiRef = useRef({ reset: () => {}, zoom: () => {} });
  const [webglError, setWebglError] = useState(null);

  useEffect(() => {
    agentsRef.current = agents;
  }, [agents]);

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
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070a13, 0.018);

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
    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = 1.24;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.9;
    controls.update();

    // Smooth camera reset animation state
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

    // Lighting setup
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.25);
    keyLight.position.set(7, 13, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-8, 7, -9);
    scene.add(rimLight);

    // Procedural textures
    const woodTex = makeWoodTexture('#2e221b', '#443227');
    const deskTex = makeWoodTexture('#5c3f2e', '#75523c');
    const deckTex = makeDeckGridTexture();
    const texturesToDispose = [woodTex, deskTex, deckTex];

    // Floating architectural HQ foundation slab
    const plinthMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.78,
      metalness: 0.25,
    });
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(9.4, 0.42, 6.85, 3, 0.14), plinthMat);
    plinth.position.set(0, -0.22, -0.05);
    plinth.receiveShadow = true;
    scene.add(plinth);

    const baseTrim = new THREE.Mesh(
      new RoundedBoxGeometry(9.52, 0.08, 6.97, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 })
    );
    baseTrim.position.set(0, -0.34, -0.05);
    scene.add(baseTrim);

    // Subtle dark glass connector walkways to central studio
    const walkwayMat = new THREE.MeshStandardMaterial({
      color: 0x172033,
      roughness: 0.45,
      metalness: 0.35,
    });
    const walkways = [
      [-1.7, -1.05, 0.85, 0.45, -0.58],
      [1.7, -1.05, 0.85, 0.45, 0.58],
      [-1.7, 0.95, 0.85, 0.45, 0.55],
      [1.7, 0.95, 0.85, 0.45, -0.55],
    ];
    walkways.forEach(([wx, wz, ww, wd, ry]) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.035, wd), walkwayMat);
      strip.position.set(wx, 0.02, wz);
      strip.rotation.y = ry;
      strip.receiveShadow = true;
      scene.add(strip);
    });

    // Ambient floating dust motes
    const moteCount = 60;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 12;
      motePos[i * 3 + 1] = 0.4 + Math.random() * 4.2;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 8.5;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.08,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Build the 5 real rooms
    const roomRefs = {};
    const clickableMeshes = [];
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.16,
      roughness: 0.15,
      metalness: 0.4,
    });

    ROOM_SPECS.forEach((spec) => {
      const group = new THREE.Group();
      const baseY = spec.elevated ? 0.14 : 0;
      group.position.set(spec.x, baseY, spec.z);
      scene.add(group);

      const floorH = spec.elevated ? 0.22 : 0.1;
      const floorColor = spec.id === 'visual' ? 0x14382c : 0xffffff;
      const floorMat = new THREE.MeshStandardMaterial({
        color: floorColor,
        map: spec.id === 'visual' ? null : woodTex,
        roughness: 0.72,
      });
      const floor = new THREE.Mesh(new RoundedBoxGeometry(spec.w, floorH, spec.d, 2, 0.05), floorMat);
      floor.position.y = -floorH / 2 + 0.06;
      floor.receiveShadow = true;
      floor.castShadow = true;
      floor.userData.agentId = spec.id;
      group.add(floor);
      clickableMeshes.push(floor);

      // Tinted status floor wash (makes whole room visibly GREEN when working, YELLOW when paused!)
      const washMat = new THREE.MeshBasicMaterial({
        color: STATUS_COLORS.paused.hex,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        toneMapped: false,
      });
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(spec.w - 0.14, spec.d - 0.14), washMat);
      wash.rotation.x = -Math.PI / 2;
      wash.position.y = 0.065;
      group.add(wash);

      // Glowing 4-side floor perimeter strip
      const rimMat = new THREE.MeshStandardMaterial({
        color: STATUS_COLORS.paused.hex,
        emissive: STATUS_COLORS.paused.emissive,
        emissiveIntensity: 0.9,
        roughness: 0.28,
        toneMapped: false,
      });
      const rimThickness = 0.075;
      const rimY = 0.085;
      const rimFront = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.045, rimThickness), rimMat);
      rimFront.position.set(0, rimY, spec.d / 2 - rimThickness / 2);
      const rimBack = rimFront.clone();
      rimBack.position.z = -spec.d / 2 + rimThickness / 2;
      const rimLeft = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.045, spec.d), rimMat);
      rimLeft.position.set(-spec.w / 2 + rimThickness / 2, rimY, 0);
      const rimRight = rimLeft.clone();
      rimRight.position.x = spec.w / 2 - rimThickness / 2;
      group.add(rimFront, rimBack, rimLeft, rimRight);

      // Selected highlight ring on floor
      const selectRingMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const selectRing = new THREE.Mesh(new THREE.RingGeometry(Math.min(spec.w, spec.d) * 0.44, Math.min(spec.w, spec.d) * 0.49, 32), selectRingMat);
      selectRing.rotation.x = -Math.PI / 2;
      selectRing.position.y = 0.095;
      group.add(selectRing);

      // Low architectural cutaway walls + glowing status crown strip
      const wallH = 1.62;
      const wallThick = 0.1;
      const crownMeshes = [];
      if (spec.walls.back) {
        const bw = new THREE.Mesh(new THREE.BoxGeometry(spec.w, wallH, wallThick), wallMat);
        bw.position.set(0, wallH / 2 + 0.04, -spec.d / 2 + wallThick / 2);
        bw.receiveShadow = true;
        bw.castShadow = true;
        bw.userData.agentId = spec.id;
        group.add(bw);
        clickableMeshes.push(bw);

        const crown = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.06, wallThick + 0.02), rimMat);
        crown.position.set(0, wallH + 0.06, -spec.d / 2 + wallThick / 2);
        group.add(crown);
        crownMeshes.push(crown);
      }
      if (spec.walls.left) {
        const lw = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, spec.d), wallMat);
        lw.position.set(-spec.w / 2 + wallThick / 2, wallH / 2 + 0.04, 0);
        lw.receiveShadow = true;
        lw.castShadow = true;
        lw.userData.agentId = spec.id;
        group.add(lw);
        clickableMeshes.push(lw);

        const crown = new THREE.Mesh(new THREE.BoxGeometry(wallThick + 0.02, 0.06, spec.d), rimMat);
        crown.position.set(-spec.w / 2 + wallThick / 2, wallH + 0.06, 0);
        group.add(crown);
        crownMeshes.push(crown);
      }
      if (spec.walls.right) {
        const rw = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, spec.d), wallMat);
        rw.position.set(spec.w / 2 - wallThick / 2, wallH / 2 + 0.04, 0);
        rw.receiveShadow = true;
        rw.castShadow = true;
        rw.userData.agentId = spec.id;
        group.add(rw);
        clickableMeshes.push(rw);

        const crown = new THREE.Mesh(new THREE.BoxGeometry(wallThick + 0.02, 0.06, spec.d), rimMat);
        crown.position.set(spec.w / 2 - wallThick / 2, wallH + 0.06, 0);
        group.add(crown);
        crownMeshes.push(crown);
      }

      // Low sleek front glass balustrade for architectural depth
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.44, 0.34, 0.03), glassMat);
      frontGlass.position.set(-spec.w * 0.28, 0.22, spec.d / 2 - 0.04);
      group.add(frontGlass);

      // Room status PointLight illuminating the entire interior
      const roomLight = new THREE.PointLight(STATUS_COLORS.paused.hex, STATUS_COLORS.paused.lightIntensity, 5.2, 1.5);
      roomLight.position.set(0, 1.85, 0.2);
      group.add(roomLight);

      // Room-specific props & furniture
      const screenTex = makeScreenTexture(spec.id);
      texturesToDispose.push(screenTex);

      let charObj;
      let spinProp = null;

      if (spec.id === 'visual') {
        // Central Chroma Video Production Studio
        const stageMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.55 });
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.14, 28), stageMat);
        pedestal.position.set(0, 0.12, 0.12);
        pedestal.receiveShadow = true;
        pedestal.userData.agentId = spec.id;
        group.add(pedestal);
        clickableMeshes.push(pedestal);

        const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.03, 10, 32), rimMat);
        haloRing.rotation.x = Math.PI / 2;
        haloRing.position.set(0, 0.2, 0.12);
        group.add(haloRing);
        spinProp = haloRing;

        // Large vertical/wide studio display screen on back wall
        const bigMon = createMonitor(screenTex, 1.68, 0.96);
        bigMon.group.position.set(0, 0.52, -1.16);
        group.add(bigMon.group);

        // Two angled softbox studio lights
        const sbL = createSoftboxLight();
        sbL.position.set(-1.05, 0.05, -0.35);
        sbL.rotation.y = 0.72;
        const sbR = createSoftboxLight();
        sbR.position.set(1.05, 0.05, -0.35);
        sbR.rotation.y = -0.72;
        group.add(sbL, sbR);

        // Standing Productor character
        charObj = createCharacter({
          shirtColor: spec.shirtColor,
          hairColor: spec.hairColor,
          standing: true,
        });
        charObj.root.position.set(0, 0.19, 0.14);
        group.add(charObj.root);
      } else {
        // Desk + monitor + chair + room accent props
        const desk = createDesk(1.55, 0.68, deskTex);
        desk.position.set(0, 0.06, -0.45);
        group.add(desk);

        const mon = createMonitor(screenTex, spec.id === 'director' ? 1.15 : 0.85, 0.52);
        mon.group.position.set(0, 0.75, -0.62);
        group.add(mon.group);

        if (spec.id === 'director') {
          const sideMonL = createMonitor(screenTex, 0.52, 0.36);
          sideMonL.group.position.set(-0.68, 0.75, -0.5);
          sideMonL.group.rotation.y = 0.42;
          group.add(sideMonL.group);
          const plant = createPlant(0.82);
          plant.position.set(-0.98, 0.06, 0.62);
          group.add(plant);
        } else if (spec.id === 'guionista') {
          // Storyboard / corkboard + lamp on right
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, 0.62, 0.05),
            new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })
          );
          board.position.set(0.35, 1.15, -1.08);
          group.add(board);
          const notesColors = [0xfde047, 0x34d399, 0xfb7185, 0x38bdf8];
          notesColors.forEach((nc, i) => {
            const note = new THREE.Mesh(
              new THREE.BoxGeometry(0.16, 0.16, 0.02),
              new THREE.MeshStandardMaterial({ color: nc, roughness: 0.6 })
            );
            note.position.set(0.05 + (i % 2) * 0.28, 1.24 - Math.floor(i / 2) * 0.22, -1.04);
            group.add(note);
          });
          const plant = createPlant(0.75);
          plant.position.set(0.92, 0.06, 0.62);
          group.add(plant);
        } else if (spec.id === 'qa') {
          // Server rack + glowing inspection beacon
          const rack = new THREE.Mesh(
            new RoundedBoxGeometry(0.46, 1.22, 0.48, 2, 0.04),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.6 })
          );
          rack.position.set(-0.92, 0.66, -0.52);
          rack.castShadow = true;
          group.add(rack);
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.03), rimMat);
          led.position.set(-0.92, 1.02, -0.27);
          group.add(led);
        } else if (spec.id === 'publicador') {
          // Mini launch antenna beacon pulsing on right corner
          const base = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.26, 0.18, 12),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
          );
          base.position.set(0.92, 0.15, -0.58);
          group.add(base);
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.14, 0.44, 12),
            new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 })
          );
          cone.position.set(0.92, 0.46, -0.58);
          group.add(cone);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), rimMat);
          orb.position.set(0.92, 0.74, -0.58);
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
        charObj.root.position.set(0, 0.22, 0.24);
        charObj.root.rotation.y = Math.PI;
        group.add(charObj.root);
      }

      // Attach invisible generous hit-box per room so tapping anywhere on the room feels effortless on iPhone
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w, 1.9, spec.d),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.y = 0.95;
      hitBox.userData.agentId = spec.id;
      group.add(hitBox);
      clickableMeshes.push(hitBox);

      // Anchor right above character/room for the crisp HTML mini-message bubble
      const anchor = new THREE.Vector3(spec.x, baseY + (spec.elevated ? 2.26 : 2.12), spec.z - 0.1);

      roomRefs[spec.id] = {
        spec,
        group,
        washMat,
        rimMat,
        roomLight,
        selectRingMat,
        charObj,
        spinProp,
        anchor,
        curColor: new THREE.Color(STATUS_COLORS.paused.hex),
        curEmissive: new THREE.Color(STATUS_COLORS.paused.emissive),
      };
    });

    // Raycasting for tap-to-inspect (ignores OrbitControls drags!)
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
      if (Math.hypot(dx, dy) > 8) return; // Was a camera drag, not a tap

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

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (!w || !h) return;
      const nextIdeal = getIdealCameraPos(w, h);
      camera.fov = nextIdeal.fov;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop (lerps room colors green/yellow/red + animates characters + projects 2D bubbles)
    const clock = new THREE.Clock();
    const targetColor = new THREE.Color();
    const targetEmissive = new THREE.Color();
    const projVec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (cameraGoal) {
        camera.position.lerp(cameraGoal.pos, 0.1);
        controls.target.lerp(cameraGoal.target, 0.1);
        if (camera.position.distanceTo(cameraGoal.pos) < 0.08) {
          cameraGoal = null;
        }
      }

      controls.update();

      // Gentle float on dust motes
      motes.rotation.y = t * 0.025;
      motes.position.y = Math.sin(t * 0.4) * 0.14;

      const curAgents = agentsRef.current || [];
      const activeId = selectedIdRef.current;
      const canvasW = renderer.domElement.clientWidth || 1;
      const canvasH = renderer.domElement.clientHeight || 1;

      ROOM_SPECS.forEach((spec, idx) => {
        const ref = roomRefs[spec.id];
        const agent = curAgents.find((a) => a.id === spec.id);
        const stateKey = resolveRoomState(agent);
        const palette = STATUS_COLORS[stateKey];
        const pulse = stateKey === 'working'
          ? 0.85 + Math.sin(t * 4.2 + idx) * 0.25
          : stateKey === 'waiting_approval'
          ? 0.88 + Math.sin(t * 3.0 + idx) * 0.22
          : stateKey === 'error'
          ? 0.65 + Math.abs(Math.sin(t * 6.5)) * 0.55
          : 0.92 + Math.sin(t * 1.4 + idx) * 0.08;

        // Smooth color transitions (green when working, yellow when paused!)
        targetColor.setHex(palette.hex);
        targetEmissive.setHex(palette.emissive);
        ref.curColor.lerp(targetColor, 0.09);
        ref.curEmissive.lerp(targetEmissive, 0.09);

        ref.rimMat.color.copy(ref.curColor);
        ref.rimMat.emissive.copy(ref.curEmissive);
        ref.rimMat.emissiveIntensity = palette.rimIntensity * pulse;

        ref.washMat.color.copy(ref.curColor);
        ref.washMat.opacity = palette.washOpacity * pulse;

        ref.roomLight.color.copy(ref.curColor);
        ref.roomLight.intensity = palette.lightIntensity * pulse;

        ref.selectRingMat.opacity = activeId === spec.id ? 0.55 + Math.sin(t * 4) * 0.2 : 0;

        // Animate 3D character based on state
        const c = ref.charObj;
        if (stateKey === 'working') {
          c.bodyPivot.position.y = Math.abs(Math.sin(t * 5.2 + idx)) * 0.03;
          c.headPivot.rotation.x = 0.08 + Math.sin(t * 6 + idx) * 0.06;
          c.headPivot.rotation.y = Math.sin(t * 1.8 + idx) * 0.14;
          c.leftArmPivot.rotation.x = -0.85 + Math.sin(t * 11 + idx) * 0.24;
          c.rightArmPivot.rotation.x = -0.85 + Math.cos(t * 11 + idx) * 0.24;
          c.rightArmPivot.rotation.z = 0;
        } else if (stateKey === 'waiting_approval') {
          c.bodyPivot.position.y = Math.sin(t * 2.4) * 0.025;
          c.headPivot.rotation.x = -0.04;
          c.headPivot.rotation.y = Math.sin(t * 1.5) * 0.18;
          c.leftArmPivot.rotation.x = -0.15;
          c.rightArmPivot.rotation.x = -2.35;
          c.rightArmPivot.rotation.z = -0.35 + Math.sin(t * 5.5) * 0.3;
        } else if (stateKey === 'error') {
          c.bodyPivot.position.y = 0;
          c.headPivot.rotation.y = Math.sin(t * 12) * 0.2;
          c.headPivot.rotation.x = 0.08;
          c.leftArmPivot.rotation.x = -0.5;
          c.rightArmPivot.rotation.x = -0.5;
          c.rightArmPivot.rotation.z = 0;
        } else {
          // Paused / idle calm breathing
          c.bodyPivot.position.y = Math.sin(t * 1.6 + idx) * 0.015;
          c.headPivot.rotation.x = 0.02;
          c.headPivot.rotation.y = Math.sin(t * 0.9 + idx) * 0.09;
          c.leftArmPivot.rotation.x = -0.22;
          c.rightArmPivot.rotation.x = -0.22;
          c.rightArmPivot.rotation.z = 0;
        }

        if (ref.spinProp) {
          if (spec.id === 'visual') {
            ref.spinProp.scale.setScalar(1 + Math.sin(t * (stateKey === 'working' ? 4.5 : 1.8)) * 0.04);
          } else {
            ref.spinProp.position.y = 0.74 + Math.sin(t * 3.2) * 0.045;
          }
        }

        // Project anchor point directly to screen coordinates for crisp floating mini-message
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

  return (
    <div className="stage-3d-root">
      <div ref={mountRef} className="stage-3d-canvas" />

      {/* Mini-mensajes 3D flotando encima de cada sala */}
      <div className="bubbles-3d-layer">
        {ROOM_SPECS.map((spec) => {
          const agent = agents.find((a) => a.id === spec.id);
          const stateKey = resolveRoomState(agent);
          const isSelected = selectedId === spec.id;
          return (
            <button
              key={spec.id}
              type="button"
              ref={(node) => {
                bubbleRefs.current[spec.id] = node;
              }}
              className={`bubble-3d state-${stateKey} ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectAgent(spec.id)}
              aria-label={`Ver qué está haciendo ${spec.name}`}
            >
              <span className="bubble-3d-head">
                <span className={`bubble-3d-dot state-${stateKey}`} />
                <strong>{spec.name}</strong>
              </span>
              <span className="bubble-3d-msg">{shortMiniMessage(agent)}</span>
            </button>
          );
        })}
      </div>

      {/* Leyenda mínima de colores */}
      <div className="legend-pill" aria-hidden="true">
        <span><i className="leg-dot green" /> Trabajando</span>
        <span><i className="leg-dot yellow" /> En pausa</span>
      </div>

      {/* Controles 3D compactos */}
      <div className="zoom-hud">
        <button
          type="button"
          className="zoom-btn"
          onClick={() => controlsApiRef.current.reset()}
          aria-label="Centrar vista 3D"
        >
          <RotateCcw size={15} />
        </button>
        <button
          type="button"
          className="zoom-btn"
          onClick={() => controlsApiRef.current.zoom(1.22)}
          aria-label="Alejar"
        >
          <ZoomOut size={16} />
        </button>
        <button
          type="button"
          className="zoom-btn"
          onClick={() => controlsApiRef.current.zoom(0.82)}
          aria-label="Acercar"
        >
          <ZoomIn size={16} />
        </button>
      </div>
    </div>
  );
}
