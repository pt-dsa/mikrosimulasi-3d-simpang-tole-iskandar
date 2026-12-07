/* ============================================================================
 * js/vehicle-models.js - KAJIAN_2 v6.4 (15 Varian Kendaraan Sculpted 3D Indonesia)
 * - Geometri Aerodinamis Sculpted (ExtrudeGeometry bevel + tapered greenhouse + wheel arches)
 * - 5 Motor (Beat/Vario, NMAX/PCX, Vespa/Scoopy, Supra, Naked/Sport) + Pengendara Proporsional
 * - 6 Mobil (Avanza/Veloz, Innova Zenix, Agya/Calya, Rush/Raize, Sedan, Pickup Hilux Rangga)
 * - Angkot Biru Depok, Bus Biskita Trans Depok, Truk Box & Truk Bak Kayu
 * - Material PBR Reflektif Gratis (Procedural Sky PMREM + Shader Mask aMatMask 0 Extra Draw Call)
 * - 2 Geometri Roda & Velg Alloy 5-Palang Berputar/Berbelok Terpisah
 * ============================================================================ */
(function () {
  "use strict";

  window.SIM3D = window.SIM3D || {};
  const THREE = window.THREE;

  /* ------------------------------------------------------------------------
     15 Indonesian Vehicle Variant Specs (Exact Proportions, Sockets & Axles)
     ------------------------------------------------------------------------ */
  const VEHICLE_SPECS = {
    // 5 Sepeda Motor (SM - 54% SSOT)
    sm_compact: {
      group: "SM", label: "Beat/Vario", len: 1.92, wid: 0.72, h: 1.14, roofH: 1.54,
      maxV: 12.6, acc: 3.4, dec: 6.2, poolCap: 130, hasRider: true, isMoto: true,
      lamp: { frontZ: 0.88, rearZ: -0.92, headY: 0.86, tailY: 0.76, halfW: 0.0, sideW: 0.30 },
      wheels: [
        { x: 0, y: 0.23, z: 0.64, r: 0.23, w: 0.10, steer: true },
        { x: 0, y: 0.23, z: -0.62, r: 0.23, w: 0.11, steer: false },
      ],
    },
    sm_maxi: {
      group: "SM", label: "NMAX/PCX", len: 2.04, wid: 0.78, h: 1.20, roofH: 1.56,
      maxV: 12.8, acc: 3.3, dec: 6.1, poolCap: 105, hasRider: true, isMoto: true,
      lamp: { frontZ: 0.94, rearZ: -0.96, headY: 0.88, tailY: 0.78, halfW: 0.0, sideW: 0.34 },
      wheels: [
        { x: 0, y: 0.24, z: 0.68, r: 0.24, w: 0.12, steer: true },
        { x: 0, y: 0.24, z: -0.66, r: 0.24, w: 0.13, steer: false },
      ],
    },
    sm_retro: {
      group: "SM", label: "Vespa/Scoopy", len: 1.88, wid: 0.72, h: 1.14, roofH: 1.52,
      maxV: 12.0, acc: 3.2, dec: 6.0, poolCap: 80, hasRider: true, isMoto: true,
      lamp: { frontZ: 0.86, rearZ: -0.90, headY: 0.94, tailY: 0.74, halfW: 0.0, sideW: 0.30 },
      wheels: [
        { x: 0, y: 0.22, z: 0.62, r: 0.22, w: 0.10, steer: true },
        { x: 0, y: 0.22, z: -0.60, r: 0.22, w: 0.11, steer: false },
      ],
    },
    sm_bebek: {
      group: "SM", label: "Supra/Revo", len: 1.94, wid: 0.70, h: 1.12, roofH: 1.52,
      maxV: 12.2, acc: 3.3, dec: 6.1, poolCap: 75, hasRider: true, isMoto: true,
      lamp: { frontZ: 0.90, rearZ: -0.92, headY: 0.88, tailY: 0.76, halfW: 0.0, sideW: 0.29 },
      wheels: [
        { x: 0, y: 0.26, z: 0.65, r: 0.26, w: 0.09, steer: true },
        { x: 0, y: 0.26, z: -0.63, r: 0.26, w: 0.10, steer: false },
      ],
    },
    sm_naked: {
      group: "SM", label: "Sport/Naked", len: 2.02, wid: 0.76, h: 1.16, roofH: 1.54,
      maxV: 13.0, acc: 3.6, dec: 6.4, poolCap: 75, hasRider: true, isMoto: true,
      lamp: { frontZ: 0.92, rearZ: -0.94, headY: 0.88, tailY: 0.80, halfW: 0.0, sideW: 0.32 },
      wheels: [
        { x: 0, y: 0.27, z: 0.68, r: 0.27, w: 0.11, steer: true },
        { x: 0, y: 0.27, z: -0.66, r: 0.27, w: 0.13, steer: false },
      ],
    },

    // 6 Mobil Penumpang & Niaga Ringan (MP - 36% SSOT)
    mp_mpv: {
      group: "MP", label: "Avanza/Veloz", len: 4.42, wid: 1.76, h: 1.68, roofH: 1.68,
      maxV: 11.2, acc: 2.4, dec: 5.2, poolCap: 110,
      lamp: { frontZ: 2.18, rearZ: -2.18, headY: 0.72, tailY: 0.82, halfW: 0.64, sideW: 0.82 },
      wheels: [
        { x: 0.82, y: 0.32, z: 1.38, r: 0.32, w: 0.21, steer: true },
        { x: -0.82, y: 0.32, z: 1.38, r: 0.32, w: 0.21, steer: true },
        { x: 0.82, y: 0.32, z: -1.34, r: 0.32, w: 0.21, steer: false },
        { x: -0.82, y: 0.32, z: -1.34, r: 0.32, w: 0.21, steer: false },
      ],
    },
    mp_innova: {
      group: "MP", label: "Innova Zenix", len: 4.72, wid: 1.84, h: 1.78, roofH: 1.78,
      maxV: 11.4, acc: 2.5, dec: 5.2, poolCap: 75,
      lamp: { frontZ: 2.32, rearZ: -2.32, headY: 0.78, tailY: 0.88, halfW: 0.68, sideW: 0.86 },
      wheels: [
        { x: 0.86, y: 0.34, z: 1.48, r: 0.34, w: 0.22, steer: true },
        { x: -0.86, y: 0.34, z: 1.48, r: 0.34, w: 0.22, steer: true },
        { x: 0.86, y: 0.34, z: -1.42, r: 0.34, w: 0.22, steer: false },
        { x: -0.86, y: 0.34, z: -1.42, r: 0.34, w: 0.22, steer: false },
      ],
    },
    mp_hatch: {
      group: "MP", label: "Agya/Calya", len: 3.92, wid: 1.68, h: 1.54, roofH: 1.54,
      maxV: 11.0, acc: 2.5, dec: 5.3, poolCap: 85,
      lamp: { frontZ: 1.92, rearZ: -1.92, headY: 0.66, tailY: 0.78, halfW: 0.60, sideW: 0.78 },
      wheels: [
        { x: 0.78, y: 0.29, z: 1.24, r: 0.29, w: 0.19, steer: true },
        { x: -0.78, y: 0.29, z: 1.24, r: 0.29, w: 0.19, steer: true },
        { x: 0.78, y: 0.29, z: -1.20, r: 0.29, w: 0.19, steer: false },
        { x: -0.78, y: 0.29, z: -1.20, r: 0.29, w: 0.19, steer: false },
      ],
    },
    mp_suv: {
      group: "MP", label: "Rush/Raize", len: 4.50, wid: 1.82, h: 1.76, roofH: 1.76,
      maxV: 11.2, acc: 2.4, dec: 5.1, poolCap: 75,
      lamp: { frontZ: 2.22, rearZ: -2.22, headY: 0.82, tailY: 0.90, halfW: 0.66, sideW: 0.85 },
      wheels: [
        { x: 0.85, y: 0.36, z: 1.38, r: 0.36, w: 0.23, steer: true },
        { x: -0.85, y: 0.36, z: 1.38, r: 0.36, w: 0.23, steer: true },
        { x: 0.85, y: 0.36, z: -1.36, r: 0.36, w: 0.23, steer: false },
        { x: -0.85, y: 0.36, z: -1.36, r: 0.36, w: 0.23, steer: false },
      ],
    },
    mp_sedan: {
      group: "MP", label: "Sedan", len: 4.52, wid: 1.76, h: 1.46, roofH: 1.46,
      maxV: 11.6, acc: 2.6, dec: 5.4, poolCap: 60,
      lamp: { frontZ: 2.24, rearZ: -2.24, headY: 0.64, tailY: 0.76, halfW: 0.64, sideW: 0.82 },
      wheels: [
        { x: 0.82, y: 0.31, z: 1.38, r: 0.31, w: 0.21, steer: true },
        { x: -0.82, y: 0.31, z: 1.38, r: 0.31, w: 0.21, steer: true },
        { x: 0.82, y: 0.31, z: -1.36, r: 0.31, w: 0.21, steer: false },
        { x: -0.82, y: 0.31, z: -1.36, r: 0.31, w: 0.21, steer: false },
      ],
    },
    mp_pickup: {
      group: "MP", label: "Hilux Rangga", len: 4.68, wid: 1.78, h: 1.74, roofH: 1.74,
      maxV: 10.6, acc: 2.2, dec: 4.9, poolCap: 55,
      lamp: { frontZ: 2.30, rearZ: -2.30, headY: 0.78, tailY: 0.76, halfW: 0.66, sideW: 0.84 },
      wheels: [
        { x: 0.83, y: 0.35, z: 1.44, r: 0.35, w: 0.22, steer: true },
        { x: -0.83, y: 0.35, z: 1.44, r: 0.35, w: 0.22, steer: true },
        { x: 0.83, y: 0.35, z: -1.42, r: 0.35, w: 0.22, steer: false },
        { x: -0.83, y: 0.35, z: -1.42, r: 0.35, w: 0.22, steer: false },
      ],
    },

    // Angkot, Bus Biskita, & 2 Truk
    au: {
      group: "AU", label: "Angkot Biru", len: 4.24, wid: 1.68, h: 1.92, roofH: 1.92,
      maxV: 9.6, acc: 2.0, dec: 4.8, poolCap: 48, hasCabinGlow: true,
      lamp: { frontZ: 2.10, rearZ: -2.10, headY: 0.68, tailY: 0.74, halfW: 0.58, sideW: 0.78 },
      wheels: [
        { x: 0.78, y: 0.29, z: 1.32, r: 0.29, w: 0.19, steer: true },
        { x: -0.78, y: 0.29, z: 1.32, r: 0.29, w: 0.19, steer: true },
        { x: 0.78, y: 0.29, z: -1.30, r: 0.29, w: 0.19, steer: false },
        { x: -0.78, y: 0.29, z: -1.30, r: 0.29, w: 0.19, steer: false },
      ],
    },
    bus: {
      group: "BUS", label: "Biskita", len: 8.60, wid: 2.28, h: 2.94, roofH: 2.94,
      maxV: 9.0, acc: 1.6, dec: 4.4, poolCap: 20, hasCabinGlow: true,
      lamp: { frontZ: 4.28, rearZ: -4.28, headY: 0.82, tailY: 1.05, halfW: 0.84, sideW: 1.08 },
      wheels: [
        { x: 1.06, y: 0.43, z: 2.72, r: 0.43, w: 0.27, steer: true },
        { x: -1.06, y: 0.43, z: 2.72, r: 0.43, w: 0.27, steer: true },
        { x: 1.06, y: 0.43, z: -2.56, r: 0.43, w: 0.29, steer: false },
        { x: -1.06, y: 0.43, z: -2.56, r: 0.43, w: 0.29, steer: false },
      ],
    },
    kb_box: {
      group: "KB", label: "Truk Box", len: 6.35, wid: 2.12, h: 2.86, roofH: 2.86,
      maxV: 8.5, acc: 1.5, dec: 4.2, poolCap: 24,
      lamp: { frontZ: 3.16, rearZ: -3.14, headY: 0.86, tailY: 0.80, halfW: 0.76, sideW: 0.98 },
      wheels: [
        { x: 0.95, y: 0.40, z: 2.08, r: 0.40, w: 0.25, steer: true },
        { x: -0.95, y: 0.40, z: 2.08, r: 0.40, w: 0.25, steer: true },
        { x: 0.95, y: 0.40, z: -1.78, r: 0.40, w: 0.28, steer: false },
        { x: -0.95, y: 0.40, z: -1.78, r: 0.40, w: 0.28, steer: false },
      ],
    },
    kb_bak: {
      group: "KB", label: "Truk Bak", len: 6.50, wid: 2.14, h: 2.54, roofH: 2.54,
      maxV: 8.4, acc: 1.5, dec: 4.1, poolCap: 24,
      lamp: { frontZ: 3.22, rearZ: -3.20, headY: 0.86, tailY: 0.80, halfW: 0.76, sideW: 0.98 },
      wheels: [
        { x: 0.96, y: 0.40, z: 2.12, r: 0.40, w: 0.25, steer: true },
        { x: -0.96, y: 0.40, z: 2.12, r: 0.40, w: 0.25, steer: true },
        { x: 0.96, y: 0.40, z: -1.82, r: 0.40, w: 0.28, steer: false },
        { x: -0.96, y: 0.40, z: -1.82, r: 0.40, w: 0.28, steer: false },
      ],
    },
  };

  // Authentic Indonesian Real-World Fleet Color Palettes (per variant family)
  const VARIANT_PALETTES = {
    sm_compact: [0x1e293b, 0xdc2626, 0xf8fafc, 0x1d4ed8, 0x334155, 0x059669],
    sm_maxi:    [0x0f172a, 0xf1f5f9, 0x475569, 0x991b1b, 0x1e3a8a, 0x3f3f46],
    sm_retro:   [0xfacc15, 0xf8fafc, 0x38bdf8, 0xef4444, 0x10b981, 0xfb923c], // Vespa/Scoopy vibrant
    sm_bebek:   [0x111827, 0xb91c1c, 0x1e40af, 0x374151, 0xd97706],
    sm_naked:   [0xf97316, 0xdc2626, 0x111827, 0x2563eb, 0xf8fafc], // Sport/Naked orange/red/black
    mp_mpv:     [0xf8fafc, 0xd4d8df, 0x4b5563, 0x1e2430, 0x9ca3af, 0x7f1d1d], // White, Silver, Grey, Black dominant
    mp_innova:  [0xf8fafc, 0x181e29, 0x64748b, 0xd1d5db, 0x475569],
    mp_hatch:   [0xdc2626, 0xf8fafc, 0xd4d8df, 0xeab308, 0x2563eb, 0x334155], // Agya red/yellow/white/silver
    mp_suv:     [0xf8fafc, 0x1f2937, 0xb8c0cc, 0x991b1b, 0x334155],
    mp_sedan:   [0x181e29, 0xd4d8df, 0xf8fafc, 0x1e3a8a, 0x475569, 0x7f1d1d],
    mp_pickup:  [0xf8fafc, 0xe2e8f0, 0x475569, 0x1e293b], // Hilux Rangga white/silver/dark
  };

  function pickColorForVariant(variantKey) {
    const pal = VARIANT_PALETTES[variantKey];
    if (!pal || !pal.length) return 0xffffff;
    return pal[Math.floor(Math.random() * pal.length)];
  }

  /* ------------------------------------------------------------------------
     Geometry Merge Engine with aMatMask (x = paintMask 0..1, y = roughness)
     ------------------------------------------------------------------------ */
  function mergeMaskedParts(parts) {
    let totalVerts = 0;
    const expanded = [];
    const tmpPos = new THREE.Vector3();
    const tmpNorm = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();
    const euler = new THREE.Euler();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);

    for (let p = 0; p < parts.length; p++) {
      const part = parts[p];
      const g = part.geo;
      if (!g || !g.attributes?.position) continue;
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
      const paint = part.paint !== undefined ? part.paint : 0.0;
      const rough = part.rough !== undefined ? part.rough : 0.42;
      expanded.push({ pAttr, nAttr, idx, count, mat4: mat4.clone(), normMat, col, paint, rough });
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const colArr = new Float32Array(totalVerts * 3);
    const maskArr = new Float32Array(totalVerts * 2);
    let offset = 0;

    for (let e = 0; e < expanded.length; e++) {
      const item = expanded[e];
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

        maskArr[offset * 2] = item.paint;
        maskArr[offset * 2 + 1] = item.rough;
        offset++;
      }
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
    out.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
    out.setAttribute("aMatMask", new THREE.BufferAttribute(maskArr, 2));
    return out;
  }

  /* ------------------------------------------------------------------------
     Sculpted Automotive Extrusion Helper (2D Side Profile -> 3D Tapered Shell)
     - pts2D: [[z, y], ...] ordered CCW in vehicle (Z=forward, Y=up) plane
     - Applies optional greenhouse tumblehome taper & rounded nose/tail pinch
     ------------------------------------------------------------------------ */
  function makeSculptedProfileGeo(pts2D, width, opts = {}) {
    const bevel = opts.bevel ?? 0.06;
    const depth = Math.max(0.06, width - bevel * 2);
    const shape = new THREE.Shape();
    shape.moveTo(pts2D[0][0], pts2D[0][1]);
    for (let i = 1; i < pts2D.length; i++) {
      shape.lineTo(pts2D[i][0], pts2D[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0.002,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: opts.bevelSegs ?? 2,
      curveSegments: 4,
    });
    // Center extrusion along Z, then rotate -PI/2 around Y so Shape X -> +Z (forward), Extrude Z -> -X (width)
    geo.translate(0, 0, -depth * 0.5);
    geo.rotateY(-Math.PI * 0.5);

    const pos = geo.attributes.position;
    const beltY = opts.beltY ?? 0.96;
    const roofY = opts.roofY ?? 1.65;
    const roofTaper = opts.roofTaper ?? 0.16;
    const lowerTuck = opts.lowerTuck ?? 0.05;
    const lowY = opts.lowY ?? 0.34;
    const nosePinchZ = opts.nosePinchZ ?? null;
    const tailPinchZ = opts.tailPinchZ ?? null;
    const maxZ = opts.maxZ ?? 2.2;
    const minZ = opts.minZ ?? -2.2;
    const endPinch = opts.endPinch ?? 0.09;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      let sX = 1.0;

      // Upper cabin tumblehome (real cars taper inward from waist to roof)
      if (y > beltY && roofY > beltY + 0.05) {
        const u = Math.min(1, (y - beltY) / (roofY - beltY));
        sX *= 1.0 - roofTaper * (u * u * 0.65 + u * 0.35);
      }
      // Subtle lower rocker panel tuck
      if (y < lowY + 0.18 && lowerTuck > 0) {
        const u = Math.max(0, Math.min(1, (lowY + 0.18 - y) / 0.22));
        sX *= 1.0 - lowerTuck * u;
      }
      // Aerodynamic front nose & rear tail horizontal taper
      if (nosePinchZ !== null && z > nosePinchZ && maxZ > nosePinchZ) {
        const u = Math.min(1, (z - nosePinchZ) / (maxZ - nosePinchZ));
        sX *= 1.0 - endPinch * u * u;
      }
      if (tailPinchZ !== null && z < tailPinchZ && minZ < tailPinchZ) {
        const u = Math.min(1, (tailPinchZ - z) / (tailPinchZ - minZ));
        sX *= 1.0 - (endPinch * 0.72) * u * u;
      }

      pos.setX(i, x * sX);
    }

    const nonIdx = geo.index ? geo.toNonIndexed() : geo;
    if (nonIdx !== geo) geo.dispose();
    nonIdx.computeVertexNormals();
    return nonIdx;
  }

  /* ------------------------------------------------------------------------
     Shared Car Detail Helpers (Wheel Wells, Mirrors, Plates, Lamps, Grille)
     ------------------------------------------------------------------------ */
  function pushWheelArchesAndUnderbody(parts, spec, w, isSuv = false) {
    const zF = spec.wheels[0].z;
    const zR = spec.wheels[2].z;
    const r = spec.wheels[0].r;
    // Dark chassis floorpan so light never leaks beneath wheel wells
    parts.push({
      geo: new THREE.BoxGeometry(w * 0.78, 0.14, spec.len * 0.84),
      x: 0, y: r + 0.06, z: 0, color: 0x111827, paint: 0, rough: 0.88,
    });
    // Sculpted wheel-well inner dark backing + subtle fender flare rings
    const flareCol = isSuv ? 0x1a1f29 : 0x141923;
    const flareThick = isSuv ? 0.08 : 0.045;
    for (const wz of [zF, zR]) {
      for (const sgn of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(r + flareThick, r + flareThick, 0.14, 12, 1, false, 0, Math.PI),
          x: sgn * (w * 0.455), y: r + 0.01, z: wz,
          rx: 0, ry: 0, rz: Math.PI * 0.5,
          color: flareCol, paint: 0, rough: 0.84,
        });
      }
    }
  }

  function pushCarExteriorTrim(parts, cfg) {
    const { w, L, frontZ, rearZ, headY, tailY, beltY, mirrorZ, mirrorY, isSuv, hasRoofRails, roofY, roofZ0, roofZ1, plateColor = 0xf8fafc, grilleH = 0.22, grilleW = 0.96 } = cfg;

    // Front dark grille + lower air dam + silver chrome bar
    parts.push(
      { geo: new THREE.BoxGeometry(grilleW, grilleH, 0.08), x: 0, y: headY - 0.04, z: frontZ - 0.01, color: 0x161c26, paint: 0, rough: 0.62 },
      { geo: new THREE.BoxGeometry(grilleW * 0.92, 0.036, 0.095), x: 0, y: headY + grilleH * 0.24, z: frontZ, color: 0xe2e8f0, paint: 0, rough: 0.16 },
      { geo: new THREE.BoxGeometry(w * 0.72, 0.11, 0.09), x: 0, y: headY - 0.24, z: frontZ - 0.02, color: 0x181f2a, paint: 0, rough: 0.76 }
    );
    if (isSuv) {
      // Silver front & rear skid-plate accent
      parts.push(
        { geo: new THREE.BoxGeometry(w * 0.48, 0.09, 0.10), x: 0, y: headY - 0.34, z: frontZ - 0.01, color: 0xcbd5e1, paint: 0, rough: 0.30 },
        { geo: new THREE.BoxGeometry(w * 0.48, 0.09, 0.10), x: 0, y: headY - 0.32, z: rearZ + 0.01, color: 0xcbd5e1, paint: 0, rough: 0.30 }
      );
    }

    // Recessed LED Headlamp housings (untinted crisp crystal white-blue) & Rear Taillight cluster (crimson)
    const lampW = w * 0.21;
    const lampX = w * 0.34;
    for (const sgn of [-1, 1]) {
      parts.push(
        { geo: new THREE.BoxGeometry(lampW, 0.13, 0.12), x: sgn * lampX, y: headY, z: frontZ - 0.05, ry: sgn * -0.18, color: 0xf1f5f9, paint: 0, rough: 0.10 },
        { geo: new THREE.BoxGeometry(lampW * 1.08, 0.14, 0.10), x: sgn * lampX, y: tailY, z: rearZ + 0.04, ry: sgn * 0.14, color: 0x991b1b, paint: 0, rough: 0.14 }
      );
    }

    // Indonesian License Plates (front & rear)
    parts.push(
      { geo: new THREE.BoxGeometry(0.42, 0.11, 0.03), x: 0, y: headY - 0.21, z: frontZ + 0.035, color: plateColor, paint: 0, rough: 0.45 },
      { geo: new THREE.BoxGeometry(0.42, 0.11, 0.03), x: 0, y: tailY - 0.16, z: rearZ - 0.03, color: plateColor, paint: 0, rough: 0.45 }
    );

    // Side Wing Mirrors (Spion Kiri-Kanan)
    for (const sgn of [-1, 1]) {
      parts.push(
        { geo: new THREE.BoxGeometry(0.11, 0.05, 0.07), x: sgn * (w * 0.46), y: mirrorY - 0.02, z: mirrorZ, color: 0x1e293b, paint: 0, rough: 0.72 },
        { geo: new THREE.BoxGeometry(0.15, 0.10, 0.11), x: sgn * (w * 0.525), y: mirrorY + 0.01, z: mirrorZ - 0.02, ry: sgn * -0.18, color: 0xffffff, paint: 1.0, rough: 0.22 }
      );
    }

    // Subtle Roof Rails (MPV / SUV)
    if (hasRoofRails && roofY) {
      const rLen = Math.max(1.2, roofZ1 - roofZ0);
      const rMid = (roofZ0 + roofZ1) * 0.5;
      for (const sgn of [-1, 1]) {
        parts.push({
          geo: new THREE.BoxGeometry(0.055, 0.045, rLen),
          x: sgn * (w * 0.34), y: roofY + 0.02, z: rMid,
          color: 0xcbd5e1, paint: 0, rough: 0.26,
        });
      }
    }

    // Lower Dark Rocker Skirt (gives grounded sporty stance)
    parts.push({
      geo: new THREE.BoxGeometry(w * 0.96, 0.09, L * 0.52),
      x: 0, y: beltY - 0.64, z: 0, color: 0x181e28, paint: 0, rough: 0.80,
    });
  }

  /* ------------------------------------------------------------------------
     6 Sculpted Car Variants (Avanza/Veloz, Innova, Agya/Calya, Rush/Raize, Sedan, Hilux Rangga)
     ------------------------------------------------------------------------ */
  function buildCarVariant(variant) {
    const spec = VEHICLE_SPECS[variant];
    const w = spec.wid;
    const L = spec.len;
    const parts = [];

    if (variant === "mp_pickup") {
      // HILUX RANGGA / PICKUP NIAGA RINGAN (semi-bonnet cab + ribbed open cargo bed + light cargo)
      const cabProfile = [
        [-0.08, 0.36], [1.02, 0.36], [1.14, 0.66], [1.44, 0.74], [1.74, 0.66], [1.86, 0.38],
        [2.28, 0.42], [2.33, 0.68], [2.28, 1.04], [1.62, 1.12], [1.18, 1.70], [-0.04, 1.72],
      ];
      parts.push({
        geo: makeSculptedProfileGeo(cabProfile, w, {
          bevel: 0.055, beltY: 1.08, roofY: 1.74, roofTaper: 0.13, lowY: 0.38,
          nosePinchZ: 1.75, maxZ: 2.34, endPinch: 0.07,
        }),
        color: 0xffffff, paint: 1.0, rough: 0.24,
      });
      // Cab glossy dark windows (proud by 1cm on sides for crisp panoramic glazing + painted roof cap)
      const glassProfile = [
        [0.08, 1.12], [1.56, 1.14], [1.20, 1.63], [0.08, 1.64],
      ];
      parts.push({
        geo: makeSculptedProfileGeo(glassProfile, w * 1.006, {
          bevel: 0.018, beltY: 1.08, roofY: 1.74, roofTaper: 0.13,
        }),
        color: 0x0e192a, paint: 0, rough: 0.08,
      });
      parts.push({
        geo: new THREE.BoxGeometry(w * 0.85, 0.08, 1.16),
        x: 0, y: 1.71, z: 0.56, color: 0xffffff, paint: 1.0, rough: 0.24,
      });
      // Open steel cargo bed (floor, side walls, tailgate, ribbed trim)
      const bedLen = 2.20;
      const bedZ = -1.18;
      parts.push(
        { geo: new THREE.BoxGeometry(w * 0.98, 0.12, bedLen), x: 0, y: 0.76, z: bedZ, color: 0x1e293b, paint: 0, rough: 0.80 },
        { geo: new THREE.BoxGeometry(0.10, 0.44, bedLen), x: w * 0.45, y: 0.98, z: bedZ, color: 0xffffff, paint: 1.0, rough: 0.28 },
        { geo: new THREE.BoxGeometry(0.10, 0.44, bedLen), x: -w * 0.45, y: 0.98, z: bedZ, color: 0xffffff, paint: 1.0, rough: 0.28 },
        { geo: new THREE.BoxGeometry(w * 0.98, 0.44, 0.10), x: 0, y: 0.98, z: bedZ - bedLen * 0.5 + 0.05, color: 0xffffff, paint: 1.0, rough: 0.28 },
        // Rollbar behind cab + neat cardboard/supply cargo crates inside bed
        { geo: new THREE.BoxGeometry(w * 0.88, 0.52, 0.07), x: 0, y: 1.42, z: -0.14, color: 0x1e293b, paint: 0, rough: 0.65 },
        { geo: new THREE.BoxGeometry(0.76, 0.46, 0.84), x: 0.22, y: 1.04, z: -0.92, color: 0xb45309, paint: 0, rough: 0.82 },
        { geo: new THREE.BoxGeometry(0.62, 0.36, 0.72), x: -0.34, y: 0.99, z: -1.48, color: 0x0369a1, paint: 0, rough: 0.75 }
      );
      pushWheelArchesAndUnderbody(parts, spec, w, true);
      pushCarExteriorTrim(parts, {
        w, L, frontZ: 2.31, rearZ: -2.28, headY: 0.82, tailY: 0.82, beltY: 1.08,
        mirrorZ: 1.08, mirrorY: 1.24, isSuv: true, hasRoofRails: false, grilleH: 0.30, grilleW: 1.12,
      });
      const merged = mergeMaskedParts(parts);
      parts.forEach((p) => p.geo.dispose());
      return merged;
    }

    // Profile definitions for sleek 5 passenger car archetypes (Z=forward, Y=up)
    let bodyProfile, glassProfile, beltY, roofY, roofTaper, mirrorZ, mirrorY, isSuv = false, hasRoofRails = false, roofZ0 = -1.4, roofZ1 = 0.6, hasSpoiler = false, grilleH = 0.22;

    if (variant === "mp_sedan") {
      // SLEEK 3-BOX SEDAN (Camry / Civic / Vios)
      beltY = 0.90; roofY = 1.46; roofTaper = 0.20; mirrorZ = 0.68; mirrorY = 0.98; grilleH = 0.19;
      bodyProfile = [
        [-2.20, 0.34], [-1.72, 0.32], [-1.62, 0.60], [-1.36, 0.68], [-1.10, 0.60], [-1.00, 0.30],
        [1.02, 0.30], [1.12, 0.60], [1.38, 0.68], [1.64, 0.60], [1.74, 0.32],
        [2.20, 0.36], [2.25, 0.62], [2.14, 0.84], [1.26, 0.94],
        [0.52, 1.44], [-0.72, 1.45], [-1.52, 1.02], [-2.18, 0.96], [-2.25, 0.64],
      ];
      glassProfile = [
        [-1.38, 0.98], [1.14, 0.96], [0.49, 1.38], [-0.68, 1.39],
      ];
    } else if (variant === "mp_hatch") {
      // SPORTY COMPACT HATCHBACK (Agya / Calya / Brio)
      beltY = 0.92; roofY = 1.54; roofTaper = 0.17; mirrorZ = 0.66; mirrorY = 1.00; hasSpoiler = true; grilleH = 0.22;
      bodyProfile = [
        [-1.90, 0.32], [-1.52, 0.30], [-1.44, 0.56], [-1.20, 0.64], [-0.96, 0.56], [-0.88, 0.29],
        [0.92, 0.29], [1.00, 0.56], [1.24, 0.64], [1.48, 0.56], [1.56, 0.31],
        [1.90, 0.35], [1.95, 0.60], [1.85, 0.84], [1.18, 0.96],
        [0.54, 1.51], [-1.30, 1.52], [-1.84, 1.04], [-1.94, 0.64],
      ];
      glassProfile = [
        [-1.68, 0.96], [1.06, 0.98], [0.50, 1.45], [-1.22, 1.45],
      ];
    } else if (variant === "mp_suv") {
      // MUSCULAR SUV / CROSSOVER (Rush / Raize / Fortuner)
      beltY = 1.06; roofY = 1.76; roofTaper = 0.15; mirrorZ = 0.72; mirrorY = 1.14; isSuv = true; hasRoofRails = true; hasSpoiler = true; roofZ0 = -1.55; roofZ1 = 0.55; grilleH = 0.28;
      bodyProfile = [
        [-2.18, 0.42], [-1.76, 0.40], [-1.64, 0.72], [-1.36, 0.80], [-1.08, 0.72], [-0.96, 0.39],
        [0.98, 0.39], [1.10, 0.72], [1.38, 0.80], [1.66, 0.72], [1.78, 0.40],
        [2.18, 0.44], [2.24, 0.76], [2.14, 1.04], [1.22, 1.12],
        [0.58, 1.73], [-1.66, 1.74], [-2.14, 1.18], [-2.23, 0.76],
      ];
      glassProfile = [
        [-1.96, 1.12], [1.12, 1.14], [0.54, 1.66], [-1.56, 1.66],
      ];
    } else if (variant === "mp_innova") {
      // MEDIUM MPV (Innova Zenix / Reborn)
      beltY = 1.02; roofY = 1.78; roofTaper = 0.16; mirrorZ = 0.80; mirrorY = 1.10; hasRoofRails = true; hasSpoiler = true; roofZ0 = -1.72; roofZ1 = 0.62; grilleH = 0.28;
      bodyProfile = [
        [-2.30, 0.36], [-1.80, 0.34], [-1.70, 0.66], [-1.42, 0.74], [-1.14, 0.66], [-1.04, 0.33],
        [1.10, 0.33], [1.20, 0.66], [1.48, 0.74], [1.76, 0.66], [1.86, 0.35],
        [2.28, 0.39], [2.35, 0.72], [2.24, 0.98], [1.36, 1.08],
        [0.64, 1.74], [-1.78, 1.75], [-2.26, 1.14], [-2.34, 0.70],
      ];
      glassProfile = [
        [-2.08, 1.06], [1.24, 1.10], [0.60, 1.67], [-1.68, 1.68],
      ];
    } else {
      // LMPV (Avanza / Veloz - most common Depok car)
      beltY = 0.98; roofY = 1.68; roofTaper = 0.16; mirrorZ = 0.74; mirrorY = 1.05; hasRoofRails = true; hasSpoiler = true; roofZ0 = -1.55; roofZ1 = 0.56; grilleH = 0.25;
      bodyProfile = [
        [-2.14, 0.34], [-1.70, 0.32], [-1.60, 0.62], [-1.34, 0.70], [-1.08, 0.62], [-0.98, 0.31],
        [1.02, 0.31], [1.12, 0.62], [1.38, 0.70], [1.64, 0.62], [1.74, 0.33],
        [2.14, 0.37], [2.20, 0.66], [2.10, 0.92], [1.28, 1.02],
        [0.60, 1.65], [-1.62, 1.66], [-2.10, 1.10], [-2.19, 0.68],
      ];
      glassProfile = [
        [-1.94, 1.02], [1.16, 1.04], [0.56, 1.58], [-1.52, 1.59],
      ];
    }

    // 1. Main Sculpted Painted Body Shell
    parts.push({
      geo: makeSculptedProfileGeo(bodyProfile, w, {
        bevel: 0.065, beltY, roofY, roofTaper, lowY: 0.34,
        nosePinchZ: L * 0.34, tailPinchZ: -L * 0.34, maxZ: L * 0.5, minZ: -L * 0.5, endPinch: 0.095,
      }),
      color: 0xffffff, paint: 1.0, rough: 0.22,
    });

    // 2. Wraparound Glossy Tinted Greenhouse Glass (proud by 1cm with matching tumblehome taper so ALL side & front/rear windows gleam crisply!)
    parts.push({
      geo: makeSculptedProfileGeo(glassProfile, w * 1.008, {
        bevel: 0.02, beltY, roofY, roofTaper,
        nosePinchZ: L * 0.34, tailPinchZ: -L * 0.34, maxZ: L * 0.5, minZ: -L * 0.5, endPinch: 0.08,
      }),
      color: 0x0d1829, paint: 0, rough: 0.08,
    });

    // 3. Painted Roof Cap & Crisp B/C Pillars framing the panoramic side windows (0 extra draw calls!)
    const capLen = variant === "mp_sedan" ? 1.26 : L * 0.52;
    const capZ = variant === "mp_sedan" ? -0.10 : -0.48;
    const roofW = w * (1 - roofTaper - 0.02);
    parts.push({
      geo: new THREE.BoxGeometry(roofW, 0.085, capLen),
      x: 0, y: roofY - 0.015, z: capZ, color: 0xffffff, paint: 1.0, rough: 0.22,
    });
    // Subtle dark B-pillar & C-pillar vertical mullions across side glazing
    const pilH = (roofY - beltY) * 0.86;
    const pilY = beltY + pilH * 0.52;
    const pilW = w * (1 - roofTaper * 0.45) + 0.025;
    parts.push(
      { geo: new THREE.BoxGeometry(pilW, pilH, 0.09), x: 0, y: pilY, z: 0.02, color: 0x1e2530, paint: 0, rough: 0.45 },
      { geo: new THREE.BoxGeometry(pilW * 0.99, pilH, 0.10), x: 0, y: pilY, z: variant === "mp_sedan" ? -0.78 : -0.92, color: 0x1e2530, paint: 0, rough: 0.45 }
    );

    // 4. Subtle Rear Roof Spoiler (Hatchback / MPV / SUV)
    if (hasSpoiler) {
      parts.push({
        geo: new THREE.BoxGeometry(w * (1 - roofTaper - 0.04), 0.055, 0.22),
        x: 0, y: roofY - 0.03, z: -L * 0.42, rx: -0.12, color: 0x111827, paint: 0, rough: 0.32,
      });
    }

    // 5. Wheel Arches, Mirrors, Grille, Headlights, Taillights, License Plates
    pushWheelArchesAndUnderbody(parts, spec, w, isSuv);
    pushCarExteriorTrim(parts, {
      w, L, frontZ: spec.lamp.frontZ, rearZ: spec.lamp.rearZ,
      headY: spec.lamp.headY, tailY: spec.lamp.tailY,
      beltY, mirrorZ, mirrorY, isSuv, hasRoofRails, roofY, roofZ0, roofZ1, grilleH,
    });

    const merged = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  /* ------------------------------------------------------------------------
     5 Sculpted Motorcycle Variants + Natural Seated Commuter Rider
     (Beat/Vario, NMAX/PCX, Vespa/Scoopy, Supra/Revo, Sport/Naked)
     ------------------------------------------------------------------------ */
  function buildMotoVariant(variant) {
    const isMaxi = variant === "sm_maxi";
    const isRetro = variant === "sm_retro";
    const isBebek = variant === "sm_bebek";
    const isNaked = variant === "sm_naked";
    const parts = [];

    // 1. Sculpted Bike Bodywork (paint = 1.0 takes authentic bike color)
    if (isRetro) {
      // VESPA / SCOOPY RETRO SCOOTER (curved apron, bulbous teardrop rear cowls, front mudguard, brown seat)
      const retroProfile = [
        [-0.84, 0.44], [-0.40, 0.34], [0.22, 0.32], [0.56, 0.44],
        [0.62, 0.90], [0.42, 0.94], [0.30, 0.44], [-0.14, 0.46],
        [-0.24, 0.72], [-0.74, 0.72], [-0.88, 0.56],
      ];
      parts.push(
        { geo: makeSculptedProfileGeo(retroProfile, 0.40, { bevel: 0.055, beltY: 0.55, roofY: 0.95, roofTaper: 0.14 }), color: 0xffffff, paint: 1.0, rough: 0.20 },
        // Rounded bulbous rear side panels
        { geo: new THREE.SphereGeometry(0.24, 10, 8), x: 0.13, y: 0.55, z: -0.44, sx: 0.65, sy: 0.85, sz: 1.55, color: 0xffffff, paint: 1.0, rough: 0.20 },
        { geo: new THREE.SphereGeometry(0.24, 10, 8), x: -0.13, y: 0.55, z: -0.44, sx: 0.65, sy: 0.85, sz: 1.55, color: 0xffffff, paint: 1.0, rough: 0.20 },
        // Sculpted curved front mudguard
        { geo: new THREE.CylinderGeometry(0.27, 0.27, 0.16, 10, 1, false, -0.4, Math.PI * 0.7), x: 0, y: 0.24, z: 0.62, rz: Math.PI * 0.5, color: 0xe2e8f0, paint: 0.3, rough: 0.24 },
        // Classic round chrome headlamp + tan stitched saddle
        { geo: new THREE.CylinderGeometry(0.095, 0.095, 0.12, 10), x: 0, y: 0.96, z: 0.56, rx: Math.PI * 0.5, color: 0xf8fafc, paint: 0, rough: 0.12 },
        { geo: new THREE.BoxGeometry(0.32, 0.13, 0.60), x: 0, y: 0.77, z: -0.34, color: 0x92400e, paint: 0, rough: 0.76 }
      );
    } else if (isNaked) {
      // SPORT / NAKED MOTORCYCLE (sculpted fuel tank, engine block, telescopic forks, upswept exhaust)
      parts.push(
        // Engine & dark frame core
        { geo: new THREE.BoxGeometry(0.28, 0.34, 0.52), x: 0, y: 0.44, z: -0.02, color: 0x1f2937, paint: 0, rough: 0.62 },
        // Sculpted teardrop fuel tank (painted)
        { geo: new THREE.SphereGeometry(0.24, 10, 8), x: 0, y: 0.76, z: 0.16, sx: 0.88, sy: 0.76, sz: 1.48, color: 0xffffff, paint: 1.0, rough: 0.20 },
        // Sharp tail cowl
        { geo: new THREE.BoxGeometry(0.24, 0.16, 0.58), x: 0, y: 0.76, z: -0.56, rx: -0.14, color: 0xffffff, paint: 1.0, rough: 0.22 },
        // Twin front telescopic fork tubes
        { geo: new THREE.CylinderGeometry(0.032, 0.032, 0.68, 7), x: 0.10, y: 0.56, z: 0.54, rx: -0.36, color: 0x94a3b8, paint: 0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.032, 0.032, 0.68, 7), x: -0.10, y: 0.56, z: 0.54, rx: -0.36, color: 0x94a3b8, paint: 0, rough: 0.22 },
        // Front fender & round/modern headlamp cowl
        { geo: new THREE.CylinderGeometry(0.31, 0.31, 0.15, 10, 1, false, -0.3, Math.PI * 0.65), x: 0, y: 0.28, z: 0.68, rz: Math.PI * 0.5, color: 0xffffff, paint: 1.0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.11, 0.095, 0.14, 10), x: 0, y: 0.88, z: 0.64, rx: Math.PI * 0.5, color: 0xffffff, paint: 1.0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.085, 0.085, 0.04, 10), x: 0, y: 0.88, z: 0.71, rx: Math.PI * 0.5, color: 0xf8fafc, paint: 0, rough: 0.10 },
        // Stepped sport seat
        { geo: new THREE.BoxGeometry(0.28, 0.11, 0.54), x: 0, y: 0.74, z: -0.32, color: 0x111827, paint: 0, rough: 0.82 }
      );
    } else {
      // SKUTIK HARIAN (Beat/Vario), MAXI (NMAX/PCX), & BEBEK (Supra/Revo)
      const bodyW = isMaxi ? 0.44 : isBebek ? 0.30 : 0.36;
      const bodyProfile = isMaxi
        ? [[-0.90, 0.46], [-0.42, 0.34], [0.40, 0.34], [0.76, 0.48], [0.84, 0.86], [0.56, 1.00], [0.36, 0.58], [-0.14, 0.54], [-0.24, 0.74], [-0.82, 0.78], [-0.94, 0.62]]
        : isBebek
          ? [[-0.84, 0.48], [-0.26, 0.38], [0.30, 0.42], [0.56, 0.54], [0.64, 0.88], [0.42, 0.90], [0.24, 0.56], [-0.20, 0.58], [-0.82, 0.72]]
          : [[-0.84, 0.46], [-0.36, 0.34], [0.28, 0.32], [0.64, 0.46], [0.70, 0.88], [0.46, 0.92], [0.30, 0.48], [-0.16, 0.48], [-0.24, 0.72], [-0.78, 0.74], [-0.88, 0.58]];
      parts.push(
        { geo: makeSculptedProfileGeo(bodyProfile, bodyW, { bevel: 0.045, beltY: 0.56, roofY: 0.96, roofTaper: 0.16 }), color: 0xffffff, paint: 1.0, rough: 0.22 },
        // Contoured black seat
        { geo: new THREE.BoxGeometry(bodyW * 0.84, 0.12, isMaxi ? 0.72 : 0.60), x: 0, y: 0.78, z: -0.34, color: 0x181f2a, paint: 0, rough: 0.82 },
        // Front mudguard
        { geo: new THREE.CylinderGeometry(0.28, 0.28, 0.15, 10, 1, false, -0.35, Math.PI * 0.65), x: 0, y: 0.25, z: isMaxi ? 0.68 : 0.64, rz: Math.PI * 0.5, color: 0xffffff, paint: 1.0, rough: 0.24 },
        // Modern V-shaped headlamp lens
        { geo: new THREE.BoxGeometry(isMaxi ? 0.28 : 0.22, 0.14, 0.08), x: 0, y: 0.78, z: isMaxi ? 0.83 : 0.69, rx: -0.18, color: 0xf8fafc, paint: 0, rough: 0.10 }
      );
      if (isMaxi) {
        // Tinted sporty maxi windscreen
        parts.push({
          geo: new THREE.BoxGeometry(0.32, 0.30, 0.04),
          x: 0, y: 1.08, z: 0.62, rx: -0.42, color: 0x0f172a, paint: 0, rough: 0.10,
        });
      }
    }

    // 2. Shared Bike Hardware: Handlebars, Twin Mirrors, Angled Chrome Exhaust (Right side = -X), Rear Taillight & Plate
    parts.push(
      { geo: new THREE.CylinderGeometry(0.022, 0.022, 0.64, 7), x: 0, y: 0.98, z: 0.42, rz: Math.PI * 0.5, color: 0x1e293b, paint: 0, rough: 0.55 },
      // Mirrors left & right
      { geo: new THREE.BoxGeometry(0.08, 0.055, 0.03), x: 0.30, y: 1.11, z: 0.44, color: 0x1e293b, paint: 0, rough: 0.40 },
      { geo: new THREE.BoxGeometry(0.08, 0.055, 0.03), x: -0.30, y: 1.11, z: 0.44, color: 0x1e293b, paint: 0, rough: 0.40 },
      // Right-side chrome exhaust muffler (-X)
      { geo: new THREE.CylinderGeometry(0.052, 0.045, 0.64, 8), x: -0.20, y: 0.36, z: -0.46, rx: Math.PI * 0.5 - 0.18, color: 0xcbd5e1, paint: 0, rough: 0.20 },
      // Rear red taillight & black plate
      { geo: new THREE.BoxGeometry(0.18, 0.09, 0.06), x: 0, y: 0.74, z: -0.88, color: 0xb91c1c, paint: 0, rough: 0.16 },
      { geo: new THREE.BoxGeometry(0.16, 0.10, 0.02), x: 0, y: 0.58, z: -0.90, rx: 0.24, color: 0x0f172a, paint: 0, rough: 0.65 }
    );

    // 3. Natural Seated Indonesian Commuter Rider (Untinted Jacket, Arms Gripping Bars, Legs, Rounded Helmet + Visor)
    const jacketCol = variant === "sm_compact" ? 0x15803d : variant === "sm_maxi" ? 0x1e293b : variant === "sm_retro" ? 0x334155 : variant === "sm_naked" ? 0x111827 : 0x1e3a5f;
    const helmetCol = variant === "sm_compact" ? 0x16a34a : variant === "sm_retro" ? 0xf8fafc : variant === "sm_naked" ? 0x0f172a : 0x334155;
    const leanFwd = isNaked ? 0.28 : isMaxi ? 0.10 : 0.16;
    parts.push(
      // Torso (rounded capsule/box)
      { geo: new THREE.CapsuleGeometry(0.16, 0.30, 4, 8), x: 0, y: 1.08, z: -0.16, rx: leanFwd, color: jacketCol, paint: 0, rough: 0.76 },
      // Left & Right Arms reaching forward to handlebars
      { geo: new THREE.CapsuleGeometry(0.055, 0.34, 3, 6), x: 0.22, y: 1.07, z: 0.12, rx: Math.PI * 0.42, rz: -0.12, color: jacketCol, paint: 0, rough: 0.76 },
      { geo: new THREE.CapsuleGeometry(0.055, 0.34, 3, 6), x: -0.22, y: 1.07, z: 0.12, rx: Math.PI * 0.42, rz: 0.12, color: jacketCol, paint: 0, rough: 0.76 },
      // Thighs & lower legs (dark trousers/jeans)
      { geo: new THREE.CapsuleGeometry(0.068, 0.30, 3, 6), x: 0.18, y: 0.72, z: 0.04, rx: Math.PI * 0.38, color: 0x1e293b, paint: 0, rough: 0.84 },
      { geo: new THREE.CapsuleGeometry(0.068, 0.30, 3, 6), x: -0.18, y: 0.72, z: 0.04, rx: Math.PI * 0.38, color: 0x1e293b, paint: 0, rough: 0.84 },
      { geo: new THREE.CapsuleGeometry(0.056, 0.28, 3, 6), x: 0.19, y: 0.48, z: 0.16, rx: -0.15, color: 0x1e293b, paint: 0, rough: 0.84 },
      { geo: new THREE.CapsuleGeometry(0.056, 0.28, 3, 6), x: -0.19, y: 0.48, z: 0.16, rx: -0.15, color: 0x1e293b, paint: 0, rough: 0.84 },
      // Helmet + glossy dark visor
      { geo: new THREE.SphereGeometry(0.165, 10, 8), x: 0, y: 1.44, z: -0.06, color: helmetCol, paint: 0, rough: 0.22 },
      { geo: new THREE.SphereGeometry(0.152, 8, 6, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.28, Math.PI * 0.32), x: 0, y: 1.44, z: -0.02, ry: Math.PI * 0.5, color: 0x090d16, paint: 0, rough: 0.08 }
    );

    const merged = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  /* ------------------------------------------------------------------------
     Angkot Biru Depok, Bus Biskita Trans Depok, Truk Box & Truk Bak
     ------------------------------------------------------------------------ */
  function buildAngkotGeo() {
    const spec = VEHICLE_SPECS.au;
    const w = spec.wid, L = spec.len;
    const parts = [];
    const profile = [
      [-2.06, 0.34], [-1.62, 0.32], [-1.52, 0.58], [-1.30, 0.64], [-1.08, 0.58], [-0.98, 0.31],
      [1.00, 0.31], [1.10, 0.58], [1.32, 0.64], [1.54, 0.58], [1.64, 0.32],
      [2.04, 0.36], [2.10, 0.70], [2.04, 1.06], [1.68, 1.80], [-1.96, 1.82], [-2.10, 1.12], [-2.10, 0.62],
    ];
    parts.push(
      { geo: makeSculptedProfileGeo(profile, w, { bevel: 0.06, beltY: 1.06, roofY: 1.84, roofTaper: 0.11, nosePinchZ: 1.55, maxZ: 2.12, endPinch: 0.06 }), color: 0x0284c7, paint: 0, rough: 0.26 },
      // Classic Depok light-blue belt stripe
      { geo: new THREE.BoxGeometry(w + 0.02, 0.14, L * 0.94), x: 0, y: 0.98, z: -0.02, color: 0xbae6fd, paint: 0, rough: 0.28 },
      // Panoramic tinted passenger windows + raked front glass (proud 1cm with matching taper)
      { geo: makeSculptedProfileGeo([[-1.92, 1.12], [1.94, 1.12], [1.66, 1.70], [-1.88, 1.70]], w * 1.008, { bevel: 0.018, beltY: 1.06, roofY: 1.84, roofTaper: 0.11 }), color: 0x0d1829, paint: 0, rough: 0.08 },
      { geo: new THREE.BoxGeometry(w * 0.96, 0.56, 0.10), x: 0, y: 1.42, z: 0.36, color: 0x0284c7, paint: 0, rough: 0.28 },
      { geo: new THREE.BoxGeometry(w * 0.96, 0.56, 0.10), x: 0, y: 1.42, z: -0.78, color: 0x0284c7, paint: 0, rough: 0.28 },
      // Roof trayek box (yellow)
      { geo: new THREE.BoxGeometry(0.56, 0.18, 0.24), x: 0, y: 1.91, z: 0.92, color: 0xfef08a, paint: 0, rough: 0.35 }
    );
    pushWheelArchesAndUnderbody(parts, spec, w, false);
    pushCarExteriorTrim(parts, {
      w, L, frontZ: 2.08, rearZ: -2.08, headY: 0.68, tailY: 0.74, beltY: 1.06,
      mirrorZ: 1.55, mirrorY: 1.18, isSuv: false, hasRoofRails: false, plateColor: 0xfacc15, grilleH: 0.18, grilleW: 0.88,
    });
    const merged = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function buildBiskitaGeo() {
    const spec = VEHICLE_SPECS.bus;
    const w = spec.wid, L = spec.len;
    const parts = [];
    const profile = [
      [-4.22, 0.42], [-3.04, 0.40], [-2.92, 0.82], [-2.56, 0.92], [-2.20, 0.82], [-2.08, 0.40],
      [2.24, 0.40], [2.36, 0.82], [2.72, 0.92], [3.08, 0.82], [3.20, 0.40],
      [4.20, 0.44], [4.28, 0.98], [4.22, 2.54], [3.94, 2.86], [-4.10, 2.86], [-4.28, 2.54], [-4.28, 0.86],
    ];
    parts.push(
      { geo: makeSculptedProfileGeo(profile, w, { bevel: 0.09, beltY: 1.24, roofY: 2.88, roofTaper: 0.06, nosePinchZ: 3.70, maxZ: 4.30, endPinch: 0.05 }), color: 0xf8fafc, paint: 0, rough: 0.24 },
      // Iconic Biskita Blue/Teal Livery Stripe
      { geo: new THREE.BoxGeometry(w + 0.025, 0.30, L * 0.96), x: 0, y: 1.12, z: 0, color: 0x0284c7, paint: 0, rough: 0.26 },
      { geo: new THREE.BoxGeometry(w + 0.03, 0.09, L * 0.95), x: 0, y: 1.32, z: 0, color: 0x14b8a6, paint: 0, rough: 0.26 },
      // Panoramic tinted glass band & front windshield (proud 1cm with matching taper)
      { geo: makeSculptedProfileGeo([[-4.02, 1.44], [4.20, 1.44], [4.12, 2.46], [-4.02, 2.46]], w * 1.008, { bevel: 0.02, beltY: 1.24, roofY: 2.88, roofTaper: 0.06 }), color: 0x0c1726, paint: 0, rough: 0.08 },
      // Cyan LED Route Display Board
      { geo: new THREE.BoxGeometry(1.32, 0.22, 0.08), x: 0, y: 2.58, z: 4.24, color: 0x22d3ee, paint: 0, rough: 0.15 },
      // Sculpted Roof AC Pod
      { geo: makeSculptedProfileGeo([[-0.65, 2.84], [1.45, 2.84], [1.22, 3.10], [-0.45, 3.10]], w * 0.62, { bevel: 0.05, beltY: 2.84, roofY: 3.12, roofTaper: 0.14 }), color: 0xe2e8f0, paint: 0, rough: 0.34 },
      // Long stalk bus mirrors
      { geo: new THREE.BoxGeometry(0.14, 0.32, 0.12), x: w * 0.56, y: 1.88, z: 4.18, color: 0x1e293b, paint: 0, rough: 0.45 },
      { geo: new THREE.BoxGeometry(0.14, 0.32, 0.12), x: -w * 0.56, y: 1.88, z: 4.18, color: 0x1e293b, paint: 0, rough: 0.45 }
    );
    pushWheelArchesAndUnderbody(parts, spec, w, false);
    pushCarExteriorTrim(parts, {
      w, L, frontZ: 4.26, rearZ: -4.26, headY: 0.82, tailY: 1.05, beltY: 1.24,
      mirrorZ: 3.95, mirrorY: 1.75, isSuv: false, hasRoofRails: false, plateColor: 0xfacc15, grilleH: 0.24, grilleW: 1.36,
    });
    const merged = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function buildTruckVariant(variant) {
    const isBox = variant === "kb_box";
    const spec = VEHICLE_SPECS[variant];
    const w = spec.wid, L = spec.len;
    const parts = [];
    const cabZ0 = L * 0.5 - 1.84;
    const cabZ1 = L * 0.5 - 0.04;
    const cabCol = isBox ? 0xf1f5f9 : 0xfacc15; // White box-truck cab, Classic Yellow Colt Diesel bak cab

    // Sculpted Forward-Control Cab (raked windshield + wind deflector)
    const cabProfile = [
      [cabZ0, 0.64], [cabZ1 - 0.08, 0.64], [cabZ1, 0.92], [cabZ1 - 0.06, 1.56],
      [cabZ1 - 0.32, 2.28], [cabZ0 + 0.06, 2.30], [cabZ0, 2.18],
    ];
    parts.push(
      { geo: makeSculptedProfileGeo(cabProfile, w * 0.92, { bevel: 0.06, beltY: 1.48, roofY: 2.32, roofTaper: 0.09, nosePinchZ: cabZ1 - 0.35, maxZ: cabZ1 + 0.02, endPinch: 0.06 }), color: cabCol, paint: 0, rough: 0.26 },
      // Cab Windshield & Side Glass (proud 1cm with matching taper)
      { geo: makeSculptedProfileGeo([[cabZ0 + 0.16, 1.54], [cabZ1 - 0.05, 1.54], [cabZ1 - 0.28, 2.18], [cabZ0 + 0.16, 2.18]], w * 0.935, { bevel: 0.018, beltY: 1.48, roofY: 2.32, roofTaper: 0.09 }), color: 0x0d1829, paint: 0, rough: 0.08 },
      // Steel Chassis Frame Rails + Side Fuel Tank + Rear Underrun Bumper
      { geo: new THREE.BoxGeometry(w * 0.68, 0.26, L - 0.55), x: 0, y: 0.66, z: -0.10, color: 0x1e293b, paint: 0, rough: 0.78 },
      { geo: new THREE.CylinderGeometry(0.18, 0.18, 0.76, 8), x: -w * 0.38, y: 0.62, z: 0.25, rx: Math.PI * 0.5, color: 0x334155, paint: 0, rough: 0.55 },
      { geo: new THREE.BoxGeometry(w * 0.86, 0.14, 0.12), x: 0, y: 0.48, z: -L * 0.5 + 0.12, color: 0xe2e8f0, paint: 0, rough: 0.45 },
      // Tall Truck Side Mirrors
      { geo: new THREE.BoxGeometry(0.10, 0.30, 0.08), x: w * 0.52, y: 1.78, z: cabZ1 - 0.32, color: 0x1e293b, paint: 0, rough: 0.45 },
      { geo: new THREE.BoxGeometry(0.10, 0.30, 0.08), x: -w * 0.52, y: 1.78, z: cabZ1 - 0.32, color: 0x1e293b, paint: 0, rough: 0.45 }
    );

    const cargoLen = L - 2.08;
    const cargoZ = -0.96;
    if (isBox) {
      // Aerodynamic Wind Deflector + Clean Corrugated Aluminum Box with Blue Band
      parts.push(
        { geo: makeSculptedProfileGeo([[cabZ0 + 0.10, 2.28], [cabZ1 - 0.38, 2.28], [cabZ0 + 0.10, 2.82]], w * 0.84, { bevel: 0.04, beltY: 2.28, roofY: 2.84, roofTaper: 0.12 }), color: 0xe2e8f0, paint: 0, rough: 0.28 },
        { geo: new THREE.BoxGeometry(w, 2.04, cargoLen), x: 0, y: 1.80, z: cargoZ, color: 0xf1f5f9, paint: 0, rough: 0.34 },
        { geo: new THREE.BoxGeometry(w + 0.025, 0.24, cargoLen - 0.08), x: 0, y: 2.52, z: cargoZ, color: 0x0284c7, paint: 0, rough: 0.28 },
        { geo: new THREE.BoxGeometry(w + 0.02, 0.10, cargoLen - 0.04), x: 0, y: 0.88, z: cargoZ, color: 0x94a3b8, paint: 0, rough: 0.32 }
      );
    } else {
      // Classic Green Slatted Wood/Steel Cargo Bed + Tarpaulin-Covered Load
      parts.push(
        { geo: new THREE.BoxGeometry(w, 1.18, cargoLen), x: 0, y: 1.38, z: cargoZ, color: 0x15803d, paint: 0, rough: 0.62 },
        { geo: new THREE.BoxGeometry(w + 0.025, 0.12, cargoLen + 0.02), x: 0, y: 1.88, z: cargoZ, color: 0xfacc15, paint: 0, rough: 0.42 },
        { geo: makeSculptedProfileGeo([[cargoZ - cargoLen * 0.45, 1.94], [cargoZ + cargoLen * 0.45, 1.94], [cargoZ + cargoLen * 0.36, 2.38], [cargoZ - cargoLen * 0.36, 2.38]], w * 0.90, { bevel: 0.06, beltY: 1.94, roofY: 2.40, roofTaper: 0.16 }), color: 0x1e3a8a, paint: 0, rough: 0.78 }
      );
    }

    pushCarExteriorTrim(parts, {
      w: w * 0.92, L, frontZ: spec.lamp.frontZ, rearZ: spec.lamp.rearZ,
      headY: spec.lamp.headY, tailY: spec.lamp.tailY, beltY: 1.48,
      mirrorZ: cabZ1 - 0.40, mirrorY: 1.72, isSuv: false, hasRoofRails: false, plateColor: 0xfacc15, grilleH: 0.28, grilleW: 1.24,
    });

    const merged = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  function buildVariantGeometry(variant) {
    if (variant.startsWith("sm_")) return buildMotoVariant(variant);
    if (variant.startsWith("mp_")) return buildCarVariant(variant);
    if (variant === "au") return buildAngkotGeo();
    if (variant === "bus") return buildBiskitaGeo();
    return buildTruckVariant(variant);
  }

  /* ------------------------------------------------------------------------
     Shared Unit-Radius Spinning Alloy Wheel Geometries (Car + Motorcycle)
     Unit scale: radius = 1.0, width = 1.0, axle along X (rotates around X to roll +Z)
     ------------------------------------------------------------------------ */
  function buildWheelGeometry(isMoto = false) {
    const parts = [];
    const tireSegs = isMoto ? 14 : 16;
    // Outer rubber tire tread & sidewall
    parts.push({
      geo: new THREE.CylinderGeometry(1.0, 1.0, 1.0, tireSegs),
      rz: Math.PI * 0.5, color: 0x151921, paint: 0, rough: 0.86,
    });
    // Slightly beveled tire shoulder rings
    parts.push({
      geo: new THREE.CylinderGeometry(0.92, 1.0, 0.14, tireSegs),
      x: 0.46, rz: Math.PI * 0.5, color: 0x1b202a, paint: 0, rough: 0.82,
    });
    parts.push({
      geo: new THREE.CylinderGeometry(1.0, 0.92, 0.14, tireSegs),
      x: -0.46, rz: Math.PI * 0.5, color: 0x1b202a, paint: 0, rough: 0.82,
    });
    // Dark inner rim drum
    const rimR = isMoto ? 0.64 : 0.62;
    parts.push({
      geo: new THREE.CylinderGeometry(rimR, rimR, 1.03, 12),
      rz: Math.PI * 0.5, color: 0x262e3d, paint: 0, rough: 0.45,
    });
    // Bright metallic outer alloy lip ring
    parts.push({
      geo: new THREE.TorusGeometry(rimR * 0.92, 0.055, 6, 12),
      x: 0.50, ry: Math.PI * 0.5, color: 0xe2e8f0, paint: 0, rough: 0.18,
    });
    parts.push({
      geo: new THREE.TorusGeometry(rimR * 0.92, 0.055, 6, 12),
      x: -0.50, ry: Math.PI * 0.5, color: 0xe2e8f0, paint: 0, rough: 0.18,
    });
    // 5-Spoke Alloy Rim Bars (visible rotation cue as the wheel spins!)
    const spokes = 5;
    for (let k = 0; k < spokes; k++) {
      const ang = (k / spokes) * Math.PI * 2;
      parts.push({
        geo: new THREE.BoxGeometry(1.07, rimR * 0.92, isMoto ? 0.11 : 0.14),
        y: Math.cos(ang) * rimR * 0.44,
        z: Math.sin(ang) * rimR * 0.44,
        rx: ang,
        color: 0xdbe3ee, paint: 0, rough: 0.16,
      });
    }
    // Center alloy hubcap
    parts.push({
      geo: new THREE.CylinderGeometry(0.17, 0.17, 1.09, 8),
      rz: Math.PI * 0.5, color: 0x94a3b8, paint: 0, rough: 0.22,
    });

    const merged = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return merged;
  }

  /* ------------------------------------------------------------------------
     Free Procedural Sky-Horizon PBR Environment Map (0 KB External HDRI)
     ------------------------------------------------------------------------ */
  const _envCache = {};
  function getProceduralEnvMap(renderer, lightMode = "day") {
    if (!renderer || typeof THREE.PMREMGenerator !== "function") return null;
    const key = lightMode === "night" ? "night" : lightMode === "sunset" ? "sunset" : "day";
    if (_envCache[key]) return _envCache[key];

    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    if (key === "night") {
      grad.addColorStop(0.0, "#0b1530");
      grad.addColorStop(0.42, "#1e3a5f");
      grad.addColorStop(0.50, "#64748b");
      grad.addColorStop(0.56, "#1f2937");
      grad.addColorStop(1.0, "#090d16");
    } else if (key === "sunset") {
      grad.addColorStop(0.0, "#3b82f6");
      grad.addColorStop(0.34, "#fb923c");
      grad.addColorStop(0.49, "#fef3c7");
      grad.addColorStop(0.54, "#6b7280");
      grad.addColorStop(1.0, "#27272a");
    } else {
      grad.addColorStop(0.0, "#2563eb");
      grad.addColorStop(0.32, "#93c5fd");
      grad.addColorStop(0.48, "#f8fafc");
      grad.addColorStop(0.53, "#94a3b8");
      grad.addColorStop(0.66, "#475569");
      grad.addColorStop(1.0, "#1e293b");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Soft bright sun highlight band for realistic Evermotion-style specular gleam on car hoods & glass
    const sunX = key === "sunset" ? 64 : 184;
    const sunY = key === "sunset" ? 56 : 30;
    const sunR = key === "night" ? 18 : 34;
    const rad = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, sunR);
    rad.addColorStop(0.0, key === "night" ? "rgba(186,230,253,0.75)" : "rgba(255,254,245,0.98)");
    rad.addColorStop(0.45, key === "sunset" ? "rgba(253,186,116,0.55)" : "rgba(255,255,255,0.45)");
    rad.addColorStop(1.0, "rgba(255,255,255,0.0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 256, 128);

    const tex = new THREE.CanvasTexture(cvs);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const rt = pmrem.fromEquirectangular(tex);
      tex.dispose();
      pmrem.dispose();
      _envCache[key] = rt.texture;
      return rt.texture;
    } catch (_err) {
      _envCache[key] = tex;
      return tex;
    }
  }

  /* ------------------------------------------------------------------------
     PBR Vehicle Material Factory with aMatMask (Selective Paint Tint + Per-Part Roughness)
     ------------------------------------------------------------------------ */
  function createMaskedVehicleMaterial(opts = {}) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: opts.roughness ?? 0.30,
      metalness: opts.metalness ?? 0.32,
      envMapIntensity: opts.envMapIntensity ?? 1.15,
    });
    mat.customProgramCacheKey = () => (opts.usePaintMask ? "veh-pbr-mask-tinted-v64" : "veh-pbr-mask-fixed-v64");
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "attribute vec2 aMatMask;\nvarying vec2 vMatMask;\n" +
        shader.vertexShader.replace(
          "#include <color_vertex>",
          `vMatMask = aMatMask;
          #if defined( USE_COLOR_ALPHA )
            vColor = vec4( 1.0 );
          #elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
            vColor = vec3( 1.0 );
          #endif
          #ifdef USE_COLOR
            vColor *= color;
          #endif
          #ifdef USE_INSTANCING_COLOR
            vColor.xyz *= mix( vec3( 1.0 ), instanceColor.xyz, ${opts.usePaintMask ? "aMatMask.x" : "0.0"} );
          #endif`
        );
      shader.fragmentShader =
        "varying vec2 vMatMask;\n" +
        shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor = clamp( vMatMask.y, 0.08, 0.94 );"
        );
    };
    return mat;
  }

  window.SIM3D.VehicleModels = {
    VEHICLE_SPECS,
    VARIANT_KEYS: Object.keys(VEHICLE_SPECS),
    SM_KEYS: ["sm_compact", "sm_maxi", "sm_retro", "sm_bebek", "sm_naked"],
    MP_KEYS: ["mp_mpv", "mp_innova", "mp_hatch", "mp_suv", "mp_sedan", "mp_pickup"],
    KB_KEYS: ["kb_box", "kb_bak"],
    pickColorForVariant,
    buildVariantGeometry,
    buildWheelGeometry,
    getProceduralEnvMap,
    createMaskedVehicleMaterial,
  };
})();
