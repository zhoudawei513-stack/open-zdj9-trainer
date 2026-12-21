import * as THREE from 'three';
import { createZdj9ModelAdapter } from './zdj9ModelAdapter.js';

/**
 * Extended single-turnout outdoor signaling training scene:
 *  - Identical-orientation 12-assembly ZDJ9 C-machine (1st traction, NO trailing protector)
 *    and ZDJ9 D-machine (2nd traction, behind C toward frog, WITH central 28kN trailing protector)
 *  - Dedicated HZ-12 waterproof cable terminal box for EACH machine (dual Wago strips,
 *    grounding busbar, green twin-resistor/dual-diode PCB)
 *  - Concrete walkway + ballast roadbed + recessed concrete machine pits
 *  - 7.5 m extended straight main rails, tapered movable switch blades, curved diverging
 *    branch rails, and full frog/crossing (岔心/辙叉) with wing rails & guard rails.
 */
export const CAMERA_PRESETS = {
  overview: {
    label: '总览视角',
    pos: [-2.05, 2.32, 2.95],
    target: [0.30, 0.88, -1.18]
  },
  top_inside: {
    label: 'C机内腔',
    pos: [-0.46, 1.72, 0.72],
    target: [-0.48, 0.92, 0.52]
  },
  gap_closeup: {
    label: '缺口特写',
    pos: [-0.14, 1.48, 0.635],
    target: [-0.34, 0.96, 0.635]
  },
  gap_c_macro: {
    label: '一牵缺口微距',
    pos: [-0.14, 1.48, 0.635],
    target: [-0.34, 0.96, 0.635]
  },
  gap_d_macro: {
    label: '二牵缺口微距',
    pos: [-0.14, 1.48, -0.565],
    target: [-0.34, 0.96, -0.565]
  },
  exploded: {
    label: '爆炸全景',
    pos: [-1.62, 1.58, 1.72],
    target: [-0.30, 1.02, 0.52]
  },
  cable_box: {
    label: 'C机电缆盒',
    pos: [-0.74, 1.48, 1.54],
    target: [-0.52, 0.89, 1.22]
  },
  d_cable_box: {
    label: 'D机电缆盒',
    pos: [-0.74, 1.48, -1.06],
    target: [-0.52, 0.89, -1.38]
  },
  linkage: {
    label: '四杆连接',
    pos: [0.18, 1.48, 1.24],
    target: [0.38, 0.92, 0.52]
  },
  d_machine: {
    label: 'D机二牵',
    pos: [-1.36, 1.58, 0.16],
    target: [-0.36, 0.94, -0.68]
  },
  frog: {
    label: '道岔岔心',
    pos: [-0.78, 2.28, -1.48],
    target: [0.82, 0.88, -3.72]
  },
  bolts: {
    label: '螺栓检查',
    pos: [-1.18, 1.38, 1.26],
    target: [-0.15, 0.90, 0.52]
  },
  crank: {
    label: '手摇孔',
    pos: [-1.55, 1.72, 1.38],
    target: [-0.28, 0.96, 0.46]
  },
  stroke_c_macro: {
    label: '一牵开程特写',
    pos: [0.64, 1.54, 0.62],
    target: [0.62, 0.96, 0.58]
  },
  stroke_d_macro: {
    label: '二牵开程特写',
    pos: [0.64, 1.54, -0.58],
    target: [0.62, 0.96, -0.60]
  },
  hammer_closeup: {
    label: '试验锤特写',
    pos: [0.46, 1.38, 1.18],
    target: [0.05, 1.04, 0.88]
  },
  hammer_d_closeup: {
    label: '二牵6mm特写',
    pos: [0.46, 1.38, -0.22],
    target: [0.05, 1.04, -0.52]
  }
};

