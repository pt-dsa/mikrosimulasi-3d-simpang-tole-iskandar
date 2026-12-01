/* ==========================================================================
   js/scene-world.js
   Dunia 3D Koridor Simpang Ganda Jl. Tole Iskandar - KSU - Raden Saleh (2B)
   Three.js Prosedural Modular + InstancedMesh + CanvasTexture (Ringan 60 FPS)
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  // Exact EPSG:32748 local metric anchors (jarak 261,99 m)
  const KSU_XY = [-130.26, 13.81];
  const RS_XY = [130.26, -13.81];
  const CORRIDOR_TAN = (RS_XY[1] - KSU_XY[1]) / (RS_XY[0] - KSU_XY[0]); // -0.10602

  function pt(dx, dy, y = 0) {
    return new THREE.Vector3(dx, y, -dy);
  }

  function mainRoadY(x) {
    if (x <= 130.26) {
      return 13.81 + (x + 130.26) * CORRIDOR_TAN;
    }
    const t = Math.min(1, (x - 130.26) / 300.0);
    return -13.81 - 24 * Math.sin(t * Math.PI * 0.65) + 12 * Math.sin(t * Math.PI * 1.4);
  }

  function mainRoadAngle(x) {
    const y1 = mainRoadY(x - 1);
    const y2 = mainRoadY(x + 1);
    return Math.atan2(-(y2 - y1), 2);
  }

  /* ------------------------------------------------------------------------
     Procedural CanvasTextures (Zero External Assets, Crisp & Ultra-Light)
     ------------------------------------------------------------------------ */
  function makeAsphaltTexture(doubleCenter = true) {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 512;
    const ctx = cvs.getContext("2d");

    // Base dark aggregate asphalt
    ctx.fillStyle = "#2b323d";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate grain
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 35 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Tire wear tracks on 4 lanes (u = 0..1 across road width)
    ctx.fillStyle = "rgba(15, 20, 28, 0.24)";
    [78, 194, 318, 434].forEach((cx) => {
      ctx.fillRect(cx - 24, 0, 14, 512);
      ctx.fillRect(cx + 10, 0, 14, 512);
    });

    // Continuous white edge lines
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(14, 0, 9, 512);
    ctx.fillRect(489, 0, 9, 512);

    // Dashed lane dividers (between L1 & L2 each direction)
    ctx.fillStyle = "rgba(241, 245, 249, 0.85)";
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(134, y, 6, 48);
      ctx.fillRect(372, y, 6, 48);
    }

    // Centerline: Double solid yellow anti-U-turn line or single dashed
    if (doubleCenter) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(247, 0, 6, 512);
      ctx.fillRect(259, 0, 6, 512);
    } else {
      ctx.fillStyle = "#f8fafc";
      for (let y = 12; y < 512; y += 84) {
        ctx.fillRect(253, y, 6, 44);
      }
    }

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

    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(0, 0, 256, 256);

    // Paving block grid
    ctx.strokeStyle = "rgba(51, 65, 85, 0.28)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }

    // Black-white Indonesian kerb stripes on both inner edges + U-ditch grate accents
    for (let y = 0; y < 256; y += 32) {
      const col = (y / 32) % 2 === 0 ? "#f8fafc" : "#1e293b";
      ctx.fillStyle = col;
      ctx.fillRect(0, y, 16, 32);
      ctx.fillRect(240, y, 16, 32);
    }

    // Subtle U-ditch drain grates
    ctx.fillStyle = "#475569";
    for (let y = 8; y < 256; y += 64) {
      ctx.fillRect(20, y, 12, 20);
      ctx.fillRect(224, y, 12, 20);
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
      ctx.beginPath();
      ctx.moveTo(i, 8);
      ctx.lineTo(i + 240, 248);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 240, 8);
      ctx.lineTo(i, 248);
      ctx.stroke();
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
    ctx.font = "900 44px Calibri, Segoe UI, sans-serif";
    ctx.fillText(title, 256, subtitle ? 48 : 64);
    if (subtitle) {
      ctx.font = "700 22px Calibri, Segoe UI, sans-serif";
      ctx.fillText(subtitle, 256, 94);
    }
    return new THREE.CanvasTexture(cvs);
  }

  function makeLaneArrowTexture(type = "straight") {
    const cvs = document.createElement("canvas");
    cvs.width = 128;
    cvs.height = 256;
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, 128, 256);
    ctx.fillStyle = "rgba(248, 250, 252, 0.9)";

    // Shaft
    ctx.fillRect(54, 90, 20, 145);
    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(64, 22);
    ctx.lineTo(100, 96);
    ctx.lineTo(28, 96);
    ctx.closePath();
    ctx.fill();

    if (type === "left") {
      ctx.fillRect(24, 130, 36, 18);
      ctx.beginPath();
      ctx.moveTo(6, 139);
      ctx.lineTo(34, 114);
      ctx.lineTo(34, 164);
      ctx.closePath();
      ctx.fill();
    } else if (type === "right") {
      ctx.fillRect(68, 130, 36, 18);
      ctx.beginPath();
      ctx.moveTo(122, 139);
      ctx.lineTo(94, 114);
      ctx.lineTo(94, 164);
      ctx.closePath();
      ctx.fill();
    }
    return new THREE.CanvasTexture(cvs);
  }

  /* ------------------------------------------------------------------------
     Textured UV Road Ribbon Builder
     ------------------------------------------------------------------------ */
  function createTexturedRibbon(coords2D, width, texture, repeatPerMeter = 0.055, y = 0.05, colorTint = 0xffffff) {
    const pts = coords2D.map(([dx, dy]) => pt(dx, dy, y));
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
        // Upward-facing (+Y) winding so asphalt & markings receive sunlight cleanly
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
      color: colorTint,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function createTeardropIsland(length, width, height = 0.28) {
    const shape = new THREE.Shape();
    const r = width * 0.5;
    const half = Math.max(1, length * 0.5 - r);
    shape.absarc(-half, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.lineTo(half, -r);
    shape.absarc(half, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  /* ------------------------------------------------------------------------
     Main World Builder
     ------------------------------------------------------------------------ */
  function buildWorld(scene, geomData) {
    const refs = {
      groundMat: null,
      gridHelper: null,
      osmBuildingsMesh: null,
      islandsGroup: new THREE.Group(),
      laybyGroup: new THREE.Group(),
      wideningGroup: new THREE.Group(),
      signalGroup: new THREE.Group(),
      heatmapGroup: new THREE.Group(),
      vehicleGroup: new THREE.Group(),
      pjuLampMat: null,
      signalBulbs: { ksuMain: [], ksuMinor: [], rsMain: [], rsMinor: [] },
      pedSignalMats: [],
      labelAnchors: [],
    };

    // 1. Textured Grass/Urban Ground Plane
    const groundGeo = new THREE.PlaneGeometry(1250, 860);
    refs.groundMat = new THREE.MeshStandardMaterial({ color: 0xc8d9c4, roughness: 0.96, metalness: 0.0 });
    const ground = new THREE.Mesh(groundGeo, refs.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Subtle metric survey grid
    refs.gridHelper = new THREE.GridHelper(1040, 52, 0x8ea6be, 0xb2c5d8);
    refs.gridHelper.position.y = 0.015;
    refs.gridHelper.material.transparent = true;
    refs.gridHelper.material.opacity = 0.28;
    scene.add(refs.gridHelper);

    // 500m Study Radius Ring
    const ringGeo = new THREE.RingGeometry(497.5, 500, 112);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.34 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    scene.add(ring);

    // 2. Sungai Sugutamu (East of Simpang Raden Saleh ~ x = 295..315)
    const riverPts = [];
    for (let y = -320; y <= 260; y += 30) {
      riverPts.push([296 + Math.sin(y * 0.014) * 14, y]);
    }
    const riverGeoPts = riverPts.map(([dx, dy]) => pt(dx, dy, 0.018));
    const riverPos = [];
    const riverIdx = [];
    for (let i = 0; i < riverGeoPts.length; i++) {
      const p0 = riverGeoPts[Math.max(0, i - 1)];
      const p1 = riverGeoPts[Math.min(riverGeoPts.length - 1, i + 1)];
      const d = new THREE.Vector3().subVectors(p1, p0).normalize();
      const perp = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(7.5);
      const l = riverGeoPts[i].clone().add(perp);
      const r = riverGeoPts[i].clone().sub(perp);
      riverPos.push(l.x, l.y, l.z, r.x, r.y, r.z);
      if (i < riverGeoPts.length - 1) {
        const b = i * 2;
        riverIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    const riverGeo = new THREE.BufferGeometry();
    riverGeo.setAttribute("position", new THREE.Float32BufferAttribute(riverPos, 3));
    riverGeo.setIndex(riverIdx);
    riverGeo.computeVertexNormals();
    const riverMesh = new THREE.Mesh(
      riverGeo,
      new THREE.MeshStandardMaterial({ color: 0x25749c, roughness: 0.28, metalness: 0.18, side: THREE.DoubleSide })
    );
    scene.add(riverMesh);

    // Bridge concrete parapets where Jl. Tole Iskandar crosses Sungai Sugutamu
    const brY = mainRoadY(298);
    const brMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
    for (const side of [-8.2, 8.2]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(22, 1.05, 0.55), brMat);
      parapet.position.copy(pt(298, brY + side, 0.55));
      parapet.rotation.y = mainRoadAngle(298);
      scene.add(parapet);
    }

    // 3. Textured Roadways, Sidewalks & Markings
    const texAsphaltMain = makeAsphaltTexture(true);
    const texAsphaltSec = makeAsphaltTexture(false);
    const texSidewalk = makeSidewalkTexture();

    const tolePts = [];
    for (let x = -430; x <= 430; x += 18) tolePts.push([x, mainRoadY(x)]);
    scene.add(createTexturedRibbon(tolePts, 16.4, texSidewalk, 0.08, 0.03)); // Sidewalk + kerb + U-ditch
    scene.add(createTexturedRibbon(tolePts, 12.6, texAsphaltMain, 0.052, 0.06)); // Main 4/2 asphalt

    const ksuPts = [[-380, -210], [-290, -140], [-215, -95], [-165, -48], KSU_XY];
    scene.add(createTexturedRibbon(ksuPts, 14.2, texSidewalk, 0.08, 0.025));
    scene.add(createTexturedRibbon(ksuPts, 11.2, texAsphaltSec, 0.055, 0.055));

    const griyaPts = [[-155, 220], [-142, 110], KSU_XY];
    scene.add(createTexturedRibbon(griyaPts, 8.0, texAsphaltSec, 0.06, 0.048, 0xdbe3ec));

    const rsPts = [[106, -320], [116, -200], [123, -105], RS_XY];
    scene.add(createTexturedRibbon(rsPts, 12.2, texSidewalk, 0.08, 0.025));
    scene.add(createTexturedRibbon(rsPts, 9.6, texAsphaltSec, 0.055, 0.055));

    const setiaPts = [[142, 200], [136, 95], RS_XY];
    scene.add(createTexturedRibbon(setiaPts, 7.0, texAsphaltSec, 0.06, 0.048, 0xdbe3ec));

    const gemaPts = [[-36, -210], [-32, -105], [-26, mainRoadY(-26)]];
    scene.add(createTexturedRibbon(gemaPts, 7.2, texAsphaltSec, 0.06, 0.048, 0xdbe3ec));

    // Smooth asphalt junction aprons + Yellow Box Junction at KSU & Raden Saleh
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x2b323d, roughness: 0.88 });
    const ybjMat = new THREE.MeshBasicMaterial({ map: makeYellowBoxTexture(), transparent: true, opacity: 0.88 });
    for (const [jx, jy] of [KSU_XY, RS_XY]) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 0.05, 24), apronMat);
      pad.position.copy(pt(jx, jy, 0.045));
      pad.receiveShadow = true;
      scene.add(pad);

      const ybj = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 11.5), ybjMat);
      ybj.rotation.x = -Math.PI / 2;
      ybj.rotation.z = mainRoadAngle(jx);
      ybj.position.copy(pt(jx, jy, 0.085));
      scene.add(ybj);
    }

    // Zebra Crosses + Stop Lines + Directional Lane Arrows
    const zMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    function addZebraAndStopLine(dx, dy, angleRad, span = 11.8, stopOffsetX = -3.4) {
      const g = new THREE.Group();
      for (let t = -span / 2 + 0.7; t < span / 2; t += 1.35) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.65), zMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(0, 0.085, t);
        g.add(stripe);
      }
      if (stopOffsetX !== 0) {
        const stopLine = new THREE.Mesh(new THREE.PlaneGeometry(0.45, span * 0.48), zMat);
        stopLine.rotation.x = -Math.PI / 2;
        stopLine.position.set(stopOffsetX, 0.086, stopOffsetX < 0 ? span * 0.25 : -span * 0.25);
        g.add(stopLine);
      }
      g.position.copy(pt(dx, dy, 0));
      g.rotation.y = angleRad;
      scene.add(g);
    }
    addZebraAndStopLine(-146, mainRoadY(-146), mainRoadAngle(-146), 11.8, -3.2);
    addZebraAndStopLine(-113, mainRoadY(-113), mainRoadAngle(-113), 11.8, 3.2);
    addZebraAndStopLine(114, mainRoadY(114), mainRoadAngle(114), 11.8, -3.2);
    addZebraAndStopLine(147, mainRoadY(147), mainRoadAngle(147), 11.8, 3.2);
    addZebraAndStopLine(-45, mainRoadY(-45), mainRoadAngle(-45), 11.8, 0); // Pelican Yogya Depok

    // Directional pavement arrows
    const arrStraight = new THREE.MeshBasicMaterial({ map: makeLaneArrowTexture("straight"), transparent: true });
    const arrRight = new THREE.MeshBasicMaterial({ map: makeLaneArrowTexture("right"), transparent: true });
    const arrLeft = new THREE.MeshBasicMaterial({ map: makeLaneArrowTexture("left"), transparent: true });
    function addRoadArrow(dx, dy, rotY, mat) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 4.2), mat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rotY;
      m.position.copy(pt(dx, dy, 0.086));
      scene.add(m);
    }
    // EB arrows approaching KSU and RS
    addRoadArrow(-168, mainRoadY(-168) - 2.4, -Math.PI / 2 + 0.1, arrStraight);
    addRoadArrow(-168, mainRoadY(-168) - 4.5, -Math.PI / 2 + 0.1, arrRight);
    addRoadArrow(92, mainRoadY(92) - 2.4, -Math.PI / 2 + 0.1, arrStraight);
    addRoadArrow(92, mainRoadY(92) - 4.5, -Math.PI / 2 + 0.1, arrRight);
    // WB arrows approaching RS and KSU
    addRoadArrow(170, mainRoadY(170) + 2.4, Math.PI / 2 + 0.1, arrStraight);
    addRoadArrow(-92, mainRoadY(-92) + 2.4, Math.PI / 2 + 0.1, arrStraight);
    addRoadArrow(-92, mainRoadY(-92) + 4.5, Math.PI / 2 + 0.1, arrLeft);

    // 4. Merged 1.109 OSM Buildings with Varied Tropical Facade + Roof Vertex Colors (1 draw call!)
    if (geomData && Array.isArray(geomData.buildings)) {
      const positions = [];
      const normals = [];
      const colors = [];
      const wallPalette = [
        new THREE.Color(0xdbe3ec),
        new THREE.Color(0xe6ded2),
        new THREE.Color(0xcfdbe6),
        new THREE.Color(0xdfd8cf),
        new THREE.Color(0xd2dde8),
      ];
      const roofPalette = [
        new THREE.Color(0x9a4a3a), // genteng terakota Depok
        new THREE.Color(0x64748b), // dak beton
        new THREE.Color(0x7c5344), // coklat tua
        new THREE.Color(0x475569), // abu metal
      ];

      const blds = geomData.buildings;
      for (let i = 0; i < blds.length; i++) {
        const b = blds[i];
        if (!b.poly || b.poly.length < 3) continue;
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (const [bx, by] of b.poly) {
          if (bx < minX) minX = bx;
          if (bx > maxX) maxX = bx;
          if (by < minY) minY = by;
          if (by > maxY) maxY = by;
        }
        const w = Math.max(3.2, Math.min(42, maxX - minX));
        const d = Math.max(3.2, Math.min(42, maxY - minY));
        const h = b.area > 350 ? 10.2 : b.area > 140 ? 7.0 : 4.3 + (i % 3) * 0.65;
        const cx = (minX + maxX) * 0.5;
        const cy = (minY + maxY) * 0.5;

        // Keep roads, landmarks & Sungai Sugutamu completely clear
        if (Math.abs(cy - mainRoadY(cx)) < 12.8 && Math.abs(cx) < 435) continue;
        if (Math.abs(cx - 122) < 11.5 && cy < 20 && cy > -330) continue;
        if (cy < 20 && cy > -220 && Math.abs((cx - -130) - (cy - 14) * 1.15) < 13) continue;
        if (Math.abs(cx - 296) < 14) continue;
        if (Math.hypot(cx - -45, cy - 36) < 29) continue; // Yogya Depok
        if (Math.hypot(cx - 245, cy - 18) < 24) continue; // Masjid Baiturrahman
        if (Math.hypot(cx - -225, cy - 34) < 22) continue; // SPBU

        const box = new THREE.BoxGeometry(w * 0.9, h, d * 0.9);
        box.translate(cx, h * 0.5, -cy);
        const nonIdx = box.toNonIndexed();
        const pArr = nonIdx.attributes.position.array;
        const nArr = nonIdx.attributes.normal.array;
        const wallCol = wallPalette[i % wallPalette.length];
        const roofCol = roofPalette[(i * 7) % roofPalette.length];

        for (let k = 0; k < pArr.length; k += 3) {
          positions.push(pArr[k], pArr[k + 1], pArr[k + 2]);
          normals.push(nArr[k], nArr[k + 1], nArr[k + 2]);
          // Top face normal has ny > 0.7 -> apply terracotta/roof tint
          const c = nArr[k + 1] > 0.7 ? roofCol : wallCol;
          colors.push(c.r, c.g, c.b);
        }
      }

      const mergedGeo = new THREE.BufferGeometry();
      mergedGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      mergedGeo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      mergedGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      const bMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.82,
        metalness: 0.06,
      });
      refs.osmBuildingsMesh = new THREE.Mesh(mergedGeo, bMat);
      refs.osmBuildingsMesh.castShadow = true;
      refs.osmBuildingsMesh.receiveShadow = true;
      scene.add(refs.osmBuildingsMesh);
    }

    // 5. Detailed Iconic Landmarks Depok
    // 5A. Yogya Depok Mall / Supermarket
    const yogya = new THREE.Group();
    const yApron = new THREE.Mesh(new THREE.BoxGeometry(52, 0.14, 34), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 }));
    yApron.position.set(0, 0.07, 4);
    yogya.add(yApron);
    const yBody = new THREE.Mesh(new THREE.BoxGeometry(44, 11.5, 25), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 }));
    yBody.position.y = 5.75;
    yBody.castShadow = true;
    yogya.add(yBody);
    const yGlass = new THREE.Mesh(new THREE.BoxGeometry(36, 4.2, 0.35), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.18, metalness: 0.5 }));
    yGlass.position.set(0, 3.0, 12.6);
    yogya.add(yGlass);
    const yCanopy = new THREE.Mesh(new THREE.BoxGeometry(22, 0.55, 5.2), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4 }));
    yCanopy.position.set(0, 5.4, 15.0);
    yogya.add(yCanopy);
    const yFascia = new THREE.Mesh(new THREE.BoxGeometry(45.2, 2.4, 26.2), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
    yFascia.position.y = 12.2;
    yogya.add(yFascia);
    const ySign = new THREE.Mesh(
      new THREE.BoxGeometry(19, 3.2, 0.6),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#ea580c", "#ffffff", "YOGYA DEPOK", "TOLE ISKANDAR") })
    );
    ySign.position.set(0, 11.5, 13.4);
    yogya.add(ySign);
    yogya.position.copy(pt(-45, 36, 0));
    yogya.rotation.y = mainRoadAngle(-45);
    scene.add(yogya);

    // 5B. Masjid Jami' Baiturrahman (East of Raden Saleh)
    const masjid = new THREE.Group();
    const mPlinth = new THREE.Mesh(new THREE.BoxGeometry(28, 0.4, 26), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 }));
    mPlinth.position.y = 0.2;
    masjid.add(mPlinth);
    const mBase = new THREE.Mesh(new THREE.BoxGeometry(22, 7.6, 20), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }));
    mBase.position.y = 4.0;
    mBase.castShadow = true;
    masjid.add(mBase);
    const mBand = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.9, 20.6), new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4 }));
    mBand.position.y = 7.7;
    masjid.add(mBand);
    const mDome = new THREE.Mesh(
      new THREE.SphereGeometry(6.6, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x047857, metalness: 0.35, roughness: 0.32 })
    );
    mDome.position.y = 8.0;
    masjid.add(mDome);
    const mFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 }));
    mFinial.position.y = 15.3;
    masjid.add(mFinial);
    const mTower = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.55, 18.5, 12), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
    mTower.position.set(-10.5, 9.25, 8.5);
    mTower.castShadow = true;
    masjid.add(mTower);
    const mTowerDome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x059669 }));
    mTowerDome.position.set(-10.5, 18.5, 8.5);
    masjid.add(mTowerDome);
    masjid.position.copy(pt(245, 18, 0));
    scene.add(masjid);

    // 5C. SPBU Pertamina 34-16416
    const spbu = new THREE.Group();
    const sPad = new THREE.Mesh(new THREE.BoxGeometry(28, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
    sPad.position.y = 0.08;
    spbu.add(sPad);
    const sCanopy = new THREE.Mesh(new THREE.BoxGeometry(22, 1.4, 14), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 }));
    sCanopy.position.y = 5.8;
    sCanopy.castShadow = true;
    spbu.add(sCanopy);
    const sSign = new THREE.Mesh(
      new THREE.BoxGeometry(14, 1.2, 0.25),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#dc2626", "#ffffff", "PERTAMINA", "SPBU 34-16416") })
    );
    sSign.position.set(0, 5.8, 7.12);
    spbu.add(sSign);
    for (const px of [-6.5, 0, 6.5]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 5.5, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      pil.position.set(px, 2.75, 0);
      spbu.add(pil);
      const disp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, 0.8), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      disp.position.set(px, 0.9, 2.1);
      spbu.add(disp);
    }
    const sTotem = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.5, 0.6), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
    sTotem.position.set(12.5, 3.25, 7.5);
    spbu.add(sTotem);
    spbu.position.copy(pt(-225, 34, 0));
    spbu.rotation.y = mainRoadAngle(-225);
    scene.add(spbu);

    // 5D. 2 Halte Biskita Trans Depok
    function createHalte(dx, dy, rotY) {
      const h = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.32, 3.0), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 }));
      deck.position.y = 0.16;
      h.add(deck);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.32, 3.1), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
      roof.position.y = 3.1;
      roof.castShadow = true;
      h.add(roof);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.24, 3.15), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
      stripe.position.y = 2.9;
      h.add(stripe);
      const glassBack = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.5, 0.14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }));
      glassBack.position.set(0, 1.55, -1.25);
      h.add(glassBack);
      for (const px of [-4.4, 0, 4.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.9, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        post.position.set(px, 1.55, -1.2);
        h.add(post);
      }
      h.position.copy(pt(dx, dy, 0));
      h.rotation.y = rotY;
      return h;
    }
    scene.add(createHalte(-88, mainRoadY(-88) + 9.2, mainRoadAngle(-88)));
    scene.add(createHalte(53, mainRoadY(53) + 9.2, mainRoadAngle(53)));

    // 6. InstancedMesh Tropical Trees & LED PJU Streetlights (Ultra-Fast 60 FPS!)
    const treePositions = [];
    const pjuPositions = [];
    for (let x = -345; x <= 345; x += 34) {
      const ry = mainRoadY(x);
      // PJU poles on both sides
      for (const side of [-8.6, 8.6]) {
        pjuPositions.push({ x, y: ry + side, side });
      }
      // Lush tropical trees avoiding junctions and river
      if (Math.abs(x + 130) > 28 && Math.abs(x - 130) > 28 && Math.abs(x - 296) > 22) {
        treePositions.push({ x: x + 12, y: ry - 11.2, scale: 0.85 + ((x * 13) & 7) * 0.06 });
        if (Math.abs(x + 45) > 30 && Math.abs(x + 225) > 26 && Math.abs(x - 245) > 24) {
          treePositions.push({ x: x - 10, y: ry + 11.8, scale: 0.9 + ((x * 7) & 5) * 0.06 });
        }
      }
    }

    // Instanced Trunks & Layered Tropical Canopies
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.0, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 });
    const canopyGeo = new THREE.IcosahedronGeometry(2.35, 1);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x227a3d, roughness: 0.85 });
    const canopyTopGeo = new THREE.IcosahedronGeometry(1.75, 1);
    const canopyTopMat = new THREE.MeshStandardMaterial({ color: 0x35964e, roughness: 0.82 });

    const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const instCanopy = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    const instCanopyTop = new THREE.InstancedMesh(canopyTopGeo, canopyTopMat, treePositions.length);
    instCanopy.castShadow = true;

    const dummy = new THREE.Object3D();
    treePositions.forEach((tp, idx) => {
      const s = tp.scale;
      dummy.position.copy(pt(tp.x, tp.y, 1.5 * s));
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.updateMatrix();
      instTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.copy(pt(tp.x, tp.y, 4.1 * s));
      dummy.scale.set(s * 1.05, s * 0.82, s * 1.05);
      dummy.updateMatrix();
      instCanopy.setMatrixAt(idx, dummy.matrix);

      dummy.position.copy(pt(tp.x + 0.5, tp.y - 0.3, 5.4 * s));
      dummy.scale.set(s * 0.88, s * 0.78, s * 0.88);
      dummy.updateMatrix();
      instCanopyTop.setMatrixAt(idx, dummy.matrix);
    });
    scene.add(instTrunks, instCanopy, instCanopyTop);

    // Instanced LED PJU Streetlights
    const pjuPoleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.8, 7);
    const pjuPoleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55, roughness: 0.4 });
    const pjuLampGeo = new THREE.BoxGeometry(0.75, 0.16, 0.36);
    refs.pjuLampMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfacc15, emissiveIntensity: 0.15 });

    const instPjuPole = new THREE.InstancedMesh(pjuPoleGeo, pjuPoleMat, pjuPositions.length);
    const instPjuLamp = new THREE.InstancedMesh(pjuLampGeo, refs.pjuLampMat, pjuPositions.length);
    pjuPositions.forEach((pp, idx) => {
      dummy.position.copy(pt(pp.x, pp.y, 3.4));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instPjuPole.setMatrixAt(idx, dummy.matrix);

      dummy.position.copy(pt(pp.x, pp.y - Math.sign(pp.side) * 1.15, 6.75));
      dummy.updateMatrix();
      instPjuLamp.setMatrixAt(idx, dummy.matrix);
    });
    scene.add(instPjuPole, instPjuLamp);

    // 7. Dynamic Scenario Infrastructure Groups (Alt 1 / Alt 2 / Alt 3)
    scene.add(refs.laybyGroup, refs.islandsGroup, refs.wideningGroup, refs.signalGroup, refs.heatmapGroup, refs.vehicleGroup);

    // 7A. Bus Lay-by Bays (Alt 1, 2, 3)
    const bayAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.78 });
    const bayBorderMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (const bx of [-88, 53]) {
      const by = mainRoadY(bx) + 7.2;
      const rot = mainRoadAngle(bx);
      const bay = new THREE.Mesh(new THREE.BoxGeometry(19, 0.08, 3.4), bayAsphaltMat);
      bay.position.copy(pt(bx, by, 0.065));
      bay.rotation.y = rot;
      const border = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.09, 0.22), bayBorderMat);
      border.position.copy(pt(bx, by - 1.65, 0.07));
      border.rotation.y = rot;
      refs.laybyGroup.add(bay, border);
    }

    // 7B. Teardrop Channelization Islands (Alt 2 & Alt 3)
    const islKerbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
    const islTurfMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.85 });
    const islBollardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const islGeoOuter = createTeardropIsland(24, 1.5, 0.26);
    const islGeoInner = createTeardropIsland(22.2, 0.92, 0.34);
    for (const ix of [-166, -95, 95, 166]) {
      const iy = mainRoadY(ix);
      const rot = mainRoadAngle(ix);
      const g = new THREE.Group();
      const outer = new THREE.Mesh(islGeoOuter, islKerbMat);
      outer.castShadow = true;
      const inner = new THREE.Mesh(islGeoInner, islTurfMat);
      g.add(outer, inner);
      // Reflective nose bollards
      for (const bx of [-10.8, 10.8]) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 8), islBollardMat);
        bol.position.set(bx, 0.55, 0);
        g.add(bol);
      }
      g.position.copy(pt(ix, iy, 0.05));
      g.rotation.y = rot;
      refs.islandsGroup.add(g);
    }

    // 7C. Widening Asphalt Aprons (Alt 3 only)
    const wideMat = new THREE.MeshStandardMaterial({ color: 0x26303d, roughness: 0.86 });
    for (const [wx, wy] of [KSU_XY, RS_XY]) {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(78, 0.07, 19.5), wideMat);
      apron.position.copy(pt(wx, wy, 0.045));
      apron.rotation.y = mainRoadAngle(wx);
      refs.wideningGroup.add(apron);
    }

    // 7D. 3D APILL Cantilever Gantries at KSU & Raden Saleh
    const gantryPoleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    function createSignalTower(dx, dy, rotY) {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 6.2, 10), gantryPoleMat);
      post.position.y = 3.1;
      post.castShadow = true;
      g.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 0.24), gantryPoleMat);
      arm.position.set(2.2, 5.95, 0);
      g.add(arm);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.0, 0.55), housingMat);
      housing.position.set(3.8, 5.2, 0);
      g.add(housing);

      const cols = [0xef4444, 0xf59e0b, 0x22c55e];
      const bulbs = [];
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshBasicMaterial({ color: cols[i] }));
        b.position.set(3.8, 5.8 - i * 0.58, 0.3);
        g.add(b);
        bulbs.push(b);
      }

      // Pedestrian signal box on pole
      const pedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.35), housingMat);
      pedBox.position.set(0, 2.7, 0.25);
      const pedBulb = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.45), pedMat);
      pedBulb.position.set(0, 2.7, 0.44);
      g.add(pedBox, pedBulb);
      refs.pedSignalMats.push(pedMat);

      g.position.copy(pt(dx, dy, 0));
      g.rotation.y = rotY;
      refs.signalGroup.add(g);
      return bulbs;
    }

    refs.signalBulbs.ksuMain = createSignalTower(KSU_XY[0] - 11.5, KSU_XY[1] - 8.8, mainRoadAngle(KSU_XY[0]));
    refs.signalBulbs.ksuMinor = createSignalTower(KSU_XY[0] + 8.5, KSU_XY[1] - 12.5, Math.PI / 2);
    refs.signalBulbs.rsMain = createSignalTower(RS_XY[0] - 11.5, RS_XY[1] - 8.8, mainRoadAngle(RS_XY[0]));
    refs.signalBulbs.rsMinor = createSignalTower(RS_XY[0] + 8.5, RS_XY[1] - 12.5, Math.PI / 2);

    // 7E. Heatmap Queue Indicators
    const hmGeo = new THREE.PlaneGeometry(88, 12.6);
    const hmKsu = new THREE.Mesh(hmGeo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.32, side: THREE.DoubleSide }));
    hmKsu.rotation.x = -Math.PI / 2;
    hmKsu.rotation.z = mainRoadAngle(KSU_XY[0]);
    hmKsu.position.copy(pt(KSU_XY[0] - 46, KSU_XY[1] + 5, 0.12));

    const hmRs = new THREE.Mesh(hmGeo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.32, side: THREE.DoubleSide }));
    hmRs.rotation.x = -Math.PI / 2;
    hmRs.rotation.z = mainRoadAngle(RS_XY[0]);
    hmRs.position.copy(pt(RS_XY[0] - 46, RS_XY[1] + 5, 0.12));
    refs.heatmapGroup.add(hmKsu, hmRs);
    refs.heatmapGroup.userData = { hmKsu, hmRs };

    // 8. 3D Landmark Anchors for HTML labels
    refs.labelAnchors = [
      { text: "Simpang KSU (Titik 2)", pos: pt(KSU_XY[0], KSU_XY[1], 9.5) },
      { text: "Yogya Depok", pos: pt(-45, 36, 16) },
      { text: "Halte Biskita Trans Depok", pos: pt(53, mainRoadY(53) + 9.2, 5.2) },
      { text: "Simpang Raden Saleh (Titik 1)", pos: pt(RS_XY[0], RS_XY[1], 9.5) },
      { text: "Masjid Jami' Baiturrahman", pos: pt(245, 18, 18) },
      { text: "SPBU 34-16416", pos: pt(-225, 34, 9.5) },
      { text: "Sungai Sugutamu", pos: pt(298, mainRoadY(298) - 18, 4.5) },
    ];

    return refs;
  }

  function applySceneLighting(mode, scene, lights, worldRefs) {
    const { sunLight, hemiLight, ambientLight } = lights;
    if (mode === "day") {
      scene.background = new THREE.Color(0xc2dcf2);
      scene.fog = new THREE.FogExp2(0xc2dcf2, 0.00072);
      sunLight.color.setHex(0xfffaf0);
      sunLight.intensity = 0.92;
      sunLight.position.set(150, 230, 120);
      hemiLight.color.setHex(0xe8f4fd);
      hemiLight.groundColor.setHex(0x5b7060);
      hemiLight.intensity = 0.58;
      ambientLight.intensity = 0.26;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0xa8bfa2);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 0.1;
    } else if (mode === "sunset") {
      scene.background = new THREE.Color(0x3a2d4c);
      scene.fog = new THREE.FogExp2(0x3a2d4c, 0.00095);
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
      scene.fog = new THREE.FogExp2(0x0b1324, 0.00105);
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.45;
      sunLight.position.set(60, 180, 90);
      hemiLight.color.setHex(0x334155);
      hemiLight.groundColor.setHex(0x0f172a);
      hemiLight.intensity = 0.42;
      ambientLight.intensity = 0.30;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0x1a2634);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.emissiveIntensity = 1.9;
    }
  }

  window.SIM3D.World = {
    KSU_XY,
    RS_XY,
    pt,
    mainRoadY,
    mainRoadAngle,
    buildWorld,
    applySceneLighting,
  };
})();
