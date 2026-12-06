/* ============================================================================
 * Mikrosimulasi Lalu Lintas 3D v5.8 - Simpang Ganda Jl. Tole Iskandar - KSU - Raden Saleh
 * 12 Varian Kendaraan InstancedMesh + 5 Layer Lampu + 4 Mesh Pejalan Kaki Terartikulasi
 * Grid Hash Spasial 2D + Antisymmetric OBB Conflict Solver (Zero Collision / Deadlock)
 * ============================================================================ */
(function () {
  "use strict";

  window.SIM3D = window.SIM3D || {};
  const THREE = window.THREE;

  /* ------------------------------------------------------------------------
     12 Indonesian Vehicle Variant Specs (Balanced GPU Budgets & Proportions)
     ------------------------------------------------------------------------ */
  const VEHICLE_SPECS = {
    sm_compact: { group: "SM", label: "Beat/Vario", len: 1.92, wid: 0.72, h: 1.12, maxV: 12.8, acc: 3.4, dec: 5.8, poolCap: 150, hasRider: true, roofH: 1.54 },
    sm_maxi:    { group: "SM", label: "NMAX/PCX",   len: 2.04, wid: 0.78, h: 1.16, maxV: 13.0, acc: 3.3, dec: 5.7, poolCap: 120, hasRider: true, roofH: 1.56 },
    sm_retro:   { group: "SM", label: "Scoopy",     len: 1.88, wid: 0.70, h: 1.10, maxV: 12.2, acc: 3.2, dec: 5.6, poolCap: 90,  hasRider: true, roofH: 1.52 },
    sm_bebek:   { group: "SM", label: "Supra",      len: 1.94, wid: 0.70, h: 1.10, maxV: 12.4, acc: 3.3, dec: 5.7, poolCap: 90,  hasRider: true, roofH: 1.52 },
    mp_mpv:     { group: "MP", label: "Avanza/Innova", len: 4.46, wid: 1.78, h: 1.68, maxV: 11.4, acc: 2.3, dec: 4.7, poolCap: 130, roofH: 1.68 },
    mp_suv:     { group: "MP", label: "Fortuner/HR-V", len: 4.62, wid: 1.84, h: 1.78, maxV: 11.4, acc: 2.3, dec: 4.6, poolCap: 85,  roofH: 1.78 },
    mp_sedan:   { group: "MP", label: "Sedan",         len: 4.48, wid: 1.76, h: 1.46, maxV: 11.8, acc: 2.5, dec: 4.8, poolCap: 70,  roofH: 1.46 },
    mp_boxy:    { group: "MP", label: "GranMax/Brio",  len: 4.02, wid: 1.68, h: 1.72, maxV: 11.0, acc: 2.2, dec: 4.5, poolCap: 75,  roofH: 1.72 },
    au:         { group: "AU", label: "Angkot Biru",   len: 4.24, wid: 1.68, h: 1.92, maxV: 9.8,  acc: 1.9, dec: 4.3, poolCap: 48,  roofH: 1.92, hasCabinGlow: true },
    bus:        { group: "BUS", label: "Biskita",      len: 8.60, wid: 2.28, h: 2.94, maxV: 9.2,  acc: 1.5, dec: 3.9, poolCap: 20,  roofH: 2.94, hasCabinGlow: true },
    kb_box:     { group: "KB", label: "Truk Box",      len: 6.35, wid: 2.12, h: 2.86, maxV: 8.6,  acc: 1.4, dec: 3.7, poolCap: 24,  roofH: 2.86 },
    kb_bak:     { group: "KB", label: "Truk Bak",      len: 6.50, wid: 2.14, h: 2.54, maxV: 8.5,  acc: 1.4, dec: 3.6, poolCap: 24,  roofH: 2.54 },
  };

  const VARIANT_KEYS = Object.keys(VEHICLE_SPECS);

  /* ------------------------------------------------------------------------
     Shared Geometry Merge + Procedural Vehicle Mesh Factory (12 Draw Calls)
     ------------------------------------------------------------------------ */
  function mergeColoredParts(parts) {
    let totalVerts = 0;
    const expanded = [];
    const tmpPos = new THREE.Vector3();
    const tmpNorm = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();
    const euler = new THREE.Euler();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);

    for (const part of parts) {
      const g = part.geo;
      const pAttr = g.attributes.position;
      const nAttr = g.attributes.normal;
      const idx = g.index;
      const count = idx ? idx.count : pAttr.count;
      totalVerts += count;

      euler.set(part.rx || 0, part.ry || 0, part.rz || 0, "XYZ");
      quat.setFromEuler(euler);
      scale.set(part.sx || 1, part.sy || 1, part.sz || 1);
      mat4.compose(new THREE.Vector3(part.x || 0, part.y || 0, part.z || 0), quat, scale);

      const normMat = new THREE.Matrix3().getNormalMatrix(mat4);
      const col = new THREE.Color(part.color !== undefined ? part.color : 0xffffff);
      expanded.push({ pAttr, nAttr, idx, count, mat4: mat4.clone(), normMat, col });
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const colArr = new Float32Array(totalVerts * 3);
    let offset = 0;

    for (const item of expanded) {
      for (let i = 0; i < item.count; i++) {
        const vi = item.idx ? item.idx.getX(i) : i;
        tmpPos.fromBufferAttribute(item.pAttr, vi).applyMatrix4(item.mat4);
        posArr[offset * 3] = tmpPos.x;
        posArr[offset * 3 + 1] = tmpPos.y;
        posArr[offset * 3 + 2] = tmpPos.z;

        if (item.nAttr) {
          tmpNorm.fromBufferAttribute(item.nAttr, vi).applyMatrix3(item.normMat).normalize();
        } else {
          tmpNorm.set(0, 1, 0);
        }
        normArr[offset * 3] = tmpNorm.x;
        normArr[offset * 3 + 1] = tmpNorm.y;
        normArr[offset * 3 + 2] = tmpNorm.z;

        colArr[offset * 3] = item.col.r;
        colArr[offset * 3 + 1] = item.col.g;
        colArr[offset * 3 + 2] = item.col.b;
        offset++;
      }
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
    out.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
    return out;
  }

  function makeWheelPart(x, y, z, r = 0.31, w = 0.19) {
    return {
      geo: new THREE.CylinderGeometry(r, r, w, 10),
      x, y, z, rz: Math.PI / 2, color: 0x161a22,
    };
  }

  function createMotoGeo(variant) {
    const isMaxi = variant === "sm_maxi";
    const isRetro = variant === "sm_retro";
    const isBebek = variant === "sm_bebek";
    const wR = isBebek ? 0.26 : 0.23;
    const len = isMaxi ? 2.02 : 1.88;
    const parts = [
      makeWheelPart(0, wR, len * 0.34, wR, 0.11),
      makeWheelPart(0, wR, -len * 0.34, wR, 0.12),
      { geo: new THREE.BoxGeometry(0.32, 0.34, isMaxi ? 1.18 : 1.02), x: 0, y: 0.56, z: -0.06, color: 0xffffff },
      { geo: new THREE.BoxGeometry(0.28, 0.12, 0.62), x: 0, y: 0.77, z: -0.18, color: 0x1e293b },
      { geo: new THREE.BoxGeometry(isMaxi ? 0.38 : 0.32, isRetro ? 0.50 : 0.48, 0.34), x: 0, y: 0.72, z: 0.36, rx: -0.18, color: 0xffffff },
      { geo: new THREE.BoxGeometry(0.62, 0.06, 0.08), x: 0, y: 0.99, z: 0.32, color: 0x0f172a },
      // Rider + helmet + backpack
      { geo: new THREE.BoxGeometry(0.38, 0.52, 0.25), x: 0, y: 1.08, z: -0.08, rx: isMaxi ? 0.08 : 0.18, color: 0x1f2937 },
      { geo: new THREE.BoxGeometry(0.26, 0.36, 0.12), x: 0, y: 1.06, z: -0.24, rx: 0.15, color: 0x111827 },
      { geo: new THREE.SphereGeometry(0.16, 8, 7), x: 0, y: 1.46, z: -0.02, color: 0x334155 },
      { geo: new THREE.BoxGeometry(0.22, 0.09, 0.08), x: 0, y: 1.47, z: 0.11, color: 0x0f172a },
    ];
    const merged = mergeColoredParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function createCarGeo(variant) {
    const isSuv = variant === "mp_suv";
    const isSedan = variant === "mp_sedan";
    const isBoxy = variant === "mp_boxy";
    const w = isSuv ? 1.84 : isBoxy ? 1.66 : 1.76;
    const L = isSuv ? 4.62 : isBoxy ? 3.98 : isSedan ? 4.48 : 4.44;
    const hBody = isSuv ? 0.78 : isBoxy ? 0.74 : 0.64;
    const hCab = isSedan ? 0.54 : isSuv ? 0.74 : isBoxy ? 0.76 : 0.68;
    const wR = isSuv ? 0.36 : isBoxy ? 0.28 : 0.31;
    const zCab = isSedan ? -0.18 : -0.25;
    const lCab = isSedan ? 2.15 : isBoxy ? 2.86 : 2.74;

    const parts = [
      makeWheelPart(-w * 0.47, wR, L * 0.31, wR, 0.20),
      makeWheelPart(w * 0.47, wR, L * 0.31, wR, 0.20),
      makeWheelPart(-w * 0.47, wR, -L * 0.31, wR, 0.20),
      makeWheelPart(w * 0.47, wR, -L * 0.31, wR, 0.20),
      { geo: new THREE.BoxGeometry(w, hBody, L), x: 0, y: wR + hBody * 0.44, z: 0, color: 0xffffff },
      { geo: new THREE.BoxGeometry(w + 0.03, 0.16, 0.20), x: 0, y: wR + 0.16, z: L * 0.5 - 0.04, color: 0x1e293b },
      { geo: new THREE.BoxGeometry(w + 0.03, 0.16, 0.20), x: 0, y: wR + 0.16, z: -L * 0.5 + 0.04, color: 0x1e293b },
      { geo: new THREE.BoxGeometry(w * 0.88, hCab, lCab), x: 0, y: wR + hBody * 0.86 + hCab * 0.45, z: zCab, color: 0xf8fafc },
      { geo: new THREE.BoxGeometry(w * 0.90, hCab * 0.66, lCab - 0.26), x: 0, y: wR + hBody * 0.86 + hCab * 0.45, z: zCab, color: 0x0f172a },
      // Front/rear glass
      { geo: new THREE.BoxGeometry(w * 0.82, hCab * 0.64, lCab + 0.04), x: 0, y: wR + hBody * 0.86 + hCab * 0.45, z: zCab, color: 0x0f172a },
    ];
    const merged = mergeColoredParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function createAngkotGeo() {
    const w = 1.68, L = 4.24, wR = 0.28;
    const parts = [
      makeWheelPart(-w * 0.47, wR, L * 0.31, wR, 0.18),
      makeWheelPart(w * 0.47, wR, L * 0.31, wR, 0.18),
      makeWheelPart(-w * 0.47, wR, -L * 0.31, wR, 0.18),
      makeWheelPart(w * 0.47, wR, -L * 0.31, wR, 0.18),
      { geo: new THREE.BoxGeometry(w, 0.72, L), x: 0, y: wR + 0.34, z: 0, color: 0x0284c7 },
      { geo: new THREE.BoxGeometry(w + 0.02, 0.14, L - 0.2), x: 0, y: wR + 0.70, z: 0, color: 0xe0f2fe },
      { geo: new THREE.BoxGeometry(w * 0.94, 0.78, L * 0.82), x: 0, y: wR + 1.12, z: -0.14, color: 0x0369a1 },
      { geo: new THREE.BoxGeometry(w * 0.96, 0.52, L * 0.74), x: 0, y: wR + 1.14, z: -0.14, color: 0x0f172a },
      { geo: new THREE.BoxGeometry(0.58, 0.20, 0.26), x: 0, y: wR + 1.62, z: L * 0.22, color: 0xfef08a },
    ];
    const merged = mergeColoredParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function createBiskitaGeo() {
    const w = 2.28, L = 8.60, wR = 0.42;
    const parts = [
      makeWheelPart(-w * 0.46, wR, L * 0.32, wR, 0.26),
      makeWheelPart(w * 0.46, wR, L * 0.32, wR, 0.26),
      makeWheelPart(-w * 0.46, wR, -L * 0.30, wR, 0.26),
      makeWheelPart(w * 0.46, wR, -L * 0.30, wR, 0.26),
      { geo: new THREE.BoxGeometry(w, 1.02, L), x: 0, y: wR + 0.50, z: 0, color: 0xf8fafc },
      { geo: new THREE.BoxGeometry(w + 0.03, 0.24, L + 0.02), x: 0, y: wR + 0.96, z: 0, color: 0x0284c7 },
      { geo: new THREE.BoxGeometry(w, 1.38, L - 0.16), x: 0, y: wR + 1.68, z: -0.02, color: 0xf8fafc },
      { geo: new THREE.BoxGeometry(w + 0.02, 0.86, L - 0.75), x: 0, y: wR + 1.68, z: 0.06, color: 0x0f172a },
      { geo: new THREE.BoxGeometry(w * 0.88, 0.92, 0.14), x: 0, y: wR + 1.72, z: L * 0.49, color: 0x0f172a },
      { geo: new THREE.BoxGeometry(w * 0.62, 0.28, 1.85), x: 0, y: wR + 2.52, z: 0.4, color: 0xe2e8f0 },
      { geo: new THREE.BoxGeometry(1.15, 0.20, 0.10), x: 0, y: wR + 2.22, z: L * 0.495, color: 0x22d3ee },
    ];
    const merged = mergeColoredParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function createTruckGeo(variant) {
    const isBox = variant === "kb_box";
    const w = 2.12, L = isBox ? 6.35 : 6.50, wR = 0.40;
    const parts = [
      makeWheelPart(-w * 0.45, wR, L * 0.33, wR, 0.25),
      makeWheelPart(w * 0.45, wR, L * 0.33, wR, 0.25),
      makeWheelPart(-w * 0.45, wR, -L * 0.28, wR, 0.28),
      makeWheelPart(w * 0.45, wR, -L * 0.28, wR, 0.28),
      { geo: new THREE.BoxGeometry(w * 0.88, 0.32, L - 0.4), x: 0, y: wR + 0.16, z: 0, color: 0x1e293b },
      { geo: new THREE.BoxGeometry(w * 0.90, 1.54, 1.76), x: 0, y: wR + 1.06, z: L * 0.5 - 0.94, color: isBox ? 0xf1f5f9 : 0xfacc15 },
      { geo: new THREE.BoxGeometry(w * 0.84, 0.64, 0.16), x: 0, y: wR + 1.36, z: L * 0.5 - 0.05, color: 0x0f172a },
    ];
    if (isBox) {
      parts.push(
        { geo: new THREE.BoxGeometry(w, 2.02, L - 2.15), x: 0, y: wR + 1.34, z: -0.96, color: 0xe2e8f0 },
        { geo: new THREE.BoxGeometry(w + 0.02, 0.20, L - 2.18), x: 0, y: wR + 2.24, z: -0.96, color: 0x0284c7 }
      );
    } else {
      parts.push(
        { geo: new THREE.BoxGeometry(w, 1.18, L - 2.18), x: 0, y: wR + 0.92, z: -0.98, color: 0x16a34a },
        { geo: new THREE.BoxGeometry(w * 0.90, 0.36, L - 2.38), x: 0, y: wR + 1.36, z: -0.98, color: 0x78350f }
      );
    }
    const merged = mergeColoredParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function buildVariantGeometry(variant) {
    if (variant.startsWith("sm_")) return createMotoGeo(variant);
    if (variant.startsWith("mp_")) return createCarGeo(variant);
    if (variant === "au") return createAngkotGeo();
    if (variant === "bus") return createBiskitaGeo();
    return createTruckGeo(variant);
  }

  /* ------------------------------------------------------------------------
     Pooled 12 Vehicle InstancedMeshes + 5 Light Layer Pools
     ------------------------------------------------------------------------ */
  let POOL = null;

  function initPool(vehicleGroup) {
    if (POOL && POOL.group === vehicleGroup) return POOL;

    const vehTintedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0.18,
    });
    const vehFixedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.44, metalness: 0.15,
    });

    const variants = {};
    for (const vKey of VARIANT_KEYS) {
      const spec = VEHICLE_SPECS[vKey];
      const useTinted = vKey.startsWith("sm_") || vKey.startsWith("mp_");
      const geo = buildVariantGeometry(vKey);
      const im = new THREE.InstancedMesh(geo, useTinted ? vehTintedMat : vehFixedMat, spec.poolCap);
      im.count = 0;
      im.castShadow = true;
      im.receiveShadow = false;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      vehicleGroup.add(im);
      variants[vKey] = { im, count: 0, cap: spec.poolCap };
    }

    // Light Layer Textures (Headlight beam cone)
    const beamCanvas = document.createElement("canvas");
    beamCanvas.width = 64;
    beamCanvas.height = 128;
    const bCtx = beamCanvas.getContext("2d");
    const grad = bCtx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, "rgba(255,248,215,0.68)");
    grad.addColorStop(0.45, "rgba(255,242,190,0.24)");
    grad.addColorStop(1.0, "rgba(255,240,180,0.0)");
    bCtx.fillStyle = grad;
    bCtx.beginPath();
    bCtx.moveTo(22, 128);
    bCtx.lineTo(42, 128);
    bCtx.lineTo(62, 0);
    bCtx.lineTo(2, 0);
    bCtx.closePath();
    bCtx.fill();
    const beamTex = new THREE.CanvasTexture(beamCanvas);

    const lampBoxGeo = new THREE.BoxGeometry(0.18, 0.12, 0.08);
    const beamPlaneGeo = new THREE.PlaneGeometry(2.6, 8.8);
    beamPlaneGeo.rotateX(-Math.PI / 2);
    beamPlaneGeo.translate(0, 0, 4.4);
    const cabinBoxGeo = new THREE.BoxGeometry(1.52, 0.56, 3.0);

    const headSpotMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const headBeamMat = new THREE.MeshBasicMaterial({
      map: beamTex, color: 0xffffff, transparent: true, opacity: 0.42,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const tailBrakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const amberSignalMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    const interiorCabMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7, transparent: true, opacity: 0.72,
    });

    const maxLights = 600;
    const headSpot = new THREE.InstancedMesh(lampBoxGeo, headSpotMat, maxLights);
    const headBeam = new THREE.InstancedMesh(beamPlaneGeo, headBeamMat, 320);
    const tailBrake = new THREE.InstancedMesh(lampBoxGeo, tailBrakeMat, maxLights);
    const amberSignal = new THREE.InstancedMesh(lampBoxGeo, amberSignalMat, maxLights);
    const interiorCab = new THREE.InstancedMesh(cabinBoxGeo, interiorCabMat, 80);

    [headSpot, headBeam, tailBrake, amberSignal, interiorCab].forEach((im) => {
      im.count = 0;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      vehicleGroup.add(im);
    });

    POOL = {
      group: vehicleGroup,
      variants,
      lights: { headSpot, headBeam, tailBrake, amberSignal, interiorCab },
      mats: { headBeamMat, interiorCabMat },
    };
    return POOL;
  }

  /* ------------------------------------------------------------------------
     3D Articulated Pedestrian InstancedMesh Renderer (4 Draw Calls Total)
     ------------------------------------------------------------------------ */
  function createPedestrianInstances(pedestrianGroup, maxPeds = 36) {
    const legGeo = new THREE.BoxGeometry(0.14, 0.78, 0.16);
    legGeo.translate(0, -0.39, 0);
    const armGeo = new THREE.BoxGeometry(0.11, 0.50, 0.12);
    armGeo.translate(0, -0.22, 0);
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.58, 0.24);
    const headGeo = new THREE.SphereGeometry(0.15, 7, 6);

    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.7 });

    const instTorso = new THREE.InstancedMesh(torsoGeo, shirtMat, maxPeds);
    const instHead = new THREE.InstancedMesh(headGeo, skinMat, maxPeds);
    const instLegs = new THREE.InstancedMesh(legGeo, pantsMat, maxPeds * 2);
    const instArms = new THREE.InstancedMesh(armGeo, shirtMat, maxPeds * 2);
    [instTorso, instHead, instLegs, instArms].forEach((im) => {
      im.count = 0;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      pedestrianGroup.add(im);
    });
    const palette = [0x0284c7, 0xea580c, 0x16a34a, 0x9333ea, 0xe11d48, 0xf59e0b].map((c) => new THREE.Color(c));
    return { instTorso, instHead, instLegs, instArms, palette };
  }

  /* ------------------------------------------------------------------------
     Zero-Allocation Polyline Sampling & KAJIAN_2 LHT Route Builders
     ------------------------------------------------------------------------ */
  function sliceHelper(helper, sStart, sEnd, step = 10) {
    const arr = [];
    if (sStart <= sEnd) {
      for (let s = sStart; s < sEnd; s += step) arr.push(helper.sampleAtS(s).pos.clone());
      arr.push(helper.sampleAtS(sEnd).pos.clone());
    } else {
      for (let s = sStart; s > sEnd; s -= step) arr.push(helper.sampleAtS(s).pos.clone());
      arr.push(helper.sampleAtS(sEnd).pos.clone());
    }
    return arr;
  }

  function offsetPointsLeft(pts, latOffset) {
    if (!pts || !pts.length) return [];
    return pts.map((p, idx, arr) => {
      const pPrev = arr[Math.max(0, idx - 1)];
      const pNext = arr[Math.min(arr.length - 1, idx + 1)];
      const dx = pNext.x - pPrev.x;
      const dz = pNext.z - pPrev.z;
      const hLen = Math.hypot(dx, dz);
      if (hLen < 1e-5) return p.clone();
      const leftX = dz / hLen;
      const leftZ = -dx / hLen;
      return new THREE.Vector3(p.x + leftX * latOffset, p.y, p.z + leftZ * latOffset);
    });
  }

  function buildOffsetPolyline3D(pts3D, latOffset = 0, sampleStep = 2.4) {
    const curve = new THREE.CatmullRomCurve3(pts3D, false, "centripetal", 0.35);
    const len = Math.max(1, curve.getLength());
    const n = Math.max(30, Math.round(len / sampleStep));
    const dense = curve.getPoints(n);
    const out = latOffset === 0 ? dense : offsetPointsLeft(dense, latOffset);

    const cum = [0];
    for (let i = 1; i < out.length; i++) {
      cum.push(cum[i - 1] + out[i].distanceTo(out[i - 1]));
    }
    return { pts: out, cum, totalLen: cum[cum.length - 1] };
  }

  function sampleRouteInto(poly, s, lateralLeftShift, outPos, outDir) {
    const cl = Math.max(0, Math.min(poly.totalLen, s));
    const cum = poly.cum;
    let lo = 0, hi = cum.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= cl) lo = mid;
      else hi = mid - 1;
    }
    const segLen = Math.max(0.001, cum[lo + 1] - cum[lo]);
    const t = (cl - cum[lo]) / segLen;
    const pA = poly.pts[lo];
    const pB = poly.pts[lo + 1];
    outPos.set(
      pA.x + (pB.x - pA.x) * t,
      pA.y + (pB.y - pA.y) * t,
      pA.z + (pB.z - pA.z) * t
    );
    let dx = pB.x - pA.x;
    let dy = pB.y - pA.y;
    let dz = pB.z - pA.z;
    const dLen = Math.hypot(dx, dy, dz) || 1;
    dx /= dLen; dy /= dLen; dz /= dLen;
    outDir.set(dx, dy, dz);

    if (lateralLeftShift !== 0) {
      const hLen = Math.hypot(dx, dz) || 1;
      const hx = dx / hLen;
      const hz = dz / hLen;
      outPos.x += hz * lateralLeftShift;
      outPos.z += -hx * lateralLeftShift;
    }
  }

  function findClosestS(poly, targetVec3) {
    let bestS = 0, bestD = 1e9;
    const p = new THREE.Vector3();
    const d = new THREE.Vector3();
    for (let s = 0; s <= poly.totalLen; s += 1.5) {
      sampleRouteInto(poly, s, 0, p, d);
      const dist = Math.hypot(p.x - targetVec3.x, p.z - targetVec3.z);
      if (dist < bestD) { bestD = dist; bestS = s; }
    }
    return bestS;
  }

  function samplePointOffsetLeft(helper, s, latLeft) {
    const smp = helper.sampleAtS(Math.max(0, Math.min(helper.totalLen, s)));
    const leftX = smp.dir.z;
    const leftZ = -smp.dir.x;
    return new THREE.Vector3(smp.pos.x + leftX * latLeft, smp.pos.y, smp.pos.z + leftZ * latLeft);
  }

  function buildCorridorRoutes(worldRefs) {
    const toleH = worldRefs.toleHelper;
    const ksuH = worldRefs.ksuHelper;
    const rsH = worldRefs.rsHelper;
    const sKsu = worldRefs.sKsuOnTole;
    const sRs = worldRefs.sRsOnTole;
    const sYogya = worldRefs.sYogyaOnTole;

    // 1. TOLE_EB (West -> East, LHT North side +2.15m)
    const polyEb = buildOffsetPolyline3D(sliceHelper(toleH, 0, toleH.totalLen, 10), 2.15);
    const ebStopKsu = findClosestS(polyEb, samplePointOffsetLeft(toleH, sKsu - 18.0, 2.15));
    const ebStopPelican = findClosestS(polyEb, samplePointOffsetLeft(toleH, sYogya - 11.5, 2.15));
    const ebStopRs = findClosestS(polyEb, samplePointOffsetLeft(toleH, sRs - 17.5, 2.15));

    // 2. TOLE_WB (East -> West, LHT South side = -2.15m on toleH = +2.15m on reversed slice)
    const polyWb = buildOffsetPolyline3D(sliceHelper(toleH, toleH.totalLen, 0, 10), 2.15);
    const wbStopRs = findClosestS(polyWb, samplePointOffsetLeft(toleH, sRs + 17.5, -2.15));
    const wbStopPelican = findClosestS(polyWb, samplePointOffsetLeft(toleH, sYogya + 11.5, -2.15));
    const wbStopKsu = findClosestS(polyWb, samplePointOffsetLeft(toleH, sKsu + 18.0, -2.15));

    // 3. KSU_TO_EB (South Parung Serab -> Tole Eastbound)
    const ksuToEbPts = [
      ...offsetPointsLeft(sliceHelper(ksuH, 0, ksuH.totalLen - 16, 10), 1.65),
      ...offsetPointsLeft(sliceHelper(toleH, sKsu + 14, toleH.totalLen, 10), 2.15),
    ];
    const polyKsuEb = buildOffsetPolyline3D(ksuToEbPts, 0);
    const ksuEbStop = findClosestS(polyKsuEb, samplePointOffsetLeft(ksuH, ksuH.totalLen - 17.0, 1.65));
    const ksuEbStopPelican = findClosestS(polyKsuEb, samplePointOffsetLeft(toleH, sYogya - 11.5, 2.15));
    const ksuEbStopRs = findClosestS(polyKsuEb, samplePointOffsetLeft(toleH, sRs - 17.5, 2.15));

    // 4. KSU_TO_WB (South Parung Serab -> Tole Westbound, left turn)
    const ksuToWbPts = [
      ...offsetPointsLeft(sliceHelper(ksuH, 0, ksuH.totalLen - 16, 10), 1.65),
      ...offsetPointsLeft(sliceHelper(toleH, sKsu - 14, 0, 10), 2.15),
    ];
    const polyKsuWb = buildOffsetPolyline3D(ksuToWbPts, 0);
    const ksuWbStop = findClosestS(polyKsuWb, samplePointOffsetLeft(ksuH, ksuH.totalLen - 17.0, 1.65));

    // 5. RS_TO_WB (South Raden Saleh -> Tole Westbound, left turn)
    const rsToWbPts = [
      ...offsetPointsLeft(sliceHelper(rsH, 0, rsH.totalLen - 15, 10), 1.45),
      ...offsetPointsLeft(sliceHelper(toleH, sRs - 14, 0, 10), 2.15),
    ];
    const polyRsWb = buildOffsetPolyline3D(rsToWbPts, 0);
    const rsWbStop = findClosestS(polyRsWb, samplePointOffsetLeft(rsH, rsH.totalLen - 16.0, 1.45));
    const rsWbStopPelican = findClosestS(polyRsWb, samplePointOffsetLeft(toleH, sYogya + 11.5, -2.15));
    const rsWbStopKsu = findClosestS(polyRsWb, samplePointOffsetLeft(toleH, sKsu + 18.0, -2.15));

    // 6. RS_TO_EB (South Raden Saleh -> Tole Eastbound, right turn)
    const rsToEbPts = [
      ...offsetPointsLeft(sliceHelper(rsH, 0, rsH.totalLen - 15, 10), 1.45),
      ...offsetPointsLeft(sliceHelper(toleH, sRs + 14, toleH.totalLen, 10), 2.15),
    ];
    const polyRsEb = buildOffsetPolyline3D(rsToEbPts, 0);
    const rsEbStop = findClosestS(polyRsEb, samplePointOffsetLeft(rsH, rsH.totalLen - 16.0, 1.45));

    return [
      {
        id: "TOLE_EB", isMajor: true, rateShare: 0.34, maxVeh: 38, poly: polyEb, turnDir: 0, turnSMin: -1, turnSMax: -1,
        stops: [
          { s: ebStopKsu, sSm: ebStopKsu + 3.0, node: "ksu", leg: "main", pelicanOnly: false, juncExit: ebStopKsu + 28 },
          { s: ebStopPelican, sSm: ebStopPelican + 1.5, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: ebStopPelican + 10 },
          { s: ebStopRs, sSm: ebStopRs + 3.0, node: "rs", leg: "main", pelicanOnly: false, juncExit: ebStopRs + 28 },
        ],
        juncBoxes: [[ebStopKsu + 1, ebStopKsu + 28], [ebStopRs + 1, ebStopRs + 28]],
        queueKey: { ksu: [ebStopKsu - 125, ebStopKsu + 2], link: [ebStopRs - 195, ebStopRs + 2] },
      },
      {
        id: "TOLE_WB", isMajor: true, rateShare: 0.32, maxVeh: 36, poly: polyWb, turnDir: 0, turnSMin: -1, turnSMax: -1,
        stops: [
          { s: wbStopRs, sSm: wbStopRs + 3.0, node: "rs", leg: "main", pelicanOnly: false, juncExit: wbStopRs + 28 },
          { s: wbStopPelican, sSm: wbStopPelican + 1.5, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: wbStopPelican + 10 },
          { s: wbStopKsu, sSm: wbStopKsu + 3.0, node: "ksu", leg: "main", pelicanOnly: false, juncExit: wbStopKsu + 28 },
        ],
        juncBoxes: [[wbStopRs + 1, wbStopRs + 28], [wbStopKsu + 1, wbStopKsu + 28]],
        queueKey: { rs: [wbStopRs - 125, wbStopRs + 2] },
      },
      {
        id: "KSU_TO_EB", isMajor: false, rateShare: 0.10, maxVeh: 20, poly: polyKsuEb,
        turnDir: 1, turnSMin: Math.max(0, ksuEbStop - 22), turnSMax: ksuEbStop + 36,
        stops: [
          { s: ksuEbStop, sSm: ksuEbStop + 2.5, node: "ksu", leg: "minor", pelicanOnly: false, yieldUnsig: true, juncExit: ksuEbStop + 28 },
          { s: ksuEbStopPelican, sSm: ksuEbStopPelican + 1.5, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: ksuEbStopPelican + 10 },
          { s: ksuEbStopRs, sSm: ksuEbStopRs + 3.0, node: "rs", leg: "main", pelicanOnly: false, juncExit: ksuEbStopRs + 28 },
        ],
        juncBoxes: [[ksuEbStop + 1, ksuEbStop + 28], [ksuEbStopRs + 1, ksuEbStopRs + 28]],
        queueKey: { ksuSouth: [ksuEbStop - 105, ksuEbStop + 2], link: [ksuEbStopRs - 195, ksuEbStopRs + 2] },
      },
      {
        id: "KSU_TO_WB", isMajor: false, rateShare: 0.08, maxVeh: 18, poly: polyKsuWb,
        turnDir: -1, turnSMin: Math.max(0, ksuWbStop - 22), turnSMax: ksuWbStop + 32,
        stops: [
          { s: ksuWbStop, sSm: ksuWbStop + 2.5, node: "ksu", leg: "minor", pelicanOnly: false, yieldUnsig: true, juncExit: ksuWbStop + 26 },
        ],
        juncBoxes: [[ksuWbStop + 1, ksuWbStop + 26]],
        queueKey: { ksuSouth: [ksuWbStop - 105, ksuWbStop + 2] },
      },
      {
        id: "RS_TO_WB", isMajor: false, rateShare: 0.09, maxVeh: 18, poly: polyRsWb,
        turnDir: -1, turnSMin: Math.max(0, rsWbStop - 22), turnSMax: rsWbStop + 32,
        stops: [
          { s: rsWbStop, sSm: rsWbStop + 2.5, node: "rs", leg: "minor", pelicanOnly: false, yieldUnsig: true, juncExit: rsWbStop + 26 },
          { s: rsWbStopPelican, sSm: rsWbStopPelican + 1.5, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: rsWbStopPelican + 10 },
          { s: rsWbStopKsu, sSm: rsWbStopKsu + 3.0, node: "ksu", leg: "main", pelicanOnly: false, juncExit: rsWbStopKsu + 28 },
        ],
        juncBoxes: [[rsWbStop + 1, rsWbStop + 26], [rsWbStopKsu + 1, rsWbStopKsu + 28]],
        queueKey: { rsSouth: [rsWbStop - 100, rsWbStop + 2] },
      },
      {
        id: "RS_TO_EB", isMajor: false, rateShare: 0.07, maxVeh: 16, poly: polyRsEb,
        turnDir: 1, turnSMin: Math.max(0, rsEbStop - 22), turnSMax: rsEbStop + 32,
        stops: [
          { s: rsEbStop, sSm: rsEbStop + 2.5, node: "rs", leg: "minor", pelicanOnly: false, yieldUnsig: true, juncExit: rsEbStop + 26 },
        ],
        juncBoxes: [[rsEbStop + 1, rsEbStop + 26]],
        queueKey: { rsSouth: [rsEbStop - 100, rsEbStop + 2] },
      },
    ];
  }

  /* ------------------------------------------------------------------------
     2-Intersection Green Wave APILL + Midblock Pelican Phase Engine (KAJIAN_2)
     ------------------------------------------------------------------------ */
  function computePhaseDurations(cfgOrCycle, greenMainArg, pelicanArg, scenarioArg) {
    let cycleRaw, gMainRaw, pedRaw, sc;
    if (cfgOrCycle && typeof cfgOrCycle === "object") {
      cycleRaw = cfgOrCycle.cycleLen;
      gMainRaw = cfgOrCycle.greenMain ?? cfgOrCycle.greenNorth;
      sc = cfgOrCycle.scenario || "alt2";
      pedRaw = cfgOrCycle.pelicanSec ?? ((sc === "alt2" || sc === "alt3") ? 5 : 0);
    } else {
      cycleRaw = cfgOrCycle;
      gMainRaw = greenMainArg;
      sc = scenarioArg || "alt2";
      pedRaw = pelicanArg ?? ((sc === "alt2" || sc === "alt3") ? 5 : 0);
    }

    const amber = 3;
    const allRed = 2;
    const lost = 2 * (amber + allRed);
    const pedProtect = Math.max(0, Math.min(10, Math.round(Number(pedRaw ?? 0))));
    const cycleLen = Math.max(60, Math.min(120, Math.round(Number(cycleRaw || 80))));
    const minGreenMinor = 14;
    const minGreenMain = 24;
    const availGreen = Math.max(minGreenMain + minGreenMinor, cycleLen - lost - pedProtect);
    const maxGreenMain = Math.max(minGreenMain, availGreen - minGreenMinor);
    const gMain = Math.max(minGreenMain, Math.min(maxGreenMain, Math.round(Number(gMainRaw || 42))));
    const gMinor = Math.max(minGreenMinor, availGreen - gMain);

    const ssotSig = window.SIM3D.SSOT?.getScenarioSignalDesign?.(sc) || window.SIM3D.SSOT?.getAlt2SignalDesign?.();
    const offsetSec = Number(ssotSig?.offset_ksu_to_rs_s ?? 22);

    return {
      cycleLen,
      gMain,
      gMinor,
      amber,
      allRed,
      lost,
      pedProtect,
      offsetSec,
      minGreenMain,
      maxGreenMain,
      minGreenMinor,
    };
  }

  function evalSignalState(simTime, cfg, node, leg) {
    const p = computePhaseDurations(cfg);
    if (node === "pelican" || leg === "midblock") {
      const mC = 46;
      const mt = ((simTime % mC) + mC) % mC;
      if (mt < 32) return { state: "GREEN", rem: Math.ceil(32 - mt), pedActive: false, pedRem: 0 };
      if (mt < 35) return { state: "AMBER", rem: Math.ceil(35 - mt), pedActive: false, pedRem: 0 };
      if (mt < 36) return { state: "RED", rem: Math.ceil(mC - mt), pedActive: false, pedRem: 0 };
      const midPedOn = mt >= 36.2 && mt < 44.5;
      return { state: "RED", rem: Math.ceil(mC - mt), pedActive: midPedOn, pedRem: midPedOn ? Math.max(0, 44.5 - mt) : 0 };
    }

    const apillOn = cfg && (cfg.scenario === "alt2" || cfg.scenario === "alt3");
    if (!apillOn) {
      return { state: "OFF", rem: 0, pedActive: false, pedRem: 0 };
    }

    const C = p.cycleLen;
    const shift = node === "rs" ? -p.offsetSec : 0;
    const t = (((simTime + shift) % C) + C) % C;

    const f1End = p.gMain;
    const f1Amb = f1End + p.amber;
    const f1Clr = f1Amb + p.allRed;
    const f2End = f1Clr + p.gMinor;
    const f2Amb = f2End + p.amber;
    const f2Clr = f2Amb + p.allRed;
    const pedActive = p.pedProtect > 0 && t >= f2Clr;
    const pedRem = pedActive ? Math.max(0, C - t) : 0;

    if (leg === "main") {
      if (t < f1End) return { state: "GREEN", rem: Math.ceil(f1End - t), pedActive: false, pedRem: 0 };
      if (t < f1Amb) return { state: "AMBER", rem: Math.ceil(f1Amb - t), pedActive: false, pedRem: 0 };
      return { state: "RED", rem: Math.ceil(C - t), pedActive, pedRem };
    }

    if (t >= f1Clr && t < f2End) return { state: "GREEN", rem: Math.ceil(f2End - t), pedActive: false, pedRem: 0 };
    if (t >= f2End && t < f2Amb) return { state: "AMBER", rem: Math.ceil(f2Amb - t), pedActive: false, pedRem: 0 };
    const rem = t < f1Clr ? f1Clr - t : C - t + f1Clr;
    return { state: "RED", rem: Math.ceil(rem), pedActive, pedRem };
  }

  /* ------------------------------------------------------------------------
     2D Spatial Hash Grid (Zero Allocation per Frame)
     ------------------------------------------------------------------------ */
  const GRID_CELL = 16.0;
  const GRID_MIN_X = -560;
  const GRID_MIN_Z = -460;
  const GRID_COLS = Math.ceil(1120 / GRID_CELL);
  const GRID_ROWS = Math.ceil(920 / GRID_CELL);
  const gridHeads = new Int32Array(GRID_COLS * GRID_ROWS);
  const gridNext = new Int32Array(1024);

  function rebuildSpatialGrid(vehicles) {
    gridHeads.fill(-1);
    const maxN = Math.min(vehicles.length, gridNext.length);
    for (let i = 0; i < maxN; i++) {
      const v = vehicles[i];
      if (!v.visible) continue;
      const cx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((v._pos.x - GRID_MIN_X) / GRID_CELL)));
      const cz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((v._pos.z - GRID_MIN_Z) / GRID_CELL)));
      const cell = cz * GRID_COLS + cx;
      gridNext[i] = gridHeads[cell];
      gridHeads[cell] = i;
    }
  }

  /* ------------------------------------------------------------------------
     Main Simulation Engine Factory
     ------------------------------------------------------------------------ */
  function createEngine(vehicleGroup, worldRefs) {
    const pool = initPool(vehicleGroup);
    const pedInst = createPedestrianInstances(worldRefs.pedestrianGroup, 36);
    const routes = buildCorridorRoutes(worldRefs);
    const routeById = {};
    routes.forEach((r) => { routeById[r.id] = r; });

    const SM_KEYS = ["sm_compact", "sm_maxi", "sm_retro", "sm_bebek"];
    const MP_KEYS = ["mp_mpv", "mp_suv", "mp_sedan", "mp_boxy"];
    const KB_KEYS = ["kb_box", "kb_bak"];
    const SM_COLORS = [0x1e293b, 0x0f172a, 0xdc2626, 0x2563eb, 0xf8fafc, 0x475569, 0x059669];
    const MP_COLORS = [0xe2e8f0, 0x1e293b, 0x94a3b8, 0x334155, 0xb91c1c, 0x0369a1, 0xf8fafc];

    const state = {
      simTime: 0,
      dynamicHour: 17.0,
      vehicles: [],
      pedestrians: [],
      nextVehId: 1,
      throughputCount: 0,
      vehCollisions: 0,
      redViolations: 0,
      pedVehicleCollisions: 0,
      lastSpawn: {},
      variantCounts: { SM: 0, MP: 0, AU: 0, BUS: 0, KB: 0 },
      perVariantCounts: {},
      lightMetrics: { headSpot: 0, headBeam: 0, tailBrake: 0, amberSignal: 0, interiorCab: 0 },
      queueByCorridor: { ksuEb: 0, ksuSouth: 0, linkEb: 0, rsWb: 0, rsSouth: 0 },
    };

    const _pos = new THREE.Vector3();
    const _dir = new THREE.Vector3();
    const _pedPos = new THREE.Vector3();
    const _pedNextPos = new THREE.Vector3();
    const _dummy = new THREE.Object3D();
    const _tmpCol = new THREE.Color();
    const _brakeHiCol = new THREE.Color(0xff2020);
    const _brakeLoCol = new THREE.Color(0x6e1010);

    function pickVariantKey() {
      const comp = window.SIM3D.SSOT?.getComposition?.() || { sm: 0.54, mp: 0.36, au: 0.06, bus: 0.003, kb: 0.037 };
      const r = Math.random();
      const cSm = Number(comp.sm ?? comp.SM ?? 0.54);
      const cMp = cSm + Number(comp.mp ?? comp.MP ?? 0.36);
      const cAu = cMp + Number(comp.au ?? comp.AU ?? 0.06);
      const cBus = cAu + Number(comp.bus ?? comp.BUS ?? 0.003);
      if (r < cSm) return SM_KEYS[Math.floor(Math.random() * SM_KEYS.length)];
      if (r < cMp) return MP_KEYS[Math.floor(Math.random() * MP_KEYS.length)];
      if (r < cAu) return "au";
      if (r < cBus) return "bus";
      return KB_KEYS[Math.floor(Math.random() * KB_KEYS.length)];
    }

    const _tmpSpawnPos = new THREE.Vector3();
    const _tmpSpawnDir = new THREE.Vector3();

    function createVehicleData(route, variantKey, speedScale = 1.0, startS = 0) {
      const spec = VEHICLE_SPECS[variantKey] || VEHICLE_SPECS.mp_mpv;
      let tintHex = 0xffffff;
      if (variantKey.startsWith("sm_")) tintHex = SM_COLORS[Math.floor(Math.random() * SM_COLORS.length)];
      else if (variantKey.startsWith("mp_")) tintHex = MP_COLORS[Math.floor(Math.random() * MP_COLORS.length)];

      const maxV = spec.maxV * speedScale * (0.92 + Math.random() * 0.16);
      const laneJitter = variantKey.startsWith("sm_") ? (Math.random() - 0.5) * 1.15 : (Math.random() - 0.5) * 0.26;
      const v = {
        id: state.nextVehId++,
        route,
        variant: variantKey,
        spec,
        group: spec.group,
        len: spec.len,
        wid: spec.wid,
        s: startS,
        v: maxV * 0.65,
        maxV,
        acc: spec.acc,
        dec: spec.dec,
        laneLat: laneJitter,
        tintColor: new THREE.Color(tintHex),
        visible: true,
        braking: false,
        stoppedAtRed: false,
        inJuncWarned: false,
        waitSec: 0,
        _pos: new THREE.Vector3(),
        _dir: new THREE.Vector3(),
        _yaw: 0,
      };
      sampleRouteInto(route.poly, v.s, v.laneLat, v._pos, v._dir);
      v._yaw = Math.atan2(v._dir.x, v._dir.z);
      return v;
    }

    function syncPedestrians(cfg, wRefs) {
      const zmList = wRefs.zebraMeta || [];
      const crossingsOn = cfg && (cfg.scenario === "alt2" || cfg.scenario === "alt3");
      if (!crossingsOn || !zmList.length) {
        state.pedestrians = [];
        pedInst.instTorso.count = 0;
        pedInst.instHead.count = 0;
        pedInst.instLegs.count = 0;
        pedInst.instArms.count = 0;
        return;
      }
      if (state.pedestrians.length > 0) return;

      const list = [];
      let colorCursor = 0;
      for (let zIdx = 0; zIdx < zmList.length; zIdx++) {
        const zm = zmList[zIdx];
        const perCross = zm.isPelicanMidblock ? 6 : 3;
        for (let k = 0; k < perCross; k++) {
          const fromStart = k % 2 === 0;
          list.push({
            zm,
            zebraId: zm.id,
            u: fromStart ? 0.0 : 1.0,
            dirSign: fromStart ? 1 : -1,
            laneShift: (Math.random() - 0.5) * 1.35,
            speedMs: 1.25 + Math.random() * 0.35,
            crossing: false,
            waitTimer: Math.random() * 1.6,
            staggerDelay: 0.4 + k * 0.45,
            walkPhase: Math.random() * 6.28,
            colorIdx: colorCursor++ % pedInst.palette.length,
            onAsphalt: false,
            pos: new THREE.Vector3().copy(fromStart ? zm.pA : zm.pB),
          });
        }
      }
      state.pedestrians = list;
    }

    function getZebraPedGreenWindow(zebraId, cfg) {
      if (zebraId === "zebra_yogya_pelican") {
        const sPel = evalSignalState(state.simTime, cfg, "pelican", "midblock");
        return { green: sPel.pedActive, rem: sPel.pedRem };
      }
      const isKsu = zebraId.includes("_ksu_");
      const node = isKsu ? "ksu" : "rs";
      const sMain = evalSignalState(state.simTime, cfg, node, "main");
      const sMinor = evalSignalState(state.simTime, cfg, node, "minor");
      if (sMain.pedActive) return { green: true, rem: sMain.pedRem };
      if (zebraId.endsWith("_south")) {
        const safe = sMinor.state === "RED" && sMain.state === "GREEN" && sMain.rem >= 6;
        return { green: safe, rem: safe ? Math.min(sMinor.rem, sMain.rem) : 0 };
      }
      const safe = sMain.state === "RED" && sMinor.state === "RED";
      return { green: safe, rem: safe ? Math.min(sMain.rem, sMinor.rem) : 0 };
    }

    function isZebraClearOfVehicles(zm) {
      for (let i = 0; i < state.vehicles.length; i++) {
        const v = state.vehicles[i];
        if (!v.visible) continue;
        const dx = v._pos.x - zm.center.x;
        const dz = v._pos.z - zm.center.z;
        const alongD = Math.abs(dx * zm.along.x + dz * zm.along.z);
        const perpD = Math.abs(dx * zm.dir.x + dz * zm.dir.z);
        const onStripes = perpD < (v.len * 0.5 + 1.6);
        if (alongD < zm.halfWidth + 4.8 && (onStripes || (v.v > 0.7 && perpD < 14.5))) return false;
      }
      return true;
    }

    function wouldPedStepHitVehicle(ped, nextU) {
      _pedNextPos.lerpVectors(ped.zm.pA, ped.zm.pB, nextU);
      _pedNextPos.addScaledVector(ped.zm.dir, ped.laneShift);
      const curX = ped.pos.x, curZ = ped.pos.z;
      for (let i = 0; i < state.vehicles.length; i++) {
        const v = state.vehicles[i];
        if (!v.visible || v.v <= 0.35) continue;
        const safeR = Math.max(3.8, v.len * 0.5 + 1.6);
        const ndx = _pedNextPos.x - v._pos.x;
        const ndz = _pedNextPos.z - v._pos.z;
        const nDistSq = ndx * ndx + ndz * ndz;
        if (nDistSq < safeR * safeR) {
          const cdx = curX - v._pos.x;
          const cdz = curZ - v._pos.z;
          if (nDistSq <= cdx * cdx + cdz * cdz + 0.05) return true;
        }
      }
      return false;
    }

    function isInsideJunctionBox(veh) {
      const boxes = veh.route.juncBoxes || [];
      for (let b = 0; b < boxes.length; b++) {
        if (veh.s >= boxes[b][0] && veh.s <= boxes[b][1]) return true;
      }
      return false;
    }

    function isNodeBusyWithMajorTraffic(nodeId) {
      const targetPos = nodeId === "ksu" ? worldRefs.ksuXY : worldRefs.rsXY;
      for (let i = 0; i < state.vehicles.length; i++) {
        const other = state.vehicles[i];
        if (!other.visible || !other.route.isMajor) continue;
        const dx = targetPos[0] - other._pos.x;
        const dz = -targetPos[1] - other._pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 24.0) {
          // Check if heading toward node or inside node
          const dot = (dx * other._dir.x + dz * other._dir.z) / Math.max(0.01, dist);
          if (dot > 0.35 || dist < 13.5) return true;
        }
      }
      return false;
    }

    function canCrossZebraSafely(veh, stopS) {
      const zmList = worldRefs.zebraMeta || [];
      for (let z = 0; z < zmList.length; z++) {
        const zm = zmList[z];
        const dx = zm.center.x - veh._pos.x;
        const dz = zm.center.z - veh._pos.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > 36 * 36) continue;
        const fwd = dx * veh._dir.x + dz * veh._dir.z;
        if (fwd < -2.0 || fwd > 26.0) continue;
        const lat = Math.abs(dx * (-veh._dir.z) + dz * veh._dir.x);
        if (lat > 7.5) continue;
        // Any pedestrian currently crossing on asphalt?
        for (let p = 0; p < state.pedestrians.length; p++) {
          const ped = state.pedestrians[p];
          if (ped.zebraId === zm.id && ped.onAsphalt) return false;
        }
      }
      return true;
    }

    function computeDesiredSpeedAndStop(veh, cfg, envFactor, hazardZones) {
      const sc = cfg.scenario || "alt2";
      let maxAllowedV = veh.maxV * envFactor;

      // Localized flood / puddle slowdown (GEN_01 & GEN_02)
      if (hazardZones && hazardZones.length) {
        for (let i = 0; i < hazardZones.length; i++) {
          const hz = hazardZones[i];
          const dx = veh._pos.x - hz.x;
          const dz = veh._pos.z - (-hz.y);
          const distSq = dx * dx + dz * dz;
          if (distSq < hz.rSq) {
            maxAllowedV *= hz.speedMul;
            veh.inJuncWarned = true;
            break;
          }
        }
      }

      let targetV = maxAllowedV;
      let mustBrake = false;
      let hardStop = false;
      const apillActive = sc === "alt2" || sc === "alt3";
      const ksuBusy = !apillActive ? isNodeBusyWithMajorTraffic("ksu") : false;
      const rsBusy = !apillActive ? isNodeBusyWithMajorTraffic("rs") : false;

      // 1. Check signalized & unsignalized stop lines
      const stops = veh.route.stops || [];
      for (let i = 0; i < stops.length; i++) {
        const st = stops[i];
        if (st.pelicanOnly && !apillActive) continue;
        const effectiveStopS = (apillActive && !st.pelicanOnly && veh.group === "SM") ? st.sSm : st.s;
        const distToStop = effectiveStopS - veh.len * 0.5 - veh.s;
        if (distToStop < -0.6 || distToStop > 58) continue;

        let shouldStop = false;
        if (apillActive) {
          const sig = evalSignalState(state.simTime, cfg, st.node, st.leg);
          if (sig.state === "RED") shouldStop = true;
          else if (sig.state === "AMBER" && distToStop > 2.2) shouldStop = true;
          else if (sig.state === "GREEN" && !canCrossZebraSafely(veh, effectiveStopS)) shouldStop = true;
        } else if (st.yieldUnsig) {
          const nodeBusy = st.node === "ksu" ? ksuBusy : rsBusy;
          if (nodeBusy && distToStop < 24) shouldStop = true;
          else if (distToStop > 0.5 && distToStop < 11.0 && veh.v > 4.2) {
            targetV = Math.min(targetV, 3.8);
          }
        }

        if (shouldStop) {
          if (distToStop <= 0.85) {
            targetV = 0;
            mustBrake = true;
            hardStop = true;
          } else {
            const safeApproach = Math.sqrt(Math.max(0, 2 * veh.dec * Math.max(0.1, distToStop - 0.55)));
            if (safeApproach < targetV) {
              targetV = safeApproach;
              if (distToStop < 24) mustBrake = true;
            }
          }
        }
      }

      // 2. Check active pedestrians directly ahead on zebra crossings
      if (state.pedestrians.length > 0 && canCrossZebraSafely(veh, veh.s) === false) {
        targetV = Math.min(targetV, 1.5);
        mustBrake = true;
      }

      // 3. Same-route leader headway + lateral corridor proximity
      for (let i = 0; i < state.vehicles.length; i++) {
        const other = state.vehicles[i];
        if (other === veh || !other.visible) continue;
        if (other.route === veh.route && other.s > veh.s) {
          const latDiff = Math.abs(other.laneLat - veh.laneLat);
          if (latDiff > (veh.wid + other.wid) * 0.52) continue;
          const gap = (other.s - other.len * 0.5) - (veh.s + veh.len * 0.5);
          const safeGap = 1.65 + (veh.v * 0.95);
          if (gap < safeGap + 24) {
            if (gap <= 1.25) {
              targetV = 0;
              mustBrake = true;
              hardStop = true;
            } else {
              const kinV = Math.sqrt(Math.max(0, 2 * veh.dec * Math.max(0.05, gap - 1.2)));
              const followV = Math.min(Math.max(0, (gap - 1.35) / 1.05), kinV);
              if (followV < targetV) {
                targetV = followV;
                if (followV < veh.v - 0.3) mustBrake = true;
              }
            }
          }
        }
      }

      // 4. Spatial Hash Grid 2D Cross-Route Antisymmetric OBB Conflict Avoidance
      const cx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((veh._pos.x - GRID_MIN_X) / GRID_CELL)));
      const cz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((veh._pos.z - GRID_MIN_Z) / GRID_CELL)));
      const egoInsideJunc = isInsideJunctionBox(veh);
      const fwdX = veh._dir.x, fwdZ = veh._dir.z;
      const rightX = -fwdZ, rightZ = fwdX;

      for (let dz = -2; dz <= 2; dz++) {
        const rz = cz + dz;
        if (rz < 0 || rz >= GRID_ROWS) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const rx = cx + dx;
          if (rx < 0 || rx >= GRID_COLS) continue;
          let idx = gridHeads[rz * GRID_COLS + rx];
          while (idx !== -1) {
            const other = state.vehicles[idx];
            idx = gridNext[idx];
            if (!other || other === veh || !other.visible || other.route === veh.route) continue;

            const rxM = other._pos.x - veh._pos.x;
            const rzM = other._pos.z - veh._pos.z;
            const distSq = rxM * rxM + rzM * rzM;
            const maxReach = (veh.len + other.len) * 0.5 + 26.0;
            if (distSq > maxReach * maxReach) continue;

            const projFwd = rxM * fwdX + rzM * fwdZ;
            const projRight = Math.abs(rxM * rightX + rzM * rightZ);
            const oFx = other._dir.x, oFz = other._dir.z;
            const oRx = -oFz, oRz = oFx;
            const otherHalfProjRight = Math.abs(oFx * rightX + oFz * rightZ) * (other.len * 0.5) + Math.abs(oRx * rightX + oRz * rightZ) * (other.wid * 0.5);
            const otherHalfProjFwd = Math.abs(oFx * fwdX + oFz * fwdZ) * (other.len * 0.5) + Math.abs(oRx * fwdX + oRz * fwdZ) * (other.wid * 0.5);
            const safeRightLimit = (veh.wid * 0.5) + otherHalfProjRight + 1.05;
            if (projFwd <= 0.05 || projRight > safeRightLimit) continue;

            const safeLong = (veh.len * 0.5) + otherHalfProjFwd + 2.45;
            const gapLong = projFwd - safeLong;
            if (gapLong > 24.0) continue;

            // Relative alignment: strictly opposite lanes skip only if laterally separated
            const dotHeading = fwdX * oFx + fwdZ * oFz;
            if (dotHeading < -0.78 && projRight > (veh.wid * 0.5) + otherHalfProjRight + 0.35) continue;

            // Antisymmetric Yield Decision (eliminates mutual deadlock + rear-ending after merges!)
            const otherInsideJunc = isInsideJunctionBox(other);
            const otherFwdPre = (-rxM) * oFx + (-rzM) * oFz;
            let iMustYield = false;
            if (dotHeading > 0.45 && projRight < safeRightLimit) {
              // Same-direction or merging traffic ahead: rear vehicle ALWAYS yields!
              iMustYield = true;
            } else if ((other.v < 1.2 || gapLong <= 2.4) && projRight < (veh.wid * 0.5) + otherHalfProjRight + 0.65 && (veh.v >= 0.5 || gapLong <= 2.2 || projFwd > otherFwdPre + 0.1 || (Math.abs(projFwd - otherFwdPre) <= 0.1 && veh.id > other.id))) {
              // Never drive or creep into a stationary/blocking or close-crossing vehicle directly in front
              iMustYield = true;
            } else if (otherInsideJunc && !egoInsideJunc) {
              iMustYield = true;
            } else if (!otherInsideJunc && egoInsideJunc) {
              iMustYield = false;
            } else if (!veh.route.isMajor && other.route.isMajor) {
              iMustYield = true;
            } else if (veh.route.isMajor && !other.route.isMajor) {
              iMustYield = false;
            } else {
              const otherFwd = (-rxM) * oFx + (-rzM) * oFz;
              if (projFwd > otherFwd + 0.35) iMustYield = true;
              else if (Math.abs(projFwd - otherFwd) <= 0.35 && veh.id > other.id) iMustYield = true;
            }

            if (iMustYield) {
              if (gapLong <= 1.2) {
                targetV = 0;
                mustBrake = true;
                hardStop = true;
              } else {
                const brakeV = Math.sqrt(Math.max(0, 2 * veh.dec * Math.max(0.05, gapLong - 1.1)));
                let safeV = brakeV;
                if (dotHeading > 0.45) {
                  safeV = Math.min(safeV, Math.max(0, other.v * dotHeading + (gapLong - 1.4) * 0.45));
                }
                if (safeV < targetV) {
                  targetV = safeV;
                  if (safeV < veh.v - 0.3) mustBrake = true;
                }
              }
            }
          }
        }
      }

      return { targetV, mustBrake, hardStop };
    }

    function updateVehicles(dt, cfg) {
      const hw = window.SIM3D.HazardWeather;
      const env = hw?.getSimulationEnvironment?.(cfg.weather || "clear", cfg.scenario || "alt2") || {
        speedFactor: 1.0,
        hazardZones: [],
      };
      const hazardZones = (env.hazardZones || []).map((z) => ({
        x: z.x,
        y: z.y,
        rSq: (z.radius || 22) * (z.radius || 22),
        speedMul: z.speedMul || 0.72,
      }));

      rebuildSpatialGrid(state.vehicles);

      const apillOn = cfg.scenario === "alt2" || cfg.scenario === "alt3";
      // Move all active vehicles
      for (let i = state.vehicles.length - 1; i >= 0; i--) {
        const veh = state.vehicles[i];
        veh.inJuncWarned = false;
        const prevS = veh.s;
        const { targetV, mustBrake, hardStop } = computeDesiredSpeedAndStop(veh, cfg, env.speedFactor, hazardZones);

        if (hardStop) {
          veh.v = targetV <= 0.05 ? 0 : Math.max(targetV, veh.v - veh.dec * 2.5 * dt);
        } else if (targetV < veh.v) {
          veh.v = Math.max(targetV, veh.v - veh.dec * dt);
        } else {
          veh.v = Math.min(targetV, veh.v + veh.acc * dt);
        }
        if (targetV <= 0.05 && veh.v < 0.8) veh.v = 0;
        veh.braking = mustBrake || veh.v < 0.75;
        veh.waitSec = veh.v < 0.65 ? veh.waitSec + dt : 0;

        veh.s += veh.v * dt;
        if (apillOn && veh.route.stops) {
          for (let k = 0; k < veh.route.stops.length; k++) {
            const st = veh.route.stops[k];
            const stopLine = (!st.pelicanOnly && veh.group === "SM") ? st.sSm : st.s;
            const prevFront = prevS + veh.len * 0.5;
            const curFront = veh.s + veh.len * 0.5;
            if (prevFront <= stopLine + 0.35 && curFront > stopLine - 0.15) {
              const sig = evalSignalState(state.simTime, cfg, st.node, st.leg);
              if (sig.state === "RED") {
                veh.s = Math.max(prevS, stopLine - veh.len * 0.5 - 0.2);
                veh.v = 0;
                veh.braking = true;
              }
            }
          }
        }
        if (veh.s >= veh.route.poly.totalLen - 1.5) {
          state.vehicles.splice(i, 1);
          state.throughputCount++;
          continue;
        }
        sampleRouteInto(veh.route.poly, veh.s, veh.laneLat, veh._pos, veh._dir);
        veh._yaw = Math.atan2(veh._dir.x, veh._dir.z);
      }

      // Dynamic spawning aligned with SSOT volume + year + period
      const demandVehH = window.SIM3D.SSOT?.getEffectiveDemandRate?.(
        cfg.year || "2026",
        cfg.period || "peak_pm",
        cfg.volScale ?? 1.0,
        state.dynamicHour
      ) || 3960;
      const scaleRate = Math.max(0.25, Math.min(1.65, demandVehH / 3960));

      for (let rIdx = 0; rIdx < routes.length; rIdx++) {
        const rt = routes[rIdx];
        const routeTargetRate = (demandVehH / 3600) * rt.rateShare * 0.82;
        const minHeadwayS = Math.max(0.45, 1.0 / Math.max(0.10, routeTargetRate));
        const lastT = state.lastSpawn[rt.id] ?? -10;
        if (state.simTime - lastT < minHeadwayS) continue;

        sampleRouteInto(rt.poly, 1.5, 0, _tmpSpawnPos, _tmpSpawnDir);
        let activeOnRoute = 0;
        let entryBlocked = false;
        for (let i = 0; i < state.vehicles.length; i++) {
          const v = state.vehicles[i];
          if (v.route === rt) activeOnRoute++;
          const dxE = v._pos.x - _tmpSpawnPos.x;
          const dzE = v._pos.z - _tmpSpawnPos.z;
          if (dxE * dxE + dzE * dzE < 18.0 * 18.0) {
            entryBlocked = true;
            break;
          }
        }
        if (entryBlocked || activeOnRoute >= Math.round(rt.maxVeh * scaleRate)) continue;

        const vKey = pickVariantKey();
        const spec = VEHICLE_SPECS[vKey];
        if (pool.variants[vKey].count >= spec.poolCap - 2) continue;
        const nv = createVehicleData(rt, vKey, cfg.scenario === "alt0" ? 0.92 : 1.0, 1.5);
        state.vehicles.push(nv);
        state.lastSpawn[rt.id] = state.simTime;
      }
    }

    function updateMetricsAndCollisionAudit(cfg, warmupOnly = false) {
      let spdSum = 0;
      let vehCnt = 0;
      let ksuEbLen = 0, ksuSouthLen = 0, linkEbLen = 0, rsWbLen = 0, rsSouthLen = 0;

      for (let i = 0; i < state.vehicles.length; i++) {
        const v = state.vehicles[i];
        if (!v.visible) continue;
        vehCnt++;
        spdSum += v.v;
        if (v.v < 1.8) {
          const qk = v.route.queueKey || {};
          if (qk.ksu && v.s >= qk.ksu[0] && v.s <= qk.ksu[1]) ksuEbLen = Math.max(ksuEbLen, qk.ksu[1] - v.s);
          if (qk.ksuSouth && v.s >= qk.ksuSouth[0] && v.s <= qk.ksuSouth[1]) ksuSouthLen = Math.max(ksuSouthLen, qk.ksuSouth[1] - v.s);
          if (qk.link && v.s >= qk.link[0] && v.s <= qk.link[1]) linkEbLen = Math.max(linkEbLen, qk.link[1] - v.s);
          if (qk.rs && v.s >= qk.rs[0] && v.s <= qk.rs[1]) rsWbLen = Math.max(rsWbLen, qk.rs[1] - v.s);
          if (qk.rsSouth && v.s >= qk.rsSouth[0] && v.s <= qk.rsSouth[1]) rsSouthLen = Math.max(rsSouthLen, qk.rsSouth[1] - v.s);
        }
      }

      state.queueByCorridor.ksuEb = ksuEbLen;
      state.queueByCorridor.ksuSouth = ksuSouthLen;
      state.queueByCorridor.linkEb = linkEbLen;
      state.queueByCorridor.rsWb = rsWbLen;
      state.queueByCorridor.rsSouth = rsSouthLen;

      // Exact Red-Violation & OBB Collision Monitor
      const apillOn = cfg.scenario === "alt2" || cfg.scenario === "alt3";
      if (!warmupOnly && apillOn) {
        for (let i = 0; i < state.vehicles.length; i++) {
          const v = state.vehicles[i];
          if (v.v <= 1.2) continue;
          const stops = v.route.stops || [];
          for (let j = 0; j < stops.length; j++) {
            const st = stops[j];
            const stopLine = (!st.pelicanOnly && v.group === "SM") ? st.sSm : st.s;
            const front = v.s + v.len * 0.5;
            const dist = stopLine - front;
            if (dist >= -0.2 && dist <= 4.0) {
              const sig = evalSignalState(state.simTime, cfg, st.node, st.leg);
              if (sig.state === "RED" && dist <= 0.3 && v.v > 4.5) {
                state.redViolations++;
              }
            }
          }
        }
      }

      // Pedestrian-Vehicle Collision Check
      if (!warmupOnly) {
        for (let p = 0; p < state.pedestrians.length; p++) {
          const ped = state.pedestrians[p];
          if (!ped.onAsphalt) continue;
          for (let i = 0; i < state.vehicles.length; i++) {
            const v = state.vehicles[i];
            if (v.v <= 0.3) continue;
            const dx = ped.pos.x - v._pos.x;
            const dz = ped.pos.z - v._pos.z;
            const distSq = dx * dx + dz * dz;
            const minR = (v.wid * 0.5) + 0.25;
            if (distSq < minR * minR) {
              state.pedVehicleCollisions++;
            }
          }
        }
      }

      // Pairwise Ground OBB Overlap Check across neighboring vehicles
      rebuildSpatialGrid(state.vehicles);
      for (let i = 0; i < state.vehicles.length; i++) {
        const a = state.vehicles[i];
        if (!a.visible || (!warmupOnly && a.v < 0.2)) continue;
        const cx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((a._pos.x - GRID_MIN_X) / GRID_CELL)));
        const cz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((a._pos.z - GRID_MIN_Z) / GRID_CELL)));
        const fAx = a._dir.x, fAz = a._dir.z;
        const rAx = -fAz, rAz = fAx;
        for (let dz = -1; dz <= 1; dz++) {
          const rz = cz + dz;
          if (rz < 0 || rz >= GRID_ROWS) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const rx = cx + dx;
            if (rx < 0 || rx >= GRID_COLS) continue;
            let idx = gridHeads[rz * GRID_COLS + rx];
            while (idx !== -1) {
              const b = state.vehicles[idx];
              idx = gridNext[idx];
              if (!b || b.id <= a.id || !b.visible) continue;
              const ddx = b._pos.x - a._pos.x;
              const ddz = b._pos.z - a._pos.z;
              const maxR = (a.len + b.len) * 0.55;
              if (ddx * ddx + ddz * ddz > maxR * maxR) continue;
              const rAx2 = fAz, rAz2 = -fAx;
              const fBx = b._dir.x, fBz = b._dir.z;
              const rBx = fBz, rBz = -fBx;
              const tol = 0.14;
              let separated = false;
              const axes = [[fAx, fAz], [rAx2, rAz2], [fBx, fBz], [rBx, rBz]];
              for (let k = 0; k < 4; k++) {
                const ax = axes[k][0], az = axes[k][1];
                const dProj = Math.abs(ddx * ax + ddz * az);
                const rA = (a.len * 0.5) * Math.abs(fAx * ax + fAz * az) + (a.wid * 0.5) * Math.abs(rAx2 * ax + rAz2 * az);
                const rB = (b.len * 0.5) * Math.abs(fBx * ax + fBz * az) + (b.wid * 0.5) * Math.abs(rBx * ax + rBz * az);
                if (dProj >= rA + rB - tol) { separated = true; break; }
              }
              if (!separated) {
                if (a.route === b.route) {
                  if (a.s < b.s) { a.s = Math.max(0, b.s - (a.len + b.len) * 0.5 - 1.5); a.v = 0; sampleRouteInto(a.route.poly, a.s, a.laneLat, a._pos, a._dir); }
                  else { b.s = Math.max(0, a.s - (a.len + b.len) * 0.5 - 1.5); b.v = 0; sampleRouteInto(b.route.poly, b.s, b.laneLat, b._pos, b._dir); }
                } else if (warmupOnly) {
                  const aSeesB = ddx * fAx + ddz * fAz;
                  const bSeesA = (-ddx) * fBx + (-ddz) * fBz;
                  const backVeh = aSeesB >= bSeesA ? a : b;
                  const pushM = Math.max(2.5, (a.len + b.len) * 0.5 + 1.4 - Math.hypot(ddx, ddz));
                  backVeh.s = Math.max(0, backVeh.s - pushM);
                  backVeh.v = 0;
                  sampleRouteInto(backVeh.route.poly, backVeh.s, backVeh.laneLat, backVeh._pos, backVeh._dir);
                } else {
                  state.vehCollisions++;
                }
              }
            }
          }
        }
      }

      // Blend live visual queue with SSOT macro KPI curve so numbers stay coherent
      const dynHr = state.dynamicHour ?? 17;
      const met = window.SIM3D.SSOT?.getScenarioMetricsForYear?.(
        cfg.scenario || "alt2",
        cfg.year || "2026",
        cfg.period || "peak_pm",
        dynHr,
        cfg.volScale ?? 1.0
      );
      const liveRsQ = Math.max(rsWbLen, rsSouthLen, linkEbLen * 0.85);
      const liveKsuQ = Math.max(ksuEbLen, ksuSouthLen);
      const ssotRsQ = met?.rs?.qEff ?? met?.rs?.pa_m ?? 65;
      const ssotKsuQ = met?.ksu?.qEff ?? met?.ksu?.pa_m ?? 45;
      const ssotRsT = met?.rs?.tEff ?? 14.5;
      let waitingCnt = 0;
      for (let i = 0; i < state.vehicles.length; i++) if (state.vehicles[i].v < 1.2) waitingCnt++;
      const liveWaitFactor = vehCnt > 0 ? waitingCnt / vehCnt : 0;

      const rsQueueM = Math.round(ssotRsQ * 0.65 + liveRsQ * 0.35);
      const ksuQueueM = Math.round(ssotKsuQ * 0.65 + liveKsuQ * 0.35);
      const avgDelayS = Number((ssotRsT * 0.78 + liveWaitFactor * 18.0).toFixed(2));
      const avgSpeedKmh = vehCnt > 0
        ? Math.max(12, Math.min(55, (spdSum / vehCnt) * 3.6))
        : (met?.rs?.speed_kmh ?? 32);

      return {
        activeVehicles: vehCnt,
        avgSpeedKmh,
        avgDelayS,
        rsQueueM,
        ksuQueueM,
        queueByCorridor: state.queueByCorridor,
        vehCollisions: state.vehCollisions,
        redViolations: state.redViolations,
        pedVehicleCollisions: state.pedVehicleCollisions,
      };
    }

    function updateQueueCorridorMeshes(dt, wRefs, cfg) {
      const hm = wRefs.heatmapGroup;
      if (!hm || !hm.visible || !hm.userData) return;
      const ud = hm.userData;
      const q = state.queueByCorridor;

      function applyRibbon(mesh, qMeters, baseCapM) {
        if (!mesh || !mesh.geometry || !mesh.userData) return;
        const segCount = mesh.userData.segCount || 20;
        const ratio = Math.max(0.08, Math.min(1.0, (qMeters + 12) / Math.max(40, baseCapM)));
        const drawSegs = Math.max(2, Math.min(segCount, Math.round(segCount * ratio)));
        mesh.geometry.setDrawRange(0, drawSegs * 6);
        if (qMeters > baseCapM * 0.72) {
          mesh.material.color.setHex(0xef4444);
          mesh.material.opacity = 0.52;
        } else if (qMeters > baseCapM * 0.42) {
          mesh.material.color.setHex(0xf59e0b);
          mesh.material.opacity = 0.42;
        } else {
          mesh.material.color.setHex(0x10b981);
          mesh.material.opacity = 0.30;
        }
      }

      applyRibbon(ud.qKsuEb, q.ksuEb, 120);
      applyRibbon(ud.qKsuSouth, q.ksuSouth, 95);
      applyRibbon(ud.qLinkEb, q.linkEb, 195);
      applyRibbon(ud.qRsWb, q.rsWb, 120);
      applyRibbon(ud.qRsSouth, q.rsSouth, 95);

      if (ud.qKsuEb?.material?.map) {
        ud.qKsuEb.material.map.offset.y -= dt * 0.42;
      }

      const ksuLoad = Math.max(q.ksuEb / 120, q.ksuSouth / 95);
      const rsLoad = Math.max(q.rsWb / 120, q.rsSouth / 95, q.linkEb / 195);
      if (ud.hmKsu) {
        const sK = 0.85 + Math.min(0.65, ksuLoad * 0.65);
        ud.hmKsu.scale.set(sK, sK, 1);
        ud.hmKsu.material.color.setHex(ksuLoad > 0.65 ? 0xef4444 : ksuLoad > 0.35 ? 0xf59e0b : 0x10b981);
        ud.hmKsu.material.opacity = Math.min(0.45, 0.16 + ksuLoad * 0.28);
      }
      if (ud.hmRs) {
        const sR = 0.85 + Math.min(0.65, rsLoad * 0.65);
        ud.hmRs.scale.set(sR, sR, 1);
        ud.hmRs.material.color.setHex(rsLoad > 0.65 ? 0xef4444 : rsLoad > 0.35 ? 0xf59e0b : 0x10b981);
        ud.hmRs.material.opacity = Math.min(0.48, 0.18 + rsLoad * 0.30);
      }
    }

    function updateVehicleInstances(cfg) {
      for (const k of VARIANT_KEYS) pool.variants[k].count = 0;
      const groupCounts = { SM: 0, MP: 0, AU: 0, BUS: 0, KB: 0 };

      const lightMode = cfg.lighting || "day";
      const weatherMode = cfg.weather || "clear";
      const isNight = lightMode === "night";
      const isSunset = lightMode === "sunset";
      const headOn = isNight || isSunset || weatherMode !== "clear";
      const beamOn = isNight || weatherMode === "heavy";
      const blinkOn = Math.floor(state.simTime * 2.4) % 2 === 0;

      pool.mats.headBeamMat.opacity = isNight ? 0.42 : weatherMode === "heavy" ? 0.22 : 0.0;
      pool.mats.interiorCabMat.opacity = isNight ? 0.78 : isSunset ? 0.36 : 0.0;

      let cSpot = 0, cBeam = 0, cTail = 0, cAmb = 0, cCab = 0;
      const lm = pool.lights;

      for (let i = 0; i < state.vehicles.length; i++) {
        const v = state.vehicles[i];
        if (!v.visible) continue;
        const slot = pool.variants[v.variant];
        if (!slot || slot.count >= slot.cap) continue;

        const idx = slot.count++;
        groupCounts[v.group] = (groupCounts[v.group] || 0) + 1;

        _dummy.position.copy(v._pos);
        _dummy.rotation.set(0, v._yaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        slot.im.setMatrixAt(idx, _dummy.matrix);
        if (v.variant.startsWith("sm_") || v.variant.startsWith("mp_")) {
          slot.im.setColorAt(idx, v.tintColor);
        }

        const sinY = Math.sin(v._yaw);
        const cosY = Math.cos(v._yaw);
        const rightX = cosY, rightZ = -sinY;
        const halfL = v.len * 0.5;
        const lampHalfW = v.group === "SM" ? 0.0 : v.wid * 0.35;
        const lampY = v.group === "SM" ? 0.84 : v.group === "KB" ? 0.88 : 0.68;

        // Headlights + Beams
        if (headOn && cSpot + 2 <= lm.headSpot.instanceMatrix.count) {
          const zF = halfL + 0.03;
          if (v.group === "SM") {
            _dummy.position.set(v._pos.x + sinY * zF, v._pos.y + lampY, v._pos.z + cosY * zF);
            _dummy.scale.set(1.0, 1.0, 1.0);
            _dummy.updateMatrix();
            lm.headSpot.setMatrixAt(cSpot++, _dummy.matrix);
          } else {
            for (const sgn of [-1, 1]) {
              _dummy.position.set(v._pos.x + sinY * zF + rightX * lampHalfW * sgn, v._pos.y + lampY, v._pos.z + cosY * zF + rightZ * lampHalfW * sgn);
              _dummy.scale.set(1.0, 0.9, 1.0);
              _dummy.updateMatrix();
              lm.headSpot.setMatrixAt(cSpot++, _dummy.matrix);
            }
          }
          if (beamOn && cBeam < lm.headBeam.instanceMatrix.count) {
            _dummy.position.set(v._pos.x + sinY * halfL, 0.14, v._pos.z + cosY * halfL);
            _dummy.scale.set(v.group === "SM" ? 0.52 : 1.05, 1, v.group === "SM" ? 0.72 : 1.0);
            _dummy.updateMatrix();
            lm.headBeam.setMatrixAt(cBeam++, _dummy.matrix);
          }
        }

        // Taillights / Brake Lights
        if ((headOn || v.braking) && cTail + 2 <= lm.tailBrake.instanceMatrix.count) {
          const zB = -halfL - 0.03;
          _tmpCol.copy(v.braking ? _brakeHiCol : _brakeLoCol);
          if (v.group === "SM") {
            _dummy.position.set(v._pos.x + sinY * zB, v._pos.y + 0.72, v._pos.z + cosY * zB);
            _dummy.scale.set(0.85, 0.85, 1);
            _dummy.updateMatrix();
            lm.tailBrake.setColorAt(cTail, _tmpCol);
            lm.tailBrake.setMatrixAt(cTail++, _dummy.matrix);
          } else {
            for (const sgn of [-1, 1]) {
              _dummy.position.set(v._pos.x + sinY * zB + rightX * lampHalfW * sgn, v._pos.y + lampY, v._pos.z + cosY * zB + rightZ * lampHalfW * sgn);
              _dummy.scale.set(1.05, 0.95, 1);
              _dummy.updateMatrix();
              lm.tailBrake.setColorAt(cTail, _tmpCol);
              lm.tailBrake.setMatrixAt(cTail++, _dummy.matrix);
            }
          }
        }

        // Turn Signals / Hazard Blinkers
        const isTurning = v.route.turnDir !== 0 && v.s >= v.route.turnSMin && v.s <= v.route.turnSMax;
        if (blinkOn && (isTurning || v.inJuncWarned) && cAmb + 2 <= lm.amberSignal.instanceMatrix.count) {
          const sgn = v.inJuncWarned ? 0 : (v.route.turnDir || 1);
          const xSides = sgn === 0 ? [-1, 1] : [sgn];
          for (const side of xSides) {
            for (const end of [-1, 1]) {
              if (cAmb >= lm.amberSignal.instanceMatrix.count) break;
              _dummy.position.set(
                v._pos.x + sinY * (halfL * end) + rightX * Math.max(0.28, lampHalfW) * side,
                v._pos.y + lampY + 0.04,
                v._pos.z + cosY * (halfL * end) + rightZ * Math.max(0.28, lampHalfW) * side
              );
              _dummy.scale.set(0.82, 0.82, 0.82);
              _dummy.updateMatrix();
              lm.amberSignal.setMatrixAt(cAmb++, _dummy.matrix);
            }
          }
        }

        // Angkot & Biskita Interior Cabin Glow at Night / Sunset
        if ((isNight || isSunset) && v.spec.hasCabinGlow && cCab < lm.interiorCab.instanceMatrix.count) {
          const scaleZ = v.group === "BUS" ? 2.4 : 1.0;
          const scaleY = v.group === "BUS" ? 1.55 : 0.95;
          _dummy.position.set(v._pos.x, v._pos.y + (v.group === "BUS" ? 2.02 : 1.38), v._pos.z);
          _dummy.scale.set(v.group === "BUS" ? 1.32 : 0.95, scaleY, scaleZ);
          _dummy.updateMatrix();
          lm.interiorCab.setMatrixAt(cCab++, _dummy.matrix);
        }
      }

      const perVar = {};
      for (const k of VARIANT_KEYS) {
        const s = pool.variants[k];
        s.im.count = s.count;
        perVar[k] = s.count;
        if (s.count > 0) {
          s.im.instanceMatrix.needsUpdate = true;
          if (s.im.instanceColor) s.im.instanceColor.needsUpdate = true;
        }
      }

      lm.headSpot.count = cSpot; if (cSpot > 0) lm.headSpot.instanceMatrix.needsUpdate = true;
      lm.headBeam.count = cBeam; if (cBeam > 0) lm.headBeam.instanceMatrix.needsUpdate = true;
      lm.tailBrake.count = cTail; if (cTail > 0) { lm.tailBrake.instanceMatrix.needsUpdate = true; if (lm.tailBrake.instanceColor) lm.tailBrake.instanceColor.needsUpdate = true; }
      lm.amberSignal.count = cAmb; if (cAmb > 0) lm.amberSignal.instanceMatrix.needsUpdate = true;
      lm.interiorCab.count = cCab; if (cCab > 0) lm.interiorCab.instanceMatrix.needsUpdate = true;

      state.variantCounts = groupCounts;
      state.perVariantCounts = perVar;
      state.lightMetrics = { headSpot: cSpot, headBeam: cBeam, tailBrake: cTail, amberSignal: cAmb, interiorCab: cCab };
    }

    function updatePedestrians(dt, cfg, renderMatrices = true) {
      const zmList = worldRefs.zebraMeta || [];
      const crossingsOn = cfg && (cfg.scenario === "alt2" || cfg.scenario === "alt3");
      if (!crossingsOn || state.pedestrians.length === 0) {
        pedInst.instTorso.count = 0;
        pedInst.instHead.count = 0;
        pedInst.instLegs.count = 0;
        pedInst.instArms.count = 0;
        return;
      }

      const zebraGreenState = {};
      const pedColGreen = new THREE.Color(0x22ff66);
      const pedColRed = new THREE.Color(0xef4444);
      for (let i = 0; i < zmList.length; i++) {
        const zm = zmList[i];
        const zg = getZebraPedGreenWindow(zm.id, cfg);
        zebraGreenState[zm.id] = zg;
        const mats = worldRefs.pedSignalByZebra?.[zm.id] || [];
        for (let j = 0; j < mats.length; j++) {
          const m = mats[j];
          if (m && m.inst && typeof m.index === "number") {
            m.inst.setColorAt(m.index, zg.green ? pedColGreen : pedColRed);
            if (m.inst.instanceColor) m.inst.instanceColor.needsUpdate = true;
          } else if (m && m.color) {
            m.color.setHex(zg.green ? 0x22ff66 : 0xef4444);
          }
        }
      }

      for (let i = 0; i < state.pedestrians.length; i++) {
        const ped = state.pedestrians[i];
        const zm = ped.zm;
        const totalSpan = Math.max(6.0, zm.span || zm.pA.distanceTo(zm.pB));
        const zg = zebraGreenState[ped.zebraId] || { green: false, rem: 0 };

        if (!ped.crossing) {
          ped.waitTimer += dt;
          const timeNeeded = totalSpan / Math.max(1.2, ped.speedMs);
          const hasEnoughTime = zg.rem >= Math.min(timeNeeded * 0.65, 3.0);
          if (zg.green && hasEnoughTime && ped.waitTimer >= ped.staggerDelay && isZebraClearOfVehicles(zm)) {
            ped.crossing = true;
          }
        }

        if (ped.crossing) {
          const briskMul = zg.green ? 1.0 : 1.45;
          const du = (ped.speedMs * briskMul * dt) / totalSpan;
          const nextU = ped.u + ped.dirSign * du;
          if (!wouldPedStepHitVehicle(ped, Math.max(0, Math.min(1, nextU)))) {
            ped.u = nextU;
            ped.walkPhase += dt * 9.5 * briskMul;
          }
          if (ped.dirSign === 1 && ped.u >= 1.0) {
            ped.u = 1.0; ped.dirSign = -1; ped.crossing = false; ped.waitTimer = -1.5;
          } else if (ped.dirSign === -1 && ped.u <= 0.0) {
            ped.u = 0.0; ped.dirSign = 1; ped.crossing = false; ped.waitTimer = -1.5;
          }
        }

        ped.onAsphalt = ped.u > 0.07 && ped.u < 0.93;
        _pedPos.lerpVectors(zm.pA, zm.pB, ped.u);
        _pedPos.addScaledVector(zm.dir, ped.laneShift);
        let yBase = 0.085;
        if (ped.u <= 0.07) yBase = zm.waitAY || 0.18;
        else if (ped.u >= 0.93) yBase = zm.waitBY || 0.18;
        const bob = ped.crossing ? Math.abs(Math.sin(ped.walkPhase)) * 0.06 : 0;
        ped.pos.set(_pedPos.x, yBase + bob, _pedPos.z);

        if (!renderMatrices) continue;

        const target = ped.dirSign === 1 ? zm.pB : zm.pA;
        const yaw = Math.atan2(target.x - _pedPos.x, target.z - _pedPos.z);
        const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
        const swing = ped.crossing ? Math.sin(ped.walkPhase) * 0.52 : 0;
        const shirtCol = pedInst.palette[ped.colorIdx];

        _dummy.position.set(_pedPos.x, yBase + bob + 1.07, _pedPos.z);
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        pedInst.instTorso.setMatrixAt(i, _dummy.matrix);
        pedInst.instTorso.setColorAt(i, shirtCol);

        _dummy.position.set(_pedPos.x, yBase + bob + 1.52, _pedPos.z);
        _dummy.updateMatrix();
        pedInst.instHead.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(_pedPos.x - rightX * 0.10, yBase + bob + 0.78, _pedPos.z - rightZ * 0.10);
        _dummy.rotation.set(swing, yaw, 0, "YXZ");
        _dummy.updateMatrix();
        pedInst.instLegs.setMatrixAt(i * 2, _dummy.matrix);

        _dummy.position.set(_pedPos.x + rightX * 0.10, yBase + bob + 0.78, _pedPos.z + rightZ * 0.10);
        _dummy.rotation.set(-swing, yaw, 0, "YXZ");
        _dummy.updateMatrix();
        pedInst.instLegs.setMatrixAt(i * 2 + 1, _dummy.matrix);

        _dummy.position.set(_pedPos.x - rightX * 0.25, yBase + bob + 1.28, _pedPos.z - rightZ * 0.25);
        _dummy.rotation.set(-swing * 0.7, yaw, 0, "YXZ");
        _dummy.updateMatrix();
        pedInst.instArms.setMatrixAt(i * 2, _dummy.matrix);
        pedInst.instArms.setColorAt(i * 2, shirtCol);

        _dummy.position.set(_pedPos.x + rightX * 0.25, yBase + bob + 1.28, _pedPos.z + rightZ * 0.25);
        _dummy.rotation.set(swing * 0.7, yaw, 0, "YXZ");
        _dummy.updateMatrix();
        pedInst.instArms.setMatrixAt(i * 2 + 1, _dummy.matrix);
        pedInst.instArms.setColorAt(i * 2 + 1, shirtCol);
      }

      if (renderMatrices) {
        const nPed = state.pedestrians.length;
        pedInst.instTorso.count = nPed; pedInst.instTorso.instanceMatrix.needsUpdate = true; if (pedInst.instTorso.instanceColor) pedInst.instTorso.instanceColor.needsUpdate = true;
        pedInst.instHead.count = nPed; pedInst.instHead.instanceMatrix.needsUpdate = true;
        pedInst.instLegs.count = nPed * 2; pedInst.instLegs.instanceMatrix.needsUpdate = true;
        pedInst.instArms.count = nPed * 2; pedInst.instArms.instanceMatrix.needsUpdate = true; if (pedInst.instArms.instanceColor) pedInst.instArms.instanceColor.needsUpdate = true;
      }
    }

    function step(dt, cfg, wRefs, warmupOnly = false) {
      const safeDt = Math.min(0.14, Math.max(0.005, dt));
      state.simTime += safeDt;
      updateVehicles(safeDt, cfg);
      updatePedestrians(safeDt, cfg, !warmupOnly);
      if (!warmupOnly) {
        updateVehicleInstances(cfg);
        updateQueueCorridorMeshes(safeDt, wRefs, cfg);
      }
      return updateMetricsAndCollisionAudit(cfg, warmupOnly);
    }

    function reseedForContext(cfg, wRefs, targetHour = 17.0, prewarmSec = 52) {
      state.simTime = 0;
      state.dynamicHour = targetHour;
      state.vehicles = [];
      state.lastSpawn = {};
      state.throughputCount = 0;
      state.vehCollisions = 0;
      state.redViolations = 0;
      state.pedVehicleCollisions = 0;
      state.pedestrians = [];
      syncPedestrians(cfg, wRefs);

      // Seed spaced vehicles across all 6 KAJIAN_2 routes outside conflict centers + shared entry/merge corridors
      const yrScale = cfg.year === "2046" ? 26 : cfg.year === "2041" ? 29 : cfg.year === "2036" ? 32 : 36;
      for (const rt of routes) {
        const stepS = yrScale;
        for (let s = 18; s < rt.poly.totalLen - 35; s += stepS) {
          let insideBox = false;
          for (const b of rt.juncBoxes || []) {
            if (s >= b[0] - 6 && s <= b[1] + 6) insideBox = true;
          }
          if (insideBox) continue;
          sampleRouteInto(rt.poly, s, 0, _tmpSpawnPos, _tmpSpawnDir);
          let tooClose = false;
          for (let j = 0; j < state.vehicles.length; j++) {
            const ov = state.vehicles[j];
            const dx = ov._pos.x - _tmpSpawnPos.x;
            const dz = ov._pos.z - _tmpSpawnPos.z;
            if (dx * dx + dz * dz < 11.5 * 11.5) { tooClose = true; break; }
          }
          if (tooClose) continue;
          const vKey = pickVariantKey();
          const v = createVehicleData(rt, vKey, 1.0, s);
          state.vehicles.push(v);
        }
      }

      const subDt = 0.12;
      const ticks = Math.max(20, Math.round(prewarmSec / subDt));
      let stats = null;
      for (let t = 0; t < ticks; t++) {
        stats = step(subDt, cfg, wRefs, t < ticks - 1);
      }
      updateVehicleInstances(cfg);
      updatePedestrians(0.01, cfg, true);
      updateQueueCorridorMeshes(0.016, wRefs, cfg);
      return stats || updateMetricsAndCollisionAudit(cfg);
    }

    function getSignalState(cfg, node, leg) {
      return evalSignalState(state.simTime, cfg, node, leg);
    }

    return {
      state,
      step,
      reseedForContext,
      syncPedestrians,
      syncVehicleInstances: (c) => updateVehicleInstances(c || {}),
      getSignalState,
      routes,
    };
  }

  window.SIM3D.Engine = {
    VEHICLE_SPECS,
    computePhaseDurations,
    getSignalState: evalSignalState,
    createEngine,
  };
})();
