import * as THREE from 'three';
import type { StationeryTheme } from '../types/invitation';

export const ENV_W = 3.24;
export const ENV_H = 4.48;
export const CARD_W = 2.98;
export const CARD_H = 4.2;
export const CARD_D = 0.032;

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createFrontPocketShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const r = 0.04;
  const dipDepth = 0.38;

  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - 0.06);
  // Elegant curved V-cut pocket opening
  s.quadraticCurveTo(hw * 0.48, hh - dipDepth * 0.88, 0, hh - dipDepth);
  s.quadraticCurveTo(-hw * 0.48, hh - dipDepth * 0.88, -hw, hh - 0.06);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createFlapShape(w: number, dropH: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  // Graceful pointed-arch European envelope flap
  s.bezierCurveTo(hw * 0.88, -dropH * 0.25, hw * 0.34, -dropH * 0.88, 0.14, -dropH);
  s.quadraticCurveTo(0, -dropH - 0.08, -0.14, -dropH);
  s.bezierCurveTo(-hw * 0.34, -dropH * 0.88, -hw * 0.88, -dropH * 0.25, -hw, 0);
  return s;
}

function createOrganicWaxShape(radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const segments = 64;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const wave =
      1 +
      0.065 * Math.sin(a * 5 + 0.4) +
      0.042 * Math.cos(a * 8 - 1.1) +
      0.025 * Math.sin(a * 11 + 2.0);
    const rx = Math.cos(a) * radius * wave;
    const ry = Math.sin(a) * radius * wave;
    if (i === 0) s.moveTo(rx, ry);
    else s.lineTo(rx, ry);
  }
  return s;
}

function createLeafShape(length: number, width: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width, length * 0.28, width * 0.85, length * 0.78, 0, length);
  s.bezierCurveTo(-width * 0.85, length * 0.78, -width, length * 0.28, 0, 0);
  return s;
}

export interface EnvelopeAssembly {
  root: THREE.Group;
  flapPivot: THREE.Group;
  waxSealGroup: THREE.Group;
  interactiveProxy: THREE.Mesh;
  materials: {
    envelopeOuter: THREE.MeshStandardMaterial;
    envelopeInside: THREE.MeshStandardMaterial;
    liner: THREE.MeshStandardMaterial;
    goldTrim: THREE.MeshPhysicalMaterial;
    waxBody: THREE.MeshPhysicalMaterial;
    waxMedallion: THREE.MeshStandardMaterial;
  };
}

/**
 * Builds the composite multi-part luxury envelope with pocket cavity,
 * art-deco gold foil liner, hinged European flap, and 4-part embossed wax seal.
 */
