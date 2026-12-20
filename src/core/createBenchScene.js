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
    label: '电缆盒',
    pos: [-1.05, 1.38, 1.38],
    target: [-0.46, 0.94, 0.76]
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

  [-0.39, 0.11].forEach((bx) => {
    const steelTiePlate = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.032, 1.76), steelSleeperMat);
    steelTiePlate.position.set(bx, 0.812, 0.02);
    steelTiePlate.castShadow = true;
    steelTiePlate.receiveShadow = true;
    benchGroup.add(steelTiePlate);
  });

  // Mount procedural ZDJ9 machine via adapter
  const modelAdapter = createZdj9ModelAdapter({ source: 'procedural' });
  const zdj9 = modelAdapter.getTwin();
  zdj9.root.position.set(-0.14, 0.945, 0.48);
  zdj9.root.rotation.y = Math.PI;
  benchGroup.add(zdj9.root);

  // Passive current sensing demo box (neutral educational prop)
  const sensorBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.125, 0.17),
    new THREE.MeshStandardMaterial({ color: 0x124e78, roughness: 0.3, metalness: 0.65 })
  );
  sensorBox.position.set(-0.88, 0.865, 0.52);
  sensorBox.castShadow = true;
  benchGroup.add(sensorBox);

  // Trackside XB Cable Box (hinged lid + 12 terminal posts X1-X5 + cable conduit)
  const cableBoxGroup = new THREE.Group();
  cableBoxGroup.name = 'XB_Cable_Box';
  cableBoxGroup.position.set(0.76, 0.804, 0.46);
  benchGroup.add(cableBoxGroup);

  const cbBodyMat = new THREE.MeshStandardMaterial({ color: 0x353c48, roughness: 0.52, metalness: 0.6 });
  const cbBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.22), cbBodyMat);
  cbBase.position.y = 0.075;
  cbBase.castShadow = true;
  cableBoxGroup.add(cbBase);

  const cbInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.02, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x202733, roughness: 0.7 })
  );
  cbInner.position.y = 0.145;
  cableBoxGroup.add(cbInner);

  const cbBrassMat = new THREE.MeshStandardMaterial({ color: 0xe3b64c, roughness: 0.25, metalness: 0.88 });
  const cbInsulMat = new THREE.MeshStandardMaterial({ color: 0xd9e0e8, roughness: 0.45 });
  for (let i = 0; i < 6; i++) {
    const tx = -0.09 + i * 0.036;
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.09), cbInsulMat);
    block.position.set(tx, 0.16, 0);
    cableBoxGroup.add(block);
    [-0.026, 0.026].forEach((tz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.032, 10), cbBrassMat);
      post.position.set(tx, 0.172, tz);
      cableBoxGroup.add(post);
    });
  }

  // Hinged cable box lid
  const cableBoxLidPivot = new THREE.Group();
  cableBoxLidPivot.position.set(0, 0.155, -0.11);
  cableBoxGroup.add(cableBoxLidPivot);
  const cbLid = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.022, 0.235), new THREE.MeshStandardMaterial({ color: 0x475161, roughness: 0.42, metalness: 0.68 }));
  cbLid.position.set(0, 0.011, 0.11);
  cbLid.castShadow = true;
  cableBoxLidPivot.add(cbLid);

  // Connecting armored cable conduit between XB cable box and ZDJ9 housing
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

  const sensorCable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0x22b8cf, roughness: 0.4 })
  );
  sensorCable.rotation.z = Math.PI / 2;
  sensorCable.position.set(-0.62, 0.84, 0.56);
  benchGroup.add(sensorCable);

  const sensorLedMat = new THREE.MeshStandardMaterial({
    color: 0x48f5a2,
    emissive: 0x22e58a,
    emissiveIntensity: 1.8
  });
  const sensorLed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), sensorLedMat);
  sensorLed.position.set(-0.88, 0.938, 0.52);
  benchGroup.add(sensorLed);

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
  let boltHighlightTimer = 0.0;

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

  const setGaugeBlock = (mode = 'none') => {
    if (mode === '2mm') {
      gaugeBlockGroup.visible = true;
      gaugeHeadMat.color.setHex(0x22c55e);
      gaugeHead.scale.z = 1.0;
    } else if (mode === '4mm') {
      gaugeBlockGroup.visible = true;
      gaugeHeadMat.color.setHex(0xff4d4f);
      gaugeHead.scale.z = 1.8;
    } else {
      gaugeBlockGroup.visible = false;
    }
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
      { id: 'CABLE_BOX_XB', label: '轨旁电缆盒(XB)', toolHint: 'meter_287c', worldPos: readPos(anchorCableBox) },
      { id: 'BOLT_MOUNT_FOOT', label: '转辙机安装螺栓', toolHint: 'hammer', worldPos: zdj9.getMaintenanceLocalAnchor('BOLT_MOUNT_FOOT') },
      { id: 'BOLT_HANGING_IRON', label: '钢枕吊铁螺栓', toolHint: 'hammer', worldPos: readPos(anchorHangingBolt) },
      { id: 'RAIL_FIT_CHECK', label: '尖轨密贴长度', toolHint: 'feeler', worldPos: readPos(anchorRailFit) },
      { id: 'BP_GAP_CHECK', label: '表示缺口检查点', toolHint: 'feeler', worldPos: gapAnchor },
      { id: 'GAUGE_24_POINT', label: '2/4mm 扳动试验', toolHint: 'gauge_24', worldPos: readPos(anchorGauge24) },
      { id: 'HAND_CRANK_PORT', label: '手摇把插孔', toolHint: 'crank', worldPos: zdj9.getMaintenanceLocalAnchor('HAND_CRANK_PORT') }
    ];
  };

  const update = (elapsed, dt) => {
    sensorLedMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 3.6) * 0.7;

    cableBoxCurOpen += (cableBoxTargetOpen - cableBoxCurOpen) * Math.min(1, dt * 6.5);
    cableBoxLidPivot.rotation.x = -1.85 * cableBoxCurOpen;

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
    setGaugeBlock,
    pulseHangingBolts,
    getMaintenanceAnchors,
    update
  };
}