function createBladeEngraveTexture(label) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0, '#cfd6df');
  g.addColorStop(0.5, '#e6ecf3');
  g.addColorStop(1, '#b8c2ce');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  // Subtle brushed metal grain
  ctx.strokeStyle = 'rgba(70, 82, 98, 0.12)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 128; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(60, 72, 88, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#242b35';
  ctx.font = '800 54px "Consolas", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteelRulerTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#dce3ec');
  g.addColorStop(0.5, '#eef3f8');
  g.addColorStop(1, '#c4cdd8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = '#18202c';
  ctx.strokeStyle = '#18202c';
  ctx.font = '700 22px Consolas, monospace';
  ctx.textAlign = 'center';
  const maxMm = 200;
  for (let mm = 0; mm <= maxMm; mm++) {
    const x = 32 + (mm / maxMm) * 960;
    const is10 = mm % 10 === 0;
    const is5 = mm % 5 === 0;
    ctx.lineWidth = is10 ? 2.6 : 1.3;
    const h = is10 ? 44 : is5 ? 30 : 18;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x, 128 - (is10 ? 28 : 14));
    ctx.stroke();
    if (is10 && mm % 20 === 0) {
      ctx.fillText(String(mm), x, 72);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHz12LidTexture(text = 'HZ-12') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#363d48';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(20, 24, 30, 0.72)';
  ctx.lineWidth = 20;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.strokeStyle = 'rgba(130, 142, 160, 0.26)';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 416, 416);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 72px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = 'rgba(18, 22, 28, 0.85)';
  ctx.fillText(text, 259, 259);
  ctx.fillStyle = 'rgba(128, 138, 154, 0.75)';
  ctx.fillText(text, 253, 253);
  ctx.fillStyle = '#4c5666';
  ctx.fillText(text, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWagoStripLabelTexture(startNum) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e6ecf2';
  ctx.fillRect(0, 0, 512, 64);
  ctx.strokeStyle = '#9aa5b4';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 22px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = 512 / 12;
  for (let i = 0; i < 12; i++) {
    const x = i * step;
    if (i > 0) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 64);
      ctx.stroke();
    }
    ctx.fillText(String(startNum + i), x + step / 2, 33);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBenchScene(scene) {
  const root = new THREE.Group();
  root.name = 'ZDJ9_Turnout_Outdoor_Scene';
  scene.add(root);

  scene.background = new THREE.Color(0x0a1019);
  scene.fog = new THREE.Fog(0x0a1019, 14.0, 36.0);

  // Extended industrial ground plane & grid
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({ color: 0x0d1420, roughness: 0.90, metalness: 0.12 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const grid = new THREE.GridHelper(28, 56, 0x24374f, 0x152233);
  grid.position.y = 0.002;
  root.add(grid);

  // Three-point studio outdoor lighting covering the full 7.5m turnout
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x1e2636, 1.05));

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
  keyLight.position.set(-3.2, 6.2, 3.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -6.5;
  keyLight.shadow.camera.right = 6.5;
  keyLight.shadow.camera.top = 6.5;
  keyLight.shadow.camera.bottom = -6.5;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x8ec5ff, 0.78);
  fillLight.position.set(4.5, 3.2, 2.0);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffe1aa, 0.85);
  rimLight.position.set(1.2, 3.0, -5.5);
  scene.add(rimLight);

  // Shared industrial PBR materials
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x6c737d, roughness: 0.90, metalness: 0.05 });
  const concreteCurbMat = new THREE.MeshStandardMaterial({ color: 0x868d98, roughness: 0.84, metalness: 0.06 });
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x383d46, roughness: 0.96, metalness: 0.04 });
  const steelDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e242f, roughness: 0.44, metalness: 0.78 });
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x9aa5b4, roughness: 0.24, metalness: 0.9 });
  const railBrightMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.18, metalness: 0.94 });
  const brassBladeMat = new THREE.MeshStandardMaterial({ color: 0xe0b354, roughness: 0.28, metalness: 0.86 });
  const steelSleeperMat = new THREE.MeshStandardMaterial({ color: 0x7c8694, roughness: 0.40, metalness: 0.74 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x565e6a, roughness: 0.86 });
  const fastenerMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.65, metalness: 0.5 });

  // benchGroup rotated -90 deg around Y:
  //   bench +X -> world +Z (Foreground: switch toe)
  //   bench -X -> world -Z (Background: frog / crossing nose)
  //   bench +Z -> world -X (Left: BOTH C & D ZDJ9 machines & HZ-12 boxes)
  //   bench -Z -> world +X (Right: curved diverging rails)
  const benchGroup = new THREE.Group();
  benchGroup.name = 'TurnoutBenchGroup';
  benchGroup.rotation.y = -Math.PI / 2;
  root.add(benchGroup);

  // 1) Ballast roadbed widening smoothly from switch toe to frog/crossing
  const ballastShape = new THREE.Shape();
  ballastShape.moveTo(2.05, 0.35);
  ballastShape.lineTo(2.05, -1.25);
  ballastShape.lineTo(-1.35, -1.25);
  ballastShape.lineTo(-5.85, -2.75);
  ballastShape.lineTo(-5.85, 0.35);
  ballastShape.closePath();
  const ballastGeo = new THREE.ExtrudeGeometry(ballastShape, { depth: 0.78, bevelEnabled: false });
  ballastGeo.rotateX(Math.PI / 2);
  const ballastMesh = new THREE.Mesh(ballastGeo, ballastMat);
  ballastMesh.position.y = 0.79;
  ballastMesh.receiveShadow = true;
  benchGroup.add(ballastMesh);

  // 2) Left concrete operator walkway & recessed machine pit curbs (matches field photo)
  const walkwaySlab = new THREE.Mesh(new THREE.BoxGeometry(4.40, 0.79, 1.48), concreteMat);
  walkwaySlab.position.set(-0.05, 0.395, 0.96);
  walkwaySlab.receiveShadow = true;
  benchGroup.add(walkwaySlab);

  const farWalkway = new THREE.Mesh(new THREE.BoxGeometry(3.60, 0.79, 0.78), concreteMat);
  farWalkway.position.set(-4.05, 0.395, 0.62);
  farWalkway.receiveShadow = true;
  benchGroup.add(farWalkway);

  // Subtle concrete foundation curb frames framing C-machine & D-machine pits
  [0.52, -0.68].forEach((mx) => {
    const pitBackCurb = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.07), concreteCurbMat);
    pitBackCurb.position.set(mx, 0.825, 1.04);
    benchGroup.add(pitBackCurb);
    const pitLeftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.84), concreteCurbMat);
    pitLeftCurb.position.set(mx - 0.50, 0.825, 0.62);
    benchGroup.add(pitLeftCurb);
    const pitRightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.84), concreteCurbMat);
    pitRightCurb.position.set(mx + 0.50, 0.825, 0.62);
    benchGroup.add(pitRightCurb);
  });

  // Subtle curb border along left walkway edge
  const walkwayEdge = new THREE.Mesh(new THREE.BoxGeometry(7.90, 0.045, 0.08), concreteCurbMat);
  walkwayEdge.position.set(-1.90, 0.812, 0.22);
  benchGroup.add(walkwayEdge);

  // Yellow safety stripe at foreground toe edge
  const toeTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.02, 2.95),
    new THREE.MeshStandardMaterial({ color: 0xf5c662, roughness: 0.45 })
  );
  toeTrim.position.set(2.03, 0.80, 0.22);
  benchGroup.add(toeTrim);

  // 3) Curved diverging track geometry (smooth quadratic departing from switch heel X=-1.35)
  const DIV_START_X = -1.35;
  const DIV_END_X = -5.65;
  const DIV_LEN = DIV_START_X - DIV_END_X; // 4.30 m
  const zDivOuter = (x) => {
    const t = THREE.MathUtils.clamp((DIV_START_X - x) / DIV_LEN, 0, 1);
    // Passes directly through right straight rail (z = -0.74) at x = -3.70 (frog nose!)
    return -0.05 - 0.90 * t - 0.66 * t * t;
  };
  const zDivInner = (x) => zDivOuter(x) - 0.72; // exact 0.72 m gauge

  // 4) 19 Concrete Turnout Sleepers (extending smoothly past X = -1.35 to carry both tracks)
  for (let i = 0; i < 19; i++) {
    const sx = 1.75 - i * 0.40;
    const isDivergingZone = sx < -1.25;
    const minZ = isDivergingZone ? zDivInner(sx) - 0.22 : -0.92;
    const maxZ = 0.14;
    const sLen = maxZ - minZ;
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.068, sLen), sleeperMat);
    sleeper.position.set(sx, 0.836, (minZ + maxZ) / 2);
    sleeper.castShadow = true;
    sleeper.receiveShadow = true;
    benchGroup.add(sleeper);

    // Slide plates & clips on straight rails
    [-0.72, -0.04].forEach((rz) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.016, 0.20), railSteelMat);
      plate.position.set(sx, 0.878, rz);
      benchGroup.add(plate);
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 0.05), fastenerMat);
      clip.position.set(sx, 0.894, rz + (rz < -0.38 ? -0.062 : 0.062));
      benchGroup.add(clip);
    });
  }

  // 5) Full-length Straight Main Stock & Through Rails (7.50m: X=+1.85 to -5.65)
  [-0.74, -0.02].forEach((rz) => {
    const rLen = 7.50;
    const rMidX = (1.85 - 5.65) / 2;
    const railBase = new THREE.Mesh(new THREE.BoxGeometry(rLen, 0.014, 0.082), railSteelMat);
    railBase.position.set(rMidX, 0.892, rz);
    benchGroup.add(railBase);

    const railWeb = new THREE.Mesh(new THREE.BoxGeometry(rLen, 0.068, 0.026), railSteelMat);
    railWeb.position.set(rMidX, 0.930, rz);
    railWeb.castShadow = true;
    benchGroup.add(railWeb);

    const railHead = new THREE.Mesh(new THREE.BoxGeometry(rLen, 0.028, 0.058), railBrightMat);
    railHead.position.set(rMidX, 0.974, rz);
    benchGroup.add(railHead);
  });

  // 6) Segmented Curved Diverging Branch Rails (28 smooth segments from heel X=-1.35 to -5.65)
  const buildCurvedRail = (zFn) => {
    const segs = 28;
    for (let i = 0; i < segs; i++) {
      const x0 = THREE.MathUtils.lerp(DIV_START_X, DIV_END_X, i / segs);
      const x1 = THREE.MathUtils.lerp(DIV_START_X, DIV_END_X, (i + 1) / segs);
      const z0 = zFn(x0);
      const z1 = zFn(x1);
      const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.012;
      const angleY = -Math.atan2(z1 - z0, x1 - x0);
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;

      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = angleY;
      const b = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.014, 0.080), railSteelMat);
      b.position.y = 0.892;
      g.add(b);
      const w = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.068, 0.024), railSteelMat);
      w.position.y = 0.930;
      g.add(w);
      const h = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.028, 0.056), railBrightMat);
      h.position.y = 0.974;
      g.add(h);
      benchGroup.add(g);
    }
  };
  buildCurvedRail(zDivOuter);
  buildCurvedRail(zDivInner);

  // 7) Authentic Turnout Frog / Crossing Assembly (岔心/辙叉总成 at X=-3.70, Z=-0.74)
  const FROG_X = -3.70;
  const FROG_Z = -0.74;
  const frogGroup = new THREE.Group();
  frogGroup.name = 'Turnout_Frog_Crossing';
  frogGroup.position.set(FROG_X, 0, FROG_Z);
  benchGroup.add(frogGroup);

  // Heavy cast-iron frog baseplate
  const frogBaseplate = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.022, 0.48), steelDarkMat);
  frogBaseplate.position.set(-0.08, 0.882, 0.0);
  frogBaseplate.receiveShadow = true;
  frogGroup.add(frogBaseplate);

  // V-shaped Point of Frog / Crossing Nose (心轨尖端)
  const noseShape = new THREE.Shape();
  noseShape.moveTo(0.18, 0.0);
  noseShape.lineTo(-0.56, 0.032);
  noseShape.lineTo(-0.56, -0.22);
  noseShape.closePath();
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, { depth: 0.072, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2 });
  noseGeo.rotateX(Math.PI / 2);
  const noseMesh = new THREE.Mesh(noseGeo, railBrightMat);
  noseMesh.position.set(0.0, 0.985, 0.0);
  noseMesh.castShadow = true;
  frogGroup.add(noseMesh);

  // Twin flared Wing Rails (左右翼轨) flanking the frog throat
  const wingLeft = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.072, 0.036), railBrightMat);
  wingLeft.position.set(0.28, 0.946, 0.056);
  wingLeft.rotation.y = -0.05;
  frogGroup.add(wingLeft);
  const wingRight = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.072, 0.036), railBrightMat);
  wingRight.position.set(0.26, 0.946, -0.095);
  wingRight.rotation.y = -0.32;
  frogGroup.add(wingRight);

  // Straight Check / Guard Rail (直股护轨) parallel inside left main rail
  const guardStraight = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.072, 0.032), railSteelMat);
  guardStraight.position.set(FROG_X, 0.946, -0.095);
  benchGroup.add(guardStraight);
  [FROG_X + 0.72, FROG_X - 0.72].forEach((gx, idx) => {
    const flare = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.072, 0.030), railSteelMat);
    flare.position.set(gx, 0.946, -0.118);
    flare.rotation.y = idx === 0 ? 0.24 : -0.24;
    benchGroup.add(flare);
  });

  // Curved Check / Guard Rail (右侧曲股护轮轨) symmetric & parallel inside diverging rail (zDivInner + 0.080)
  const gcStartX = -3.05;
  const gcEndX = -4.35;
  const gcSegs = 8;
  for (let i = 0; i < gcSegs; i++) {
    const x0 = THREE.MathUtils.lerp(gcStartX, gcEndX, i / gcSegs);
    const x1 = THREE.MathUtils.lerp(gcStartX, gcEndX, (i + 1) / gcSegs);
    const z0 = zDivInner(x0) + 0.080;
    const z1 = zDivInner(x1) + 0.080;
    const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.008;
    const angY = -Math.atan2(z1 - z0, x1 - x0);
    const gSeg = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.072, 0.032), railSteelMat);
    gSeg.position.set((x0 + x1) / 2, 0.946, (z0 + z1) / 2);
    gSeg.rotation.y = angY;
    benchGroup.add(gSeg);
  }
  // Inward-flared ends on right curved guard rail mirroring left guard rail
  [
    { x: gcStartX + 0.08, xRef: gcStartX, flareSign: -1 },
    { x: gcEndX - 0.08, xRef: gcEndX, flareSign: 1 }
  ].forEach(({ x, xRef, flareSign }) => {
    const dx = 0.1;
    const dz = zDivInner(xRef + dx) - zDivInner(xRef);
    const baseAngY = -Math.atan2(dz, dx);
    const flare = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.072, 0.030), railSteelMat);
    flare.position.set(x, 0.946, zDivInner(x) + 0.106);
    flare.rotation.y = baseAngY + flareSign * 0.24;
    benchGroup.add(flare);
  });

  // 8) Tapered Movable Switch Blades (尖轨: toe X=+1.05 -> heel X=-1.35, 2.40m long)
  const POS_NORMAL_Z = -0.43;
  const POS_REVERSE_Z = -0.33;
  const movableBlades = new THREE.Group();
  movableBlades.position.set(0.0, 0.932, POS_NORMAL_Z);
  benchGroup.add(movableBlades);

  [-0.27, 0.27].forEach((bz) => {
    const bladeMain = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.064, 0.026), brassBladeMat);
    bladeMain.position.set(-0.275, 0, bz);
    bladeMain.castShadow = true;
    movableBlades.add(bladeMain);
    // Tapered switch blade toe
    const bladeTip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.056, 0.014), brassBladeMat);
    bladeTip.position.set(0.92, -0.002, bz);
    movableBlades.add(bladeTip);
  });

  // Rail braces & top-iron spacer blocks (顶铁) along switch blades
  [1.05, 0.65, 0.25, -0.15, -0.55, -0.95].forEach((sx) => {
    [-0.81, 0.05].forEach((bz) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.038, 0.065), steelDarkMat);
      brace.position.set(sx, 0.898, bz);
      benchGroup.add(brace);
    });
  });
  [0.72, 0.12, -0.48, -0.98].forEach((tx) => {
    const spF = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.044, 0.022), steelDarkMat);
    spF.position.set(tx, 0.928, -0.715);
    benchGroup.add(spF);
    const spN = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.044, 0.022), steelDarkMat);
    spN.position.set(tx, 0.928, -0.045);
    benchGroup.add(spN);
  });

  // 9) Steel channel ties supporting BOTH C-machine (+0.52) and D-machine (-0.68)
  const C_X = 0.52;
  const D_X = -0.68;
  [C_X - 0.25, C_X + 0.25, D_X - 0.25, D_X + 0.25].forEach((bx) => {
    const steelTiePlate = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.032, 1.76), steelSleeperMat);
    steelTiePlate.position.set(bx, 0.812, 0.02);
    steelTiePlate.castShadow = true;
    steelTiePlate.receiveShadow = true;
    benchGroup.add(steelTiePlate);
  });

  // Steel-tie hanging iron clamp plates & M22 bolts (C & D machines)
  const hangingBoltMeshes = [];
  [C_X - 0.25, C_X + 0.25, D_X - 0.25, D_X + 0.25].forEach((hx) => {
    [-0.74, -0.02].forEach((hz) => {
      const clampPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.13), steelDarkMat);
      clampPlate.position.set(hx, 0.842, hz);
      benchGroup.add(clampPlate);
      [-0.06, 0.06].forEach((ox) => {
        const nut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, 0.048, 6),
          new THREE.MeshStandardMaterial({ color: 0xdfb045, roughness: 0.28, metalness: 0.86 })
        );
        nut.position.set(hx + ox, 0.872, hz + (hz < -0.38 ? -0.045 : 0.045));
        benchGroup.add(nut);
        hangingBoltMeshes.push(nut);
      });
    });
  });

  // 10) Mount IDENTICAL-ORIENTATION Full 12-Assembly ZDJ9 Twins!
  //     C-machine (1st traction, foreground, NO central 28kN trailing protector)
  const modelAdapter = createZdj9ModelAdapter({
    source: 'procedural',
    variant: 'C',
    hasTrailingProtector: false,
    lidLabel: 'Z D J 9 - C'
  });
  const zdj9 = modelAdapter.getTwin();
  zdj9.root.position.set(C_X, 0.945, 0.50);
  zdj9.root.rotation.y = Math.PI;
  benchGroup.add(zdj9.root);

  //     D-machine (2nd traction, 1.20m behind C toward frog, SAME orientation, WITH central 28kN trailing protector)
  const dModelAdapter = createZdj9ModelAdapter({
    source: 'procedural',
    variant: 'D',
    hasTrailingProtector: true,
    lidLabel: 'Z D J 9 - D'
  });
  const zdj9D = dModelAdapter.getTwin();
  zdj9D.root.position.set(D_X, 0.945, 0.50);
  zdj9D.root.rotation.y = Math.PI;
  benchGroup.add(zdj9D.root);

  // 11) Reusable HZ-12 Waterproof Cable Terminal Box Builder (ONE box per machine!)
  const cbBodyMat = new THREE.MeshStandardMaterial({ color: 0x282e37, roughness: 0.48, metalness: 0.32 });
  const cbRubberMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.72, metalness: 0.15 });
  const cbSilverMat = new THREE.MeshStandardMaterial({ color: 0xd4dce6, roughness: 0.22, metalness: 0.88 });
  const cbWagoMat = new THREE.MeshStandardMaterial({ color: 0x9ea7b3, roughness: 0.44, metalness: 0.08 });
  const cbSlotMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, roughness: 0.65 });
  const resistorMat = new THREE.MeshStandardMaterial({ color: 0x2c5c2e, roughness: 0.28, metalness: 0.16 });
  const diodeBodyMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.36 });

  const buildHz12CableBox = (lidText) => {
    const group = new THREE.Group();
    group.name = `HZ12_${lidText}`;
    const hzW = 0.32;
    const hzD = 0.28;
    const hzH = 0.155;
    const hzT = 0.018;

    const floorM = new THREE.Mesh(new THREE.BoxGeometry(hzW, 0.022, hzD), cbBodyMat);
    floorM.position.y = 0.011;
    floorM.castShadow = true;
    floorM.receiveShadow = true;
    group.add(floorM);

    const fw = new THREE.Mesh(new THREE.BoxGeometry(hzW, hzH, hzT), cbBodyMat);
    fw.position.set(0, hzH / 2, hzD / 2 - hzT / 2);
    fw.castShadow = true;
    group.add(fw);
    const bw = new THREE.Mesh(new THREE.BoxGeometry(hzW, hzH, hzT), cbBodyMat);
    bw.position.set(0, hzH / 2, -hzD / 2 + hzT / 2);
    bw.castShadow = true;
    group.add(bw);
    const lw = new THREE.Mesh(new THREE.BoxGeometry(hzT, hzH, hzD - hzT * 2), cbBodyMat);
    lw.position.set(-hzW / 2 + hzT / 2, hzH / 2, 0);
    lw.castShadow = true;
    group.add(lw);
    const rw = new THREE.Mesh(new THREE.BoxGeometry(hzT, hzH, hzD - hzT * 2), cbBodyMat);
    rw.position.set(hzW / 2 - hzT / 2, hzH / 2, 0);
    rw.castShadow = true;
    group.add(rw);

    [[0, hzD / 2 + 0.026, 0.11, 0.052], [0, -hzD / 2 - 0.026, 0.11, 0.052], [-hzW / 2 - 0.024, 0.03, 0.048, 0.075], [hzW / 2 + 0.024, 0.03, 0.048, 0.075]].forEach(([ex, ez, ew, ed]) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(ew, 0.026, ed), cbBodyMat);
      ear.position.set(ex, 0.013, ez);
      group.add(ear);
      const eb = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.032, 6), cbSilverMat);
      eb.position.set(ex, 0.022, ez);
      group.add(eb);
    });

    [-0.088, 0.088].forEach((hx) => {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.052, 14), cbBodyMat);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(hx, hzH, -hzD / 2 - 0.014);
      group.add(barrel);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.062, 10), cbSilverMat);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(hx, hzH, -hzD / 2 - 0.014);
      group.add(pin);
    });

    const lockBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.095, 16), cbBodyMat);
    lockBarrel.position.set(0, 0.095, hzD / 2 + 0.018);
    group.add(lockBarrel);
    const lockCap = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.026, 16), cbRubberMat);
    lockCap.position.set(0, 0.148, hzD / 2 + 0.018);
    group.add(lockCap);
    const keyHole = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 10), new THREE.MeshStandardMaterial({ color: 0xd4a442, metalness: 0.85, roughness: 0.25 }));
    keyHole.rotation.x = Math.PI / 2;
    keyHole.position.set(0, 0.125, hzD / 2 + 0.040);
    group.add(keyHole);

    // 3D T-handle signal key for HZ-12 cable box lock
    const keyGroup = new THREE.Group();
    keyGroup.position.set(0, 0.125, hzD / 2 + 0.115);
    keyGroup.visible = false;
    const kShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.072, 10), cbSilverMat);
    kShaft.rotation.x = Math.PI / 2;
    kShaft.position.z = -0.028;
    keyGroup.add(kShaft);
    const kBit = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.016), new THREE.MeshStandardMaterial({ color: 0xd4a442, metalness: 0.88, roughness: 0.24 }));
    kBit.position.z = -0.064;
    keyGroup.add(kBit);
    const kBar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.068, 10), cbSilverMat);
    kBar.rotation.z = Math.PI / 2;
    kBar.position.z = 0.008;
    keyGroup.add(kBar);
    const kTag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.005), new THREE.MeshStandardMaterial({ color: 0xf2c935, roughness: 0.35 }));
    kTag.position.set(0.018, -0.018, 0.008);
    keyGroup.add(kTag);
    group.add(keyGroup);

    const groundBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.19), cbSilverMat);
    groundBar.position.set(-hzW / 2 + hzT + 0.014, 0.048, 0);
    group.add(groundBar);
    for (let i = 0; i < 6; i++) {
      const gs = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 8), cbSilverMat);
      gs.position.set(-hzW / 2 + hzT + 0.014, 0.058, -0.075 + i * 0.03);
      group.add(gs);
    }

    [{ z: -0.068, startNum: 1 }, { z: 0.016, startNum: 13 }].forEach(({ z, startNum }) => {
      const sb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.046, 0.038), cbWagoMat);
      sb.position.set(-0.008, 0.046, z);
      group.add(sb);
      [-0.095, 0.079].forEach((cx) => {
        const cl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.054, 0.042), cbSlotMat);
        cl.position.set(cx, 0.050, z);
        group.add(cl);
      });
      for (let i = 0; i < 12; i++) {
        const sx = -0.082 + i * 0.0135;
        [-0.011, 0.011].forEach((szOff) => {
          const sl = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.010, 0.009), cbSlotMat);
          sl.position.set(sx, 0.068, z + szOff);
          group.add(sl);
        });
      }
      const ns = new THREE.Mesh(new THREE.PlaneGeometry(0.162, 0.014), new THREE.MeshBasicMaterial({ map: createWagoStripLabelTexture(startNum) }));
      ns.rotation.x = -Math.PI / 2;
      ns.position.set(-0.008, 0.070, z);
      group.add(ns);
    });

    const pcb = new THREE.Group();
    pcb.position.set(0.01, 0.036, 0.082);
    group.add(pcb);
    pcb.add(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.006, 0.062), new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.42, metalness: 0.12 })));
    [-0.014, 0.014].forEach((rz) => {
      const res = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.088, 14), resistorMat);
      res.rotation.z = Math.PI / 2;
      res.position.set(0.004, 0.016, rz);
      pcb.add(res);
      [-0.026, 0.032].forEach((cx) => {
        const clip = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.024), cbSilverMat);
        clip.position.set(cx, 0.012, rz);
        pcb.add(clip);
      });
    });
    [-0.014, 0.014].forEach((dz) => {
      const diode = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.018, 10), diodeBodyMat);
      diode.rotation.z = Math.PI / 2;
      diode.position.set(-0.056, 0.010, dz);
      pcb.add(diode);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0035, 10), cbSilverMat);
      band.rotation.z = Math.PI / 2;
      band.position.set(-0.050, 0.010, dz);
      pcb.add(band);
    });
    const plug2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.022), cbWagoMat);
    plug2.position.set(0.062, 0.012, 0.012);
    pcb.add(plug2);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, hzH, -hzD / 2);
    group.add(lidPivot);
    const lidOuter = new THREE.Mesh(new THREE.BoxGeometry(hzW + 0.016, 0.018, hzD + 0.016), cbBodyMat);
    lidOuter.position.set(0, 0.009, hzD / 2);
    lidOuter.castShadow = true;
    lidPivot.add(lidOuter);
    const topMat = new THREE.MeshStandardMaterial({ map: createHz12LidTexture(lidText), roughness: 0.44, metalness: 0.28 });
    const lidDome = new THREE.Mesh(new THREE.BoxGeometry(hzW - 0.048, 0.022, hzD - 0.048), [cbBodyMat, cbBodyMat, topMat, cbBodyMat, cbBodyMat, cbBodyMat]);
    lidDome.position.set(0, 0.028, hzD / 2);
    lidDome.castShadow = true;
    lidPivot.add(lidDome);
    [0.012, hzD - 0.012].forEach((gz) => {
      const gm = new THREE.Mesh(new THREE.BoxGeometry(hzW - 0.012, 0.007, 0.012), cbRubberMat);
      gm.position.set(0, -0.002, gz);
      lidPivot.add(gm);
    });
    [-hzW / 2 + 0.012, hzW / 2 - 0.012].forEach((gx) => {
      const gs = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.007, hzD - 0.024), cbRubberMat);
      gs.position.set(gx, -0.002, hzD / 2);
      lidPivot.add(gs);
    });
    [-0.055, 0.055].forEach((rx) => {
      const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.012, hzD - 0.045), cbSlotMat);
      ribZ.position.set(rx, -0.004, hzD / 2);
      lidPivot.add(ribZ);
    });
    [hzD / 2 - 0.048, hzD / 2 + 0.048].forEach((rz) => {
      const ribX = new THREE.Mesh(new THREE.BoxGeometry(hzW - 0.045, 0.012, 0.007), cbSlotMat);
      ribX.position.set(0, -0.004, rz);
      lidPivot.add(ribX);
    });

    return { group, lidPivot, keyGroup, keyAnim: { active: false, phase: 0, openTarget: true, flipped: false } };
  };

  // Dedicated HZ-12 box for C-machine
  const cCableBox = buildHz12CableBox('HZ-12 C');
  cCableBox.group.position.set(1.22, 0.804, 0.52);
  benchGroup.add(cCableBox.group);
  const cConduit = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.78 }));
  cConduit.rotation.z = Math.PI / 2;
  cConduit.position.set(0.96, 0.855, 0.46);
  benchGroup.add(cConduit);

  // Dedicated HZ-12 box for D-machine
  const dCableBox = buildHz12CableBox('HZ-12 D');
  dCableBox.group.position.set(-1.38, 0.804, 0.52);
  benchGroup.add(dCableBox.group);
  const dConduit = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.78 }));
  dConduit.rotation.z = Math.PI / 2;
  dConduit.position.set(-1.12, 0.855, 0.46);
  benchGroup.add(dConduit);

  // 12) Safety Red Flashing Beacon (foreground left corner) & Dwarf Signal
  const beaconStand = new THREE.Group();
  beaconStand.name = 'Safety_Red_Beacon';
  beaconStand.position.set(1.68, 0.804, 0.78);
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.028, 16), steelDarkMat);
  beaconBase.position.y = 0.014;
  beaconStand.add(beaconBase);
  const beaconPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 12), steelDarkMat);
  beaconPole.position.y = 0.135;
  beaconStand.add(beaconPole);
  const beaconCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.028, 16), new THREE.MeshStandardMaterial({ color: 0xf5c662, roughness: 0.35, metalness: 0.45 }));
  beaconCollar.position.y = 0.252;
  beaconStand.add(beaconCollar);
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff1e26,
    emissiveIntensity: 0.18,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.92
  });
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.040, 0.088, 18), redBeaconMat);
  beaconDome.position.y = 0.31;
  beaconStand.add(beaconDome);
  const beaconCap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), redBeaconMat);
  beaconCap.position.y = 0.354;
  beaconStand.add(beaconCap);
  benchGroup.add(beaconStand);

  const sigMast = new THREE.Group();
  sigMast.position.set(1.65, 0.805, -1.02);
  const sigHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.16), steelDarkMat);
  sigHousing.position.y = 0.18;
  sigHousing.castShadow = true;
  sigMast.add(sigHousing);
  const sigGreenMat = new THREE.MeshStandardMaterial({ color: 0x45f29a, emissive: 0x22e07a, emissiveIntensity: 2.2 });
  const sigYellowMat = new THREE.MeshStandardMaterial({ color: 0xffca48, emissive: 0xffaa00, emissiveIntensity: 0.15 });
  const greenLens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), sigGreenMat);
  greenLens.position.set(-0.072, 0.25, 0);
  sigMast.add(greenLens);
  const yellowLens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), sigYellowMat);
  yellowLens.position.set(-0.072, 0.12, 0);
  sigMast.add(yellowLens);
  benchGroup.add(sigMast);

  // 13) Photo-accurate 3D Tools:
  //   (a) Cruciform 2/4/6/10mm spring-shaft test hammer with yellow looped D-handle
  //   (b) Dog-leg matte-black bent-rod gap check gauge with twin stainless steel tips
  //   (c) 300mm stainless-steel engraved opening-stroke ruler
  const buildCrossTestHammer = () => {
    const rootG = new THREE.Group();
    rootG.name = 'Cross_Test_Hammer_24610';
    const stainlessMat = new THREE.MeshStandardMaterial({ color: 0xd4dce6, roughness: 0.22, metalness: 0.90 });
    const nylonWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.04 });
    const yellowGripMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.08 });

    const headPivot = new THREE.Group();
    rootG.add(headPivot);

    // Center hub + protruding bolt + nylon washer + stainless hex lock nut
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 0.018), stainlessMat);
    headPivot.add(hub);
    const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.005, 16), nylonWhiteMat);
    washer.rotation.x = Math.PI / 2;
    washer.position.z = -0.011;
    headPivot.add(washer);
    const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 6), stainlessMat);
    hexNut.rotation.x = Math.PI / 2;
    hexNut.position.z = -0.018;
    headPivot.add(hexNut);
    const boltTip = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.016, 12), stainlessMat);
    boltTip.rotation.x = Math.PI / 2;
    boltTip.position.z = -0.020;
    headPivot.add(boltTip);

    // 4 cruciform engraved stainless blades: +Y=2mm, -Y=4mm, -X=6mm, +X=10mm
    const makeBlade = (label, len, width, thick, pos, rotZ) => {
      const lblMat = new THREE.MeshStandardMaterial({
        map: createBladeEngraveTexture(label),
        roughness: 0.24,
        metalness: 0.86
      });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, len, thick),
        [stainlessMat, stainlessMat, stainlessMat, stainlessMat, lblMat, lblMat]
      );
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.z = rotZ;
      mesh.castShadow = true;
      return mesh;
    };
    headPivot.add(makeBlade('2mm', 0.072, 0.034, 0.004, [0, 0.052, 0], 0));
    headPivot.add(makeBlade('4mm', 0.072, 0.034, 0.008, [0, -0.052, 0], 0));
    headPivot.add(makeBlade('6mm', 0.072, 0.034, 0.012, [-0.052, 0, 0], Math.PI / 2));
    headPivot.add(makeBlade('10mm', 0.072, 0.034, 0.018, [0.052, 0, 0], -Math.PI / 2));

    // Coiled helical flexible steel spring midsection extending along +Z
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 14), stainlessMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 0.022;
    rootG.add(collar);
    for (let i = 0; i < 14; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0024, 6, 16), stainlessMat);
      ring.position.z = 0.038 + i * 0.0075;
      rootG.add(ring);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.09, 12), stainlessMat);
    stem.rotation.x = Math.PI / 2;
    stem.position.z = 0.185;
    rootG.add(stem);

    // Bright safety-yellow dip-coated oval D-ring looped handle
    const handleG = new THREE.Group();
    handleG.position.z = 0.255;
    rootG.add(handleG);
    [-0.018, 0.018].forEach((hx) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 12), yellowGripMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(hx, 0, 0.045);
      handleG.add(bar);
    });
    const frontArc = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.008, 10, 18, Math.PI), yellowGripMat);
    frontArc.rotation.x = -Math.PI / 2;
    frontArc.rotation.z = Math.PI;
    frontArc.position.set(0, 0, -0.010);
    handleG.add(frontArc);
    const backArc = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.008, 10, 18, Math.PI), yellowGripMat);
    backArc.rotation.x = -Math.PI / 2;
    backArc.position.set(0, 0, 0.10);
    handleG.add(backArc);

    return { group: rootG, headPivot };
  };

  const crossHammer = buildCrossTestHammer();
  crossHammer.group.position.set(0.88, 1.055, -0.045);
  crossHammer.group.rotation.x = -0.48; // handle angled upward/outward cleanly above rail
  crossHammer.group.visible = false;
  crossHammer.group.traverse((child) => {
    if (child.isMesh) child.userData.contextTarget = 'gauge_hammer';
  });
  benchGroup.add(crossHammer.group);

  // Authentic dog-leg bent-rod indication gap check gauge (Photo 3)
  const buildGapCheckGauge = () => {
    const g = new THREE.Group();
    g.name = 'Gap_Check_Gauge_DogLeg';
    const blackRodMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.62, metalness: 0.35 });
    const tipSteelMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.18, metalness: 0.92 });

    // Central matte-black straight shaft
    const mainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.28, 12), blackRodMat);
    mainRod.rotation.z = Math.PI / 2;
    g.add(mainRod);

    // Symmetric ~35° dog-leg bent necks + twin bright machined gauge tips
    [-1, 1].forEach((dir) => {
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.072, 12), blackRodMat);
      neck.position.set(dir * 0.162, -0.025, 0);
      neck.rotation.z = dir * -0.82;
      g.add(neck);

      const tipThick = dir < 0 ? 0.004 : 0.006; // go / no-go calibrated dual steel tips
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.011, tipThick), tipSteelMat);
      tip.position.set(dir * 0.205, -0.068, 0);
      tip.rotation.z = Math.PI / 2;
      tip.castShadow = true;
      g.add(tip);
    });
    return g;
  };
  const gapGaugeGroup = buildGapCheckGauge();
  gapGaugeGroup.position.set(C_X + 0.105, 1.11, 0.13);
  gapGaugeGroup.rotation.set(0.18, 1.12, -0.42);
  gapGaugeGroup.visible = false;
  benchGroup.add(gapGaugeGroup);

  // 300mm stainless-steel engraved opening-stroke ruler laid across open blade flangeway
  const steelRulerGroup = new THREE.Group();
  steelRulerGroup.name = 'Steel_Ruler_300mm';
  const rulerTopMat = new THREE.MeshStandardMaterial({
    map: createSteelRulerTexture(),
    roughness: 0.22,
    metalness: 0.85
  });
  const rulerSideMat = new THREE.MeshStandardMaterial({ color: 0xc8d2de, roughness: 0.3, metalness: 0.85 });
  const rulerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.004, 0.34),
    [rulerSideMat, rulerSideMat, rulerTopMat, rulerSideMat, rulerSideMat, rulerSideMat]
  );
  rulerMesh.castShadow = true;
  steelRulerGroup.add(rulerMesh);
  steelRulerGroup.rotation.y = 0.0;
  steelRulerGroup.position.set(C_X + 0.08, 0.992, -0.57);
  steelRulerGroup.visible = false;
  benchGroup.add(steelRulerGroup);

  const forceRigGroup = new THREE.Group();
  forceRigGroup.name = 'FY15K_Force_Rig';
  forceRigGroup.position.set(-0.56, 0.955, -0.045);
  forceRigGroup.visible = false;
  const obsMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.25, roughness: 0.32, metalness: 0.22 });
  const obsBlock15 = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.082, 0.056), obsMat);
  forceRigGroup.add(obsBlock15);
  const loadCellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.11, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.26, metalness: 0.72 }));
  loadCellBody.rotation.x = Math.PI / 2;
  loadCellBody.position.set(0, 0.02, 0.082);
  forceRigGroup.add(loadCellBody);
  const loadCellPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.072, 12), railSteelMat);
  loadCellPiston.rotation.x = Math.PI / 2;
  loadCellPiston.position.set(0, 0.02, 0.145);
  forceRigGroup.add(loadCellPiston);
  const loadCellCable = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.26, 8), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }));
  loadCellCable.rotation.z = Math.PI / 2;
  loadCellCable.position.set(-0.13, 0.03, 0.11);
  forceRigGroup.add(loadCellCable);
  const forceUnitProp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.048, 0.13), new THREE.MeshStandardMaterial({ color: 0x0f1f33, roughness: 0.42, metalness: 0.5 }));
  forceUnitProp.position.set(-0.26, 0.01, 0.12);
  forceRigGroup.add(forceUnitProp);
  const forceUnitScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.046), new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }));
  forceUnitScreen.rotation.x = -Math.PI / 2;
  forceUnitScreen.position.set(-0.26, 0.036, 0.11);
  forceRigGroup.add(forceUnitScreen);
  benchGroup.add(forceRigGroup);

  // Invisible anchor helpers for maintenance hotspots
  const anchorCableBox = new THREE.Object3D();
  anchorCableBox.position.set(1.22, 1.01, 0.52);
  benchGroup.add(anchorCableBox);

  const anchorDCableBox = new THREE.Object3D();
  anchorDCableBox.position.set(-1.38, 1.01, 0.52);
  benchGroup.add(anchorDCableBox);

  const anchorHangingBolt = new THREE.Object3D();
  anchorHangingBolt.position.set(0.27, 0.92, 0.02);
  benchGroup.add(anchorHangingBolt);

  const anchorRailFit = new THREE.Object3D();
  anchorRailFit.position.set(0.98, 1.02, -0.06);
  benchGroup.add(anchorRailFit);

  const anchorStrokeC = new THREE.Object3D();
  anchorStrokeC.position.set(C_X + 0.08, 1.03, -0.58);
  benchGroup.add(anchorStrokeC);

  const anchorStrokeD = new THREE.Object3D();
  anchorStrokeD.position.set(D_X + 0.08, 1.03, -0.58);
  benchGroup.add(anchorStrokeD);

  const anchorGauge24 = new THREE.Object3D();
  anchorGauge24.position.set(0.88, 1.05, -0.045);
  benchGroup.add(anchorGauge24);

  const anchorGauge6 = new THREE.Object3D();
  anchorGauge6.position.set(-0.43, 1.05, -0.045);
  benchGroup.add(anchorGauge6);

  const anchorDMachine = new THREE.Object3D();
  anchorDMachine.position.set(D_X, 1.14, 0.46);
  benchGroup.add(anchorDMachine);

  // Direct 3D clickable hitboxes (work even when floating hotspot labels are hidden!)
  const maintPickMeshes = [];
  const maintPickMeta = new Map();
  const registerMeta = (pointId, label, pos, size) => {
    maintPickMeta.set(pointId, { pointId, label, pos: [...pos], size: [...size] });
  };
  const tagGroupForPick = (grp, pointId, label, metaPos, metaSize) => {
    grp.traverse((child) => {
      if (child.isMesh) {
        child.userData.maintPointId = pointId;
        maintPickMeshes.push(child);
      }
    });
    registerMeta(pointId, label, metaPos, metaSize);
  };
  tagGroupForPick(cCableBox.group, 'CABLE_BOX_XB', 'C机 HZ-12 电缆盒', [1.22, 0.90, 0.52], [0.38, 0.22, 0.34]);
  tagGroupForPick(dCableBox.group, 'D_CABLE_BOX_XB', 'D机 HZ-12 电缆盒', [-1.38, 0.90, 0.52], [0.38, 0.22, 0.34]);
  tagGroupForPick(forceRigGroup, 'FORCE_TEST_POINT', '摩擦力测力点 (FY-15K)', [-0.56, 1.00, -0.045], [0.22, 0.16, 0.20]);
  hangingBoltMeshes.forEach((m) => {
    m.userData.maintPointId = 'BOLT_HANGING_IRON';
    maintPickMeshes.push(m);
  });
  registerMeta('BOLT_HANGING_IRON', '钢枕吊铁螺栓', [0.27, 0.87, -0.02], [0.22, 0.10, 0.16]);

  const invisMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
  const addHitBox = (size, pos, pointId, label, recordAsPrimary = true) => {
    const hb = new THREE.Mesh(new THREE.BoxGeometry(...size), invisMat);
    hb.position.set(...pos);
    hb.userData.maintPointId = pointId;
    hb.userData.disabled = false;
    benchGroup.add(hb);
    maintPickMeshes.push(hb);
    if (recordAsPrimary || !maintPickMeta.has(pointId)) {
      registerMeta(pointId, label, pos, size);
    }
    return hb;
  };
  // Hanging iron bolt generous clamp hitboxes
  addHitBox([0.20, 0.10, 0.16], [C_X - 0.25, 0.87, -0.02], 'BOLT_HANGING_IRON', '钢枕吊铁螺栓', false);
  addHitBox([0.20, 0.10, 0.16], [C_X + 0.25, 0.87, -0.02], 'BOLT_HANGING_IRON', '钢枕吊铁螺栓', false);
  // All 4 C-machine corner mounting bolts
  addHitBox([0.16, 0.14, 0.16], [C_X + 0.30, 0.88, 0.50 - 0.25], 'BOLT_MOUNT_FOOT', '转辙机安装螺栓', true);
  addHitBox([0.16, 0.14, 0.16], [C_X - 0.30, 0.88, 0.50 - 0.25], 'BOLT_MOUNT_FOOT', '转辙机安装螺栓', false);
  addHitBox([0.16, 0.14, 0.16], [C_X + 0.30, 0.88, 0.50 + 0.25], 'BOLT_MOUNT_FOOT', '转辙机安装螺栓', false);
  addHitBox([0.16, 0.14, 0.16], [C_X - 0.30, 0.88, 0.50 + 0.25], 'BOLT_MOUNT_FOOT', '转辙机安装螺栓', false);
  // Opening stroke & close-fit zones
  addHitBox([0.28, 0.14, 0.34], [C_X + 0.08, 0.98, -0.58], 'STROKE_C_POINT', '一牵开程 (C机 160±3mm)');
  addHitBox([0.28, 0.14, 0.34], [D_X + 0.08, 0.98, -0.58], 'STROKE_D_POINT', '二牵开程 (D机 70±3mm)');
  addHitBox([0.28, 0.14, 0.18], [1.02, 0.98, -0.06], 'RAIL_FIT_CHECK', '密贴长度与开程检查区');
  // 2/4mm (1st traction C) & 6mm (2nd traction D) safety hammer test zones & non-overlapping FY-15K force test zone
  addHitBox([0.20, 0.15, 0.16], [0.80, 1.01, -0.045], 'GAUGE_24_POINT', '第一牵引点 2mm锁闭/4mm不锁闭 (C机)');
  addHitBox([0.16, 0.15, 0.16], [-0.43, 1.01, -0.045], 'GAUGE_6_POINT', '第二牵引点 6mm不锁闭 (D机)');
  addHitBox([0.16, 0.16, 0.16], [-0.63, 1.01, -0.045], 'FORCE_TEST_POINT', '摩擦力测力点 (FY-15K)');
  // Hand crank port
  addHitBox([0.22, 0.18, 0.22], [C_X - 0.205, 1.03, 0.90], 'HAND_CRANK_PORT', '手摇把插孔 (第2级反弹)');
  // C-machine & D-machine Indication Gap windows (left-center half, non-overlapping with internal Wago terminal strips!)
  const gapCMesh = addHitBox([0.15, 0.22, 0.54], [C_X + 0.10, 1.00, 0.42], 'BP_GAP_CHECK', 'C机表示缺口 (2±0.5mm · 无挤脱器)');
  const gapDMesh = addHitBox([0.15, 0.22, 0.54], [D_X + 0.10, 1.00, 0.42], 'GAP_D_CHECK', 'D机表示缺口 (4±1.5mm · 含挤脱器)');
  // Internal Wago indication voltage test points (measurable even when cutout switch is open!)
  const cIntIndMesh = addHitBox([0.09, 0.18, 0.42], [C_X + 0.225, 0.99, 0.48], 'C_INTERNAL_IND', 'C机机内表示端子 (287C · 断遮断器可测)');
  const dIntIndMesh = addHitBox([0.09, 0.18, 0.42], [D_X + 0.225, 0.99, 0.48], 'D_INTERNAL_IND', 'D机机内表示端子 (287C · 断遮断器可测)');
  // Lubrication zones: external slide plates/rods (OK) vs internal insulation/dry clutch (FORBIDDEN!)
  addHitBox([0.56, 0.08, 0.40], [0.20, 0.90, -0.36], 'LUBE_SLIDE_PLATES', '滑床板与杆系规范注油点 (油壶)');
  const lubeForbiddenMesh = addHitBox([0.22, 0.18, 0.48], [C_X - 0.14, 0.99, 0.50], 'LUBE_FORBIDDEN_ZONE', '禁油区（绝缘件/开闭器/干摩擦腔）');
  // D-machine main body / 28kN trailing protector right half
  const dBodyMesh = addHitBox([0.30, 0.24, 0.68], [D_X - 0.14, 1.00, 0.48], 'D_MACHINE_CHECK', 'D机二牵主体 (含28kN挤脱器)');
  // Dynamic lid lock hitboxes (full top lid when closed; compact side latch when open)
  const cLidLockMesh = addHitBox([1, 1, 1], [C_X, 1.07, 0.50], 'C_LID_LOCK', 'C机机盖锁 (需专用钥匙)');
  const dLidLockMesh = addHitBox([1, 1, 1], [D_X, 1.07, 0.50], 'D_LID_LOCK', 'D机机盖锁 (需专用钥匙)');

  const syncLidHitboxes = (cOpen, dOpen) => {
    const cIsOpen = Boolean(cOpen);
    const dIsOpen = Boolean(dOpen);
    const cPos = cIsOpen ? [C_X + 0.31, 0.96, 0.50] : [C_X, 1.07, 0.50];
    const cSize = cIsOpen ? [0.08, 0.08, 0.14] : [0.60, 0.14, 0.78];
    cLidLockMesh.position.set(...cPos);
    cLidLockMesh.scale.set(...cSize);
    registerMeta('C_LID_LOCK', cIsOpen ? 'C机机盖锁 (关盖)' : 'C机机盖 (需专用钥匙开盖)', cPos, cSize);
    gapCMesh.userData.disabled = !cIsOpen;
    cIntIndMesh.userData.disabled = !cIsOpen;
    lubeForbiddenMesh.userData.disabled = !cIsOpen;

    const dPos = dIsOpen ? [D_X + 0.31, 0.96, 0.50] : [D_X, 1.07, 0.50];
    const dSize = dIsOpen ? [0.08, 0.08, 0.14] : [0.60, 0.14, 0.78];
    dLidLockMesh.position.set(...dPos);
    dLidLockMesh.scale.set(...dSize);
    registerMeta('D_LID_LOCK', dIsOpen ? 'D机机盖锁 (关盖)' : 'D机机盖 (需专用钥匙开盖)', dPos, dSize);
    gapDMesh.userData.disabled = !dIsOpen;
    dIntIndMesh.userData.disabled = !dIsOpen;
    dBodyMesh.userData.disabled = !dIsOpen;
  };
  syncLidHitboxes(false, false);

  // 3D luminous hover highlight box (only shown for VALID tool-matched parts!)
  const hoverOutlineGroup = new THREE.Group();
  hoverOutlineGroup.visible = false;
  const hoverFillMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.20, depthWrite: false })
  );
  const hoverEdgeMesh = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
    new THREE.LineBasicMaterial({ color: 0xf5c662, transparent: true, opacity: 0.96 })
  );
  hoverOutlineGroup.add(hoverFillMesh);
  hoverOutlineGroup.add(hoverEdgeMesh);
  benchGroup.add(hoverOutlineGroup);

  // Pool of subtle pulsing guide rings highlighting active tool's valid targets
  const toolRingPool = [];
  for (let i = 0; i < 6; i++) {
    const rg = new THREE.Group();
    rg.visible = false;
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0x48d8ff, transparent: true, opacity: 0.55 })
    );
    rg.add(edge);
    benchGroup.add(rg);
    toolRingPool.push({ group: rg, mat: edge.material });
  }

  let activeToolTargetIds = [];
  const setActiveToolTargets = (pointIds = []) => {
    activeToolTargetIds = Array.isArray(pointIds) ? pointIds : [];
    toolRingPool.forEach((entry, idx) => {
      const pid = activeToolTargetIds[idx];
      const meta = pid ? maintPickMeta.get(pid) : null;
      if (!meta) {
        entry.group.visible = false;
        return;
      }
      entry.group.visible = true;
      entry.group.position.set(...meta.pos);
      entry.group.scale.set(meta.size[0] + 0.012, meta.size[1] + 0.012, meta.size[2] + 0.012);
    });
  };

  // Brief bright confirmation pulse when an operation executes on a 3D point
  let opPulseTimer = 0.0;
  const opPulseGroup = new THREE.Group();
  opPulseGroup.visible = false;
  const opPulseFill = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0x64f0a8, transparent: true, opacity: 0.34, depthWrite: false })
  );
  const opPulseEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
    new THREE.LineBasicMaterial({ color: 0x64f0a8, transparent: true, opacity: 1.0 })
  );
  opPulseGroup.add(opPulseFill);
  opPulseGroup.add(opPulseEdge);
  benchGroup.add(opPulseGroup);

  const pulseOperatedPoint = (pointId) => {
    const meta = pointId ? maintPickMeta.get(pointId) : null;
    if (!meta) return;
    opPulseTimer = 0.75;
    opPulseGroup.visible = true;
    opPulseGroup.position.set(...meta.pos);
    opPulseGroup.scale.set(meta.size[0] + 0.035, meta.size[1] + 0.035, meta.size[2] + 0.035);
  };

  const setHoverHighlight = (pointId, mode = 'valid') => {
    const meta = pointId ? maintPickMeta.get(pointId) : null;
    if (!meta || mode !== 'valid') {
      hoverOutlineGroup.visible = false;
      return meta || null;
    }
    hoverOutlineGroup.visible = true;
    hoverOutlineGroup.position.set(...meta.pos);
    hoverOutlineGroup.scale.set(meta.size[0] + 0.022, meta.size[1] + 0.022, meta.size[2] + 0.022);
    return meta;
  };

  const getMaintPointMeta = (pointId) => maintPickMeta.get(pointId) || null;

  const getMaintPointWorldPos = (pointId) => {
    const meta = maintPickMeta.get(pointId);
    if (!meta) return null;
    const v = new THREE.Vector3(...meta.pos);
    benchGroup.localToWorld(v);
    return v;
  };

  const anchorCLidLock = new THREE.Object3D();
  anchorCLidLock.position.set(C_X + 0.30, 1.06, 0.50);
  benchGroup.add(anchorCLidLock);

  const anchorDLidLock = new THREE.Object3D();
  anchorDLidLock.position.set(D_X + 0.30, 1.06, 0.50);
  benchGroup.add(anchorDLidLock);

  const anchorGapD = new THREE.Object3D();
  anchorGapD.position.set(D_X + 0.10, 0.99, 0.24);
  benchGroup.add(anchorGapD);

  const anchorCIntInd = new THREE.Object3D();
  anchorCIntInd.position.set(C_X + 0.225, 1.00, 0.48);
  benchGroup.add(anchorCIntInd);

  const anchorDIntInd = new THREE.Object3D();
  anchorDIntInd.position.set(D_X + 0.225, 1.00, 0.48);
  benchGroup.add(anchorDIntInd);

  const anchorLubePlates = new THREE.Object3D();
  anchorLubePlates.position.set(0.20, 0.95, -0.36);
  benchGroup.add(anchorLubePlates);

  const anchorLubeForbidden = new THREE.Object3D();
  anchorLubeForbidden.position.set(C_X - 0.14, 1.02, 0.50);
  benchGroup.add(anchorLubeForbidden);

  const getContextPickMeshes = () => {
    const list = [];
    if (crossHammer.group.visible) {
      crossHammer.group.traverse((c) => { if (c.isMesh) list.push(c); });
    }
    list.push(...zdj9.getHandCrankPickMeshes());
    return list;
  };

  const getContextTargetWorldPos = (kind) => {
    if (kind === 'hand_crank') return zdj9.getHandCrankWorldPos();
    if (kind === 'gauge_hammer' && crossHammer.group.visible) {
      const v = new THREE.Vector3(0, 0.01, 0.12);
      crossHammer.group.localToWorld(v);
      return v;
    }
    return null;
  };

  const anchorForcePoint = new THREE.Object3D();
  anchorForcePoint.position.set(-0.56, 1.06, -0.05);
  benchGroup.add(anchorForcePoint);

  // Local inspection lights over C-machine, D-machine, and Frog
  const cKeyLight = new THREE.PointLight(0xf6f9ff, 2.2, 6.0, 1.5);
  cKeyLight.position.set(0.55, 2.35, 0.85);
  benchGroup.add(cKeyLight);
  const dKeyLight = new THREE.PointLight(0xf6f9ff, 2.0, 6.0, 1.5);
  dKeyLight.position.set(-0.75, 2.35, 0.85);
  benchGroup.add(dKeyLight);
  const frogLight = new THREE.PointLight(0xffe9c2, 1.8, 7.5, 1.4);
  frogLight.position.set(-3.70, 2.65, -0.74);
  benchGroup.add(frogLight);

  // External cycle state
  let currentCyclePos = 0.0;
  let isMoving = false;
  let dirSign = 1;
  let signalAspect = 'green';
  let cBoxTargetOpen = 0.0;
  let cBoxCurOpen = 0.0;
  let dBoxTargetOpen = 0.0;
  let dBoxCurOpen = 0.0;
  let forceSlipActive = false;
  let forceTargetMachine = 'D';
  let boltHighlightTimer = 0.0;
  let safetyBeaconActive = false;

  zdj9.syncMechanicalCycle(0.0, false, 1, 0);
  zdj9D.syncMechanicalCycle(0.0, false, 1, 0);

  const setCycleState = (pos, moving = false, directionSign = 1) => {
    currentCyclePos = THREE.MathUtils.clamp(pos, 0, 1);
    isMoving = Boolean(moving);
    dirSign = directionSign >= 0 ? 1 : -1;
  };

  const setSignalAspect = (aspect) => { signalAspect = aspect; };

  const setCableBoxOpen = (open, target = 'C') => {
    const v = open ? 1.0 : 0.0;
    const boxes = target === 'both' ? [cCableBox, dCableBox] : [target === 'D' ? dCableBox : cCableBox];
    boxes.forEach((box) => {
      if (box.keyAnim) box.keyAnim.active = false;
      if (box.keyGroup) box.keyGroup.visible = false;
    });
    if (target === 'both') {
      cBoxTargetOpen = v;
      dBoxTargetOpen = v;
    } else if (target === 'D') {
      dBoxTargetOpen = v;
    } else {
      cBoxTargetOpen = v;
    }
  };

  const triggerCableBoxKey = (target = 'C', open = true) => {
    const boxes = target === 'both' ? [cCableBox, dCableBox] : [target === 'D' ? dCableBox : cCableBox];
    boxes.forEach((box) => {
      box.keyAnim = { active: true, phase: 0, openTarget: Boolean(open), flipped: false };
      box.keyGroup.visible = true;
    });
  };

  const isCableBoxOpen = (target = 'C') => {
    const box = target === 'D' ? dCableBox : cCableBox;
    if (box.keyAnim && box.keyAnim.active) return Boolean(box.keyAnim.openTarget);
    return target === 'D' ? dBoxTargetOpen > 0.5 : cBoxTargetOpen > 0.5;
  };

  const setDMachineLidOpen = (open) => {
    zdj9D.setStructuralMode(open ? 'openLid' : 'closed');
    syncLidHitboxes(zdj9.isLidOpen(), Boolean(open));
  };

  const isDMachineLidOpen = () => zdj9D.isLidOpen();

  const triggerMachineKey = (machine = 'C', openTarget) => {
    const target = machine === 'D' ? zdj9D : zdj9;
    const nextOpen = target.triggerKeyAction(openTarget);
    syncLidHitboxes(zdj9.isLidOpen(), zdj9D.isLidOpen());
    return nextOpen;
  };

  const setSafetyBeaconActive = (active) => { safetyBeaconActive = Boolean(active); };

  let gapGaugeActive = false;
  let gaugeSlipMachine = null;
  const setGaugeSlipMachine = (m = null) => {
    gaugeSlipMachine = m === 'C' || m === 'D' ? m : null;
  };

  const setGaugeBlock = (mode = 'none') => {
    crossHammer.group.visible = false;
    if (mode === '2mm') {
      crossHammer.group.visible = true;
      crossHammer.group.position.set(0.88, 1.055, -0.045);
      crossHammer.headPivot.rotation.z = Math.PI; // 2mm blade downward
    } else if (mode === '4mm') {
      crossHammer.group.visible = true;
      crossHammer.group.position.set(0.88, 1.055, -0.045);
      crossHammer.headPivot.rotation.z = 0; // 4mm blade downward
    } else if (mode === '6mm') {
      crossHammer.group.visible = true;
      crossHammer.group.position.set(-0.52, 1.055, -0.045);
      crossHammer.headPivot.rotation.z = -Math.PI / 2; // 6mm blade downward
    }
  };

  const setGapGaugeVisible = (visible, machine = 'C') => {
    gapGaugeActive = Boolean(visible);
    gapGaugeGroup.visible = gapGaugeActive;
    const mx = machine === 'D' ? D_X : C_X;
    gapGaugeGroup.position.set(mx + 0.135, 1.068, 0.34);
    gapGaugeGroup.rotation.set(0.24, 1.32, -0.46);
  };

  const setSteelRulerState = ({ visible = false, machine = 'C' } = {}) => {
    steelRulerGroup.visible = Boolean(visible);
    steelRulerGroup.position.set((machine === 'D' ? D_X : C_X) + 0.08, 0.992, -0.57);
  };

  const setForceRigState = ({ inserted = false, targetMachine = 'D', slipping = false } = {}) => {
    forceTargetMachine = targetMachine === 'C' ? 'C' : 'D';
    forceSlipActive = Boolean(inserted && slipping);
    forceRigGroup.visible = Boolean(inserted);
    const fx = forceTargetMachine === 'C' ? 0.80 : -0.56;
    forceRigGroup.position.set(fx, 0.955, -0.045);
    anchorForcePoint.position.set(fx, 1.06, -0.05);
  };

  const pulseHangingBolts = () => { boltHighlightTimer = 0.9; };

  const tmpWorld = new THREE.Vector3();
  const getMaintenanceAnchors = () => {
    const readPos = (obj) => obj.getWorldPosition(tmpWorld).clone();
    const diagTps = zdj9.getTestPointWorldAnchors();
    const gapAnchor = diagTps.find((t) => t.id === 'BP_GAP_CHECK')?.worldPos || new THREE.Vector3();
    return [
      { id: 'C_LID_LOCK', label: 'C机机盖锁[钥匙]', toolHint: 'key', worldPos: readPos(anchorCLidLock) },
      { id: 'D_LID_LOCK', label: 'D机机盖锁[钥匙]', toolHint: 'key', worldPos: readPos(anchorDLidLock) },
      { id: 'CABLE_BOX_XB', label: 'C机 HZ-12 电缆盒', toolHint: 'meter_287c', worldPos: readPos(anchorCableBox) },
      { id: 'D_CABLE_BOX_XB', label: 'D机 HZ-12 电缆盒', toolHint: 'meter_287c', worldPos: readPos(anchorDCableBox) },
      { id: 'C_INTERNAL_IND', label: 'C机机内表示端子[287C]', toolHint: 'meter_287c', worldPos: readPos(anchorCIntInd) },
      { id: 'D_INTERNAL_IND', label: 'D机机内表示端子[287C]', toolHint: 'meter_287c', worldPos: readPos(anchorDIntInd) },
      { id: 'LUBE_SLIDE_PLATES', label: '滑床板与杆系注油点', toolHint: 'oiler', worldPos: readPos(anchorLubePlates) },
      { id: 'LUBE_FORBIDDEN_ZONE', label: '禁油区(绝缘/接点/干腔)', toolHint: 'oiler', worldPos: readPos(anchorLubeForbidden) },
      { id: 'BOLT_MOUNT_FOOT', label: '转辙机安装螺栓', toolHint: 'hammer', worldPos: zdj9.getMaintenanceLocalAnchor('BOLT_MOUNT_FOOT') },
      { id: 'BOLT_HANGING_IRON', label: '钢枕吊铁螺栓', toolHint: 'hammer', worldPos: readPos(anchorHangingBolt) },
      { id: 'RAIL_FIT_CHECK', label: '开程与密贴长度[0/0.5级]', toolHint: 'feeler', worldPos: readPos(anchorRailFit) },
      { id: 'STROKE_C_POINT', label: '一牵开程[直尺160mm]', toolHint: 'ruler', worldPos: readPos(anchorStrokeC) },
      { id: 'STROKE_D_POINT', label: '二牵开程[直尺70mm]', toolHint: 'ruler', worldPos: readPos(anchorStrokeD) },
      { id: 'BP_GAP_CHECK', label: 'C机表示缺口[2±0.5mm]', toolHint: 'feeler', worldPos: gapAnchor },
      { id: 'GAP_D_CHECK', label: 'D机表示缺口[4±1.5mm]', toolHint: 'feeler', worldPos: readPos(anchorGapD) },
      { id: 'GAUGE_24_POINT', label: '一牵 2mm锁闭/4mm不锁闭[C机]', toolHint: 'gauge_24', worldPos: readPos(anchorGauge24) },
      { id: 'GAUGE_6_POINT', label: '二牵 6mm不锁闭试验[D机]', toolHint: 'gauge_24', worldPos: readPos(anchorGauge6) },
      { id: 'HAND_CRANK_PORT', label: '手摇把插孔[第2级反弹]', toolHint: 'crank', worldPos: zdj9.getMaintenanceLocalAnchor('HAND_CRANK_PORT') },
      { id: 'D_MACHINE_CHECK', label: 'D机二牵[含挤脱器]', toolHint: 'feeler', worldPos: readPos(anchorDMachine) },
      { id: 'FORCE_TEST_POINT', label: '摩擦力测力点[1.5级]', toolHint: 'force_gauge', worldPos: readPos(anchorForcePoint) }
    ];
  };

  const update = (elapsed, dt) => {
    redBeaconMat.emissiveIntensity = safetyBeaconActive
      ? (Math.sin(elapsed * Math.PI * 8.0) > 0 ? 3.2 : 0.45)
      : 0.16;

    cBoxCurOpen += (cBoxTargetOpen - cBoxCurOpen) * Math.min(1, dt * 6.5);
    cCableBox.lidPivot.rotation.x = -1.92 * cBoxCurOpen;

    dBoxCurOpen += (dBoxTargetOpen - dBoxCurOpen) * Math.min(1, dt * 6.5);
    dCableBox.lidPivot.rotation.x = -1.92 * dBoxCurOpen;

    // 3D signal key insertion/turn animation for both HZ-12 cable boxes
    [
      { box: cCableBox, setTarget: (v) => { cBoxTargetOpen = v; } },
      { box: dCableBox, setTarget: (v) => { dBoxTargetOpen = v; } }
    ].forEach(({ box, setTarget }) => {
      const ka = box.keyAnim;
      if (!ka.active) return;
      ka.phase += dt / 0.80;
      const kp = Math.min(1, ka.phase);
      const zOut = 0.28 / 2 + 0.115;
      const zIn = 0.28 / 2 + 0.056;
      if (kp < 0.28) {
        const t = kp / 0.28;
        box.keyGroup.position.z = THREE.MathUtils.lerp(zOut, zIn, t);
        box.keyGroup.rotation.z = 0;
      } else if (kp < 0.62) {
        const t = (kp - 0.28) / 0.34;
        box.keyGroup.position.z = zIn;
        box.keyGroup.rotation.z = (ka.openTarget ? 1 : -1) * t * (Math.PI / 2);
        if (!ka.flipped && t >= 0.45) {
          ka.flipped = true;
          setTarget(ka.openTarget ? 1.0 : 0.0);
        }
      } else if (kp < 1.0) {
        const t = (kp - 0.62) / 0.38;
        box.keyGroup.position.z = THREE.MathUtils.lerp(zIn, zOut, t);
        box.keyGroup.rotation.z = (ka.openTarget ? 1 : -1) * (1 - t) * (Math.PI / 2);
      } else {
        ka.active = false;
        box.keyGroup.visible = false;
      }
    });

    // Subtle pulsing guide outlines for active tool's valid targets
    if (activeToolTargetIds.length > 0) {
      const op = 0.28 + 0.30 * (0.5 + 0.5 * Math.sin(elapsed * 4.2));
      toolRingPool.forEach((entry) => {
        if (entry.group.visible) entry.mat.opacity = op;
      });
    }

    if (opPulseTimer > 0) {
      opPulseTimer = Math.max(0, opPulseTimer - dt);
      const fade = opPulseTimer / 0.75;
      opPulseFill.material.opacity = 0.32 * fade;
      opPulseEdge.material.opacity = fade;
      if (opPulseTimer === 0) opPulseGroup.visible = false;
    }

    if (boltHighlightTimer > 0) {
      boltHighlightTimer = Math.max(0, boltHighlightTimer - dt);
      const em = boltHighlightTimer > 0 ? 0.8 + Math.sin(elapsed * 28.0) * 0.4 : 0;
      hangingBoltMeshes.forEach((m) => {
        m.material.emissive.setHex(em > 0 ? 0xf5c662 : 0x000000);
        m.material.emissiveIntensity = em;
      });
    }

    const rodPhase = zdj9.syncMechanicalCycle(currentCyclePos, isMoving, dirSign, dt);
    const dCyclePos = THREE.MathUtils.clamp((currentCyclePos - 0.04) / 0.96, 0, 1);
    zdj9D.syncMechanicalCycle(dCyclePos, isMoving, dirSign, dt);
    movableBlades.position.z = THREE.MathUtils.lerp(POS_NORMAL_Z, POS_REVERSE_Z, rodPhase);

    const cSlip = (forceSlipActive && forceTargetMachine === 'C') || gaugeSlipMachine === 'C';
    const dSlip = (forceSlipActive && forceTargetMachine === 'D') || gaugeSlipMachine === 'D';
    zdj9.setClutchSlipHighlight(cSlip, dt);
    zdj9D.setClutchSlipHighlight(dSlip, dt);
    obsBlock15.material.emissiveIntensity = forceSlipActive ? 0.5 + Math.sin(elapsed * 26.0) * 0.35 : 0.25;

    if (zdj9.isTrailFaultMode() || signalAspect === 'alarm_flash') {
      sigGreenMat.emissiveIntensity = 0.08;
      sigYellowMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 12.0) * 1.15;
    } else if (signalAspect === 'moving_yellow' || isMoving) {
      sigGreenMat.emissiveIntensity = 0.12;
      sigYellowMat.emissiveIntensity = 2.4;
    } else {
      sigGreenMat.emissiveIntensity = 2.2;
      sigYellowMat.emissiveIntensity = 0.12;
    }

    if (gapGaugeActive) {
      gapGaugeGroup.position.y = 1.068 + Math.sin(elapsed * 3.0) * 0.005;
    }

    zdj9.update(dt, elapsed);
    zdj9D.update(dt, elapsed);
  };

  return {
    root,
    benchGroup,
    modelAdapter,
    zdj9,
    zdj9D,
    setCycleState,
    getCyclePos: () => currentCyclePos,
    setSignalAspect,
    getSignalAspect: () => signalAspect,
    setCableBoxOpen,
    triggerCableBoxKey,
    isCableBoxOpen,
    setDMachineLidOpen,
    isDMachineLidOpen,
    triggerMachineKey,
    syncLidHitboxes,
    setSafetyBeaconActive,
    setGaugeBlock,
    setGaugeSlipMachine,
    setGapGaugeVisible,
    setSteelRulerState,
    setForceRigState,
    maintPickMeshes,
    getContextPickMeshes,
    getContextTargetWorldPos,
    setHoverHighlight,
    setActiveToolTargets,
    pulseOperatedPoint,
    getMaintPointMeta,
    getMaintPointWorldPos,
    pulseHangingBolts,
    getMaintenanceAnchors,
    update
  };
}