export function buildEnvelopeAssembly(
  theme: StationeryTheme,
  paperBump: THREE.Texture,
  linerMap: THREE.Texture,
  linerRoughnessMap: THREE.Texture,
  waxMap: THREE.Texture,
  waxBumpMap: THREE.Texture,
): EnvelopeAssembly {
  const root = new THREE.Group();
  root.name = 'EnvelopeAssembly';

  const envelopeOuter = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme.envelopeColor),
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: paperBump,
    bumpScale: 0.008,
  });

  const envelopeInside = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme.envelopeInsideColor),
    roughness: 0.92,
    metalness: 0.0,
    bumpMap: paperBump,
    bumpScale: 0.006,
  });

  const liner = new THREE.MeshStandardMaterial({
    map: linerMap,
    roughnessMap: linerRoughnessMap,
    roughness: 1.0,
    metalness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const goldTrim = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.foilHex),
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });

  const waxBody = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.waxColor),
    roughness: 0.3,
    metalness: 0.04,
    clearcoat: 0.62,
    clearcoatRoughness: 0.22,
  });

  const waxMedallion = new THREE.MeshStandardMaterial({
    map: waxMap,
    bumpMap: waxBumpMap,
    bumpScale: 0.028,
    roughness: 0.36,
    metalness: 0.14,
  });

  // 1. Back panel (beveled heavy cotton stock)
  const backShape = createRoundedRectShape(ENV_W, ENV_H, 0.04);
  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const backMesh = new THREE.Mesh(backGeo, envelopeOuter);
  backMesh.position.z = 0.006;
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  root.add(backMesh);

  // 2. Inner gold-patterned liner sheet on inside of back panel
  const backLinerGeo = new THREE.PlaneGeometry(ENV_W - 0.14, ENV_H - 0.14);
  const backLinerMesh = new THREE.Mesh(backLinerGeo, liner);
  backLinerMesh.position.z = 0.04;
  backLinerMesh.receiveShadow = true;
  root.add(backLinerMesh);

  // 3. Pocket cavity walls (Left, Right, Bottom gussets)
  const wallDepth = 0.078;
  const wallThick = 0.065;
  const sideWallGeo = new THREE.BoxGeometry(wallThick, ENV_H - 0.04, wallDepth);
  const leftWall = new THREE.Mesh(sideWallGeo, envelopeInside);
  leftWall.position.set(-ENV_W / 2 + wallThick / 2, 0, 0.036 + wallDepth / 2);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, envelopeInside);
  rightWall.position.set(ENV_W / 2 - wallThick / 2, 0, 0.036 + wallDepth / 2);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  root.add(rightWall);

  const bottomWallGeo = new THREE.BoxGeometry(ENV_W - wallThick * 2, wallThick, wallDepth);
  const bottomWall = new THREE.Mesh(bottomWallGeo, envelopeInside);
  bottomWall.position.set(0, -ENV_H / 2 + wallThick / 2, 0.036 + wallDepth / 2);
  bottomWall.castShadow = true;
  bottomWall.receiveShadow = true;
  root.add(bottomWall);

  // 4. Front pocket panel with scalloped V-cut opening
  const frontShape = createFrontPocketShape(ENV_W, ENV_H);
  const frontGeo = new THREE.ExtrudeGeometry(frontShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const frontMesh = new THREE.Mesh(frontGeo, envelopeOuter);
  frontMesh.position.z = 0.114;
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  root.add(frontMesh);

  // Subtle mitered diagonal fold seams on the front pocket for authentic paper craft
  const seamMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme.envelopeInsideColor),
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const createSeam = (x1: number, y1: number, x2: number, y2: number) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const geo = new THREE.PlaneGeometry(len, 0.012);
    const m = new THREE.Mesh(geo, seamMat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.146);
    m.rotation.z = Math.atan2(dy, dx);
    return m;
  };
  root.add(createSeam(-ENV_W / 2 + 0.03, -ENV_H / 2 + 0.03, -0.35, -0.2));
  root.add(createSeam(ENV_W / 2 - 0.03, -ENV_H / 2 + 0.03, 0.35, -0.2));

  // Delicate brushed-gold accent bar near bottom front corner
  const bottomTrimGeo = new THREE.BoxGeometry(ENV_W - 0.32, 0.014, 0.006);
  const bottomTrim = new THREE.Mesh(bottomTrimGeo, goldTrim);
  bottomTrim.position.set(0, -ENV_H / 2 + 0.14, 0.147);
  root.add(bottomTrim);

  // 5. Hinged Top Flap Pivot (aligned to top seam)
  const flapPivot = new THREE.Group();
  flapPivot.name = 'EnvelopeFlapPivot';
  flapPivot.position.set(0, ENV_H / 2 - 0.02, 0.142);
  root.add(flapPivot);

  const flapDrop = 2.02;
  const flapShape = createFlapShape(ENV_W - 0.02, flapDrop);
  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  const flapMesh = new THREE.Mesh(flapGeo, envelopeOuter);
  flapMesh.position.z = 0.006;
  flapMesh.castShadow = true;
  flapMesh.receiveShadow = true;
  flapPivot.add(flapMesh);

  // Inner gold foil liner on the underside of the flap (visible when flap swings open)
  const flapLinerShape = createFlapShape(ENV_W - 0.18, flapDrop - 0.12);
  const flapLinerGeo = new THREE.ShapeGeometry(flapLinerShape, 24);
  // Normalize UVs so the botanical pattern tiles cleanly across the triangle
  const posAttr = flapLinerGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvArr[i * 2] = (px + ENV_W / 2) / ENV_W;
    uvArr[i * 2 + 1] = (py + flapDrop) / flapDrop;
  }
  flapLinerGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  const flapLinerMesh = new THREE.Mesh(flapLinerGeo, liner);
  flapLinerMesh.position.set(0, -0.04, 0.001);
  // Flip normal so it faces -Z (the interior side revealed when hinged open)
  flapLinerMesh.rotation.y = Math.PI;
  flapLinerMesh.receiveShadow = true;
  flapPivot.add(flapLinerMesh);

  // Subtle gold hairline border tracing the flap perimeter
  const flapBorderPts = flapShape.getPoints(32).map((p) => new THREE.Vector3(p.x * 0.94, p.y * 0.94 - 0.02, 0.035));
  const flapBorderCurve = new THREE.CatmullRomCurve3(flapBorderPts.slice(1, flapBorderPts.length - 1));
  const flapBorderGeo = new THREE.TubeGeometry(flapBorderCurve, 44, 0.007, 6, false);
  const flapBorderMesh = new THREE.Mesh(flapBorderGeo, goldTrim);
  flapPivot.add(flapBorderMesh);

  // 6. Composite 4-Part Sculptural Embossed Wax Seal
  const waxSealGroup = new THREE.Group();
  waxSealGroup.name = 'WaxSealGroup';
  waxSealGroup.position.set(0, -flapDrop + 0.14, 0.036);
  flapPivot.add(waxSealGroup);

  // Part A: Organic wavy extruded molten wax body
  const waxShape = createOrganicWaxShape(0.39);
  const waxBodyGeo = new THREE.ExtrudeGeometry(waxShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 4,
  });
  const waxBodyMesh = new THREE.Mesh(waxBodyGeo, waxBody);
  waxBodyMesh.castShadow = true;
  waxBodyMesh.receiveShadow = true;
  waxSealGroup.add(waxBodyMesh);

  // Part B: Raised molten lip rim collar
  const waxRimGeo = new THREE.TorusGeometry(0.285, 0.042, 14, 36);
  waxRimGeo.scale(1, 1, 0.52);
  const waxRimMesh = new THREE.Mesh(waxRimGeo, waxBody);
  waxRimMesh.position.z = 0.064;
  waxRimMesh.castShadow = true;
  waxSealGroup.add(waxRimMesh);

  // Part C: Recessed custom monogram medallion disc
  const medallionGeo = new THREE.CircleGeometry(0.265, 36);
  const medallionMesh = new THREE.Mesh(medallionGeo, waxMedallion);
  medallionMesh.position.z = 0.072;
  waxSealGroup.add(medallionMesh);

  // Part D: Subtle gold-dusted metallic inner accent ring
  const goldRingGeo = new THREE.TorusGeometry(0.258, 0.008, 10, 40);
  const goldRingMesh = new THREE.Mesh(goldRingGeo, goldTrim);
  goldRingMesh.position.z = 0.075;
  waxSealGroup.add(goldRingMesh);

  // Simplified invisible raycast proxy for effortless click/hover on the envelope & seal
  const proxyGeo = new THREE.BoxGeometry(ENV_W + 0.15, ENV_H + 0.15, 0.45);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const interactiveProxy = new THREE.Mesh(proxyGeo, proxyMat);
  interactiveProxy.position.set(0, 0, 0.16);
  interactiveProxy.layers.set(1);
  interactiveProxy.name = 'EnvelopeClickProxy';
  root.add(interactiveProxy);

  return {
    root,
    flapPivot,
    waxSealGroup,
    interactiveProxy,
    materials: {
      envelopeOuter,
      envelopeInside,
      liner,
      goldTrim,
      waxBody,
      waxMedallion,
    },
  };
}

