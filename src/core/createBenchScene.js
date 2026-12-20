import * as THREE from 'three';
import { createZdj9ModelAdapter } from './zdj9ModelAdapter.js';

/**
 * Lightweight standalone industrial training bench scene (zero exhibition bloat).
 * Contains steel workbench, 5 sleepers, stock rails, movable switch blades,
 * dwarf signal head, studio three-point lighting, and camera presets.
 */
export const CAMERA_PRESETS = {
  overview: {
    label: '总览视角',
    pos: [-1.45, 1.38, 1.25],
    target: [0.02, 0.90, -0.02]
  },
  top_inside: {
    label: '机内俯视',
    pos: [-0.36, 1.72, 0.56],
    target: [-0.08, 0.92, 0.44]
  },
  gap_closeup: {
    label: '缺口特写',
    pos: [-0.72, 1.22, 0.64],
    target: [-0.02, 0.93, 0.34]
  },
  exploded: {
    label: '爆炸全景',
    pos: [-1.62, 1.50, 1.32],
    target: [0.02, 1.02, 0.04]
  },
  cable_box: {
    label: 'HZ-12 电缆盒',
    pos: [-0.68, 1.48, 1.08],
    target: [-0.46, 0.89, 0.76]
  },
  linkage: {
    label: '四杆连接',
    pos: [0.16, 1.46, 0.62],
    target: [0.38, 0.92, -0.14]
  },
  d_machine: {
    label: 'D机二牵',
    pos: [-0.46, 1.56, -1.68],
    target: [-0.02, 0.92, -0.82]
  },
  bolts: {
    label: '螺栓检查',
    pos: [-1.18, 1.38, 0.56],
    target: [-0.22, 0.90, -0.10]
  },
  crank: {
    label: '手摇孔',
    pos: [-1.72, 1.26, -0.34],
    target: [-0.88, 1.01, -0.34]
  }
};

function createDLidTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9c4d1';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(58, 70, 86, 0.48)';
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = 'rgba(240, 246, 255, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 440, 440);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 66px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#1e293b';
  ctx.fillText('ZDJ9-D', 256, 214);
  ctx.font = '700 48px "Microsoft YaHei", "Segoe UI", sans-serif';
  ctx.fillStyle = '#c2410c';
  ctx.fillText('第二牵引点', 256, 304);
  ctx.font = '700 28px Consolas, monospace';
  ctx.fillStyle = '#334155';
  ctx.fillText('70±3mm · 6mm · 4±0.5mm', 256, 382);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHz12LidTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#363d48';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cast texture border
  ctx.strokeStyle = 'rgba(20, 24, 30, 0.7)';
  ctx.lineWidth = 20;
  ctx.strokeRect(20, 20, 472, 472);

  ctx.strokeStyle = 'rgba(130, 142, 160, 0.25)';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 416, 416);

  // Embossed neutral "HZ-12" label (no vendor logo)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 84px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = 'rgba(18, 22, 28, 0.85)';
  ctx.fillText('HZ-12', 259, 259);
  ctx.fillStyle = 'rgba(128, 138, 154, 0.75)';
  ctx.fillText('HZ-12', 253, 253);
  ctx.fillStyle = '#47505e';
  ctx.fillText('HZ-12', 256, 256);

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
  root.name = 'ZDJ9_Training_Bench_Scene';
  scene.add(root);

  scene.background = new THREE.Color(0x0a1019);
  scene.fog = new THREE.Fog(0x0a1019, 6.5, 18.0);

  // Subtle industrial floor & reference grid
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0d1420,
    roughness: 0.88,
    metalness: 0.14
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const grid = new THREE.GridHelper(16, 32, 0x24374f, 0x162233);
  grid.position.y = 0.002;
  root.add(grid);

  // Studio three-point lighting for crisp metallic readability
  const hemiLight = new THREE.HemisphereLight(0xdcebff, 0x1a2230, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
  keyLight.position.set(-2.6, 4.4, 2.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -2.4;
  keyLight.shadow.camera.right = 2.4;
  keyLight.shadow.camera.top = 2.4;
  keyLight.shadow.camera.bottom = -2.4;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x8ec5ff, 0.72);
  fillLight.position.set(3.2, 2.4, 1.8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffe1aa, 0.85);
  rimLight.position.set(0.8, 2.6, -3.2);
  scene.add(rimLight);

  // Shared industrial PBR materials
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e242f,
    roughness: 0.44,
    metalness: 0.78
  });
  const cartPlateMat = new THREE.MeshStandardMaterial({
    color: 0x2c3442,
    roughness: 0.48,
    metalness: 0.72
  });
  const accentTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf5c662,
    emissive: 0xb8811e,
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.65
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0x9aa5b4,
    roughness: 0.24,
    metalness: 0.9
  });
  const brassBladeMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    roughness: 0.28,
    metalness: 0.86
  });
  const steelSleeperMat = new THREE.MeshStandardMaterial({
    color: 0x8b95a3,
    roughness: 0.38,
    metalness: 0.78
  });
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x525a66,
    roughness: 0.85
  });
  const fastenerMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c22,
    roughness: 0.65,
    metalness: 0.5
  });

  // Heavy steel training bench (centered around world origin)
  const benchGroup = new THREE.Group();
  benchGroup.name = 'TrainingBenchGroup';
  benchGroup.rotation.y = -Math.PI / 2;
  root.add(benchGroup);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.088, 1.88), cartPlateMat);
  tableTop.position.y = 0.76;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  benchGroup.add(tableTop);

  const rimFrame = new THREE.Mesh(new THREE.BoxGeometry(2.87, 0.024, 1.91), accentTrimMat);
  rimFrame.position.y = 0.76;
  benchGroup.add(rimFrame);

  const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.48, 14), steelDarkMat);
  pushBar.rotation.x = Math.PI / 2;
  pushBar.position.set(1.54, 0.82, 0.06);
  pushBar.castShadow = true;
  benchGroup.add(pushBar);

  [-0.66, 0.78].forEach((hz) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), steelDarkMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(1.46, 0.80, hz);
    benchGroup.add(arm);
  });

  [[-1.28, -0.78], [1.28, -0.78], [-1.28, 0.78], [1.28, 0.78]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.74, 0.088), steelDarkMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    benchGroup.add(leg);

    const casterPlate = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, 0.15), steelDarkMat);
    casterPlate.position.set(lx, 0.015, lz);
    benchGroup.add(casterPlate);
  });

  const lowerShelf = new THREE.Mesh(
    new THREE.BoxGeometry(2.52, 0.035, 1.48),
    new THREE.MeshStandardMaterial({ color: 0x202733, roughness: 0.6, metalness: 0.5 })
  );
  lowerShelf.position.y = 0.22;
  benchGroup.add(lowerShelf);

  // 5 concrete short sleepers + slide plates + stock rails
  for (let i = 0; i < 5; i++) {
    const sx = -0.92 + i * 0.46;
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.068, 1.04), sleeperMat);
    sleeper.position.set(sx, 0.836, -0.38);
    sleeper.castShadow = true;
    sleeper.receiveShadow = true;
    benchGroup.add(sleeper);

    [-0.72, -0.04].forEach((rz) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.016, 0.22), railSteelMat);
      plate.position.set(sx, 0.878, rz);
      benchGroup.add(plate);

      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.024, 0.055), fastenerMat);
      clip.position.set(sx, 0.895, rz + (rz < -0.38 ? -0.065 : 0.065));
      benchGroup.add(clip);
    });
  }

  [-0.74, -0.02].forEach((rz) => {
    const railBase = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.014, 0.082), railSteelMat);
    railBase.position.set(0.0, 0.892, rz);
    benchGroup.add(railBase);

    const railWeb = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.068, 0.026), railSteelMat);
    railWeb.position.set(0.0, 0.930, rz);
    railWeb.castShadow = true;
    benchGroup.add(railWeb);

    const railHead = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.028, 0.058), railSteelMat);
    railHead.position.set(0.0, 0.974, rz);
    benchGroup.add(railHead);
  });

  // Movable switch blades
  const POS_NORMAL_Z = -0.43;
  const POS_REVERSE_Z = -0.33;
  const movableBlades = new THREE.Group();
  movableBlades.position.set(0.0, 0.932, POS_NORMAL_Z);
  benchGroup.add(movableBlades);

  [-0.27, 0.27].forEach((bz) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.064, 0.024), brassBladeMat);
    blade.position.set(0.04, 0, bz);
    blade.castShadow = true;
    movableBlades.add(blade);
  });

  [-0.92, -0.46, 0.46, 0.92].forEach((sx) => {
    [-0.81, 0.05].forEach((bz) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.038, 0.065), steelDarkMat);
      brace.position.set(sx, 0.898, bz);
      benchGroup.add(brace);
    });
  });

  [-0.39, 0.11, -1.14, -0.74].forEach((bx) => {
    const steelTiePlate = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.032, 1.76), steelSleeperMat);
    steelTiePlate.position.set(bx, 0.812, 0.02);
    steelTiePlate.castShadow = true;
    steelTiePlate.receiveShadow = true;
    benchGroup.add(steelTiePlate);
  });

  // Mount procedural ZDJ9 C-machine (1st traction point) via adapter
  const modelAdapter = createZdj9ModelAdapter({ source: 'procedural' });
  const zdj9 = modelAdapter.getTwin();
  zdj9.root.position.set(-0.14, 0.945, 0.48);
  zdj9.root.rotation.y = Math.PI;
  benchGroup.add(zdj9.root);

  // Second traction point D-machine (ZDJ9-D, 150mm stroke / 70±3mm opening / 6mm / 4±0.5mm gap / 7.6-8.2 kN)
  const dMachineGroup = new THREE.Group();
  dMachineGroup.name = 'ZDJ9_D_Second_Traction';
  dMachineGroup.position.set(-0.94, 0.92, 0.48);
  benchGroup.add(dMachineGroup);

  const dW = 0.44;
  const dH = 0.21;
  const dL = 0.56;
  const dT = 0.020;
  const dCastMat = new THREE.MeshStandardMaterial({ color: 0x303844, roughness: 0.50, metalness: 0.58 });
  const dInnerMat = new THREE.MeshStandardMaterial({ color: 0x414a58, roughness: 0.55, metalness: 0.48 });
  const dMotorMat = new THREE.MeshStandardMaterial({ color: 0xeef2f7, roughness: 0.28, metalness: 0.16 });
  const dSteelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.86 });
  const dSwitchMat = new THREE.MeshStandardMaterial({ color: 0xcf321e, roughness: 0.36, metalness: 0.14 });
  const dClutchMat = new THREE.MeshStandardMaterial({ color: 0x26a65b, roughness: 0.32, metalness: 0.56 });

  const dFloor = new THREE.Mesh(new THREE.BoxGeometry(dW - 0.02, 0.022, dL - 0.02), dInnerMat);
  dFloor.position.y = -dH / 2 + 0.011;
  dFloor.castShadow = true;
  dFloor.receiveShadow = true;
  dMachineGroup.add(dFloor);

  const dFrontW = new THREE.Mesh(new THREE.BoxGeometry(dW, dH, dT), dCastMat);
  dFrontW.position.set(0, 0, -dL / 2 + dT / 2);
  dFrontW.castShadow = true;
  dMachineGroup.add(dFrontW);

  const dBackW = new THREE.Mesh(new THREE.BoxGeometry(dW, dH, dT), dCastMat);
  dBackW.position.set(0, 0, dL / 2 - dT / 2);
  dBackW.castShadow = true;
  dMachineGroup.add(dBackW);

  const dLeftW = new THREE.Mesh(new THREE.BoxGeometry(dT, dH, dL - dT * 2), dCastMat);
  dLeftW.position.set(-dW / 2 + dT / 2, 0, 0);
  dLeftW.castShadow = true;
  dMachineGroup.add(dLeftW);

  const dRightW = new THREE.Mesh(new THREE.BoxGeometry(dT, dH, dL - dT * 2), dCastMat);
  dRightW.position.set(dW / 2 - dT / 2, 0, 0);
  dRightW.castShadow = true;
  dMachineGroup.add(dRightW);

  // 4 mounting lugs + hex bolts
  [
    [-dW / 2 - 0.032, -dL / 2 + 0.09],
    [-dW / 2 - 0.032, dL / 2 - 0.09],
    [dW / 2 + 0.032, -dL / 2 + 0.09],
    [dW / 2 + 0.032, dL / 2 - 0.09]
  ].forEach(([lx, lz]) => {
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.034, 14), dCastMat);
    lug.position.set(lx, -dH / 2 + 0.017, lz);
    dMachineGroup.add(lug);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.048, 6), dSteelMat);
    b.position.set(lx, -dH / 2 + 0.032, lz);
    dMachineGroup.add(b);
  });

  // Internal cream motor cylinder
  const dMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.24, 18), dMotorMat);
  dMotor.rotation.x = Math.PI / 2;
  dMotor.position.set(-0.115, 0.018, 0.02);
  dMotor.castShadow = true;
  dMachineGroup.add(dMotor);

  // Internal rotating dry friction clutch drum (glows amber during force-gauge slip test)
  const dClutchRef = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.072, 20), dClutchMat);
  dClutchRef.rotation.x = Math.PI / 2;
  dClutchRef.position.set(-0.08, -0.028, -0.145);
  dMachineGroup.add(dClutchRef);
  const dClutchHub = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.082, 8), new THREE.MeshStandardMaterial({ color: 0xf5c662, roughness: 0.25, metalness: 0.85 }));
  dClutchHub.rotation.x = Math.PI / 2;
  dClutchHub.position.set(0, 0, 0);
  dClutchRef.add(dClutchHub);

  // Internal orange-red switchgroup blocks
  [-0.08, 0.08].forEach((sz) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.078, 0.092), dSwitchMat);
    sw.position.set(0.085, 0.005, sz);
    dMachineGroup.add(sw);
    const swHood = new THREE.Mesh(
      new THREE.BoxGeometry(0.112, 0.032, 0.088),
      new THREE.MeshStandardMaterial({ color: 0xe2f1ff, transparent: true, opacity: 0.35, roughness: 0.08 })
    );
    swHood.position.set(0.085, 0.056, sz);
    dMachineGroup.add(swHood);
  });

  // D-machine front throw/indication bosses & rear dust tubes
  const dThrowBoss = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.086, 0.056), dCastMat);
  dThrowBoss.position.set(-0.02, -0.035, -dL / 2 - 0.024);
  dMachineGroup.add(dThrowBoss);
  const dIndBoss = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.096, 0.056), dCastMat);
  dIndBoss.position.set(0.095, -0.015, -dL / 2 - 0.024);
  dMachineGroup.add(dIndBoss);
  [-0.02, 0.095].forEach((rx) => {
    const rt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 12), dCastMat);
    rt.rotation.x = Math.PI / 2;
    rt.position.set(rx, -0.03, dL / 2 + 0.08);
    dMachineGroup.add(rt);
  });

  // D-machine throw rod & 4mm indication rod reaching toward 2nd traction point on switch blades
  const dThrowRodRef = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.64, 14), dSteelMat);
  dThrowRodRef.rotation.x = Math.PI / 2;
  dThrowRodRef.position.set(-0.02, -0.035, -0.58);
  dMachineGroup.add(dThrowRodRef);

  const dIndRodRef = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.62, 12), new THREE.MeshStandardMaterial({ color: 0xf5c662, roughness: 0.26, metalness: 0.86 }));
  dIndRodRef.rotation.x = Math.PI / 2;
  dIndRodRef.position.set(0.095, -0.012, -0.57);
  dMachineGroup.add(dIndRodRef);

  // Second connecting bar across switch blades at D-machine (planing point / 2nd traction)
  const dSecondConnBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.56), dCastMat);
  dSecondConnBar.position.set(-0.02, -0.038, -0.86);
  dMachineGroup.add(dSecondConnBar);

  // Hinged aluminum lid with neutral "ZDJ9-D 第二牵引点" embossed top (hinged on +X edge toward C-machine gap so -X/+Z camera sees full cavity)
  const dLidPivot = new THREE.Group();
  dLidPivot.position.set(dW / 2, dH / 2, 0);
  dMachineGroup.add(dLidPivot);
  const dLidTopMat = new THREE.MeshStandardMaterial({ map: createDLidTexture(), roughness: 0.36, metalness: 0.42 });
  const dLidMesh = new THREE.Mesh(
    new THREE.BoxGeometry(dW + 0.014, 0.024, dL + 0.014),
    [dSteelMat, dSteelMat, dLidTopMat, dSteelMat, dSteelMat, dSteelMat]
  );
  dLidMesh.position.set(-dW / 2, 0.012, 0);
  dLidMesh.castShadow = true;
  dLidPivot.add(dLidMesh);

  // Rail web spacer blocks (顶铁) between stock rail inner web and movable blade path
  [-0.78, -0.32, 0.58].forEach((tx) => {
    const spacerFar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.044, 0.022), steelDarkMat);
    spacerFar.position.set(tx, 0.928, -0.715);
    benchGroup.add(spacerFar);
    const spacerNear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.044, 0.022), steelDarkMat);
    spacerNear.position.set(tx, 0.928, -0.045);
    benchGroup.add(spacerNear);
    const spacerBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.042, 6), railSteelMat);
    spacerBolt.rotation.x = Math.PI / 2;
    spacerBolt.position.set(tx, 0.928, -0.026);
    benchGroup.add(spacerBolt);
  });

  // Trackside work-zone safety red flashing beacon (active once safety confirmed)
  const beaconStand = new THREE.Group();
  beaconStand.name = 'Safety_Red_Beacon';
  beaconStand.position.set(-1.30, 0.804, 0.78);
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

  // Trackside HZ-12 Waterproof Cable Terminal Box (hollowed cavity, 4 mounting ears,
  // 2 barrel hinges, front lock cylinder, waffle-ribbed lid, dual Wago strips,
  // vertical grounding busbar & green twin-resistor/dual-diode rectifier PCB)
  const cableBoxGroup = new THREE.Group();
  cableBoxGroup.name = 'HZ12_Cable_Box';
  cableBoxGroup.position.set(0.76, 0.804, 0.46);
  benchGroup.add(cableBoxGroup);

  const hzW = 0.32;
  const hzD = 0.28;
  const hzH = 0.155;
  const hzT = 0.018;
  const cbBodyMat = new THREE.MeshStandardMaterial({ color: 0x282e37, roughness: 0.48, metalness: 0.32 });
  const cbRubberMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.72, metalness: 0.15 });
  const cbSilverMat = new THREE.MeshStandardMaterial({ color: 0xd4dce6, roughness: 0.22, metalness: 0.88 });
  const cbWagoMat = new THREE.MeshStandardMaterial({ color: 0x9ea7b3, roughness: 0.44, metalness: 0.08 });
  const cbSlotMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, roughness: 0.65 });

  // Hollowed body: floor + 4 cast walls
  const cbFloor = new THREE.Mesh(new THREE.BoxGeometry(hzW, 0.022, hzD), cbBodyMat);
  cbFloor.position.y = 0.011;
  cbFloor.castShadow = true;
  cbFloor.receiveShadow = true;
  cableBoxGroup.add(cbFloor);

  const cbFrontWall = new THREE.Mesh(new THREE.BoxGeometry(hzW, hzH, hzT), cbBodyMat);
  cbFrontWall.position.set(0, hzH / 2, hzD / 2 - hzT / 2);
  cbFrontWall.castShadow = true;
  cableBoxGroup.add(cbFrontWall);

  const cbBackWall = new THREE.Mesh(new THREE.BoxGeometry(hzW, hzH, hzT), cbBodyMat);
  cbBackWall.position.set(0, hzH / 2, -hzD / 2 + hzT / 2);
  cbBackWall.castShadow = true;
  cableBoxGroup.add(cbBackWall);

  const cbLeftWall = new THREE.Mesh(new THREE.BoxGeometry(hzT, hzH, hzD - hzT * 2), cbBodyMat);
  cbLeftWall.position.set(-hzW / 2 + hzT / 2, hzH / 2, 0);
  cbLeftWall.castShadow = true;
  cableBoxGroup.add(cbLeftWall);

  const cbRightWall = new THREE.Mesh(new THREE.BoxGeometry(hzT, hzH, hzD - hzT * 2), cbBodyMat);
  cbRightWall.position.set(hzW / 2 - hzT / 2, hzH / 2, 0);
  cbRightWall.castShadow = true;
  cableBoxGroup.add(cbRightWall);

  // Subtle floor cable knockout rings
  [-0.075, 0.065].forEach((kx) => {
    [-0.055, 0.055].forEach((kz) => {
      const knock = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.003, 6, 16), cbSlotMat);
      knock.rotation.x = Math.PI / 2;
      knock.position.set(kx, 0.024, kz);
      cableBoxGroup.add(knock);
    });
  });

  // 4 external bolted mounting ears
  [
    [0, hzD / 2 + 0.026, 0.11, 0.052],
    [0, -hzD / 2 - 0.026, 0.11, 0.052],
    [-hzW / 2 - 0.024, 0.03, 0.048, 0.075],
    [hzW / 2 + 0.024, 0.03, 0.048, 0.075]
  ].forEach(([ex, ez, ew, ed]) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(ew, 0.026, ed), cbBodyMat);
    ear.position.set(ex, 0.013, ez);
    cableBoxGroup.add(ear);
    const eBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.032, 6), cbSilverMat);
    eBolt.position.set(ex, 0.022, ez);
    cableBoxGroup.add(eBolt);
  });

  // 2 heavy rear hinge barrels
  [-0.088, 0.088].forEach((hx) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.052, 14), cbBodyMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(hx, hzH, -hzD / 2 - 0.014);
    cableBoxGroup.add(barrel);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.062, 10), cbSilverMat);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(hx, hzH, -hzD / 2 - 0.014);
    cableBoxGroup.add(pin);
  });

  // Front-center vertical cylindrical lock barrel with black waterproof cap & key pinhole
  const lockBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.095, 16), cbBodyMat);
  lockBarrel.position.set(0, 0.095, hzD / 2 + 0.018);
  cableBoxGroup.add(lockBarrel);
  const lockCap = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.026, 16), cbRubberMat);
  lockCap.position.set(0, 0.148, hzD / 2 + 0.018);
  cableBoxGroup.add(lockCap);
  const keyHole = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 10), new THREE.MeshStandardMaterial({ color: 0xd4a442, metalness: 0.85, roughness: 0.25 }));
  keyHole.rotation.x = Math.PI / 2;
  keyHole.position.set(0, 0.125, hzD / 2 + 0.040);
  cableBoxGroup.add(keyHole);

  // Vertical silver grounding/shielding busbar on inner left wall with 6 stainless screws
  const groundBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.19), cbSilverMat);
  groundBar.position.set(-hzW / 2 + hzT + 0.014, 0.048, 0);
  cableBoxGroup.add(groundBar);
  for (let i = 0; i < 6; i++) {
    const gScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 8), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.9, roughness: 0.18 }));
    gScrew.position.set(-hzW / 2 + hzT + 0.014, 0.058, -0.075 + i * 0.03);
    cableBoxGroup.add(gScrew);
  }

  // Two parallel grey Wago-style DIN-rail multi-way push-in terminal strips (1-12 & 13-24)
  const wagoRows = [
    { z: -0.068, startNum: 1 },
    { z: 0.016, startNum: 13 }
  ];
  wagoRows.forEach(({ z, startNum }) => {
    const stripBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.046, 0.038), cbWagoMat);
    stripBody.position.set(-0.008, 0.046, z);
    cableBoxGroup.add(stripBody);
    // End clamps
    [-0.095, 0.079].forEach((cx) => {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.054, 0.042), cbSlotMat);
      clamp.position.set(cx, 0.050, z);
      cableBoxGroup.add(clamp);
    });
    // Spring-clamp slot array
    for (let i = 0; i < 12; i++) {
      const sx = -0.082 + i * 0.0135;
      [-0.011, 0.011].forEach((szOff) => {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.010, 0.009), cbSlotMat);
        slot.position.set(sx, 0.068, z + szOff);
        cableBoxGroup.add(slot);
      });
    }
    // White numbered label strip down center
    const numStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.162, 0.014),
      new THREE.MeshBasicMaterial({ map: createWagoStripLabelTexture(startNum) })
    );
    numStrip.rotation.x = -Math.PI / 2;
    numStrip.position.set(-0.008, 0.070, z);
    cableBoxGroup.add(numStrip);
  });

  // Green PCB outdoor rectifier/resistor board inside front bay
  const pcbGroup = new THREE.Group();
  pcbGroup.position.set(0.01, 0.036, 0.082);
  cableBoxGroup.add(pcbGroup);
  const pcbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.155, 0.006, 0.062),
    new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.42, metalness: 0.12 })
  );
  pcbGroup.add(pcbBoard);
  // 2 parallel dark-green enamel cylindrical power resistors held by silver metal clips
  const resistorMat = new THREE.MeshStandardMaterial({ color: 0x2c5c2e, roughness: 0.28, metalness: 0.16 });
  [-0.014, 0.014].forEach((rz) => {
    const res = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.088, 14), resistorMat);
    res.rotation.z = Math.PI / 2;
    res.position.set(0.004, 0.016, rz);
    pcbGroup.add(res);
    [-0.026, 0.032].forEach((cx) => {
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.024), cbSilverMat);
      clip.position.set(cx, 0.012, rz);
      pcbGroup.add(clip);
    });
  });
  // 2 black axial rectifier diodes with silver cathode bands
  const diodeBodyMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.36 });
  [-0.014, 0.014].forEach((dz) => {
    const diode = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.018, 10), diodeBodyMat);
    diode.rotation.z = Math.PI / 2;
    diode.position.set(-0.056, 0.010, dz);
    pcbGroup.add(diode);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0035, 10), cbSilverMat);
    band.rotation.z = Math.PI / 2;
    band.position.set(-0.050, 0.010, dz);
    pcbGroup.add(band);
  });
  // Small grey 2-pin push-in plug at opposite corner
  const plug2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.022), cbWagoMat);
  plug2.position.set(0.062, 0.012, 0.012);
  pcbGroup.add(plug2);

  // Hinged stepped raised-bevel lid with embossed "HZ-12" top & 3x3 waffle ribs inside
  const cableBoxLidPivot = new THREE.Group();
  cableBoxLidPivot.position.set(0, hzH, -hzD / 2);
  cableBoxGroup.add(cableBoxLidPivot);

  const cbLidOuter = new THREE.Mesh(new THREE.BoxGeometry(hzW + 0.016, 0.018, hzD + 0.016), cbBodyMat);
  cbLidOuter.position.set(0, 0.009, hzD / 2);
  cbLidOuter.castShadow = true;
  cableBoxLidPivot.add(cbLidOuter);

  const hz12TopMat = new THREE.MeshStandardMaterial({
    map: createHz12LidTexture(),
    roughness: 0.44,
    metalness: 0.28
  });
  const cbLidDome = new THREE.Mesh(
    new THREE.BoxGeometry(hzW - 0.048, 0.022, hzD - 0.048),
    [cbBodyMat, cbBodyMat, hz12TopMat, cbBodyMat, cbBodyMat, cbBodyMat]
  );
  cbLidDome.position.set(0, 0.028, hzD / 2);
  cbLidDome.castShadow = true;
  cableBoxLidPivot.add(cbLidDome);

  // Perimeter black waterproof rubber gasket on underside
  const gasketGeo = new THREE.BoxGeometry(hzW - 0.012, 0.007, 0.012);
  [hzD / 2 - hzD / 2 + 0.012, hzD / 2 + hzD / 2 - 0.012].forEach((gz) => {
    const gMesh = new THREE.Mesh(gasketGeo, cbRubberMat);
    gMesh.position.set(0, -0.002, gz);
    cableBoxLidPivot.add(gMesh);
  });
  [-hzW / 2 + 0.012, hzW / 2 - 0.012].forEach((gx) => {
    const gSide = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.007, hzD - 0.024), cbRubberMat);
    gSide.position.set(gx, -0.002, hzD / 2);
    cableBoxLidPivot.add(gSide);
  });

  // 3x3 waffle reinforcing rib grid on underside of lid
  [-0.055, 0.055].forEach((rx) => {
    const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.012, hzD - 0.045), cbSlotMat);
    ribZ.position.set(rx, -0.004, hzD / 2);
    cableBoxLidPivot.add(ribZ);
  });
  [hzD / 2 - 0.048, hzD / 2 + 0.048].forEach((rz) => {
    const ribX = new THREE.Mesh(new THREE.BoxGeometry(hzW - 0.045, 0.012, 0.007), cbSlotMat);
    ribX.position.set(0, -0.004, rz);
    cableBoxLidPivot.add(ribX);
  });

  // Connecting armored flexible conduit (蛇管) between HZ-12 cable box and ZDJ9 housing
  const cbConduit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.62, 12),
    new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.78 })
  );
  cbConduit.rotation.z = Math.PI / 2;
  cbConduit.rotation.y = 0.28;
  cbConduit.position.set(0.45, 0.855, 0.36);
  benchGroup.add(cbConduit);

  // Steel-tie hanging iron clamp plates & M22 hanging iron bolts (4 sets)
  const hangingBoltMeshes = [];
  const hangingIronPositions = [
    [-0.39, -0.74], [-0.39, -0.02],
    [0.11, -0.74], [0.11, -0.02]
  ];
  hangingIronPositions.forEach(([hx, hz]) => {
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

  // 2mm / 4mm close-fit test gauge block wedged between near stock rail and switch blade
  const gaugeBlockGroup = new THREE.Group();
  gaugeBlockGroup.position.set(0.42, 0.96, -0.045);
  gaugeBlockGroup.visible = false;
  const gaugeHeadMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3, metalness: 0.5 });
  const gaugeHead = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.072, 0.024), gaugeHeadMat);
  gaugeBlockGroup.add(gaugeHead);
  const gaugeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.20, 10), steelDarkMat);
  gaugeHandle.position.y = 0.13;
  gaugeBlockGroup.add(gaugeHandle);
  benchGroup.add(gaugeBlockGroup);

  // 6mm D-machine planing-point test gauge block (crimson-purple)
  const gauge6mmGroup = new THREE.Group();
  gauge6mmGroup.position.set(-0.62, 0.96, -0.045);
  gauge6mmGroup.visible = false;
  const gauge6Head = new THREE.Mesh(
    new THREE.BoxGeometry(0.082, 0.076, 0.048),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3, metalness: 0.45 })
  );
  gauge6mmGroup.add(gauge6Head);
  const gauge6Handle = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.22, 10), steelDarkMat);
  gauge6Handle.position.y = 0.14;
  gauge6mmGroup.add(gauge6Handle);
  benchGroup.add(gauge6mmGroup);

  // Standalone 15mm obstacle block & FY-15K hydraulic/S-type load-cell sensor rig
  const forceRigGroup = new THREE.Group();
  forceRigGroup.name = 'FY15K_Force_Rig';
  forceRigGroup.position.set(-0.72, 0.955, -0.045);
  forceRigGroup.visible = false;
  const obsMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.25, roughness: 0.32, metalness: 0.22 });
  const obsBlock15 = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.082, 0.056), obsMat);
  forceRigGroup.add(obsBlock15);
  const loadCellBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.26, metalness: 0.72 })
  );
  loadCellBody.rotation.x = Math.PI / 2;
  loadCellBody.position.set(0, 0.02, 0.082);
  forceRigGroup.add(loadCellBody);
  const loadCellPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.072, 12), railSteelMat);
  loadCellPiston.rotation.x = Math.PI / 2;
  loadCellPiston.position.set(0, 0.02, 0.145);
  forceRigGroup.add(loadCellPiston);
  const loadCellCable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })
  );
  loadCellCable.rotation.z = Math.PI / 2;
  loadCellCable.position.set(-0.14, 0.03, 0.11);
  forceRigGroup.add(loadCellCable);
  const forceUnitProp = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.048, 0.13),
    new THREE.MeshStandardMaterial({ color: 0x0f1f33, roughness: 0.42, metalness: 0.5 })
  );
  forceUnitProp.position.set(-0.28, 0.01, 0.12);
  forceRigGroup.add(forceUnitProp);
  const forceUnitScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.068, 0.046),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
  );
  forceUnitScreen.rotation.x = -Math.PI / 2;
  forceUnitScreen.position.set(-0.28, 0.036, 0.11);
  forceRigGroup.add(forceUnitScreen);
  benchGroup.add(forceRigGroup);

  // Invisible anchor helpers for maintenance hotspots
  const anchorCableBox = new THREE.Object3D();
  anchorCableBox.position.set(0.76, 1.01, 0.46);
  benchGroup.add(anchorCableBox);

  const anchorHangingBolt = new THREE.Object3D();
  anchorHangingBolt.position.set(-0.39, 0.92, 0.02);
  benchGroup.add(anchorHangingBolt);

  const anchorRailFit = new THREE.Object3D();
  anchorRailFit.position.set(0.68, 1.02, -0.06);
  benchGroup.add(anchorRailFit);

  const anchorGauge24 = new THREE.Object3D();
  anchorGauge24.position.set(0.42, 1.05, -0.045);
  benchGroup.add(anchorGauge24);

  const anchorDMachine = new THREE.Object3D();
  anchorDMachine.position.set(-0.94, 1.12, 0.42);
  benchGroup.add(anchorDMachine);

  const anchorForcePoint = new THREE.Object3D();
  anchorForcePoint.position.set(-0.72, 1.06, -0.05);
  benchGroup.add(anchorForcePoint);

  // Dwarf color-light signal head
  const sigMast = new THREE.Group();
  sigMast.position.set(1.18, 0.805, -0.76);
  const sigHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.16), steelDarkMat);
  sigHousing.position.y = 0.18;
  sigHousing.castShadow = true;
  sigMast.add(sigHousing);

  const sigGreenMat = new THREE.MeshStandardMaterial({
    color: 0x45f29a,
    emissive: 0x22e07a,
    emissiveIntensity: 2.2
  });
  const sigYellowMat = new THREE.MeshStandardMaterial({
    color: 0xffca48,
    emissive: 0xffaa00,
    emissiveIntensity: 0.15
  });
  const greenLens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), sigGreenMat);
  greenLens.position.set(-0.072, 0.25, 0);
  sigMast.add(greenLens);

  const yellowLens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), sigYellowMat);
  yellowLens.position.set(-0.072, 0.12, 0);
  sigMast.add(yellowLens);
  benchGroup.add(sigMast);

  // Local inspection lights over the machine cavity
  const benchKeyLight = new THREE.PointLight(0xf6f9ff, 2.2, 5.2, 1.6);
  benchKeyLight.position.set(-0.25, 2.25, 0.65);
  benchGroup.add(benchKeyLight);

  const benchRimLight = new THREE.PointLight(0xffe6b8, 1.0, 4.2, 1.8);
  benchRimLight.position.set(0.65, 1.85, 1.15);
  benchGroup.add(benchRimLight);

  // External cycle state (controlled by scenario playback or curve scrubber)
  let currentCyclePos = 0.0;
  let isMoving = false;
  let dirSign = 1;
  let signalAspect = 'green'; // 'green' | 'moving_yellow' | 'alarm_flash'
  let cableBoxTargetOpen = 0.0;
  let cableBoxCurOpen = 0.0;
  let dLidTargetOpen = 1.0;
  let dLidCurOpen = 1.0;
  let forceSlipActive = false;
  let forceTargetMachine = 'D';
  let boltHighlightTimer = 0.0;
  let safetyBeaconActive = false;

  dLidPivot.rotation.z = -1.72;
  zdj9.syncMechanicalCycle(0.0, false, 1, 0);

  const setCycleState = (pos, moving = false, directionSign = 1) => {
    currentCyclePos = THREE.MathUtils.clamp(pos, 0, 1);
    isMoving = Boolean(moving);
    dirSign = directionSign >= 0 ? 1 : -1;
  };

  const setSignalAspect = (aspect) => {
    signalAspect = aspect;
  };

  const setCableBoxOpen = (open) => {
    cableBoxTargetOpen = open ? 1.0 : 0.0;
  };

  const isCableBoxOpen = () => cableBoxTargetOpen > 0.5;

  const setDMachineLidOpen = (open) => {
    dLidTargetOpen = open ? 1.0 : 0.0;
  };

  const setSafetyBeaconActive = (active) => {
    safetyBeaconActive = Boolean(active);
  };

  const setGaugeBlock = (mode = 'none') => {
    gaugeBlockGroup.visible = false;
    gauge6mmGroup.visible = false;
    if (mode === '2mm') {
      gaugeBlockGroup.visible = true;
      gaugeHeadMat.color.setHex(0x22c55e);
      gaugeHead.scale.z = 1.0;
    } else if (mode === '4mm') {
      gaugeBlockGroup.visible = true;
      gaugeHeadMat.color.setHex(0xff4d4f);
      gaugeHead.scale.z = 1.8;
    } else if (mode === '6mm') {
      gauge6mmGroup.visible = true;
    }
  };

  const setForceRigState = ({ inserted = false, targetMachine = 'D', slipping = false } = {}) => {
    forceTargetMachine = targetMachine === 'C' ? 'C' : 'D';
    forceSlipActive = Boolean(inserted && slipping);
    forceRigGroup.visible = Boolean(inserted);
    const fx = forceTargetMachine === 'C' ? 0.26 : -0.72;
    forceRigGroup.position.set(fx, 0.955, -0.045);
    anchorForcePoint.position.set(fx, 1.06, -0.05);
  };

  const pulseHangingBolts = () => {
    boltHighlightTimer = 0.9;
  };

  const tmpWorld = new THREE.Vector3();
  const getMaintenanceAnchors = () => {
    const readPos = (obj) => obj.getWorldPosition(tmpWorld).clone();
    const diagTps = zdj9.getTestPointWorldAnchors();
    const gapAnchor = diagTps.find((t) => t.id === 'BP_GAP_CHECK')?.worldPos || new THREE.Vector3();
    return [
      { id: 'CABLE_BOX_XB', label: 'HZ-12 电缆终端盒', toolHint: 'meter_287c', worldPos: readPos(anchorCableBox) },
      { id: 'BOLT_MOUNT_FOOT', label: '转辙机安装螺栓', toolHint: 'hammer', worldPos: zdj9.getMaintenanceLocalAnchor('BOLT_MOUNT_FOOT') },
      { id: 'BOLT_HANGING_IRON', label: '钢枕吊铁螺栓', toolHint: 'hammer', worldPos: readPos(anchorHangingBolt) },
      { id: 'RAIL_FIT_CHECK', label: '开程与密贴长度[0/0.5级]', toolHint: 'feeler', worldPos: readPos(anchorRailFit) },
      { id: 'BP_GAP_CHECK', label: '表示缺口[第4级]', toolHint: 'feeler', worldPos: gapAnchor },
      { id: 'GAUGE_24_POINT', label: '2/4mm 安全试验[第1级]', toolHint: 'gauge_24', worldPos: readPos(anchorGauge24) },
      { id: 'HAND_CRANK_PORT', label: '手摇把插孔[第2级反弹]', toolHint: 'crank', worldPos: zdj9.getMaintenanceLocalAnchor('HAND_CRANK_PORT') },
      { id: 'D_MACHINE_CHECK', label: 'D机二牵[70mm/6mm/4mm]', toolHint: 'feeler', worldPos: readPos(anchorDMachine) },
      { id: 'FORCE_TEST_POINT', label: '摩擦力测力点[1.5级]', toolHint: 'force_gauge', worldPos: readPos(anchorForcePoint) }
    ];
  };

  const update = (elapsed, dt) => {
    if (safetyBeaconActive) {
      const pulse = Math.sin(elapsed * Math.PI * 8.0) > 0 ? 3.2 : 0.45;
      redBeaconMat.emissiveIntensity = pulse;
    } else {
      redBeaconMat.emissiveIntensity = 0.16;
    }

    cableBoxCurOpen += (cableBoxTargetOpen - cableBoxCurOpen) * Math.min(1, dt * 6.5);
    cableBoxLidPivot.rotation.x = -1.92 * cableBoxCurOpen;

    dLidCurOpen += (dLidTargetOpen - dLidCurOpen) * Math.min(1, dt * 6.5);
    dLidPivot.rotation.z = -1.72 * dLidCurOpen;

    if (forceSlipActive) {
      dClutchRef.rotation.z += dt * (forceTargetMachine === 'D' ? 14.0 : 4.0);
      dClutchRef.material.emissive.setHex(0xf97316);
      dClutchRef.material.emissiveIntensity = forceTargetMachine === 'D' ? 0.55 + Math.sin(elapsed * 22.0) * 0.35 : 0.12;
      obsBlock15.material.emissiveIntensity = 0.5 + Math.sin(elapsed * 26.0) * 0.35;
    } else {
      dClutchRef.material.emissive.setHex(0x000000);
      dClutchRef.material.emissiveIntensity = 0;
      obsBlock15.material.emissiveIntensity = 0.25;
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
    movableBlades.position.z = THREE.MathUtils.lerp(POS_NORMAL_Z, POS_REVERSE_Z, rodPhase);

    // D-machine (2nd traction point) lags C-machine slightly and translates 70/160 ratio
    const dLagPhase = THREE.MathUtils.clamp((rodPhase - 0.06) / 0.94, 0, 1);
    const dStrokeShift = THREE.MathUtils.lerp(0.024, -0.024, dLagPhase);
    dThrowRodRef.position.z = -0.58 + dStrokeShift;
    dIndRodRef.position.z = -0.57 + dStrokeShift;
    dSecondConnBar.position.z = -0.86 + dStrokeShift;
    if (isMoving) {
      dClutchRef.rotation.z += dt * 11.0 * dirSign;
    }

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

    zdj9.update(dt, elapsed);
  };

  return {
    root,
    benchGroup,
    modelAdapter,
    zdj9,
    setCycleState,
    getCyclePos: () => currentCyclePos,
    setSignalAspect,
    getSignalAspect: () => signalAspect,
    setCableBoxOpen,
    isCableBoxOpen,
    setDMachineLidOpen,
    setSafetyBeaconActive,
    setGaugeBlock,
    setForceRigState,
    pulseHangingBolts,
    getMaintenanceAnchors,
    update
  };
}
