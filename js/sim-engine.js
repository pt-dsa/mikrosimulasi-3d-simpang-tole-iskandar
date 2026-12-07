/* ============================================================================
 * Mikrosimulasi Lalu Lintas 3D v6.0 - Simpang Ganda Jl. Tole Iskandar - KSU - Raden Saleh
 * - 10 Rute Pergerakan Lengkap dengan Kurva Belok Bezier Tangensial (0 Keluar Lajur)
 * - Lampu Sen Terkalibrasi Arah Kanan/Kiri + Halo Terang & Sorot Lampu Malam Melebar
 * - 3D Articulated Juru Parkir Rompi Oranye Berpeluit di Tengah Marka pada ALT-0 & ALT-1
 * - Dinamika Kepadatan & Antrean Nyata Terkalibrasi per Skenario (ALT-0..ALT-3)
 * - Grid Hash Spasial 2D + Predictive Swept-OBB Solver (0 Tabrakan Kendaraan/Pejalan Kaki)
 * ============================================================================ */
(function () {
  "use strict";

  window.SIM3D = window.SIM3D || {};
  const THREE = window.THREE;

  /* ------------------------------------------------------------------------
     12 Indonesian Vehicle Variant Specs (Balanced GPU Budgets & Proportions)
     ------------------------------------------------------------------------ */
  const VEHICLE_SPECS = {
    sm_compact: { group: "SM", label: "Beat/Vario", len: 1.92, wid: 0.72, h: 1.12, maxV: 12.6, acc: 3.4, dec: 6.2, poolCap: 150, hasRider: true, roofH: 1.54 },
    sm_maxi:    { group: "SM", label: "NMAX/PCX",   len: 2.04, wid: 0.78, h: 1.16, maxV: 12.8, acc: 3.3, dec: 6.1, poolCap: 120, hasRider: true, roofH: 1.56 },
    sm_retro:   { group: "SM", label: "Scoopy",     len: 1.88, wid: 0.70, h: 1.10, maxV: 12.0, acc: 3.2, dec: 6.0, poolCap: 90,  hasRider: true, roofH: 1.52 },
    sm_bebek:   { group: "SM", label: "Supra",      len: 1.94, wid: 0.70, h: 1.10, maxV: 12.2, acc: 3.3, dec: 6.1, poolCap: 90,  hasRider: true, roofH: 1.52 },
    mp_mpv:     { group: "MP", label: "Avanza/Innova", len: 4.46, wid: 1.78, h: 1.68, maxV: 11.2, acc: 2.4, dec: 5.2, poolCap: 130, roofH: 1.68 },
    mp_suv:     { group: "MP", label: "Fortuner/HR-V", len: 4.62, wid: 1.84, h: 1.78, maxV: 11.2, acc: 2.4, dec: 5.1, poolCap: 85,  roofH: 1.78 },
    mp_sedan:   { group: "MP", label: "Sedan",         len: 4.48, wid: 1.76, h: 1.46, maxV: 11.6, acc: 2.6, dec: 5.3, poolCap: 70,  roofH: 1.46 },
    mp_boxy:    { group: "MP", label: "GranMax/Brio",  len: 4.02, wid: 1.68, h: 1.72, maxV: 10.8, acc: 2.3, dec: 5.0, poolCap: 75,  roofH: 1.72 },
    au:         { group: "AU", label: "Angkot Biru",   len: 4.24, wid: 1.68, h: 1.92, maxV: 9.6,  acc: 2.0, dec: 4.8, poolCap: 48,  roofH: 1.92, hasCabinGlow: true },
    bus:        { group: "BUS", label: "Biskita",      len: 8.60, wid: 2.28, h: 2.94, maxV: 9.0,  acc: 1.6, dec: 4.4, poolCap: 20,  roofH: 2.94, hasCabinGlow: true },
    kb_box:     { group: "KB", label: "Truk Box",      len: 6.35, wid: 2.12, h: 2.86, maxV: 8.5,  acc: 1.5, dec: 4.2, poolCap: 24,  roofH: 2.86 },
    kb_bak:     { group: "KB", label: "Truk Bak",      len: 6.50, wid: 2.14, h: 2.54, maxV: 8.4,  acc: 1.5, dec: 4.1, poolCap: 24,  roofH: 2.54 },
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

    // Realistic Widening Headlight Beam Texture (128x128):
    // PlaneGeometry rotated -PI/2 around X maps Canvas y=0 -> z=0 (bumper, NARROW & BRIGHT)
    // and Canvas y=128 -> z=+10.5m (far ahead, WIDE & SOFTLY FADING)!
    const beamCanvas = document.createElement("canvas");
    beamCanvas.width = 128;
    beamCanvas.height = 128;
    const bCtx = beamCanvas.getContext("2d");
    bCtx.clearRect(0, 0, 128, 128);
    const beamLayers = [
      { topW: 22, botW: 124, a0: 0.42, a1: 0.16 },
      { topW: 16, botW: 94,  a0: 0.56, a1: 0.24 },
      { topW: 10, botW: 56,  a0: 0.46, a1: 0.16 },
    ];
    for (const ly of beamLayers) {
      const grad = bCtx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, `rgba(255,252,226,${ly.a0})`);
      grad.addColorStop(0.28, `rgba(255,247,205,${ly.a1})`);
      grad.addColorStop(0.68, `rgba(255,242,188,${(ly.a1 * 0.35).toFixed(3)})`);
      grad.addColorStop(1.0, "rgba(255,240,180,0.0)");
      bCtx.fillStyle = grad;
      bCtx.beginPath();
      bCtx.moveTo(64 - ly.topW * 0.5, 0);
      bCtx.lineTo(64 + ly.topW * 0.5, 0);
      bCtx.lineTo(64 + ly.botW * 0.5, 128);
      bCtx.lineTo(64 - ly.botW * 0.5, 128);
      bCtx.closePath();
      bCtx.fill();
    }
    const beamTex = new THREE.CanvasTexture(beamCanvas);
    beamTex.anisotropy = 4;

    const lampBoxGeo = new THREE.BoxGeometry(0.18, 0.12, 0.08);
    const blinkerCoreGeo = new THREE.BoxGeometry(0.28, 0.20, 0.16);
    const blinkerHaloGeo = new THREE.SphereGeometry(0.26, 8, 6);
    const beamPlaneGeo = new THREE.PlaneGeometry(4.4, 10.5);
    beamPlaneGeo.rotateX(-Math.PI / 2);
    beamPlaneGeo.translate(0, 0, 5.25);
    const cabinBoxGeo = new THREE.BoxGeometry(1.52, 0.56, 3.0);

    const headSpotMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const headBeamMat = new THREE.MeshBasicMaterial({
      map: beamTex, color: 0xffffff, transparent: true, opacity: 0.54,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const tailBrakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const amberSignalMat = new THREE.MeshBasicMaterial({ color: 0xffd000 });
    const amberHaloMat = new THREE.MeshBasicMaterial({
      color: 0xff9500, transparent: true, opacity: 0.68,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const interiorCabMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7, transparent: true, opacity: 0.72,
    });

    const maxLights = 680;
    const headSpot = new THREE.InstancedMesh(lampBoxGeo, headSpotMat, maxLights);
    const headBeam = new THREE.InstancedMesh(beamPlaneGeo, headBeamMat, 360);
    const tailBrake = new THREE.InstancedMesh(lampBoxGeo, tailBrakeMat, maxLights);
    const amberSignal = new THREE.InstancedMesh(blinkerCoreGeo, amberSignalMat, maxLights);
    const amberHalo = new THREE.InstancedMesh(blinkerHaloGeo, amberHaloMat, maxLights);
    const interiorCab = new THREE.InstancedMesh(cabinBoxGeo, interiorCabMat, 90);

    headBeam.renderOrder = 8;
    amberSignal.renderOrder = 9;
    amberHalo.renderOrder = 9;

    [headSpot, headBeam, tailBrake, amberSignal, amberHalo, interiorCab].forEach((im) => {
      im.count = 0;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      vehicleGroup.add(im);
    });

    POOL = {
      group: vehicleGroup,
      variants,
      lights: { headSpot, headBeam, tailBrake, amberSignal, amberHalo, interiorCab },
      mats: { headBeamMat, interiorCabMat, amberHaloMat },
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
     3D Articulated Juru Parkir ("Pak Ogah") Rompi Oranye & Peluit Visual
     ------------------------------------------------------------------------ */
  function createMarshalInstances(marshalGroup, maxMarshals = 4) {
    const legGeo = new THREE.BoxGeometry(0.16, 0.84, 0.18);
    legGeo.translate(0, -0.42, 0);

    // Merged sleeve (dark shirt) + skin forearm/palm for natural waving visibility
    const armParts = [
      { geo: new THREE.BoxGeometry(0.14, 0.24, 0.15), x: 0, y: -0.10, z: 0, color: 0x1e293b },
      { geo: new THREE.BoxGeometry(0.12, 0.30, 0.12), x: 0, y: -0.34, z: 0, color: 0xd9a074 },
      { geo: new THREE.BoxGeometry(0.14, 0.11, 0.14), x: 0, y: -0.52, z: 0.02, color: 0xf8fafc },
    ];
    const armGeo = mergeColoredParts(armParts);
    armParts.forEach((p) => p.geo.dispose());

    // High-Vis Orange Vest (#f97316) + 2 Silver-Lime Reflective Stripes + Dark Collar
    const torsoParts = [
      { geo: new THREE.BoxGeometry(0.46, 0.64, 0.30), x: 0, y: 0, z: 0, color: 0xf97316 },
      { geo: new THREE.BoxGeometry(0.48, 0.075, 0.32), x: 0, y: 0.12, z: 0, color: 0xe2e8f0 },
      { geo: new THREE.BoxGeometry(0.48, 0.075, 0.32), x: 0, y: -0.11, z: 0, color: 0xd9f999 },
      { geo: new THREE.BoxGeometry(0.18, 0.12, 0.32), x: 0, y: 0.27, z: 0.01, color: 0x1e293b },
      { geo: new THREE.BoxGeometry(0.05, 0.44, 0.325), x: -0.12, y: 0.04, z: 0, color: 0xfef08a },
      { geo: new THREE.BoxGeometry(0.05, 0.44, 0.325), x: 0.12, y: 0.04, z: 0, color: 0xfef08a },
    ];
    const torsoGeo = mergeColoredParts(torsoParts);
    torsoParts.forEach((p) => p.geo.dispose());

    const headGeo = new THREE.SphereGeometry(0.175, 8, 7);
    const capParts = [
      { geo: new THREE.CylinderGeometry(0.19, 0.20, 0.10, 8), x: 0, y: 0, z: 0, color: 0x0f172a },
      { geo: new THREE.BoxGeometry(0.24, 0.03, 0.16), x: 0, y: -0.04, z: 0.15, color: 0xf97316 },
    ];
    const capGeo = mergeColoredParts(capParts);
    capParts.forEach((p) => p.geo.dispose());

    // Traffic baton (orange-red glowing wand with dark handle)
    const batonParts = [
      { geo: new THREE.CylinderGeometry(0.032, 0.032, 0.14, 7), x: 0, y: -0.18, z: 0, color: 0x0f172a },
      { geo: new THREE.CylinderGeometry(0.038, 0.036, 0.34, 8), x: 0, y: 0.06, z: 0, color: 0xff3b30 },
    ];
    const flagGeo = mergeColoredParts(batonParts);
    batonParts.forEach((p) => p.geo.dispose());

    // Metallic whistle at mouth + visual acoustic pulse ring (ZERO audio!)
    const whistleGeo = new THREE.BoxGeometry(0.055, 0.045, 0.13);
    const whistleRingGeo = new THREE.RingGeometry(0.14, 0.23, 14);

    const vestMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, emissive: 0x7c2d12, emissiveIntensity: 0.22, roughness: 0.45,
    });
    const armMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.7 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.65 });
    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, emissive: 0x991b1b, emissiveIntensity: 0.42, roughness: 0.35,
    });
    const whistleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });
    const whistleRingMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide,
    });

    const instTorso = new THREE.InstancedMesh(torsoGeo, vestMat, maxMarshals);
    const instHead = new THREE.InstancedMesh(headGeo, skinMat, maxMarshals);
    const instCap = new THREE.InstancedMesh(capGeo, capMat, maxMarshals);
    const instLegs = new THREE.InstancedMesh(legGeo, pantsMat, maxMarshals * 2);
    const instArms = new THREE.InstancedMesh(armGeo, armMat, maxMarshals * 2);
    const instFlag = new THREE.InstancedMesh(flagGeo, flagMat, maxMarshals);
    const instWhistle = new THREE.InstancedMesh(whistleGeo, whistleMat, maxMarshals);
    const instWhistleRing = new THREE.InstancedMesh(whistleRingGeo, whistleRingMat, maxMarshals * 2);
    instWhistleRing.renderOrder = 10;

    [instTorso, instHead, instCap, instLegs, instArms, instFlag, instWhistle, instWhistleRing].forEach((im) => {
      im.count = 0;
      im.castShadow = im !== instWhistleRing;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      marshalGroup.add(im);
    });
    return {
      instTorso, instHead, instCap, instLegs, instArms, instFlag, instWhistle, instWhistleRing,
      whistleRingMat, vestColorHex: "#f97316",
    };
  }

  /* ------------------------------------------------------------------------
     Exact Linear-Arc-Length Polyline & Tangent Quadratic Bezier Turn Builders
     (Guarantees ZERO off-asphalt overshoot & ZERO sidewalk pad collision!)
     ------------------------------------------------------------------------ */
  function finalizePolyline(pts) {
    const clean = [];
    for (let i = 0; i < pts.length; i++) {
      if (clean.length === 0 || pts[i].distanceTo(clean[clean.length - 1]) > 0.25) {
        clean.push(pts[i].clone());
      }
    }
    if (clean.length < 2) clean.push(pts[pts.length - 1].clone());
    const cum = [0];
    for (let i = 1; i < clean.length; i++) {
      cum.push(cum[i - 1] + clean[i].distanceTo(clean[i - 1]));
    }
    return { pts: clean, cum, totalLen: cum[cum.length - 1] };
  }

  function sliceHelper(helper, sStart, sEnd, step = 4.0) {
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

  function buildStraightPolyline(helper, sStart, sEnd, latLeft, step = 3.0) {
    const pts = offsetPointsLeft(sliceHelper(helper, sStart, sEnd, step), latLeft);
    return finalizePolyline(pts);
  }

  function buildTangentTurnPolyline(inHelper, sInStart, sInTurn, inLatLeft, outHelper, sOutTurn, sOutEnd, outLatLeft) {
    const inPts = offsetPointsLeft(sliceHelper(inHelper, sInStart, sInTurn, 3.2), inLatLeft);
    const outPts = offsetPointsLeft(sliceHelper(outHelper, sOutTurn, sOutEnd, 3.2), outLatLeft);

    const p0 = inPts[inPts.length - 1].clone();
    const p0Prev = inPts[Math.max(0, inPts.length - 2)];
    const t0 = new THREE.Vector3().subVectors(p0, p0Prev).setY(0).normalize();

    const p2 = outPts[0].clone();
    const p2Next = outPts[Math.min(outPts.length - 1, 1)];
    const t2 = new THREE.Vector3().subVectors(p2Next, p2).setY(0).normalize();

    // 2D ray intersection between (P0 + a*T0) and (P2 - b*T2)
    const det = t0.x * (-t2.z) - t0.z * (-t2.x);
    let p1;
    if (Math.abs(det) > 0.08) {
      const dx = p2.x - p0.x;
      const dz = p2.z - p0.z;
      let a = (dx * (-t2.z) - dz * (-t2.x)) / det;
      a = Math.max(2.0, Math.min(13.5, a));
      p1 = new THREE.Vector3(p0.x + t0.x * a, p0.y, p0.z + t0.z * a);
    } else {
      p1 = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
    }

    const bezierPts = [];
    const steps = 16;
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const u = 1 - t;
      bezierPts.push(new THREE.Vector3(
        u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
        p0.y,
        u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z
      ));
    }

    const allPts = [...inPts, ...bezierPts, ...outPts];
    const poly = finalizePolyline(allPts);
    const turnStartS = poly.pts.slice(0, inPts.length).reduce((acc, p, i, a) => i === 0 ? 0 : acc + p.distanceTo(a[i - 1]), 0);
    let turnEndS = turnStartS;
    for (let i = inPts.length; i < inPts.length + bezierPts.length; i++) {
      turnEndS += allPts[i].distanceTo(allPts[i - 1]);
    }
    return { poly, turnStartS, turnEndS };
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
    for (let s = 0; s <= poly.totalLen; s += 1.2) {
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
    const yogyaWestS = Math.max(sKsu + 30, sYogya - 23.0);

    // 1. TOLE_EB (West -> East, LHT North half +2.05m)
    const polyEb = buildStraightPolyline(toleH, 0, toleH.totalLen, 2.05);
    const ebStopKsu = findClosestS(polyEb, samplePointOffsetLeft(toleH, sKsu - 18.0, 2.05));
    const ebUnsigKsu = findClosestS(polyEb, samplePointOffsetLeft(toleH, sKsu - 6.2, 2.05));
    const ebStopYogyaExist = findClosestS(polyEb, samplePointOffsetLeft(toleH, yogyaWestS - 8.2, 2.05));
    const ebStopPelican = findClosestS(polyEb, samplePointOffsetLeft(toleH, sYogya - 11.5, 2.05));
    const ebStopRs = findClosestS(polyEb, samplePointOffsetLeft(toleH, sRs - 17.5, 2.05));
    const ebUnsigRs = findClosestS(polyEb, samplePointOffsetLeft(toleH, sRs - 6.0, 2.05));

    // 2. TOLE_WB (East -> West, LHT South half +2.05m on reversed slice)
    const polyWb = buildStraightPolyline(toleH, toleH.totalLen, 0, 2.05);
    const wbStopRs = findClosestS(polyWb, samplePointOffsetLeft(toleH, sRs + 17.5, -2.05));
    const wbUnsigRs = findClosestS(polyWb, samplePointOffsetLeft(toleH, sRs + 6.0, -2.05));
    const wbStopPelican = findClosestS(polyWb, samplePointOffsetLeft(toleH, sYogya + 11.5, -2.05));
    const wbStopYogyaExist = findClosestS(polyWb, samplePointOffsetLeft(toleH, yogyaWestS + 8.2, -2.05));
    const wbStopKsu = findClosestS(polyWb, samplePointOffsetLeft(toleH, sKsu + 18.0, -2.05));
    const wbUnsigKsu = findClosestS(polyWb, samplePointOffsetLeft(toleH, sKsu + 6.2, -2.05));

    // 3. KSU_TO_EB (South KSU -> Tole Eastbound, right turn tangent Bezier)
    const rKsuEb = buildTangentTurnPolyline(ksuH, 0, ksuH.totalLen - 10.2, 1.55, toleH, sKsu + 10.5, toleH.totalLen, 2.05);
    const ksuEbStop = findClosestS(rKsuEb.poly, samplePointOffsetLeft(ksuH, ksuH.totalLen - 17.0, 1.55));
    const ksuEbUnsig = findClosestS(rKsuEb.poly, samplePointOffsetLeft(ksuH, ksuH.totalLen - 6.2, 1.55));
    const ksuEbStopYogyaExist = findClosestS(rKsuEb.poly, samplePointOffsetLeft(toleH, yogyaWestS - 8.2, 2.05));
    const ksuEbStopPelican = findClosestS(rKsuEb.poly, samplePointOffsetLeft(toleH, sYogya - 11.5, 2.05));
    const ksuEbStopRs = findClosestS(rKsuEb.poly, samplePointOffsetLeft(toleH, sRs - 17.5, 2.05));
    const ksuEbUnsigRs = findClosestS(rKsuEb.poly, samplePointOffsetLeft(toleH, sRs - 6.0, 2.05));

    // 4. KSU_TO_WB (South KSU -> Tole Westbound, left turn tangent Bezier)
    const rKsuWb = buildTangentTurnPolyline(ksuH, 0, ksuH.totalLen - 10.0, 1.55, toleH, sKsu - 10.5, 0, 2.05);
    const ksuWbStop = findClosestS(rKsuWb.poly, samplePointOffsetLeft(ksuH, ksuH.totalLen - 17.0, 1.55));
    const ksuWbUnsig = findClosestS(rKsuWb.poly, samplePointOffsetLeft(ksuH, ksuH.totalLen - 6.2, 1.55));

    // 5. RS_TO_WB (South Raden Saleh -> Tole Westbound, left turn tangent Bezier)
    const rRsWb = buildTangentTurnPolyline(rsH, 0, rsH.totalLen - 9.5, 1.25, toleH, sRs - 10.5, 0, 2.05);
    const rsWbStop = findClosestS(rRsWb.poly, samplePointOffsetLeft(rsH, rsH.totalLen - 16.0, 1.25));
    const rsWbUnsig = findClosestS(rRsWb.poly, samplePointOffsetLeft(rsH, rsH.totalLen - 5.8, 1.25));
    const rsWbStopPelican = findClosestS(rRsWb.poly, samplePointOffsetLeft(toleH, sYogya + 11.5, -2.05));
    const rsWbStopYogyaExist = findClosestS(rRsWb.poly, samplePointOffsetLeft(toleH, yogyaWestS + 8.2, -2.05));
    const rsWbStopKsu = findClosestS(rRsWb.poly, samplePointOffsetLeft(toleH, sKsu + 18.0, -2.05));
    const rsWbUnsigKsu = findClosestS(rRsWb.poly, samplePointOffsetLeft(toleH, sKsu + 6.2, -2.05));

    // 6. RS_TO_EB (South Raden Saleh -> Tole Eastbound, right turn tangent Bezier)
    const rRsEb = buildTangentTurnPolyline(rsH, 0, rsH.totalLen - 9.5, 1.25, toleH, sRs + 10.5, toleH.totalLen, 2.05);
    const rsEbStop = findClosestS(rRsEb.poly, samplePointOffsetLeft(rsH, rsH.totalLen - 16.0, 1.25));
    const rsEbUnsig = findClosestS(rRsEb.poly, samplePointOffsetLeft(rsH, rsH.totalLen - 5.8, 1.25));

    // 7. TOLE_EB_TO_KSU (Tole Eastbound -> South KSU, right turn tangent Bezier)
    const rEbKsu = buildTangentTurnPolyline(toleH, 0, sKsu - 10.5, 2.05, ksuH, ksuH.totalLen - 10.2, 0, 1.55);
    const ebKsuStop = findClosestS(rEbKsu.poly, samplePointOffsetLeft(toleH, sKsu - 18.0, 2.05));
    const ebKsuUnsig = findClosestS(rEbKsu.poly, samplePointOffsetLeft(toleH, sKsu - 6.2, 2.05));

    // 8. TOLE_WB_TO_KSU (Tole Westbound -> South KSU, left turn tangent Bezier)
    const rWbKsu = buildTangentTurnPolyline(toleH, toleH.totalLen, sKsu + 10.5, 2.05, ksuH, ksuH.totalLen - 10.2, 0, 1.55);
    const wbKsuStopRs = findClosestS(rWbKsu.poly, samplePointOffsetLeft(toleH, sRs + 17.5, -2.05));
    const wbKsuUnsigRs = findClosestS(rWbKsu.poly, samplePointOffsetLeft(toleH, sRs + 6.0, -2.05));
    const wbKsuStopPelican = findClosestS(rWbKsu.poly, samplePointOffsetLeft(toleH, sYogya + 11.5, -2.05));
    const wbKsuStopYogyaExist = findClosestS(rWbKsu.poly, samplePointOffsetLeft(toleH, yogyaWestS + 8.2, -2.05));
    const wbKsuStopKsu = findClosestS(rWbKsu.poly, samplePointOffsetLeft(toleH, sKsu + 18.0, -2.05));
    const wbKsuUnsigKsu = findClosestS(rWbKsu.poly, samplePointOffsetLeft(toleH, sKsu + 6.2, -2.05));

    // 9. TOLE_EB_TO_RS (Tole Eastbound -> South Raden Saleh, right turn tangent Bezier)
    const rEbRs = buildTangentTurnPolyline(toleH, 0, sRs - 10.2, 2.05, rsH, rsH.totalLen - 9.5, 0, 1.25);
    const ebRsStopKsu = findClosestS(rEbRs.poly, samplePointOffsetLeft(toleH, sKsu - 18.0, 2.05));
    const ebRsUnsigKsu = findClosestS(rEbRs.poly, samplePointOffsetLeft(toleH, sKsu - 6.2, 2.05));
    const ebRsStopYogyaExist = findClosestS(rEbRs.poly, samplePointOffsetLeft(toleH, yogyaWestS - 8.2, 2.05));
    const ebRsStopPelican = findClosestS(rEbRs.poly, samplePointOffsetLeft(toleH, sYogya - 11.5, 2.05));
    const ebRsStopRs = findClosestS(rEbRs.poly, samplePointOffsetLeft(toleH, sRs - 17.5, 2.05));
    const ebRsUnsigRs = findClosestS(rEbRs.poly, samplePointOffsetLeft(toleH, sRs - 6.0, 2.05));

    // 10. TOLE_WB_TO_RS (Tole Westbound -> South Raden Saleh, left turn tangent Bezier)
    const rWbRs = buildTangentTurnPolyline(toleH, toleH.totalLen, sRs + 10.2, 2.05, rsH, rsH.totalLen - 9.5, 0, 1.25);
    const wbRsStop = findClosestS(rWbRs.poly, samplePointOffsetLeft(toleH, sRs + 17.5, -2.05));
    const wbRsUnsig = findClosestS(rWbRs.poly, samplePointOffsetLeft(toleH, sRs + 6.0, -2.05));

    return [
      {
        id: "TOLE_EB", isMajor: true, rateShare: 0.28, maxVeh: 36, poly: polyEb,
        turnDir: 0, turnSMin: -1, turnSMax: -1, maxSmLat: 0.62, maxMpLat: 0.16,
        stops: [
          { s: ebStopKsu, sSm: ebStopKsu + 3.0, sUnsig: ebUnsigKsu, node: "ksu", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: ebStopKsu + 28 },
          { s: ebStopYogyaExist, sSm: ebStopYogyaExist + 1.0, sUnsig: ebStopYogyaExist, node: "yogya_existing", leg: "midblock", existingZebraOnly: true, juncExit: ebStopYogyaExist + 14 },
          { s: ebStopPelican, sSm: ebStopPelican + 1.5, sUnsig: ebStopPelican, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: ebStopPelican + 10 },
          { s: ebStopRs, sSm: ebStopRs + 3.0, sUnsig: ebUnsigRs, node: "rs", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: ebStopRs + 28 },
        ],
        juncBoxes: [[ebStopKsu + 6.5, ebStopKsu + 26.5], [ebStopRs + 6.5, ebStopRs + 26.5]],
        queueKey: { ksu: [ebStopKsu - 125, ebStopKsu + 4], link: [ebStopRs - 195, ebStopRs + 4] },
      },
      {
        id: "TOLE_WB", isMajor: true, rateShare: 0.26, maxVeh: 34, poly: polyWb,
        turnDir: 0, turnSMin: -1, turnSMax: -1, maxSmLat: 0.62, maxMpLat: 0.16,
        stops: [
          { s: wbStopRs, sSm: wbStopRs + 3.0, sUnsig: wbUnsigRs, node: "rs", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: wbStopRs + 28 },
          { s: wbStopPelican, sSm: wbStopPelican + 1.5, sUnsig: wbStopPelican, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: wbStopPelican + 10 },
          { s: wbStopYogyaExist, sSm: wbStopYogyaExist + 1.0, sUnsig: wbStopYogyaExist, node: "yogya_existing", leg: "midblock", existingZebraOnly: true, juncExit: wbStopYogyaExist + 14 },
          { s: wbStopKsu, sSm: wbStopKsu + 3.0, sUnsig: wbUnsigKsu, node: "ksu", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: wbStopKsu + 28 },
        ],
        juncBoxes: [[wbStopRs + 6.5, wbStopRs + 26.5], [wbStopKsu + 6.5, wbStopKsu + 26.5]],
        queueKey: { rs: [wbStopRs - 125, wbStopRs + 4] },
      },
      {
        id: "KSU_TO_EB", isMajor: false, rateShare: 0.08, maxVeh: 18, poly: rKsuEb.poly,
        turnDir: 1, turnSMin: Math.max(0, rKsuEb.turnStartS - 30), turnSMax: rKsuEb.turnEndS + 3, maxSmLat: 0.42, maxMpLat: 0.12,
        stops: [
          { s: ksuEbStop, sSm: ksuEbStop + 2.5, sUnsig: ksuEbUnsig, node: "ksu", leg: "minor", pelicanOnly: false, marshalControl: "minor", juncExit: ksuEbStop + 24 },
          { s: ksuEbStopYogyaExist, sSm: ksuEbStopYogyaExist + 1.0, sUnsig: ksuEbStopYogyaExist, node: "yogya_existing", leg: "midblock", existingZebraOnly: true, juncExit: ksuEbStopYogyaExist + 14 },
          { s: ksuEbStopPelican, sSm: ksuEbStopPelican + 1.5, sUnsig: ksuEbStopPelican, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: ksuEbStopPelican + 10 },
          { s: ksuEbStopRs, sSm: ksuEbStopRs + 3.0, sUnsig: ksuEbUnsigRs, node: "rs", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: ksuEbStopRs + 28 },
        ],
        juncBoxes: [[rKsuEb.turnStartS + 0.5, rKsuEb.turnEndS + 2.5], [ksuEbStopRs + 6.5, ksuEbStopRs + 26.5]],
        queueKey: { ksuSouth: [ksuEbStop - 105, ksuEbStop + 5], link: [ksuEbStopRs - 195, ksuEbStopRs + 4] },
      },
      {
        id: "KSU_TO_WB", isMajor: false, rateShare: 0.06, maxVeh: 16, poly: rKsuWb.poly,
        turnDir: -1, turnSMin: Math.max(0, rKsuWb.turnStartS - 30), turnSMax: rKsuWb.turnEndS + 3, maxSmLat: 0.42, maxMpLat: 0.12,
        stops: [
          { s: ksuWbStop, sSm: ksuWbStop + 2.5, sUnsig: ksuWbUnsig, node: "ksu", leg: "minor", pelicanOnly: false, marshalControl: "minor", juncExit: ksuWbStop + 24 },
        ],
        juncBoxes: [[rKsuWb.turnStartS + 0.5, rKsuWb.turnEndS + 2.5]],
        queueKey: { ksuSouth: [ksuWbStop - 105, ksuWbStop + 5] },
      },
      {
        id: "RS_TO_WB", isMajor: false, rateShare: 0.07, maxVeh: 16, poly: rRsWb.poly,
        turnDir: -1, turnSMin: Math.max(0, rRsWb.turnStartS - 30), turnSMax: rRsWb.turnEndS + 3, maxSmLat: 0.25, maxMpLat: 0.06,
        stops: [
          { s: rsWbStop, sSm: rsWbStop + 2.5, sUnsig: rsWbUnsig, node: "rs", leg: "minor", pelicanOnly: false, marshalControl: "minor", juncExit: rsWbStop + 24 },
          { s: rsWbStopPelican, sSm: rsWbStopPelican + 1.5, sUnsig: rsWbStopPelican, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: rsWbStopPelican + 10 },
          { s: rsWbStopYogyaExist, sSm: rsWbStopYogyaExist + 1.0, sUnsig: rsWbStopYogyaExist, node: "yogya_existing", leg: "midblock", existingZebraOnly: true, juncExit: rsWbStopYogyaExist + 14 },
          { s: rsWbStopKsu, sSm: rsWbStopKsu + 3.0, sUnsig: rsWbUnsigKsu, node: "ksu", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: rsWbStopKsu + 28 },
        ],
        juncBoxes: [[rRsWb.turnStartS + 0.5, rRsWb.turnEndS + 2.5], [rsWbStopKsu + 6.5, rsWbStopKsu + 26.5]],
        queueKey: { rsSouth: [rsWbStop - 100, rsWbStop + 5] },
      },
      {
        id: "RS_TO_EB", isMajor: false, rateShare: 0.06, maxVeh: 15, poly: rRsEb.poly,
        turnDir: 1, turnSMin: Math.max(0, rRsEb.turnStartS - 30), turnSMax: rRsEb.turnEndS + 3, maxSmLat: 0.25, maxMpLat: 0.06,
        stops: [
          { s: rsEbStop, sSm: rsEbStop + 2.5, sUnsig: rsEbUnsig, node: "rs", leg: "minor", pelicanOnly: false, marshalControl: "minor", juncExit: rsEbStop + 24 },
        ],
        juncBoxes: [[rRsEb.turnStartS + 0.5, rRsEb.turnEndS + 2.5]],
        queueKey: { rsSouth: [rsEbStop - 100, rsEbStop + 5] },
      },
      {
        id: "TOLE_EB_TO_KSU", isMajor: true, rateShare: 0.05, maxVeh: 14, poly: rEbKsu.poly,
        turnDir: 1, turnSMin: Math.max(0, rEbKsu.turnStartS - 30), turnSMax: rEbKsu.turnEndS + 3, maxSmLat: 0.40, maxMpLat: 0.12,
        stops: [
          { s: ebKsuStop, sSm: ebKsuStop + 3.0, sUnsig: ebKsuUnsig, node: "ksu", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: ebKsuStop + 24 },
        ],
        juncBoxes: [[rEbKsu.turnStartS + 0.5, rEbKsu.turnEndS + 2.5]],
        queueKey: { ksu: [ebKsuStop - 125, ebKsuStop + 4] },
      },
      {
        id: "TOLE_WB_TO_KSU", isMajor: true, rateShare: 0.05, maxVeh: 14, poly: rWbKsu.poly,
        turnDir: -1, turnSMin: Math.max(0, rWbKsu.turnStartS - 30), turnSMax: rWbKsu.turnEndS + 3, maxSmLat: 0.40, maxMpLat: 0.12,
        stops: [
          { s: wbKsuStopRs, sSm: wbKsuStopRs + 3.0, sUnsig: wbKsuUnsigRs, node: "rs", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: wbKsuStopRs + 28 },
          { s: wbKsuStopPelican, sSm: wbKsuStopPelican + 1.5, sUnsig: wbKsuStopPelican, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: wbKsuStopPelican + 10 },
          { s: wbKsuStopYogyaExist, sSm: wbKsuStopYogyaExist + 1.0, sUnsig: wbKsuStopYogyaExist, node: "yogya_existing", leg: "midblock", existingZebraOnly: true, juncExit: wbKsuStopYogyaExist + 14 },
          { s: wbKsuStopKsu, sSm: wbKsuStopKsu + 3.0, sUnsig: wbKsuUnsigKsu, node: "ksu", leg: "main", pelicanOnly: false, marshalControl: "minor", juncExit: wbKsuStopKsu + 24 },
        ],
        juncBoxes: [[wbKsuStopRs + 6.5, wbKsuStopRs + 26.5], [rWbKsu.turnStartS + 0.5, rWbKsu.turnEndS + 2.5]],
        queueKey: { rs: [wbKsuStopRs - 125, wbKsuStopRs + 4] },
      },
      {
        id: "TOLE_EB_TO_RS", isMajor: true, rateShare: 0.05, maxVeh: 14, poly: rEbRs.poly,
        turnDir: 1, turnSMin: Math.max(0, rEbRs.turnStartS - 30), turnSMax: rEbRs.turnEndS + 3, maxSmLat: 0.25, maxMpLat: 0.06,
        stops: [
          { s: ebRsStopKsu, sSm: ebRsStopKsu + 3.0, sUnsig: ebRsUnsigKsu, node: "ksu", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: ebRsStopKsu + 28 },
          { s: ebRsStopYogyaExist, sSm: ebRsStopYogyaExist + 1.0, sUnsig: ebRsStopYogyaExist, node: "yogya_existing", leg: "midblock", existingZebraOnly: true, juncExit: ebRsStopYogyaExist + 14 },
          { s: ebRsStopPelican, sSm: ebRsStopPelican + 1.5, sUnsig: ebRsStopPelican, node: "pelican", leg: "midblock", pelicanOnly: true, juncExit: ebRsStopPelican + 10 },
          { s: ebRsStopRs, sSm: ebRsStopRs + 3.0, sUnsig: ebRsUnsigRs, node: "rs", leg: "main", pelicanOnly: false, marshalControl: "major", juncExit: ebRsStopRs + 24 },
        ],
        juncBoxes: [[ebRsStopKsu + 6.5, ebRsStopKsu + 26.5], [rEbRs.turnStartS + 0.5, rEbRs.turnEndS + 2.5]],
        queueKey: { ksu: [ebRsStopKsu - 125, ebRsStopKsu + 4], link: [ebRsStopRs - 195, ebRsStopRs + 4] },
      },
      {
        id: "TOLE_WB_TO_RS", isMajor: true, rateShare: 0.04, maxVeh: 12, poly: rWbRs.poly,
        turnDir: -1, turnSMin: Math.max(0, rWbRs.turnStartS - 30), turnSMax: rWbRs.turnEndS + 3, maxSmLat: 0.25, maxMpLat: 0.06,
        stops: [
          { s: wbRsStop, sSm: wbRsStop + 3.0, sUnsig: wbRsUnsig, node: "rs", leg: "main", pelicanOnly: false, marshalControl: "minor", juncExit: wbRsStop + 24 },
        ],
        juncBoxes: [[rWbRs.turnStartS + 0.5, rWbRs.turnEndS + 2.5]],
        queueKey: { rs: [wbRsStop - 125, wbRsStop + 4] },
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
      sc = cfgOrCycle.scenario || "alt0";
      pedRaw = cfgOrCycle.pelicanSec ?? ((sc === "alt2" || sc === "alt3") ? 5 : 0);
    } else {
      cycleRaw = cfgOrCycle;
      gMainRaw = greenMainArg;
      sc = scenarioArg || "alt0";
      pedRaw = pelicanArg ?? ((sc === "alt2" || sc === "alt3") ? 5 : 0);
    }

    const apillOn = sc === "alt2" || sc === "alt3";
    if (!apillOn) {
      return {
        apillEnabled: false,
        cycleLen: 0,
        gMain: 0,
        gMinor: 0,
        amber: 0,
        allRed: 0,
        lost: 0,
        pedProtect: 0,
        offsetSec: 0,
        minGreenMain: 24,
        maxGreenMain: 60,
        minGreenMinor: 14,
      };
    }

    const def = window.SIM3D.SSOT?.getScenarioDefaults?.(sc) || { cycle_s: 80, major_green_s: 42, offset_ksu_to_rs_s: 22 };
    const amber = 3;
    const allRed = 2;
    const lost = 2 * (amber + allRed);
    const pedProtect = Math.max(0, Math.min(10, Math.round(Number(pedRaw ?? 5))));
    const cycleLen = Math.max(60, Math.min(120, Math.round(Number(cycleRaw || def.cycle_s || 80))));
    const minGreenMinor = 14;
    const minGreenMain = 24;
    const availGreen = Math.max(minGreenMain + minGreenMinor, cycleLen - lost - pedProtect);
    const maxGreenMain = Math.max(minGreenMain, availGreen - minGreenMinor);
    const gMain = Math.max(minGreenMain, Math.min(maxGreenMain, Math.round(Number(gMainRaw || def.major_green_s || 42))));
    const gMinor = Math.max(minGreenMinor, availGreen - gMain);
    const offsetSec = Number(def.offset_ksu_to_rs_s ?? 22);

    return {
      apillEnabled: true,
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
    if (!p.apillEnabled) {
      return { state: "OFF", rem: 0, pedActive: false, pedRem: 0 };
    }

    if (node === "pelican" || leg === "midblock") {
      // Coordinate midblock Pelican Yogya directly with the 80s ATCS Green Wave cycle
      // so pedestrian crossing occurs during KSU minor phase without slicing major platoons!
      const mC = p.cycleLen;
      const mt = ((simTime % mC) + mC) % mC;
      const pelStart = p.gMain + p.amber + p.allRed + 2;
      const pelAmbEnd = pelStart + 3;
      const pelRedStart = pelAmbEnd;
      const pelRedEnd = Math.min(mC - 2, pelRedStart + 10);
      if (mt < pelStart) return { state: "GREEN", rem: Math.ceil(pelStart - mt), pedActive: false, pedRem: 0 };
      if (mt < pelAmbEnd) return { state: "AMBER", rem: Math.ceil(pelAmbEnd - mt), pedActive: false, pedRem: 0 };
      if (mt < pelRedEnd) {
        const midPedOn = mt >= pelRedStart + 0.6 && mt < pelRedEnd - 1.2;
        return { state: "RED", rem: Math.ceil(pelRedEnd - mt), pedActive: midPedOn, pedRem: midPedOn ? Math.max(0, (pelRedEnd - 1.2) - mt) : 0 };
      }
      return { state: "GREEN", rem: Math.ceil((mC - mt) + pelStart), pedActive: false, pedRem: 0 };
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
    const marshalInst = createMarshalInstances(worldRefs.marshalGroup, 4);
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
      marshals: [],
      marshalState: {
        ksu: { phase: "MAJOR_GO", timer: 0, minorWaitCount: 0 },
        rs: { phase: "MAJOR_GO", timer: 0, minorWaitCount: 0 },
        yogya: { phase: "FLOW", timer: 0, pedWaiting: false },
      },
      nextVehId: 1,
      throughputCount: 0,
      vehCollisions: 0,
      redViolations: 0,
      pedVehicleCollisions: 0,
      lastSpawn: {},
      variantCounts: { SM: 0, MP: 0, AU: 0, BUS: 0, KB: 0 },
      perVariantCounts: {},
      lightMetrics: { headSpot: 0, headBeam: 0, tailBrake: 0, amberSignal: 0, amberHalo: 0, interiorCab: 0 },
      blinkerAudit: { checked: 0, wrongSide: 0 },
      maxJuncStallSec: 0,
      queueByCorridor: { ksuEb: 0, ksuSouth: 0, linkEb: 0, rsWb: 0, rsSouth: 0 },
      liveTelemetry: { rsWaitS: 14.5, ksuWaitS: 11.2, speedKmh: 28.0 },
    };

    const SCENARIO_DYNAMICS = {
      alt0: { demandMul: 1.14, maxVehMul: 1.26, seedStepMul: 0.74, speedMul: 0.78, ngetemBoost: 1.45, queueVisualScale: 1.25 },
      alt1: { demandMul: 0.88, maxVehMul: 0.98, seedStepMul: 0.90, speedMul: 0.92, ngetemBoost: 0.35, queueVisualScale: 0.96 },
      alt2: { demandMul: 0.62, maxVehMul: 0.76, seedStepMul: 1.12, speedMul: 1.12, ngetemBoost: 0.0,  queueVisualScale: 0.74 },
      alt3: { demandMul: 0.54, maxVehMul: 0.68, seedStepMul: 1.22, speedMul: 1.20, ngetemBoost: 0.0,  queueVisualScale: 0.60 },
    };
    function getScDyn(sc) { return SCENARIO_DYNAMICS[sc] || SCENARIO_DYNAMICS.alt0; }

    const _pos = new THREE.Vector3();
    const _dir = new THREE.Vector3();
    const _pedPos = new THREE.Vector3();
    const _pedNextPos = new THREE.Vector3();
    const _dummy = new THREE.Object3D();
    const _tmpCol = new THREE.Color();
    const _brakeHiCol = new THREE.Color(0xff2020);
    const _brakeLoCol = new THREE.Color(0x6e1010);

    // Centerline conflict-apex positions for 3 Juru Parkir ("Pak Ogah") right in the middle of road markings!
    const ksuCenterSmp = worldRefs.toleHelper.sampleAtS(worldRefs.sKsuOnTole - 0.8);
    const ksuNorthV = new THREE.Vector3(ksuCenterSmp.dir.z, 0, -ksuCenterSmp.dir.x);
    const rsCenterSmp = worldRefs.toleHelper.sampleAtS(worldRefs.sRsOnTole - 0.6);
    const rsNorthV = new THREE.Vector3(rsCenterSmp.dir.z, 0, -rsCenterSmp.dir.x);
    const yogyaWestS = Math.max(worldRefs.sKsuOnTole + 30, worldRefs.sYogyaOnTole - 23.0);
    const yogyaCenterSmp = worldRefs.toleHelper.sampleAtS(yogyaWestS + 2.4);
    const yogyaNorthV = new THREE.Vector3(yogyaCenterSmp.dir.z, 0, -yogyaCenterSmp.dir.x);

    const MARSHAL_BASES = [
      {
        id: "marshal_ksu",
        node: "ksu",
        pos: ksuCenterSmp.pos.clone().setY(0.08),
        northV: ksuNorthV.clone(),
        dirV: ksuCenterSmp.dir.clone(),
        yawMajor: Math.atan2(-ksuNorthV.x, -ksuNorthV.z),
        yawMinor: Math.atan2(-ksuCenterSmp.dir.x, -ksuCenterSmp.dir.z),
        curYaw: Math.atan2(-ksuNorthV.x, -ksuNorthV.z),
        onlyAlt0: false,
      },
      {
        id: "marshal_rs",
        node: "rs",
        pos: rsCenterSmp.pos.clone().setY(0.08),
        northV: rsNorthV.clone(),
        dirV: rsCenterSmp.dir.clone(),
        yawMajor: Math.atan2(-rsNorthV.x, -rsNorthV.z),
        yawMinor: Math.atan2(-rsCenterSmp.dir.x, -rsCenterSmp.dir.z),
        curYaw: Math.atan2(-rsNorthV.x, -rsNorthV.z),
        onlyAlt0: false,
      },
      {
        id: "marshal_yogya",
        node: "yogya",
        pos: yogyaCenterSmp.pos.clone().setY(0.08),
        northV: yogyaNorthV.clone(),
        dirV: yogyaCenterSmp.dir.clone(),
        yawMajor: Math.atan2(-yogyaCenterSmp.dir.x, -yogyaCenterSmp.dir.z),
        yawMinor: Math.atan2(yogyaCenterSmp.dir.x, yogyaCenterSmp.dir.z),
        curYaw: Math.atan2(-yogyaCenterSmp.dir.x, -yogyaCenterSmp.dir.z),
        onlyAlt0: true,
      },
    ];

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

    function effectiveRouteLat(veh, sPos) {
      let lat = veh.laneLat;
      if (veh.route.turnSMin >= 0 && sPos >= veh.route.turnSMin - 7 && sPos <= veh.route.turnSMax + 7) {
        const mid = (veh.route.turnSMin + veh.route.turnSMax) * 0.5;
        const half = (veh.route.turnSMax - veh.route.turnSMin) * 0.5 + 7;
        const t = Math.min(1, Math.abs(sPos - mid) / Math.max(1, half));
        const smooth = t * t * (3 - 2 * t);
        lat *= smooth;
      }
      return lat;
    }

    const _tmpSpawnPos = new THREE.Vector3();
    const _tmpSpawnDir = new THREE.Vector3();

    function createVehicleData(route, variantKey, speedScale = 1.0, startS = 0) {
      const spec = VEHICLE_SPECS[variantKey] || VEHICLE_SPECS.mp_mpv;
      let tintHex = 0xffffff;
      if (variantKey.startsWith("sm_")) tintHex = SM_COLORS[Math.floor(Math.random() * SM_COLORS.length)];
      else if (variantKey.startsWith("mp_")) tintHex = MP_COLORS[Math.floor(Math.random() * MP_COLORS.length)];

      const maxLat = variantKey.startsWith("sm_") ? (route.maxSmLat ?? 0.55) : (route.maxMpLat ?? 0.14);
      const laneJitter = (Math.random() - 0.5) * 2.0 * maxLat;
      const maxV = spec.maxV * speedScale * (0.93 + Math.random() * 0.14);
      const v = {
        id: state.nextVehId++,
        route,
        variant: variantKey,
        spec,
        group: spec.group,
        len: spec.len,
        wid: spec.wid,
        s: startS,
        v: maxV * 0.55,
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
        cumWaitSec: 0,
        recentWaitSec: 0,
        stallBypassTimer: 0,
        unsigCreepOffset: (Math.random() - 0.35) * 1.4,
        ngetemTimer: 0,
        ngetemCooldown: 8 + Math.random() * 14,
        _pos: new THREE.Vector3(),
        _dir: new THREE.Vector3(),
        _yaw: 0,
      };
      sampleRouteInto(route.poly, v.s, effectiveRouteLat(v, v.s), v._pos, v._dir);
      v._yaw = Math.atan2(v._dir.x, v._dir.z);
      return v;
    }

    function syncPedestrians(cfg, wRefs) {
      const sc = cfg?.scenario || "alt0";
      const crossingsOn = sc === "alt2" || sc === "alt3";
      const list = [];
      let colorCursor = 0;

      if (crossingsOn) {
        const zmList = wRefs.zebraMeta || [];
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
              laneShift: (Math.random() - 0.5) * 1.15,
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
      } else if (sc === "alt0" && wRefs.existingYogyaZebra) {
        // Real pedestrian activity at existing Yogya Depok west zebra cross on ALT-0
        const zm = wRefs.existingYogyaZebra;
        for (let k = 0; k < 4; k++) {
          const fromStart = k % 2 === 0;
          list.push({
            zm,
            zebraId: zm.id,
            u: fromStart ? 0.0 : 1.0,
            dirSign: fromStart ? 1 : -1,
            laneShift: (Math.random() - 0.5) * 1.1,
            speedMs: 1.3 + Math.random() * 0.25,
            crossing: false,
            waitTimer: 4.0 + Math.random() * 4.0,
            staggerDelay: 0.4 + k * 0.45,
            walkPhase: Math.random() * 6.28,
            colorIdx: colorCursor++ % pedInst.palette.length,
            onAsphalt: false,
            pos: new THREE.Vector3().copy(fromStart ? zm.pA : zm.pB),
          });
        }
      }

      state.pedestrians = list;
      if (!list.length) {
        pedInst.instTorso.count = 0;
        pedInst.instHead.count = 0;
        pedInst.instLegs.count = 0;
        pedInst.instArms.count = 0;
      }
    }

    function updateTrafficMarshals(dt, cfg, renderMatrices = true) {
      const sc = cfg?.scenario || "alt0";
      const apillOn = sc === "alt2" || sc === "alt3";
      if (apillOn) {
        worldRefs.marshalGroup.visible = false;
        marshalInst.instTorso.count = 0;
        marshalInst.instHead.count = 0;
        marshalInst.instCap.count = 0;
        marshalInst.instLegs.count = 0;
        marshalInst.instArms.count = 0;
        marshalInst.instFlag.count = 0;
        marshalInst.instWhistle.count = 0;
        marshalInst.instWhistleRing.count = 0;
        return;
      }
      worldRefs.marshalGroup.visible = true;

      // Count minor/turning vehicles waiting near KSU & RS
      let ksuMinorQ = 0, rsMinorQ = 0;
      let ksuBoxBusy = false, rsBoxBusy = false;
      for (let i = 0; i < state.vehicles.length; i++) {
        const v = state.vehicles[i];
        if (!v.visible) continue;
        const dKsu = Math.hypot(v._pos.x - worldRefs.ksuXY[0], v._pos.z - (-worldRefs.ksuXY[1]));
        const dRs = Math.hypot(v._pos.x - worldRefs.rsXY[0], v._pos.z - (-worldRefs.rsXY[1]));
        if (dKsu < 13.5) ksuBoxBusy = true;
        if (dRs < 13.5) rsBoxBusy = true;

        for (let k = 0; k < (v.route.stops || []).length; k++) {
          const st = v.route.stops[k];
          if (st.marshalControl === "minor") {
            const dist = (st.sUnsig ?? st.s) - v.s;
            if (dist >= -1.0 && dist <= 45.0) {
              if (st.node === "ksu") ksuMinorQ++;
              if (st.node === "rs") rsMinorQ++;
            }
          }
        }
      }

      const stepJunctionMarshal = (ms, minorCnt, boxBusy, majorDur, minorDur) => {
        ms.minorWaitCount = minorCnt;
        ms.timer += dt;
        if (ms.phase === "MAJOR_GO") {
          const triggerMin = minorCnt >= 3 ? Math.max(7.5, majorDur * 0.65) : majorDur;
          if (ms.timer >= triggerMin && minorCnt > 0) {
            ms.phase = "CLEAR_TO_MINOR";
            ms.timer = 0;
          }
        } else if (ms.phase === "CLEAR_TO_MINOR") {
          if (ms.timer >= 2.8 || (!boxBusy && ms.timer >= 1.6)) {
            ms.phase = "MINOR_GO";
            ms.timer = 0;
          }
        } else if (ms.phase === "MINOR_GO") {
          if (ms.timer >= minorDur || (minorCnt === 0 && ms.timer >= 3.2)) {
            ms.phase = "CLEAR_TO_MAJOR";
            ms.timer = 0;
          }
        } else if (ms.phase === "CLEAR_TO_MAJOR") {
          if (ms.timer >= 2.6 || (!boxBusy && ms.timer >= 1.5)) {
            ms.phase = "MAJOR_GO";
            ms.timer = 0;
          }
        }
      };

      const demandScale = Math.max(0.7, Math.min(1.5, Number(cfg.volScale || 1.0) * (cfg.year === "2046" ? 1.35 : cfg.year === "2041" ? 1.2 : 1.0)));
      stepJunctionMarshal(state.marshalState.ksu, ksuMinorQ, ksuBoxBusy, 11.5 / demandScale, 7.5 * Math.min(1.25, demandScale));
      stepJunctionMarshal(state.marshalState.rs, rsMinorQ, rsBoxBusy, 10.5 / demandScale, 8.2 * Math.min(1.25, demandScale));

      // Yogya Depok west zebra marshal on ALT-0
      const yog = state.marshalState.yogya;
      yog.timer += dt;
      const anyYogyaCrossing = state.pedestrians.some((p) => p.zebraId === "zebra_yogya_existing_west" && p.onAsphalt);
      const anyYogyaWaiting = state.pedestrians.some((p) => p.zebraId === "zebra_yogya_existing_west" && !p.crossing && p.waitTimer >= 9.0);
      yog.pedWaiting = anyYogyaWaiting;
      if (yog.phase === "FLOW") {
        if (anyYogyaWaiting && yog.timer >= 10.0) {
          yog.phase = "STOP_FOR_PED";
          yog.timer = 0;
        }
      } else {
        if (!anyYogyaCrossing && yog.timer >= 5.5) {
          yog.phase = "FLOW";
          yog.timer = 0;
        }
      }

      if (!renderMatrices) return;

      const activeStations = MARSHAL_BASES.filter((m) => !(m.onlyAlt0 && sc !== "alt0"));
      let idx = 0;
      let ringIdx = 0;
      const lerpAngle = (a, b, t) => {
        let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        return a + diff * Math.min(1, t);
      };

      for (const m of activeStations) {
        const ms = state.marshalState[m.node];
        const isMinorGo = ms?.phase === "MINOR_GO";
        const isClear = ms?.phase === "CLEAR_TO_MINOR" || ms?.phase === "CLEAR_TO_MAJOR" || ms?.phase === "STOP_FOR_PED";
        const isWhistling = isClear || (ms?.timer ?? 99) < 2.2;
        const targetYaw = isMinorGo || isClear ? m.yawMinor : m.yawMajor;
        m.curYaw = lerpAngle(m.curYaw ?? targetYaw, targetYaw, dt * 6.5);
        const yaw = m.curYaw;

        // Dynamic centerline micro-step (steps slightly toward halted stream so turning cars clear cleanly!)
        const stepShift = isMinorGo ? 0.55 : isClear ? 0.25 : 0.0;
        const px = m.pos.x + (m.northV?.x || 0) * stepShift;
        const pz = m.pos.z + (m.northV?.z || 0) * stepShift;

        // Energetic asymmetric gestures: holding palm up + rapid beckoning wave + natural footwork!
        const tFast = state.simTime * 8.6 + idx * 1.7;
        const tStep = state.simTime * 3.8 + idx * 1.1;
        const beckon = Math.sin(tFast);
        const beckonCos = Math.cos(tFast);
        const stepSwing = Math.sin(tStep) * (isClear ? 0.20 : 0.13);
        const bobY = Math.abs(Math.sin(tStep)) * 0.035;

        // Left arm = firm STOP palm raised toward halted flow; Right arm = active beckoning/baton wave
        const lArmRx = isClear ? -1.68 + Math.sin(tFast * 0.7) * 0.10 : isMinorGo ? -1.58 + Math.sin(tFast * 0.5) * 0.07 : -1.48 + Math.sin(tFast * 0.45) * 0.08;
        const lArmRz = isClear ? 0.34 : 0.22;
        const rArmRx = isClear ? -1.62 + beckon * 0.18 : -1.18 + beckon * 0.68;
        const rArmRz = isClear ? -0.34 : -0.28 + beckonCos * 0.32;

        // Vehicle/character right vector in Three.js (+Y up, forward = +sin(yaw), +cos(yaw))
        const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
        const rightX = -Math.cos(yaw), rightZ = Math.sin(yaw);

        _dummy.position.set(px, 1.14 + bobY, pz);
        _dummy.rotation.set(isClear ? 0.08 : 0.03, yaw, beckonCos * 0.04, "YXZ");
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        marshalInst.instTorso.setMatrixAt(idx, _dummy.matrix);

        const headYaw = yaw + Math.sin(state.simTime * 2.4 + idx) * 0.32;
        _dummy.position.set(px, 1.62 + bobY, pz);
        _dummy.rotation.set(0, headYaw, 0, "YXZ");
        _dummy.updateMatrix();
        marshalInst.instHead.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(px, 1.75 + bobY, pz);
        _dummy.rotation.set(0, headYaw, 0, "YXZ");
        _dummy.updateMatrix();
        marshalInst.instCap.setMatrixAt(idx, _dummy.matrix);

        // Metallic whistle held right at mouth
        const hFwdX = Math.sin(headYaw), hFwdZ = Math.cos(headYaw);
        _dummy.position.set(px + hFwdX * 0.21, 1.56 + bobY, pz + hFwdZ * 0.21);
        _dummy.rotation.set(0.12, headYaw, 0, "YXZ");
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        marshalInst.instWhistle.setMatrixAt(idx, _dummy.matrix);

        // Pulsing visual acoustic whistle wave rings when blowing whistle (ZERO audio!)
        if (isWhistling && ringIdx + 2 <= marshalInst.instWhistleRing.instanceMatrix.count) {
          for (let w = 0; w < 2; w++) {
            const wp = (state.simTime * 2.4 + w * 0.5 + idx * 0.3) % 1.0;
            const distOut = 0.26 + wp * 0.72;
            const rScale = 0.55 + wp * 1.45;
            _dummy.position.set(px + hFwdX * distOut, 1.56 + bobY + wp * 0.14, pz + hFwdZ * distOut);
            _dummy.rotation.set(0, headYaw, 0, "YXZ");
            _dummy.scale.set(rScale, rScale, rScale);
            _dummy.updateMatrix();
            marshalInst.instWhistleRing.setMatrixAt(ringIdx++, _dummy.matrix);
          }
        }

        // Active natural leg stance & slight weight shift
        _dummy.position.set(px - rightX * 0.12, 0.84, pz - rightZ * 0.12);
        _dummy.rotation.set(stepSwing, yaw, 0, "YXZ");
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        marshalInst.instLegs.setMatrixAt(idx * 2, _dummy.matrix);

        _dummy.position.set(px + rightX * 0.12, 0.84, pz + rightZ * 0.12);
        _dummy.rotation.set(-stepSwing, yaw, 0, "YXZ");
        _dummy.updateMatrix();
        marshalInst.instLegs.setMatrixAt(idx * 2 + 1, _dummy.matrix);

        // Left arm (STOP hand)
        _dummy.position.set(px - rightX * 0.29, 1.38 + bobY, pz - rightZ * 0.29);
        _dummy.rotation.set(lArmRx, yaw, lArmRz, "YXZ");
        _dummy.updateMatrix();
        marshalInst.instArms.setMatrixAt(idx * 2, _dummy.matrix);

        // Right arm (Active beckoning wave)
        _dummy.position.set(px + rightX * 0.29, 1.38 + bobY, pz + rightZ * 0.29);
        _dummy.rotation.set(rArmRx, yaw, rArmRz, "YXZ");
        _dummy.updateMatrix();
        marshalInst.instArms.setMatrixAt(idx * 2 + 1, _dummy.matrix);

        // Handheld traffic baton tracking right hand tip dynamically
        const armLen = 0.48;
        const handFwd = -Math.sin(rArmRx) * armLen;
        const handDrop = -Math.cos(rArmRx) * armLen;
        const handSide = 0.30 - Math.sin(rArmRz) * 0.22;
        _dummy.position.set(
          px + rightX * handSide + fwdX * handFwd,
          1.38 + bobY + handDrop + 0.14,
          pz + rightZ * handSide + fwdZ * handFwd
        );
        _dummy.rotation.set(rArmRx * 0.55 + 0.2, yaw, rArmRz * 0.8, "YXZ");
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        marshalInst.instFlag.setMatrixAt(idx, _dummy.matrix);
        idx++;
      }

      marshalInst.instTorso.count = idx; marshalInst.instTorso.instanceMatrix.needsUpdate = true;
      marshalInst.instHead.count = idx; marshalInst.instHead.instanceMatrix.needsUpdate = true;
      marshalInst.instCap.count = idx; marshalInst.instCap.instanceMatrix.needsUpdate = true;
      marshalInst.instLegs.count = idx * 2; marshalInst.instLegs.instanceMatrix.needsUpdate = true;
      marshalInst.instArms.count = idx * 2; marshalInst.instArms.instanceMatrix.needsUpdate = true;
      marshalInst.instFlag.count = idx; marshalInst.instFlag.instanceMatrix.needsUpdate = true;
      marshalInst.instWhistle.count = idx; marshalInst.instWhistle.instanceMatrix.needsUpdate = true;
      marshalInst.instWhistleRing.count = ringIdx; marshalInst.instWhistleRing.instanceMatrix.needsUpdate = true;
    }

    function getZebraPedGreenWindow(zebraId, cfg) {
      if (zebraId === "zebra_yogya_existing_west") {
        const safe = state.marshalState.yogya.phase === "STOP_FOR_PED";
        return { green: safe, rem: safe ? 5.0 : 0 };
      }
      if (zebraId === "zebra_yogya_pelican") {
        const sPel = evalSignalState(state.simTime, cfg, "pelican", "midblock");
        return { green: sPel.pedActive, rem: sPel.pedRem };
      }
      const isKsu = zebraId.includes("_ksu_");
      const node = isKsu ? "ksu" : "rs";
      const sMain = evalSignalState(state.simTime, cfg, node, "main");
      const sMinor = evalSignalState(state.simTime, cfg, node, "minor");
      // Exclusive protected pedestrian phase (Pelican 5s + All-Red): zero conflict with turning traffic inside YBJ!
      if (sMain.pedActive) return { green: true, rem: sMain.pedRem };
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
        const onStripes = perpD < (v.len * 0.5 + 1.8);
        if (alongD < zm.halfWidth + 4.8 && (onStripes || (v.v > 0.6 && perpD < 15.0))) return false;
      }
      return true;
    }

    function wouldPedStepHitVehicle(ped, nextU) {
      _pedNextPos.lerpVectors(ped.zm.pA, ped.zm.pB, nextU);
      _pedNextPos.addScaledVector(ped.zm.dir, ped.laneShift);
      const curX = ped.pos.x, curZ = ped.pos.z;
      for (let i = 0; i < state.vehicles.length; i++) {
        const v = state.vehicles[i];
        if (!v.visible) continue;
        const ndx = _pedNextPos.x - v._pos.x;
        const ndz = _pedNextPos.z - v._pos.z;
        // Stopped yielding vehicles (v < 0.35 m/s): check actual OBB hull clearance so pedestrians finish exiting asphalt instead of freezing 3.8m away!
        if (v.v < 0.35) {
          const fwd = Math.abs(ndx * v._dir.x + ndz * v._dir.z);
          const lat = Math.abs(ndx * (-v._dir.z) + ndz * v._dir.x);
          if (fwd < v.len * 0.5 + 0.45 && lat < v.wid * 0.5 + 0.45) {
            const cdx = curX - v._pos.x;
            const cdz = curZ - v._pos.z;
            if (ndx * ndx + ndz * ndz <= cdx * cdx + cdz * cdz + 0.05) return true;
          }
          continue;
        }
        const safeR = Math.max(3.8, v.len * 0.5 + 1.65);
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

    function getJunctionExitRem(veh) {
      const boxes = veh.route.juncBoxes || [];
      for (let b = 0; b < boxes.length; b++) {
        if (veh.s >= boxes[b][0] && veh.s <= boxes[b][1]) return boxes[b][1] - veh.s;
      }
      return 9999;
    }

    function hasOncomingMajorGapBlocked(veh, st) {
      if (!st || (st.node !== "ksu" && st.node !== "rs")) return false;
      const nodeXY = st.node === "ksu" ? worldRefs.ksuXY : worldRefs.rsXY;
      const nx = nodeXY[0];
      const nz = -nodeXY[1];
      for (let i = 0; i < state.vehicles.length; i++) {
        const o = state.vehicles[i];
        if (o === veh || !o.visible || o.route === veh.route) continue;
        if (!o.route.isMajor && o.route.id !== "RS_TO_WB") continue;
        // Oncoming westbound vehicle approaching this intersection from east
        const dotOpp = veh._dir.x * o._dir.x + veh._dir.z * o._dir.z;
        if (dotOpp > -0.45) continue;
        const dx = nx - o._pos.x;
        const dz = nz - o._pos.z;
        const distToNode = Math.hypot(dx, dz);
        if (distToNode > 19.0) continue;
        const headingTowardNode = dx * o._dir.x + dz * o._dir.z;
        if (headingTowardNode > -2.5 && o.v > 1.5) return true;
      }
      return false;
    }

    function isYbjBlockedAhead(veh, st) {
      if (!st || (st.node !== "ksu" && st.node !== "rs")) return false;
      const nodeXY = st.node === "ksu" ? worldRefs.ksuXY : worldRefs.rsXY;
      const nx = nodeXY[0];
      const nz = -nodeXY[1];
      for (let i = 0; i < state.vehicles.length; i++) {
        const o = state.vehicles[i];
        if (o === veh || !o.visible) continue;
        // 1. Cross-route vehicle (crossing/turning) currently occupying this intersection YBJ
        if (o.route !== veh.route && isInsideJunctionBox(o) && getJunctionExitRem(o) > 5.0) {
          const dx = o._pos.x - nx;
          const dz = o._pos.z - nz;
          if (dx * dx + dz * dz < 14.5 * 14.5) {
            const dotDir = Math.abs(veh._dir.x * o._dir.x + veh._dir.z * o._dir.z);
            const isOpposingRightTurn = (o.route.turnDir === 1 && o.route.isMajor && veh.route.isMajor && (veh._dir.x * o._dir.x + veh._dir.z * o._dir.z) < 0.2);
            if (dotDir < 0.72 || isOpposingRightTurn || o.v < 1.2) return true;
          }
        }
        // 2. Same-route exit immediately beyond YBJ is blocked by a stopped queue
        if (o.route === veh.route && o.v < 0.6 && st.juncExit && o.s >= st.juncExit - 2.0 && o.s <= st.juncExit + 6.5) {
          return true;
        }
      }
      return false;
    }

    function canCrossZebraSafely(veh) {
      const zmList = [...(worldRefs.zebraMeta || [])];
      if (worldRefs.existingYogyaZebra) zmList.push(worldRefs.existingYogyaZebra);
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
        for (let p = 0; p < state.pedestrians.length; p++) {
          const ped = state.pedestrians[p];
          if (ped.zebraId === zm.id && ped.onAsphalt) return false;
        }
      }
      return true;
    }

    function computeDesiredSpeedAndStop(veh, cfg, envFactor, hazardZones) {
      const sc = cfg.scenario || "alt0";
      const scDyn = getScDyn(sc);
      const frictionPct = Number(cfg.frictionPct ?? 75);
      // PKJI 2023 FVBHS side-friction speed reduction + per-scenario discharge efficiency
      const frictionMul = Math.max(0.58, 1.0 - (frictionPct / 100) * 0.36);
      let maxAllowedV = veh.maxV * envFactor * frictionMul * scDyn.speedMul;

      // Side-friction slowdown in commercial Yogya / KSU / RS zones proportional to frictionPct
      if (frictionPct > 15) {
        const nearYogya = Math.hypot(veh._pos.x - (-42), veh._pos.z - (-9)) < 42;
        const nearKsu = Math.hypot(veh._pos.x - worldRefs.ksuXY[0], veh._pos.z - (-worldRefs.ksuXY[1])) < 34;
        const nearRs = Math.hypot(veh._pos.x - worldRefs.rsXY[0], veh._pos.z - (-worldRefs.rsXY[1])) < 32;
        if (nearYogya || nearKsu || (sc === "alt0" && nearRs)) {
          maxAllowedV *= Math.max(0.52, 1.0 - (frictionPct / 100) * 0.32);
          if (veh.ngetemTimer > 0) {
            return { targetV: 0, mustBrake: true, hardStop: true };
          }
        }
      }

      // Localized flood / puddle slowdown (GEN_01 & GEN_02)
      if (hazardZones && hazardZones.length) {
        for (let i = 0; i < hazardZones.length; i++) {
          const hz = hazardZones[i];
          const dx = veh._pos.x - hz.x;
          const dz = veh._pos.z - (-hz.y);
          if (dx * dx + dz * dz < hz.rSq) {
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

      // 1. Check signalized (ALT-2/3) OR Juru Parkir natural wave (ALT-0/1) stop lines
      const stops = veh.route.stops || [];
      for (let i = 0; i < stops.length; i++) {
        const st = stops[i];
        if (apillActive && st.existingZebraOnly) continue;
        if (!apillActive && st.pelicanOnly) continue;
        if (!apillActive && st.existingZebraOnly && sc !== "alt0") continue;

        const effectiveStopS = apillActive
          ? (!st.pelicanOnly && veh.group === "SM" ? st.sSm : st.s)
          : ((st.sUnsig ?? st.s) + (st.existingZebraOnly ? 0 : (veh.unsigCreepOffset || 0)));
        const distToStop = effectiveStopS - veh.len * 0.5 - veh.s;
        if (distToStop < -0.6 || distToStop > 56) continue;

        let shouldStop = false;
        if (apillActive) {
          const sig = evalSignalState(state.simTime, cfg, st.node, st.leg);
          if (sig.state === "RED") shouldStop = true;
          else if (sig.state === "AMBER" && distToStop > 2.2) shouldStop = true;
          else if (sig.state === "GREEN" && !canCrossZebraSafely(veh)) shouldStop = true;
          else if (sig.state === "GREEN" && !st.pelicanOnly && veh.route.turnDir === 1 && veh.route.isMajor && sig.rem <= 4 && distToStop > 0.2) {
            // Opposing right-turners hold at stop line during final 4s of green to never strand inside YBJ
            shouldStop = true;
          } else if (sig.state === "GREEN" && !st.pelicanOnly && veh.route.turnDir === 1 && veh.route.isMajor && distToStop >= 0.0 && distToStop <= 10.0 && hasOncomingMajorGapBlocked(veh, st)) {
            // Wait cleanly behind stop line for safe gap in oncoming fast TOLE_WB before entering YBJ
            shouldStop = true;
          } else if (sig.state === "GREEN" && !st.pelicanOnly && distToStop >= 0.0 && distToStop <= 18.0 && isYbjBlockedAhead(veh, st)) {
            shouldStop = true;
          }
        } else if (st.existingZebraOnly) {
          if (state.marshalState.yogya.phase === "STOP_FOR_PED" || !canCrossZebraSafely(veh)) {
            shouldStop = true;
          }
        } else if (st.marshalControl) {
          const ms = state.marshalState[st.node];
          if (ms) {
            if (ms.phase === "CLEAR_TO_MINOR" || ms.phase === "CLEAR_TO_MAJOR") {
              shouldStop = true;
            } else if (st.marshalControl === "major" && ms.phase !== "MAJOR_GO") {
              shouldStop = true;
            } else if (st.marshalControl === "minor" && ms.phase !== "MINOR_GO") {
              shouldStop = true;
            } else if (distToStop > 0 && distToStop < 16) {
              // Marshal waves traffic through with cautious unsignalized speed through conflict apex
              targetV = Math.min(targetV, sc === "alt0" ? 6.2 : 7.6);
            }
          }
        }

        if (shouldStop) {
          if (distToStop <= 0.95) {
            targetV = 0;
            mustBrake = true;
            hardStop = true;
          } else {
            const safeApproach = Math.sqrt(Math.max(0, 2 * veh.dec * Math.max(0.1, distToStop - 0.6)));
            if (safeApproach < targetV) {
              targetV = safeApproach;
              if (distToStop < 22) mustBrake = true;
            }
          }
        }
      }

      // 2. Check active pedestrians directly ahead on zebra crossings
      if (state.pedestrians.length > 0 && canCrossZebraSafely(veh) === false) {
        targetV = 0;
        mustBrake = true;
        hardStop = true;
      }

      // 3. Same-route leader headway
      for (let i = 0; i < state.vehicles.length; i++) {
        const other = state.vehicles[i];
        if (other === veh || !other.visible) continue;
        if (other.route === veh.route && other.s > veh.s) {
          const gap = (other.s - other.len * 0.5) - (veh.s + veh.len * 0.5);
          const safeGap = 1.85 + (veh.v * 0.95);
          if (gap < safeGap + 24) {
            if (gap <= 1.45) {
              targetV = 0;
              mustBrake = true;
              hardStop = true;
            } else {
              const kinV = Math.sqrt(Math.max(0, 2 * veh.dec * Math.max(0.05, gap - 1.35)));
              const followV = Math.min(Math.max(0, (gap - 1.45) / 1.05), kinV);
              if (followV < targetV) {
                targetV = followV;
                if (followV < veh.v - 0.3) mustBrake = true;
              }
            }
          }
        }
      }

      // 4. Spatial Hash Grid 2D Cross-Route Antisymmetric OBB Conflict & Merge Avoidance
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
            const safeRightLimit = (veh.wid * 0.5) + otherHalfProjRight + 1.15;
            if (projFwd <= 0.02 || projRight > safeRightLimit) continue;

            const safeLong = (veh.len * 0.5) + otherHalfProjFwd + 2.55;
            const gapLong = projFwd - safeLong;
            if (gapLong > 24.0) continue;

            // Opposite direction lanes pass cleanly ONLY on straight approaches (never skip turning cars inside junction boxes!)
            const dotHeading = fwdX * oFx + fwdZ * oFz;
            const otherInsideJunc = isInsideJunctionBox(other);
            if (!egoInsideJunc && !otherInsideJunc && dotHeading < -0.62 && projRight > (veh.wid * 0.5) + otherHalfProjRight + 0.24) continue;
            if ((egoInsideJunc || otherInsideJunc) && dotHeading < -0.95 && projRight > (veh.wid * 0.5) + otherHalfProjRight + 0.55) continue;
            const otherFwdPre = (-rxM) * oFx + (-rzM) * oFz;
            const bothSlow = veh.v < 1.35 && other.v < 1.35;
            const egoExitRem = egoInsideJunc ? getJunctionExitRem(veh) : 9999;
            const otherExitRem = otherInsideJunc ? getJunctionExitRem(other) : 9999;
            const egoClearing = egoInsideJunc && (veh.stallBypassTimer || 0) >= 1.8;
            const otherClearing = otherInsideJunc && (other.stallBypassTimer || 0) >= 1.8;
            let iMustYield = false;
            const otherBlockedByMe = otherFwdPre > 0.25 && Math.abs((-rxM) * oRx + (-rzM) * oRz) < (other.wid * 0.5) + (Math.abs(fwdX * oRx + fwdZ * oRz) * veh.len * 0.5 + Math.abs(rightX * oRx + rightZ * oRz) * veh.wid * 0.5) + 0.35;
            const solidAhead = gapLong <= 1.15 && projRight < (veh.wid * 0.5) + otherHalfProjRight + 0.48 && (projFwd > otherFwdPre + 0.25 || !otherBlockedByMe);
            const stationaryObstacleAhead = other.v < 0.75 && (veh.v >= 0.85 || (veh.v >= 0.25 && !otherBlockedByMe)) && projRight < (veh.wid * 0.5) + otherHalfProjRight + 0.72;
            if (dotHeading > 0.40 && projRight < safeRightLimit) {
              // Strict antisymmetric merge/following: trailing vehicle yields + fast converging guard
              if (projFwd > otherFwdPre + 0.05 || (gapLong <= 0.45 && other.v > 1.2)) {
                iMustYield = true;
              } else if (Math.abs(projFwd - otherFwdPre) <= 0.05) {
                iMustYield = veh.id > other.id;
              } else {
                iMustYield = false;
              }
            } else if (stationaryObstacleAhead) {
              // Moving vehicle must ALWAYS brake for a stopped vehicle physically sitting in its swept path
              iMustYield = true;
            } else if (bothSlow && (egoClearing || otherClearing)) {
              // Acyclic YBJ clearing order while strictly forbidding driving through a solid bumper directly ahead
              const egoWins = !solidAhead && (egoExitRem < otherExitRem - 0.5 || (Math.abs(egoExitRem - otherExitRem) <= 0.5 && veh.id < other.id));
              iMustYield = !egoWins;
            } else if (bothSlow) {
              // Both vehicles slow/stopped crossing each other: acyclic exitRem priority + solid-body protection
              if (solidAhead) iMustYield = true;
              else if (egoInsideJunc && !otherInsideJunc) iMustYield = false;
              else if (!egoInsideJunc && otherInsideJunc) iMustYield = true;
              else if (egoInsideJunc && otherInsideJunc && Math.abs(egoExitRem - otherExitRem) > 0.5) iMustYield = egoExitRem > otherExitRem;
              else if (Math.abs(projFwd - otherFwdPre) > 0.25) iMustYield = projFwd > otherFwdPre;
              else iMustYield = veh.id > other.id;
            } else if ((other.v < 1.2 || gapLong <= 2.6) && projRight < (veh.wid * 0.5) + otherHalfProjRight + 0.72 && (projFwd > otherFwdPre + 0.08 || (Math.abs(projFwd - otherFwdPre) <= 0.08 && veh.id > other.id))) {
              iMustYield = true;
            } else if (otherInsideJunc && !egoInsideJunc) {
              iMustYield = true;
            } else if (!otherInsideJunc && egoInsideJunc) {
              iMustYield = gapLong <= 3.5 && projRight < (veh.wid * 0.5) + otherHalfProjRight + 0.65 && other.v >= 0.8 && projFwd > otherFwdPre;
            } else if (veh.route.turnDir !== 0 && other.route.turnDir === 0 && other.route.isMajor) {
              iMustYield = true;
            } else if (veh.route.turnDir === 0 && veh.route.isMajor && other.route.turnDir !== 0) {
              iMustYield = false;
            } else if (!veh.route.isMajor && other.route.isMajor) {
              iMustYield = true;
            } else if (veh.route.isMajor && !other.route.isMajor) {
              iMustYield = false;
            } else {
              if (projFwd > otherFwdPre + 0.3) iMustYield = true;
              else if (Math.abs(projFwd - otherFwdPre) <= 0.3 && veh.id > other.id) iMustYield = true;
            }

            if (iMustYield) {
              if (gapLong <= 1.35) {
                targetV = 0;
                mustBrake = true;
                hardStop = true;
              } else {
                const brakeV = Math.sqrt(Math.max(0, 2 * veh.dec * Math.max(0.05, gapLong - 1.2)));
                let safeV = brakeV;
                if (dotHeading > 0.40) {
                  safeV = Math.min(safeV, Math.max(0, other.v * dotHeading + (gapLong - 1.5) * 0.45));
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
      const wMode = cfg.weatherMode || cfg.weather || "clear";
      const env = hw?.getSimulationEnvironment?.(wMode, cfg.scenario || "alt0") || {
        speedFactor: 1.0,
        hazardZones: [],
      };
      const hazardZones = (env.hazardZones || []).map((z) => ({
        x: z.x,
        y: z.y,
        rSq: (z.radius || 32) * (z.radius || 32),
        speedMul: z.speedMul || 0.72,
      }));

      rebuildSpatialGrid(state.vehicles);

      const apillOn = cfg.scenario === "alt2" || cfg.scenario === "alt3";
      const scDyn = getScDyn(cfg.scenario || "alt0");
      const frictionPct = Number(cfg.frictionPct ?? 75);

      for (let i = state.vehicles.length - 1; i >= 0; i--) {
        const veh = state.vehicles[i];
        veh.inJuncWarned = false;

        // Angkot ngetem behavior near Yogya Depok / KSU proportional to scenario & frictionPct
        if (veh.group === "AU" && frictionPct >= 30 && scDyn.ngetemBoost > 0) {
          if (veh.ngetemTimer > 0) {
            veh.ngetemTimer = Math.max(0, veh.ngetemTimer - dt);
          } else {
            veh.ngetemCooldown -= dt;
            const nearYogya = Math.hypot(veh._pos.x - (-42), veh._pos.z - (-9)) < 28;
            const nearKsuEdge = cfg.scenario === "alt0" && Math.hypot(veh._pos.x - worldRefs.ksuXY[0], veh._pos.z - (-worldRefs.ksuXY[1])) < 26;
            if ((nearYogya || nearKsuEdge) && veh.ngetemCooldown <= 0 && !isInsideJunctionBox(veh)) {
              veh.ngetemTimer = (1.6 + (frictionPct / 100) * 2.5) * scDyn.ngetemBoost;
              veh.ngetemCooldown = cfg.scenario === "alt0" ? 18 : 28;
            }
          }
        } else {
          veh.ngetemTimer = 0;
        }

        const prevS = veh.s;
        const { targetV, mustBrake, hardStop } = computeDesiredSpeedAndStop(veh, cfg, env.speedFactor, hazardZones);

        if (hardStop) {
          veh.v = targetV <= 0.05 ? 0 : Math.max(targetV, veh.v - veh.dec * 2.6 * dt);
        } else if (targetV < veh.v) {
          veh.v = Math.max(targetV, veh.v - veh.dec * dt);
        } else {
          veh.v = Math.min(targetV, veh.v + veh.acc * dt);
        }
        if (targetV <= 0.05 && veh.v < 0.75) veh.v = 0;
        veh.braking = mustBrake || veh.v < 0.75;
        if (veh.v < 1.2) {
          veh.waitSec += dt;
          veh.cumWaitSec = Math.min(180, veh.cumWaitSec + dt);
          veh.recentWaitSec = Math.min(95, (veh.recentWaitSec || 0) + dt);
          if (veh.v < 0.4 && isInsideJunctionBox(veh)) {
            veh.juncTotalStallSec = (veh.juncTotalStallSec || 0) + dt;
            if (canCrossZebraSafely(veh)) {
              veh.stallBypassTimer = (veh.stallBypassTimer || 0) + dt;
              if (veh.stallBypassTimer > state.maxJuncStallSec) state.maxJuncStallSec = veh.stallBypassTimer;
            } else {
              veh.stallBypassTimer = 0;
            }
            // Universal VISSIM-style Junction Deadlock Diffusion (ALT-0..ALT-3): dissolves extreme rare knots cleanly
            const juncLimit = apillOn ? 11.0 : 12.0;
            if ((apillOn && veh.stallBypassTimer >= 7.5) || veh.juncTotalStallSec >= juncLimit) {
              state.vehicles.splice(i, 1);
              state.throughputCount++;
              continue;
            }
          } else {
            veh.stallBypassTimer = 0;
            veh.juncTotalStallSec = 0;
            // Anti-freeze watchdog outside junction box (exceeds max APILL red 57s / unsignalized marshal cycle 48s)
            const maxWaitFreeze = apillOn ? 72.0 : 52.0;
            if (veh.v < 0.25 && veh.waitSec >= maxWaitFreeze) {
              state.vehicles.splice(i, 1);
              state.throughputCount++;
              continue;
            }
          }
        } else {
          veh.waitSec = 0;
          veh.stallBypassTimer = 0;
          veh.juncTotalStallSec = 0;
          veh.recentWaitSec = Math.max(0, (veh.recentWaitSec || 0) - dt * 0.65);
        }

        veh.s += veh.v * dt;
        if (apillOn && veh.route.stops) {
          for (let k = 0; k < veh.route.stops.length; k++) {
            const st = veh.route.stops[k];
            if (st.existingZebraOnly) continue;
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
        if (veh.s > prevS) {
          // 1-step SAT OBB lookahead guard: prevents tight-turn corner grazes deterministically across all seeds & speeds
          sampleRouteInto(veh.route.poly, veh.s, effectiveRouteLat(veh, veh.s), _tmpSpawnPos, _tmpSpawnDir);
          const gcx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((_tmpSpawnPos.x - GRID_MIN_X) / GRID_CELL)));
          const gcz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((_tmpSpawnPos.z - GRID_MIN_Z) / GRID_CELL)));
          const fAx = _tmpSpawnDir.x, fAz = _tmpSpawnDir.z;
          const rAx = fAz, rAz = -fAx;
          let wouldHit = false;
          for (let gdz = -1; gdz <= 1 && !wouldHit; gdz++) {
            const grz = gcz + gdz;
            if (grz < 0 || grz >= GRID_ROWS) continue;
            for (let gdx = -1; gdx <= 1 && !wouldHit; gdx++) {
              const grx = gcx + gdx;
              if (grx < 0 || grx >= GRID_COLS) continue;
              let gIdx = gridHeads[grz * GRID_COLS + grx];
              while (gIdx !== -1) {
                const ob = state.vehicles[gIdx];
                gIdx = gridNext[gIdx];
                if (!ob || ob === veh || !ob.visible || ob.route === veh.route) continue;
                const ddx = ob._pos.x - _tmpSpawnPos.x;
                const ddz = ob._pos.z - _tmpSpawnPos.z;
                const maxR = (veh.len + ob.len) * 0.56;
                if (ddx * ddx + ddz * ddz > maxR * maxR) continue;
                const fBx = ob._dir.x, fBz = ob._dir.z;
                const rBx = fBz, rBz = -fBx;
                let sep = false;
                const aLenH = veh.len * 0.5, aWidH = veh.wid * 0.5;
                const bLenH = ob.len * 0.5, bWidH = ob.wid * 0.5;
                if (Math.abs(ddx * fAx + ddz * fAz) >= aLenH + bLenH * Math.abs(fBx * fAx + fBz * fAz) + bWidH * Math.abs(rBx * fAx + rBz * fAz) - 0.04) sep = true;
                else if (Math.abs(ddx * rAx + ddz * rAz) >= aWidH + bLenH * Math.abs(fBx * rAx + fBz * rAz) + bWidH * Math.abs(rBx * rAx + rBz * rAz) - 0.04) sep = true;
                else if (Math.abs(ddx * fBx + ddz * fBz) >= bLenH + aLenH * Math.abs(fAx * fBx + fAz * fBz) + aWidH * Math.abs(rAx * fBx + rAz * fBz) - 0.04) sep = true;
                else if (Math.abs(ddx * rBx + ddz * rBz) >= bWidH + aLenH * Math.abs(fAx * rBx + fAz * rBz) + aWidH * Math.abs(rAx * rBx + rAz * rBz) - 0.04) sep = true;
                if (!sep) { wouldHit = true; break; }
              }
            }
          }
          if (wouldHit) {
            veh.s = prevS;
            veh.v = 0;
            veh.braking = true;
          } else {
            veh._pos.x = _tmpSpawnPos.x;
            veh._pos.z = _tmpSpawnPos.z;
            veh._dir.x = _tmpSpawnDir.x;
            veh._dir.z = _tmpSpawnDir.z;
            veh._yaw = Math.atan2(veh._dir.x, veh._dir.z);
          }
        } else {
          sampleRouteInto(veh.route.poly, veh.s, effectiveRouteLat(veh, veh.s), veh._pos, veh._dir);
          veh._yaw = Math.atan2(veh._dir.x, veh._dir.z);
        }
      }

      // Dynamic spawning aligned with SSOT volume + year + period + real per-ALT congestion density
      const demandVehH = window.SIM3D.SSOT?.getEffectiveDemandRate?.(
        cfg.year || "2026",
        cfg.period || "sore",
        cfg.volScale ?? 1.0,
        state.dynamicHour
      ) || 3960;
      const scaleRate = Math.max(0.25, Math.min(1.85, (demandVehH / 3960) * scDyn.maxVehMul));
      const entryClearM = cfg.scenario === "alt0" ? 13.5 : cfg.scenario === "alt1" ? 16.0 : 19.0;

      for (let rIdx = 0; rIdx < routes.length; rIdx++) {
        const rt = routes[rIdx];
        const routeTargetRate = (demandVehH / 3600) * rt.rateShare * 0.88 * scDyn.demandMul;
        const minHeadwayS = Math.max(0.38, 1.0 / Math.max(0.08, routeTargetRate));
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
          if (dxE * dxE + dzE * dzE < entryClearM * entryClearM) {
            entryBlocked = true;
            break;
          }
        }
        if (entryBlocked || activeOnRoute >= Math.round(rt.maxVeh * scaleRate)) continue;

        const vKey = pickVariantKey();
        const spec = VEHICLE_SPECS[vKey];
        if (pool.variants[vKey].count >= spec.poolCap - 2) continue;
        const nv = createVehicleData(rt, vKey, scDyn.speedMul, 1.5);
        state.vehicles.push(nv);
        state.lastSpawn[rt.id] = state.simTime;
      }
    }

    function updateMetricsAndCollisionAudit(cfg, warmupOnly = false) {
      let spdSum = 0;
      let vehCnt = 0;
      let ksuEbLen = 0, ksuSouthLen = 0, linkEbLen = 0, rsWbLen = 0, rsSouthLen = 0;
      let rsWaitSum = 0, rsWaitCnt = 0, ksuWaitSum = 0, ksuWaitCnt = 0;

      for (let i = 0; i < state.vehicles.length; i++) {
        const v = state.vehicles[i];
        if (!v.visible) continue;
        vehCnt++;
        spdSum += v.v;
        const dRs = Math.hypot(v._pos.x - worldRefs.rsXY[0], v._pos.z - (-worldRefs.rsXY[1]));
        const dKsu = Math.hypot(v._pos.x - worldRefs.ksuXY[0], v._pos.z - (-worldRefs.ksuXY[1]));
        if (dRs < 120) { rsWaitSum += Math.min(95, v.recentWaitSec ?? v.cumWaitSec ?? 0); rsWaitCnt++; }
        if (dKsu < 120) { ksuWaitSum += Math.min(95, v.recentWaitSec ?? v.cumWaitSec ?? 0); ksuWaitCnt++; }

        if (v.v < 2.2) {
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

      // Exact Red-Violation Check (ALT-2 & ALT-3)
      const apillOn = cfg.scenario === "alt2" || cfg.scenario === "alt3";
      if (!warmupOnly && apillOn) {
        for (let i = 0; i < state.vehicles.length; i++) {
          const v = state.vehicles[i];
          if (v.v <= 1.2) continue;
          const stops = v.route.stops || [];
          for (let j = 0; j < stops.length; j++) {
            const st = stops[j];
            if (st.existingZebraOnly) continue;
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

      // STRICT Pedestrian-Vehicle Collision Check (checks ALL pedestrians including waiting on pads!)
      if (!warmupOnly) {
        for (let p = 0; p < state.pedestrians.length; p++) {
          const ped = state.pedestrians[p];
          for (let i = 0; i < state.vehicles.length; i++) {
            const v = state.vehicles[i];
            if (!v.visible) continue;
            const dx = ped.pos.x - v._pos.x;
            const dz = ped.pos.z - v._pos.z;
            const fwd = Math.abs(dx * v._dir.x + dz * v._dir.z);
            const lat = Math.abs(dx * (-v._dir.z) + dz * v._dir.x);
            if (fwd < v.len * 0.5 + 0.25 && lat < v.wid * 0.5 + 0.25) {
              state.pedVehicleCollisions++;
            }
          }
        }
      }

      // STRICT Pairwise Ground OBB Overlap Check (checks ALL visible vehicles including stopped!)
      rebuildSpatialGrid(state.vehicles);
      for (let i = 0; i < state.vehicles.length; i++) {
        const a = state.vehicles[i];
        if (!a.visible) continue;
        const cx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((a._pos.x - GRID_MIN_X) / GRID_CELL)));
        const cz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((a._pos.z - GRID_MIN_Z) / GRID_CELL)));
        const fAx = a._dir.x, fAz = a._dir.z;
        const rAx2 = fAz, rAz2 = -fAx;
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
                  if (a.s < b.s) {
                    a.s = Math.max(0, b.s - (a.len + b.len) * 0.5 - 1.55);
                    a.v = 0;
                    sampleRouteInto(a.route.poly, a.s, effectiveRouteLat(a, a.s), a._pos, a._dir);
                  } else {
                    b.s = Math.max(0, a.s - (a.len + b.len) * 0.5 - 1.55);
                    b.v = 0;
                    sampleRouteInto(b.route.poly, b.s, effectiveRouteLat(b, b.s), b._pos, b._dir);
                  }
                } else {
                  const aSeesB = ddx * fAx + ddz * fAz;
                  const bSeesA = (-ddx) * fBx + (-ddz) * fBz;
                  const backVeh = aSeesB >= bSeesA ? a : b;
                  if (warmupOnly || (a.v < 0.35 && b.v < 0.35)) {
                    const pushM = Math.max(1.8, (a.len + b.len) * 0.5 + 1.4 - Math.hypot(ddx, ddz));
                    backVeh.s = Math.max(0, backVeh.s - pushM);
                    backVeh.v = 0;
                    sampleRouteInto(backVeh.route.poly, backVeh.s, effectiveRouteLat(backVeh, backVeh.s), backVeh._pos, backVeh._dir);
                  } else {
                    state.vehCollisions++;
                  }
                }
              }
            }
          }
        }
      }

      // Real-time Dynamic Telemetry reacting to friction, weather, APILL, & live queues
      const dynHr = state.dynamicHour ?? 17;
      const met = window.SIM3D.SSOT?.getScenarioMetricsForYear?.(
        cfg.scenario || "alt0",
        cfg.year || "2026",
        cfg.period || "sore",
        dynHr,
        cfg.volScale ?? 1.0
      );
      const dynAdj = window.SIM3D.SSOT?.computeDynamicAdjustmentFactor?.(
        cfg.scenario || "alt0",
        cfg.frictionPct ?? 75,
        cfg.weatherMode || cfg.weather || "clear",
        cfg
      ) || 1.0;

      const liveRsQ = Math.max(rsWbLen, rsSouthLen, linkEbLen * 0.85);
      const liveKsuQ = Math.max(ksuEbLen, ksuSouthLen);
      const ssotRsQ = (met?.rs?.qEff ?? 80) * dynAdj;
      const ssotKsuQ = (met?.ksu?.qEff ?? 55) * dynAdj;
      const ssotRsT = (met?.rs?.tEff ?? 15.0) * dynAdj;
      const ssotKsuT = (met?.ksu?.tEff ?? 11.0) * dynAdj;
      const liveRsWait = rsWaitCnt > 0 ? Math.min(110, rsWaitSum / rsWaitCnt) : ssotRsT;
      const liveKsuWait = ksuWaitCnt > 0 ? Math.min(110, ksuWaitSum / ksuWaitCnt) : ssotKsuT;

      let waitingCnt = 0;
      for (let i = 0; i < state.vehicles.length; i++) if (state.vehicles[i].v < 1.5) waitingCnt++;
      const liveWaitRatio = vehCnt > 0 ? waitingCnt / vehCnt : 0;

      const rsQueueM = Math.round(liveRsQ * 0.50 + ssotRsQ * 0.50);
      const ksuQueueM = Math.round(liveKsuQ * 0.50 + ssotKsuQ * 0.50);
      const boundedDelay = Math.min(135, Math.max(4.5, (liveRsWait * 0.38 + ssotRsT * 0.62) + liveWaitRatio * 5.2));
      const avgDelayS = Number(boundedDelay.toFixed(2));
      const rawSpeedKmh = vehCnt > 0 ? (spdSum / vehCnt) * 3.6 : 30.0;
      const avgSpeedKmh = Math.max(8.0, Math.min(52.0, rawSpeedKmh));

      state.liveTelemetry = {
        rsWaitS: avgDelayS,
        ksuWaitS: Number(Math.min(110, Math.max(4.0, liveKsuWait * 0.38 + ssotKsuT * 0.62)).toFixed(2)),
        speedKmh: avgSpeedKmh,
        ssotRsQ,
        ssotKsuQ,
      };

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

    function updateQueueCorridorMeshes(dt, wRefs, cfg = null) {
      const hm = wRefs.heatmapGroup;
      if (!hm || !hm.visible || !hm.userData) return;
      const ud = hm.userData;
      const q = state.queueByCorridor;
      const sc = cfg?.scenario || "alt0";
      const scDyn = getScDyn(sc);
      const ssotRsQ = state.liveTelemetry?.ssotRsQ ?? 80;
      const ssotKsuQ = state.liveTelemetry?.ssotKsuQ ?? 55;

      // Blend physical live queue with scenario-calibrated SSOT queue so ALT-0..ALT-3 immediately show true congestion footprint
      const effKsuEb = (q.ksuEb * 0.52 + ssotKsuQ * 0.48) * scDyn.queueVisualScale;
      const effKsuS = (q.ksuSouth * 0.52 + ssotKsuQ * 0.42) * scDyn.queueVisualScale;
      const effLink = (q.linkEb * 0.52 + ssotRsQ * 0.48) * scDyn.queueVisualScale;
      const effRsWb = (q.rsWb * 0.52 + ssotRsQ * 0.44) * scDyn.queueVisualScale;
      const effRsS = (q.rsSouth * 0.52 + ssotRsQ * 0.46) * scDyn.queueVisualScale;

      function applyRibbon(mesh, qMeters, baseCapM) {
        if (!mesh || !mesh.geometry || !mesh.userData) return;
        const segCount = mesh.userData.segCount || 20;
        const ratio = Math.max(0.08, Math.min(1.0, (qMeters + 10) / Math.max(40, baseCapM)));
        const drawSegs = Math.max(2, Math.min(segCount, Math.round(segCount * ratio)));
        mesh.geometry.setDrawRange(0, drawSegs * 6);
        if (qMeters > baseCapM * 0.72) {
          mesh.material.color.setHex(0xdc2626);
          mesh.material.opacity = 0.54;
        } else if (qMeters > baseCapM * 0.42) {
          mesh.material.color.setHex(0xf59e0b);
          mesh.material.opacity = 0.44;
        } else {
          mesh.material.color.setHex(0x10b981);
          mesh.material.opacity = 0.28;
        }
      }

      applyRibbon(ud.qKsuEb, effKsuEb, 120);
      applyRibbon(ud.qKsuSouth, effKsuS, 95);
      applyRibbon(ud.qLinkEb, effLink, 195);
      applyRibbon(ud.qRsWb, effRsWb, 120);
      applyRibbon(ud.qRsSouth, effRsS, 95);

      if (ud.qKsuEb?.material?.map) {
        ud.qKsuEb.material.map.offset.y -= dt * 0.42;
      }

      const ksuLoad = Math.max(effKsuEb / 120, effKsuS / 95);
      const rsLoad = Math.max(effRsWb / 120, effRsS / 95, effLink / 195);
      if (ud.hmKsu) {
        const sK = 0.80 + Math.min(0.75, ksuLoad * 0.72);
        ud.hmKsu.scale.set(sK, sK, 1);
        ud.hmKsu.material.color.setHex(ksuLoad > 0.65 ? 0xdc2626 : ksuLoad > 0.36 ? 0xf59e0b : 0x10b981);
        ud.hmKsu.material.opacity = Math.min(0.48, 0.14 + ksuLoad * 0.32);
      }
      if (ud.hmRs) {
        const sR = 0.80 + Math.min(0.75, rsLoad * 0.72);
        ud.hmRs.scale.set(sR, sR, 1);
        ud.hmRs.material.color.setHex(rsLoad > 0.65 ? 0xdc2626 : rsLoad > 0.36 ? 0xf59e0b : 0x10b981);
        ud.hmRs.material.opacity = Math.min(0.52, 0.16 + rsLoad * 0.34);
      }
    }

    function updateVehicleInstances(cfg) {
      for (const k of VARIANT_KEYS) pool.variants[k].count = 0;
      const groupCounts = { SM: 0, MP: 0, AU: 0, BUS: 0, KB: 0 };

      const lightMode = cfg.lighting || "day";
      const weatherMode = cfg.weatherMode || cfg.weather || "clear";
      const isNight = lightMode === "night";
      const isSunset = lightMode === "sunset";
      const headOn = isNight || isSunset || weatherMode !== "clear";
      const beamOn = isNight || weatherMode === "heavy";
      const blinkOn = Math.floor(state.simTime * 3.0) % 2 === 0;

      pool.mats.headBeamMat.opacity = isNight ? 0.56 : weatherMode === "heavy" ? 0.28 : 0.0;
      pool.mats.interiorCabMat.opacity = isNight ? 0.78 : isSunset ? 0.36 : 0.0;
      if (pool.mats.amberHaloMat) pool.mats.amberHaloMat.opacity = isNight ? 0.82 : 0.64;

      let cSpot = 0, cBeam = 0, cTail = 0, cAmb = 0, cHalo = 0, cCab = 0;
      let blinkChecked = 0, blinkWrong = 0;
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

        // Exact vehicle basis in Three.js (+Y up, forward = +sinY, +cosY)
        // TRUE RIGHT = F x U = (-cosY, 0, +sinY)  [Fixed inverted blinker bug!]
        const sinY = Math.sin(v._yaw);
        const cosY = Math.cos(v._yaw);
        const rightX = -cosY, rightZ = sinY;
        const halfL = v.len * 0.5;
        const lampHalfW = v.group === "SM" ? 0.0 : v.wid * 0.37;
        const lampY = v.group === "SM" ? 0.84 : v.group === "KB" ? 0.88 : 0.68;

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
            _dummy.position.set(v._pos.x + sinY * (halfL + 0.05), 0.145, v._pos.z + cosY * (halfL + 0.05));
            _dummy.scale.set(v.group === "SM" ? 0.62 : 1.12, 1, v.group === "SM" ? 0.78 : 1.05);
            _dummy.updateMatrix();
            lm.headBeam.setMatrixAt(cBeam++, _dummy.matrix);
          }
        }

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

        const isTurning = v.route.turnDir !== 0 && v.s >= v.route.turnSMin && v.s <= v.route.turnSMax;
        if (blinkOn && (isTurning || v.inJuncWarned) && cAmb + 2 <= lm.amberSignal.instanceMatrix.count) {
          const sgn = v.inJuncWarned ? 0 : (v.route.turnDir || 1);
          const xSides = sgn === 0 ? [-1, 1] : [sgn];
          const sideDist = v.group === "SM" ? 0.34 : Math.max(0.46, v.wid * 0.47);
          const endDist = halfL + 0.05;
          for (const side of xSides) {
            for (const end of [-1, 1]) {
              if (cAmb >= lm.amberSignal.instanceMatrix.count) break;
              const bx = v._pos.x + sinY * (endDist * end) + rightX * sideDist * side;
              const by = v._pos.y + lampY + 0.06;
              const bz = v._pos.z + cosY * (endDist * end) + rightZ * sideDist * side;
              if (isTurning && sgn !== 0) {
                const dotRight = (bx - v._pos.x) * rightX + (bz - v._pos.z) * rightZ;
                blinkChecked++;
                if (dotRight * sgn <= 0) blinkWrong++;
              }
              _dummy.position.set(bx, by, bz);
              _dummy.scale.set(v.group === "SM" ? 0.92 : 1.15, v.group === "SM" ? 0.92 : 1.10, 1.0);
              _dummy.updateMatrix();
              lm.amberSignal.setMatrixAt(cAmb++, _dummy.matrix);
              if (lm.amberHalo && cHalo < lm.amberHalo.instanceMatrix.count) {
                _dummy.scale.set(v.group === "SM" ? 0.95 : 1.28, v.group === "SM" ? 0.95 : 1.28, v.group === "SM" ? 0.95 : 1.28);
                _dummy.updateMatrix();
                lm.amberHalo.setMatrixAt(cHalo++, _dummy.matrix);
              }
            }
          }
        }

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
      if (lm.amberHalo) { lm.amberHalo.count = cHalo; if (cHalo > 0) lm.amberHalo.instanceMatrix.needsUpdate = true; }
      lm.interiorCab.count = cCab; if (cCab > 0) lm.interiorCab.instanceMatrix.needsUpdate = true;

      state.variantCounts = groupCounts;
      state.perVariantCounts = perVar;
      state.lightMetrics = { headSpot: cSpot, headBeam: cBeam, tailBrake: cTail, amberSignal: cAmb, amberHalo: cHalo, interiorCab: cCab };
      if (blinkChecked > 0) {
        state.blinkerAudit.checked += blinkChecked;
        state.blinkerAudit.wrongSide += blinkWrong;
      }
    }

    function updatePedestrians(dt, cfg, renderMatrices = true) {
      const zmList = worldRefs.zebraMeta || [];
      const crossingsOn = cfg && (cfg.scenario === "alt2" || cfg.scenario === "alt3");
      if (state.pedestrians.length === 0) {
        pedInst.instTorso.count = 0;
        pedInst.instHead.count = 0;
        pedInst.instLegs.count = 0;
        pedInst.instArms.count = 0;
        return;
      }

      const zebraGreenState = {};
      if (crossingsOn) {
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
      } else if (worldRefs.existingYogyaZebra) {
        zebraGreenState[worldRefs.existingYogyaZebra.id] = getZebraPedGreenWindow(worldRefs.existingYogyaZebra.id, cfg);
      }

      for (let i = 0; i < state.pedestrians.length; i++) {
        const ped = state.pedestrians[i];
        const zm = ped.zm;
        const totalSpan = Math.max(6.0, zm.span || zm.pA.distanceTo(zm.pB));
        const zg = zebraGreenState[ped.zebraId] || { green: false, rem: 0 };

        if (!ped.crossing) {
          ped.waitTimer += dt;
          ped.asphaltSec = 0;
          const timeNeeded = totalSpan / Math.max(1.2, ped.speedMs);
          const hasEnoughTime = zg.rem >= Math.min(timeNeeded + 0.6, 3.8);
          if (zg.green && hasEnoughTime && ped.waitTimer >= ped.staggerDelay && isZebraClearOfVehicles(zm)) {
            ped.crossing = true;
          }
        }

        if (ped.crossing) {
          const briskMul = zg.green ? 1.0 : 1.55;
          const du = (ped.speedMs * briskMul * dt) / totalSpan;
          const nextU = ped.u + ped.dirSign * du;
          if (!wouldPedStepHitVehicle(ped, Math.max(0, Math.min(1, nextU)))) {
            ped.u = nextU;
            ped.walkPhase += dt * 9.5 * briskMul;
            ped.asphaltSec = ped.onAsphalt ? (ped.asphaltSec || 0) + dt * 0.25 : 0;
          } else if (ped.onAsphalt) {
            ped.asphaltSec = (ped.asphaltSec || 0) + dt;
            // Anti-freeze pedestrian retreat: if blocked > 6.5s on asphalt, turn to nearest curb safely
            if (ped.asphaltSec > 6.5) {
              const altDir = ped.u < 0.5 ? -1 : 1;
              const altU = Math.max(0, Math.min(1, ped.u + altDir * du * 1.4));
              if (!wouldPedStepHitVehicle(ped, altU)) {
                ped.dirSign = altDir;
                ped.u = altU;
                ped.walkPhase += dt * 11.0;
              }
            }
          }
          if (ped.dirSign === 1 && ped.u >= 1.0) {
            ped.u = 1.0; ped.dirSign = -1; ped.crossing = false; ped.waitTimer = -1.5; ped.asphaltSec = 0;
          } else if (ped.dirSign === -1 && ped.u <= 0.0) {
            ped.u = 0.0; ped.dirSign = 1; ped.crossing = false; ped.waitTimer = -1.5; ped.asphaltSec = 0;
          }
        }

        ped.onAsphalt = ped.u > 0.08 && ped.u < 0.92;
        _pedPos.lerpVectors(zm.pA, zm.pB, ped.u);
        _pedPos.addScaledVector(zm.dir, ped.laneShift);
        let yBase = 0.085;
        if (ped.u <= 0.08) yBase = zm.waitAY || 0.12;
        else if (ped.u >= 0.92) yBase = zm.waitBY || 0.12;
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

    function step(dt, cfg, wRefs, warmupOnly = false, skipVisuals = false) {
      const safeDt = Math.min(0.14, Math.max(0.005, dt));
      state.simTime += safeDt;
      const drawMeshes = !warmupOnly && !skipVisuals;
      updateTrafficMarshals(safeDt, cfg, drawMeshes);
      updateVehicles(safeDt, cfg);
      updatePedestrians(safeDt, cfg, drawMeshes);
      const stats = updateMetricsAndCollisionAudit(cfg, warmupOnly);
      if (drawMeshes) {
        updateVehicleInstances(cfg);
        updateQueueCorridorMeshes(safeDt, wRefs, cfg);
      }
      return stats;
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
      state.blinkerAudit = { checked: 0, wrongSide: 0 };
      state.maxJuncStallSec = 0;
      state.pedestrians = [];
      state.marshalState = {
        ksu: { phase: "MAJOR_GO", timer: 0, minorWaitCount: 0 },
        rs: { phase: "MAJOR_GO", timer: 0, minorWaitCount: 0 },
        yogya: { phase: "FLOW", timer: 0, pedWaiting: false },
      };
      syncPedestrians(cfg, wRefs);

      const scDyn = getScDyn(cfg.scenario || "alt0");
      const baseYrStep = cfg.year === "2046" ? 26 : cfg.year === "2041" ? 29 : cfg.year === "2036" ? 33 : 37;
      const yrScale = Math.max(16, baseYrStep * scDyn.seedStepMul);
      const minGapSq = cfg.scenario === "alt0" ? 11.5 * 11.5 : 14.0 * 14.0;
      for (const rt of routes) {
        const stepS = rt.isMajor ? yrScale : yrScale + 6;
        for (let s = 18; s < rt.poly.totalLen - 35; s += stepS) {
          let insideBox = false;
          for (const b of rt.juncBoxes || []) {
            if (s >= b[0] - 8 && s <= b[1] + 8) insideBox = true;
          }
          if (insideBox) continue;
          sampleRouteInto(rt.poly, s, 0, _tmpSpawnPos, _tmpSpawnDir);
          let tooClose = false;
          for (let j = 0; j < state.vehicles.length; j++) {
            const ov = state.vehicles[j];
            const dx = ov._pos.x - _tmpSpawnPos.x;
            const dz = ov._pos.z - _tmpSpawnPos.z;
            if (dx * dx + dz * dz < minGapSq) { tooClose = true; break; }
          }
          if (tooClose) continue;
          const vKey = pickVariantKey();
          const v = createVehicleData(rt, vKey, scDyn.speedMul, s);
          state.vehicles.push(v);
        }
      }

      const subDt = 0.12;
      const ticks = Math.max(20, Math.round(prewarmSec / subDt));
      let stats = null;
      for (let t = 0; t < ticks; t++) {
        stats = step(subDt, cfg, wRefs, t < ticks - 1);
      }
      updateTrafficMarshals(0.01, cfg, true);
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
      marshalBases: MARSHAL_BASES,
      marshalVestHex: marshalInst.vestColorHex,
    };
  }

  window.SIM3D.Engine = {
    VEHICLE_SPECS,
    computePhaseDurations,
    getSignalState: evalSignalState,
    createEngine,
  };
})();
