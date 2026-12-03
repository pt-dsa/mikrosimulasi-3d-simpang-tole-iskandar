/* ==========================================================================
   js/scene-world.js — KAJIAN_2 v4.1 (Simpang Jl. Tole Iskandar - KSU - Raden Saleh)
   - Citra Satelit 1:1 UTM EPSG:32748 (Esri World Imagery Z19) + toggleable
   - Poligon Aspal Hotmix Seragam (Preservasi AC-BC/AC-WC Nov-Des 2026) / Jalan Lokal / Sungai Sugutamu
   - Ekstrusi Bangunan OSM Ear-Clipping (THREE.ShapeUtils.triangulateShape, MainRoadOverlaps=0)
   - Landmark Terverifikasi Google Maps & Street View (Jan 2024 + Audit Des 2026):
     Yogya Depok (fasad vertikal warna-warni + kanopi hijau), Gerbang Jl. Gema Pesona Estate
     (bermedian + pergola hitam + gazebo kubah marun), Mosta Furniture, Masjid Jami' Baiturrahman
     (kubah bawang terakota-marun berpita emas + 1 menara persegi bertingkat di sisi barat),
     Masjid Jami' Al-Huda (menara ramping putih-krem kubah perak), SPBU Pertamina 34-16416
     (sisi selatan, kanopi merah-putih + totem + booth ATM), & Jembatan Sungai Sugutamu
   - Pemisahan Perlengkapan Jalan PM 13/2014 per Skenario:
     Alt 0 (Eksisting): Warning Light Yogya + Rambu Peringatan dasar (tanpa APILL/zebra simpang)
     Alt 1 (MRLL): + Rambu Larangan Parkir 25 m + Papan RPPJ Hijau + 2 Teluk Halte Biskita
     Alt 2/3 (Rekomendasi): + APILL Green Wave + RHK Motor + YBJ + 7 Zebra/Tactile + Pelican Yogya
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  function pt(dx, dy, y = 0) {
    return new THREE.Vector3(dx, y, -dy);
  }

  function rotYFromTangent(dirX, dirZ) {
    return Math.atan2(-dirZ, dirX);
  }

  /* ------------------------------------------------------------------------
     Procedural Seamless Textures (Hotmix Asphalt, YBJ, RHK, Signage)
     ------------------------------------------------------------------------ */
  function makeAsphaltSeamlessTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 512;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = "#2e353f";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 37 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
      ctx.fillRect(x, y, 2, 2);
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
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

  function makeRhkRedTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = "#b91c1c";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 32px Calibri, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("RHK MOTOR", 128, 64);
    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    return tex;
  }

  function makeYogyaStripedFacadeTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    const cols = ["#ea580c", "#facc15", "#16a34a", "#e2e8f0", "#f97316", "#22c55e", "#cbd5e1", "#eab308"];
    const sw = 16;
    for (let x = 0; x < 512; x += sw) {
      ctx.fillStyle = cols[(x / sw) % cols.length];
      ctx.fillRect(x, 0, sw, 128);
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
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
    ctx.font = "900 40px Calibri, Segoe UI, sans-serif";
    ctx.fillText(title, 256, subtitle ? 46 : 64);
    if (subtitle) {
      ctx.font = "700 22px Calibri, Segoe UI, sans-serif";
      ctx.fillText(subtitle, 256, 92);
    }
    return new THREE.CanvasTexture(cvs);
  }

  /* ------------------------------------------------------------------------
     Geometry Helpers (Polyline Sampler, Seamless Polygon Mesh, Ribbon & Lines)
     ------------------------------------------------------------------------ */
  function buildPolylineHelper(coords2D) {
    const pts = coords2D.map(([dx, dy]) => pt(dx, dy, 0.08));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.35);
    const approx = Math.max(1, curve.getLength());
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
        const p = sampleAtS(s).pos;
        const d = Math.hypot(p.x - target.x, p.z - target.z);
        if (d < bestD) { bestD = d; bestS = s; }
      }
      return bestS;
    }

    return { samples, cum, totalLen, sampleAtS, closestS };
  }

  function createUnifiedPolygonMesh(polyDict, yHeight, mat, uvScale = 0.06) {
    if (!polyDict || !polyDict.ext || polyDict.ext.length < 3) return null;
    const shape = new THREE.Shape();
    polyDict.ext.forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();

    (polyDict.holes || []).forEach((hPts) => {
      if (hPts.length >= 3) {
        const path = new THREE.Path();
        hPts.forEach(([x, y], i) => {
          if (i === 0) path.moveTo(x, y);
          else path.lineTo(x, y);
        });
        path.closePath();
        shape.holes.push(path);
      }
    });

    const geo = new THREE.ShapeGeometry(shape, 1);
    const posAttr = geo.attributes.position;
    const uvs = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvs[i * 2] = posAttr.getX(i) * uvScale;
      uvs[i * 2 + 1] = posAttr.getY(i) * uvScale;
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.rotateX(-Math.PI / 2);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yHeight;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createSolidRibbon(coords2D, width, y, mat) {
    if (!coords2D || coords2D.length < 2) return null;
    const rawPts = coords2D.map(([dx, dy]) => pt(dx, dy, y));
    const pts = [rawPts[0]];
    for (let i = 1; i < rawPts.length; i++) {
      if (rawPts[i].distanceTo(pts[pts.length - 1]) > 0.18) pts.push(rawPts[i]);
    }
    if (pts.length < 2) return null;

    const pos = [];
    const idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(pts.length - 1, i + 1)];
      const d = new THREE.Vector3().subVectors(p1, p0);
      d.y = 0;
      if (d.lengthSq() < 1e-6) d.set(1, 0, 0);
      else d.normalize();
      const perp = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(width * 0.5);
      const l = pts[i].clone().add(perp);
      const r = pts[i].clone().sub(perp);
      pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function addSolidLineAlongHelper(group, helper, sStart, sEnd, lateralLeft, width, y, mat) {
    const coords = [];
    for (let s = sStart; s <= sEnd; s += 4.2) {
      const smp = helper.sampleAtS(s);
      const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const p = smp.pos.clone().addScaledVector(leftV, lateralLeft);
      coords.push([p.x, -p.z]);
    }
    const last = helper.sampleAtS(sEnd);
    const lLast = new THREE.Vector3(last.dir.z, 0, -last.dir.x);
    const pLast = last.pos.clone().addScaledVector(lLast, lateralLeft);
    coords.push([pLast.x, -pLast.z]);
    const mesh = createSolidRibbon(coords, width, y, mat);
    if (mesh) group.add(mesh);
  }

  function addDashedLineAlongHelper(group, helper, sStart, sEnd, lateralLeft, dashLen, gapLen, width, y, mat) {
    for (let s = sStart; s < sEnd - dashLen * 0.5; s += dashLen + gapLen) {
      const smp = helper.sampleAtS(s + dashLen * 0.5);
      const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const p = smp.pos.clone().addScaledVector(leftV, lateralLeft);
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(dashLen, width), mat);
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = rotYFromTangent(smp.dir.x, smp.dir.z);
      seg.position.set(p.x, y, p.z);
      group.add(seg);
    }
  }

  function createTeardropIsland(length, width, height = 0.22) {
    const shape = new THREE.Shape();
    const r = width * 0.5;
    const half = Math.max(0.5, length * 0.5 - r);
    shape.absarc(-half, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.lineTo(half, -r);
    shape.absarc(half, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  /* ------------------------------------------------------------------------
     Build Complete 1:1 Google Maps Satellite + OSM 3D Corridor (Alt 0-3)
     ------------------------------------------------------------------------ */
  function buildWorld(scene, geomData) {
    const ksuXY = geomData?.titik_2_ksu || [-130.1, 12.6];
    const rsXY = geomData?.titik_1_raden_saleh || [126.7, -13.0];
    const yogyaPelicanXY = geomData?.yogya_pelican_xy || [-32.0, 7.8];
    const satExtent = Number(geomData?.satellite_extent_m || 520.0);

    const toleCoords = geomData?.main_roads?.tole_iskandar || [[-420, 40], ksuXY, rsXY, [420, -180]];
    const ksuCoords = geomData?.main_roads?.ksu_parung_serab || [[-360, -210], ksuXY];
    const rsCoords = geomData?.main_roads?.raden_saleh || [[95, -360], rsXY];

    const toleHelper = buildPolylineHelper(toleCoords);
    const ksuHelper = buildPolylineHelper(ksuCoords);
    const rsHelper = buildPolylineHelper(rsCoords);
    const sKsuOnTole = toleHelper.closestS(ksuXY[0], ksuXY[1]);
    const sRsOnTole = toleHelper.closestS(rsXY[0], rsXY[1]);
    const sYogyaOnTole = toleHelper.closestS(yogyaPelicanXY[0], yogyaPelicanXY[1]);

    const refs = {
      ksuXY,
      rsXY,
      yogyaPelicanXY,
      toleHelper,
      ksuHelper,
      rsHelper,
      sKsuOnTole,
      sRsOnTole,
      sYogyaOnTole,
      groundMat: null,
      satelliteMesh: null,
      gridHelper: null,
      localRoadGroup: new THREE.Group(),
      osmBuildingsMesh: null,
      centerSingleGroup: new THREE.Group(),
      centerDoubleYellowGroup: new THREE.Group(),
      ybjRhkGroup: new THREE.Group(),
      noParkingGroup: new THREE.Group(),
      existingSignsGroup: new THREE.Group(),
      mrllSignsGroup: new THREE.Group(),
      alt2CrossingInfraGroup: new THREE.Group(),
      islandsGroup: new THREE.Group(),
      laybyGroup: new THREE.Group(),
      wideningGroup: new THREE.Group(),
      signalGroup: new THREE.Group(),
      pelicanGroup: new THREE.Group(),
      warningFlashMat: null,
      heatmapGroup: new THREE.Group(),
      vehicleGroup: new THREE.Group(),
      pedestrianGroup: new THREE.Group(),
      pjuLampMat: null,
      signalBulbs: { ksuMain: [], ksuMinor: [], rsMain: [], rsMinor: [], pelican: [] },
      pedSignalMats: [],
      pedSignalByZebra: {},
      zebraMeta: [],
      labelAnchors: [],
    };

    // 1. Base Ground + 1:1 Orthorectified Esri Satellite Basemap (EPSG:32748)
    refs.groundMat = new THREE.MeshStandardMaterial({ color: 0xa2b69c, roughness: 0.98 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1320, 1280), refs.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const satLoader = new THREE.TextureLoader();
    const satTex = satLoader.load("./assets/satellite_basemap_500m.jpg");
    satTex.anisotropy = 8;
    const satMat = new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0.0 });
    refs.satelliteMesh = new THREE.Mesh(new THREE.PlaneGeometry(satExtent * 2, satExtent * 2), satMat);
    refs.satelliteMesh.rotation.x = -Math.PI / 2;
    refs.satelliteMesh.position.y = 0.015;
    refs.satelliteMesh.receiveShadow = true;
    scene.add(refs.satelliteMesh);

    refs.gridHelper = new THREE.GridHelper(1120, 56, 0x8ea6be, 0xb2c5d8);
    refs.gridHelper.position.y = 0.018;
    refs.gridHelper.material.transparent = true;
    refs.gridHelper.material.opacity = 0.16;
    refs.gridHelper.visible = false;
    scene.add(refs.gridHelper);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(498.0, 500.5, 128),
      new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.026;
    scene.add(ring);

    // 2. Sungai Sugutamu (Seamless Shapely unary_union polygons — ZERO carpet-fold spikes!)
    const riverMat = new THREE.MeshStandardMaterial({ color: 0x1b6f8c, roughness: 0.28, metalness: 0.22, side: THREE.DoubleSide });
    if (Array.isArray(geomData?.river_sugutamu_polygons) && geomData.river_sugutamu_polygons.length > 0) {
      geomData.river_sugutamu_polygons.forEach((pDict) => {
        const rm = createUnifiedPolygonMesh(pDict, 0.025, riverMat, 0.04);
        if (rm) scene.add(rm);
      });
    }

    // 3. Local OSM Roads (Seamless Shapely polygons — shown cleanly when Satellite OFF!)
    const localRoadMat = new THREE.MeshStandardMaterial({ color: 0x47515e, roughness: 0.92, side: THREE.DoubleSide });
    if (Array.isArray(geomData?.local_road_polygons) && geomData.local_road_polygons.length > 0) {
      geomData.local_road_polygons.forEach((pDict) => {
        const lm = createUnifiedPolygonMesh(pDict, 0.032, localRoadMat, 0.05);
        if (lm) refs.localRoadGroup.add(lm);
      });
    }
    refs.localRoadGroup.visible = false;
    scene.add(refs.localRoadGroup);

    // 4. SEAMLESS UNIFIED 2/2-TT HOTMIX ASPHALT SURFACE (Preservasi Hotmix AC-BC/AC-WC Nov-Des 2026!)
    // Seluruh Jl. Tole Iskandar (termasuk barat KSU hasil preservasi 2026), Jl. KSU, & Jl. Raden Saleh
    // menggunakan permukaan aspal gelap realistis (TIDAK ada ruas berwarna putih menyilaukan).
    const texAsphalt = makeAsphaltSeamlessTexture();
    const unifiedAsphaltMat = new THREE.MeshStandardMaterial({
      map: texAsphalt, roughness: 0.90, metalness: 0.03, side: THREE.DoubleSide,
    });
    (geomData?.unified_road_polygons || []).forEach((pDict) => {
      const m = createUnifiedPolygonMesh(pDict, 0.058, unifiedAsphaltMat, 0.07);
      if (m) scene.add(m);
    });

    // Crisp Road Markings (White edge lines + Alt 0/1 faded/single white vs Alt 2/3 Double Yellow!)
    const markWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide });
    const markYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    const markRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });

    // Edge lines along Jl. Tole Iskandar (skipping junction openings)
    const addEdgePair = (s0, s1) => {
      if (s1 <= s0 + 4) return;
      addSolidLineAlongHelper(scene, toleHelper, s0, s1, 4.05, 0.16, 0.072, markWhiteMat);
      addSolidLineAlongHelper(scene, toleHelper, s0, s1, -4.05, 0.16, 0.072, markWhiteMat);
    };
    addEdgePair(4, sKsuOnTole - 14);
    addEdgePair(sKsuOnTole + 14, sRsOnTole - 13);
    addEdgePair(sRsOnTole + 13, toleHelper.totalLen - 4);

    // Centerline Alt 0/1: dashed white (matching worn/simple 2/2-TT)
    addDashedLineAlongHelper(refs.centerSingleGroup, toleHelper, 6, sKsuOnTole - 14, 0, 3.5, 4.5, 0.15, 0.073, markWhiteMat);
    addDashedLineAlongHelper(refs.centerSingleGroup, toleHelper, sKsuOnTole + 14, sRsOnTole - 13, 0, 3.5, 4.5, 0.15, 0.073, markWhiteMat);
    addDashedLineAlongHelper(refs.centerSingleGroup, toleHelper, sRsOnTole + 13, toleHelper.totalLen - 6, 0, 3.5, 4.5, 0.15, 0.073, markWhiteMat);
    scene.add(refs.centerSingleGroup);

    // Centerline Alt 2/3: solid double yellow lines (PM 34/2014 anti-overtake on 2/2-TT corridor!)
    for (const seg of [[6, sKsuOnTole - 14], [sKsuOnTole + 14, sRsOnTole - 13], [sRsOnTole + 13, toleHelper.totalLen - 6]]) {
      addSolidLineAlongHelper(refs.centerDoubleYellowGroup, toleHelper, seg[0], seg[1], 0.14, 0.14, 0.074, markYellowMat);
      addSolidLineAlongHelper(refs.centerDoubleYellowGroup, toleHelper, seg[0], seg[1], -0.14, 0.14, 0.074, markYellowMat);
    }
    // KSU centerline
    addSolidLineAlongHelper(refs.centerDoubleYellowGroup, ksuHelper, 8, ksuHelper.totalLen - 14, 0, 0.15, 0.073, markYellowMat);
    scene.add(refs.centerDoubleYellowGroup);

    // Alt 1/2/3 No-Parking 25 m Red-Yellow Curb Lines approaching Simpang KSU & Simpang Raden Saleh
    for (const [sA, sB] of [
      [sKsuOnTole - 42, sKsuOnTole - 14], [sKsuOnTole + 14, sKsuOnTole + 42],
      [sRsOnTole - 40, sRsOnTole - 13], [sRsOnTole + 13, sRsOnTole + 40],
    ]) {
      addDashedLineAlongHelper(refs.noParkingGroup, toleHelper, sA, sB, 4.25, 2.0, 2.0, 0.24, 0.076, markRedMat);
      addDashedLineAlongHelper(refs.noParkingGroup, toleHelper, sA, sB, -4.25, 2.0, 2.0, 0.24, 0.076, markRedMat);
    }
    scene.add(refs.noParkingGroup);

    // 4B. Yellow Box Junctions (YBJ) + Red RHK Motor Boxes (Alt 2 & Alt 3!)
    const ybjMat = new THREE.MeshBasicMaterial({ map: makeYellowBoxTexture(), transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    const rhkMat = new THREE.MeshBasicMaterial({ map: makeRhkRedTexture(), transparent: true, opacity: 0.92, side: THREE.DoubleSide });

    [
      { s: sKsuOnTole, bw: 10.2, bh: 8.4 },
      { s: sRsOnTole, bw: 9.2, bh: 8.2 },
    ].forEach((jn) => {
      const smp = toleHelper.sampleAtS(jn.s);
      const ybj = new THREE.Mesh(new THREE.PlaneGeometry(jn.bw, jn.bh), ybjMat);
      ybj.rotation.x = -Math.PI / 2;
      ybj.rotation.z = rotYFromTangent(smp.dir.x, smp.dir.z);
      ybj.position.set(smp.pos.x, 0.076, smp.pos.z);
      refs.ybjRhkGroup.add(ybj);
    });

    // Precision Red RHK Motor Boxes behind stop lines on Indonesian LEFT-HAND approach lanes!
    function addRhkBox(helper, sCenter, latLeft, lenM, widthM, reverseHeading = false) {
      const smp = helper.sampleAtS(sCenter);
      const dir = reverseHeading ? smp.dir.clone().negate() : smp.dir.clone();
      const leftV = new THREE.Vector3(dir.z, 0, -dir.x);
      const p = smp.pos.clone().addScaledVector(leftV, latLeft);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(lenM, widthM), rhkMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = rotYFromTangent(dir.x, dir.z);
      mesh.position.set(p.x, 0.077, p.z);
      refs.ybjRhkGroup.add(mesh);
    }
    // KSU EB, KSU WB, KSU South Minor
    addRhkBox(toleHelper, sKsuOnTole - 15.8, 2.15, 4.2, 3.6, false);
    addRhkBox(toleHelper, sKsuOnTole + 15.8, 2.15, 4.2, 3.6, true);
    addRhkBox(ksuHelper, ksuHelper.totalLen - 15.6, 1.7, 3.8, 3.0, false);
    // Raden Saleh EB, Raden Saleh WB, Raden Saleh South Minor
    addRhkBox(toleHelper, sRsOnTole - 15.0, 2.15, 4.2, 3.6, false);
    addRhkBox(toleHelper, sRsOnTole + 15.0, 2.15, 4.2, 3.6, true);
    addRhkBox(rsHelper, rsHelper.totalLen - 14.5, 1.35, 3.4, 2.4, false);
    scene.add(refs.ybjRhkGroup);

    // 4C. Verified Pedestrian Crossings + Raised Concrete Sidewalk Waiting Pads + Tactile Paving!
    // PENTING (Validasi Street View Jan 2024 & Kondisi Terkini 2026):
    // - Pada Alt 0 (Eksisting) & Alt 1 (MRLL): TIDAK ADA lampu sinyal pejalan kaki & zebra cross di Simpang KSU/RS;
    //   di depan Yogya Depok hanya ada 1 tiang Warning Light kuning berkedip eksisting di tepi utara!
    // - Pada Alt 2 (Rekomendasi) & Alt 3: seluruh 7 zebra cross + pad trotoar tactile + lampu sinyal pejalan kaki AKTIF!
    const zMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
    const sidewalkPadMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 });
    const tactileMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
    const pedPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
    const pedHeadMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    refs.warningFlashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    // Existing Street View 2-aspect yellow flashing warning light pole on North curb in front of Yogya Depok (ALWAYS visible!)
    {
      const yPoleSmp = toleHelper.sampleAtS(sYogyaOnTole + 3.0);
      const northV = new THREE.Vector3(yPoleSmp.dir.z, 0, -yPoleSmp.dir.x);
      const warnPos = yPoleSmp.pos.clone().addScaledVector(northV, 5.2);
      const wGrp = new THREE.Group();
      const wPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 4.2, 8), pedPoleMat);
      wPost.position.y = 2.1;
      const wBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.32), pedHeadMat);
      wBox.position.set(0, 3.85, 0);
      const wL1 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), refs.warningFlashMat);
      wL1.position.set(0.18, 4.02, 0);
      const wL2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), refs.warningFlashMat);
      wL2.position.set(-0.18, 3.68, 0);
      wGrp.add(wPost, wBox, wL1, wL2);
      wGrp.position.set(warnPos.x, 0, warnPos.z);
      wGrp.rotation.y = rotYFromTangent(yPoleSmp.dir.x, yPoleSmp.dir.z);
      refs.existingSignsGroup.add(wGrp);
    }

    function addSidewalkPadAndPedSignal(zebraId, waitPos, alongZebra, perpRoad, isPelican) {
      const pad = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 2.8), sidewalkPadMat);
      slab.position.y = 0.09;
      const guide = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.19, 2.4), tactileMat);
      guide.position.set(0.82, 0.095, 0);
      pad.add(slab, guide);
      pad.position.set(waitPos.x, 0, waitPos.z);
      pad.rotation.y = rotYFromTangent(alongZebra.x, alongZebra.z);
      refs.alt2CrossingInfraGroup.add(pad);

      // Compact Pedestrian Signal Pole on outer side of waiting bay (ONLY Alt 2 & Alt 3!)
      const pGrp = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, isPelican ? 3.2 : 2.7, 8), pedPoleMat);
      post.position.y = isPelican ? 1.6 : 1.35;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.26), pedHeadMat);
      head.position.set(0, isPelican ? 2.75 : 2.45, 0);
      const lensMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const lensF = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lensMat);
      lensF.position.set(0.15, isPelican ? 2.75 : 2.45, 0);
      const lensB = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lensMat);
      lensB.position.set(-0.15, isPelican ? 2.75 : 2.45, 0);
      pGrp.add(post, head, lensF, lensB);

      const polePos = waitPos.clone().addScaledVector(perpRoad, 1.35);
      pGrp.position.set(polePos.x, 0, polePos.z);
      pGrp.rotation.y = rotYFromTangent(alongZebra.x, alongZebra.z);
      refs.alt2CrossingInfraGroup.add(pGrp);
      if (!refs.pedSignalByZebra[zebraId]) refs.pedSignalByZebra[zebraId] = [];
      refs.pedSignalByZebra[zebraId].push(lensMat);
      refs.pedSignalMats.push(lensMat);
      return 0.18;
    }

    const crossings = Array.isArray(geomData?.pedestrian_crossings) ? geomData.pedestrian_crossings : [];
    crossings.forEach((zc) => {
      const pA = pt(zc.curbA[0], zc.curbA[1], 0.081);
      const pB = pt(zc.curbB[0], zc.curbB[1], 0.081);
      const diff = new THREE.Vector3().subVectors(pB, pA);
      const span = diff.length();
      const alongZebra = diff.clone().normalize();
      const perpRoad = new THREE.Vector3(-alongZebra.z, 0, alongZebra.x).normalize();
      const center = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      const stripeW = zc.stripeWidth || 2.6;

      const g = new THREE.Group();
      const numStripes = Math.max(4, Math.floor(span / 1.05));
      for (let i = 0; i < numStripes; i++) {
        const u = (i + 0.5) / numStripes - 0.5;
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(stripeW, 0.5), zMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(0, 0.081, u * (span - 0.7));
        g.add(stripe);
      }
      if (zc.hasStopLine) {
        const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, span * 0.45), zMat);
        sl.rotation.x = -Math.PI / 2;
        sl.position.set((zc.stopDirSign || 1) * (stripeW * 0.5 + 1.05), 0.082, (zc.stopDirSign || 1) < 0 ? -span * 0.23 : span * 0.23);
        g.add(sl);
      }
      g.position.set(center.x, 0, center.z);
      g.rotation.y = rotYFromTangent(perpRoad.x, perpRoad.z);
      refs.alt2CrossingInfraGroup.add(g);

      const waitA = pt(zc.waitA[0], zc.waitA[1], 0.081);
      const waitB = pt(zc.waitB[0], zc.waitB[1], 0.081);
      const waitAY = addSidewalkPadAndPedSignal(zc.id, waitA, alongZebra, perpRoad, Boolean(zc.isPelicanMidblock));
      const waitBY = addSidewalkPadAndPedSignal(zc.id, waitB, alongZebra.clone().negate(), perpRoad, Boolean(zc.isPelicanMidblock));

      refs.zebraMeta.push({
        id: zc.id,
        node: zc.node,
        axis: zc.axis,
        isPelicanMidblock: Boolean(zc.isPelicanMidblock),
        center,
        dir: perpRoad,
        along: alongZebra,
        curbA: pA,
        curbB: pB,
        pA: waitA,
        pB: waitB,
        waitAY,
        waitBY,
        span,
        halfWidth: span * 0.5,
      });
    });

    // 4D. 3D TRAFFIC SIGNS (PM 13/2014): Existing Warning Signs + Alt 1-3 No-Parking 25 m + RPPJ + Pelican Sign!
    function makeTrafficSignBoard(kind) {
      const cvs = document.createElement("canvas");
      cvs.width = 128; cvs.height = 128;
      const ctx = cvs.getContext("2d");
      ctx.clearRect(0, 0, 128, 128);
      if (kind === "no_park") {
        // Standard Indonesian Larangan Parkir (Blue circle, red border & slash, white P)
        ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fillStyle = "#1d4ed8"; ctx.fill();
        ctx.lineWidth = 14; ctx.strokeStyle = "#dc2626"; ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.font = "900 66px Calibri, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("P", 64, 68);
        ctx.beginPath(); ctx.moveTo(26, 26); ctx.lineTo(102, 102); ctx.lineWidth = 13; ctx.strokeStyle = "#dc2626"; ctx.stroke();
      } else if (kind === "warn_t") {
        // Yellow diamond T-junction warning sign
        ctx.save(); ctx.translate(64, 64); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#facc15"; ctx.fillRect(-42, -42, 84, 84);
        ctx.lineWidth = 6; ctx.strokeStyle = "#0f172a"; ctx.strokeRect(-42, -42, 84, 84);
        ctx.restore();
        ctx.fillStyle = "#0f172a"; ctx.fillRect(58, 36, 12, 56); ctx.fillRect(36, 56, 30, 12);
      } else if (kind === "pelican_info") {
        // Blue square pedestrian crossing sign
        ctx.fillStyle = "#0284c7"; ctx.fillRect(8, 8, 112, 112);
        ctx.lineWidth = 6; ctx.strokeStyle = "#ffffff"; ctx.strokeRect(12, 12, 104, 104);
        ctx.beginPath(); ctx.moveTo(64, 24); ctx.lineTo(104, 100); ctx.lineTo(24, 100); ctx.closePath();
        ctx.fillStyle = "#ffffff"; ctx.fill();
        ctx.fillStyle = "#0f172a"; ctx.font = "900 34px Calibri, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("PED", 64, 78);
      }
      return new THREE.CanvasTexture(cvs);
    }

    const texNoPark = makeTrafficSignBoard("no_park");
    const texWarnT = makeTrafficSignBoard("warn_t");
    const texPelInfo = makeTrafficSignBoard("pelican_info");
    const signPoleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });

    function addRoadsideSign(targetGroup, helper, sPos, sideSign, tex, reverseDir = false) {
      const smp = helper.sampleAtS(Math.max(4, Math.min(helper.totalLen - 4, sPos)));
      const travelDir = reverseDir ? smp.dir.clone().negate() : smp.dir.clone();
      const leftV = new THREE.Vector3(travelDir.z, 0, -travelDir.x);
      const pos = smp.pos.clone().addScaledVector(leftV, sideSign * 5.25);
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.75, 6), signPoleMat);
      pole.position.y = 1.38;
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.85, 0.06),
        [
          signPoleMat, signPoleMat, signPoleMat, signPoleMat,
          new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
        ]
      );
      plate.position.y = 2.65;
      g.add(pole, plate);
      g.position.set(pos.x, 0, pos.z);
      g.lookAt(pos.clone().sub(travelDir));
      targetGroup.add(g);
    }

    function addRppjOverhead(targetGroup, helper, sPos, title, subtitle, reverseDir = false) {
      const smp = helper.sampleAtS(Math.max(8, Math.min(helper.totalLen - 8, sPos)));
      const travelDir = reverseDir ? smp.dir.clone().negate() : smp.dir.clone();
      const leftV = new THREE.Vector3(travelDir.z, 0, -travelDir.x);
      const pos = smp.pos.clone().addScaledVector(leftV, 5.4);
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.6, 8), signPoleMat);
      post.position.y = 2.8;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.16), signPoleMat);
      arm.position.set(2.2, 5.3, 0);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.3, 0.14),
        new THREE.MeshBasicMaterial({ map: makeSignTexture("#15803d", "#ffffff", title, subtitle) })
      );
      board.position.set(2.6, 5.2, 0.12);
      g.add(post, arm, board);
      g.position.set(pos.x, 0, pos.z);
      g.lookAt(pos.clone().sub(travelDir));
      targetGroup.add(g);
    }

    // Existing Warning Signs (Visible in Alt 0-3): T-junction warnings approaching KSU, Raden Saleh, & S-curve Baiturrahman
    addRoadsideSign(refs.existingSignsGroup, toleHelper, sKsuOnTole - 58, 1, texWarnT, false);
    addRoadsideSign(refs.existingSignsGroup, toleHelper, sRsOnTole + 56, 1, texWarnT, true);
    addRoadsideSign(refs.existingSignsGroup, toleHelper, sRsOnTole + 95, 1, texWarnT, false);

    // Alt 1-3 MRLL Signs: 8x No-Parking 25 m (P dicoret) + 2x RPPJ Hijau (KSU & Raden Saleh)
    addRoadsideSign(refs.mrllSignsGroup, toleHelper, sKsuOnTole - 28, 1, texNoPark, false);
    addRoadsideSign(refs.mrllSignsGroup, toleHelper, sKsuOnTole + 28, 1, texNoPark, true);
    addRoadsideSign(refs.mrllSignsGroup, toleHelper, sRsOnTole - 26, 1, texNoPark, false);
    addRoadsideSign(refs.mrllSignsGroup, toleHelper, sRsOnTole + 26, 1, texNoPark, true);
    addRoadsideSign(refs.mrllSignsGroup, ksuHelper, ksuHelper.totalLen - 25, 1, texNoPark, false);
    addRoadsideSign(refs.mrllSignsGroup, rsHelper, rsHelper.totalLen - 24, 1, texNoPark, false);
    addRppjOverhead(refs.mrllSignsGroup, toleHelper, sKsuOnTole - 68, "SIMPANG KSU  |  RADEN SALEH", "Lurus: Simpangan  |  Kanan: Jl. KSU", false);
    addRppjOverhead(refs.mrllSignsGroup, toleHelper, sRsOnTole + 68, "RADEN SALEH  |  KSU", "Lurus: Depok II  |  Kiri: Jl. Raden Saleh", true);

    // Alt 2-3 Pelican Info Signs approaching Yogya Depok
    addRoadsideSign(refs.alt2CrossingInfraGroup, toleHelper, sYogyaOnTole - 18, 1, texPelInfo, false);
    addRoadsideSign(refs.alt2CrossingInfraGroup, toleHelper, sYogyaOnTole + 18, 1, texPelInfo, true);

    scene.add(refs.existingSignsGroup, refs.mrllSignsGroup, refs.alt2CrossingInfraGroup);

    // 5. EXACT OSM BUILDING FOOTPRINTS (Ear-Clipping Concave Roof Triangulation — ZERO Roof Bugs!)
    const wallPos = [], wallNorm = [], wallCol = [];
    const palettes = [
      [0.88, 0.90, 0.92], [0.84, 0.87, 0.90], [0.90, 0.85, 0.79], [0.80, 0.84, 0.89],
    ];
    const roofPal = [
      [0.64, 0.32, 0.24], [0.55, 0.36, 0.27], [0.43, 0.49, 0.56], [0.57, 0.40, 0.28],
    ];

    (geomData?.buildings || []).forEach((b, idx) => {
      const ring = b.poly;
      if (!ring || ring.length < 3) return;
      const area = b.area || 45;
      const h = area > 380 ? 8.8 + (idx % 2) * 1.2 : area > 140 ? 6.2 + (idx % 3) * 0.8 : 4.0 + (idx % 3) * 0.7;
      const wCol = palettes[idx % palettes.length];
      const rCol = roofPal[idx % roofPal.length];
      const pts3 = ring.map(([dx, dy]) => pt(dx, dy, 0));

      for (let i = 0; i < pts3.length; i++) {
        const p0 = pts3[i];
        const p1 = pts3[(i + 1) % pts3.length];
        const ex = p1.x - p0.x, ez = p1.z - p0.z;
        const len = Math.hypot(ex, ez) || 1;
        const nx = ez / len, nz = -ex / len;
        const shade = 0.88 + 0.12 * Math.abs(nx);
        const verts = [
          [p0.x, 0, p0.z], [p1.x, 0, p1.z], [p1.x, h, p1.z],
          [p0.x, 0, p0.z], [p1.x, h, p1.z], [p0.x, h, p0.z],
        ];
        verts.forEach((v) => {
          wallPos.push(v[0], v[1], v[2]);
          wallNorm.push(nx, 0, nz);
          wallCol.push(wCol[0] * shade, wCol[1] * shade, wCol[2] * shade);
        });
      }

      const contour = pts3.map((p) => new THREE.Vector2(p.x, p.z));
      const faces = THREE.ShapeUtils.triangulateShape(contour, []);
      for (let f = 0; f < faces.length; f++) {
        const [ia, ib, ic] = faces[f];
        const pa = pts3[ia], pb = pts3[ib], pc = pts3[ic];
        if (!pa || !pb || !pc) continue;
        [[pa.x, h, pa.z], [pb.x, h, pb.z], [pc.x, h, pc.z]].forEach((v) => {
          wallPos.push(v[0], v[1], v[2]);
          wallNorm.push(0, 1, 0);
          wallCol.push(rCol[0], rCol[1], rCol[2]);
        });
      }
    });

    if (wallPos.length > 0) {
      const bg = new THREE.BufferGeometry();
      bg.setAttribute("position", new THREE.Float32BufferAttribute(wallPos, 3));
      bg.setAttribute("normal", new THREE.Float32BufferAttribute(wallNorm, 3));
      bg.setAttribute("color", new THREE.Float32BufferAttribute(wallCol, 3));
      const bMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.04, side: THREE.DoubleSide });
      refs.osmBuildingsMesh = new THREE.Mesh(bg, bMat);
      refs.osmBuildingsMesh.castShadow = true;
      refs.osmBuildingsMesh.receiveShadow = true;
      scene.add(refs.osmBuildingsMesh);
    }

    // 6. STREET VIEW VERIFIED REAL DEPOK LANDMARKS (Identical Visual Fidelity!)
    const yogyaSmp = toleHelper.sampleAtS(sYogyaOnTole);
    // 6A. Yogya Depok (North of Tole Iskandar: colorful vertical striped upper facade, green canopy/pillars, red 3D sign, totem!)
    const yogya = new THREE.Group();
    const yApron = new THREE.Mesh(new THREE.BoxGeometry(44, 0.14, 28), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 }));
    yApron.position.set(0, 0.07, 4);
    const yBody = new THREE.Mesh(new THREE.BoxGeometry(38, 10.2, 22), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 }));
    yBody.position.y = 5.1; yBody.castShadow = true;
    const yStripeBand = new THREE.Mesh(
      new THREE.BoxGeometry(38.4, 3.6, 0.35),
      new THREE.MeshStandardMaterial({ map: makeYogyaStripedFacadeTexture(), roughness: 0.5 })
    );
    yStripeBand.position.set(0, 8.2, 11.15);
    const yGreenCanopy = new THREE.Mesh(new THREE.BoxGeometry(36, 0.95, 3.4), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 }));
    yGreenCanopy.position.set(0, 4.1, 12.6);
    const yGlass = new THREE.Mesh(new THREE.BoxGeometry(32, 3.3, 0.3), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.45 }));
    yGlass.position.set(0, 2.0, 11.1);
    const ySign = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 2.4, 0.45),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#dc2626", "#ffffff", "YOGYA DEPOK", "MALL & SUPERMARKET") })
    );
    ySign.position.set(0, 10.6, 11.6);
    // Yogya Totem front-west
    const yTotem = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6.8, 0.6), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 }));
    yTotem.position.set(-18.5, 3.4, 15.5);
    yogya.add(yApron, yBody, yStripeBand, yGreenCanopy, yGlass, ySign, yTotem);
    yogya.position.copy(pt(-34, 38, 0));
    yogya.rotation.y = rotYFromTangent(yogyaSmp.dir.x, yogyaSmp.dir.z);
    scene.add(yogya);

    // 6B. Gerbang Jl. Gema Pesona Estate (South side opposite Yogya: black steel pergola + central landscaped median + maroon-domed gazebo!)
    const gema = new THREE.Group();
    const gPergolaMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
    const gPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 1.2), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }));
    gPillarL.position.set(-6.8, 2.6, 0);
    const gPillarR = gPillarL.clone(); gPillarR.position.x = 6.8;
    const gBeam = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.75, 1.4), gPergolaMat);
    gBeam.position.set(0, 5.4, 0);
    const gSign = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 1.15, 0.2),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#111827", "#f8fafc", "GEMA PESONA ESTATE", "") })
    );
    gSign.position.set(0, 5.4, -0.78); gSign.rotation.y = Math.PI;
    const gMed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 22), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
    gMed.position.set(0, 0.18, 12);
    const gGazBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
    gGazBase.position.set(0, 1.3, 18);
    const gGazDome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 }));
    gGazDome.position.set(0, 2.6, 18);
    gema.add(gPillarL, gPillarR, gBeam, gSign, gMed, gGazBase, gGazDome);
    gema.position.copy(pt(-29, -4.5, 0));
    gema.rotation.y = rotYFromTangent(yogyaSmp.dir.x, yogyaSmp.dir.z);
    scene.add(gema);

    // 6C. Mosta Furniture & Electronics (North of T-junction Simpang Raden Saleh: 2-story light-grey/cream showroom + open concrete apron!)
    const rsSmp = toleHelper.sampleAtS(sRsOnTole);
    const mosta = new THREE.Group();
    const moApron = new THREE.Mesh(new THREE.BoxGeometry(40, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }));
    moApron.position.set(0, 0.06, 13.5);
    const moBody = new THREE.Mesh(new THREE.BoxGeometry(38, 8.8, 22), new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.62 }));
    moBody.position.y = 4.4; moBody.castShadow = true;
    const moRoof = new THREE.Mesh(new THREE.BoxGeometry(38.6, 1.0, 22.6), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }));
    moRoof.position.y = 9.2;
    const moSign = new THREE.Mesh(
      new THREE.BoxGeometry(21, 2.5, 0.4),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#1e293b", "#f8fafc", "MOSTA FURNITURE", "HOME LIVING • ELECTRONICS") })
    );
    moSign.position.set(0, 7.2, 11.25);
    mosta.add(moApron, moBody, moRoof, moSign);
    mosta.position.copy(pt(126.7, 22.0, 0));
    mosta.rotation.y = rotYFromTangent(rsSmp.dir.x, rsSmp.dir.z);
    scene.add(mosta);

    // 6D. Masjid Jami' Baiturrahman (~65 m East of RS, North side: TERRACOTTA-MAROON ONION DOME + GOLD BAND + 1 SQUARE WEST MINARET!)
    const masjidB = new THREE.Group();
    const mbBase = new THREE.Mesh(new THREE.BoxGeometry(19, 7.2, 18), new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.58 }));
    mbBase.position.y = 3.6; mbBase.castShadow = true;
    const mbBand = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.9, 18.2), new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.5 }));
    mbBand.position.y = 6.9;
    const mbDome = new THREE.Mesh(
      new THREE.SphereGeometry(5.9, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: 0x9a2b25, metalness: 0.22, roughness: 0.36 })
    );
    mbDome.position.y = 7.1;
    const mbGoldBand = new THREE.Mesh(
      new THREE.CylinderGeometry(5.65, 5.85, 0.65, 22),
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.55, roughness: 0.3 })
    );
    mbGoldBand.position.y = 7.45;
    const mbFin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.72 }));
    mbFin.position.y = 13.8;
    // Iconic SINGLE tiered square minaret on WEST side (verified Street View!)
    const tw1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 12.0, 2.6), new THREE.MeshStandardMaterial({ color: 0xf7f1e3 }));
    tw1.position.set(-9.8, 6.0, 7.2);
    const tw2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.8, 2.0), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
    tw2.position.set(-9.8, 14.4, 7.2);
    const td = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x9a2b25 }));
    td.position.set(-9.8, 16.8, 7.2);
    masjidB.add(mbBase, mbBand, mbDome, mbGoldBand, mbFin, tw1, tw2, td);
    masjidB.position.copy(pt(192.1, -3.9, 0));
    scene.add(masjidB);

    // 6E. Masjid Jami' Al-Huda (North-West of KSU near Jl. Griya Depok Asri: tiered dark roof + slender cream minaret with silver-white dome!)
    const masjidA = new THREE.Group();
    const maBase = new THREE.Mesh(new THREE.BoxGeometry(19, 6.0, 19), new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.65 }));
    maBase.position.y = 3.0; maBase.castShadow = true;
    const maRoof1 = new THREE.Mesh(new THREE.ConeGeometry(13.8, 4.0, 4), new THREE.MeshStandardMaterial({ color: 0x4b3832, roughness: 0.75 }));
    maRoof1.position.y = 8.0; maRoof1.rotation.y = Math.PI / 4;
    const maRoof2 = new THREE.Mesh(new THREE.ConeGeometry(8.0, 3.0, 4), new THREE.MeshStandardMaterial({ color: 0x3b2c27, roughness: 0.75 }));
    maRoof2.position.y = 11.2; maRoof2.rotation.y = Math.PI / 4;
    // Slender cream-white minaret with silver-white small dome (verified Street View!)
    const maMin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 16.5, 10), new THREE.MeshStandardMaterial({ color: 0xf8f5ec }));
    maMin.position.set(9.2, 8.25, 7.8);
    const maMinDome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.25 }));
    maMinDome.position.set(9.2, 16.5, 7.8);
    masjidA.add(maBase, maRoof1, maRoof2, maMin, maMinDome);
    masjidA.position.copy(pt(-278.6, 81.1, 0));
    scene.add(masjidA);

    // 6F. SPBU Pertamina 34-16416 (SOUTH side west of KSU: red-white canopy + totem PERTAMINA 34.16416 + ATM booth on east!)
    const sSpbu = toleHelper.closestS(-228.7, 30);
    const spbuSmp = toleHelper.sampleAtS(sSpbu);
    const spbu = new THREE.Group();
    const sPad = new THREE.Mesh(new THREE.BoxGeometry(26, 0.14, 18), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
    sPad.position.y = 0.07;
    const sCanopy = new THREE.Mesh(new THREE.BoxGeometry(19, 1.15, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 }));
    sCanopy.position.y = 5.4; sCanopy.castShadow = true;
    const sCanopyWhite = new THREE.Mesh(new THREE.BoxGeometry(19.1, 0.32, 12.1), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    sCanopyWhite.position.y = 4.72;
    const sSign = new THREE.Mesh(
      new THREE.BoxGeometry(13.5, 1.1, 0.25),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#dc2626", "#ffffff", "PERTAMINA", "SPBU 34-16416") })
    );
    sSign.position.set(0, 5.4, -6.12);
    sSign.rotation.y = Math.PI;
    for (const px of [-5.5, 0, 5.5]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 5.1, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      pil.position.set(px, 2.55, 0);
      const disp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.7), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      disp.position.set(px, 0.8, -1.6);
      spbu.add(pil, disp);
    }
    const sTotem = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.4, 0.55), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    sTotem.position.set(-10.8, 3.2, -7.2);
    const sAtm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 2.8), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55 }));
    sAtm.position.set(10.5, 1.4, -4.5);
    spbu.add(sPad, sCanopy, sCanopyWhite, sSign, sTotem, sAtm);
    spbu.position.copy(pt(-228.7, -2.6, 0));
    spbu.rotation.y = rotYFromTangent(spbuSmp.dir.x, spbuSmp.dir.z);
    scene.add(spbu);

    // 6G. Jembatan & Pagar Pipa Besi Putih-Abu Sungai Sugutamu (STRICTLY PARALLEL along outer edges of Tole Iskandar!)
    const sBridge = toleHelper.closestS(421, -168);
    const railPipeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.4 });
    const bridgeKerbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    for (let s = Math.max(20, sBridge - 24); s <= Math.min(toleHelper.totalLen - 8, sBridge + 24); s += 4.0) {
      const smp = toleHelper.sampleAtS(s);
      const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);
      for (const side of [-1, 1]) {
        const p = smp.pos.clone().addScaledVector(leftV, side * 4.85);
        const kerb = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.36, 0.42), bridgeKerbMat);
        kerb.position.set(p.x, 0.18, p.z); kerb.rotation.y = rot;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 6), railPipeMat);
        post.position.set(p.x, 0.65, p.z);
        const barTop = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 0.08), railPipeMat);
        barTop.position.set(p.x, 1.12, p.z); barTop.rotation.y = rot;
        const barMid = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.06, 0.06), railPipeMat);
        barMid.position.set(p.x, 0.72, p.z); barMid.rotation.y = rot;
        scene.add(kerb, post, barTop, barMid);
      }
    }

    // 7. Instanced Tropical Trees & LED PJU Streetlights along Real OSM Corridor
    const treePositions = [];
    const pjuPositions = [];
    for (let s = 35; s < toleHelper.totalLen - 35; s += 38) {
      const smp = toleHelper.sampleAtS(s);
      const leftVec = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const nearKsu = Math.abs(s - sKsuOnTole) < 22;
      const nearRs = Math.abs(s - sRsOnTole) < 20;
      const nearBridge = Math.abs(s - sBridge) < 28;
      for (const side of [-1, 1]) {
        const p = smp.pos.clone().addScaledVector(leftVec, side * 6.3);
        pjuPositions.push({ pos: p, inward: leftVec.clone().multiplyScalar(-side) });
      }
      if (!nearKsu && !nearRs && !nearBridge && Math.abs(s - sYogyaOnTole) > 22) {
        const tp = smp.pos.clone().addScaledVector(leftVec, -8.5);
        treePositions.push({ pos: tp, scale: 0.85 + ((Math.round(s) * 7) & 5) * 0.06 });
      }
    }
    // Lush riverbank trees along Sungai Sugutamu
    for (const [tx, ty] of [[448, -140], [452, -162], [456, -185], [442, -120], [405, -172], [402, -192]]) {
      treePositions.push({ pos: pt(tx, ty, 0), scale: 1.25 });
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
      dummy.position.set(tp.pos.x, 1.4 * sc, tp.pos.z); dummy.scale.set(sc, sc, sc); dummy.rotation.set(0, i * 0.8, 0); dummy.updateMatrix();
      instTrunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tp.pos.x, 3.8 * sc, tp.pos.z); dummy.scale.set(sc * 1.05, sc * 0.82, sc * 1.05); dummy.updateMatrix();
      instCanopy.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tp.pos.x + 0.4, 5.0 * sc, tp.pos.z - 0.3); dummy.scale.set(sc * 0.85, sc * 0.78, sc * 0.85); dummy.updateMatrix();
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
      dummy.position.set(pp.pos.x, 3.2, pp.pos.z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      instPjuPole.setMatrixAt(i, dummy.matrix);
      const lp = pp.pos.clone().addScaledVector(pp.inward, 1.0);
      dummy.position.set(lp.x, 6.35, lp.z); dummy.updateMatrix();
      instPjuLamp.setMatrixAt(i, dummy.matrix);
    });
    scene.add(instPjuPole, instPjuLamp);

    // 8. Dynamic Scenario Groups (Alt 1 / Alt 2 / Alt 3)
    scene.add(
      refs.laybyGroup,
      refs.islandsGroup,
      refs.wideningGroup,
      refs.signalGroup,
      refs.pelicanGroup,
      refs.heatmapGroup,
      refs.vehicleGroup,
      refs.pedestrianGroup
    );

    // 8A. 2 Bus Lay-by Shelters (Halte Raden Saleh II near -82 & Halte Raden Saleh I near +52)
    const bayMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.78 });
    const bayBorderMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    [toleHelper.closestS(-82, 10), toleHelper.closestS(52, 4)].forEach((bs) => {
      const smp = toleHelper.sampleAtS(bs);
      const leftVec = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);
      const bayPos = smp.pos.clone().addScaledVector(leftVec, 5.8);
      const g = new THREE.Group();
      const bay = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 2.8), bayMat); bay.position.y = 0.06;
      const border = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.09, 0.18), bayBorderMat); border.position.set(0, 0.065, 1.4);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 2.5), new THREE.MeshStandardMaterial({ color: 0x0284c7 })); roof.position.set(0, 2.95, -0.9);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.2, 2.54), new THREE.MeshStandardMaterial({ color: 0xf97316 })); stripe.position.set(0, 2.75, -0.9);
      const back = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.4, 0.14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })); back.position.set(0, 1.45, -1.9);
      g.add(bay, border, roof, stripe, back);
      g.position.set(bayPos.x, 0, bayPos.z);
      g.rotation.y = rot;
      refs.laybyGroup.add(g);
    });

    // 8B. Slim Aligned Teardrop Channelization Islands (Alt 2 & Alt 3 — ZERO vehicle clipping!)
    const islKerbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
    const islTurfMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.85 });
    const islBolMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const islOuterGeo = createTeardropIsland(15.5, 0.82, 0.22);
    const islInnerGeo = createTeardropIsland(14.0, 0.46, 0.28);
    [sKsuOnTole - 28, sKsuOnTole + 28, sRsOnTole - 27, sRsOnTole + 27].forEach((is) => {
      const smp = toleHelper.sampleAtS(is);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(islOuterGeo, islKerbMat), new THREE.Mesh(islInnerGeo, islTurfMat));
      for (const bx of [-6.9, 6.9]) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.72, 8), islBolMat);
        bol.position.set(bx, 0.45, 0);
        g.add(bol);
      }
      g.position.set(smp.pos.x, 0.055, smp.pos.z);
      g.rotation.y = rotYFromTangent(smp.dir.x, smp.dir.z);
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

    // 8D. 6 DRIVER-FACING APILL GANTRIES + 2 PELICAN GANTRIES AT YOGYA DEPOK!
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 });
    const houseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    function createDriverFacingGantry(stopPos, travelDir, roadHalfW, targetGroup) {
      const leftVec = new THREE.Vector3(travelDir.z, 0, -travelDir.x).normalize();
      const gantryPos = stopPos.clone().addScaledVector(travelDir, 2.0).addScaledVector(leftVec, roadHalfW + 1.05);

      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 5.8, 8), poleMat);
      post.position.y = 2.9;
      g.add(post);

      const armLen = Math.min(4.0, roadHalfW + 0.85);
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
        b.position.set(armLen - 0.35, 5.42 - i * 0.56, 0.28);
        g.add(b);
        bulbs.push(b);
      }

      g.position.set(gantryPos.x, 0, gantryPos.z);
      g.lookAt(gantryPos.clone().sub(travelDir));
      targetGroup.add(g);
      return bulbs;
    }

    // Simpang KSU gantries
    const ksuEbSmp = toleHelper.sampleAtS(sKsuOnTole - 11.5);
    const ksuWbSmp = toleHelper.sampleAtS(sKsuOnTole + 11.5);
    const ksuMinSmp = ksuHelper.sampleAtS(ksuHelper.totalLen - 11.5);
    refs.signalBulbs.ksuMain.push(
      createDriverFacingGantry(ksuEbSmp.pos, ksuEbSmp.dir, 4.5, refs.signalGroup),
      createDriverFacingGantry(ksuWbSmp.pos, ksuWbSmp.dir.clone().negate(), 4.5, refs.signalGroup)
    );
    refs.signalBulbs.ksuMinor.push(
      createDriverFacingGantry(ksuMinSmp.pos, ksuMinSmp.dir, 3.6, refs.signalGroup)
    );

    // Simpang Raden Saleh gantries
    const rsEbSmp = toleHelper.sampleAtS(sRsOnTole - 10.8);
    const rsWbSmp = toleHelper.sampleAtS(sRsOnTole + 10.8);
    const rsMinSmp = rsHelper.sampleAtS(rsHelper.totalLen - 10.5);
    refs.signalBulbs.rsMain.push(
      createDriverFacingGantry(rsEbSmp.pos, rsEbSmp.dir, 4.5, refs.signalGroup),
      createDriverFacingGantry(rsWbSmp.pos, rsWbSmp.dir.clone().negate(), 4.5, refs.signalGroup)
    );
    refs.signalBulbs.rsMinor.push(
      createDriverFacingGantry(rsMinSmp.pos, rsMinSmp.dir, 2.9, refs.signalGroup)
    );

    // Pelican Crossing Gantries at Yogya Depok / Jl. Gema Pesona Estate (Alt 2 & Alt 3)
    const pelEbSmp = toleHelper.sampleAtS(sYogyaOnTole - 3.6);
    const pelWbSmp = toleHelper.sampleAtS(sYogyaOnTole + 3.6);
    refs.signalBulbs.pelican.push(
      createDriverFacingGantry(pelEbSmp.pos, pelEbSmp.dir, 4.5, refs.pelicanGroup),
      createDriverFacingGantry(pelWbSmp.pos, pelWbSmp.dir.clone().negate(), 4.5, refs.pelicanGroup)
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

    // 9. 2-Layer Real Google Maps Toponymy
    refs.labelAnchors = [
      { text: "Simpang KSU (Titik 2)", pos: pt(ksuXY[0], ksuXY[1], 10.0), tier: "main", kind: "landmark" },
      { text: "Simpang Raden Saleh (Titik 1)", pos: pt(rsXY[0], rsXY[1], 10.0), tier: "main", kind: "landmark" },
      { text: "Yogya Depok", pos: pt(-34, 38, 15.5), tier: "main", kind: "landmark" },
      { text: "Gerbang Gema Pesona Estate", pos: pt(-29, -8, 8.5), tier: "main", kind: "landmark" },
      { text: "Mosta Furniture", pos: pt(126.7, 22.0, 13.5), tier: "main", kind: "landmark" },
      { text: "Masjid Jami' Baiturrahman", pos: pt(192.1, -3.9, 17.5), tier: "main", kind: "landmark" },
      { text: "Masjid Jami' Al-Huda", pos: pt(-278.6, 81.1, 15.5), tier: "main", kind: "landmark" },
      { text: "SPBU Pertamina 34-16416", pos: pt(-228.7, -2.6, 9.5), tier: "main", kind: "landmark" },
      { text: "Jembatan Sungai Sugutamu", pos: pt(422, -168, 7.0), tier: "main", kind: "landmark" },
      { text: "Jl. Tole Iskandar (2/2-TT)", pos: pt(12, 6, 3.0), tier: "main", kind: "road" },
      { text: "Jl. Raya Parung Serab (KSU)", pos: pt(-225, -85, 3.0), tier: "main", kind: "road" },
      { text: "Jl. Raden Saleh", pos: pt(115, -135, 3.0), tier: "main", kind: "road" },
      { text: "Jl. Griya Depok Asri", pos: pt(-208, 66, 3.0), tier: "main", kind: "road" },

      { text: "Halte Biskita Raden Saleh II", pos: pt(-82, 19, 5.0), tier: "detail", kind: "landmark" },
      { text: "Halte Biskita Raden Saleh I", pos: pt(52, 13, 5.0), tier: "detail", kind: "landmark" },
      { text: "RPPJ & Zona Larangan Parkir 25 m", pos: pt(-198, 22, 7.5), tier: "detail", kind: "road" },
      { text: "Gg. Setia II", pos: pt(72, -45, 2.6), tier: "detail", kind: "road" },
      { text: "Griya Asri Timur", pos: pt(89, 55, 2.6), tier: "detail", kind: "road" },
      { text: "Jl. Haji Bontong", pos: pt(200, -68, 2.6), tier: "detail", kind: "road" },
      { text: "Jl. Kp. Cikumpa", pos: pt(278, 52, 2.6), tier: "detail", kind: "road" },
      { text: "Sungai Sugutamu", pos: pt(448, -155, 4.5), tier: "detail", kind: "landmark" },
    ];

    return refs;
  }

  function applySceneLighting(mode, scene, lights, worldRefs) {
    const { sunLight, hemiLight, ambientLight } = lights;
    if (mode === "day") {
      scene.background = new THREE.Color(0xcce2f5);
      scene.fog = new THREE.FogExp2(0xcce2f5, 0.00034);
      sunLight.color.setHex(0xfffaf0); sunLight.intensity = 0.92; sunLight.position.set(160, 240, 120);
      hemiLight.color.setHex(0xf0f7ff); hemiLight.groundColor.setHex(0x6c806a); hemiLight.intensity = 0.62;
      ambientLight.intensity = 0.30;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0xa2b69c);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 0.1;
    } else if (mode === "sunset") {
      scene.background = new THREE.Color(0xf1c29b);
      scene.fog = new THREE.FogExp2(0xf1c29b, 0.00048);
      sunLight.color.setHex(0xfb923c); sunLight.intensity = 0.95; sunLight.position.set(-220, 72, 130);
      hemiLight.color.setHex(0xffd7a8); hemiLight.groundColor.setHex(0x4b5563); hemiLight.intensity = 0.56;
      ambientLight.intensity = 0.34;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0x7c8f73);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 0.95;
    } else {
      scene.background = new THREE.Color(0x0b1222);
      scene.fog = new THREE.FogExp2(0x0b1222, 0.00058);
      sunLight.color.setHex(0x93c5fd); sunLight.intensity = 0.38; sunLight.position.set(60, 180, 90);
      hemiLight.color.setHex(0x1e293b); hemiLight.groundColor.setHex(0x0f172a); hemiLight.intensity = 0.44;
      ambientLight.intensity = 0.38;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0x1e293b);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 1.9;
    }
  }

  function updateRoadMarkingStyle(worldRefs, scenario) {
    const isUpgraded = scenario === "alt2" || scenario === "alt3";
    const hasMrll = scenario !== "alt0";
    worldRefs.centerSingleGroup.visible = !isUpgraded;
    worldRefs.centerDoubleYellowGroup.visible = isUpgraded;
    worldRefs.ybjRhkGroup.visible = isUpgraded;
    worldRefs.noParkingGroup.visible = hasMrll;
    worldRefs.mrllSignsGroup.visible = hasMrll;
    worldRefs.alt2CrossingInfraGroup.visible = isUpgraded;
    worldRefs.pelicanGroup.visible = isUpgraded;
  }

  function setSatelliteVisible(refs, visible) {
    const on = Boolean(visible);
    if (refs.satelliteMesh) refs.satelliteMesh.visible = on;
    if (refs.gridHelper) refs.gridHelper.visible = !on;
    if (refs.localRoadGroup) refs.localRoadGroup.visible = !on;
  }

  window.SIM3D.World = {
    pt,
    rotYFromTangent,
    buildWorld,
    applySceneLighting,
    updateRoadMarkingStyle,
    setSatelliteVisible,
  };
})();
