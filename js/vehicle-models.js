/* ============================================================================
 * js/vehicle-models.js - KAJIAN_2 v6.5 Modern 2023-2026 Indonesian Fleet
 * - Proporsi & Gaya Otentik Mobil Modern 2023-2026 Indonesia:
 *   * Toyota Veloz / All New Avanza, Innova Zenix, Agya GR Sport (Two-Tone),
 *     Raize GR Sport (Two-Tone), Modern Fastback Sedan RS, & Hilux Rangga
 *   * Beltline tinggi aerodinamis, kaca ramping landai (~50 deg), floating roof
 *   * Grille trapesium/heksagonal gloss-black besar, lampu LED sipit + DRL tajam,
 *     air curtain bumper, aero side skirt, connected full-width LED taillight bar,
 *     rear diffuser, & velg two-tone machined 17"-18" berputar/berbelok
 * - Kabin Berongga + Kaca Film Smoked Semi-Transparan Reflektif + Interior Setir Kanan
 *   (Dasbor, Setir Kanan, Jok, Pengemudi Memegang Setir, & 1-2 Penumpang)
 * - 100% Gratis, 0 KB Aset Eksternal, Hemat Draw Call & Responsif Desktop/Mobile
 * ============================================================================ */
(function () {
  "use strict";

  window.SIM3D = window.SIM3D || {};
  const THREE = window.THREE;

  /* ------------------------------------------------------------------------
     15 Indonesian Vehicle Variant Specs (2023-2026 Proportions & Axles)
     ------------------------------------------------------------------------ */
  const VEHICLE_SPECS = {
    // 5 Sepeda Motor (SM - 54% SSOT)
    sm_compact: {
      group: "SM", label: "Beat/Vario", len: 1.92, wid: 0.72, h: 1.14, roofH: 1.54,
      maxV: 12.6, acc: 3.4, dec: 6.2, poolCap: 130, hasRider: true, isMoto: true, hasGlass: false,
      lamp: { frontZ: 0.88, rearZ: -0.92, headY: 0.86, tailY: 0.76, halfW: 0.0, sideW: 0.30 },
      wheels: [
        { x: 0, y: 0.23, z: 0.64, r: 0.23, w: 0.10, steer: true },
        { x: 0, y: 0.23, z: -0.62, r: 0.23, w: 0.11, steer: false },
      ],
    },
    sm_maxi: {
      group: "SM", label: "NMAX/PCX", len: 2.04, wid: 0.78, h: 1.20, roofH: 1.56,
      maxV: 12.8, acc: 3.3, dec: 6.1, poolCap: 105, hasRider: true, isMoto: true, hasGlass: false,
      lamp: { frontZ: 0.94, rearZ: -0.96, headY: 0.88, tailY: 0.78, halfW: 0.0, sideW: 0.34 },
      wheels: [
        { x: 0, y: 0.24, z: 0.68, r: 0.24, w: 0.12, steer: true },
        { x: 0, y: 0.24, z: -0.66, r: 0.24, w: 0.13, steer: false },
      ],
    },
    sm_retro: {
      group: "SM", label: "Vespa/Scoopy", len: 1.88, wid: 0.72, h: 1.14, roofH: 1.52,
      maxV: 12.0, acc: 3.2, dec: 6.0, poolCap: 80, hasRider: true, isMoto: true, hasGlass: false,
      lamp: { frontZ: 0.86, rearZ: -0.90, headY: 0.94, tailY: 0.74, halfW: 0.0, sideW: 0.30 },
      wheels: [
        { x: 0, y: 0.22, z: 0.62, r: 0.22, w: 0.10, steer: true },
        { x: 0, y: 0.22, z: -0.60, r: 0.22, w: 0.11, steer: false },
      ],
    },
    sm_bebek: {
      group: "SM", label: "Supra/Revo", len: 1.94, wid: 0.70, h: 1.12, roofH: 1.52,
      maxV: 12.2, acc: 3.3, dec: 6.1, poolCap: 75, hasRider: true, isMoto: true, hasGlass: false,
      lamp: { frontZ: 0.90, rearZ: -0.92, headY: 0.88, tailY: 0.76, halfW: 0.0, sideW: 0.29 },
      wheels: [
        { x: 0, y: 0.26, z: 0.65, r: 0.26, w: 0.09, steer: true },
        { x: 0, y: 0.26, z: -0.63, r: 0.26, w: 0.10, steer: false },
      ],
    },
    sm_naked: {
      group: "SM", label: "Sport/Naked", len: 2.02, wid: 0.76, h: 1.16, roofH: 1.54,
      maxV: 13.0, acc: 3.6, dec: 6.4, poolCap: 75, hasRider: true, isMoto: true, hasGlass: false,
      lamp: { frontZ: 0.92, rearZ: -0.94, headY: 0.88, tailY: 0.80, halfW: 0.0, sideW: 0.32 },
      wheels: [
        { x: 0, y: 0.27, z: 0.68, r: 0.27, w: 0.11, steer: true },
        { x: 0, y: 0.27, z: -0.66, r: 0.27, w: 0.13, steer: false },
      ],
    },

    // 6 Modern 2023-2026 Indonesian Passenger & Commercial Cars (MP - 36% SSOT)
    mp_mpv: {
      group: "MP", label: "Veloz/Avanza 2025", len: 4.48, wid: 1.78, h: 1.68, roofH: 1.68,
      maxV: 11.2, acc: 2.4, dec: 5.2, poolCap: 110, hasGlass: true,
      lamp: { frontZ: 2.24, rearZ: -2.24, headY: 0.84, tailY: 0.98, halfW: 0.62, sideW: 0.82 },
      wheels: [
        { x: 0.83, y: 0.34, z: 1.38, r: 0.34, w: 0.22, steer: true },
        { x: -0.83, y: 0.34, z: 1.38, r: 0.34, w: 0.22, steer: true },
        { x: 0.83, y: 0.34, z: -1.36, r: 0.34, w: 0.22, steer: false },
        { x: -0.83, y: 0.34, z: -1.36, r: 0.34, w: 0.22, steer: false },
      ],
    },
    mp_innova: {
      group: "MP", label: "Innova Zenix 2025", len: 4.76, wid: 1.86, h: 1.78, roofH: 1.78,
      maxV: 11.4, acc: 2.5, dec: 5.2, poolCap: 75, hasGlass: true,
      lamp: { frontZ: 2.38, rearZ: -2.38, headY: 0.90, tailY: 1.04, halfW: 0.66, sideW: 0.86 },
      wheels: [
        { x: 0.87, y: 0.36, z: 1.46, r: 0.36, w: 0.23, steer: true },
        { x: -0.87, y: 0.36, z: 1.46, r: 0.36, w: 0.23, steer: true },
        { x: 0.87, y: 0.36, z: -1.42, r: 0.36, w: 0.23, steer: false },
        { x: -0.87, y: 0.36, z: -1.42, r: 0.36, w: 0.23, steer: false },
      ],
    },
    mp_hatch: {
      group: "MP", label: "Agya GR Sport 2025", len: 3.88, wid: 1.70, h: 1.52, roofH: 1.52,
      maxV: 11.0, acc: 2.5, dec: 5.3, poolCap: 85, hasGlass: true,
      lamp: { frontZ: 1.94, rearZ: -1.94, headY: 0.76, tailY: 0.90, halfW: 0.58, sideW: 0.78 },
      wheels: [
        { x: 0.79, y: 0.31, z: 1.24, r: 0.31, w: 0.20, steer: true },
        { x: -0.79, y: 0.31, z: 1.24, r: 0.31, w: 0.20, steer: true },
        { x: 0.79, y: 0.31, z: -1.22, r: 0.31, w: 0.20, steer: false },
        { x: -0.79, y: 0.31, z: -1.22, r: 0.31, w: 0.20, steer: false },
      ],
    },
    mp_suv: {
      group: "MP", label: "Raize GR Sport 2025", len: 4.18, wid: 1.78, h: 1.66, roofH: 1.66,
      maxV: 11.2, acc: 2.4, dec: 5.1, poolCap: 75, hasGlass: true,
      lamp: { frontZ: 2.09, rearZ: -2.09, headY: 0.86, tailY: 0.98, halfW: 0.62, sideW: 0.82 },
      wheels: [
        { x: 0.83, y: 0.36, z: 1.32, r: 0.36, w: 0.23, steer: true },
        { x: -0.83, y: 0.36, z: 1.32, r: 0.36, w: 0.23, steer: true },
        { x: 0.83, y: 0.36, z: -1.30, r: 0.36, w: 0.23, steer: false },
        { x: -0.83, y: 0.36, z: -1.30, r: 0.36, w: 0.23, steer: false },
      ],
    },
    mp_sedan: {
      group: "MP", label: "Civic/Camry RS 2025", len: 4.64, wid: 1.82, h: 1.43, roofH: 1.43,
      maxV: 11.6, acc: 2.6, dec: 5.4, poolCap: 60, hasGlass: true,
      lamp: { frontZ: 2.32, rearZ: -2.32, headY: 0.72, tailY: 0.86, halfW: 0.64, sideW: 0.84 },
      wheels: [
        { x: 0.85, y: 0.34, z: 1.42, r: 0.34, w: 0.22, steer: true },
        { x: -0.85, y: 0.34, z: 1.42, r: 0.34, w: 0.22, steer: true },
        { x: 0.85, y: 0.34, z: -1.38, r: 0.34, w: 0.22, steer: false },
        { x: -0.85, y: 0.34, z: -1.38, r: 0.34, w: 0.22, steer: false },
      ],
    },
    mp_pickup: {
      group: "MP", label: "Hilux Rangga 2025", len: 4.68, wid: 1.78, h: 1.74, roofH: 1.74,
      maxV: 10.6, acc: 2.2, dec: 4.9, poolCap: 55, hasGlass: true,
      lamp: { frontZ: 2.34, rearZ: -2.32, headY: 0.84, tailY: 0.82, halfW: 0.62, sideW: 0.82 },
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
      maxV: 9.6, acc: 2.0, dec: 4.8, poolCap: 48, hasCabinGlow: true, hasGlass: true,
      lamp: { frontZ: 2.12, rearZ: -2.12, headY: 0.70, tailY: 0.76, halfW: 0.56, sideW: 0.76 },
      wheels: [
        { x: 0.78, y: 0.29, z: 1.32, r: 0.29, w: 0.19, steer: true },
        { x: -0.78, y: 0.29, z: 1.32, r: 0.29, w: 0.19, steer: true },
        { x: 0.78, y: 0.29, z: -1.30, r: 0.29, w: 0.19, steer: false },
        { x: -0.78, y: 0.29, z: -1.30, r: 0.29, w: 0.19, steer: false },
      ],
    },
    bus: {
      group: "BUS", label: "Biskita", len: 8.60, wid: 2.28, h: 2.94, roofH: 2.94,
      maxV: 9.0, acc: 1.6, dec: 4.4, poolCap: 20, hasCabinGlow: true, hasGlass: true,
      lamp: { frontZ: 4.30, rearZ: -4.30, headY: 0.84, tailY: 1.05, halfW: 0.82, sideW: 1.06 },
      wheels: [
        { x: 1.06, y: 0.43, z: 2.72, r: 0.43, w: 0.27, steer: true },
        { x: -1.06, y: 0.43, z: 2.72, r: 0.43, w: 0.27, steer: true },
        { x: 1.06, y: 0.43, z: -2.56, r: 0.43, w: 0.29, steer: false },
        { x: -1.06, y: 0.43, z: -2.56, r: 0.43, w: 0.29, steer: false },
      ],
    },
    kb_box: {
      group: "KB", label: "Truk Box", len: 6.35, wid: 2.12, h: 2.86, roofH: 2.86,
      maxV: 8.5, acc: 1.5, dec: 4.2, poolCap: 24, hasGlass: true,
      lamp: { frontZ: 3.18, rearZ: -3.16, headY: 0.90, tailY: 0.82, halfW: 0.74, sideW: 0.96 },
      wheels: [
        { x: 0.95, y: 0.40, z: 2.08, r: 0.40, w: 0.25, steer: true },
        { x: -0.95, y: 0.40, z: 2.08, r: 0.40, w: 0.25, steer: true },
        { x: 0.95, y: 0.40, z: -1.78, r: 0.40, w: 0.28, steer: false },
        { x: -0.95, y: 0.40, z: -1.78, r: 0.40, w: 0.28, steer: false },
      ],
    },
    kb_bak: {
      group: "KB", label: "Truk Bak", len: 6.50, wid: 2.14, h: 2.54, roofH: 2.54,
      maxV: 8.4, acc: 1.5, dec: 4.1, poolCap: 24, hasGlass: true,
      lamp: { frontZ: 3.25, rearZ: -3.22, headY: 0.90, tailY: 0.82, halfW: 0.74, sideW: 0.96 },
      wheels: [
        { x: 0.96, y: 0.40, z: 2.12, r: 0.40, w: 0.25, steer: true },
        { x: -0.96, y: 0.40, z: 2.12, r: 0.40, w: 0.25, steer: true },
        { x: 0.96, y: 0.40, z: -1.82, r: 0.40, w: 0.28, steer: false },
        { x: -0.96, y: 0.40, z: -1.82, r: 0.40, w: 0.28, steer: false },
      ],
    },
  };

  // Modern 2023-2026 Indonesian Metallic & Pearl Showroom Colors
  const VARIANT_PALETTES = {
    sm_compact: [0x1e293b, 0xdc2626, 0xf8fafc, 0x1d4ed8, 0x334155, 0x059669],
    sm_maxi:    [0x0f172a, 0xf1f5f9, 0x475569, 0x991b1b, 0x1e3a8a, 0x3f3f46],
    sm_retro:   [0xfacc15, 0xf8fafc, 0x38bdf8, 0xef4444, 0x10b981, 0xfb923c],
    sm_bebek:   [0x111827, 0xb91c1c, 0x1e40af, 0x374151, 0xd97706],
    sm_naked:   [0xf97316, 0xdc2626, 0x111827, 0x2563eb, 0xf8fafc],
    mp_mpv:     [0xf8fafc, 0xd8dde4, 0x525c6b, 0x1a202c, 0x9aa3b0, 0x881337], // Veloz Platinum White / Silver / Steel Grey / Black
    mp_innova:  [0xf8fafc, 0x171d28, 0x64748b, 0xd5dae2, 0x3f4c5e],          // Zenix Pearl White / Attitude Black / Grey Metallic
    mp_hatch:   [0xdc2626, 0xf8fafc, 0xeab308, 0xd4d8df, 0xf97316, 0x2563eb], // Agya GR Red / White / Yellow / Silver
    mp_suv:     [0xf8fafc, 0xdc2626, 0x38bdf8, 0xd4d8df, 0x1e293b, 0xeab308], // Raize Two-Tone White/Red/Turquoise/Yellow
    mp_sedan:   [0xf8fafc, 0x181e29, 0xb8c0cc, 0x991b1b, 0x334155, 0x1e3a5f], // Modern Civic/Camry RS
    mp_pickup:  [0xf8fafc, 0xe2e8f0, 0x475569, 0x1e293b],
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

      if (part.matrix) {
        mat4.copy(part.matrix);
      } else {
        euler.set(part.rx || 0, part.ry || 0, part.rz || 0, "XYZ");
        quat.setFromEuler(euler);
        scale.set(part.sx || 1, part.sy || 1, part.sz || 1);
        mat4.compose(new THREE.Vector3(part.x || 0, part.y || 0, part.z || 0), quat, scale);
      }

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
     SMOOTH MULTI-SECTION 3D AUTOMOTIVE LOFT BUILDER (Modern 2023-2026 Curves)
     - 18 rounded cross-section ring points with smooth curved shoulders & tumblehome
     ------------------------------------------------------------------------ */
  function sampleRoundedSectionRing(sec) {
    const hw = sec.hw;
    const yB = sec.yBot;
    const yT = sec.yTop;
    const h = Math.max(0.04, yT - yB);
    const rT = Math.min(sec.rTop ?? 0.16, hw * 0.46, h * 0.48);
    const rB = Math.min(sec.rBot ?? 0.11, hw * 0.42, h * 0.45);
    const crown = sec.crown ?? 0.045;
    const bulge = sec.bulge ?? 0.04;
    const z = sec.z;

    const pts = [];
    // Smooth top camber -> curved upper fender shoulder -> sculpted lower body bulge -> tucked rocker
    pts.push([0, yT + crown, z]);
    pts.push([(hw - rT) * 0.56, yT + crown * 0.74, z]);
    pts.push([hw - rT, yT + crown * 0.16, z]);
    pts.push([hw - rT * 0.24, yT - rT * 0.28, z]);
    pts.push([hw + bulge * 0.55, yT - rT, z]);
    pts.push([hw + bulge, yB + h * 0.46, z]);
    pts.push([hw + bulge * 0.30, yB + rB, z]);
    pts.push([hw - rB * 0.34, yB + rB * 0.24, z]);
    pts.push([hw - rB, yB, z]);
    pts.push([0, yB, z]);
    pts.push([-(hw - rB), yB, z]);
    pts.push([-(hw - rB * 0.34), yB + rB * 0.24, z]);
    pts.push([-(hw + bulge * 0.30), yB + rB, z]);
    pts.push([-(hw + bulge), yB + h * 0.46, z]);
    pts.push([-(hw + bulge * 0.55), yT - rT, z]);
    pts.push([-(hw - rT * 0.24), yT - rT * 0.28, z]);
    pts.push([-(hw - rT), yT + crown * 0.16, z]);
    pts.push([-(hw - rT) * 0.56, yT + crown * 0.74, z]);
    return pts;
  }

  function buildLoftedHull(sections) {
    const rings = sections.map(sampleRoundedSectionRing);
    const nS = rings.length;
    const nP = rings[0].length;
    const positions = [];
    const indices = [];

    for (let s = 0; s < nS; s++) {
      for (let j = 0; j < nP; j++) {
        const p = rings[s][j];
        positions.push(p[0], p[1], p[2]);
      }
    }

    for (let s = 0; s < nS - 1; s++) {
      const r0 = s * nP;
      const r1 = (s + 1) * nP;
      for (let j = 0; j < nP; j++) {
        const jn = (j + 1) % nP;
        indices.push(r0 + j, r1 + j, r1 + jn);
        indices.push(r0 + j, r1 + jn, r0 + jn);
      }
    }

    const cRearIdx = positions.length / 3;
    const s0 = sections[0];
    positions.push(0, (s0.yBot + s0.yTop) * 0.5, s0.z - (s0.capBulge ?? 0.04));
    for (let j = 0; j < nP; j++) {
      const jn = (j + 1) % nP;
      indices.push(cRearIdx, j, jn);
    }

    const cFrontIdx = positions.length / 3;
    const sL = sections[nS - 1];
    const lastOff = (nS - 1) * nP;
    positions.push(0, (sL.yBot + sL.yTop) * 0.5, sL.z + (sL.capBulge ?? 0.04));
    for (let j = 0; j < nP; j++) {
      const jn = (j + 1) % nP;
      indices.push(cFrontIdx, lastOff + jn, lastOff + j);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function makeStrutPart(pA, pB, radiusX, radiusZ, color, paint = 1.0, rough = 0.24) {
    const vA = new THREE.Vector3(pA[0], pA[1], pA[2]);
    const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
    const dir = new THREE.Vector3().subVectors(vB, vA);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(vA, vB).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const mat = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(radiusX, len, radiusZ));
    return { geo: new THREE.CylinderGeometry(0.48, 0.52, 1.0, 5, 1, true), matrix: mat, color, paint, rough };
  }

  function makeCurvedQuadGeo(bl, br, tr, tl, bowVec = [0, 0, 0], segU = 3, segV = 1) {
    const positions = [];
    const indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const b = Math.sin(u * Math.PI) * (0.4 + 0.6 * Math.sin(v * Math.PI));
        const x = (1 - u) * (1 - v) * bl[0] + u * (1 - v) * br[0] + u * v * tr[0] + (1 - u) * v * tl[0] + bowVec[0] * b;
        const y = (1 - u) * (1 - v) * bl[1] + u * (1 - v) * br[1] + u * v * tr[1] + (1 - u) * v * tl[1] + bowVec[1] * b;
        const z = (1 - u) * (1 - v) * bl[2] + u * (1 - v) * br[2] + u * v * tr[2] + (1 - u) * v * tl[2] + bowVec[2] * b;
        positions.push(x, y, z);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ------------------------------------------------------------------------
     Modern 2023-2026 Sleek Hollow Greenhouse + Floating Roof + RHD Interior
     - Rising beltline (beltYFront -> beltYRear), sloping sleek roofline
     - Two-Tone Gloss-Black Roof / Floating Pillars option (Agya GR, Raize GR)
     - Right-Hand-Drive Indonesia Interior (Driver + 1-2 Passengers)
     ------------------------------------------------------------------------ */
  function pushModernGreenhouseAndInterior(parts, glassGeos, cfg) {
    const {
      hwBelt, hwRoof, beltYFront, beltYRear, roofYFront, roofYMid, roofYRear,
      zA0, zA1, zB, zC0, zC1, zD0, zD1, hasD,
      roofCol = 0xffffff, roofPaint = 1.0, blackedPillars = false,
      hasChromeBelt = true, hasRoofRails = false, hasSpoiler = false,
      seatRows = 2, driverShirt = 0x1e3a8a, passShirt = 0x0f766e, rearShirt = 0x7c2d12,
      isCommercial = false, isBus = false,
    } = cfg;

    const topZFront = zA1;
    const topZRear = hasD ? zD1 : zC1;
    const rearBotZ = hasD ? zD0 : zC0;
    const roofMidZ = (topZFront + topZRear) * 0.52;
    const beltYAt = (z) => {
      const span = Math.max(0.1, zA0 - rearBotZ);
      const t = Math.max(0, Math.min(1, (zA0 - z) / span));
      return beltYFront + (beltYRear - beltYFront) * t;
    };
    const roofYAt = (z) => {
      if (z >= roofMidZ) {
        const t = Math.max(0, Math.min(1, (z - roofMidZ) / Math.max(0.1, topZFront - roofMidZ)));
        return roofYMid + (roofYFront - roofYMid) * t;
      }
      const t = Math.max(0, Math.min(1, (roofMidZ - z) / Math.max(0.1, roofMidZ - topZRear)));
      return roofYMid + (roofYRear - roofYMid) * t;
    };

    // 1. Sleek Curved Aerodynamic Roof Shell (sloping slightly toward rear like 2024 Veloz/Zenix/Raize/Civic!)
    const roofSecs = [
      { z: topZRear - 0.04, yBot: roofYRear - 0.045, yTop: roofYRear - 0.005, hw: hwRoof * 0.92, crown: 0.024, rTop: 0.03, rBot: 0.02, bulge: 0.01, capBulge: 0.02 },
      { z: topZRear + 0.16, yBot: roofYRear - 0.042, yTop: roofYRear + 0.014, hw: hwRoof * 1.00, crown: 0.038, rTop: 0.04, rBot: 0.02, bulge: 0.01, capBulge: 0.0 },
      { z: roofMidZ,        yBot: roofYMid  - 0.048, yTop: roofYMid  + 0.020, hw: hwRoof * 1.02, crown: 0.045, rTop: 0.04, rBot: 0.02, bulge: 0.01, capBulge: 0.0 },
      { z: topZFront - 0.14,yBot: roofYFront - 0.045,yTop: roofYFront + 0.012,hw: hwRoof * 0.98, crown: 0.036, rTop: 0.04, rBot: 0.02, bulge: 0.01, capBulge: 0.0 },
      { z: topZFront + 0.04,yBot: roofYFront - 0.042,yTop: roofYFront - 0.006,hw: hwRoof * 0.90, crown: 0.020, rTop: 0.03, rBot: 0.02, bulge: 0.01, capBulge: 0.02 },
    ];
    parts.push({ geo: buildLoftedHull(roofSecs), color: roofCol, paint: roofPaint, rough: roofPaint ? 0.20 : 0.14 });

    // Shark-fin antenna + sleek sport spoiler + flush roof rails
    if (!isCommercial && !isBus) {
      parts.push({
        geo: new THREE.ConeGeometry(0.04, 0.095, 5),
        x: 0, y: roofYRear + 0.06, z: topZRear + 0.26, rx: -0.38,
        color: 0x0f172a, paint: 0, rough: 0.22,
      });
    }
    if (hasRoofRails) {
      const rLen = Math.max(1.1, topZFront - topZRear - 0.36);
      for (const sgn of [-1, 1]) {
        parts.push({
          geo: new THREE.BoxGeometry(0.045, 0.038, rLen),
          x: sgn * (hwRoof * 0.86), y: roofYMid + 0.035, z: roofMidZ - 0.04,
          color: 0x94a3b8, paint: 0, rough: 0.24,
        });
      }
    }
    if (hasSpoiler) {
      parts.push({
        geo: new THREE.BoxGeometry(hwRoof * 1.92, 0.055, 0.26),
        x: 0, y: roofYRear + 0.015, z: topZRear - 0.09, rx: -0.14,
        color: 0x111827, paint: 0, rough: 0.18,
      });
    }

    // 2. Sleek Tapered Pillars (Gloss-Black Floating Pillars for 2023-2026 look!)
    const aCol = blackedPillars ? 0x111827 : roofCol;
    const aPaint = blackedPillars ? 0 : roofPaint;
    const dCol = blackedPillars ? 0x111827 : roofCol;
    const dPaint = blackedPillars ? 0 : roofPaint;
    for (const sgn of [-1, 1]) {
      // A-pillar (steeply raked modern windshield frame)
      parts.push(makeStrutPart([sgn * (hwBelt * 0.94), beltYFront - 0.02, zA0], [sgn * (hwRoof * 0.94), roofYFront - 0.02, zA1], 0.064, 0.078, aCol, aPaint, 0.20));
      // B-pillar (gloss-black flush pillar)
      if (zB !== null && zB !== undefined) {
        parts.push(makeStrutPart([sgn * (hwBelt * 0.96), beltYAt(zB) - 0.02, zB], [sgn * (hwRoof * 0.96), roofYAt(zB) - 0.02, zB], 0.055, 0.095, 0x0f172a, 0, 0.16));
      }
      // C-pillar (gloss-black on MPV/SUV/Hatch, swept body-color on fastback sedan)
      if (zC0 !== null && zC0 !== undefined) {
        parts.push(makeStrutPart([sgn * (hwBelt * 0.95), beltYAt(zC0) - 0.02, zC0], [sgn * (hwRoof * 0.95), roofYAt(zC1) - 0.02, zC1], 0.068, hasD ? 0.088 : 0.145, hasD ? 0x0f172a : aCol, hasD ? 0 : aPaint, hasD ? 0.16 : 0.20));
      }
      // D-pillar (modern floating-roof gloss-black or angled painted pillar)
      if (hasD) {
        parts.push(makeStrutPart([sgn * (hwBelt * 0.93), beltYRear - 0.02, zD0], [sgn * (hwRoof * 0.93), roofYRear - 0.02, zD1], 0.078, 0.115, dCol, dPaint, 0.18));
      }
      // Signature 2023-2026 Chrome Window Beltline Trim Strip (Veloz / Zenix / Civic / Camry!)
      if (hasChromeBelt && !isCommercial && !isBus) {
        parts.push(makeStrutPart([sgn * (hwBelt * 0.985), beltYFront + 0.005, zA0 - 0.08], [sgn * (hwBelt * 0.97), beltYRear + 0.005, rearBotZ + 0.08], 0.020, 0.024, 0xe2e8f0, 0, 0.14));
      }
    }

    // 3. Curved Smoked Semi-Transparent Automotive Glass (Front Windshield, Rear Glass, & Rising Side Windows!)
    glassGeos.push(makeCurvedQuadGeo(
      [-hwBelt * 0.93, beltYFront - 0.01, zA0 + 0.01],
      [ hwBelt * 0.93, beltYFront - 0.01, zA0 + 0.01],
      [ hwRoof * 0.93, roofYFront - 0.02, zA1 + 0.01],
      [-hwRoof * 0.93, roofYFront - 0.02, zA1 + 0.01],
      [0, 0.015, 0.065], 3, 1
    ));
    glassGeos.push(makeCurvedQuadGeo(
      [ hwBelt * 0.91, beltYRear - 0.01, rearBotZ - 0.01],
      [-hwBelt * 0.91, beltYRear - 0.01, rearBotZ - 0.01],
      [-hwRoof * 0.91, roofYRear - 0.02, topZRear - 0.01],
      [ hwRoof * 0.91, roofYRear - 0.02, topZRear - 0.01],
      [0, 0.012, -0.045], 3, 1
    ));
    glassGeos.push(makeCurvedQuadGeo(
      [hwBelt * 0.955, beltYFront - 0.01, zA0 - 0.03],
      [hwBelt * 0.945, beltYRear  - 0.01, rearBotZ + 0.03],
      [hwRoof * 0.950, roofYRear  - 0.02, topZRear + 0.03],
      [hwRoof * 0.950, roofYFront - 0.02, zA1 - 0.03],
      [0.025, 0, 0], 3, 1
    ));
    glassGeos.push(makeCurvedQuadGeo(
      [-hwBelt * 0.945, beltYRear  - 0.01, rearBotZ + 0.03],
      [-hwBelt * 0.955, beltYFront - 0.01, zA0 - 0.03],
      [-hwRoof * 0.950, roofYFront - 0.02, zA1 - 0.03],
      [-hwRoof * 0.950, roofYRear  - 0.02, topZRear + 0.03],
      [-0.025, 0, 0], 3, 1
    ));

    // Wipers & Rearview Mirror
    parts.push(
      { geo: new THREE.BoxGeometry(0.48, 0.022, 0.022), x: -0.26, y: beltYFront + 0.03, z: zA0 + 0.03, rz: 0.10, color: 0x0f172a, paint: 0, rough: 0.72 },
      { geo: new THREE.BoxGeometry(0.46, 0.022, 0.022), x:  0.26, y: beltYFront + 0.03, z: zA0 + 0.03, rz: 0.12, color: 0x0f172a, paint: 0, rough: 0.72 },
      { geo: new THREE.BoxGeometry(0.20, 0.055, 0.035), x: 0, y: roofYFront - 0.11, z: zA1 - 0.05, color: 0x111827, paint: 0, rough: 0.55 }
    );

    // 4. COMPLETE INDONESIAN RHD (SETIR KANAN) INTERIOR: Floating Touchscreen Dash, Steering Wheel, Driver & Passengers!
    const midBelt = (beltYFront + beltYRear) * 0.5;
    const cabinFloorY = beltYFront - 0.44;
    const seatBaseY = beltYFront - 0.26;
    const cabSpan = Math.max(0.95, zA0 - rearBotZ - 0.18);
    const cabMidZ = (zA0 + rearBotZ) * 0.5;
    const drvX = isBus ? -0.62 : -hwBelt * 0.42; // RIGHT-HAND DRIVE (Indonesia = -X)
    const pasX = isBus ?  0.58 :  hwBelt * 0.42;
    const dashZ = zA0 - 0.22;
    const frontSeatZ = Math.max(rearBotZ + 0.40, zA1 - 0.36);

    parts.push(
      { geo: new THREE.BoxGeometry(hwBelt * 1.66, 0.08, cabSpan), x: 0, y: cabinFloorY, z: cabMidZ, color: 0x111620, paint: 0, rough: 0.90 },
      { geo: new THREE.BoxGeometry(hwBelt * 1.66, 0.22, 0.42), x: 0, y: beltYFront - 0.12, z: dashZ, color: 0x1b2230, paint: 0, rough: 0.76 },
      // Modern 10-inch floating head-unit display
      { geo: new THREE.BoxGeometry(0.24, 0.13, 0.025), x: 0, y: beltYFront + 0.01, z: dashZ - 0.16, color: 0x38bdf8, paint: 0, rough: 0.20 },
      // Right-hand steering wheel (-X)
      { geo: new THREE.TorusGeometry(0.15, 0.022, 4, 9), x: drvX, y: beltYFront - 0.02, z: dashZ - 0.16, rx: 0.36, color: 0x0f172a, paint: 0, rough: 0.50 },
      { geo: new THREE.CylinderGeometry(0.028, 0.028, 0.22, 5, 1, true), x: drvX, y: beltYFront - 0.06, z: dashZ - 0.06, rx: Math.PI * 0.5 - 0.36, color: 0x1e293b, paint: 0, rough: 0.62 }
    );

    function addSeatedPerson(px, pz, shirtCol, hairCol, isDriver) {
      const localRoof = roofYAt(pz);
      const headY = Math.min(localRoof - 0.20, midBelt + 0.22);
      const torsoY = headY - 0.26;
      parts.push(
        { geo: new THREE.BoxGeometry(0.45, 0.11, 0.44), x: px, y: seatBaseY, z: pz + 0.05, color: 0x222938, paint: 0, rough: 0.85 },
        { geo: new THREE.BoxGeometry(0.43, 0.46, 0.10), x: px, y: torsoY + 0.02, z: pz - 0.14, rx: -0.16, color: 0x222938, paint: 0, rough: 0.85 },
        { geo: new THREE.BoxGeometry(0.20, 0.14, 0.08), x: px, y: headY + 0.01, z: pz - 0.17, color: 0x334155, paint: 0, rough: 0.82 },
        { geo: new THREE.BoxGeometry(0.29, 0.36, 0.19), x: px, y: torsoY, z: pz - 0.01, rx: 0.08, color: shirtCol, paint: 0, rough: 0.78 },
        { geo: new THREE.SphereGeometry(0.118, 6, 5), x: px, y: headY, z: pz + 0.01, color: 0xd69f78, paint: 0, rough: 0.72 },
        { geo: new THREE.BoxGeometry(0.21, 0.10, 0.22), x: px, y: headY + 0.075, z: pz - 0.008, color: hairCol, paint: 0, rough: 0.82 }
      );
      if (isDriver) {
        parts.push(
          { geo: new THREE.BoxGeometry(0.082, 0.082, 0.30), x: px + 0.13, y: torsoY + 0.04, z: pz + 0.16, rx: -0.12, ry: -0.16, color: shirtCol, paint: 0, rough: 0.78 },
          { geo: new THREE.BoxGeometry(0.082, 0.082, 0.30), x: px - 0.13, y: torsoY + 0.04, z: pz + 0.16, rx: -0.12, ry:  0.16, color: shirtCol, paint: 0, rough: 0.78 }
        );
      } else {
        parts.push(
          { geo: new THREE.BoxGeometry(0.082, 0.24, 0.082), x: px + 0.14, y: torsoY - 0.02, z: pz + 0.08, rx: 0.42, color: shirtCol, paint: 0, rough: 0.78 },
          { geo: new THREE.BoxGeometry(0.082, 0.24, 0.082), x: px - 0.14, y: torsoY - 0.02, z: pz + 0.08, rx: 0.42, color: shirtCol, paint: 0, rough: 0.78 }
        );
      }
    }

    addSeatedPerson(drvX, frontSeatZ, driverShirt, 0x1a1412, true);
    if (!isBus) addSeatedPerson(pasX, frontSeatZ, passShirt, 0x231a15, false);
    if (seatRows >= 2) {
      const rearSeatZ = frontSeatZ - 0.86;
      if (rearSeatZ > rearBotZ + 0.26) {
        parts.push({
          geo: new THREE.BoxGeometry(hwBelt * 1.54, 0.44, 0.12),
          x: 0, y: midBelt - 0.04, z: rearSeatZ - 0.14, rx: -0.16,
          color: 0x1f2633, paint: 0, rough: 0.86,
        });
        addSeatedPerson(drvX * 0.78, rearSeatZ, rearShirt, 0x1c1512, false);
        if (isBus) {
          addSeatedPerson(pasX * 0.82, frontSeatZ - 0.95, passShirt, 0x1f1916, false);
          addSeatedPerson(drvX * 0.82, frontSeatZ - 2.30, 0x0369a1, 0x181311, false);
          addSeatedPerson(pasX * 0.82, frontSeatZ - 3.60, 0xb45309, 0x241b16, false);
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     MODERN 2023-2026 EXTERIOR FASCIA, CONNECTED LED BAR, & FLUSH DOORS
     - Bold Trapezoidal/Hexagonal Gloss-Black Mesh Grille (Veloz/Zenix/Agya GR/Raize)
     - Razor-Slim Swept-Back LED Headlamps + Signature White DRL + Vertical Air Curtains
     - Full-Width Connected LED Rear Light Bar + Sport Rear Diffuser + Aero Side Skirts
     - Sleek Flush Body-Color/Dark Door Handles + Fine Modern Panel Lines
     ------------------------------------------------------------------------ */
  function pushModern2025FasciaAndDoors(parts, spec, cfg) {
    const {
      frontZ, rearZ, hwFront, hwRear, hwSide, beltYFront, beltYRear, headY, tailY,
      grilleTopW, grilleBotW, grilleH, isSuv = false, isPickup = false, isCommercial = false,
      connectedRearBar = true, hasAeroKit = true,
      mirrorZ, mirrorY, blackMirrors = false,
      doorCount = 4, doorZFront = 0.86, doorZMid = -0.02, doorZRear = -1.00,
      plateColor = 0xf8fafc,
    } = cfg;

    // 1. MODERN 2023-2026 FRONT FASCIA (Large Trapezoidal Gloss-Black Mesh Grille + Slim Swept LED Headlamps)
    const fBase = frontZ + 0.008;
    if (!isCommercial) {
      // Sculpted Trapezoidal / Hexagonal Gloss-Black Grille (flush against curved 2025 front nose)
      const gShape = new THREE.Shape();
      const gTopH = grilleH * 0.44;
      const gBotH = -grilleH * 0.56;
      gShape.moveTo(-grilleBotW * 0.5, gBotH);
      gShape.lineTo( grilleBotW * 0.5, gBotH);
      gShape.lineTo( grilleTopW * 0.52, gTopH * 0.25);
      gShape.lineTo( grilleTopW * 0.44, gTopH);
      gShape.lineTo(-grilleTopW * 0.44, gTopH);
      gShape.lineTo(-grilleTopW * 0.52, gTopH * 0.25);
      gShape.closePath();
      const grilleGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.010, bevelSegments: 1 });
      parts.push(
        { geo: grilleGeo, x: 0, y: headY - 0.14, z: fBase - 0.032, color: 0x0e131c, paint: 0, rough: 0.24 },
        // Sleek upper dark-chrome wing garnish flush along hood lip linking LED headlamps
        { geo: new THREE.BoxGeometry(hwFront * 1.46, 0.028, 0.05), x: 0, y: headY + 0.042, z: fBase - 0.004, color: 0xcbd5e1, paint: 0, rough: 0.14 },
        // Modern Silver Emblem centered in upper grille
        { geo: new THREE.CylinderGeometry(0.054, 0.054, 0.022, 8), x: 0, y: headY - 0.02, z: fBase + 0.024, rx: Math.PI * 0.5, color: 0xf8fafc, paint: 0, rough: 0.10 }
      );
      // Horizontal grille mesh slats inside mouth
      for (let gi = -1; gi <= 1; gi++) {
        parts.push({
          geo: new THREE.BoxGeometry(grilleBotW * 0.84, 0.015, 0.022),
          x: 0, y: headY - 0.15 + gi * 0.068, z: fBase + 0.016,
          color: 0x263040, paint: 0, rough: 0.35,
        });
      }
      // Front Aero Bumper Chin Spoiler (GR Sport / Modellista style, flush at bumper base)
      if (hasAeroKit) {
        parts.push({
          geo: new THREE.BoxGeometry(hwFront * 1.70, 0.055, 0.075),
          x: 0, y: headY - grilleH * 0.66 - 0.12, z: fBase - 0.005,
          color: 0x111827, paint: 0, rough: 0.26,
        });
      }
    } else {
      parts.push(
        { geo: new THREE.BoxGeometry(grilleTopW, grilleH, 0.06), x: 0, y: headY - 0.04, z: fBase, color: 0x111827, paint: 0, rough: 0.45 },
        { geo: new THREE.BoxGeometry(grilleTopW * 0.92, 0.03, 0.07), x: 0, y: headY + grilleH * 0.24, z: fBase + 0.008, color: 0xe2e8f0, paint: 0, rough: 0.14 },
        { geo: new THREE.CylinderGeometry(0.058, 0.058, 0.025, 10), x: 0, y: headY + 0.02, z: fBase + 0.035, rx: Math.PI * 0.5, color: 0xf8fafc, paint: 0, rough: 0.12 }
      );
    }

    // RAZOR-SLIM SWEPT-BACK LED HEADLAMPS + L-SHAPED WHITE LED DRL + VERTICAL BUMPER AIR CURTAINS!
    const lampX = hwFront * 0.67;
    const lampW = hwFront * 0.50;
    for (const sgn of [-1, 1]) {
      parts.push(
        // Smoked gloss-black slim angular headlamp housing (swept cleanly back into curved fender!)
        { geo: new THREE.BoxGeometry(lampW, 0.095, 0.12), x: sgn * lampX, y: headY + 0.005, z: fBase - 0.038, ry: sgn * -0.28, rz: sgn * 0.05, color: 0x0b1019, paint: 0, rough: 0.12 },
        // Razor-sharp bright white LED DRL signature bar flush inside upper lamp edge
        { geo: new THREE.BoxGeometry(lampW * 0.92, 0.024, 0.045), x: sgn * lampX, y: headY + 0.035, z: fBase - 0.004, ry: sgn * -0.28, rz: sgn * 0.05, color: 0xf0f9ff, paint: 0, rough: 0.08 },
        // Dual sharp LED projector elements inside smoked housing
        { geo: new THREE.BoxGeometry(0.082, 0.044, 0.038), x: sgn * (lampX - 0.055), y: headY - 0.006, z: fBase + 0.004, ry: sgn * -0.24, color: 0xffffff, paint: 0, rough: 0.08 },
        { geo: new THREE.BoxGeometry(0.082, 0.044, 0.038), x: sgn * (lampX + 0.045), y: headY - 0.004, z: fBase - 0.012, ry: sgn * -0.28, color: 0xe0f2fe, paint: 0, rough: 0.08 },
        // Aggressive 2024-2026 Vertical Black Air-Curtain Fog Bezel flush in bumper corners
        { geo: new THREE.BoxGeometry(0.17, 0.21, 0.05), x: sgn * (hwFront * 0.74), y: headY - 0.19, z: fBase - 0.030, ry: sgn * -0.25, color: 0x111827, paint: 0, rough: 0.35 },
        { geo: new THREE.BoxGeometry(0.085, 0.030, 0.035), x: sgn * (hwFront * 0.74), y: headY - 0.22, z: fBase - 0.006, ry: sgn * -0.25, color: 0xfef9c3, paint: 0, rough: 0.10 }
      );
    }

    // Modern White Indonesian License Plate (centered neatly below upper grille bar)
    parts.push(
      { geo: new THREE.BoxGeometry(0.45, 0.12, 0.03), x: 0, y: headY - 0.22, z: fBase + 0.025, color: 0x0f172a, paint: 0, rough: 0.60 },
      { geo: new THREE.BoxGeometry(0.41, 0.095, 0.035), x: 0, y: headY - 0.22, z: fBase + 0.029, color: plateColor, paint: 0, rough: 0.40 }
    );

    // 2. MODERN 2023-2026 REAR FASCIA: FULL-WIDTH CONNECTED LED LIGHT BAR + SPORT DIFFUSER!
    const rBase = rearZ - 0.030;
    if (connectedRearBar && !isPickup && !isCommercial) {
      // Smoked dark full-width rear light bar housing + vivid crimson continuous LED strip (Veloz/Zenix/Raize/HR-V!)
      parts.push(
        { geo: new THREE.BoxGeometry(hwRear * 1.76, 0.125, 0.065), x: 0, y: tailY, z: rBase + 0.008, color: 0x1a0b0e, paint: 0, rough: 0.12 },
        { geo: new THREE.BoxGeometry(hwRear * 1.72, 0.046, 0.072), x: 0, y: tailY + 0.020, z: rBase + 0.004, color: 0xe11d48, paint: 0, rough: 0.10 },
        // Outer wraparound sculpted LED wing modules + crisp white reverse bar
        { geo: new THREE.BoxGeometry(hwRear * 0.44, 0.115, 0.075), x:  hwRear * 0.66, y: tailY - 0.008, z: rBase + 0.004, ry:  0.18, color: 0xdc2626, paint: 0, rough: 0.12 },
        { geo: new THREE.BoxGeometry(hwRear * 0.44, 0.115, 0.075), x: -hwRear * 0.66, y: tailY - 0.008, z: rBase + 0.004, ry: -0.18, color: 0xdc2626, paint: 0, rough: 0.12 },
        { geo: new THREE.BoxGeometry(hwRear * 0.24, 0.032, 0.078), x:  hwRear * 0.56, y: tailY - 0.036, z: rBase + 0.002, color: 0xf8fafc, paint: 0, rough: 0.10 },
        { geo: new THREE.BoxGeometry(hwRear * 0.24, 0.032, 0.078), x: -hwRear * 0.56, y: tailY - 0.036, z: rBase + 0.002, color: 0xf8fafc, paint: 0, rough: 0.10 },
        // Rear Silver Emblem right under the light bar + Sport Lower Black Diffuser with silver skid accent
        { geo: new THREE.CylinderGeometry(0.050, 0.050, 0.025, 10), x: 0, y: tailY - 0.085, z: rBase - 0.004, rx: Math.PI * 0.5, color: 0xf8fafc, paint: 0, rough: 0.12 },
        { geo: new THREE.BoxGeometry(hwRear * 1.56, 0.16, 0.065), x: 0, y: 0.44, z: rBase + 0.015, color: 0x161c26, paint: 0, rough: 0.55 },
        { geo: new THREE.BoxGeometry(hwRear * 0.92, 0.06, 0.072), x: 0, y: 0.40, z: rBase + 0.010, color: 0x94a3b8, paint: 0, rough: 0.28 }
      );
      // Slim rear bumper reflector slits & rear wiper
      for (const sgn of [-1, 1]) {
        parts.push({ geo: new THREE.BoxGeometry(0.22, 0.032, 0.04), x: sgn * (hwRear * 0.64), y: 0.58, z: rBase + 0.005, color: 0xef4444, paint: 0, rough: 0.18 });
      }
      parts.push({ geo: new THREE.BoxGeometry(0.30, 0.020, 0.020), x: 0.04, y: beltYRear + 0.03, z: rBase + 0.025, rz: -0.06, color: 0x111827, paint: 0, rough: 0.70 });
    } else {
      const rLampX = hwRear * 0.66, rLampW = hwRear * 0.42;
      for (const sgn of [-1, 1]) {
        parts.push(
          { geo: new THREE.BoxGeometry(rLampW, 0.15, 0.06), x: sgn * rLampX, y: tailY, z: rBase + 0.005, ry: sgn * 0.12, color: 0xb91c1c, paint: 0, rough: 0.14 },
          { geo: new THREE.BoxGeometry(rLampW * 0.42, 0.048, 0.068), x: sgn * (rLampX - 0.05), y: tailY - 0.04, z: rBase, color: 0xf8fafc, paint: 0, rough: 0.12 }
        );
      }
    }
    // Rear License Plate + Recessed Plate Pocket + Exhaust Tip
    parts.push(
      { geo: new THREE.BoxGeometry(0.45, 0.12, 0.03), x: 0, y: tailY - 0.23, z: rBase - 0.002, color: 0x0f172a, paint: 0, rough: 0.60 },
      { geo: new THREE.BoxGeometry(0.41, 0.095, 0.035), x: 0, y: tailY - 0.23, z: rBase - 0.006, color: plateColor, paint: 0, rough: 0.40 },
      { geo: new THREE.CylinderGeometry(0.038, 0.038, 0.12, 8), x: -hwRear * 0.56, y: 0.34, z: rBase + 0.04, rx: Math.PI * 0.5, color: 0x94a3b8, paint: 0, rough: 0.22 }
    );

    // 3. MODERN SIDE DOORS: Fine Panel Seams, Flush Sleek Handles, Aero Side Skirts, & Two-Tone Wing Mirrors
    const sideX = hwSide + 0.038;
    const midBelt = (beltYFront + beltYRear) * 0.5;
    const doorH = Math.max(0.46, midBelt - 0.38);
    const doorMidY = midBelt - doorH * 0.52;
    const handleY = midBelt - 0.14;
    const seamZs = doorCount >= 4 ? [doorZFront, doorZMid, doorZRear] : [doorZFront, doorZMid];
    for (const sgn of [-1, 1]) {
      // Fine subtle door panel seams (clean modern 9mm shadow line, NOT chunky 1990s strips!)
      for (let si = 0; si < seamZs.length; si++) {
        parts.push({
          geo: new THREE.BoxGeometry(0.008, doorH * 0.90, 0.011),
          x: sgn * sideX, y: doorMidY, z: seamZs[si],
          color: 0x161c26, paint: 0, rough: 0.70,
        });
      }
      // Modern Gloss-Black / Charcoal Aero Side Skirt along rocker panel
      const spanLen = Math.max(1.2, doorZFront - (doorCount >= 4 ? doorZRear : doorZMid) + 0.22);
      const spanMid = (doorZFront + (doorCount >= 4 ? doorZRear : doorZMid)) * 0.5;
      parts.push({
        geo: new THREE.BoxGeometry(0.045, 0.085, spanLen),
        x: sgn * (hwSide + 0.012), y: 0.36, z: spanMid,
        color: 0x141a24, paint: 0, rough: 0.32,
      });
      // Sleek Flush Modern Door Handles (body-color or dark satin, NOT 1990s thick chrome bars!)
      const hPaint = isCommercial ? 0 : 1.0;
      const hCol = isCommercial ? 0x1e293b : 0xf1f5f9;
      parts.push({
        geo: new THREE.BoxGeometry(0.028, 0.032, 0.16),
        x: sgn * (sideX + 0.008), y: handleY, z: doorZMid + 0.16,
        color: hCol, paint: hPaint, rough: 0.22,
      });
      if (doorCount >= 4) {
        parts.push({
          geo: new THREE.BoxGeometry(0.028, 0.032, 0.16),
          x: sgn * (sideX + 0.008), y: handleY + 0.015, z: doorZRear + 0.22,
          color: hCol, paint: hPaint, rough: 0.22,
        });
      }
      // Sleek Aerodynamic Wing Mirrors (Gloss-Black on GR Sport / Two-Tone or Body-Colored + LED repeater strip!)
      parts.push(
        { geo: new THREE.BoxGeometry(0.09, 0.045, 0.06), x: sgn * (hwSide + 0.03), y: mirrorY - 0.02, z: mirrorZ, color: 0x111827, paint: 0, rough: 0.30 },
        { geo: new THREE.BoxGeometry(0.145, 0.088, 0.105), x: sgn * (hwSide + 0.105), y: mirrorY + 0.01, z: mirrorZ - 0.02, ry: sgn * -0.18, color: (blackMirrors || isCommercial) ? 0x111827 : 0xffffff, paint: (blackMirrors || isCommercial) ? 0 : 1.0, rough: 0.16 },
        { geo: new THREE.BoxGeometry(0.11, 0.018, 0.025), x: sgn * (hwSide + 0.105), y: mirrorY + 0.01, z: mirrorZ + 0.032, ry: sgn * -0.18, color: 0xf8fafc, paint: 0, rough: 0.10 }
      );
    }

    // 4. Wheel Arch Inner Wells + Sport Over-Fenders + Dark Floorpan
    const zF = spec.wheels[0].z;
    const zR = spec.wheels[2].z;
    const r = spec.wheels[0].r;
    parts.push({
      geo: new THREE.BoxGeometry(hwSide * 1.56, 0.14, spec.len * 0.84),
      x: 0, y: r + 0.05, z: 0, color: 0x111827, paint: 0, rough: 0.88,
    });
    const flareCol = (isSuv || isPickup) ? 0x161c26 : 0x141923;
    const flareThick = (isSuv || isPickup) ? 0.072 : 0.044;
    for (const wz of [zF, zR]) {
      for (const sgn of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(r + flareThick, r + flareThick, 0.14, 9, 1, true, 0, Math.PI),
          x: sgn * (hwSide - 0.02), y: r + 0.01, z: wz, rz: Math.PI * 0.5,
          color: flareCol, paint: 0, rough: 0.72,
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     6 MODERN 2023-2026 CAR ARCHETYPES (Veloz, Zenix, Agya GR, Raize GR, Civic RS, Hilux Rangga)
     ------------------------------------------------------------------------ */
  function buildCarBundle(variant) {
    const spec = VEHICLE_SPECS[variant];
    const hw = spec.wid * 0.5;
    const parts = [];
    const glassGeos = [];

    if (variant === "mp_pickup") {
      // TOYOTA HILUX RANGGA 2025 (Modern Rugged Semi-Bonnet Cab + Open Cargo Bed)
      const cabSecs = [
        { z: -0.06, yBot: 0.42, yTop: 1.12, hw: hw * 0.98, crown: 0.02, rTop: 0.10, rBot: 0.08, bulge: 0.025 },
        { z:  0.86, yBot: 0.42, yTop: 1.12, hw: hw * 0.99, crown: 0.025, rTop: 0.11, rBot: 0.08, bulge: 0.025 },
        { z:  1.48, yBot: 0.44, yTop: 1.11, hw: hw * 0.98, crown: 0.03, rTop: 0.12, rBot: 0.09, bulge: 0.02 },
        { z:  1.98, yBot: 0.46, yTop: 1.07, hw: hw * 0.94, crown: 0.03, rTop: 0.13, rBot: 0.10, bulge: 0.015 },
        { z:  2.26, yBot: 0.50, yTop: 1.00, hw: hw * 0.88, crown: 0.025, rTop: 0.12, rBot: 0.10, bulge: 0.01, capBulge: 0.04 },
      ];
      parts.push({ geo: buildLoftedHull(cabSecs), color: 0xffffff, paint: 1.0, rough: 0.22 });
      pushModernGreenhouseAndInterior(parts, glassGeos, {
        hwBelt: hw * 0.96, hwRoof: hw * 0.82, beltYFront: 1.12, beltYRear: 1.13,
        roofYFront: 1.70, roofYMid: 1.72, roofYRear: 1.71,
        zA0: 1.56, zA1: 1.12, zB: null, zC0: 0.00, zC1: 0.04, hasD: false,
        seatRows: 1, driverShirt: 0x334155, passShirt: 0x1e3a8a, isCommercial: true, hasChromeBelt: false,
      });
      const bedLen = 2.22, bedZ = -1.19;
      parts.push(
        { geo: new THREE.BoxGeometry(spec.wid * 0.98, 0.12, bedLen), x: 0, y: 0.76, z: bedZ, color: 0x1e293b, paint: 0, rough: 0.82 },
        { geo: new THREE.BoxGeometry(0.10, 0.44, bedLen), x:  hw * 0.91, y: 0.98, z: bedZ, color: 0xffffff, paint: 1.0, rough: 0.26 },
        { geo: new THREE.BoxGeometry(0.10, 0.44, bedLen), x: -hw * 0.91, y: 0.98, z: bedZ, color: 0xffffff, paint: 1.0, rough: 0.26 },
        { geo: new THREE.BoxGeometry(spec.wid * 0.98, 0.44, 0.10), x: 0, y: 0.98, z: -2.26, color: 0xffffff, paint: 1.0, rough: 0.26 },
        { geo: new THREE.BoxGeometry(spec.wid * 0.86, 0.50, 0.06), x: 0, y: 1.40, z: -0.12, color: 0x1e293b, paint: 0, rough: 0.68 },
        { geo: new THREE.BoxGeometry(0.76, 0.46, 0.84), x: 0.22, y: 1.04, z: -0.92, color: 0xb45309, paint: 0, rough: 0.82 },
        { geo: new THREE.BoxGeometry(0.62, 0.36, 0.72), x: -0.34, y: 0.99, z: -1.50, color: 0x0369a1, paint: 0, rough: 0.76 }
      );
      pushModern2025FasciaAndDoors(parts, spec, {
        frontZ: 2.30, rearZ: -2.30, hwFront: hw * 0.88, hwRear: hw * 0.92, hwSide: hw * 0.98,
        beltYFront: 1.12, beltYRear: 1.13, headY: 0.84, tailY: 0.82,
        grilleTopW: 1.08, grilleBotW: 1.18, grilleH: 0.34, isSuv: true, isPickup: true, connectedRearBar: false,
        mirrorZ: 1.18, mirrorY: 1.22, blackMirrors: true, doorCount: 2, doorZFront: 1.16, doorZMid: 0.08,
      });
    } else {
      let secs, ghCfg, trimCfg;
      if (variant === "mp_sedan") {
        // MODERN 2024-2026 FASTBACK SEDAN (Honda Civic RS / Toyota Camry Hybrid: low sleek wedge, fastback rear!)
        secs = [
          { z: -2.28, yBot: 0.34, yTop: 0.98, hw: hw * 0.84, crown: 0.03, rTop: 0.15, rBot: 0.11, bulge: 0.02, capBulge: 0.04 },
          { z: -2.04, yBot: 0.31, yTop: 1.02, hw: hw * 0.94, crown: 0.04, rTop: 0.15, rBot: 0.10, bulge: 0.035 },
          { z: -1.42, yBot: 0.28, yTop: 1.02, hw: hw * 0.99, crown: 0.04, rTop: 0.14, rBot: 0.09, bulge: 0.042 },
          { z: -0.25, yBot: 0.27, yTop: 0.98, hw: hw * 1.00, crown: 0.02, rTop: 0.14, rBot: 0.09, bulge: 0.045 },
          { z:  1.02, yBot: 0.27, yTop: 0.95, hw: hw * 0.99, crown: 0.03, rTop: 0.14, rBot: 0.09, bulge: 0.04 },
          { z:  1.62, yBot: 0.29, yTop: 0.89, hw: hw * 0.96, crown: 0.05, rTop: 0.16, rBot: 0.10, bulge: 0.03 },
          { z:  2.06, yBot: 0.31, yTop: 0.78, hw: hw * 0.90, crown: 0.04, rTop: 0.16, rBot: 0.11, bulge: 0.02 },
          { z:  2.28, yBot: 0.34, yTop: 0.69, hw: hw * 0.78, crown: 0.02, rTop: 0.14, rBot: 0.11, bulge: 0.01, capBulge: 0.04 },
        ];
        ghCfg = {
          hwBelt: hw * 0.96, hwRoof: hw * 0.74, beltYFront: 0.95, beltYRear: 1.02,
          roofYFront: 1.38, roofYMid: 1.42, roofYRear: 1.35,
          zA0: 1.24, zA1: 0.38, zB: -0.14, zC0: -1.68, zC1: -0.86, hasD: false,
          hasRoofRails: false, hasSpoiler: true, seatRows: 2,
          driverShirt: 0x1e3a8a, passShirt: 0xf1f5f9, rearShirt: 0x334155,
        };
        trimCfg = {
          frontZ: 2.31, rearZ: -2.31, hwFront: hw * 0.78, hwRear: hw * 0.84, hwSide: hw * 0.99,
          beltYFront: 0.95, beltYRear: 1.02, headY: 0.63, tailY: 0.88,
          grilleTopW: 0.94, grilleBotW: 1.12, grilleH: 0.24, connectedRearBar: true, hasAeroKit: true,
          mirrorZ: 0.72, mirrorY: 1.00, blackMirrors: true, doorCount: 4, doorZFront: 0.88, doorZMid: -0.14, doorZRear: -1.12,
        };
      } else if (variant === "mp_hatch") {
        // TOYOTA NEW AGYA GR SPORT 2025 (Two-Tone Gloss-Black Roof, aggressive wide lower grille, sporty wedge!)
        secs = [
          { z: -1.90, yBot: 0.32, yTop: 1.04, hw: hw * 0.85, crown: 0.03, rTop: 0.15, rBot: 0.10, bulge: 0.02, capBulge: 0.04 },
          { z: -1.68, yBot: 0.29, yTop: 1.05, hw: hw * 0.96, crown: 0.035, rTop: 0.14, rBot: 0.09, bulge: 0.032 },
          { z: -0.75, yBot: 0.28, yTop: 1.02, hw: hw * 1.00, crown: 0.02, rTop: 0.13, rBot: 0.09, bulge: 0.038 },
          { z:  0.86, yBot: 0.28, yTop: 0.98, hw: hw * 0.99, crown: 0.03, rTop: 0.14, rBot: 0.09, bulge: 0.035 },
          { z:  1.42, yBot: 0.30, yTop: 0.92, hw: hw * 0.95, crown: 0.045, rTop: 0.15, rBot: 0.10, bulge: 0.026 },
          { z:  1.74, yBot: 0.32, yTop: 0.82, hw: hw * 0.88, crown: 0.035, rTop: 0.15, rBot: 0.10, bulge: 0.018 },
          { z:  1.90, yBot: 0.35, yTop: 0.74, hw: hw * 0.79, crown: 0.02, rTop: 0.13, rBot: 0.10, bulge: 0.01, capBulge: 0.04 },
        ];
        ghCfg = {
          hwBelt: hw * 0.96, hwRoof: hw * 0.78, beltYFront: 0.98, beltYRear: 1.05,
          roofYFront: 1.48, roofYMid: 1.51, roofYRear: 1.46,
          zA0: 1.16, zA1: 0.44, zB: -0.06, zC0: -0.98, zC1: -0.92, zD0: -1.78, zD1: -1.34, hasD: true,
          roofCol: 0x111827, roofPaint: 0, blackedPillars: true, // Signature Agya GR Sport Two-Tone Black Roof!
          hasRoofRails: false, hasSpoiler: true, seatRows: 2,
          driverShirt: 0x0f766e, passShirt: 0xfef3c7, rearShirt: 0x1e40af,
        };
        trimCfg = {
          frontZ: 1.93, rearZ: -1.93, hwFront: hw * 0.79, hwRear: hw * 0.85, hwSide: hw * 0.99,
          beltYFront: 0.98, beltYRear: 1.05, headY: 0.67, tailY: 0.92,
          grilleTopW: 0.88, grilleBotW: 1.14, grilleH: 0.28, connectedRearBar: true, hasAeroKit: true,
          mirrorZ: 0.72, mirrorY: 1.02, blackMirrors: true, doorCount: 4, doorZFront: 0.80, doorZMid: -0.06, doorZRear: -0.94,
        };
      } else if (variant === "mp_suv") {
        // TOYOTA RAIZE GR SPORT 2025 (Compact Modern SUV, Two-Tone Floating Black Roof, bold trapezoid grille & overfenders!)
        secs = [
          { z: -2.05, yBot: 0.40, yTop: 1.14, hw: hw * 0.87, crown: 0.03, rTop: 0.14, rBot: 0.11, bulge: 0.02, capBulge: 0.04 },
          { z: -1.80, yBot: 0.38, yTop: 1.15, hw: hw * 0.97, crown: 0.035, rTop: 0.14, rBot: 0.10, bulge: 0.034 },
          { z: -0.82, yBot: 0.37, yTop: 1.12, hw: hw * 1.00, crown: 0.02, rTop: 0.13, rBot: 0.09, bulge: 0.04 },
          { z:  0.88, yBot: 0.37, yTop: 1.10, hw: hw * 0.99, crown: 0.03, rTop: 0.14, rBot: 0.09, bulge: 0.036 },
          { z:  1.48, yBot: 0.39, yTop: 1.05, hw: hw * 0.96, crown: 0.045, rTop: 0.15, rBot: 0.10, bulge: 0.028 },
          { z:  1.86, yBot: 0.42, yTop: 0.96, hw: hw * 0.90, crown: 0.04, rTop: 0.15, rBot: 0.10, bulge: 0.02 },
          { z:  2.05, yBot: 0.45, yTop: 0.88, hw: hw * 0.82, crown: 0.025, rTop: 0.14, rBot: 0.11, bulge: 0.01, capBulge: 0.04 },
        ];
        ghCfg = {
          hwBelt: hw * 0.96, hwRoof: hw * 0.80, beltYFront: 1.10, beltYRear: 1.15,
          roofYFront: 1.62, roofYMid: 1.65, roofYRear: 1.60,
          zA0: 1.14, zA1: 0.44, zB: -0.08, zC0: -1.04, zC1: -0.98, zD0: -1.92, zD1: -1.52, hasD: true,
          roofCol: 0x111827, roofPaint: 0, blackedPillars: true, // Signature Raize GR Sport Two-Tone Floating Roof!
          hasRoofRails: true, hasSpoiler: true, seatRows: 2,
          driverShirt: 0x1e293b, passShirt: 0x991b1b, rearShirt: 0x334155,
        };
        trimCfg = {
          frontZ: 2.08, rearZ: -2.08, hwFront: hw * 0.82, hwRear: hw * 0.87, hwSide: hw * 0.99,
          beltYFront: 1.10, beltYRear: 1.15, headY: 0.79, tailY: 1.00,
          grilleTopW: 0.94, grilleBotW: 1.24, grilleH: 0.32, isSuv: true, connectedRearBar: true, hasAeroKit: true,
          mirrorZ: 0.72, mirrorY: 1.14, blackMirrors: true, doorCount: 4, doorZFront: 0.82, doorZMid: -0.08, doorZRear: -1.00,
        };
      } else if (variant === "mp_innova") {
        // TOYOTA KIJANG INNOVA ZENIX 2025 (Crossover-MPV: bold hexagonal grille, rising beltline, sleek sloping roof!)
        secs = [
          { z: -2.34, yBot: 0.38, yTop: 1.16, hw: hw * 0.86, crown: 0.03, rTop: 0.15, rBot: 0.10, bulge: 0.02, capBulge: 0.04 },
          { z: -2.06, yBot: 0.35, yTop: 1.17, hw: hw * 0.97, crown: 0.035, rTop: 0.14, rBot: 0.09, bulge: 0.035 },
          { z: -0.95, yBot: 0.34, yTop: 1.14, hw: hw * 1.00, crown: 0.02, rTop: 0.13, rBot: 0.09, bulge: 0.042 },
          { z:  1.02, yBot: 0.34, yTop: 1.11, hw: hw * 0.99, crown: 0.03, rTop: 0.14, rBot: 0.09, bulge: 0.038 },
          { z:  1.68, yBot: 0.36, yTop: 1.06, hw: hw * 0.96, crown: 0.048, rTop: 0.15, rBot: 0.10, bulge: 0.028 },
          { z:  2.12, yBot: 0.39, yTop: 0.96, hw: hw * 0.90, crown: 0.042, rTop: 0.15, rBot: 0.10, bulge: 0.02 },
          { z:  2.34, yBot: 0.42, yTop: 0.88, hw: hw * 0.82, crown: 0.025, rTop: 0.14, rBot: 0.11, bulge: 0.01, capBulge: 0.04 },
        ];
        ghCfg = {
          hwBelt: hw * 0.96, hwRoof: hw * 0.79, beltYFront: 1.11, beltYRear: 1.17,
          roofYFront: 1.72, roofYMid: 1.76, roofYRear: 1.70,
          zA0: 1.38, zA1: 0.56, zB: -0.06, zC0: -1.16, zC1: -1.10, zD0: -2.20, zD1: -1.76, hasD: true,
          blackedPillars: false, hasRoofRails: true, hasSpoiler: true, seatRows: 2,
          driverShirt: 0xf8fafc, passShirt: 0x1e3a8a, rearShirt: 0x0f766e,
        };
        trimCfg = {
          frontZ: 2.37, rearZ: -2.37, hwFront: hw * 0.82, hwRear: hw * 0.86, hwSide: hw * 0.99,
          beltYFront: 1.11, beltYRear: 1.17, headY: 0.81, tailY: 1.04,
          grilleTopW: 1.06, grilleBotW: 1.24, grilleH: 0.35, isSuv: true, connectedRearBar: true, hasAeroKit: true,
          mirrorZ: 0.88, mirrorY: 1.16, doorCount: 4, doorZFront: 0.96, doorZMid: -0.06, doorZRear: -1.14,
        };
      } else {
        // TOYOTA VELOZ / ALL NEW AVANZA 2025 (Modern Sleek MPV: bold trapezoid grille, floating D-pillar, full-width rear LED!)
        secs = [
          { z: -2.20, yBot: 0.36, yTop: 1.11, hw: hw * 0.86, crown: 0.03, rTop: 0.15, rBot: 0.10, bulge: 0.02, capBulge: 0.04 },
          { z: -1.94, yBot: 0.33, yTop: 1.12, hw: hw * 0.97, crown: 0.035, rTop: 0.14, rBot: 0.09, bulge: 0.034 },
          { z: -0.90, yBot: 0.32, yTop: 1.09, hw: hw * 1.00, crown: 0.02, rTop: 0.13, rBot: 0.09, bulge: 0.04 },
          { z:  0.96, yBot: 0.32, yTop: 1.06, hw: hw * 0.99, crown: 0.03, rTop: 0.14, rBot: 0.09, bulge: 0.036 },
          { z:  1.56, yBot: 0.34, yTop: 1.01, hw: hw * 0.95, crown: 0.046, rTop: 0.15, rBot: 0.10, bulge: 0.026 },
          { z:  1.98, yBot: 0.37, yTop: 0.92, hw: hw * 0.89, crown: 0.04, rTop: 0.15, rBot: 0.10, bulge: 0.018 },
          { z:  2.20, yBot: 0.40, yTop: 0.84, hw: hw * 0.81, crown: 0.025, rTop: 0.14, rBot: 0.11, bulge: 0.01, capBulge: 0.04 },
        ];
        ghCfg = {
          hwBelt: hw * 0.96, hwRoof: hw * 0.79, beltYFront: 1.06, beltYRear: 1.12,
          roofYFront: 1.63, roofYMid: 1.66, roofYRear: 1.60,
          zA0: 1.30, zA1: 0.50, zB: -0.04, zC0: -1.06, zC1: -1.00, zD0: -2.06, zD1: -1.62, hasD: true,
          blackedPillars: true, hasRoofRails: true, hasSpoiler: true, seatRows: 2,
          driverShirt: 0x0369a1, passShirt: 0xb45309, rearShirt: 0x475569,
        };
        trimCfg = {
          frontZ: 2.23, rearZ: -2.23, hwFront: hw * 0.81, hwRear: hw * 0.86, hwSide: hw * 0.99,
          beltYFront: 1.06, beltYRear: 1.12, headY: 0.76, tailY: 0.98,
          grilleTopW: 0.98, grilleBotW: 1.22, grilleH: 0.32, connectedRearBar: true, hasAeroKit: true,
          mirrorZ: 0.82, mirrorY: 1.10, doorCount: 4, doorZFront: 0.90, doorZMid: -0.04, doorZRear: -1.04,
        };
      }

      parts.push({ geo: buildLoftedHull(secs), color: 0xffffff, paint: 1.0, rough: 0.20 });
      pushModernGreenhouseAndInterior(parts, glassGeos, ghCfg);
      pushModern2025FasciaAndDoors(parts, spec, trimCfg);
    }

    const bodyGeo = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    const glassParts = glassGeos.map((g) => ({ geo: g, color: 0x1e344c, paint: 0, rough: 0.05 }));
    const glassGeo = mergeMaskedParts(glassParts);
    glassGeos.forEach((g) => g.dispose());
    return { bodyGeo, glassGeo };
  }

  /* ------------------------------------------------------------------------
     Angkot Biru Depok, Bus Biskita Trans Depok, Truk Box & Truk Bak
     ------------------------------------------------------------------------ */
  function buildAngkotBundle() {
    const spec = VEHICLE_SPECS.au;
    const hw = spec.wid * 0.5;
    const parts = [];
    const glassGeos = [];
    const secs = [
      { z: -2.08, yBot: 0.34, yTop: 1.04, hw: hw * 0.92, crown: 0.02, rTop: 0.11, rBot: 0.09, bulge: 0.02, capBulge: 0.03 },
      { z: -1.80, yBot: 0.32, yTop: 1.05, hw: hw * 0.99, crown: 0.02, rTop: 0.11, rBot: 0.08, bulge: 0.028 },
      { z:  1.42, yBot: 0.32, yTop: 1.05, hw: hw * 0.99, crown: 0.02, rTop: 0.11, rBot: 0.08, bulge: 0.028 },
      { z:  1.92, yBot: 0.35, yTop: 1.02, hw: hw * 0.95, crown: 0.03, rTop: 0.12, rBot: 0.09, bulge: 0.02 },
      { z:  2.08, yBot: 0.38, yTop: 0.94, hw: hw * 0.88, crown: 0.02, rTop: 0.11, rBot: 0.10, bulge: 0.01, capBulge: 0.03 },
    ];
    parts.push(
      { geo: buildLoftedHull(secs), color: 0x0284c7, paint: 0, rough: 0.24 },
      { geo: new THREE.BoxGeometry(spec.wid + 0.04, 0.13, spec.len * 0.92), x: 0, y: 0.94, z: -0.02, color: 0xbae6fd, paint: 0, rough: 0.28 },
      { geo: new THREE.BoxGeometry(0.56, 0.17, 0.24), x: 0, y: 1.91, z: 0.96, color: 0xfef08a, paint: 0, rough: 0.32 }
    );
    pushModernGreenhouseAndInterior(parts, glassGeos, {
      hwBelt: hw * 0.97, hwRoof: hw * 0.87, beltYFront: 1.05, beltYRear: 1.06,
      roofYFront: 1.80, roofYMid: 1.82, roofYRear: 1.81,
      zA0: 1.92, zA1: 1.56, zB: 0.42, zC0: -0.76, zC1: -0.76, zD0: -2.02, zD1: -1.94, hasD: true,
      roofCol: 0x0284c7, roofPaint: 0, hasChromeBelt: false, seatRows: 2,
      driverShirt: 0xfef08a, passShirt: 0x15803d, rearShirt: 0x9333ea, isCommercial: true,
    });
    pushModern2025FasciaAndDoors(parts, spec, {
      frontZ: 2.10, rearZ: -2.10, hwFront: hw * 0.88, hwRear: hw * 0.92, hwSide: hw * 0.99,
      beltYFront: 1.05, beltYRear: 1.06, headY: 0.70, tailY: 0.76,
      grilleTopW: 0.84, grilleBotW: 0.88, grilleH: 0.20, isCommercial: true, connectedRearBar: false, hasAeroKit: false,
      mirrorZ: 1.56, mirrorY: 1.18, doorCount: 4, doorZFront: 1.44, doorZMid: 0.42, doorZRear: -0.76, plateColor: 0xfacc15,
    });

    const bodyGeo = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    const glassParts = glassGeos.map((g) => ({ geo: g, color: 0x1e344c, paint: 0, rough: 0.05 }));
    const glassGeo = mergeMaskedParts(glassParts);
    glassGeos.forEach((g) => g.dispose());
    return { bodyGeo, glassGeo };
  }

  function buildBiskitaBundle() {
    const spec = VEHICLE_SPECS.bus;
    const hw = spec.wid * 0.5;
    const parts = [];
    const glassGeos = [];
    const secs = [
      { z: -4.26, yBot: 0.44, yTop: 1.38, hw: hw * 0.94, crown: 0.02, rTop: 0.11, rBot: 0.10, bulge: 0.02, capBulge: 0.03 },
      { z: -3.90, yBot: 0.42, yTop: 1.40, hw: hw * 0.99, crown: 0.02, rTop: 0.11, rBot: 0.09, bulge: 0.025 },
      { z:  3.85, yBot: 0.42, yTop: 1.40, hw: hw * 0.99, crown: 0.02, rTop: 0.11, rBot: 0.09, bulge: 0.025 },
      { z:  4.26, yBot: 0.46, yTop: 1.34, hw: hw * 0.93, crown: 0.02, rTop: 0.13, rBot: 0.11, bulge: 0.015, capBulge: 0.04 },
    ];
    parts.push(
      { geo: buildLoftedHull(secs), color: 0xf8fafc, paint: 0, rough: 0.22 },
      { geo: new THREE.BoxGeometry(spec.wid + 0.045, 0.30, spec.len * 0.94), x: 0, y: 1.06, z: 0, color: 0x0284c7, paint: 0, rough: 0.24 },
      { geo: new THREE.BoxGeometry(spec.wid + 0.05, 0.09, spec.len * 0.93), x: 0, y: 1.26, z: 0, color: 0x14b8a6, paint: 0, rough: 0.24 },
      { geo: new THREE.BoxGeometry(1.36, 0.22, 0.08), x: 0, y: 2.66, z: 4.18, color: 0x22d3ee, paint: 0, rough: 0.14 },
      { geo: buildLoftedHull([
        { z: -0.75, yBot: 2.86, yTop: 3.10, hw: hw * 0.56, crown: 0.03, rTop: 0.08, rBot: 0.04, capBulge: 0.03 },
        { z:  1.45, yBot: 2.86, yTop: 3.10, hw: hw * 0.56, crown: 0.03, rTop: 0.08, rBot: 0.04, capBulge: 0.03 },
      ]), color: 0xe2e8f0, paint: 0, rough: 0.32 }
    );
    pushModernGreenhouseAndInterior(parts, glassGeos, {
      hwBelt: hw * 0.98, hwRoof: hw * 0.93, beltYFront: 1.40, beltYRear: 1.40,
      roofYFront: 2.84, roofYMid: 2.86, roofYRear: 2.85,
      zA0: 4.22, zA1: 4.00, zB: 1.60, zC0: -1.40, zC1: -1.40, zD0: -4.20, zD1: -4.08, hasD: true,
      roofCol: 0xf8fafc, roofPaint: 0, hasChromeBelt: false, seatRows: 2,
      driverShirt: 0x0284c7, passShirt: 0x15803d, rearShirt: 0x7c2d12, isCommercial: true, isBus: true,
    });
    pushModern2025FasciaAndDoors(parts, spec, {
      frontZ: 4.29, rearZ: -4.29, hwFront: hw * 0.92, hwRear: hw * 0.94, hwSide: hw * 0.99,
      beltYFront: 1.40, beltYRear: 1.40, headY: 0.84, tailY: 1.05,
      grilleTopW: 1.30, grilleBotW: 1.36, grilleH: 0.24, isCommercial: true, connectedRearBar: false, hasAeroKit: false,
      mirrorZ: 4.08, mirrorY: 1.85, doorCount: 4, doorZFront: 3.40, doorZMid: 1.60, doorZRear: -1.40, plateColor: 0xfacc15,
    });

    const bodyGeo = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    const glassParts = glassGeos.map((g) => ({ geo: g, color: 0x1e344c, paint: 0, rough: 0.05 }));
    const glassGeo = mergeMaskedParts(glassParts);
    glassGeos.forEach((g) => g.dispose());
    return { bodyGeo, glassGeo };
  }

  function buildTruckBundle(variant) {
    const isBox = variant === "kb_box";
    const spec = VEHICLE_SPECS[variant];
    const hw = spec.wid * 0.5;
    const L = spec.len;
    const cabZ0 = L * 0.5 - 1.82;
    const cabZ1 = L * 0.5 - 0.04;
    const cabCol = isBox ? 0xf1f5f9 : 0xfacc15;
    const parts = [];
    const glassGeos = [];

    const cabSecs = [
      { z: cabZ0,       yBot: 0.66, yTop: 1.50, hw: hw * 0.91, crown: 0.02, rTop: 0.10, rBot: 0.09, bulge: 0.02 },
      { z: cabZ1 - 0.25,yBot: 0.66, yTop: 1.50, hw: hw * 0.92, crown: 0.025, rTop: 0.11, rBot: 0.09, bulge: 0.024 },
      { z: cabZ1,       yBot: 0.68, yTop: 1.46, hw: hw * 0.86, crown: 0.02, rTop: 0.12, rBot: 0.10, bulge: 0.012, capBulge: 0.03 },
    ];
    parts.push(
      { geo: buildLoftedHull(cabSecs), color: cabCol, paint: 0, rough: 0.24 },
      { geo: new THREE.BoxGeometry(spec.wid * 0.68, 0.26, L - 0.55), x: 0, y: 0.66, z: -0.10, color: 0x1e293b, paint: 0, rough: 0.78 },
      { geo: new THREE.CylinderGeometry(0.18, 0.18, 0.76, 8), x: -hw * 0.76, y: 0.62, z: 0.25, rx: Math.PI * 0.5, color: 0x334155, paint: 0, rough: 0.55 },
      { geo: new THREE.BoxGeometry(spec.wid * 0.86, 0.14, 0.12), x: 0, y: 0.48, z: -L * 0.5 + 0.12, color: 0xe2e8f0, paint: 0, rough: 0.45 }
    );

    pushModernGreenhouseAndInterior(parts, glassGeos, {
      hwBelt: hw * 0.90, hwRoof: hw * 0.83, beltYFront: 1.50, beltYRear: 1.50,
      roofYFront: 2.26, roofYMid: 2.28, roofYRear: 2.28,
      zA0: cabZ1 - 0.06, zA1: cabZ1 - 0.30, zB: null, zC0: cabZ0 + 0.08, zC1: cabZ0 + 0.10, hasD: false,
      roofCol: cabCol, roofPaint: 0, hasChromeBelt: false, seatRows: 1,
      driverShirt: 0x1e3a8a, passShirt: 0x475569, isCommercial: true,
    });

    const cargoLen = L - 2.08;
    const cargoZ = -0.96;
    if (isBox) {
      parts.push(
        { geo: buildLoftedHull([
          { z: cabZ0 + 0.08, yBot: 2.28, yTop: 2.82, hw: hw * 0.82, crown: 0.02, rTop: 0.08, rBot: 0.03 },
          { z: cabZ1 - 0.36, yBot: 2.28, yTop: 2.34, hw: hw * 0.78, crown: 0.02, rTop: 0.04, rBot: 0.03 },
        ]), color: 0xe2e8f0, paint: 0, rough: 0.26 },
        { geo: new THREE.BoxGeometry(spec.wid, 2.04, cargoLen), x: 0, y: 1.80, z: cargoZ, color: 0xf1f5f9, paint: 0, rough: 0.32 },
        { geo: new THREE.BoxGeometry(spec.wid + 0.025, 0.24, cargoLen - 0.08), x: 0, y: 2.52, z: cargoZ, color: 0x0284c7, paint: 0, rough: 0.26 },
        { geo: new THREE.BoxGeometry(spec.wid + 0.02, 0.10, cargoLen - 0.04), x: 0, y: 0.88, z: cargoZ, color: 0x94a3b8, paint: 0, rough: 0.30 }
      );
    } else {
      parts.push(
        { geo: new THREE.BoxGeometry(spec.wid, 1.18, cargoLen), x: 0, y: 1.38, z: cargoZ, color: 0x15803d, paint: 0, rough: 0.62 },
        { geo: new THREE.BoxGeometry(spec.wid + 0.025, 0.12, cargoLen + 0.02), x: 0, y: 1.88, z: cargoZ, color: 0xfacc15, paint: 0, rough: 0.42 },
        { geo: buildLoftedHull([
          { z: cargoZ - cargoLen * 0.45, yBot: 1.94, yTop: 2.38, hw: hw * 0.88, crown: 0.06, rTop: 0.16, rBot: 0.05 },
          { z: cargoZ + cargoLen * 0.45, yBot: 1.94, yTop: 2.38, hw: hw * 0.88, crown: 0.06, rTop: 0.16, rBot: 0.05 },
        ]), color: 0x1e3a8a, paint: 0, rough: 0.78 }
      );
    }

    pushModern2025FasciaAndDoors(parts, spec, {
      frontZ: cabZ1 + 0.02, rearZ: -L * 0.5 + 0.08, hwFront: hw * 0.86, hwRear: hw * 0.90, hwSide: hw * 0.91,
      beltYFront: 1.50, beltYRear: 1.50, headY: 0.92, tailY: 0.82,
      grilleTopW: 1.24, grilleBotW: 1.24, grilleH: 0.28, isCommercial: true, connectedRearBar: false, hasAeroKit: false,
      mirrorZ: cabZ1 - 0.36, mirrorY: 1.72, doorCount: 2, doorZFront: cabZ1 - 0.28, doorZMid: cabZ0 + 0.18, plateColor: 0xfacc15,
    });

    const bodyGeo = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    const glassParts = glassGeos.map((g) => ({ geo: g, color: 0x1e344c, paint: 0, rough: 0.05 }));
    const glassGeo = mergeMaskedParts(glassParts);
    glassGeos.forEach((g) => g.dispose());
    return { bodyGeo, glassGeo };
  }

  /* ------------------------------------------------------------------------
     5 Smooth-Sculpted Motorcycle Variants + Natural Commuter Rider
     ------------------------------------------------------------------------ */
  function buildMotoBundle(variant) {
    const isMaxi = variant === "sm_maxi";
    const isRetro = variant === "sm_retro";
    const isBebek = variant === "sm_bebek";
    const isNaked = variant === "sm_naked";
    const parts = [];

    if (isRetro) {
      parts.push(
        { geo: buildLoftedHull([
          { z: -0.84, yBot: 0.44, yTop: 0.70, hw: 0.16, crown: 0.04, rTop: 0.08, rBot: 0.06, capBulge: 0.04 },
          { z: -0.34, yBot: 0.36, yTop: 0.72, hw: 0.22, crown: 0.04, rTop: 0.10, rBot: 0.08 },
          { z:  0.18, yBot: 0.32, yTop: 0.44, hw: 0.19, crown: 0.01, rTop: 0.04, rBot: 0.05 },
          { z:  0.54, yBot: 0.36, yTop: 0.90, hw: 0.20, crown: 0.04, rTop: 0.09, rBot: 0.08, capBulge: 0.05 },
        ]), color: 0xffffff, paint: 1.0, rough: 0.20 },
        { geo: new THREE.SphereGeometry(0.22, 7, 5), x:  0.13, y: 0.56, z: -0.44, sx: 0.65, sy: 0.85, sz: 1.50, color: 0xffffff, paint: 1.0, rough: 0.20 },
        { geo: new THREE.SphereGeometry(0.22, 7, 5), x: -0.13, y: 0.56, z: -0.44, sx: 0.65, sy: 0.85, sz: 1.50, color: 0xffffff, paint: 1.0, rough: 0.20 },
        { geo: new THREE.CylinderGeometry(0.26, 0.26, 0.15, 8, 1, true, -0.4, Math.PI * 0.7), x: 0, y: 0.23, z: 0.62, rz: Math.PI * 0.5, color: 0xe2e8f0, paint: 0.3, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.105, 0.10, 0.13, 8), x: 0, y: 0.96, z: 0.54, rx: Math.PI * 0.5, color: 0xe2e8f0, paint: 0, rough: 0.16 },
        { geo: new THREE.CylinderGeometry(0.085, 0.085, 0.04, 8), x: 0, y: 0.96, z: 0.60, rx: Math.PI * 0.5, color: 0xffffff, paint: 0, rough: 0.08 },
        { geo: new THREE.BoxGeometry(0.30, 0.14, 0.56), x: 0, y: 0.76, z: -0.34, color: 0x92400e, paint: 0, rough: 0.74 }
      );
    } else if (isNaked) {
      parts.push(
        { geo: new THREE.BoxGeometry(0.28, 0.34, 0.52), x: 0, y: 0.44, z: -0.02, color: 0x1f2937, paint: 0, rough: 0.62 },
        { geo: new THREE.SphereGeometry(0.24, 8, 6), x: 0, y: 0.77, z: 0.16, sx: 0.88, sy: 0.76, sz: 1.50, color: 0xffffff, paint: 1.0, rough: 0.20 },
        { geo: new THREE.BoxGeometry(0.22, 0.18, 0.52), x: 0, y: 0.76, z: -0.54, rx: -0.14, color: 0xffffff, paint: 1.0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.032, 0.032, 0.68, 5, 1, true), x:  0.10, y: 0.56, z: 0.54, rx: -0.36, color: 0x94a3b8, paint: 0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.032, 0.032, 0.68, 5, 1, true), x: -0.10, y: 0.56, z: 0.54, rx: -0.36, color: 0x94a3b8, paint: 0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.31, 0.31, 0.15, 8, 1, true, -0.3, Math.PI * 0.65), x: 0, y: 0.28, z: 0.68, rz: Math.PI * 0.5, color: 0xffffff, paint: 1.0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.11, 0.095, 0.14, 8), x: 0, y: 0.88, z: 0.64, rx: Math.PI * 0.5, color: 0xffffff, paint: 1.0, rough: 0.22 },
        { geo: new THREE.CylinderGeometry(0.088, 0.088, 0.04, 8), x: 0, y: 0.88, z: 0.71, rx: Math.PI * 0.5, color: 0xffffff, paint: 0, rough: 0.08 },
        { geo: new THREE.BoxGeometry(0.25, 0.13, 0.48), x: 0, y: 0.74, z: -0.32, color: 0x111827, paint: 0, rough: 0.82 }
      );
    } else {
      const hwB = isMaxi ? 0.22 : isBebek ? 0.15 : 0.18;
      parts.push(
        { geo: buildLoftedHull([
          { z: isMaxi ? -0.90 : -0.84, yBot: 0.48, yTop: 0.74, hw: hwB * 0.76, crown: 0.03, rTop: 0.07, rBot: 0.05, capBulge: 0.04 },
          { z: -0.36,                  yBot: 0.36, yTop: 0.74, hw: hwB * 1.04, crown: 0.03, rTop: 0.09, rBot: 0.07 },
          { z:  0.22,                  yBot: 0.32, yTop: isBebek ? 0.56 : 0.46, hw: hwB * 0.90, crown: 0.02, rTop: 0.05, rBot: 0.05 },
          { z: isMaxi ? 0.78 : 0.66,   yBot: 0.40, yTop: isMaxi ? 0.96 : 0.88, hw: hwB * 1.00, crown: 0.04, rTop: 0.09, rBot: 0.08, capBulge: 0.06 },
        ]), color: 0xffffff, paint: 1.0, rough: 0.22 },
        { geo: new THREE.BoxGeometry(hwB * 1.48, 0.14, isMaxi ? 0.64 : 0.54), x: 0, y: 0.78, z: -0.34, color: 0x181f2a, paint: 0, rough: 0.82 },
        { geo: new THREE.CylinderGeometry(0.28, 0.28, 0.15, 8, 1, true, -0.35, Math.PI * 0.65), x: 0, y: 0.25, z: isMaxi ? 0.68 : 0.64, rz: Math.PI * 0.5, color: 0xffffff, paint: 1.0, rough: 0.22 },
        { geo: new THREE.BoxGeometry(isMaxi ? 0.28 : 0.22, 0.13, 0.07), x: 0, y: 0.78, z: isMaxi ? 0.84 : 0.72, rx: -0.18, color: 0xffffff, paint: 0, rough: 0.08 }
      );
      if (isMaxi) {
        parts.push({ geo: new THREE.BoxGeometry(0.32, 0.30, 0.035), x: 0, y: 1.08, z: 0.64, rx: -0.42, color: 0x111827, paint: 0, rough: 0.08 });
      }
    }

    parts.push(
      { geo: new THREE.CylinderGeometry(0.022, 0.022, 0.64, 5, 1, true), x: 0, y: 0.98, z: 0.42, rz: Math.PI * 0.5, color: 0x1e293b, paint: 0, rough: 0.55 },
      { geo: new THREE.BoxGeometry(0.08, 0.055, 0.03), x:  0.30, y: 1.11, z: 0.44, color: 0x1e293b, paint: 0, rough: 0.35 },
      { geo: new THREE.BoxGeometry(0.08, 0.055, 0.03), x: -0.30, y: 1.11, z: 0.44, color: 0x1e293b, paint: 0, rough: 0.35 },
      { geo: new THREE.CylinderGeometry(0.052, 0.045, 0.64, 6), x: -0.20, y: 0.36, z: -0.46, rx: Math.PI * 0.5 - 0.18, color: 0xcbd5e1, paint: 0, rough: 0.18 },
      { geo: new THREE.BoxGeometry(0.18, 0.09, 0.06), x: 0, y: 0.74, z: -0.89, color: 0xb91c1c, paint: 0, rough: 0.14 },
      { geo: new THREE.BoxGeometry(0.16, 0.10, 0.02), x: 0, y: 0.58, z: -0.91, rx: 0.24, color: 0x0f172a, paint: 0, rough: 0.65 }
    );

    const jacketCol = variant === "sm_compact" ? 0x15803d : variant === "sm_maxi" ? 0x1e293b : variant === "sm_retro" ? 0x334155 : variant === "sm_naked" ? 0x111827 : 0x1e3a5f;
    const helmetCol = variant === "sm_compact" ? 0x16a34a : variant === "sm_retro" ? 0xf8fafc : variant === "sm_naked" ? 0x0f172a : 0x334155;
    const leanFwd = isNaked ? 0.28 : isMaxi ? 0.10 : 0.16;
    parts.push(
      { geo: new THREE.CylinderGeometry(0.15, 0.16, 0.46, 6), x: 0, y: 1.08, z: -0.16, rx: leanFwd, color: jacketCol, paint: 0, rough: 0.76 },
      { geo: new THREE.CylinderGeometry(0.052, 0.055, 0.38, 5), x:  0.22, y: 1.07, z: 0.12, rx: Math.PI * 0.42, rz: -0.12, color: jacketCol, paint: 0, rough: 0.76 },
      { geo: new THREE.CylinderGeometry(0.052, 0.055, 0.38, 5), x: -0.22, y: 1.07, z: 0.12, rx: Math.PI * 0.42, rz:  0.12, color: jacketCol, paint: 0, rough: 0.76 },
      { geo: new THREE.CylinderGeometry(0.065, 0.068, 0.34, 5), x:  0.18, y: 0.72, z: 0.04, rx: Math.PI * 0.38, color: 0x1e293b, paint: 0, rough: 0.84 },
      { geo: new THREE.CylinderGeometry(0.065, 0.068, 0.34, 5), x: -0.18, y: 0.72, z: 0.04, rx: Math.PI * 0.38, color: 0x1e293b, paint: 0, rough: 0.84 },
      { geo: new THREE.CylinderGeometry(0.052, 0.056, 0.32, 5), x:  0.19, y: 0.48, z: 0.16, rx: -0.15, color: 0x1e293b, paint: 0, rough: 0.84 },
      { geo: new THREE.CylinderGeometry(0.052, 0.056, 0.32, 5), x: -0.19, y: 0.48, z: 0.16, rx: -0.15, color: 0x1e293b, paint: 0, rough: 0.84 },
      { geo: new THREE.SphereGeometry(0.165, 8, 6), x: 0, y: 1.44, z: -0.06, color: helmetCol, paint: 0, rough: 0.22 },
      { geo: new THREE.BoxGeometry(0.24, 0.10, 0.12), x: 0, y: 1.44, z: 0.06, color: 0x090d16, paint: 0, rough: 0.08 }
    );

    const bodyGeo = mergeMaskedParts(parts);
    parts.forEach((p) => p.geo.dispose());
    return { bodyGeo, glassGeo: null };
  }

  function buildVariantBundle(variant) {
    if (variant.startsWith("sm_")) return buildMotoBundle(variant);
    if (variant.startsWith("mp_")) return buildCarBundle(variant);
    if (variant === "au") return buildAngkotBundle();
    if (variant === "bus") return buildBiskitaBundle();
    return buildTruckBundle(variant);
  }

  function buildVariantGeometry(variant) {
    return buildVariantBundle(variant).bodyGeo;
  }

  /* ------------------------------------------------------------------------
     Modern 2023-2026 Two-Tone Machined 17"-18" Alloy Wheel Geometries
     (Low-profile tire sidewall + large machined twin-spoke rim + brake disc!)
     ------------------------------------------------------------------------ */
  function buildWheelGeometry(isMoto = false) {
    const parts = [];
    const tireSegs = isMoto ? 10 : 12;
    const rimR = isMoto ? 0.68 : 0.72;
    parts.push(
      // Smooth rubber tire & slightly chamfered shoulder
      { geo: new THREE.CylinderGeometry(1.0, 1.0, 1.0, tireSegs), rz: Math.PI * 0.5, color: 0x141820, paint: 0, rough: 0.86 },
      // Machined bright-silver outer rim lip (clean cylinder ring, 5x lighter than dual torus!)
      { geo: new THREE.CylinderGeometry(rimR * 1.01, rimR * 1.01, 1.02, tireSegs), rz: Math.PI * 0.5, color: 0xe2e8f0, paint: 0, rough: 0.14 },
      // Gloss-black inner alloy recess (two-tone machined look!)
      { geo: new THREE.CylinderGeometry(rimR * 0.88, rimR * 0.88, 1.04, tireSegs), rz: Math.PI * 0.5, color: 0x111620, paint: 0, rough: 0.28 }
    );
    // Modern 5-Spoke Two-Tone Machined Pattern (bold crisp alloy arms!)
    const spokes = 5;
    for (let k = 0; k < spokes; k++) {
      const ang = (k / spokes) * Math.PI * 2;
      parts.push({
        geo: new THREE.BoxGeometry(1.06, rimR * 0.86, isMoto ? 0.11 : 0.13),
        y: Math.cos(ang) * rimR * 0.44, z: Math.sin(ang) * rimR * 0.44, rx: ang,
        color: 0xe2e8f0, paint: 0, rough: 0.14,
      });
    }
    parts.push({ geo: new THREE.CylinderGeometry(0.19, 0.19, 1.08, 6), rz: Math.PI * 0.5, color: 0x1e293b, paint: 0, rough: 0.22 });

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
     PBR Vehicle Body Material (aMatMask) & Modern Smoked Semi-Transparent Glass
     ------------------------------------------------------------------------ */
  function createMaskedVehicleMaterial(opts = {}) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: opts.roughness ?? 0.24,
      metalness: opts.metalness ?? 0.36,
      envMapIntensity: opts.envMapIntensity ?? 1.25,
    });
    mat.customProgramCacheKey = () => (opts.usePaintMask ? "veh-pbr-mask-tinted-v65b" : "veh-pbr-mask-fixed-v65b");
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

  function createGlassMaterial() {
    // Sleek Modern 2023-2026 Smoked Privacy Glass (FrontSide avoids double-tinting & keeps interior crisp!)
    return new THREE.MeshStandardMaterial({
      color: 0x1c3147,
      transparent: true,
      opacity: 0.42,
      roughness: 0.05,
      metalness: 0.38,
      envMapIntensity: 1.65,
      depthWrite: false,
      side: THREE.FrontSide,
    });
  }

  window.SIM3D.VehicleModels = {
    VEHICLE_SPECS,
    VARIANT_KEYS: Object.keys(VEHICLE_SPECS),
    SM_KEYS: ["sm_compact", "sm_maxi", "sm_retro", "sm_bebek", "sm_naked"],
    MP_KEYS: ["mp_mpv", "mp_innova", "mp_hatch", "mp_suv", "mp_sedan", "mp_pickup"],
    KB_KEYS: ["kb_box", "kb_bak"],
    pickColorForVariant,
    buildVariantBundle,
    buildVariantGeometry,
    buildWheelGeometry,
    getProceduralEnvMap,
    createMaskedVehicleMaterial,
    createGlassMaterial,
  };
})();