export interface InvitationCardAssembly {
  root: THREE.Group;
  popUpCrestPivot: THREE.Group;
  diamondMesh: THREE.Mesh;
  leftLaurel: THREE.Group;
  rightLaurel: THREE.Group;
  interactiveProxy: THREE.Mesh;
  materials: {
    cardFront: THREE.MeshStandardMaterial;
    cardBack: THREE.MeshStandardMaterial;
    gildedEdge: THREE.MeshPhysicalMaterial;
    crestGold: THREE.MeshPhysicalMaterial;
    crestPlatinum: THREE.MeshPhysicalMaterial;
    diamond: THREE.MeshPhysicalMaterial;
  };
}

/**
 * Builds the heavy gilded-edge cotton invitation card and its unfolding
 * 3D architectural gold pop-up crest with interlocking engagement rings & diamond.
 */
export function buildInvitationCardAssembly(
  theme: StationeryTheme,
  frontMap: THREE.Texture,
  frontMetalnessMap: THREE.Texture,
  frontRoughnessMap: THREE.Texture,
  backMap: THREE.Texture,
  paperBump: THREE.Texture,
  isSoftwareGl: boolean,
): InvitationCardAssembly {
  const root = new THREE.Group();
  root.name = 'InvitationCardAssembly';

  const gildedEdge = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.foilHex),
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.4,
    clearcoatRoughness: 0.18,
  });

  const cardFront = new THREE.MeshStandardMaterial({
    map: frontMap,
    metalnessMap: frontMetalnessMap,
    metalness: 0.92,
    roughnessMap: frontRoughnessMap,
    roughness: 1.0,
    bumpMap: paperBump,
    bumpScale: 0.004,
  });

  const cardBack = new THREE.MeshStandardMaterial({
    map: backMap,
    roughness: 0.86,
    metalness: 0.08,
    bumpMap: paperBump,
    bumpScale: 0.004,
  });

  const crestGold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.foilHex),
    metalness: 0.96,
    roughness: 0.15,
    clearcoat: 0.5,
    clearcoatRoughness: 0.15,
  });

  const crestPlatinum = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf4f2ed),
    metalness: 0.96,
    roughness: 0.12,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
  });

  const diamond = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    metalness: 0.08,
    roughness: 0.03,
    transmission: isSoftwareGl ? 0 : 0.92,
    transparent: true,
    opacity: isSoftwareGl ? 0.85 : 1.0,
    ior: 2.41,
    thickness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
  });

  // 1. Thick beveled card core with gleaming 24k gilded edges
  const coreShape = createRoundedRectShape(CARD_W, CARD_H, 0.045);
  const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
    depth: CARD_D,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  coreGeo.translate(0, 0, -CARD_D / 2);
  const coreMesh = new THREE.Mesh(coreGeo, gildedEdge);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  root.add(coreMesh);

  // 2. High-DPI Front face (cotton paper + metallic PBR foil lettering)
  const frontFaceGeo = new THREE.PlaneGeometry(CARD_W - 0.02, CARD_H - 0.02);
  const frontFaceMesh = new THREE.Mesh(frontFaceGeo, cardFront);
  frontFaceMesh.position.z = CARD_D / 2 + 0.009;
  frontFaceMesh.receiveShadow = true;
  root.add(frontFaceMesh);

  // 3. Finished Back face with centered monogram
  const backFaceGeo = new THREE.PlaneGeometry(CARD_W - 0.02, CARD_H - 0.02);
  const backFaceMesh = new THREE.Mesh(backFaceGeo, cardBack);
  backFaceMesh.position.z = -(CARD_D / 2 + 0.009);
  backFaceMesh.rotation.y = Math.PI;
  backFaceMesh.receiveShadow = true;
  root.add(backFaceMesh);

  // 4. Sculpted 3D Pop-Up Architectural Crest (unfolds gracefully when card rises!)
  const popUpCrestPivot = new THREE.Group();
  popUpCrestPivot.name = 'PopUpCrestPivot';
  popUpCrestPivot.position.set(0, CARD_H / 2 - 0.02, 0.008);
  root.add(popUpCrestPivot);

  // Outer botanical gold arch
  const outerArchPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const angle = Math.PI * (0.1 + t * 0.8);
    outerArchPts.push(new THREE.Vector3(Math.cos(angle) * 0.88, Math.sin(angle) * 0.62 - 0.14, 0));
  }
  const outerArchCurve = new THREE.CatmullRomCurve3(outerArchPts);
  const outerArchGeo = new THREE.TubeGeometry(outerArchCurve, 40, 0.017, 10, false);
  const outerArchMesh = new THREE.Mesh(outerArchGeo, crestGold);
  outerArchMesh.castShadow = true;
  popUpCrestPivot.add(outerArchMesh);

  // Inner slender gold arch
  const innerArchPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const angle = Math.PI * (0.13 + t * 0.74);
    innerArchPts.push(new THREE.Vector3(Math.cos(angle) * 0.75, Math.sin(angle) * 0.51 - 0.12, 0.01));
  }
  const innerArchCurve = new THREE.CatmullRomCurve3(innerArchPts);
  const innerArchGeo = new THREE.TubeGeometry(innerArchCurve, 36, 0.009, 8, false);
  const innerArchMesh = new THREE.Mesh(innerArchGeo, crestGold);
  popUpCrestPivot.add(innerArchMesh);

  // Interlocking 3D Engagement Rings at crest center
  const ringsGroup = new THREE.Group();
  ringsGroup.position.set(0, 0.28, 0.03);
  popUpCrestPivot.add(ringsGroup);

  // Ring 1 (24k Gold Band)
  const ring1Geo = new THREE.TorusGeometry(0.155, 0.024, 16, 40);
  const ring1Mesh = new THREE.Mesh(ring1Geo, crestGold);
  ring1Mesh.position.set(-0.085, -0.01, 0);
  ring1Mesh.rotation.set(0.2, 0.35, 0.12);
  ring1Mesh.castShadow = true;
  ringsGroup.add(ring1Mesh);

  // Ring 2 (Platinum Solitaire Band)
  const ring2Group = new THREE.Group();
  ring2Group.position.set(0.085, 0.015, 0.02);
  ring2Group.rotation.set(-0.18, -0.35, -0.15);
  ringsGroup.add(ring2Group);

  const ring2Geo = new THREE.TorusGeometry(0.155, 0.022, 16, 40);
  const ring2Mesh = new THREE.Mesh(ring2Geo, crestPlatinum);
  ring2Mesh.castShadow = true;
  ring2Group.add(ring2Mesh);

  // Cathedral prong basket (LatheGeometry)
  const basketPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.032, 0.012),
    new THREE.Vector2(0.056, 0.058),
    new THREE.Vector2(0.048, 0.072),
    new THREE.Vector2(0.02, 0.04),
  ];
  const basketGeo = new THREE.LatheGeometry(basketPts, 12);
  const basketMesh = new THREE.Mesh(basketGeo, crestPlatinum);
  basketMesh.position.set(0, 0.155, 0);
  ring2Group.add(basketMesh);

  // Faceted Solitaire Diamond Gem
  const diamondGeo = new THREE.OctahedronGeometry(0.064, 0);
  diamondGeo.scale(1, 0.82, 1);
  const diamondMesh = new THREE.Mesh(diamondGeo, diamond);
  diamondMesh.position.set(0, 0.228, 0);
  diamondMesh.rotation.y = Math.PI / 4;
  ring2Group.add(diamondMesh);

  // Sculpted 3D flanking Gold Laurel Sprigs
  const buildLaurelCluster = (dir: 1 | -1) => {
    const cluster = new THREE.Group();
    const leafShape = createLeafShape(0.24, 0.068);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });

    const configs = [
      { x: 0.62, y: 0.06, rz: -0.75, scale: 1.0 },
      { x: 0.54, y: 0.21, rz: -0.42, scale: 0.86 },
      { x: 0.42, y: 0.34, rz: -0.15, scale: 0.72 },
    ];

    configs.forEach((cfg) => {
      const leaf = new THREE.Mesh(leafGeo, crestGold);
      leaf.position.set(cfg.x * dir, cfg.y, 0.015);
      leaf.rotation.set(0.18, dir * -0.22, cfg.rz * dir);
      leaf.scale.setScalar(cfg.scale);
      leaf.castShadow = true;
      cluster.add(leaf);
    });

    return cluster;
  };

  const leftLaurel = buildLaurelCluster(-1);
  const rightLaurel = buildLaurelCluster(1);
  popUpCrestPivot.add(leftLaurel);
  popUpCrestPivot.add(rightLaurel);

  // Invisible click proxy on layer 1 for smooth interaction on the open card
  const cardProxyGeo = new THREE.BoxGeometry(CARD_W + 0.1, CARD_H + 0.55, 0.25);
  const cardProxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const interactiveProxy = new THREE.Mesh(cardProxyGeo, cardProxyMat);
  interactiveProxy.layers.set(1);
  interactiveProxy.name = 'CardClickProxy';
  root.add(interactiveProxy);

  return {
    root,
    popUpCrestPivot,
    diamondMesh,
    leftLaurel,
    rightLaurel,
    interactiveProxy,
    materials: {
      cardFront,
      cardBack,
      gildedEdge,
      crestGold,
      crestPlatinum,
      diamond,
    },
  };
}

