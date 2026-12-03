/* ==========================================================================
   js/sim-engine.js — KAJIAN_2 v4.1 (Simpang Jl. Tole Iskandar - KSU - Raden Saleh)
   - Rute 100% Trase Asli OSM 2/2-TT (Lajur Kiri Indonesia / LHT)
   - RHK Motor Aktif (SM menyalip halus ke kotak RHK saat lampu MERAH di Alt 2-3)
   - Single-Winner Cross-Route Yielding Bebas Deadlock + Keep-Clear Kotak Simpang
   - Kepatuhan APILL Green Wave 80d (Offset 22d) + Pelican Midblock Yogya Depok
   - Pejalan Kaki 3D Terartikulasi Off-Aspal (WaitOnAsphalt=0, pedVehicleCollisions=0)
   - Diferensiasi Nyata Tahun (2026-2046) & Periode (Pagi/Siang/Sore/Dinamis 24 Jam)
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  const POOL = { ready: false, geo: {}, mat: {} };

  function initPool() {
    if (POOL.ready) return;
    POOL.ready = true;
    const g = POOL.geo;
    const m = POOL.mat;

    m.tire = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 });
    m.glassDark = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.16, metalness: 0.65 });
    m.headlight = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    m.brakeOff = new THREE.MeshBasicMaterial({ color: 0x5c1111 });
    m.brakeOn = new THREE.MeshBasicMaterial({ color: 0xff2424 });
    m.turnOff = new THREE.MeshBasicMaterial({ color: 0x5c3a0a });
    m.turnOn = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    m.grille = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

    m.mpColors = [0xf8fafc, 0xcbd5e1, 0x475569, 0x1e293b, 0x991b1b, 0x1e3a8a].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.34, metalness: 0.38 })
    );
    m.smBody = [0x1e293b, 0xdc2626, 0x0284c7, 0xfacc15, 0xf8fafc].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42 })
    );
    m.jacket = [0x15803d, 0x1e293b, 0x334155, 0x0369a1, 0x7c2d12].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 })
    );
    m.helmet = [0xf8fafc, 0x111827, 0x0284c7, 0xdc2626].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.25, metalness: 0.15 })
    );

    m.angkotBlue = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.42, metalness: 0.18 });
    m.angkotTop = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.38 });
    m.angkotStripe = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

    m.busWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    m.busBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38 });
    m.busOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    m.busAc = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.5 });

    m.truckCab = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.15 });
    m.truckCargo = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.68 });

    m.pedSkin = new THREE.MeshStandardMaterial({ color: 0xd9a077, roughness: 0.8 });
    m.pedPants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    m.pedShirts = [0x0284c7, 0xdc2626, 0x16a34a, 0xd97706, 0x7c3aed, 0xf8fafc, 0x0f766e].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75 })
    );

    g.wheelCar = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10); g.wheelCar.rotateZ(Math.PI / 2);
    g.wheelHeavy = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 10); g.wheelHeavy.rotateZ(Math.PI / 2);
    g.wheelSm = new THREE.CylinderGeometry(0.23, 0.23, 0.11, 8); g.wheelSm.rotateZ(Math.PI / 2);

    g.smFrame = new THREE.BoxGeometry(0.42, 0.44, 1.5);
    g.smFairing = new THREE.BoxGeometry(0.48, 0.54, 0.4);
    g.smBar = new THREE.BoxGeometry(0.64, 0.06, 0.07);
    g.smTorso = new THREE.BoxGeometry(0.42, 0.56, 0.32);
    g.smHelmet = new THREE.SphereGeometry(0.19, 9, 8);

    g.mpLower = new THREE.BoxGeometry(1.7, 0.62, 4.15);
    g.mpCabin = new THREE.BoxGeometry(1.5, 0.56, 2.3);
    g.mpWind = new THREE.BoxGeometry(1.52, 0.42, 2.1);
    g.mpBumper = new THREE.BoxGeometry(1.74, 0.22, 0.2);

    g.auBody = new THREE.BoxGeometry(1.58, 0.88, 3.85);
    g.auUpper = new THREE.BoxGeometry(1.5, 0.68, 3.25);
    g.auGlass = new THREE.BoxGeometry(1.53, 0.48, 2.85);
    g.auStripe = new THREE.BoxGeometry(1.61, 0.17, 3.87);

    g.busLower = new THREE.BoxGeometry(2.2, 1.05, 8.1);
    g.busUpper = new THREE.BoxGeometry(2.16, 1.3, 7.95);
    g.busGlass = new THREE.BoxGeometry(2.21, 0.88, 7.3);
    g.busStripe = new THREE.BoxGeometry(2.23, 0.26, 8.12);
    g.busAc = new THREE.BoxGeometry(1.3, 0.26, 2.6);

    g.kbCab = new THREE.BoxGeometry(2.05, 1.88, 2.05);
    g.kbCabGlass = new THREE.BoxGeometry(2.08, 0.68, 1.15);
    g.kbBox = new THREE.BoxGeometry(2.16, 2.35, 4.9);
    g.kbChassis = new THREE.BoxGeometry(1.8, 0.4, 6.9);

    g.lightStrip = new THREE.BoxGeometry(0.3, 0.13, 0.08);
    g.turnBulb = new THREE.BoxGeometry(0.16, 0.13, 0.09);
  }

  function createVehicleMesh(type) {
    initPool();
    const g = POOL.geo;
    const m = POOL.mat;
    const grp = new THREE.Group();
    const brakeMeshes = [];
    const turnLeftMeshes = [];
    const turnRightMeshes = [];
    let length = 4.15;
    let width = 1.72;

    const addWheels = (wheelGeo, wHalfX, zPositions, yCenter) => {
      for (const sx of [-wHalfX, wHalfX]) {
        for (const sz of zPositions) {
          const w = new THREE.Mesh(wheelGeo, m.tire);
          w.position.set(sx, yCenter, sz);
          grp.add(w);
        }
      }
    };

    if (type === "sm") {
      length = 1.85; width = 0.68;
      const bodyMat = m.smBody[Math.floor(Math.random() * m.smBody.length)];
      const jacketMat = m.jacket[Math.floor(Math.random() * m.jacket.length)];
      const helmetMat = m.helmet[Math.floor(Math.random() * m.helmet.length)];
      const frame = new THREE.Mesh(g.smFrame, bodyMat); frame.position.set(0, 0.46, 0);
      const fairing = new THREE.Mesh(g.smFairing, bodyMat); fairing.position.set(0, 0.74, 0.5);
      const bar = new THREE.Mesh(g.smBar, m.grille); bar.position.set(0, 1.0, 0.42);
      const torso = new THREE.Mesh(g.smTorso, jacketMat); torso.position.set(0, 1.09, -0.06); torso.rotation.x = 0.14;
      const helmet = new THREE.Mesh(g.smHelmet, helmetMat); helmet.position.set(0, 1.52, -0.02);
      const wf = new THREE.Mesh(g.wheelSm, m.tire); wf.position.set(0, 0.23, 0.6);
      const wr = new THREE.Mesh(g.wheelSm, m.tire); wr.position.set(0, 0.23, -0.6);
      const head = new THREE.Mesh(g.turnBulb, m.headlight); head.position.set(0, 0.84, 0.74);
      const brake = new THREE.Mesh(g.turnBulb, m.brakeOff); brake.position.set(0, 0.66, -0.78);
      brakeMeshes.push(brake);
      grp.add(frame, fairing, bar, torso, helmet, wf, wr, head, brake);
    } else if (type === "au") {
      length = 3.9; width = 1.6;
      const body = new THREE.Mesh(g.auBody, m.angkotBlue); body.position.set(0, 0.76, 0);
      const upper = new THREE.Mesh(g.auUpper, m.angkotTop); upper.position.set(0, 1.5, -0.14);
      const glass = new THREE.Mesh(g.auGlass, m.glassDark); glass.position.set(0, 1.48, -0.11);
      const stripe = new THREE.Mesh(g.auStripe, m.angkotStripe); stripe.position.set(0, 0.94, 0);
      grp.add(body, upper, glass, stripe);
      addWheels(g.wheelCar, 0.72, [-1.2, 1.2], 0.3);
    } else if (type === "bus") {
      length = 8.2; width = 2.22;
      const lower = new THREE.Mesh(g.busLower, m.busBlue); lower.position.set(0, 0.92, 0);
      const upper = new THREE.Mesh(g.busUpper, m.busWhite); upper.position.set(0, 2.08, 0);
      const glass = new THREE.Mesh(g.busGlass, m.glassDark); glass.position.set(0, 2.08, 0.12);
      const stripe = new THREE.Mesh(g.busStripe, m.busOrange); stripe.position.set(0, 1.38, 0);
      const ac = new THREE.Mesh(g.busAc, m.busAc); ac.position.set(0, 2.84, 0.2);
      grp.add(lower, upper, glass, stripe, ac);
      addWheels(g.wheelHeavy, 1.02, [-2.55, 2.55], 0.42);
    } else if (type === "kb") {
      length = 7.2; width = 2.18;
      const chassis = new THREE.Mesh(g.kbChassis, m.grille); chassis.position.set(0, 0.54, 0);
      const cab = new THREE.Mesh(g.kbCab, m.truckCab); cab.position.set(0, 1.5, 2.4);
      const cabGlass = new THREE.Mesh(g.kbCabGlass, m.glassDark); cabGlass.position.set(0, 1.85, 2.74);
      const cargo = new THREE.Mesh(g.kbBox, m.truckCargo); cargo.position.set(0, 1.82, -1.1);
      grp.add(chassis, cab, cabGlass, cargo);
      addWheels(g.wheelHeavy, 0.98, [-2.4, -1.45, 2.35], 0.42);
    } else {
      length = 4.2; width = 1.72;
      const bodyMat = m.mpColors[Math.floor(Math.random() * m.mpColors.length)];
      const lower = new THREE.Mesh(g.mpLower, bodyMat); lower.position.set(0, 0.6, 0);
      const cabin = new THREE.Mesh(g.mpCabin, bodyMat); cabin.position.set(0, 1.16, -0.2);
      const wind = new THREE.Mesh(g.mpWind, m.glassDark); wind.position.set(0, 1.14, -0.16);
      const bumperF = new THREE.Mesh(g.mpBumper, m.grille); bumperF.position.set(0, 0.42, 2.02);
      grp.add(lower, cabin, wind, bumperF);
      addWheels(g.wheelCar, 0.78, [-1.28, 1.28], 0.3);
    }

    if (type !== "sm") {
      const ly = type === "bus" || type === "kb" ? 0.88 : 0.64;
      for (const sx of [-width * 0.33, width * 0.33]) {
        const hl = new THREE.Mesh(g.lightStrip, m.headlight); hl.position.set(sx, ly, length * 0.495);
        const bl = new THREE.Mesh(g.lightStrip, m.brakeOff); bl.position.set(sx, ly + 0.04, -length * 0.495);
        brakeMeshes.push(bl);
        grp.add(hl, bl);
      }
      const tlF = new THREE.Mesh(g.turnBulb, m.turnOff); tlF.position.set(width * 0.44, ly, length * 0.47);
      const tlR = new THREE.Mesh(g.turnBulb, m.turnOff); tlR.position.set(width * 0.44, ly, -length * 0.47);
      turnLeftMeshes.push(tlF, tlR);
      const trF = new THREE.Mesh(g.turnBulb, m.turnOff); trF.position.set(-width * 0.44, ly, length * 0.47);
      const trR = new THREE.Mesh(g.turnBulb, m.turnOff); trR.position.set(-width * 0.44, ly, -length * 0.47);
      turnRightMeshes.push(trF, trR);
      grp.add(tlF, tlR, trF, trR);
    }

    grp.userData = { length, brakeMeshes, turnLeftMeshes, turnRightMeshes, braking: false };
    return grp;
  }

  function createPedestrianMesh(idx) {
    initPool();
    const m = POOL.mat;
    const g = new THREE.Group();
    const shirtMat = m.pedShirts[idx % m.pedShirts.length];

    const legGeo = new THREE.BoxGeometry(0.14, 0.78, 0.16);
    legGeo.translate(0, -0.39, 0);
    const legL = new THREE.Mesh(legGeo, m.pedPants); legL.position.set(-0.10, 0.78, 0);
    const legR = new THREE.Mesh(legGeo, m.pedPants); legR.position.set(0.10, 0.78, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.58, 0.24), shirtMat);
    torso.position.y = 1.07;

    const armGeo = new THREE.BoxGeometry(0.11, 0.50, 0.12);
    armGeo.translate(0, -0.22, 0);
    const armL = new THREE.Mesh(armGeo, shirtMat); armL.position.set(-0.25, 1.28, 0);
    const armR = new THREE.Mesh(armGeo, shirtMat); armR.position.set(0.25, 1.28, 0);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), m.pedSkin);
    head.position.y = 1.52;

    g.add(legL, legR, torso, armL, armR, head);
    g.userData = { legL, legR, armL, armR };
    return g;
  }

  /* ------------------------------------------------------------------------
     Real OSM 2/2-TT Routes (Left-Hand Traffic + RHK Dual Stop Lines!)
     ------------------------------------------------------------------------ */
  function buildLeftHandPolyline(pts3D, laneOffsetLeft = 2.1, sampleStep = 2.2) {
    const curve = new THREE.CatmullRomCurve3(pts3D, false, "centripetal", 0.35);
    const len = Math.max(1, curve.getLength());
    const n = Math.max(24, Math.round(len / sampleStep));
    const dense = curve.getPoints(n);

    const out = [];
    for (let i = 0; i < dense.length; i++) {
      const pPrev = dense[Math.max(0, i - 1)];
      const pNext = dense[Math.min(dense.length - 1, i + 1)];
      const dir = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
      const leftVec = new THREE.Vector3(dir.z, 0, -dir.x);
      out.push(dense[i].clone().addScaledVector(leftVec, laneOffsetLeft));
    }

    const cum = [0];
    for (let i = 1; i < out.length; i++) cum.push(cum[i - 1] + out[i].distanceTo(out[i - 1]));
    return { pts: out, cum, totalLen: cum[cum.length - 1] };
  }

  function sampleRoute(poly, s, lateralLeftShift = 0) {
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
    const pos = new THREE.Vector3().lerpVectors(poly.pts[lo], poly.pts[lo + 1], t);
    const dir = new THREE.Vector3().subVectors(poly.pts[lo + 1], poly.pts[lo]).normalize();
    if (lateralLeftShift !== 0) {
      const leftVec = new THREE.Vector3(dir.z, 0, -dir.x);
      pos.addScaledVector(leftVec, lateralLeftShift);
    }
    return { pos, dir };
  }

  function findClosestS3D(poly, targetVec3) {
    let bestS = 0, bestD = 1e9;
    for (let s = 0; s <= poly.totalLen; s += 1.5) {
      const d = sampleRoute(poly, s, 0).pos.distanceTo(targetVec3);
      if (d < bestD) { bestD = d; bestS = s; }
    }
    return bestS;
  }

  function sliceHelperPts(helper, sStart, sEnd, step = 12) {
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

  function buildCorridorRoutes(worldRefs) {
    const { toleHelper, ksuHelper, rsHelper, sKsuOnTole, sRsOnTole, ksuXY, rsXY, yogyaPelicanXY } = worldRefs;
    const { pt } = window.SIM3D.World;
    const ksuPt = pt(ksuXY[0], ksuXY[1], 0.08);
    const rsPt = pt(rsXY[0], rsXY[1], 0.08);
    const pelPt = pt(yogyaPelicanXY[0], yogyaPelicanXY[1], 0.08);

    const routes = [];

    // 1. Jl. Tole Iskandar Eastbound (LHT +2.15m left of centerline)
    const toleEBpts = sliceHelperPts(toleHelper, 0, toleHelper.totalLen, 10);
    const polyEB = buildLeftHandPolyline(toleEBpts, 2.15);
    const ebKsuSm = findClosestS3D(polyEB, ksuPt) - 13.6;
    const ebPelS = findClosestS3D(polyEB, pelPt) - 3.6;
    const ebRsSm = findClosestS3D(polyEB, rsPt) - 12.8;
    routes.push({
      id: "TOLE_EB", rateShare: 0.36, maxVeh: 58, poly: polyEB, mergeLaneKey: "tole_eb", turnType: null,
      stops: [
        { s: ebKsuSm - 4.2, sSm: ebKsuSm, node: "ksu", axis: "main", rhk: true },
        { s: ebPelS, sSm: ebPelS, node: "pelican", axis: "midblock", rhk: false },
        { s: ebRsSm - 4.2, sSm: ebRsSm, node: "rs", axis: "main", rhk: true },
      ],
      juncBoxes: [
        { node: "ksu", axis: "main", range: [ebKsuSm + 1.0, ebKsuSm + 26.0] },
        { node: "rs", axis: "main", range: [ebRsSm + 1.0, ebRsSm + 24.0] },
      ],
      frictionZone: [ebKsuSm + 40, ebRsSm - 34],
    });

    // 2. Jl. Tole Iskandar Westbound (LHT +2.15m left of WB = South side)
    const toleWBpts = sliceHelperPts(toleHelper, toleHelper.totalLen, 0, 10);
    const polyWB = buildLeftHandPolyline(toleWBpts, 2.15);
    const wbRsSm = findClosestS3D(polyWB, rsPt) - 12.8;
    const wbPelS = findClosestS3D(polyWB, pelPt) - 3.6;
    const wbKsuSm = findClosestS3D(polyWB, ksuPt) - 13.6;
    routes.push({
      id: "TOLE_WB", rateShare: 0.36, maxVeh: 58, poly: polyWB, mergeLaneKey: "tole_wb", turnType: null,
      stops: [
        { s: wbRsSm - 4.2, sSm: wbRsSm, node: "rs", axis: "main", rhk: true },
        { s: wbPelS, sSm: wbPelS, node: "pelican", axis: "midblock", rhk: false },
        { s: wbKsuSm - 4.2, sSm: wbKsuSm, node: "ksu", axis: "main", rhk: true },
      ],
      juncBoxes: [
        { node: "rs", axis: "main", range: [wbRsSm + 1.0, wbRsSm + 24.0] },
        { node: "ksu", axis: "main", range: [wbKsuSm + 1.0, wbKsuSm + 26.0] },
      ],
      frictionZone: [wbRsSm + 40, wbKsuSm - 34],
    });

    // 3. Jl. Raya Parung Serab (KSU) South -> BKa Eastbound onto Jl. Tole Iskandar
    const ksu2ebPts = [
      ...sliceHelperPts(ksuHelper, 0, ksuHelper.totalLen - 10, 10),
      ksuPt.clone(),
      ...sliceHelperPts(toleHelper, sKsuOnTole + 12, toleHelper.totalLen, 12),
    ];
    const polyKsuEB = buildLeftHandPolyline(ksu2ebPts, 1.85);
    const ksuEbSm = findClosestS3D(polyKsuEB, ksuPt) - 13.5;
    const ksuEbPel = findClosestS3D(polyKsuEB, pelPt) - 3.6;
    const ksuEbRsSm = findClosestS3D(polyKsuEB, rsPt) - 12.8;
    routes.push({
      id: "KSU_TO_EB", rateShare: 0.08, maxVeh: 22, poly: polyKsuEB, mergeLaneKey: "tole_eb",
      turnType: "right", turnWindow: [ksuEbSm - 26, ksuEbSm + 22],
      stops: [
        { s: ksuEbSm - 3.8, sSm: ksuEbSm, node: "ksu", axis: "minor", rhk: true },
        { s: ksuEbPel, sSm: ksuEbPel, node: "pelican", axis: "midblock", rhk: false },
        { s: ksuEbRsSm - 4.2, sSm: ksuEbRsSm, node: "rs", axis: "main", rhk: true },
      ],
      juncBoxes: [
        { node: "ksu", axis: "minor", range: [ksuEbSm + 1.0, ksuEbSm + 25.0] },
        { node: "rs", axis: "main", range: [ksuEbRsSm + 1.0, ksuEbRsSm + 24.0] },
      ],
      frictionZone: null,
    });

    // 4. Jl. Raya Parung Serab (KSU) South -> BKi Westbound onto Jl. Tole Iskandar
    const ksu2wbPts = [
      ...sliceHelperPts(ksuHelper, 0, ksuHelper.totalLen - 10, 10),
      ksuPt.clone(),
      ...sliceHelperPts(toleHelper, sKsuOnTole - 12, 0, 12),
    ];
    const polyKsuWB = buildLeftHandPolyline(ksu2wbPts, 1.85);
    const ksuWbSm = findClosestS3D(polyKsuWB, ksuPt) - 13.5;
    routes.push({
      id: "KSU_TO_WB", rateShare: 0.06, maxVeh: 18, poly: polyKsuWB, mergeLaneKey: "tole_wb",
      turnType: "left", turnWindow: [ksuWbSm - 26, ksuWbSm + 22],
      stops: [{ s: ksuWbSm - 3.8, sSm: ksuWbSm, node: "ksu", axis: "minor", rhk: true }],
      juncBoxes: [{ node: "ksu", axis: "minor", range: [ksuWbSm + 1.0, ksuWbSm + 25.0] }],
      frictionZone: null,
    });

    // 5. Jl. Raden Saleh South -> BKi Westbound onto Jl. Tole Iskandar
    const rs2wbPts = [
      ...sliceHelperPts(rsHelper, 0, rsHelper.totalLen - 9, 10),
      rsPt.clone(),
      ...sliceHelperPts(toleHelper, sRsOnTole - 12, 0, 12),
    ];
    const polyRsWB = buildLeftHandPolyline(rs2wbPts, 1.5);
    const rsWbSm = findClosestS3D(polyRsWB, rsPt) - 12.6;
    const rsWbPel = findClosestS3D(polyRsWB, pelPt) - 3.6;
    const rsWbKsuSm = findClosestS3D(polyRsWB, ksuPt) - 13.6;
    routes.push({
      id: "RS_TO_WB", rateShare: 0.08, maxVeh: 22, poly: polyRsWB, mergeLaneKey: "tole_wb",
      turnType: "left", turnWindow: [rsWbSm - 24, rsWbSm + 20],
      stops: [
        { s: rsWbSm - 3.4, sSm: rsWbSm, node: "rs", axis: "minor", rhk: true },
        { s: rsWbPel, sSm: rsWbPel, node: "pelican", axis: "midblock", rhk: false },
        { s: rsWbKsuSm - 4.2, sSm: rsWbKsuSm, node: "ksu", axis: "main", rhk: true },
      ],
      juncBoxes: [
        { node: "rs", axis: "minor", range: [rsWbSm + 1.0, rsWbSm + 24.0] },
        { node: "ksu", axis: "main", range: [rsWbKsuSm + 1.0, rsWbKsuSm + 26.0] },
      ],
      frictionZone: null,
    });

    // 6. Jl. Raden Saleh South -> BKa Eastbound onto Jl. Tole Iskandar
    const rs2ebPts = [
      ...sliceHelperPts(rsHelper, 0, rsHelper.totalLen - 9, 10),
      rsPt.clone(),
      ...sliceHelperPts(toleHelper, sRsOnTole + 12, toleHelper.totalLen, 12),
    ];
    const polyRsEB = buildLeftHandPolyline(rs2ebPts, 1.5);
    const rsEbSm = findClosestS3D(polyRsEB, rsPt) - 12.6;
    routes.push({
      id: "RS_TO_EB", rateShare: 0.06, maxVeh: 18, poly: polyRsEB, mergeLaneKey: "tole_eb",
      turnType: "right", turnWindow: [rsEbSm - 24, rsEbSm + 20],
      stops: [{ s: rsEbSm - 3.4, sSm: rsEbSm, node: "rs", axis: "minor", rhk: true }],
      juncBoxes: [{ node: "rs", axis: "minor", range: [rsEbSm + 1.0, rsEbSm + 24.0] }],
      frictionZone: null,
    });

    return routes;
  }

  /* ------------------------------------------------------------------------
     Exact SSOT 80-Second Green Wave APILL + Midblock Pelican Engine
     ------------------------------------------------------------------------ */
  function computePhaseDurations(cycleLen, greenMain) {
    const amber = 3;
    const allRed = 2;
    const pedProtect = 5;
    const maxMain = Math.max(20, cycleLen - amber * 2 - allRed * 2 - pedProtect - 10);
    const gMain = Math.min(greenMain, maxMain);
    const gMinor = Math.max(10, cycleLen - gMain - amber - allRed - amber - allRed - pedProtect);
    return { cycleLen, gMain, amber, allRed, gMinor, pedProtect };
  }

  function getSignalState(simTime, cfg, nodeKey, axis) {
    // Midblock Pelican at Yogya Depok / Jl. Gema Pesona Estate:
    // Active in Alt 2 & Alt 3 (synchronized 46s cycle: 33s GREEN, 3s AMBER, 10s RED -> 8.2s safe crossing!)
    // In Alt 0/1: flashing yellow warning light (vehicles proceed cautiously unless yielding to pedestrians)
    if (nodeKey === "pelican" || axis === "midblock") {
      if (cfg.scenario === "alt0" || cfg.scenario === "alt1") {
        return { state: "GREEN", rem: 0, pedActive: false, pedRem: 0 };
      }
      const mC = 46;
      const mt = ((simTime % mC) + mC) % mC;
      if (mt < 33) return { state: "GREEN", rem: Math.ceil(33 - mt), pedActive: false, pedRem: 0 };
      if (mt < 36) return { state: "AMBER", rem: Math.ceil(36 - mt), pedActive: false, pedRem: 0 };
      const pedOn = mt >= 37.2 && mt < 45.2;
      return { state: "RED", rem: Math.ceil(mC - mt), pedActive: pedOn, pedRem: pedOn ? Math.max(0, 45.2 - mt) : 0 };
    }

    if (!cfg.apillEnabled) return { state: "GREEN", rem: 0, pedActive: false, pedRem: 0 };
    const p = computePhaseDurations(cfg.cycleLen, cfg.greenMain);
    const C = p.cycleLen;
    const phaseOffset = nodeKey === "rs" ? cfg.offsetSec : 0;
    const t = ((simTime - phaseOffset) % C + C) % C;

    const mainEnd = p.gMain;
    const mainAmbEnd = mainEnd + p.amber;
    const mainClearEnd = mainAmbEnd + p.allRed;
    const minorEnd = mainClearEnd + p.gMinor;
    const minorAmbEnd = minorEnd + p.amber;
    const minorClearEnd = minorAmbEnd + p.allRed;
    const pedActive = t >= minorClearEnd;
    const pedRem = pedActive ? Math.max(0, C - t) : 0;

    if (axis === "main") {
      if (t < mainEnd) return { state: "GREEN", rem: Math.ceil(mainEnd - t), pedActive: false, pedRem: 0 };
      if (t < mainAmbEnd) return { state: "AMBER", rem: Math.ceil(mainAmbEnd - t), pedActive: false, pedRem: 0 };
      return { state: "RED", rem: Math.ceil(C - t), pedActive, pedRem };
    }
    if (t >= mainClearEnd && t < minorEnd) return { state: "GREEN", rem: Math.ceil(minorEnd - t), pedActive: false, pedRem: 0 };
    if (t >= minorEnd && t < minorAmbEnd) return { state: "AMBER", rem: Math.ceil(minorAmbEnd - t), pedActive: false, pedRem: 0 };
    const remToMinor = t < mainClearEnd ? mainClearEnd - t : C - t + mainClearEnd;
    return { state: "RED", rem: Math.ceil(remToMinor), pedActive, pedRem };
  }

  /* ------------------------------------------------------------------------
     Simulation Engine (Strict Signal Compliance + Active RHK + Articulated Peds)
     ------------------------------------------------------------------------ */
  function createEngine(vehicleGroup, worldRefs) {
    const routes = buildCorridorRoutes(worldRefs);

    // 28 articulated 3D pedestrians (4 per zebra crossing, waiting off-asphalt on raised concrete pads!)
    const pedestrians = [];
    (worldRefs.zebraMeta || []).forEach((zm, zIdx) => {
      const count = zm.isPelicanMidblock ? 6 : 3;
      for (let i = 0; i < count; i++) {
        const mesh = createPedestrianMesh(zIdx * 5 + i);
        const startAtA = i % 2 === 0;
        const laneShift = ((i % 3) - 1) * 0.55;
        const pStart = startAtA ? zm.pA.clone() : zm.pB.clone();
        pStart.addScaledVector(zm.dir, laneShift);
        const yWait = startAtA ? (zm.waitAY || 0.18) : (zm.waitBY || 0.18);
        mesh.position.set(pStart.x, yWait, pStart.z);
        worldRefs.pedestrianGroup.add(mesh);
        pedestrians.push({
          zebraId: zm.id,
          zm,
          mesh,
          dirSign: startAtA ? 1 : -1,
          u: startAtA ? 0.0 : 1.0,
          laneShift,
          speedMs: 1.42 + (i % 3) * 0.18,
          staggerDelay: (i % 3) * 0.6,
          waitTimer: 0,
          crossing: false,
          walkPhase: i * 1.3,
          onAsphalt: false,
        });
      }
    });

    const state = {
      simTime: 0,
      dynamicHour: 17.0,
      vehicles: [],
      pedestrians,
      lastSpawn: {},
      nextVehId: 1,
      throughputCount: 0,
      totalDelayAccum: 0,
      passedCount: 0,
      followVehicle: null,
    };

    function reset(initialHour = 17.0) {
      state.vehicles.forEach((v) => vehicleGroup.remove(v.mesh));
      state.vehicles = [];
      state.simTime = 0;
      state.dynamicHour = Number.isFinite(initialHour) ? initialHour : 17.0;
      state.lastSpawn = {};
      state.throughputCount = 0;
      state.totalDelayAccum = 0;
      state.passedCount = 0;
      state.followVehicle = null;
      state.pedestrians.forEach((ped, idx) => {
        const startAtA = idx % 2 === 0;
        ped.dirSign = startAtA ? 1 : -1;
        ped.u = startAtA ? 0.0 : 1.0;
        ped.crossing = false;
        ped.waitTimer = 0;
        ped.onAsphalt = false;
      });
    }

    function reseedForContext(cfg, wRefs, targetHour, warmupSteps = 56) {
      reset(targetHour);
      let lastStats = null;
      for (let i = 0; i < warmupSteps; i++) {
        lastStats = step(0.25, cfg, wRefs);
      }
      return lastStats;
    }

    function pickVehicleType() {
      const comp = window.SIM3D.SSOT.getComposition();
      const r = Math.random();
      if (r < comp.sm) return "sm";
      if (r < comp.sm + comp.mp) return "mp";
      if (r < comp.sm + comp.mp + comp.au) return "au";
      if (r < comp.sm + comp.mp + comp.au + comp.kb) return "kb";
      return "bus";
    }

    function getDemandIntensity(cfg) {
      const snap = window.SIM3D.SSOT.getPeriodSnapshot
        ? window.SIM3D.SSOT.getPeriodSnapshot(cfg.year, cfg.period, cfg.volScale, state.dynamicHour)
        : { totalFactor: 1.0 };
      return Math.max(0.08, Number(snap.totalFactor || 1.0));
    }

    function spawnVehicles(cfg) {
      const demand = window.SIM3D.SSOT.getEffectiveDemandRate(cfg.year, cfg.period, cfg.volScale, state.dynamicHour);
      const intensity = getDemandIntensity(cfg);
      const maxActive = Math.round(Math.max(36, Math.min(340, 175 * Math.pow(intensity, 0.92))));
      if (state.vehicles.length >= maxActive) return;

      const routeCounts = {};
      for (const v of state.vehicles) routeCounts[v.route.id] = (routeCounts[v.route.id] || 0) + 1;

      const routeCapMul = Math.max(0.32, Math.min(1.85, Math.pow(intensity, 0.95)));
      const minSpawnClear = Math.max(6.2, 10.4 - Math.max(0, intensity - 1.0) * 3.8);

      for (const route of routes) {
        const dynMaxVeh = Math.max(3, Math.round((route.maxVeh || 24) * routeCapMul));
        if ((routeCounts[route.id] || 0) >= dynMaxVeh) continue;

        const ratePerSec = (demand * route.rateShare * 0.92) / 3600.0;
        const minGapTime = 1.0 / Math.max(0.03, ratePerSec);
        const last = state.lastSpawn[route.id] || -10;
        if (state.simTime - last >= minGapTime * (0.74 + Math.random() * 0.52)) {
          const spawnPos = sampleRoute(route.poly, 1.0, 0).pos;
          const blocked = state.vehicles.some((v) => {
            if (v.route.id === route.id && v.s < minSpawnClear + 2.0) return true;
            return v.mesh.position.distanceTo(spawnPos) < minSpawnClear;
          });
          if (!blocked) {
            const vType = pickVehicleType();
            const mesh = createVehicleMesh(vType);
            const v0Base = vType === "sm" ? 13.2 : vType === "kb" || vType === "bus" ? 10.2 : 12.0;
            const baseLat = vType === "sm" ? (Math.random() < 0.62 ? 0.64 : -0.40) : 0;
            const veh = {
              id: state.nextVehId++,
              type: vType,
              route,
              s: 1.0,
              v: v0Base * 0.80,
              v0: v0Base * (0.92 + Math.random() * 0.16),
              len: mesh.userData.length,
              mesh,
              baseLat,
              lateralOffset: baseLat,
              pauseTimer: 0,
              pausedDone: false,
              waitTime: 0,
            };
            const smp = sampleRoute(route.poly, veh.s, veh.lateralOffset);
            mesh.position.copy(smp.pos);
            mesh.lookAt(smp.pos.clone().add(smp.dir));
            vehicleGroup.add(mesh);
            state.vehicles.push(veh);
            routeCounts[route.id] = (routeCounts[route.id] || 0) + 1;
            state.lastSpawn[route.id] = state.simTime;
          }
        }
      }
    }

    function isZebraClearOfVehicles(zm, marginPerp = 13.0) {
      for (const v of state.vehicles) {
        if (!v._pos || !v.mesh.visible) continue;
        const dx = v._pos.x - zm.center.x;
        const dz = v._pos.z - zm.center.z;
        const alongD = Math.abs(dx * zm.along.x + dz * zm.along.z);
        const perpD = Math.abs(dx * zm.dir.x + dz * zm.dir.z);
        if (alongD < zm.halfWidth + 3.8 && perpD < marginPerp && v.v > 0.7) return false;
      }
      return true;
    }

    function getZebraPedGreenWindow(zm, cfg) {
      if (zm.isPelicanMidblock) {
        if (cfg.scenario === "alt0" || cfg.scenario === "alt1") {
          // Natural gap-crossing on flashing warning light at Yogya Depok:
          // Pedestrian steps off raised curb when immediate 6 m crossing zone is clear; approaching vehicles yield smoothly!
          const clear = isZebraClearOfVehicles(zm, 6.0);
          return { green: clear, rem: clear ? 5.0 : 0 };
        }
        const sPel = getSignalState(state.simTime, cfg, "pelican", "midblock");
        return { green: sPel.pedActive, rem: sPel.pedRem };
      }
      if (!cfg.apillEnabled) {
        // Alt 0/1 unsignalized: no formal zebra/pedestrian signal at KSU & Raden Saleh intersections
        return { green: false, rem: 0 };
      }
      const sig = getSignalState(state.simTime, cfg, zm.node, zm.axis);
      if (sig.pedActive) return { green: true, rem: sig.pedRem };
      if (sig.state === "RED" && sig.rem >= 4.0) return { green: true, rem: sig.rem };
      return { green: false, rem: 0 };
    }

    function updatePedestrians(dt, cfg, wRefs) {
      if (wRefs.warningFlashMat) {
        const flashOn = Math.floor(state.simTime * 2.2) % 2 === 0;
        wRefs.warningFlashMat.color.setHex(flashOn ? 0xfacc15 : 0x5c4a08);
      }

      const showAllCrossings = Boolean(cfg.apillEnabled);
      const zebraGreenState = {};
      for (const zm of (wRefs.zebraMeta || [])) {
        const zg = getZebraPedGreenWindow(zm, cfg);
        zebraGreenState[zm.id] = zg;
        const mats = wRefs.pedSignalByZebra?.[zm.id] || [];
        mats.forEach((m) => m.color.setHex(zg.green ? 0x22ff66 : 0xef4444));
      }

      for (const ped of state.pedestrians) {
        const zm = ped.zm;
        const isActiveCrossing = showAllCrossings || zm.isPelicanMidblock;
        if (!isActiveCrossing) {
          ped.mesh.visible = false;
          ped.crossing = false;
          ped.onAsphalt = false;
          ped.u = ped.dirSign === 1 ? 0.0 : 1.0;
          continue;
        }
        ped.mesh.visible = true;

        const totalSpan = Math.max(5.5, zm.pA.distanceTo(zm.pB));
        const zg = zebraGreenState[ped.zebraId] || { green: false, rem: 0 };
        const clearMargin = showAllCrossings ? 13.0 : 6.0;

        if (!ped.crossing) {
          ped.waitTimer += dt;
          const timeNeeded = totalSpan / Math.max(1.2, ped.speedMs);
          if (zg.green && zg.rem >= Math.min(timeNeeded * 0.6, 3.0) && ped.waitTimer >= ped.staggerDelay && isZebraClearOfVehicles(zm, clearMargin)) {
            ped.crossing = true;
          }
        }

        if (ped.crossing) {
          const briskMul = zg.green ? 1.0 : 1.5;
          const du = (ped.speedMs * briskMul * dt) / totalSpan;
          ped.u += ped.dirSign * du;
          ped.walkPhase += dt * 9.2 * briskMul;
          if (ped.dirSign === 1 && ped.u >= 1.0) {
            ped.u = 1.0; ped.dirSign = -1; ped.crossing = false; ped.waitTimer = -1.6;
          } else if (ped.dirSign === -1 && ped.u <= 0.0) {
            ped.u = 0.0; ped.dirSign = 1; ped.crossing = false; ped.waitTimer = -1.6;
          }
        }

        ped.onAsphalt = ped.u > 0.08 && ped.u < 0.92;
        const pos = new THREE.Vector3().lerpVectors(zm.pA, zm.pB, ped.u);
        pos.addScaledVector(zm.dir, ped.laneShift);
        const yBase = ped.u <= 0.08 ? (zm.waitAY || 0.18) : ped.u >= 0.92 ? (zm.waitBY || 0.18) : 0.084;
        const bob = ped.crossing ? Math.abs(Math.sin(ped.walkPhase)) * 0.055 : 0;
        ped.mesh.position.set(pos.x, yBase + bob, pos.z);

        const target = ped.dirSign === 1 ? zm.pB : zm.pA;
        ped.mesh.lookAt(target.x, yBase, target.z);

        const ud = ped.mesh.userData;
        if (ud && ud.legL) {
          const swing = ped.crossing ? Math.sin(ped.walkPhase) * 0.50 : 0;
          ud.legL.rotation.x = swing;
          ud.legR.rotation.x = -swing;
          ud.armL.rotation.x = -swing * 0.68;
          ud.armR.rotation.x = swing * 0.68;
        }
      }
    }

    function step(dt, cfg, wRefs) {
      state.simTime += dt;
      if (cfg.period === "cycle24") {
        state.dynamicHour = (state.dynamicHour + dt / 20.0) % 24.0;
      }

      spawnVehicles(cfg);

      const { ksuXY, rsXY } = wRefs;
      const frictionFactor = cfg.frictionPct / 100.0;
      const hasLayby = cfg.scenario !== "alt0";
      const hasRhk = cfg.scenario === "alt2" || cfg.scenario === "alt3";
      const intensity = getDemandIntensity(cfg);
      const overloadPenalty = intensity > 1.05 ? Math.max(0.66, 1.0 - (intensity - 1.05) * 0.34) : Math.min(1.12, 1.0 + (1.0 - intensity) * 0.14);
      const capacityBonus = (cfg.scenario === "alt3" ? 1.20 : cfg.scenario === "alt2" ? 1.12 : cfg.scenario === "alt1" ? 1.02 : 0.92) * overloadPenalty;
      const blinkOn = Math.floor(state.simTime * 3.2) % 2 === 0;

      // Pre-cache vehicle world positions & active junction box occupancy (Keep-Clear!)
      const activeInBox = { ksu_main: false, ksu_minor: false, rs_main: false, rs_minor: false };
      for (const v of state.vehicles) {
        const cur = sampleRoute(v.route.poly, v.s, v.lateralOffset);
        v._pos = cur.pos;
        v._dir = cur.dir;
        if (v.route.juncBoxes) {
          for (const jb of v.route.juncBoxes) {
            if (v.s >= jb.range[0] && v.s <= jb.range[1]) {
              activeInBox[`${jb.node}_${jb.axis}`] = true;
            }
          }
        }
      }

      updatePedestrians(dt, cfg, wRefs);

      const byRoute = {};
      for (const v of state.vehicles) {
        if (!byRoute[v.route.id]) byRoute[v.route.id] = [];
        byRoute[v.route.id].push(v);
      }
      for (const rid in byRoute) byRoute[rid].sort((a, b) => b.s - a.s);

      const toRemove = [];
      let speedSum = 0;
      let ksuQ = 0;
      let rsQ = 0;

      for (const rid in byRoute) {
        const list = byRoute[rid];
        for (let i = 0; i < list.length; i++) {
          const v = list[i];
          const lead = i > 0 ? list[i - 1] : null;

          // 1. Side friction pause (Angkot ngetem in Alt 0, never inside intersection!)
          const inBox = (v.route.juncBoxes || []).some((jb) => v.s >= jb.range[0] - 8 && v.s <= jb.range[1] + 6);
          if (!inBox && !v.pausedDone && v.route.frictionZone && v.s > v.route.frictionZone[0] && v.s < v.route.frictionZone[1]) {
            const prob = (v.type === "au" && !hasLayby ? 0.50 : 0.04) * frictionFactor;
            if (Math.random() < prob * dt * 0.35) {
              v.pauseTimer = v.type === "au" && !hasLayby ? 3.2 + Math.random() * 3.5 : 1.1 + Math.random() * 1.4;
              v.pausedDone = true;
            }
          }

          let targetLat = v.baseLat;
          if (v.pauseTimer > 0) {
            targetLat = 1.05;
            v.pauseTimer -= dt;
            v.v = Math.max(0, v.v - 4.8 * dt);
            v.waitTime += dt;
            setBraking(v, true);
          } else {
            if (lead && lead.pauseTimer > 0 && lead.s - v.s < 16) targetLat = -0.35;

            let gap = 999;
            let dv = 0;

            // Active RHK Motor Behavior (Alt 2 & Alt 3): SM filters smoothly past stopped 4-wheelers into front Red RHK box!
            let effectiveLead = lead;
            if (hasRhk && cfg.apillEnabled && v.type === "sm" && lead && lead.type !== "sm") {
              for (const st of v.route.stops) {
                if (st.rhk && lead.v < 0.8 && lead.s <= st.s + 0.6 && v.s > st.s - 26.0 && v.s < st.sSm) {
                  const sig0 = getSignalState(state.simTime, cfg, st.node, st.axis);
                  if (sig0.state === "RED") {
                    let nextSm = null;
                    for (let j = i - 1; j >= 0; j--) {
                      if (list[j].type === "sm") { nextSm = list[j]; break; }
                    }
                    effectiveLead = nextSm;
                    targetLat = v.id % 2 === 0 ? 0.68 : -0.45;
                    break;
                  }
                }
              }
            }

            if (effectiveLead) {
              gap = Math.max(0.25, effectiveLead.s - v.s - (effectiveLead.len * 0.5 + v.len * 0.5));
              dv = v.v - effectiveLead.v;
            }

            // 1B. Deadlock-Free Single-Winner Cross-Route Following (Shared EB/WB corridor lanes!)
            if (v.route.mergeLaneKey && v._pos && v._dir) {
              for (const ov of state.vehicles) {
                if (ov === v || ov.route.id === v.route.id) continue;
                if (ov.route.mergeLaneKey !== v.route.mergeLaneKey) continue;
                if (!ov._pos || !ov._dir) continue;
                const dot = v._dir.x * ov._dir.x + v._dir.z * ov._dir.z;
                if (dot < 0.86) continue;
                const dx = ov._pos.x - v._pos.x;
                const dz = ov._pos.z - v._pos.z;
                const fwd = dx * v._dir.x + dz * v._dir.z;
                if (fwd > 22.0) continue;
                const lat = Math.abs(dx * v._dir.z - dz * v._dir.x);
                if (lat < 1.85) {
                  const ovHasPriority = fwd > 1.2 || (fwd > -0.35 && ov.id < v.id);
                  if (ovHasPriority) {
                    const crossGap = Math.max(0.25, Math.max(0.4, fwd) - (ov.len * 0.5 + v.len * 0.5));
                    if (crossGap < gap) { gap = crossGap; dv = v.v - ov.v; }
                  }
                }
              }
            }

            // 2. STRICT SIGNAL COMPLIANCE + KEEP-CLEAR + ACTIVE RHK DUAL STOP LINE!
            let hardStopAt = null;
            for (const st of v.route.stops) {
              const stopLineS = (hasRhk && st.rhk && v.type === "sm") ? st.sSm : (hasRhk && st.rhk ? st.s : st.sSm);
              const distToLine = stopLineS - (v.s + v.len * 0.5);
              if (distToLine > -0.6 && distToLine < 78) {
                let mustStop = false;
                if (st.node === "pelican") {
                  const sigP = getSignalState(state.simTime, cfg, "pelican", "midblock");
                  if (sigP.state === "RED" || (sigP.state === "AMBER" && distToLine > 6.0)) mustStop = true;
                } else if (cfg.apillEnabled) {
                  const sig = getSignalState(state.simTime, cfg, st.node, st.axis);
                  if (sig.state === "RED" || (sig.state === "AMBER" && distToLine > 6.0)) {
                    mustStop = true;
                  } else if (sig.state === "GREEN" && distToLine > 0.0 && distToLine < 13.0) {
                    // Conflict clearance: wait if opposing phase still clearing junction box!
                    const oppKey = `${st.node}_${st.axis === "main" ? "minor" : "main"}`;
                    if (activeInBox[oppKey]) mustStop = true;
                  }
                } else {
                  // Unsignalized priority (Alt 0 / Alt 1): minor yields to major corridor
                  const oppMainBusy = st.axis === "minor" && activeInBox[`${st.node}_main`];
                  const conflictProb = st.axis === "minor" ? 0.44 + 0.30 * frictionFactor : 0.08 + 0.18 * frictionFactor;
                  if (distToLine > 0 && distToLine < 13 && (oppMainBusy || (v.v > 2.0 && Math.sin(state.simTime * 1.2 + v.id) > 1.0 - conflictProb * 1.35))) {
                    mustStop = true;
                  }
                }

                if (mustStop && distToLine < gap) {
                  gap = Math.max(0.05, distToLine);
                  dv = v.v;
                  hardStopAt = stopLineS - v.len * 0.5;
                }
              }
            }

            // 2B. TWO-WAY PEDESTRIAN SAFETY YIELD (Guaranteed pedVehicleCollisions == 0!)
            let pedEmergencyYield = false;
            if (v._pos && v._dir) {
              for (const ped of state.pedestrians) {
                if (!ped.onAsphalt) continue;
                const pdx = ped.mesh.position.x - v._pos.x;
                const pdz = ped.mesh.position.z - v._pos.z;
                const pfwd = pdx * v._dir.x + pdz * v._dir.z;
                if (pfwd > -0.3 && pfwd < 22.0) {
                  const plat = Math.abs(pdx * v._dir.z - pdz * v._dir.x);
                  if (plat < 3.4) {
                    const pGap = Math.max(0.05, pfwd - v.len * 0.5 - 2.9);
                    if (pGap < gap) {
                      gap = pGap;
                      dv = v.v;
                      if (pGap < 5.0) hardStopAt = Math.min(hardStopAt ?? 1e9, v.s + Math.max(0, pGap));
                      if (pGap < 1.3) pedEmergencyYield = true;
                    }
                  }
                }
              }
            }

            // 3. Responsive IDM Car-Following Acceleration
            const s0 = hardStopAt !== null ? 0.5 : 1.75;
            const T = (v.type === "sm" ? 0.94 : 1.12) / capacityBonus;
            const aMax = (v.type === "sm" ? 3.15 : 2.55) * capacityBonus;
            const bComf = 3.1;
            const sStar = s0 + Math.max(0, v.v * T + (v.v * dv) / (2 * Math.sqrt(aMax * bComf)));
            const vDes = v.v0 * (1.0 - 0.18 * frictionFactor * (hasLayby ? 0.40 : 1.0));
            let acc = aMax * (1 - Math.pow(v.v / Math.max(2.2, vDes), 4) - Math.pow(sStar / Math.max(0.25, gap), 2));

            if (hardStopAt === null && gap > 3.5 && v.v < 2.0 && acc < 1.2) acc = Math.max(acc, 1.75);

            const prevV = v.v;
            v.v = pedEmergencyYield ? 0 : Math.max(0, Math.min(vDes * 1.12, v.v + acc * dt));
            let nextS = v.s + v.v * dt;
            if (hardStopAt !== null && v.s <= hardStopAt + 0.45 && nextS > hardStopAt) {
              nextS = hardStopAt;
              v.v = 0;
            }
            v.s = nextS;
            setBraking(v, v.v < prevV - 0.05 || v.v < 0.95);
          }

          v.lateralOffset += (targetLat - v.lateralOffset) * Math.min(1, dt * 4.5);

          if (v.route.turnType && v.route.turnWindow) {
            const inTurn = v.s >= v.route.turnWindow[0] && v.s <= v.route.turnWindow[1];
            const matOn = inTurn && blinkOn ? POOL.mat.turnOn : POOL.mat.turnOff;
            if (v.route.turnType === "left") v.mesh.userData.turnLeftMeshes.forEach((tm) => (tm.material = matOn));
            else v.mesh.userData.turnRightMeshes.forEach((tm) => (tm.material = matOn));
          }

          if (v.v < 2.2) {
            v.waitTime += dt;
            const posNow = sampleRoute(v.route.poly, v.s, v.lateralOffset).pos;
            if (Math.hypot(posNow.x - ksuXY[0], -posNow.z - ksuXY[1]) < 135) ksuQ += v.len + 1.7;
            if (Math.hypot(posNow.x - rsXY[0], -posNow.z - rsXY[1]) < 135) rsQ += v.len + 1.7;
          }
          speedSum += v.v;

          if (v.s >= v.route.poly.totalLen) {
            toRemove.push(v);
            state.throughputCount++;
            state.totalDelayAccum += v.waitTime;
            state.passedCount++;
          } else {
            const smp = sampleRoute(v.route.poly, v.s, v.lateralOffset);
            v.mesh.position.copy(smp.pos);
            v.mesh.lookAt(smp.pos.clone().add(smp.dir));
          }
        }
      }

      for (const rem of toRemove) {
        if (state.followVehicle === rem) state.followVehicle = null;
        vehicleGroup.remove(rem.mesh);
        const idx = state.vehicles.indexOf(rem);
        if (idx >= 0) state.vehicles.splice(idx, 1);
      }

      if (cfg.showHeatmap && wRefs.heatmapGroup?.userData?.hmKsu) {
        wRefs.heatmapGroup.userData.hmKsu.material.opacity = Math.min(0.65, 0.14 + ksuQ / 150);
        wRefs.heatmapGroup.userData.hmRs.material.opacity = Math.min(0.65, 0.14 + rsQ / 150);
      }

      let activeWaitSum = 0, activeWaitCnt = 0;
      for (const v of state.vehicles) {
        if (v.waitTime > 0.5) { activeWaitSum += v.waitTime; activeWaitCnt++; }
      }
      const denom = state.passedCount + activeWaitCnt * 0.45;
      const numer = state.totalDelayAccum + activeWaitSum * 0.45;
      const avgDelayS = denom > 0 ? numer / denom : 9.4;

      return {
        active: state.vehicles.length,
        avgSpeedKmh: state.vehicles.length ? (speedSum / state.vehicles.length) * 3.6 : 0,
        avgDelayS,
        ksuQueueM: Math.min(280, ksuQ * 0.58),
        rsQueueM: Math.min(280, rsQ * 0.58),
      };
    }

    function setBraking(v, isBraking) {
      if (v.mesh.userData.braking === isBraking) return;
      v.mesh.userData.braking = isBraking;
      const targetMat = isBraking ? POOL.mat.brakeOn : POOL.mat.brakeOff;
      v.mesh.userData.brakeMeshes.forEach((bm) => (bm.material = targetMat));
    }

    return {
      state,
      routes,
      reset,
      reseedForContext,
      step,
      syncPedestrians: (cfg, wRefs) => updatePedestrians(0, cfg, wRefs),
      getSignalState: (cfg, nodeKey, axis) => getSignalState(state.simTime, cfg, nodeKey, axis),
      computePhaseDurations,
    };
  }

  window.SIM3D.Engine = {
    createEngine,
    computePhaseDurations,
    getSignalState,
  };
})();
