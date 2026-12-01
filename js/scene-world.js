/* ==========================================================================
   js/scene-world.js (Revisi v2 — Audit Total Real Google Maps + Street View + OSM)
   - Jaringan Jalan ASLI OSM (termasuk tikungan S Jl. Tole Iskandar & Simpang 3 Raden Saleh)
   - Tipe Jalan 2/2-TT REAL (Beton barat KSU, Aspal 2/2-TT Tole & KSU, Aspal sempit Raden Saleh)
   - Ekstrusi Poligon Asli Bangunan OSM (ZERO overlap badan jalan)
   - 6 Tiang APILL Terarah Eksak menghadap wajah pengemudi tiap pendekat
   - Landmark Real: Yogya Depok, Mosta Furniture, Masjid Baiturrahman (kubah marun),
     Masjid Al-Huda, SPBU 34-16416 (SISI SELATAN), & Sungai Sugutamu (posisi asli)
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  function pt(dx, dy, y = 0) {
    return new THREE.Vector3(dx, y, -dy);
  }

  // Exact Three.js Y-rotation aligning local +X axis along 3D tangent (dirX, dirZ)
  function rotYFromTangent(dirX, dirZ) {
    return Math.atan2(-dirZ, dirX);
  }

  /* ------------------------------------------------------------------------
     Real 2/2-TT Street View Procedural Textures
     ------------------------------------------------------------------------ */
  function makeAsphalt2LaneTexture(centerStyle = "single_white", withEdge = true) {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 512;
    const ctx = cvs.getContext("2d");

    ctx.fillStyle = "#2f3640";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate grain
    for (let i = 0; i < 5200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 38 + Math.floor(Math.random() * 30);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Realistic 2-lane tire tracks (1 lane per direction — NO fake 4 lanes!)
    ctx.fillStyle = "rgba(15, 20, 28, 0.22)";
    [138, 374].forEach((cx) => {
      ctx.fillRect(cx - 34, 0, 18, 512);
      ctx.fillRect(cx + 16, 0, 18, 512);
    });

    // Edge lines
    if (withEdge) {
      ctx.fillStyle = "rgba(241, 245, 249, 0.9)";
      ctx.fillRect(18, 0, 10, 512);
      ctx.fillRect(484, 0, 10, 512);
    }

    // Centerline: 2/2-TT real markings
    if (centerStyle === "single_white") {
      ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
      ctx.fillRect(250, 0, 12, 512);
    } else if (centerStyle === "double_yellow") {
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(243, 0, 9, 512);
      ctx.fillRect(260, 0, 9, 512);
    }
    // centerStyle === "none" -> narrow Jl. Raden Saleh (no markings, matches Street View!)

    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeConcrete2LaneTexture() {
    // West of Simpang KSU: rigid concrete pavement (Street View Jan 2024)
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 512;
    const ctx = cvs.getContext("2d");

    ctx.fillStyle = "#7a828c";
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 108 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Concrete slab expansion joints
    ctx.fillStyle = "rgba(30, 41, 59, 0.45)";
    ctx.fillRect(254, 0, 4, 512);
    for (let y = 0; y < 512; y += 128) {
      ctx.fillRect(0, y, 512, 4);
    }

    // Subtle white center line + edge line
    ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
    ctx.fillRect(251, 0, 10, 512);
    ctx.fillRect(16, 0, 9, 512);
    ctx.fillRect(487, 0, 9, 512);

    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeSidewalkTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 256;
    const ctx = cvs.getContext("2d");

    ctx.fillStyle = "#9aa6b5";
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(51, 65, 85, 0.24)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    for (let y = 0; y < 256; y += 32) {
      const col = (y / 32) % 2 === 0 ? "#f8fafc" : "#1e293b";
      ctx.fillStyle = col;
      ctx.fillRect(0, y, 14, 32);
      ctx.fillRect(242, y, 14, 32);
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeYellowBoxTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 256;
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.lineWidth = 6;
    for (let i = -256; i < 512; i += 44) {
      ctx.beginPath(); ctx.moveTo(i, 8); ctx.lineTo(i + 240, 248); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + 240, 8); ctx.lineTo(i, 248); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    return tex;
  }

  function makeSignTexture(bgHex, textHex, title, subtitle = "") {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = textHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 42px Calibri, Segoe UI, sans-serif";
    ctx.fillText(title, 256, subtitle ? 48 : 64);
    if (subtitle) {
      ctx.font = "700 22px Calibri, Segoe UI, sans-serif";
      ctx.fillText(subtitle, 256, 94);
    }
    return new THREE.CanvasTexture(cvs);
  }

  /* ------------------------------------------------------------------------
     Textured Ribbon Builder (Upward +Y Winding, Smooth Polyline Sampling)
     ------------------------------------------------------------------------ */
  function createTexturedRibbon(coords2D, width, texture, repeatPerMeter = 0.06, y = 0.055) {
    if (!coords2D || coords2D.length < 2) return new THREE.Group();
    const rawPts = coords2D.map(([dx, dy]) => pt(dx, dy, y));
    const curve = new THREE.CatmullRomCurve3(rawPts, false, "centripetal", 0.35);
    const len = curve.getLength();
    const steps = Math.max(12, Math.round(len / 3.0));
    const pts = curve.getPoints(steps);

    const positions = [];
    const uvs = [];
    const indices = [];
    let dist = 0;

    for (let i = 0; i < pts.length; i++) {
      if (i > 0) dist += pts[i].distanceTo(pts[i - 1]);
      const pPrev = pts[Math.max(0, i - 1)];
      const pNext = pts[Math.min(pts.length - 1, i + 1)];
      const dir = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(width * 0.5);
      const l = pts[i].clone().add(perp);
      const r = pts[i].clone().sub(perp);
      positions.push(l.x, l.y, l.z, r.x, r.y, r.z);
      uvs.push(0, dist * repeatPerMeter, 1, dist * repeatPerMeter);
      if (i < pts.length - 1) {
        const b = i * 2;
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const texClone = texture.clone();
    texClone.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({
      map: texClone,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  /* ------------------------------------------------------------------------
     Polyline Tangent & Point Sampler Helper
     ------------------------------------------------------------------------ */
  function buildPolylineHelper(coords2D) {
    const pts = coords2D.map(([dx, dy]) => pt(dx, dy, 0.08));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.35);
    const approx = curve.getLength();
    const samples = curve.getPoints(Math.max(30, Math.round(approx / 2.0)));
    const cum = [0];
    for (let i = 1; i < samples.length; i++) {
      cum.push(cum[i - 1] + samples[i].distanceTo(samples[i - 1]));
    }
    const totalLen = cum[cum.length - 1];

    function sampleAtS(s) {
      const cl = Math.max(0, Math.min(totalLen, s));
      let lo = 0, hi = cum.length - 2;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (cum[mid] <= cl) lo = mid;
        else hi = mid - 1;
      }
      const seg = Math.max(0.001, cum[lo + 1] - cum[lo]);
      const t = (cl - cum[lo]) / seg;
      const pos = new THREE.Vector3().lerpVectors(samples[lo], samples[lo + 1], t);
      const dir = new THREE.Vector3().subVectors(samples[lo + 1], samples[lo]).normalize();
      return { pos, dir };
    }

    function closestS(dx, dy) {
      const target = pt(dx, dy, 0.08);
      let bestS = 0, bestD = 1e9;
      for (let s = 0; s <= totalLen; s += 1.5) {
        const d = sampleAtS(s).pos.distanceTo(target);
        if (d < bestD) { bestD = d; bestS = s; }
      }
      return bestS;
    }

    return { samples, cum, totalLen, sampleAtS, closestS };
  }

  function createTeardropIsland(length, width, height = 0.24) {
    const shape = new THREE.Shape();
    const r = width * 0.5;
    const half = Math.max(0.5, length * 0.5 - r);
    shape.absarc(-half, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.lineTo(half, -r);
    shape.absarc(half, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  /* ------------------------------------------------------------------------
     Build Complete Real-World OSM 3D Corridor
     ------------------------------------------------------------------------ */
  function buildWorld(scene, geomData) {
    const ksuXY = geomData?.titik_2_ksu || [-130.1, 12.6];
    const rsXY = geomData?.titik_1_raden_saleh || [126.7, -13.0];

    const toleCoords = geomData?.main_roads?.tole_iskandar || [[-420, 40], ksuXY, rsXY, [420, -180]];
    const ksuCoords = geomData?.main_roads?.ksu_parung_serab || [[-360, -210], ksuXY];
    const rsCoords = geomData?.main_roads?.raden_saleh || [[95, -360], rsXY];

    const toleHelper = buildPolylineHelper(toleCoords);
    const ksuHelper = buildPolylineHelper(ksuCoords);
    const rsHelper = buildPolylineHelper(rsCoords);
    const sKsuOnTole = toleHelper.closestS(ksuXY[0], ksuXY[1]);
    const sRsOnTole = toleHelper.closestS(rsXY[0], rsXY[1]);

    const refs = {
      ksuXY,
      rsXY,
      toleHelper,
      ksuHelper,
      rsHelper,
      sKsuOnTole,
      sRsOnTole,
      groundMat: null,
      gridHelper: null,
      osmBuildingsMesh: null,
      toleAsphaltMesh: null,
      texToleSingleWhite: null,
      texToleDoubleYellow: null,
      islandsGroup: new THREE.Group(),
      laybyGroup: new THREE.Group(),
      wideningGroup: new THREE.Group(),
      signalGroup: new THREE.Group(),
      heatmapGroup: new THREE.Group(),
      vehicleGroup: new THREE.Group(),
      pjuLampMat: null,
      // 6 driver-facing signal heads (EB + WB + Minor at each intersection)
      signalBulbs: { ksuMain: [], ksuMinor: [], rsMain: [], rsMinor: [] },
      pedSignalMats: [],
      labelAnchors: [],
    };

    // 1. Ground Plane & 500m Radius Boundary
    refs.groundMat = new THREE.MeshStandardMaterial({ color: 0xadc2a8, roughness: 0.96 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1300, 1100), refs.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    refs.gridHelper = new THREE.GridHelper(1100, 55, 0x8ea6be, 0xb2c5d8);
    refs.gridHelper.position.y = 0.012;
    refs.gridHelper.material.transparent = true;
    refs.gridHelper.material.opacity = 0.22;
    scene.add(refs.gridHelper);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(497.5, 500, 120),
      new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.34 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);

    // 2. Sungai Sugutamu (Exact Real OSM Position ~ dx = +415..+486 m)
    const riverMat = new THREE.MeshStandardMaterial({ color: 0x247ba0, roughness: 0.26, metalness: 0.2, side: THREE.DoubleSide });
    (geomData?.river_sugutamu || []).forEach((rCoords) => {
      if (rCoords.length < 2) return;
      const pts = rCoords.map(([dx, dy]) => pt(dx, dy, 0.018));
      const pos = [], idx = [];
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[Math.min(pts.length - 1, i + 1)];
        const d = new THREE.Vector3().subVectors(p1, p0).normalize();
        const perp = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(7.5);
        const l = pts[i].clone().add(perp);
        const r = pts[i].clone().sub(perp);
        pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
        if (i < pts.length - 1) {
          const b = i * 2;
          idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        }
      }
      const rg = new THREE.BufferGeometry();
      rg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      rg.setIndex(idx);
      rg.computeVertexNormals();
      scene.add(new THREE.Mesh(rg, riverMat));
    });

    // 3. ALL 232 Real OSM Local Roads (Merged into 1 fast draw-call, y = 0.035)
    const localPos = [], localIdx = [];
    let vOff = 0;
    (geomData?.local_roads || []).forEach((lr) => {
      if (!lr.pts || lr.pts.length < 2) return;
      const pts = lr.pts.map(([dx, dy]) => pt(dx, dy, 0.036));
      const halfW = (lr.w || 4.4) * 0.5;
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[Math.min(pts.length - 1, i + 1)];
        const d = new THREE.Vector3().subVectors(p1, p0);
        if (d.lengthSq() < 1e-6) continue;
        d.normalize();
        const perp = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(halfW);
        const l = pts[i].clone().add(perp);
        const r = pts[i].clone().sub(perp);
        localPos.push(l.x, l.y, l.z, r.x, r.y, r.z);
      }
      const nPts = (localPos.length / 3 - vOff) / 2;
      for (let i = 0; i < nPts - 1; i++) {
        const b = vOff + i * 2;
        localIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
      vOff = localPos.length / 3;
    });
    if (localPos.length > 0) {
      const lg = new THREE.BufferGeometry();
      lg.setAttribute("position", new THREE.Float32BufferAttribute(localPos, 3));
      lg.setIndex(localIdx);
      lg.computeVertexNormals();
      const lm = new THREE.MeshStandardMaterial({ color: 0x47515e, roughness: 0.92, side: THREE.DoubleSide });
      const lMesh = new THREE.Mesh(lg, lm);
      lMesh.receiveShadow = true;
      scene.add(lMesh);
    }

    // 4. Primary & Collector Roads (Exact OSM Real 2/2-TT Geometry & Street View Surfaces!)
    const texSidewalk = makeSidewalkTexture();
    const texConcrete = makeConcrete2LaneTexture();
    refs.texToleSingleWhite = makeAsphalt2LaneTexture("single_white", true);
    refs.texToleDoubleYellow = makeAsphalt2LaneTexture("double_yellow", true);
    const texKsu2Lane = makeAsphalt2LaneTexture("single_white", true);
    const texRsNarrow = makeAsphalt2LaneTexture("none", false);

    // Split Tole Iskandar at Simpang KSU: West = Concrete 2/2-TT, East = Asphalt 2/2-TT (exact Street View!)
    const toleWestCoords = [];
    const toleEastCoords = [];
    for (let i = 0; i < toleCoords.length; i++) {
      const c = toleCoords[i];
      if (c[0] <= ksuXY[0] + 2) toleWestCoords.push(c);
      if (c[0] >= ksuXY[0] - 2) toleEastCoords.push(c);
    }
    if (toleWestCoords.length >= 2) {
      scene.add(createTexturedRibbon(toleWestCoords, 11.4, texSidewalk, 0.08, 0.032));
      scene.add(createTexturedRibbon(toleWestCoords, 8.8, texConcrete, 0.055, 0.06));
    }
    if (toleEastCoords.length >= 2) {
      scene.add(createTexturedRibbon(toleEastCoords, 11.4, texSidewalk, 0.08, 0.032));
      refs.toleAsphaltMesh = createTexturedRibbon(toleEastCoords, 8.8, refs.texToleDoubleYellow, 0.055, 0.06);
      scene.add(refs.toleAsphaltMesh);
    }

    // Jl. Raya Parung Serab (KSU): 7.0 m 2/2-TT smooth asphalt + white centerline & edge lines
    scene.add(createTexturedRibbon(ksuCoords, 9.2, texSidewalk, 0.08, 0.03));
    scene.add(createTexturedRibbon(ksuCoords, 7.0, texKsu2Lane, 0.06, 0.056));

    // Jl. Raden Saleh: 5.5 m narrow 2/2-TT asphalt WITHOUT markings (T-junction!)
    scene.add(createTexturedRibbon(rsCoords, 6.8, texSidewalk, 0.08, 0.028));
    scene.add(createTexturedRibbon(rsCoords, 5.5, texRsNarrow, 0.06, 0.056));

    // Junction Aprons & Yellow Box Junctions (Aligned cleanly with exact OSM tangent!)
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x2f3640, roughness: 0.88 });
    const ybjMat = new THREE.MeshBasicMaterial({ map: makeYellowBoxTexture(), transparent: true, opacity: 0.86 });
    [
      { xy: ksuXY, s: sKsuOnTole, r: 8.4, bw: 9.8, bh: 8.6 },
      { xy: rsXY, s: sRsOnTole, r: 7.4, bw: 8.8, bh: 8.2 },
    ].forEach((jn) => {
      const smp = toleHelper.sampleAtS(jn.s);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(jn.r, jn.r, 0.05, 24), apronMat);
      pad.position.set(smp.pos.x, 0.048, smp.pos.z);
      pad.receiveShadow = true;
      scene.add(pad);

      const ybj = new THREE.Mesh(new THREE.PlaneGeometry(jn.bw, jn.bh), ybjMat);
      ybj.rotation.x = -Math.PI / 2;
      ybj.rotation.z = rot;
      ybj.position.set(smp.pos.x, 0.078, smp.pos.z);
      scene.add(ybj);
    });

    // Zebra Crossings & White Stop Lines strictly aligned perpendicular to each road tangent!
    const zMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    function addZebraAtSample(smp, span, stopSide = 0) {
      const g = new THREE.Group();
      for (let t = -span / 2 + 0.55; t < span / 2; t += 1.15) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.52), zMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(0, 0.08, t);
        g.add(stripe);
      }
      if (stopSide !== 0) {
        // White stop line on Indonesian left-hand entry lane only!
        const stopLine = new THREE.Mesh(new THREE.PlaneGeometry(0.42, span * 0.46), zMat);
        stopLine.rotation.x = -Math.PI / 2;
        stopLine.position.set(stopSide * 2.1, 0.082, stopSide < 0 ? -span * 0.24 : span * 0.24);
        g.add(stopLine);
      }
      g.position.set(smp.pos.x, 0, smp.pos.z);
      g.rotation.y = rotYFromTangent(smp.dir.x, smp.dir.z);
      scene.add(g);
    }

    // KSU zebras (West, East, and South KSU approach — matching Street View Image 15!)
    addZebraAtSample(toleHelper.sampleAtS(sKsuOnTole - 10.5), 8.2, -1);
    addZebraAtSample(toleHelper.sampleAtS(sKsuOnTole + 10.5), 8.2, 1);
    addZebraAtSample(ksuHelper.sampleAtS(ksuHelper.totalLen - 10.5), 6.6, -1);

    // Raden Saleh zebras (West, East, and South Raden Saleh approach)
    addZebraAtSample(toleHelper.sampleAtS(sRsOnTole - 9.5), 8.2, -1);
    addZebraAtSample(toleHelper.sampleAtS(sRsOnTole + 9.5), 8.2, 1);
    addZebraAtSample(rsHelper.sampleAtS(rsHelper.totalLen - 9.2), 5.2, -1);

    // Yogya Depok Pedestrian Zebra Cross (matching Street View!)
    const sYogya = toleHelper.closestS(-34, 8);
    addZebraAtSample(toleHelper.sampleAtS(sYogya), 8.2, 0);

    // 5. EXACT OSM Polygon Buildings (THREE.Shape -> ExtrudeGeometry, ZERO buildings on roads!)
    if (geomData && Array.isArray(geomData.buildings)) {
      const positions = [];
      const normals = [];
      const colors = [];
      const wallPalette = [
        new THREE.Color(0xdce3ec),
        new THREE.Color(0xe7dfd3),
        new THREE.Color(0xd1dce7),
        new THREE.Color(0xdfd8cf),
        new THREE.Color(0xd5dee8),
      ];
      const roofPalette = [
        new THREE.Color(0xa14d3c), // genteng terakota khas Depok
        new THREE.Color(0x64748b), // dak beton abu
        new THREE.Color(0x835542), // coklat genteng
        new THREE.Color(0x4b5c70), // spandek abu gelap
      ];

      const blds = geomData.buildings;
      for (let i = 0; i < blds.length; i++) {
        const b = blds[i];
        if (!b.poly || b.poly.length < 3) continue;
        const shape = new THREE.Shape();
        shape.moveTo(b.poly[0][0], b.poly[0][1]);
        for (let k = 1; k < b.poly.length; k++) {
          shape.lineTo(b.poly[k][0], b.poly[k][1]);
        }
        shape.closePath();

        const h = b.area > 350 ? 9.5 : b.area > 140 ? 6.6 : 4.1 + (i % 3) * 0.6;
        let eg;
        try {
          eg = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 });
        } catch (e) {
          continue;
        }
        // Maps (dx, dy, [0..h]) -> (dx, [0..h], -dy) == pt(dx, dy, height)
        eg.rotateX(-Math.PI / 2);
        eg.computeVertexNormals();
        const nonIdx = eg.index ? eg.toNonIndexed() : eg;
        const pArr = nonIdx.attributes.position.array;
        const nArr = nonIdx.attributes.normal.array;
        const wallCol = wallPalette[i % wallPalette.length];
        const roofCol = roofPalette[(i * 7) % roofPalette.length];

        for (let k = 0; k < pArr.length; k += 3) {
          positions.push(pArr[k], pArr[k + 1], pArr[k + 2]);
          normals.push(nArr[k], nArr[k + 1], nArr[k + 2]);
          const c = nArr[k + 1] > 0.7 ? roofCol : wallCol;
          colors.push(c.r, c.g, c.b);
        }
        eg.dispose();
        if (nonIdx !== eg) nonIdx.dispose();
      }

      if (positions.length > 0) {
        const mergedGeo = new THREE.BufferGeometry();
        mergedGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        mergedGeo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
        mergedGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
        refs.osmBuildingsMesh = new THREE.Mesh(
          mergedGeo,
          new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.05 })
        );
        refs.osmBuildingsMesh.castShadow = true;
        refs.osmBuildingsMesh.receiveShadow = true;
        scene.add(refs.osmBuildingsMesh);
      }
    }

    // 6. REAL Verified Depok Landmarks (Exact Coordinates from Google Maps + Street View + OSM)
    // 6A. Yogya Depok (North of Tole Iskandar at -34, 38)
    const yogyaSmp = toleHelper.sampleAtS(sYogya);
    const yogya = new THREE.Group();
    const yApron = new THREE.Mesh(new THREE.BoxGeometry(44, 0.14, 28), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 }));
    yApron.position.set(0, 0.07, 4);
    const yBody = new THREE.Mesh(new THREE.BoxGeometry(38, 10.5, 22), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 }));
    yBody.position.y = 5.25; yBody.castShadow = true;
    const yGlass = new THREE.Mesh(new THREE.BoxGeometry(32, 3.8, 0.35), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.45 }));
    yGlass.position.set(0, 2.8, 11.1);
    const yFascia = new THREE.Mesh(new THREE.BoxGeometry(39, 2.2, 23), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
    yFascia.position.y = 11.2;
    const ySign = new THREE.Mesh(
      new THREE.BoxGeometry(17, 2.8, 0.5),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#ea580c", "#ffffff", "YOGYA DEPOK", "MALL & SUPERMARKET") })
    );
    ySign.position.set(0, 10.5, 11.8);
    yogya.add(yApron, yBody, yGlass, yFascia, ySign);
    yogya.position.copy(pt(-34, 38, 0));
    yogya.rotation.y = rotYFromTangent(yogyaSmp.dir.x, yogyaSmp.dir.z);
    scene.add(yogya);

    // 6B. Mosta Furniture & Electronics Centre (Directly NORTH of T-junction Simpang Raden Saleh!)
    const rsSmp = toleHelper.sampleAtS(sRsOnTole);
    const mosta = new THREE.Group();
    const moBody = new THREE.Mesh(new THREE.BoxGeometry(38, 9.0, 24), new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.65 }));
    moBody.position.y = 4.5; moBody.castShadow = true;
    const moRoof = new THREE.Mesh(new THREE.BoxGeometry(38.6, 1.2, 24.6), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }));
    moRoof.position.y = 9.5;
    const moSign = new THREE.Mesh(
      new THREE.BoxGeometry(20, 2.6, 0.4),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#1e293b", "#f8fafc", "MOSTA FURNITURE", "KING KOIL • ELECTRONICS") })
    );
    moSign.position.set(0, 7.6, 12.2);
    mosta.add(moBody, moRoof, moSign);
    mosta.position.copy(pt(126.7, 22.0, 0));
    mosta.rotation.y = rotYFromTangent(rsSmp.dir.x, rsSmp.dir.z);
    scene.add(mosta);

    // 6C. Masjid Jami' Baiturrahman (~65m EAST of Simpang Raden Saleh, MAROON dome + 2 minarets!)
    const masjidB = new THREE.Group();
    const mbBase = new THREE.Mesh(new THREE.BoxGeometry(19, 7.0, 18), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 }));
    mbBase.position.y = 3.5; mbBase.castShadow = true;
    const mbDome = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.25, roughness: 0.36 }) // Maroon/terracotta dome per Street View!
    );
    mbDome.position.y = 7.0;
    const mbFin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 2.0, 8), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7 }));
    mbFin.position.y = 13.6;
    for (const mx of [-8.8, 8.8]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 15.5, 10), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
      tw.position.set(mx, 7.75, 7.8);
      const td = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
      td.position.set(mx, 15.5, 7.8);
      masjidB.add(tw, td);
    }
    masjidB.add(mbBase, mbDome, mbFin);
    masjidB.position.copy(pt(192.1, -3.9, 0));
    scene.add(masjidB);

    // 6D. Masjid Jami' Al-Huda (North-West of Simpang KSU, brown tiered limasan roof per Google Maps!)
    const masjidA = new THREE.Group();
    const maBase = new THREE.Mesh(new THREE.BoxGeometry(20, 6.0, 20), new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.65 }));
    maBase.position.y = 3.0; maBase.castShadow = true;
    const maRoof1 = new THREE.Mesh(new THREE.ConeGeometry(14.5, 4.2, 4), new THREE.MeshStandardMaterial({ color: 0x6d3f2c, roughness: 0.75 }));
    maRoof1.position.y = 8.1; maRoof1.rotation.y = Math.PI / 4;
    const maRoof2 = new THREE.Mesh(new THREE.ConeGeometry(8.5, 3.2, 4), new THREE.MeshStandardMaterial({ color: 0x5c3322, roughness: 0.75 }));
    maRoof2.position.y = 11.4; maRoof2.rotation.y = Math.PI / 4;
    masjidA.add(maBase, maRoof1, maRoof2);
    masjidA.position.copy(pt(-278.6, 81.1, 0));
    scene.add(masjidA);

    // 6E. SPBU Pertamina 34-16416 — MOVED TO REAL SOUTH SIDE OF JL. TOLE ISKANDAR (-228.7, -2.6)!
    const sSpbu = toleHelper.closestS(-228.7, 30);
    const spbuSmp = toleHelper.sampleAtS(sSpbu);
    const spbu = new THREE.Group();
    const sPad = new THREE.Mesh(new THREE.BoxGeometry(24, 0.14, 18), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
    sPad.position.y = 0.07;
    const sCanopy = new THREE.Mesh(new THREE.BoxGeometry(19, 1.25, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 }));
    sCanopy.position.y = 5.4; sCanopy.castShadow = true;
    const sSign = new THREE.Mesh(
      new THREE.BoxGeometry(13, 1.1, 0.25),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#dc2626", "#ffffff", "PERTAMINA", "SPBU 34-16416") })
    );
    sSign.position.set(0, 5.4, -6.12);
    sSign.rotation.y = Math.PI; // Facing North toward Jl. Tole Iskandar!
    for (const px of [-5.5, 0, 5.5]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 5.1, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      pil.position.set(px, 2.55, 0);
      const disp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.7), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      disp.position.set(px, 0.8, -1.6);
      spbu.add(pil, disp);
    }
    const sTotem = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 0.55), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
    sTotem.position.set(10.5, 3.1, -7.2);
    spbu.add(sPad, sCanopy, sSign, sTotem);
    spbu.position.copy(pt(-228.7, -2.6, 0));
    spbu.rotation.y = rotYFromTangent(spbuSmp.dir.x, spbuSmp.dir.z);
    scene.add(spbu);

    // 7. Instanced Tropical Trees & LED PJU Streetlights along Real OSM Corridor
    const treePositions = [];
    const pjuPositions = [];
    for (let s = 35; s < toleHelper.totalLen - 35; s += 36) {
      const smp = toleHelper.sampleAtS(s);
      const leftVec = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x); // North side of EB
      // Skip right inside junctions
      const nearKsu = Math.abs(s - sKsuOnTole) < 20;
      const nearRs = Math.abs(s - sRsOnTole) < 18;
      for (const side of [-1, 1]) {
        const p = smp.pos.clone().addScaledVector(leftVec, side * 6.4);
        pjuPositions.push({ pos: p, inward: leftVec.clone().multiplyScalar(-side) });
      }
      if (!nearKsu && !nearRs && Math.abs(s - sYogya) > 22) {
        const tp = smp.pos.clone().addScaledVector(leftVec, -8.5);
        treePositions.push({ pos: tp, scale: 0.82 + ((Math.round(s) * 7) & 5) * 0.06 });
      }
    }

    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 2.8, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 });
    const canopyGeo = new THREE.IcosahedronGeometry(2.1, 1);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x227a3d, roughness: 0.85 });
    const canopyTopGeo = new THREE.IcosahedronGeometry(1.5, 1);
    const canopyTopMat = new THREE.MeshStandardMaterial({ color: 0x35964e, roughness: 0.82 });

    const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const instCanopy = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    const instCanopyTop = new THREE.InstancedMesh(canopyTopGeo, canopyTopMat, treePositions.length);
    const dummy = new THREE.Object3D();

    treePositions.forEach((tp, i) => {
      const sc = tp.scale;
      dummy.position.set(tp.pos.x, 1.4 * sc, tp.pos.z);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.updateMatrix();
      instTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tp.pos.x, 3.8 * sc, tp.pos.z);
      dummy.scale.set(sc * 1.05, sc * 0.82, sc * 1.05);
      dummy.updateMatrix();
      instCanopy.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tp.pos.x + 0.4, 5.0 * sc, tp.pos.z - 0.3);
      dummy.scale.set(sc * 0.85, sc * 0.78, sc * 0.85);
      dummy.updateMatrix();
      instCanopyTop.setMatrixAt(i, dummy.matrix);
    });
    scene.add(instTrunks, instCanopy, instCanopyTop);

    const pjuPoleGeo = new THREE.CylinderGeometry(0.1, 0.15, 6.4, 7);
    const pjuPoleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55, roughness: 0.4 });
    const pjuLampGeo = new THREE.BoxGeometry(0.7, 0.16, 0.34);
    refs.pjuLampMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfacc15, emissiveIntensity: 0.12 });

    const instPjuPole = new THREE.InstancedMesh(pjuPoleGeo, pjuPoleMat, pjuPositions.length);
    const instPjuLamp = new THREE.InstancedMesh(pjuLampGeo, refs.pjuLampMat, pjuPositions.length);
    pjuPositions.forEach((pp, i) => {
      dummy.position.set(pp.pos.x, 3.2, pp.pos.z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      instPjuPole.setMatrixAt(i, dummy.matrix);

      const lp = pp.pos.clone().addScaledVector(pp.inward, 1.0);
      dummy.position.set(lp.x, 6.35, lp.z);
      dummy.updateMatrix();
      instPjuLamp.setMatrixAt(i, dummy.matrix);
    });
    scene.add(instPjuPole, instPjuLamp);

    // 8. Dynamic Scenario Groups (Alt 1 / Alt 2 / Alt 3)
    scene.add(refs.laybyGroup, refs.islandsGroup, refs.wideningGroup, refs.signalGroup, refs.heatmapGroup, refs.vehicleGroup);

    // 8A. 2 Bus Lay-by Shelters (Raden Saleh II near -85 & near +52) — Properly Aligned!
    const bayMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.78 });
    const bayBorderMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    [toleHelper.closestS(-82, 10), toleHelper.closestS(52, 4)].forEach((bs) => {
      const smp = toleHelper.sampleAtS(bs);
      const leftVec = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);

      const bayPos = smp.pos.clone().addScaledVector(leftVec, 5.8);
      const g = new THREE.Group();
      const bay = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 2.8), bayMat);
      bay.position.y = 0.06;
      const border = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.09, 0.18), bayBorderMat);
      border.position.set(0, 0.065, 1.4);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 2.5), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
      roof.position.set(0, 2.95, -0.9);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.2, 2.54), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
      stripe.position.set(0, 2.75, -0.9);
      const back = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.4, 0.14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }));
      back.position.set(0, 1.45, -1.9);
      g.add(bay, border, roof, stripe, back);
      g.position.set(bayPos.x, 0, bayPos.z);
      g.rotation.y = rot;
      refs.laybyGroup.add(g);
    });

    // 8B. Slim Aligned Teardrop Channelization Islands (Alt 2 & Alt 3 — ZERO vehicle clipping!)
    const islKerbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
    const islTurfMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.85 });
    const islBolMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const islOuterGeo = createTeardropIsland(16, 0.82, 0.22);
    const islInnerGeo = createTeardropIsland(14.6, 0.46, 0.28);
    [sKsuOnTole - 26, sKsuOnTole + 26, sRsOnTole - 25, sRsOnTole + 25].forEach((is) => {
      const smp = toleHelper.sampleAtS(is);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(islOuterGeo, islKerbMat), new THREE.Mesh(islInnerGeo, islTurfMat));
      for (const bx of [-7.1, 7.1]) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.72, 8), islBolMat);
        bol.position.set(bx, 0.45, 0);
        g.add(bol);
      }
      g.position.set(smp.pos.x, 0.05, smp.pos.z);
      g.rotation.y = rotYFromTangent(smp.dir.x, smp.dir.z); // EXACT road alignment!
      refs.islandsGroup.add(g);
    });

    // 8C. Alt 3 Widening Pockets at KSU & Raden Saleh
    const wideMat = new THREE.MeshStandardMaterial({ color: 0x2b323d, roughness: 0.88 });
    [sKsuOnTole, sRsOnTole].forEach((ws) => {
      const smp = toleHelper.sampleAtS(ws);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(58, 0.07, 13.5), wideMat);
      apron.position.set(smp.pos.x, 0.044, smp.pos.z);
      apron.rotation.y = rotYFromTangent(smp.dir.x, smp.dir.z);
      refs.wideningGroup.add(apron);
    });

    // 8D. 6 DRIVER-FACING APILL GANTRIES (Bulbs face directly into oncoming vehicles!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 });
    const houseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    function createDriverFacingGantry(stopPos, travelDir, roadHalfW) {
      // Indonesian left-hand sidewalk of approaching driver: leftVec = (dir.z, 0, -dir.x)
      const leftVec = new THREE.Vector3(travelDir.z, 0, -travelDir.x).normalize();
      const gantryPos = stopPos.clone().addScaledVector(travelDir, 2.2).addScaledVector(leftVec, roadHalfW + 1.05);

      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 5.8, 8), poleMat);
      post.position.y = 2.9;
      g.add(post);

      // Local +Z faces -travelDir (directly toward oncoming driver!)
      // So local +X points toward the driver's RIGHT (out over the road lane!)
      const armLen = Math.min(4.0, roadHalfW + 0.9);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.2, 0.2), poleMat);
      arm.position.set(armLen * 0.5, 5.55, 0);
      g.add(arm);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.9, 0.52), houseMat);
      housing.position.set(armLen - 0.35, 4.85, 0);
      g.add(housing);

      const cols = [0xef4444, 0xf59e0b, 0x22c55e];
      const bulbs = [];
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshBasicMaterial({ color: cols[i] }));
        b.position.set(armLen - 0.35, 5.42 - i * 0.56, 0.28); // +Z face -> straight at oncoming driver!
        g.add(b);
        bulbs.push(b);
      }

      // Pedestrian signal on pole
      const pedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.32), houseMat);
      pedBox.position.set(0, 2.5, 0.22);
      const pedBulb = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.42), pedMat);
      pedBulb.position.set(0, 2.5, 0.39);
      g.add(pedBox, pedBulb);
      refs.pedSignalMats.push(pedMat);

      g.position.set(gantryPos.x, 0, gantryPos.z);
      // Orient local +Z toward oncoming traffic (-travelDir)!
      g.lookAt(gantryPos.clone().sub(travelDir));
      refs.signalGroup.add(g);
      return bulbs;
    }

    // Simpang KSU: 2 Major gantries (EB + WB) + 1 Minor gantry (Jl. KSU South -> North)
    const ksuEbSmp = toleHelper.sampleAtS(sKsuOnTole - 11.5);
    const ksuWbSmp = toleHelper.sampleAtS(sKsuOnTole + 11.5);
    const ksuMinSmp = ksuHelper.sampleAtS(ksuHelper.totalLen - 11.5);
    refs.signalBulbs.ksuMain.push(
      createDriverFacingGantry(ksuEbSmp.pos, ksuEbSmp.dir, 4.5),
      createDriverFacingGantry(ksuWbSmp.pos, ksuWbSmp.dir.clone().negate(), 4.5)
    );
    refs.signalBulbs.ksuMinor.push(
      createDriverFacingGantry(ksuMinSmp.pos, ksuMinSmp.dir, 3.6)
    );

    // Simpang Raden Saleh (Simpang 3): 2 Major gantries (EB + WB) + 1 Minor gantry (Jl. Raden Saleh South -> North)
    const rsEbSmp = toleHelper.sampleAtS(sRsOnTole - 10.5);
    const rsWbSmp = toleHelper.sampleAtS(sRsOnTole + 10.5);
    const rsMinSmp = rsHelper.sampleAtS(rsHelper.totalLen - 10.2);
    refs.signalBulbs.rsMain.push(
      createDriverFacingGantry(rsEbSmp.pos, rsEbSmp.dir, 4.5),
      createDriverFacingGantry(rsWbSmp.pos, rsWbSmp.dir.clone().negate(), 4.5)
    );
    refs.signalBulbs.rsMinor.push(
      createDriverFacingGantry(rsMinSmp.pos, rsMinSmp.dir, 2.9)
    );

    // 8E. Queue Heatmap Indicators
    const hmGeo = new THREE.PlaneGeometry(76, 9.2);
    const ksuHmSmp = toleHelper.sampleAtS(sKsuOnTole - 44);
    const hmKsu = new THREE.Mesh(hmGeo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.32, side: THREE.DoubleSide }));
    hmKsu.rotation.x = -Math.PI / 2;
    hmKsu.rotation.z = rotYFromTangent(ksuHmSmp.dir.x, ksuHmSmp.dir.z);
    hmKsu.position.set(ksuHmSmp.pos.x, 0.11, ksuHmSmp.pos.z);

    const rsHmSmp = toleHelper.sampleAtS(sRsOnTole - 44);
    const hmRs = new THREE.Mesh(hmGeo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.32, side: THREE.DoubleSide }));
    hmRs.rotation.x = -Math.PI / 2;
    hmRs.rotation.z = rotYFromTangent(rsHmSmp.dir.x, rsHmSmp.dir.z);
    hmRs.position.set(rsHmSmp.pos.x, 0.11, rsHmSmp.pos.z);
    refs.heatmapGroup.add(hmKsu, hmRs);
    refs.heatmapGroup.userData = { hmKsu, hmRs };

    // 9. 2-Layer Real Google Maps Toponymy (tier: "main" vs "detail", kind: "landmark" vs "road")
    refs.labelAnchors = [
      // MAIN LAYER (Clean essential landmarks & primary road names)
      { text: "Simpang KSU (Titik 2)", pos: pt(ksuXY[0], ksuXY[1], 9.5), tier: "main", kind: "landmark" },
      { text: "Simpang Raden Saleh (Titik 1)", pos: pt(rsXY[0], rsXY[1], 9.5), tier: "main", kind: "landmark" },
      { text: "Yogya Depok", pos: pt(-34, 38, 15.5), tier: "main", kind: "landmark" },
      { text: "Mosta Furniture", pos: pt(126.7, 22.0, 13.5), tier: "main", kind: "landmark" },
      { text: "Masjid Jami' Baiturrahman", pos: pt(192.1, -3.9, 16.5), tier: "main", kind: "landmark" },
      { text: "Masjid Jami' Al-Huda", pos: pt(-278.6, 81.1, 14.5), tier: "main", kind: "landmark" },
      { text: "SPBU Pertamina 34-16416", pos: pt(-228.7, -2.6, 9.0), tier: "main", kind: "landmark" },
      { text: "Sungai Sugutamu", pos: pt(432, -165, 5.0), tier: "main", kind: "landmark" },
      { text: "Jl. Tole Iskandar", pos: pt(12, 6, 3.0), tier: "main", kind: "road" },
      { text: "Jl. Raya Parung Serab (KSU)", pos: pt(-225, -85, 3.0), tier: "main", kind: "road" },
      { text: "Jl. Raden Saleh", pos: pt(115, -135, 3.0), tier: "main", kind: "road" },
      { text: "Jl. Griya Depok Asri", pos: pt(-208, 66, 3.0), tier: "main", kind: "road" },
      { text: "Jl. Gema Pesona Estate", pos: pt(-28, -68, 3.0), tier: "main", kind: "road" },

      // DETAIL LAYER (Optional checkbox: alleys, stops & key local commercial spots)
      { text: "Halte Raden Saleh II", pos: pt(-82, 19, 4.8), tier: "detail", kind: "landmark" },
      { text: "Halte Raden Saleh I", pos: pt(52, 13, 4.8), tier: "detail", kind: "landmark" },
      { text: "Gg. Setia II", pos: pt(72, -45, 2.6), tier: "detail", kind: "road" },
      { text: "Griya Asri Timur", pos: pt(89, 55, 2.6), tier: "detail", kind: "road" },
      { text: "Jl. Haji Bontong", pos: pt(200, -68, 2.6), tier: "detail", kind: "road" },
      { text: "Jl. Kp. Cikumpa", pos: pt(278, 52, 2.6), tier: "detail", kind: "road" },
      { text: "Mbun Brownies Depok", pos: pt(42, 22, 6.0), tier: "detail", kind: "landmark" },
      { text: "FamilyMart", pos: pt(-8, -16, 6.0), tier: "detail", kind: "landmark" },
      { text: "Warteg Nasional Bahari", pos: pt(112, -26, 6.0), tier: "detail", kind: "landmark" },
      { text: "Erablue Electronics", pos: pt(-152, -4, 6.0), tier: "detail", kind: "landmark" },
    ];

    return refs;
  }

  function applySceneLighting(mode, scene, lights, worldRefs) {
    const { sunLight, hemiLight, ambientLight } = lights;
    if (mode === "day") {
      scene.background = new THREE.Color(0xc2dcf2);
      scene.fog = new THREE.FogExp2(0xc2dcf2, 0.00068);
      sunLight.color.setHex(0xfffaf0);
      sunLight.intensity = 0.92;
      sunLight.position.set(160, 240, 120);
      hemiLight.color.setHex(0xe8f4fd);
      hemiLight.groundColor.setHex(0x5b7060);
      hemiLight.intensity = 0.58;
      ambientLight.intensity = 0.26;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0xadc2a8);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 0.1;
    } else if (mode === "sunset") {
      scene.background = new THREE.Color(0x3a2d4c);
      scene.fog = new THREE.FogExp2(0x3a2d4c, 0.00088);
      sunLight.color.setHex(0xfb923c);
      sunLight.intensity = 0.95;
      sunLight.position.set(-220, 72, 130);
      hemiLight.color.setHex(0xfdba74);
      hemiLight.groundColor.setHex(0x1e293b);
      hemiLight.intensity = 0.52;
      ambientLight.intensity = 0.28;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0x4b554c);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 0.95;
    } else {
      scene.background = new THREE.Color(0x0b1324);
      scene.fog = new THREE.FogExp2(0x0b1324, 0.00095);
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.45;
      sunLight.position.set(60, 180, 90);
      hemiLight.color.setHex(0x334155);
      hemiLight.groundColor.setHex(0x0f172a);
      hemiLight.intensity = 0.42;
      ambientLight.intensity = 0.3;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0x1a2634);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 1.9;
    }
  }

  function updateRoadMarkingStyle(worldRefs, scenario) {
    if (!worldRefs.toleAsphaltMesh) return;
    const useDoubleYellow = scenario === "alt2" || scenario === "alt3";
    const targetTex = useDoubleYellow ? worldRefs.texToleDoubleYellow : worldRefs.texToleSingleWhite;
    if (worldRefs.toleAsphaltMesh.material.map !== targetTex) {
      worldRefs.toleAsphaltMesh.material.map = targetTex;
      worldRefs.toleAsphaltMesh.material.needsUpdate = true;
    }
  }

  window.SIM3D.World = {
    pt,
    rotYFromTangent,
    buildWorld,
    applySceneLighting,
    updateRoadMarkingStyle,
  };
})();