export interface PetalParticleState {
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
  rotSpeedX: number;
  rotSpeedY: number;
  scale: number;
}

export interface AtelierStageAssembly {
  root: THREE.Group;
  tableMaterial: THREE.MeshStandardMaterial;
  envelopeShadow: THREE.Mesh;
  stampGroup: THREE.Group;
  petalsMesh: THREE.InstancedMesh;
  petalStates: PetalParticleState[];
}

/**
 * Builds the grounded architectural travertine studio desk, soft contact shadows,
 * bespoke turned walnut & brass wax stamp prop, and instanced floating gold petals.
 */
export function buildAtelierStage(
  theme: StationeryTheme,
  stoneMap: THREE.Texture,
  stoneBump: THREE.Texture,
  contactShadowTex: THREE.Texture,
): AtelierStageAssembly {
  const root = new THREE.Group();
  root.name = 'AtelierStage';

  // 1. Expansive veined marble architectural desk plane (fades smoothly into horizon fog)
  const tableGeo = new THREE.CircleGeometry(28, 64);
  tableGeo.rotateX(-Math.PI / 2);
  const tableMaterial = new THREE.MeshStandardMaterial({
    map: stoneMap,
    bumpMap: stoneBump,
    bumpScale: 0.008,
    roughness: theme.isDarkStudio ? 0.44 : 0.78,
    metalness: theme.isDarkStudio ? 0.1 : 0.02,
  });
  const tableMesh = new THREE.Mesh(tableGeo, tableMaterial);
  tableMesh.position.y = 0;
  tableMesh.receiveShadow = true;
  root.add(tableMesh);

  // 1b. Inlaid brushed-gold jewelry-showcase halo ring flush on the plinth
  const inlayRingGeo = new THREE.RingGeometry(3.86, 3.92, 96);
  inlayRingGeo.rotateX(-Math.PI / 2);
  const inlayRingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.foilHex),
    metalness: 0.94,
    roughness: 0.22,
    clearcoat: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const inlayRingMesh = new THREE.Mesh(inlayRingGeo, inlayRingMat);
  inlayRingMesh.position.set(0.18, 0.004, -0.08);
  inlayRingMesh.receiveShadow = true;
  root.add(inlayRingMesh);

  // 2. Soft radial contact shadow directly beneath the envelope
  const envShadowGeo = new THREE.PlaneGeometry(ENV_W * 1.48, ENV_H * 1.38);
  envShadowGeo.rotateX(-Math.PI / 2);
  const envShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const envelopeShadow = new THREE.Mesh(envShadowGeo, envShadowMat);
  envelopeShadow.position.set(0, 0.006, 0.05);
  envelopeShadow.renderOrder = 1;
  root.add(envelopeShadow);

  // 3. Bespoke Grounded Walnut & Brass Wax Seal Stamp Prop (bottom-center pivot at y = 0)
  const stampGroup = new THREE.Group();
  stampGroup.name = 'BrassWaxStampProp';
  stampGroup.position.set(2.85, 0, -0.75);
  stampGroup.rotation.y = -0.35;
  root.add(stampGroup);

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xd1ae69),
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 0.35,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x3a261a),
    roughness: 0.44,
    metalness: 0.04,
  });

  // Part A: Engraved Brass Stamp Head (LatheGeometry starting flush at y = 0)
  const brassHeadPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.35, 0.04),
    new THREE.Vector2(0.35, 0.14),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.16, 0.34),
    new THREE.Vector2(0.13, 0.46),
    new THREE.Vector2(0.0, 0.46),
  ];
  const brassHeadGeo = new THREE.LatheGeometry(brassHeadPts, 32);
  const brassHeadMesh = new THREE.Mesh(brassHeadGeo, brassMat);
  brassHeadMesh.castShadow = true;
  brassHeadMesh.receiveShadow = true;
  stampGroup.add(brassHeadMesh);

  // Part B: Brass Ferrule Ring Collar
  const ferruleGeo = new THREE.TorusGeometry(0.145, 0.022, 12, 32);
  ferruleGeo.rotateX(Math.PI / 2);
  const ferruleMesh = new THREE.Mesh(ferruleGeo, brassMat);
  ferruleMesh.position.y = 0.46;
  ferruleMesh.castShadow = true;
  stampGroup.add(ferruleMesh);

  // Part C: Turned Ergonomic Dark Walnut Wood Handle (LatheGeometry)
  const handlePts = [
    new THREE.Vector2(0.125, 0.46),
    new THREE.Vector2(0.11, 0.65),
    new THREE.Vector2(0.15, 0.92),
    new THREE.Vector2(0.24, 1.28),
    new THREE.Vector2(0.26, 1.54),
    new THREE.Vector2(0.21, 1.76),
    new THREE.Vector2(0.11, 1.88),
    new THREE.Vector2(0.0, 1.91),
  ];
  const handleGeo = new THREE.LatheGeometry(handlePts, 32);
  const handleMesh = new THREE.Mesh(handleGeo, walnutMat);
  handleMesh.castShadow = true;
  handleMesh.receiveShadow = true;
  stampGroup.add(handleMesh);

  // Part D: Brass Finial Cap on handle crown
  const finialGeo = new THREE.SphereGeometry(0.065, 20, 16);
  finialGeo.scale(1, 0.62, 1);
  const finialMesh = new THREE.Mesh(finialGeo, brassMat);
  finialMesh.position.y = 1.92;
  finialMesh.castShadow = true;
  stampGroup.add(finialMesh);

  // Dedicated soft radial contact shadow under the brass stamp
  const stampShadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
  stampShadowGeo.rotateX(-Math.PI / 2);
  const stampShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const stampShadow = new THREE.Mesh(stampShadowGeo, stampShadowMat);
  stampShadow.position.y = 0.006;
  stampShadow.renderOrder = 1;
  stampGroup.add(stampShadow);

  // 4. Instanced Floating Gold-Leaf Celebration Petals (42 instances)
  const petalCount = 42;
  const petalShape = createLeafShape(0.12, 0.055);
  const petalGeo = new THREE.ShapeGeometry(petalShape, 6);
  petalGeo.center();

  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.84,
    roughness: 0.24,
    side: THREE.DoubleSide,
  });

  const petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petalsMesh.frustumCulled = false;

  const petalStates: PetalParticleState[] = [];
  const tempColor = new THREE.Color();
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2 + (i % 5) * 0.4;
    const radius = 1.55 + (i % 7) * 0.36;
    petalStates.push({
      baseX: Math.cos(angle) * radius,
      baseY: 0.8 + ((i * 0.37) % 3.6),
      baseZ: Math.sin(angle) * radius * 0.65 - 0.15,
      speed: 0.32 + (i % 5) * 0.09,
      phase: i * 1.17,
      rotSpeedX: 0.6 + (i % 4) * 0.25,
      rotSpeedY: 0.5 + (i % 3) * 0.3,
      scale: 0.72 + (i % 5) * 0.16,
    });
    const paletteHex = theme.petalColors[i % theme.petalColors.length];
    tempColor.setHex(paletteHex);
    petalsMesh.setColorAt(i, tempColor);
  }
  if (petalsMesh.instanceColor) {
    petalsMesh.instanceColor.needsUpdate = true;
  }
  root.add(petalsMesh);

  return {
    root,
    tableMaterial,
    envelopeShadow,
    stampGroup,
    petalsMesh,
    petalStates,
  };
}
