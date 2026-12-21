import * as THREE from 'three';
import { ZDJ9_PARTS } from '../data/zdj9PartsData.js';

/**
 * Procedural 12-assembly ZDJ9 AC electric point machine (internal locking
 * configuration with rail-side adjusting rod & indication tie rods) and
 * four-stage coupled kinematics aligned to the 6.5s T1-T6 action current stages.
 *
 * All markings and descriptions are neutral educational labels.
 */

function createLidTexture(lidText = 'Z D J 9') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 768;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 1024, 768);
  g.addColorStop(0, '#c0c7d1');
  g.addColorStop(0.5, '#cdd4de');
  g.addColorStop(1, '#aeb6c2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 768);

  ctx.strokeStyle = 'rgba(72, 82, 96, 0.38)';
  ctx.lineWidth = 10;
  ctx.strokeRect(38, 38, 948, 692);
  ctx.strokeStyle = 'rgba(248, 251, 255, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, 932, 676);

  // Neutral embossed "Z D J 9" top-cover relief
  ctx.save();
  ctx.translate(512, 384);
  ctx.strokeStyle = 'rgba(85, 95, 108, 0.32)';
  ctx.lineWidth = 5;
  ctx.strokeRect(-145, -245, 290, 490);

  ctx.rotate(-Math.PI / 2);
  ctx.font = '800 92px "Arial Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(72, 80, 92, 0.65)';
  ctx.fillText(lidText, 4, 5);
  ctx.fillStyle = 'rgba(242, 246, 252, 0.85)';
  ctx.fillText(lidText, -3, -3);
  ctx.fillStyle = '#b9c1cc';
  ctx.fillText(lidText, 0, 0);
  ctx.strokeStyle = 'rgba(78, 88, 102, 0.55)';
  ctx.lineWidth = 3.5;
  ctx.strokeText(lidText, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHelicalScrewTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfd7e2';
  ctx.fillRect(0, 0, 512, 128);
  for (let x = -128; x < 512; x += 20) {
    const grad = ctx.createLinearGradient(x, 0, x + 15, 128);
    grad.addColorStop(0, '#495362');
    grad.addColorStop(0.45, '#f7faff');
    grad.addColorStop(1, '#5d6878');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 13, 0);
    ctx.lineTo(x + 39, 128);
    ctx.lineTo(x + 26, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.2, 1);
  return tex;
}

function createMotorNameplateTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dfe5ee';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 24px Consolas, sans-serif';
  ctx.fillText('ZDJ9-EDU', 22, 42);
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 19px Consolas, sans-serif';
  ctx.fillText('3~ AC380V 50Hz', 22, 74);
  ctx.fillStyle = '#b91c1c';
  ctx.fillText('IP54  S2-30min', 22, 104);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildZdj9Machine(options = {}) {
  const variant = options.variant === 'D' ? 'D' : 'C';
  const hasTrailingProtector =
    options.hasTrailingProtector !== undefined ? Boolean(options.hasTrailingProtector) : variant === 'D';
  const lidLabel = options.lidLabel || (variant === 'D' ? 'Z D J 9 - D' : 'Z D J 9 - C');

  const machineRoot = new THREE.Group();
  machineRoot.name = `ZDJ9_${variant}_Procedural_Assembly`;

  // 1. Industrial PBR material palette
  const housingCharcoalMat = new THREE.MeshStandardMaterial({ color: 0x373e48, roughness: 0.52, metalness: 0.62 });
  const innerWallMat = new THREE.MeshStandardMaterial({ color: 0x464f5c, roughness: 0.56, metalness: 0.52 });
  const lidSilverMat = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.34, metalness: 0.66 });
  const motorCreamWhiteMat = new THREE.MeshStandardMaterial({ color: 0xeef2f7, roughness: 0.28, metalness: 0.16 });
  const machinedSteelMat = new THREE.MeshStandardMaterial({ color: 0xd4dce6, roughness: 0.20, metalness: 0.88 });
  const darkHardSteelMat = new THREE.MeshStandardMaterial({ color: 0x1f252e, roughness: 0.44, metalness: 0.78 });
  const rubberBlackMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.84, metalness: 0.06 });
  const gearboxShellMat = new THREE.MeshStandardMaterial({ color: 0x4b5c74, roughness: 0.38, metalness: 0.64 });
  const pedestalOrangeRedMat = new THREE.MeshStandardMaterial({ color: 0xcf321e, roughness: 0.36, metalness: 0.14 });
  const staticTanMat = new THREE.MeshStandardMaterial({ color: 0xc9963b, roughness: 0.44, metalness: 0.12 });
  const silverContactMat = new THREE.MeshStandardMaterial({ color: 0xf0f5fb, roughness: 0.16, metalness: 0.94 });
  const brassGoldMat = new THREE.MeshStandardMaterial({ color: 0xdfb045, roughness: 0.24, metalness: 0.88 });
  const sinteredCopperMat = new THREE.MeshStandardMaterial({ color: 0xc87a38, roughness: 0.32, metalness: 0.82 });
  const gearGreenMat = new THREE.MeshStandardMaterial({ color: 0x26a65b, roughness: 0.32, metalness: 0.56 });
  const discSpringGreenMat = new THREE.MeshStandardMaterial({ color: 0x2f8f5b, roughness: 0.36, metalness: 0.64 });
  const camLavenderMat = new THREE.MeshStandardMaterial({ color: 0x9b92c4, roughness: 0.32, metalness: 0.62 });
  const coverGrassGreenMat = new THREE.MeshStandardMaterial({ color: 0x5ea84c, roughness: 0.38, metalness: 0.42 });
  const snapBlueMat = new THREE.MeshStandardMaterial({ color: 0x1b5eb8, roughness: 0.32, metalness: 0.58 });
  const safetyYellowMat = new THREE.MeshStandardMaterial({ color: 0xf2c935, roughness: 0.34, metalness: 0.24 });
  const redPaintMarkMat = new THREE.MeshStandardMaterial({ color: 0xff1e26, emissive: 0x7a080c, emissiveIntensity: 0.35, roughness: 0.3 });
  const phenolicBrownMat = new THREE.MeshStandardMaterial({ color: 0x6e3f24, roughness: 0.52, metalness: 0.08 });
  const insulPurpleMat = new THREE.MeshStandardMaterial({ color: 0x6b3fa0, roughness: 0.48, metalness: 0.1 });
  const wagoGreyMat = new THREE.MeshStandardMaterial({ color: 0xd9e0e8, roughness: 0.46, metalness: 0.08 });
  const wireHarnessBlueMat = new THREE.MeshStandardMaterial({ color: 0x56a8f5, roughness: 0.42, metalness: 0.05 });
  const wireHarnessGreenMat = new THREE.MeshStandardMaterial({ color: 0x16c94a, roughness: 0.40, metalness: 0.05 });
  const wireSleeveWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.04 });
  const clearPcHoodMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5fbff,
    transparent: true,
    opacity: 0.20,
    roughness: 0.05,
    metalness: 0.02,
    clearcoat: 1.0,
    depthWrite: false
  });

  const xrayGearboxMeshes = [];
  const xrayPedestalMeshes = [];
  const partGroups = {};
  const partPickMeshes = [];
  const leaderLines = [];

  const registerPart = (partData) => {
    const g = new THREE.Group();
    g.name = `ZDJ9_Part_${partData.num}_${partData.id}`;
    g.userData.partData = partData;
    machineRoot.add(g);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...partData.labelAnchor),
      new THREE.Vector3(...partData.labelAnchor)
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x48d8ff, transparent: true, opacity: 0.0 });
    const line = new THREE.Line(lineGeo, lineMat);
    line.userData.ignoreRenderMode = true;
    machineRoot.add(line);
    leaderLines.push({ line, partData, group: g });

    partGroups[partData.id] = { group: g, data: partData, meshes: [] };
    return g;
  };

  const finalizePartMeshes = () => {
    Object.values(partGroups).forEach((entry) => {
      entry.group.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        child.userData.zdj9Part = entry.data;
        if (child.material === clearPcHoodMat) {
          child.userData.keepMaterialInModes = true;
        } else if (Array.isArray(child.material)) {
          child.material = child.material.map((mat) => (mat ? mat.clone() : mat));
          child.userData._baseEmissiveHex = 0x000000;
          child.userData._baseEmissiveInt = 0;
        } else if (child.material && child.material.emissive) {
          const isGearboxShell = child.userData._isXrayGearbox;
          const isPedestalShell = child.userData._isXrayPedestal;
          child.material = child.material.clone();
          child.userData._baseColorHex = child.material.color.getHex();
          child.userData._baseEmissiveHex = child.material.emissive.getHex();
          child.userData._baseEmissiveInt = child.material.emissiveIntensity || 0;
          if (isGearboxShell) xrayGearboxMeshes.push(child);
          if (isPedestalShell) xrayPedestalMeshes.push(child);
        }
        entry.meshes.push(child);
        partPickMeshes.push(child);
      });
    });
  };

  const getPartSpec = (id) => ZDJ9_PARTS.find((p) => p.id === id);

  // Local frame: W=0.56 (+X motor/gear side, -X terminals/indication rods), H=0.24, L=0.74 (+Z rail side)
  const W = 0.56;
  const H = 0.24;
  const L = 0.74;
  const wallT = 0.024;

  // [01] Cast-iron housing & DIN-rail terminal block
  let handCrankSlideCoverRef, handCrankPropRef;
  {
    const g = registerPart(getPartSpec('housing'));

    const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, 0.024, L - 0.02), innerWallMat);
    floor.position.y = -H / 2 + 0.012;
    g.add(floor);

    const ch = 0.042;
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, L - ch * 1.4), housingCharcoalMat);
    leftWall.position.set(W / 2 - wallT / 2, 0, 0);
    g.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, L - ch * 1.4), housingCharcoalMat);
    rightWall.position.set(-W / 2 + wallT / 2, 0, 0);
    g.add(rightWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W - ch * 1.4, H, wallT), housingCharcoalMat);
    frontWall.position.set(0, 0, L / 2 - wallT / 2);
    g.add(frontWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W - ch * 1.4, H, wallT), housingCharcoalMat);
    backWall.position.set(0, 0, -L / 2 + wallT / 2);
    g.add(backWall);

    [
      [W / 2 - 0.022, L / 2 - 0.022, Math.PI / 4],
      [-W / 2 + 0.022, L / 2 - 0.022, -Math.PI / 4],
      [W / 2 - 0.022, -L / 2 + 0.022, -Math.PI / 4],
      [-W / 2 + 0.022, -L / 2 + 0.022, Math.PI / 4]
    ].forEach(([cx, cz, rotY]) => {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.048, H, 0.024), housingCharcoalMat);
      corner.position.set(cx, 0, cz);
      corner.rotation.y = rotY;
      g.add(corner);
    });

    [-0.20, -0.06, 0.08, 0.22].forEach((rz) => {
      const vRib = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, H - 0.04, 10), innerWallMat);
      vRib.position.set(W / 2 - wallT - 0.003, -0.005, rz);
      g.add(vRib);
    });

    const frontSeptum = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.026), innerWallMat);
    frontSeptum.position.set(0.145, -0.035, 0.285);
    g.add(frontSeptum);
    const rearSeptum = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.024), innerWallMat);
    rearSeptum.position.set(0.145, -0.035, -0.255);
    g.add(rearSeptum);

    [
      [W / 2 + 0.042, -H / 2 + 0.020, L / 2 - 0.12],
      [W / 2 + 0.042, -H / 2 + 0.020, -L / 2 + 0.12],
      [-W / 2 - 0.042, -H / 2 + 0.020, L / 2 - 0.12],
      [-W / 2 - 0.042, -H / 2 + 0.020, -L / 2 + 0.12]
    ].forEach(([lx, ly, lz]) => {
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.038, 18), housingCharcoalMat);
      lug.position.set(lx, ly, lz);
      g.add(lug);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.056, 6), machinedSteelMat);
      bolt.position.set(lx, ly + 0.014, lz);
      g.add(bolt);
      const cotter = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.004), safetyYellowMat);
      cotter.position.set(lx, ly + 0.040, lz);
      g.add(cotter);
    });

    const frontThrowBoss = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.108, 0.068), housingCharcoalMat);
    frontThrowBoss.position.set(0.028, -0.042, L / 2 + 0.028);
    g.add(frontThrowBoss);
    [[-0.038, -0.038], [0.038, -0.038], [-0.038, 0.038], [0.038, 0.038]].forEach(([bx, by]) => {
      const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.016, 6), brassGoldMat);
      fb.rotation.x = Math.PI / 2;
      fb.position.set(0.028 + bx, -0.042 + by, L / 2 + 0.064);
      g.add(fb);
    });

    const frontIndBoss = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.132, 0.078), housingCharcoalMat);
    frontIndBoss.position.set(-0.105, -0.018, L / 2 + 0.034);
    g.add(frontIndBoss);

    const rearLeftShortTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 16), housingCharcoalMat);
    rearLeftShortTube.rotation.x = Math.PI / 2;
    rearLeftShortTube.position.set(0.165, -0.032, -L / 2 - 0.08);
    g.add(rearLeftShortTube);

    const rearCenterFlange = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.106, 0.048), housingCharcoalMat);
    rearCenterFlange.position.set(0.028, -0.042, -L / 2 - 0.022);
    g.add(rearCenterFlange);
    [[-0.038, -0.038], [0.038, -0.038], [-0.038, 0.038], [0.038, 0.038]].forEach(([bx, by]) => {
      const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.014, 6), brassGoldMat);
      rb.rotation.x = Math.PI / 2;
      rb.position.set(0.028 + bx, -0.042 + by, -L / 2 - 0.048);
      g.add(rb);
    });
    const rearLongSquareTube = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.29), housingCharcoalMat);
    rearLongSquareTube.position.set(0.028, -0.042, -L / 2 - 0.185);
    g.add(rearLongSquareTube);

    const rearRightLongTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 18), housingCharcoalMat);
    rearRightLongTube.rotation.x = Math.PI / 2;
    rearRightLongTube.position.set(-0.105, -0.025, -L / 2 - 0.12);
    g.add(rearRightLongTube);

    const crankSocketRing = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 16), machinedSteelMat);
    crankSocketRing.rotation.x = Math.PI / 2;
    crankSocketRing.position.set(0.205, 0.072, -L / 2 - 0.012);
    g.add(crankSocketRing);

    handCrankSlideCoverRef = new THREE.Group();
    handCrankSlideCoverRef.position.set(0.205, 0.072, -L / 2 - 0.024);
    g.add(handCrankSlideCoverRef);
    const redShutter = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.056, 0.010), pedestalOrangeRedMat);
    handCrankSlideCoverRef.add(redShutter);
    const shutterHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.038, 10), machinedSteelMat);
    shutterHandle.rotation.x = Math.PI / 2;
    shutterHandle.position.set(0.018, 0.012, -0.018);
    handCrankSlideCoverRef.add(shutterHandle);

    // 3D L-shaped hand crank (shown when inserted during maintenance)
    handCrankPropRef = new THREE.Group();
    handCrankPropRef.position.set(0.205, 0.072, -L / 2 - 0.016);
    handCrankPropRef.visible = false;
    const crankShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.24, 14), machinedSteelMat);
    crankShaft.rotation.x = Math.PI / 2;
    crankShaft.position.z = -0.12;
    handCrankPropRef.add(crankShaft);
    const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.016), machinedSteelMat);
    crankArm.position.set(0, 0.08, -0.235);
    handCrankPropRef.add(crankArm);
    const crankGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 14), pedestalOrangeRedMat);
    crankGrip.rotation.x = Math.PI / 2;
    crankGrip.position.set(0, 0.16, -0.29);
    handCrankPropRef.add(crankGrip);
    handCrankPropRef.traverse((child) => {
      if (child.isMesh) child.userData.contextTarget = 'hand_crank';
    });
    g.add(handCrankPropRef);

    [-0.14, 0.14].forEach((hz) => {
      const lHook = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.048, 0.028), coverGrassGreenMat);
      lHook.position.set(-W / 2 - 0.008, H / 2 - 0.028, hz);
      g.add(lHook);
    });
    const cableCone = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.030, 0.055, 16), rubberBlackMat);
    cableCone.rotation.z = Math.PI / 2;
    cableCone.position.set(-W / 2 - 0.024, -0.048, 0.19);
    g.add(cableCone);
    const extBlackCable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 12), rubberBlackMat);
    extBlackCable.rotation.z = Math.PI / 2.5;
    extBlackCable.position.set(-W / 2 - 0.16, -0.10, 0.19);
    g.add(extBlackCable);

    const dinRail = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.25), machinedSteelMat);
    dinRail.position.set(-0.246, -0.012, 0.01);
    g.add(dinRail);

    for (let t = 0; t < 12; t++) {
      const tz = -0.098 + t * 0.0195;
      const slice = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.044, 0.0155), wagoGreyMat);
      slice.position.set(-0.228, -0.008, tz);
      g.add(slice);
      const numSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.018, 6), wireSleeveWhiteMat);
      numSleeve.position.set(-0.222, 0.022, tz);
      g.add(numSleeve);
    }

    const mainGreenTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.44, 12), wireHarnessGreenMat);
    mainGreenTrunk.rotation.x = Math.PI / 2;
    mainGreenTrunk.position.set(-0.188, 0.032, -0.02);
    g.add(mainGreenTrunk);

    [-0.175, 0.175, -0.26].forEach((bz, bi) => {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, bi === 2 ? 0.06 : 0.085, 10), wireHarnessGreenMat);
      branch.rotation.z = Math.PI / 2;
      branch.position.set(-0.155, 0.032, bz);
      g.add(branch);
    });

    const blueRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, 0.36), wireHarnessBlueMat);
    blueRibbon.position.set(-0.198, 0.018, 0.01);
    g.add(blueRibbon);

    const motorConduitFront = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.38, 10), wagoGreyMat);
    motorConduitFront.rotation.z = Math.PI / 2;
    motorConduitFront.position.set(-0.02, -0.005, L / 2 - 0.042);
    g.add(motorConduitFront);
  }

  // [02] Stamped aluminum hinged lid (neutral ZDJ9 embossing)
  let lidHingePivot;
  {
    const g = registerPart(getPartSpec('lid'));

    [-0.20, 0.20].forEach((hz) => {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.056, 14), lidSilverMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(W / 2 + 0.004, H / 2 + 0.004, hz);
      g.add(barrel);
    });

    lidHingePivot = new THREE.Group();
    lidHingePivot.position.set(W / 2, H / 2 + 0.005, 0);
    g.add(lidHingePivot);

    const lidTopMat = new THREE.MeshStandardMaterial({
      map: createLidTexture(lidLabel),
      roughness: 0.33,
      metalness: 0.64
    });

    const lidMaterials = [lidSilverMat, lidSilverMat, lidTopMat, innerWallMat, lidSilverMat, lidSilverMat];
    const lidShell = new THREE.Mesh(new THREE.BoxGeometry(W + 0.024, 0.044, L + 0.024), lidMaterials);
    lidShell.position.set(-W / 2, 0.028, 0);
    lidHingePivot.add(lidShell);

    [-0.165, 0.165].forEach((sideOffset) => {
      for (let i = -2; i <= 2; i++) {
        const shortRib = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.012, 0.032), lidSilverMat);
        shortRib.position.set(-W / 2 + sideOffset, 0.054, i * 0.125);
        lidHingePivot.add(shortRib);
      }
    });

    [
      [W + 0.018, 0.022, 0.018, -W / 2, 0.008, (L + 0.006) / 2],
      [W + 0.018, 0.022, 0.018, -W / 2, 0.008, -(L + 0.006) / 2],
      [0.018, 0.022, L + 0.018, -W - 0.002, 0.008, 0],
      [0.018, 0.022, L + 0.018, 0.002, 0.008, 0]
    ].forEach(([sw, sh, sd, sx, sy, sz]) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), lidSilverMat);
      skirt.position.set(sx, sy, sz);
      lidHingePivot.add(skirt);
      const gasket = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.96, 0.008, sd * 0.96), rubberBlackMat);
      gasket.position.set(sx, sy - 0.012, sz);
      lidHingePivot.add(gasket);
    });

    const rightLatch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.058, 0.054), machinedSteelMat);
    rightLatch.position.set(-W - 0.016, 0.002, 0);
    lidHingePivot.add(rightLatch);
  }

  // Brass lock cylinder & 3D T-handle railway signal key mounted outside lid latch
  const keyHolePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 16), brassGoldMat);
  keyHolePlate.rotation.z = Math.PI / 2;
  keyHolePlate.position.set(-W / 2 - 0.016, H / 2 - 0.012, 0);
  machineRoot.add(keyHolePlate);

  const keyHoleSlot = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.010, 0.010), rubberBlackMat);
  keyHoleSlot.position.set(-W / 2 - 0.018, H / 2 - 0.012, 0);
  machineRoot.add(keyHoleSlot);

  const signalKeyGroupRef = new THREE.Group();
  signalKeyGroupRef.name = 'ZDJ9_Signal_Key_3D';
  signalKeyGroupRef.position.set(-W / 2 - 0.095, H / 2 - 0.012, 0);
  signalKeyGroupRef.visible = false;
  {
    const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.088, 12), machinedSteelMat);
    keyShaft.rotation.z = Math.PI / 2;
    keyShaft.position.x = 0.036;
    signalKeyGroupRef.add(keyShaft);
    const keyBit = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.009, 0.009), brassGoldMat);
    keyBit.position.x = 0.078;
    signalKeyGroupRef.add(keyBit);
    const keyHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.078, 12), machinedSteelMat);
    keyHandle.rotation.x = Math.PI / 2;
    keyHandle.position.x = -0.008;
    signalKeyGroupRef.add(keyHandle);
    const keyTag = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.028, 0.042), safetyYellowMat);
    keyTag.position.set(-0.008, -0.022, 0.022);
    signalKeyGroupRef.add(keyTag);
    const keyTagStripe = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.010, 0.036), redPaintMarkMat);
    keyTagStripe.position.set(-0.008, -0.022, 0.022);
    signalKeyGroupRef.add(keyTagStripe);
  }
  machineRoot.add(signalKeyGroupRef);

  // [03] Three-phase AC motor (horizontal longitudinal mount)
  let motorRotorRef;
  {
    const g = registerPart(getPartSpec('motor'));
    const motorWrap = new THREE.Group();
    motorWrap.position.set(0.165, 0.068, 0.055);
    g.add(motorWrap);

    const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.27, 26), motorCreamWhiteMat);
    stator.rotation.x = Math.PI / 2;
    motorWrap.add(stator);

    const mountFoot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.016, 0.20), motorCreamWhiteMat);
    mountFoot.position.y = -0.062;
    motorWrap.add(mountFoot);

    [-0.145, 0.145].forEach((ez) => {
      const endBell = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.028, 22), motorCreamWhiteMat);
      endBell.rotation.x = Math.PI / 2;
      endBell.position.z = ez;
      motorWrap.add(endBell);
    });

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.005, 0.115),
      new THREE.MeshStandardMaterial({ map: createMotorNameplateTexture(), roughness: 0.3 })
    );
    plate.position.set(0, 0.065, 0.01);
    motorWrap.add(plate);

    motorRotorRef = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 14), darkHardSteelMat);
    motorRotorRef.rotation.x = Math.PI / 2;
    motorRotorRef.position.z = -0.02;
    motorWrap.add(motorRotorRef);

    const elbowWire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 10), wagoGreyMat);
    elbowWire.position.set(0.0, -0.035, 0.185);
    elbowWire.rotation.x = 0.72;
    motorWrap.add(elbowWire);
  }

  // [04] Two-stage pear-shaped reducer gearbox
  let gear1MotorPinion, gearHandCrank, gear2LargeGold, gear3OutputGreen;
  {
    const g = registerPart(getPartSpec('reducer'));

    const upperLobe = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.088, 22), gearboxShellMat);
    upperLobe.rotation.x = Math.PI / 2;
    upperLobe.position.set(0.185, 0.068, -0.262);
    upperLobe.userData._isXrayGearbox = true;
    g.add(upperLobe);

    const lowerLobe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.092, 24), gearboxShellMat);
    lowerLobe.rotation.x = Math.PI / 2;
    lowerLobe.position.set(0.172, 0.008, -0.260);
    lowerLobe.userData._isXrayGearbox = true;
    g.add(lowerLobe);

    const coverB = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.010, 18), safetyYellowMat);
    coverB.rotation.x = Math.PI / 2;
    coverB.position.set(0.205, 0.072, -0.308);
    g.add(coverB);

    const coverA = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.010, 18), safetyYellowMat);
    coverA.rotation.x = Math.PI / 2;
    coverA.position.set(0.172, 0.008, -0.309);
    g.add(coverA);

    gear1MotorPinion = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.024, 16), brassGoldMat);
    gear1MotorPinion.rotation.x = Math.PI / 2;
    gear1MotorPinion.position.set(0.165, 0.068, -0.242);
    g.add(gear1MotorPinion);

    gearHandCrank = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 16), pedestalOrangeRedMat);
    gearHandCrank.rotation.x = Math.PI / 2;
    gearHandCrank.position.set(0.205, 0.072, -0.278);
    g.add(gearHandCrank);

    gear2LargeGold = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 22), brassGoldMat);
    gear2LargeGold.rotation.x = Math.PI / 2;
    gear2LargeGold.position.set(0.176, 0.010, -0.262);
    g.add(gear2LargeGold);

    gear3OutputGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.032, 16), gearGreenMat);
    gear3OutputGreen.rotation.x = Math.PI / 2;
    gear3OutputGreen.position.set(0.176, 0.010, -0.218);
    g.add(gear3OutputGreen);
  }

  // [05] Dry friction clutch (7 discs, 12 springs)
  let clutchRotGroupRef;
  {
    const g = registerPart(getPartSpec('clutch'));
    clutchRotGroupRef = new THREE.Group();
    clutchRotGroupRef.position.set(0.145, -0.034, -0.185);
    g.add(clutchRotGroupRef);

    const blackEndCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 22), darkHardSteelMat);
    blackEndCap.rotation.x = Math.PI / 2;
    blackEndCap.position.z = -0.042;
    clutchRotGroupRef.add(blackEndCap);

    const slottedGearRing = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.028, 28), gearGreenMat);
    slottedGearRing.rotation.x = Math.PI / 2;
    slottedGearRing.position.z = -0.022;
    clutchRotGroupRef.add(slottedGearRing);

    for (let p = 0; p < 7; p++) {
      const isOuter = p % 2 === 0;
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(isOuter ? 0.044 : 0.040, isOuter ? 0.044 : 0.040, 0.0032, 20),
        isOuter ? machinedSteelMat : sinteredCopperMat
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.z = -0.004 + p * 0.0042;
      clutchRotGroupRef.add(disc);
    }

    const springDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.026, 22), machinedSteelMat);
    springDrum.rotation.x = Math.PI / 2;
    springDrum.position.z = 0.034;
    clutchRotGroupRef.add(springDrum);

    for (let s = 0; s < 12; s++) {
      const ang = (s / 12) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.022, 8), darkHardSteelMat);
      sp.rotation.x = Math.PI / 2;
      sp.position.set(Math.cos(ang) * 0.027, Math.sin(ang) * 0.027, 0.044);
      clutchRotGroupRef.add(sp);
    }

    const groovedNut = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.016, 16), wagoGreyMat);
    groovedNut.rotation.x = Math.PI / 2;
    groovedNut.position.z = 0.056;
    clutchRotGroupRef.add(groovedNut);

    const yellowLockTab = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.010, 0.030), safetyYellowMat);
    yellowLockTab.position.set(0, 0.041, 0.046);
    clutchRotGroupRef.add(yellowLockTab);
  }

  // [06] Ball screw & push sleeve carriage
  let screwShaftRef, pushSleeveCarriageRef;
  {
    const g = registerPart(getPartSpec('ballscrew'));
    const screwMat = new THREE.MeshStandardMaterial({
      map: createHelicalScrewTexture(),
      roughness: 0.18,
      metalness: 0.92
    });

    screwShaftRef = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.44, 22), screwMat);
    screwShaftRef.rotation.x = Math.PI / 2;
    screwShaftRef.position.set(0.145, -0.034, 0.085);
    g.add(screwShaftRef);

    const bearing3305 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 20), machinedSteelMat);
    bearing3305.rotation.x = Math.PI / 2;
    bearing3305.position.set(0.145, -0.034, 0.285);
    g.add(bearing3305);

    const doubleM24Nut = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 16), darkHardSteelMat);
    doubleM24Nut.rotation.x = Math.PI / 2;
    doubleM24Nut.position.set(0.145, -0.034, 0.308);
    g.add(doubleM24Nut);

    const screwCupCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.022, 20), lidSilverMat);
    screwCupCap.rotation.x = Math.PI / 2;
    screwCupCap.position.set(0.145, -0.034, 0.324);
    g.add(screwCupCap);

    pushSleeveCarriageRef = new THREE.Group();
    pushSleeveCarriageRef.position.set(0.145, -0.032, 0.06);
    g.add(pushSleeveCarriageRef);

    const sleeveBody = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.066, 0.105), lidSilverMat);
    pushSleeveCarriageRef.add(sleeveBody);

    const blueBallNut = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.018, 18), snapBlueMat);
    blueBallNut.rotation.x = Math.PI / 2;
    blueBallNut.position.z = 0.056;
    pushSleeveCarriageRef.add(blueBallNut);

    const greenSleeveCap = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.062, 0.018), gearGreenMat);
    greenSleeveCap.position.z = 0.062;
    pushSleeveCarriageRef.add(greenSleeveCap);

    const sf2Pad = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.008, 0.118), sinteredCopperMat);
    sf2Pad.position.y = -0.036;
    pushSleeveCarriageRef.add(sf2Pad);

    [-0.024, 0.024].forEach((fz) => {
      const retainer = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.006, 0.040), machinedSteelMat);
      retainer.position.set(0, 0.035, fz);
      pushSleeveCarriageRef.add(retainer);

      const frictionPuck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 14), discSpringGreenMat);
      frictionPuck.position.set(0, 0.038, fz);
      pushSleeveCarriageRef.add(frictionPuck);
    });

    const camDriverTongue = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.026, 0.088), darkHardSteelMat);
    camDriverTongue.position.set(-0.062, -0.014, 0);
    pushSleeveCarriageRef.add(camDriverTongue);
  }

  // [07] Action plate with dual spring-loaded snap blades
  let actionPlateMoverRef, snapBladeFrontRef, snapBladeRearRef;
  {
    const g = registerPart(getPartSpec('actionplate'));
    actionPlateMoverRef = new THREE.Group();
    actionPlateMoverRef.position.set(0.082, 0.012, 0.06);
    g.add(actionPlateMoverRef);

    const camBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.25), camLavenderMat);
    actionPlateMoverRef.add(camBar);

    const sideLug = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.095), camLavenderMat);
    sideLug.position.set(0.020, -0.008, 0);
    actionPlateMoverRef.add(sideLug);
    [-0.032, 0, 0.032].forEach((bz) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 6), brassGoldMat);
      b.rotation.z = Math.PI / 2;
      b.position.set(0.026, -0.008, bz);
      actionPlateMoverRef.add(b);
    });

    const greenTopCover = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.006, 0.22), coverGrassGreenMat);
    greenTopCover.position.y = 0.017;
    actionPlateMoverRef.add(greenTopCover);
    [-0.075, 0, 0.075].forEach((rz) => {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.008, 10), silverContactMat);
      rivet.position.set(0, 0.018, rz);
      actionPlateMoverRef.add(rivet);
    });

    snapBladeFrontRef = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.022, 0.048), snapBlueMat);
    snapBladeFrontRef.position.set(0, -0.001, 0.142);
    actionPlateMoverRef.add(snapBladeFrontRef);

    snapBladeRearRef = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.022, 0.048), snapBlueMat);
    snapBladeRearRef.position.set(0, -0.001, -0.142);
    actionPlateMoverRef.add(snapBladeRearRef);
  }

  // [08] Throw rod, sliding lock dog, and double-notched locking iron
  let throwRodMoverRef, blackLockDogRef, lockingIronMoverRef;
  {
    const g = registerPart(getPartSpec('throwrod'));

    lockingIronMoverRef = new THREE.Group();
    lockingIronMoverRef.position.set(-0.020, -0.046, 0.0);
    g.add(lockingIronMoverRef);

    const ironSpine = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.28), housingCharcoalMat);
    ironSpine.position.x = -0.009;
    lockingIronMoverRef.add(ironSpine);

    [[-0.108, 0.064], [0.0, 0.062], [0.108, 0.064]].forEach(([sz, slen]) => {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.042, slen), darkHardSteelMat);
      tooth.position.set(0.009, 0, sz);
      lockingIronMoverRef.add(tooth);
    });

    const topVGrooveSeat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.005, 0.036), brassGoldMat);
    topVGrooveSeat.position.set(-0.002, 0.022, 0);
    lockingIronMoverRef.add(topVGrooveSeat);

    throwRodMoverRef = new THREE.Group();
    g.add(throwRodMoverRef);

    const rearBar = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.040, 0.44), machinedSteelMat);
    rearBar.position.set(0.028, -0.046, -0.28);
    throwRodMoverRef.add(rearBar);

    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.040, 0.38), machinedSteelMat);
    frontBar.position.set(0.028, -0.046, 0.25);
    throwRodMoverRef.add(frontBar);

    const windowBridge = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.010, 0.16), machinedSteelMat);
    windowBridge.position.set(0.028, -0.023, -0.01);
    throwRodMoverRef.add(windowBridge);

    blackLockDogRef = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.034, 0.046), darkHardSteelMat);
    blackLockDogRef.position.set(0.010, -0.046, 0.055);
    throwRodMoverRef.add(blackLockDogRef);

    const forkClamp = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.052, 0.10), machinedSteelMat);
    forkClamp.position.set(0.028, -0.048, L / 2 + 0.075);
    throwRodMoverRef.add(forkClamp);

    [-0.026, 0.026].forEach((bz) => {
      [-0.014, 0.014].forEach((by) => {
        const bolt4 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.062, 6), brassGoldMat);
        bolt4.rotation.z = Math.PI / 2;
        bolt4.position.set(0.028, -0.048 + by, L / 2 + 0.075 + bz);
        throwRodMoverRef.add(bolt4);
      });
    });

    [-0.020, 0.020].forEach((fy) => {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.095), machinedSteelMat);
      jaw.position.set(0.028, -0.048 + fy, L / 2 + 0.155);
      throwRodMoverRef.add(jaw);
    });

    const forkPin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.066, 16), brassGoldMat);
    forkPin.position.set(0.028, -0.048, L / 2 + 0.182);
    throwRodMoverRef.add(forkPin);

    const redCotter = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.005, 0.005), redPaintMarkMat);
    redCotter.position.set(0.028, -0.014, L / 2 + 0.182);
    throwRodMoverRef.add(redCotter);
  }

  // [09] Auto-switchgroup & central 28kN trailing protector
  let movingContactFrontRef, movingContactRearRef;
  let trailPlungerGroupRef, verticalPushRodRef;
  {
    const g = registerPart(getPartSpec('switchgroup'));
    const swRoot = new THREE.Group();
    swRoot.position.set(-0.062, 0.052, 0.0);
    g.add(swRoot);

    const mainBridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.032, 0.42), pedestalOrangeRedMat);
    mainBridgeBeam.position.y = -0.024;
    mainBridgeBeam.userData._isXrayPedestal = true;
    swRoot.add(mainBridgeBeam);

    [[-0.072, -0.195], [0.072, -0.195], [-0.072, 0.195], [0.072, 0.195]].forEach(([px, pz]) => {
      const legPost = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.075, 0.026), pedestalOrangeRedMat);
      legPost.position.set(px, -0.052, pz);
      legPost.userData._isXrayPedestal = true;
      swRoot.add(legPost);

      const footBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 6), brassGoldMat);
      footBolt.position.set(px, -0.004, pz);
      swRoot.add(footBolt);
    });

    if (hasTrailingProtector) {
      // D-machine (trailable): prominent central 28kN trailing protector assembly (挤脱器总成)
      // sized & positioned cleanly adjacent to the right edge of the indication gap
      const trailOrangeMat = new THREE.MeshStandardMaterial({ color: 0xe03d22, roughness: 0.34, metalness: 0.14 });
      const trailCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.108, 28), trailOrangeMat);
      trailCylinder.position.set(0.036, 0.028, 0.008);
      trailCylinder.userData._isXrayPedestal = true;
      swRoot.add(trailCylinder);

      const trailTopBrassCap = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.014, 24), brassGoldMat);
      trailTopBrassCap.position.set(0.036, 0.086, 0.008);
      swRoot.add(trailTopBrassCap);

      const trailMountEar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.026), darkHardSteelMat);
      trailMountEar.position.set(-0.022, 0.006, 0.042);
      swRoot.add(trailMountEar);

      for (let d = 0; d < 9; d++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.007, 16), discSpringGreenMat);
        disc.position.set(0.036, -0.014 + d * 0.0085, 0.008);
        swRoot.add(disc);
      }

      const bigAdjustNut = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.018, 6), brassGoldMat);
      bigAdjustNut.position.set(0.036, 0.098, 0.008);
      swRoot.add(bigAdjustNut);

      const fixedRedPaintLine = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.005), redPaintMarkMat);
      fixedRedPaintLine.position.set(0.058, 0.106, 0.008);
      swRoot.add(fixedRedPaintLine);

      trailPlungerGroupRef = new THREE.Group();
      trailPlungerGroupRef.position.set(0.036, 0.0, 0.008);
      swRoot.add(trailPlungerGroupRef);

      const blackPlunger = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.165, 18), darkHardSteelMat);
      blackPlunger.position.y = 0.004;
      trailPlungerGroupRef.add(blackPlunger);

      const bottomRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.030, 14), machinedSteelMat);
      bottomRoller.rotation.z = Math.PI / 2;
      bottomRoller.position.y = -0.078;
      trailPlungerGroupRef.add(bottomRoller);

      const plungerRedPaintLine = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.004, 0.005), redPaintMarkMat);
      plungerRedPaintLine.position.set(0.012, 0.108, 0.0);
      trailPlungerGroupRef.add(plungerRedPaintLine);

      verticalPushRodRef = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.095, 10), snapBlueMat);
      verticalPushRodRef.position.set(0.016, -0.028, 0.068);
      swRoot.add(verticalPushRodRef);
    } else {
      // C-machine (non-trailable): rigid low-profile bridge block + flat matte oxide-red
      // cast-iron inner wall right beside the indication gap (NO 挤脱器 cylinder!)
      const rigidSeat = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.030, 0.088), pedestalOrangeRedMat);
      rigidSeat.position.set(0.040, -0.002, 0.0);
      rigidSeat.userData._isXrayPedestal = true;
      swRoot.add(rigidSeat);
      const flatRedInnerWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.096, 0.132),
        new THREE.MeshStandardMaterial({ color: 0x943226, roughness: 0.62, metalness: 0.10 })
      );
      flatRedInnerWall.position.set(0.008, 0.010, 0.018);
      flatRedInnerWall.userData._isXrayPedestal = true;
      swRoot.add(flatRedInnerWall);
      const rigidCap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.010, 0.092), darkHardSteelMat);
      rigidCap.position.set(0.040, 0.018, 0.0);
      swRoot.add(rigidCap);
      [[-0.022, -0.030], [0.022, -0.030], [-0.022, 0.030], [0.022, 0.030]].forEach(([bx, bz]) => {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6), brassGoldMat);
        bolt.position.set(0.040 + bx, 0.028, bz);
        swRoot.add(bolt);
      });
      trailPlungerGroupRef = null;
      verticalPushRodRef = null;
    }

    [-0.132, 0.132].forEach((fz, fIdx) => {
      const frameUnit = new THREE.Group();
      frameUnit.position.set(-0.012, 0.0, fz);
      swRoot.add(frameUnit);

      [-0.068, 0.068].forEach((wx) => {
        const sideCheek = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.044, 0.138), pedestalOrangeRedMat);
        sideCheek.position.set(wx, 0.008, 0);
        sideCheek.userData._isXrayPedestal = true;
        frameUnit.add(sideCheek);
      });

      [-0.048, 0.048].forEach((rz) => {
        const tanBlock = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.036, 0.022), staticTanMat);
        tanBlock.position.set(0, 0.012, rz);
        frameUnit.add(tanBlock);

        for (let k = 0; k < 6; k++) {
          const cx = -0.048 + k * 0.0192;
          const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.018), silverContactMat);
          jaw.position.set(cx, 0.024, rz * 0.62);
          frameUnit.add(jaw);

          const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.012, 8), silverContactMat);
          screw.position.set(cx, 0.034, rz * 1.12);
          frameUnit.add(screw);

          const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.016, 6), wireSleeveWhiteMat);
          sleeve.position.set(cx, 0.016, rz * 1.28);
          sleeve.rotation.x = rz > 0 ? 0.45 : -0.45;
          frameUnit.add(sleeve);
        }
      });

      const movingPivot = new THREE.Group();
      movingPivot.position.set(0, 0.016, 0);
      frameUnit.add(movingPivot);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.165, 12), darkHardSteelMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.x = 0.016;
      movingPivot.add(shaft);

      const redCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.014, 0.022), pedestalOrangeRedMat);
      redCarrier.position.y = 0.008;
      movingPivot.add(redCarrier);

      [-0.034, 0.0, 0.034].forEach((mx) => {
        const forkRing = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.056), silverContactMat);
        forkRing.position.set(mx, 0.014, 0);
        movingPivot.add(forkRing);
      });

      const crankGroup = new THREE.Group();
      crankGroup.position.set(0.098, -0.008, 0);
      movingPivot.add(crankGroup);

      const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.044, 0.022), machinedSteelMat);
      crankArm.position.y = -0.016;
      crankGroup.add(crankArm);

      const steelRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 14), silverContactMat);
      steelRoller.rotation.z = Math.PI / 2;
      steelRoller.position.set(0.010, -0.034, 0);
      crankGroup.add(steelRoller);

      if (fIdx === 0) movingContactRearRef = movingPivot;
      else movingContactFrontRef = movingPivot;

      const clearHood = new THREE.Mesh(new THREE.BoxGeometry(0.146, 0.046, 0.142), clearPcHoodMat);
      clearHood.position.y = 0.038;
      frameUnit.add(clearHood);

      [[-0.064, -0.062], [0.064, -0.062], [-0.064, 0.062], [0.064, 0.062]].forEach(([sx, sz]) => {
        const ts = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.052, 8), machinedSteelMat);
        ts.position.set(sx, 0.038, sz);
        frameUnit.add(ts);
      });
    });

    const overCenterSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 12), darkHardSteelMat);
    overCenterSpring.rotation.x = Math.PI / 2;
    overCenterSpring.position.set(-0.088, 0.010, 0);
    swRoot.add(overCenterSpring);
  }

  // [10] Dual stacked indication rods & check pillars
  let upperIndRodRef, lowerIndRodRef, checkPillarPairRef;
  {
    const g = registerPart(getPartSpec('indrod'));

    const buildNotchedIndBar = (yPos) => {
      const barGroup = new THREE.Group();
      barGroup.position.set(-0.105, yPos, 0);

      const baseStrip = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.010, 0.92), machinedSteelMat);
      baseStrip.position.set(0, -0.004, 0.02);
      barGroup.add(baseStrip);

      [[-0.27, 0.29], [0.0, 0.17], [0.27, 0.29]].forEach(([sz, slen]) => {
        const topRidge = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.008, slen), machinedSteelMat);
        topRidge.position.set(0, 0.005, sz);
        barGroup.add(topRidge);
      });

      [-0.105, 0.105].forEach((nz) => {
        const notchFloor = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.003, 0.036), brassGoldMat);
        notchFloor.position.set(0, 0.0015, nz);
        barGroup.add(notchFloor);
      });
      // High-contrast milled gap slot visual indicator (narrow on C 2mm, wider on D 4mm)
      const gapCavity = new THREE.Mesh(
        new THREE.BoxGeometry(0.031, 0.009, hasTrailingProtector ? 0.028 : 0.014),
        rubberBlackMat
      );
      gapCavity.position.set(0, 0.005, hasTrailingProtector ? 0.098 : 0.092);
      barGroup.add(gapCavity);

      const fz = L / 2 + 0.095;
      const blueBush = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.005, 0.056), snapBlueMat);
      blueBush.position.set(0, 0.010, fz);
      barGroup.add(blueBush);

      const purplePad = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.004, 0.058), insulPurpleMat);
      purplePad.position.set(0, -0.010, fz);
      barGroup.add(purplePad);

      const greenPlate = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.004, 0.054), gearGreenMat);
      greenPlate.position.set(0, 0.014, fz);
      barGroup.add(greenPlate);

      const redStopTab = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.003, 0.050), redPaintMarkMat);
      redStopTab.position.set(0, 0.017, fz);
      barGroup.add(redStopTab);

      [-0.015, 0.015].forEach((bz) => {
        const goldBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.028, 6), brassGoldMat);
        goldBolt.position.set(0, 0.006, fz + bz);
        barGroup.add(goldBolt);
      });

      const silverFork = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.018, 0.075), machinedSteelMat);
      silverFork.position.set(0, 0.0, fz + 0.055);
      barGroup.add(silverFork);

      const brassPin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.026, 12), brassGoldMat);
      brassPin.position.set(0, 0.0, fz + 0.080);
      barGroup.add(brassPin);

      return barGroup;
    };

    upperIndRodRef = buildNotchedIndBar(-0.012);
    lowerIndRodRef = buildNotchedIndBar(-0.044);
    g.add(upperIndRodRef);
    g.add(lowerIndRodRef);

    const guideCollar = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.068, 0.034), sinteredCopperMat);
    guideCollar.position.set(-0.105, -0.028, 0.285);
    g.add(guideCollar);

    checkPillarPairRef = new THREE.Group();
    checkPillarPairRef.position.set(-0.105, 0.018, 0);
    g.add(checkPillarPairRef);

    [-0.132, 0.132].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.038, 0.024), housingCharcoalMat);
      pillar.position.set(0, 0, pz);
      checkPillarPairRef.add(pillar);

      const bevelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.014, 12), brassGoldMat);
      bevelTip.rotation.z = Math.PI / 2;
      bevelTip.position.set(0, -0.022, pz);
      checkPillarPairRef.add(bevelTip);
    });

    // Black helical coil spring flanking the left side of the dual indication rods (Photos 2 & 3)
    const helixPts = [];
    const springTurns = 16;
    const springLen = 0.36;
    const springR = 0.015;
    for (let i = 0; i <= springTurns * 10; i++) {
      const t = i / (springTurns * 10);
      const ang = t * springTurns * Math.PI * 2;
      helixPts.push(new THREE.Vector3(-0.152 + Math.cos(ang) * springR, -0.004 + Math.sin(ang) * springR, -0.15 + t * springLen));
    }
    const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 140, 0.0032, 6, false);
    const coilSpringMesh = new THREE.Mesh(springGeo, rubberBlackMat);
    g.add(coilSpringMesh);

    // D-machine extra detail: blue/white zip-tied wire harnesses framing top & bottom of gap bay (Photo 3)
    if (hasTrailingProtector) {
      const tieMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.52, metalness: 0.04 });
      const whiteWireMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.04 });
      [0.145, -0.055].forEach((hz) => {
        const blueWire = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.30, 8), wireHarnessBlueMat);
        blueWire.rotation.z = Math.PI / 2;
        blueWire.position.set(-0.085, 0.098, hz);
        g.add(blueWire);
        const whiteWire = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.30, 8), whiteWireMat);
        whiteWire.rotation.z = Math.PI / 2;
        whiteWire.position.set(-0.085, 0.102, hz + 0.006);
        g.add(whiteWire);
        [-0.175, -0.115, -0.055, 0.005].forEach((tx) => {
          const zipTie = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.012, 0.015), tieMat);
          zipTie.position.set(tx, 0.100, hz + 0.003);
          g.add(zipTie);
        });
      });
    }
  }

  // [11] Safety cutout switch assembly
  {
    const g = registerPart(getPartSpec('safetyswitch'));

    const lBracket = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.064, 0.044), gearboxShellMat);
    lBracket.position.set(-0.155, 0.042, -0.305);
    g.add(lBracket);

    const brownBlock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.038, 0.036), phenolicBrownMat);
    brownBlock.position.set(-0.155, 0.056, -0.295);
    g.add(brownBlock);

    [-0.011, 0.011].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 10), brassGoldMat);
      post.position.set(-0.155 + bx, 0.082, -0.295);
      g.add(post);
    });

    const blackBladePlug = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.028, 0.024), darkHardSteelMat);
    blackBladePlug.position.set(-0.155, 0.036, -0.282);
    g.add(blackBladePlug);

    const yellowUFork = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.014, 0.042), safetyYellowMat);
    yellowUFork.position.set(-0.155, 0.048, -0.284);
    yellowUFork.rotation.x = 0.18;
    g.add(yellowUFork);

    const blueManualLever = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.058, 0.014), snapBlueMat);
    blueManualLever.position.set(-0.186, 0.072, -0.288);
    blueManualLever.rotation.z = 0.22;
    g.add(blueManualLever);
    const blueKnob = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.010, 0.014), snapBlueMat);
    blueKnob.position.set(-0.196, 0.098, -0.288);
    g.add(blueKnob);

    const tieLinkRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.36, 10), machinedSteelMat);
    tieLinkRod.rotation.z = Math.PI / 2 - 0.06;
    tieLinkRod.position.set(0.025, 0.062, -0.322);
    g.add(tieLinkRod);
  }

  // [12] Internal-locking 4-rod track linkage:
  //   1) 尖端杆 (Point Tip Rod + angled tip irons at switch blades)
  //   2) 第一连接杆 (First Connecting Rod maintaining blade spacing)
  //   3) 密贴调整杆 (Close-Fit Adjusting Rod via vertical bracket to first rod & throw rod)
  //   4) 表示连接杆 (Indication Connecting Rod via tongue iron on tip rod to dual ind rods)
  let intLinkRodMoverRef, nearIndTieRef, farIndTieRef;
  {
    const g = registerPart(getPartSpec('intlink'));

    intLinkRodMoverRef = new THREE.Group();
    g.add(intLinkRodMoverRef);

    if (variant === 'D') {
      // D-machine (2nd traction point): 第二连接杆 + 第二牵引点动作连接杆 + 表示连接杆 (no tip rod 尖端杆)
      const conn2X = 0.048;
      const conn2Y = -0.044;
      const secondConnBar = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.022, 0.64), housingCharcoalMat);
      secondConnBar.position.set(conn2X, conn2Y, 0.88);
      intLinkRodMoverRef.add(secondConnBar);

      [0.60, 1.16].forEach((wz) => {
        const endClamp = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.046), machinedSteelMat);
        endClamp.position.set(conn2X, conn2Y, wz);
        intLinkRodMoverRef.add(endClamp);
      });

      const dAdjRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.50, 14), machinedSteelMat);
      dAdjRod.rotation.x = Math.PI / 2;
      dAdjRod.position.set(0.028, -0.048, 0.68);
      intLinkRodMoverRef.add(dAdjRod);

      const dInsul = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.12), insulPurpleMat);
      dInsul.position.set(0.028, -0.048, 0.66);
      intLinkRodMoverRef.add(dInsul);

      [0.54, 0.78].forEach((nz) => {
        const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.013, 6), brassGoldMat);
        hexNut.rotation.x = Math.PI / 2;
        hexNut.position.set(0.028, -0.048, nz);
        intLinkRodMoverRef.add(hexNut);
      });

      nearIndTieRef = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.24, 12), machinedSteelMat);
      nearIndTieRef.rotation.x = Math.PI / 2;
      nearIndTieRef.position.set(-0.105, -0.044, 0.58);
      g.add(nearIndTieRef);

      farIndTieRef = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.56, 12), machinedSteelMat);
      farIndTieRef.rotation.x = Math.PI / 2;
      farIndTieRef.position.set(-0.105, -0.014, 0.72);
      g.add(farIndTieRef);
    } else {
      // C-machine (1st traction point): authentic 4-rod tip linkage
      // Rod 1: 尖端杆 (cylindrical bar between two switch blades with angled 尖端铁 lugs)
      const tipRodX = -0.055;
      const tipRodY = -0.036;
      const tipRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 16), machinedSteelMat);
      tipRod.rotation.x = Math.PI / 2;
      tipRod.position.set(tipRodX, tipRodY, 0.86);
      intLinkRodMoverRef.add(tipRod);

      // Center threaded adjusting sleeve & dual lock nuts on tip rod
      const tipSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.088, 6), housingCharcoalMat);
      tipSleeve.rotation.x = Math.PI / 2;
      tipSleeve.position.set(tipRodX, tipRodY, 0.86);
      intLinkRodMoverRef.add(tipSleeve);
      [0.808, 0.912].forEach((nz) => {
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.012, 6), brassGoldMat);
        nut.rotation.x = Math.PI / 2;
        nut.position.set(tipRodX, tipRodY, nz);
        intLinkRodMoverRef.add(nut);
      });

      // Left & right angled 尖端铁 bolted to switch blades
      [0.58, 1.14].forEach((wz, idx) => {
        const sign = idx === 0 ? -1 : 1;
        const tipIronBase = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.040, 0.036), machinedSteelMat);
        tipIronBase.position.set(tipRodX, tipRodY, wz + sign * 0.018);
        intLinkRodMoverRef.add(tipIronBase);
        const tipIronArm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.054, 0.068), housingCharcoalMat);
        tipIronArm.position.set(tipRodX + 0.026, tipRodY, wz + sign * 0.028);
        intLinkRodMoverRef.add(tipIronArm);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.056, 10), safetyYellowMat);
        pin.position.set(tipRodX, tipRodY + 0.008, wz);
        intLinkRodMoverRef.add(pin);
      });

      // Rod 2: 第一连接杆 (flat rectangular steel bar parallel behind tip rod)
      const conn1X = 0.115;
      const conn1Y = -0.044;
      const firstConnBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.64), housingCharcoalMat);
      firstConnBar.position.set(conn1X, conn1Y, 0.86);
      intLinkRodMoverRef.add(firstConnBar);

      [0.58, 1.14].forEach((wz) => {
        const endClamp = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.034, 0.048), machinedSteelMat);
        endClamp.position.set(conn1X, conn1Y, wz);
        intLinkRodMoverRef.add(endClamp);
      });
      // Vertical clamping studs + yellow cotter pins along first connecting rod
      [0.74, 0.82, 0.90, 0.98].forEach((sz) => {
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.042, 6), machinedSteelMat);
        stud.position.set(conn1X, conn1Y + 0.008, sz);
        intLinkRodMoverRef.add(stud);
        const cotter = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.0035, 0.0035), safetyYellowMat);
        cotter.position.set(conn1X, conn1Y + 0.028, sz);
        intLinkRodMoverRef.add(cotter);
      });

      // 立式杆架 (Vertical bracket bridging 第一连接杆 to 密贴调整杆)
      const verticalBracket = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.052, 0.068), darkHardSteelMat);
      verticalBracket.position.set(0.072, -0.044, 0.86);
      intLinkRodMoverRef.add(verticalBracket);

      // Rod 3: 密贴调整杆 (Connects ZDJ9 动作杆 fork at x=0.028 to vertical bracket)
      const adjRodBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 16), machinedSteelMat);
      adjRodBar.rotation.x = Math.PI / 2;
      adjRodBar.position.set(0.028, -0.048, 0.72);
      intLinkRodMoverRef.add(adjRodBar);

      // Center insulated joint sleeve + 4 clamping bolts + yellow cotter pins
      const insulSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.038, 0.14), insulPurpleMat);
      insulSleeve.position.set(0.028, -0.048, 0.68);
      intLinkRodMoverRef.add(insulSleeve);

      [-0.046, -0.015, 0.015, 0.046].forEach((sz) => {
        const vBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.052, 6), machinedSteelMat);
        vBolt.position.set(0.028, -0.044, 0.68 + sz);
        intLinkRodMoverRef.add(vBolt);
        const yPin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.0035, 0.0035), safetyYellowMat);
        yPin.position.set(0.028, -0.017, 0.68 + sz);
        intLinkRodMoverRef.add(yPin);
      });

      // Dual hex close-fit adjusting lock nuts & insulated washer
      [0.54, 0.60, 0.81, 0.91].forEach((nz) => {
        const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 6), brassGoldMat);
        hexNut.rotation.x = Math.PI / 2;
        hexNut.position.set(0.028, -0.048, nz);
        intLinkRodMoverRef.add(hexNut);
      });
      const insulWasher = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.008, 16), safetyYellowMat);
      insulWasher.rotation.x = Math.PI / 2;
      insulWasher.position.set(0.028, -0.048, 0.575);
      intLinkRodMoverRef.add(insulWasher);

      // 舌铁 (Tongue iron lug linking 尖端杆 center to 表示连接杆)
      const tongueIron = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.026, 0.062), machinedSteelMat);
      tongueIron.position.set(-0.080, -0.028, 0.86);
      intLinkRodMoverRef.add(tongueIron);

      // Rod 4: 表示连接杆 (dual parallel indication connecting tie rods aligned to x=-0.105)
      nearIndTieRef = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.24, 12), machinedSteelMat);
      nearIndTieRef.rotation.x = Math.PI / 2;
      nearIndTieRef.position.set(-0.105, -0.044, 0.58);
      g.add(nearIndTieRef);

      farIndTieRef = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.56, 12), machinedSteelMat);
      farIndTieRef.rotation.x = Math.PI / 2;
      farIndTieRef.position.set(-0.105, -0.014, 0.72);
      g.add(farIndTieRef);

      const indCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.036, 6), brassGoldMat);
      indCollar.rotation.x = Math.PI / 2;
      indCollar.position.set(-0.105, -0.014, 0.66);
      intLinkRodMoverRef.add(indCollar);
    }
  }

  finalizePartMeshes();

  // State machine (default CLOSED lid — must unlock with dedicated signal key!)
  let targetExplode = 0.0;
  let currentExplode = 0.0;
  let targetLidOpen = 0.0;
  let currentLidOpen = 0.0;
  let keyAnim = { active: false, phase: 0, openTarget: true, flipped: false };
  let selectedPartId = null;
  let hoveredPartId = null;
  let faultHighlightPartId = null;

  let xrayEnabled = false;
  let bareLockLayerEnabled = false;
  let trailFaultActive = false;
  let currentTrailFault = 0.0;

  let scenarioKinematics = {
    mode: 'normal', // 'normal' | 'jam_midway' | 't6_no_tail' | 't7_normal_mech_loss_ind'
    jamWindow: [0.38, 0.50],
    normalGapMm: 2.0,
    reverseGapMm: 2.0,
    contactsEngaged: true
  };
  let lastElapsed = 0;
  let handCrankState = { inserted: false, spinAngle: 0 };

  const setHandCrankState = ({ inserted = false, spinAngle = 0 } = {}) => {
    handCrankState = { inserted: Boolean(inserted), spinAngle: Number(spinAngle || 0) };
    if (handCrankPropRef) {
      handCrankPropRef.visible = handCrankState.inserted;
      handCrankPropRef.rotation.z = handCrankState.spinAngle;
    }
    if (handCrankSlideCoverRef) {
      handCrankSlideCoverRef.position.y = handCrankState.inserted ? 0.122 : 0.072;
    }
  };

  const triggerKeyAction = (openTarget) => {
    const curOpen = keyAnim.active ? Boolean(keyAnim.openTarget) : targetLidOpen > 0.5;
    const nextOpen = openTarget !== undefined ? Boolean(openTarget) : !curOpen;
    keyAnim = { active: true, phase: 0, openTarget: nextOpen, flipped: false };
    signalKeyGroupRef.visible = true;
    return nextOpen;
  };

  lidHingePivot.rotation.z = 0.0;

  const applyXrayAndLayerVisibility = () => {
    xrayGearboxMeshes.forEach((m) => {
      const mat = m.material;
      if (!mat) return;
      if (xrayEnabled) {
        mat.color.setHex(0x1d5bbf);
        mat.transparent = true;
        mat.opacity = 0.30;
        mat.depthWrite = false;
      } else {
        mat.color.setHex(m.userData._baseColorHex || 0x4b5c74);
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.depthWrite = true;
      }
      mat.needsUpdate = true;
    });

    xrayPedestalMeshes.forEach((m) => {
      const mat = m.material;
      if (!mat) return;
      if (xrayEnabled) {
        mat.color.setHex(0xe8592a);
        mat.transparent = true;
        mat.opacity = 0.28;
        mat.depthWrite = false;
      } else {
        mat.color.setHex(m.userData._baseColorHex || 0xcf321e);
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.depthWrite = true;
      }
      mat.needsUpdate = true;
    });

    if (partGroups.switchgroup) partGroups.switchgroup.group.visible = !bareLockLayerEnabled;
    if (partGroups.lid) partGroups.lid.group.visible = !bareLockLayerEnabled;
  };

  const refreshPartHighlights = (elapsed = lastElapsed) => {
    const pulse = 0.24 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 5.2));
    Object.entries(partGroups).forEach(([id, entry]) => {
      const isSel = id === selectedPartId;
      const isHov = id === hoveredPartId;
      const isFault = id === faultHighlightPartId;
      entry.meshes.forEach((m) => {
        if (!m.material || m.material === clearPcHoodMat) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          if (!mat || !mat.emissive) return;
          if (isFault) {
            mat.emissive.setHex(0xff4d4f);
            mat.emissiveIntensity = pulse;
          } else if (isSel) {
            mat.emissive.setHex(0xf5b942);
            mat.emissiveIntensity = 0.22;
          } else if (isHov) {
            mat.emissive.setHex(0x48d8ff);
            mat.emissiveIntensity = 0.24;
          } else {
            mat.emissive.setHex(m.userData._baseEmissiveHex || 0x000000);
            mat.emissiveIntensity = m.userData._baseEmissiveInt || 0;
          }
        });
      });
    });
  };

  const setStructuralMode = (mode) => {
    keyAnim.active = false;
    signalKeyGroupRef.visible = false;
    if (mode === 'closed') {
      targetExplode = 0.0;
      targetLidOpen = 0.0;
      if (bareLockLayerEnabled) {
        bareLockLayerEnabled = false;
        applyXrayAndLayerVisibility();
      }
    } else if (mode === 'openLid') {
      targetExplode = 0.0;
      targetLidOpen = 1.0;
    } else if (mode === 'exploded') {
      targetExplode = 1.0;
      targetLidOpen = 0.0;
      if (bareLockLayerEnabled) {
        bareLockLayerEnabled = false;
        applyXrayAndLayerVisibility();
      }
    }
  };

  const setExplodeRatio = (ratio) => {
    targetExplode = THREE.MathUtils.clamp(ratio, 0, 1);
    if (targetExplode > 0.08) targetLidOpen = 0.0;
  };

  const setXRayMode = (enabled) => {
    xrayEnabled = Boolean(enabled);
    applyXrayAndLayerVisibility();
    return xrayEnabled;
  };

  const setBareLockMode = (enabled) => {
    bareLockLayerEnabled = Boolean(enabled);
    if (bareLockLayerEnabled && targetExplode < 0.08 && targetLidOpen < 0.5) {
      targetLidOpen = 1.0;
    }
    applyXrayAndLayerVisibility();
    return bareLockLayerEnabled;
  };

  const setTrailFaultMode = (enabled) => {
    trailFaultActive = Boolean(enabled);
    if (trailFaultActive && targetLidOpen < 0.5 && targetExplode < 0.1) {
      targetLidOpen = 1.0;
    }
    return trailFaultActive;
  };

  const setFaultHighlight = (partId) => {
    faultHighlightPartId = partId || null;
    refreshPartHighlights(lastElapsed);
  };

  const setScenarioKinematics = (cfg = {}) => {
    scenarioKinematics = {
      mode: cfg.mode || 'normal',
      jamWindow: Array.isArray(cfg.jamWindow) ? cfg.jamWindow : [0.38, 0.50],
      normalGapMm: typeof cfg.normalGapMm === 'number' ? cfg.normalGapMm : 2.0,
      reverseGapMm: typeof cfg.reverseGapMm === 'number' ? cfg.reverseGapMm : 2.0,
      contactsEngaged: cfg.contactsEngaged !== false
    };
  };

  const selectPart = (partId) => {
    selectedPartId = partId;
    refreshPartHighlights(lastElapsed);
    return ZDJ9_PARTS.find((p) => p.id === selectedPartId) || null;
  };

  const hoverPart = (partId) => {
    if (hoveredPartId === partId) return;
    hoveredPartId = partId;
    refreshPartHighlights(lastElapsed);
  };

  /**
   * Four-step coupled kinematics mapped to T1-T6 action stages:
   *   [0.00, 0.16] T1-T2 start & unlock idle travel
   *   [0.16, 0.84] T3-T5 throw translation
   *   [0.84, 1.00] T6 lock & slow-release contact drop-in
   */
  const syncMechanicalCycle = (cyclePos, isMoving, dirSign, dt) => {
    const p = THREE.MathUtils.clamp(cyclePos, 0, 1);

    const pushZ = THREE.MathUtils.lerp(0.085, -0.085, p);
    if (pushSleeveCarriageRef) pushSleeveCarriageRef.position.z = pushZ;
    if (actionPlateMoverRef) actionPlateMoverRef.position.z = pushZ;

    const rodPhase = THREE.MathUtils.clamp((p - 0.16) / 0.68, 0, 1);
    const rodZ = THREE.MathUtils.lerp(0.055, -0.055, rodPhase);

    const trailShiftZ = currentTrailFault * 0.030;

    // Slight axial jitter during midway mechanical jam scenario
    const inJamWindow =
      scenarioKinematics.mode === 'jam_midway' &&
      p >= scenarioKinematics.jamWindow[0] &&
      p <= scenarioKinematics.jamWindow[1];
    const jamJitterZ = inJamWindow ? Math.sin(lastElapsed * 38.0) * 0.006 : 0.0;

    // Indication-rod gap offset applies whenever normal/reverse gap deviates from nominal (C=2mm, D=4mm)
    const nomGapMm = hasTrailingProtector ? 4.0 : 2.0;
    const activeGapMm = p >= 0.5 ? scenarioKinematics.reverseGapMm : scenarioKinematics.normalGapMm;
    const endWeight = p >= 0.5
      ? THREE.MathUtils.clamp((p - 0.5) / 0.35, 0, 1)
      : THREE.MathUtils.clamp((0.5 - p) / 0.35, 0, 1);
    const gapDeviationZ = Math.abs(activeGapMm - nomGapMm) > 0.05
      ? THREE.MathUtils.clamp((activeGapMm - nomGapMm) * 0.008 * endWeight, -0.025, 0.025)
      : 0.0;

    if (throwRodMoverRef) throwRodMoverRef.position.z = rodZ + trailShiftZ + jamJitterZ;
    if (intLinkRodMoverRef) intLinkRodMoverRef.position.z = rodZ + trailShiftZ + jamJitterZ;
    if (upperIndRodRef) upperIndRodRef.position.z = rodZ + trailShiftZ * 0.75 + gapDeviationZ;
    if (lowerIndRodRef) lowerIndRodRef.position.z = rodZ + trailShiftZ * 0.55 + gapDeviationZ;
    if (nearIndTieRef) nearIndTieRef.position.z = 0.58 + rodZ;
    if (farIndTieRef) farIndTieRef.position.z = 0.72 + rodZ;

    let lockEngage = 0;
    if (p < 0.16) lockEngage = 1.0 - p / 0.16;
    else if (p > 0.84) lockEngage = (p - 0.84) / 0.16;
    if (blackLockDogRef) {
      blackLockDogRef.position.x = THREE.MathUtils.lerp(0.024, 0.002, lockEngage);
      blackLockDogRef.position.z = 0.0;
    }

    if (snapBladeFrontRef && snapBladeRearRef) {
      const compress = Math.sin(p * Math.PI) * 0.010;
      snapBladeFrontRef.position.z = 0.142 - compress;
      snapBladeRearRef.position.z = -0.142 + compress;
    }

    if (currentTrailFault > 0.02) {
      if (lockingIronMoverRef) lockingIronMoverRef.position.z = trailShiftZ;
      if (trailPlungerGroupRef) {
        trailPlungerGroupRef.position.y = currentTrailFault * 0.022;
        trailPlungerGroupRef.rotation.y = currentTrailFault * 0.42;
      }
      if (verticalPushRodRef) verticalPushRodRef.position.y = -0.028 + currentTrailFault * 0.018;
      if (checkPillarPairRef) checkPillarPairRef.position.y = 0.026;
      if (movingContactFrontRef) movingContactFrontRef.rotation.x = 0.0;
      if (movingContactRearRef) movingContactRearRef.rotation.x = 0.0;
    } else {
      if (lockingIronMoverRef) lockingIronMoverRef.position.z = 0.0;
      if (trailPlungerGroupRef) {
        trailPlungerGroupRef.position.y = 0.0;
        trailPlungerGroupRef.rotation.y = 0.0;
      }
      if (verticalPushRodRef) verticalPushRodRef.position.y = -0.028;

      const atNormal = p < 0.06;
      const atReverse = p > 0.94;
      const t6Blocked = scenarioKinematics.mode === 't6_no_tail' && atReverse;
      const forceOpenAtReverse = !scenarioKinematics.contactsEngaged && atReverse;

      if (t6Blocked || forceOpenAtReverse) {
        // Check pillar blocked on rod crest; moving contacts stay un-engaged (no T6 tail)
        if (checkPillarPairRef) checkPillarPairRef.position.y = 0.026;
        if (movingContactFrontRef) movingContactFrontRef.rotation.x = 0.0;
        if (movingContactRearRef) movingContactRearRef.rotation.x = 0.0;
      } else if (atNormal) {
        if (checkPillarPairRef) checkPillarPairRef.position.y = 0.012;
        if (movingContactFrontRef) movingContactFrontRef.rotation.x = 0.34;
        if (movingContactRearRef) movingContactRearRef.rotation.x = 0.34;
      } else if (atReverse) {
        if (checkPillarPairRef) checkPillarPairRef.position.y = 0.012;
        if (movingContactFrontRef) movingContactFrontRef.rotation.x = -0.34;
        if (movingContactRearRef) movingContactRearRef.rotation.x = -0.34;
      } else {
        if (checkPillarPairRef) checkPillarPairRef.position.y = 0.026;
        if (movingContactFrontRef) movingContactFrontRef.rotation.x = 0.0;
        if (movingContactRearRef) movingContactRearRef.rotation.x = 0.0;
      }
    }

    if (isMoving) {
      const spin = dt * 24.0 * dirSign;
      if (motorRotorRef) motorRotorRef.rotation.z += spin * 2.2;
      if (gear1MotorPinion) gear1MotorPinion.rotation.y += spin * 2.2;
      if (gear2LargeGold) gear2LargeGold.rotation.y -= spin * 1.1;
      if (gearHandCrank) gearHandCrank.rotation.y += spin * 1.5;
      if (gear3OutputGreen) gear3OutputGreen.rotation.y -= spin * 1.1;
      if (clutchRotGroupRef) clutchRotGroupRef.rotation.z += spin * 0.85;
      if (screwShaftRef) screwShaftRef.rotation.y += spin * 0.85;
    }

    return rodPhase;
  };

  const tempVec = new THREE.Vector3();
  const getPartWorldAnchors = () => {
    return ZDJ9_PARTS.filter((p) => {
      const entry = partGroups[p.id];
      return entry && entry.group.visible;
    }).map((p) => {
      const entry = partGroups[p.id];
      tempVec.set(...p.labelAnchor);
      if (p.id === 'lid' && currentLidOpen > 0.1 && currentExplode < 0.1) {
        tempVec.set(W / 2 + 0.12, H / 2 + 0.34, -0.04);
      }
      entry.group.localToWorld(tempVec);
      return { part: p, worldPos: tempVec.clone(), selected: p.id === selectedPartId };
    });
  };

  // World-space anchors for interactive training test points
  const TEST_POINT_DEFS = [
    { id: 'BP_GAP_CHECK', partId: 'indrod', localPos: [-0.105, 0.032, 0.27], label: '表示缺口检查点' },
    { id: 'SW_IND_CONTACT', partId: 'switchgroup', localPos: [-0.055, 0.145, 0.132], label: '开闭器表示接点' },
    { id: 'TERM_IND_X1_X3', partId: 'housing', localPos: [-0.245, 0.045, -0.10], label: '端子排表示回路' },
    { id: 'TERM_POWER_X1_X2', partId: 'housing', localPos: [-0.245, 0.045, 0.11], label: '端子排三相启动' },
    { id: 'SLIDE_PLATE_MID', partId: 'intlink', localPos: [0.028, 0.025, 0.86], label: '滑床板与密贴调整杆' }
  ];

  const getTestPointWorldAnchors = () => {
    return TEST_POINT_DEFS.map((def) => {
      const entry = partGroups[def.partId];
      tempVec.set(...def.localPos);
      if (entry && entry.group) {
        entry.group.localToWorld(tempVec);
      } else {
        machineRoot.localToWorld(tempVec);
      }
      return { id: def.id, partId: def.partId, label: def.label, worldPos: tempVec.clone() };
    });
  };

  const getMaintenanceLocalAnchor = (key) => {
    const entry = partGroups.housing;
    if (key === 'BOLT_MOUNT_FOOT') {
      // Near-side visible mounting lug bolt
      tempVec.set(-W / 2 - 0.042, -H / 2 + 0.06, L / 2 - 0.12);
    } else if (key === 'HAND_CRANK_PORT') {
      tempVec.set(0.205, 0.085, -L / 2 - 0.05);
    } else {
      tempVec.set(0, 0, 0);
    }
    if (entry?.group) entry.group.localToWorld(tempVec);
    else machineRoot.localToWorld(tempVec);
    return tempVec.clone();
  };

  const update = (dt, elapsed = lastElapsed) => {
    lastElapsed = elapsed;
    const k = Math.min(1, dt * 6.5);
    currentExplode += (targetExplode - currentExplode) * k;
    currentLidOpen += (targetLidOpen - currentLidOpen) * k;
    currentTrailFault += ((trailFaultActive ? 1.0 : 0.0) - currentTrailFault) * Math.min(1, dt * 7.5);

    lidHingePivot.rotation.z = -1.75 * currentLidOpen * (1 - currentExplode);

    if (keyAnim.active) {
      keyAnim.phase += dt / 0.85;
      const kp = Math.min(1, keyAnim.phase);
      if (kp < 0.28) {
        const t = kp / 0.28;
        signalKeyGroupRef.position.x = THREE.MathUtils.lerp(-W / 2 - 0.115, -W / 2 - 0.032, t);
        signalKeyGroupRef.rotation.x = 0;
      } else if (kp < 0.62) {
        const t = (kp - 0.28) / 0.34;
        signalKeyGroupRef.position.x = -W / 2 - 0.032;
        signalKeyGroupRef.rotation.x = (keyAnim.openTarget ? 1 : -1) * t * (Math.PI / 2);
        if (!keyAnim.flipped && t >= 0.45) {
          keyAnim.flipped = true;
          targetExplode = 0.0;
          targetLidOpen = keyAnim.openTarget ? 1.0 : 0.0;
          if (!keyAnim.openTarget && bareLockLayerEnabled) {
            bareLockLayerEnabled = false;
            applyXrayAndLayerVisibility();
          }
        }
      } else if (kp < 1.0) {
        const t = (kp - 0.62) / 0.38;
        signalKeyGroupRef.position.x = THREE.MathUtils.lerp(-W / 2 - 0.032, -W / 2 - 0.115, t);
        signalKeyGroupRef.rotation.x = (keyAnim.openTarget ? 1 : -1) * (1 - t) * (Math.PI / 2);
      } else {
        keyAnim.active = false;
        signalKeyGroupRef.visible = false;
      }
    }

    ZDJ9_PARTS.forEach((p) => {
      const entry = partGroups[p.id];
      if (!entry) return;
      entry.group.position.set(
        p.explodeOffset[0] * currentExplode,
        p.explodeOffset[1] * currentExplode,
        p.explodeOffset[2] * currentExplode
      );
      entry.group.rotation.set(
        p.explodeRot[0] * currentExplode,
        p.explodeRot[1] * currentExplode,
        p.explodeRot[2] * currentExplode
      );
    });

    if (faultHighlightPartId) {
      refreshPartHighlights(elapsed);
    }

    leaderLines.forEach(({ line, partData, group }) => {
      const vis = group.visible && currentExplode > 0.04;
      line.material.opacity = vis ? currentExplode * 0.58 : 0;
      if (vis) {
        const posAttr = line.geometry.getAttribute('position');
        const ax = partData.labelAnchor[0];
        const ay = partData.labelAnchor[1];
        const az = partData.labelAnchor[2];
        posAttr.setXYZ(0, ax, ay, az);
        posAttr.setXYZ(1, ax + group.position.x, ay + group.position.y, az + group.position.z);
        posAttr.needsUpdate = true;
      }
    });
  };

  const setClutchSlipHighlight = (active, dt = 0.016) => {
    const entry = partGroups.clutch;
    if (active && clutchRotGroupRef) {
      clutchRotGroupRef.rotation.z += dt * 16.0;
    }
    if (!entry) return;
    entry.meshes.forEach((m) => {
      if (!m.material || !m.material.emissive) return;
      if (active) {
        m.material.emissive.setHex(0xf97316);
        m.material.emissiveIntensity = 0.42 + Math.sin(lastElapsed * 22.0) * 0.28;
      } else {
        m.material.emissive.setHex(m.userData._baseEmissiveHex || 0x000000);
        m.material.emissiveIntensity = m.userData._baseEmissiveInt || 0;
      }
    });
  };

  return {
    root: machineRoot,
    variant,
    hasTrailingProtector,
    partPickMeshes,
    setStructuralMode,
    triggerKeyAction,
    isLidOpen: () => (keyAnim.active ? Boolean(keyAnim.openTarget) : targetLidOpen > 0.5),
    setExplodeRatio,
    getExplodeRatio: () => currentExplode,
    getTargetExplode: () => targetExplode,
    getStructuralMode: () => {
      if (targetExplode > 0.12) return 'exploded';
      return targetLidOpen > 0.5 ? 'openLid' : 'closed';
    },
    setXRayMode,
    isXRayMode: () => xrayEnabled,
    setBareLockMode,
    isBareLockMode: () => bareLockLayerEnabled,
    setTrailFaultMode,
    isTrailFaultMode: () => trailFaultActive,
    setFaultHighlight,
    setClutchSlipHighlight,
    setScenarioKinematics,
    setHandCrankState,
    getHandCrankPickMeshes: () => {
      const list = [];
      if (handCrankPropRef && handCrankPropRef.visible) {
        handCrankPropRef.traverse((c) => { if (c.isMesh) list.push(c); });
      }
      return list;
    },
    getHandCrankWorldPos: () => {
      if (!handCrankPropRef) return null;
      const v = new THREE.Vector3(0, 0.08, -0.18);
      handCrankPropRef.localToWorld(v);
      return v;
    },
    getMaintenanceLocalAnchor,
    selectPart,
    hoverPart,
    getSelectedPartId: () => selectedPartId,
    syncMechanicalCycle,
    getPartWorldAnchors,
    getTestPointWorldAnchors,
    update
  };
}
