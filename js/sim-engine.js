/* ==========================================================================
   js/sim-engine.js (Revisi v2 — Audit Total)
   - Rute Kendaraan 100% Mengikuti Trase Asli OSM 2/2-TT (termasuk Tikungan S & Simpang 3 RS)
   - Lajur Kiri Indonesia (Left-Hand Traffic): 1 lajur kendaraan per arah + selipan motor
   - Kepatuhan APILL 100% Deterministik: HIJAU = JALAN, MERAH = BERHENTI tepat di garis henti!
   - Siklus Eksak SSOT 80 Detik (42+3+2 + 23+3+2 + 5d Pejalan Kaki) & Offset 22 Detik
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

  /* ------------------------------------------------------------------------
     Build Real OSM 2/2-TT Routes (Indonesian Left-Hand Traffic!)
     ------------------------------------------------------------------------ */
  function buildLeftHandPolyline(pts3D, laneOffsetLeft = 2.1, sampleStep = 2.2) {
    const curve = new THREE.CatmullRomCurve3(pts3D, false, "centripetal", 0.35);
    const len = curve.getLength();
    const n = Math.max(24, Math.round(len / sampleStep));
    const dense = curve.getPoints(n);

    const out = [];
    for (let i = 0; i < dense.length; i++) {
      const pPrev = dense[Math.max(0, i - 1)];
      const pNext = dense[Math.min(dense.length - 1, i + 1)];
      const dir = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
      // Indonesian Left-Hand Driving: leftVec = (dir.z, 0, -dir.x)
      const leftVec = new THREE.Vector3(dir.z, 0, -dir.x);
      out.push(dense[i].clone().addScaledVector(leftVec, laneOffsetLeft));
    }

    const cum = [0];
    for (let i = 1; i < out.length; i++) {
      cum.push(cum[i - 1] + out[i].distanceTo(out[i - 1]));
    }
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
    const { toleHelper, ksuHelper, rsHelper, sKsuOnTole, sRsOnTole, ksuXY, rsXY } = worldRefs;
    const { pt } = window.SIM3D.World;
    const ksuPt = pt(ksuXY[0], ksuXY[1], 0.08);
    const rsPt = pt(rsXY[0], rsXY[1], 0.08);

    const routes = [];

    // 1. Jl. Tole Iskandar Eastbound (2/2-TT: 1 real left-hand lane at +2.15m left of centerline!)
    const toleEBpts = sliceHelperPts(toleHelper, 0, toleHelper.totalLen, 10);
    const polyEB = buildLeftHandPolyline(toleEBpts, 2.15);
    const ebKsuStop = findClosestS3D(polyEB, ksuPt) - 12.2;
    const ebRsStop = findClosestS3D(polyEB, rsPt) - 11.2;
    routes.push({
      id: "TOLE_EB", rateShare: 0.36, poly: polyEB, turnType: null,
      stops: [
        { s: ebKsuStop, node: "ksu", axis: "main" },
        { s: ebRsStop, node: "rs", axis: "main" },
      ],
      frictionZone: [ebKsuStop + 44, ebRsStop - 34],
    });

    // 2. Jl. Tole Iskandar Westbound (2/2-TT: 1 real left-hand lane at +2.15m left of WB direction = South side!)
    const toleWBpts = sliceHelperPts(toleHelper, toleHelper.totalLen, 0, 10);
    const polyWB = buildLeftHandPolyline(toleWBpts, 2.15);
    const wbRsStop = findClosestS3D(polyWB, rsPt) - 11.2;
    const wbKsuStop = findClosestS3D(polyWB, ksuPt) - 12.2;
    routes.push({
      id: "TOLE_WB", rateShare: 0.36, poly: polyWB, turnType: null,
      stops: [
        { s: wbRsStop, node: "rs", axis: "main" },
        { s: wbKsuStop, node: "ksu", axis: "main" },
      ],
      frictionZone: [wbRsStop + 44, wbKsuStop - 34],
    });

    // 3. Jl. Raya Parung Serab (KSU) South -> Turn Right Eastbound onto Tole Iskandar
    const ksu2ebPts = [
      ...sliceHelperPts(ksuHelper, 0, ksuHelper.totalLen - 10, 10),
      ksuPt.clone(),
      ...sliceHelperPts(toleHelper, sKsuOnTole + 12, toleHelper.totalLen, 12),
    ];
    const polyKsuEB = buildLeftHandPolyline(ksu2ebPts, 1.85);
    const ksuEbStop = findClosestS3D(polyKsuEB, ksuPt) - 12.2;
    routes.push({
      id: "KSU_TO_EB", rateShare: 0.08, poly: polyKsuEB, turnType: "right", turnWindow: [ksuEbStop - 28, ksuEbStop + 22],
      stops: [
        { s: ksuEbStop, node: "ksu", axis: "minor" },
        { s: findClosestS3D(polyKsuEB, rsPt) - 11.2, node: "rs", axis: "main" },
      ],
      frictionZone: null,
    });

    // 4. Jl. Raya Parung Serab (KSU) South -> Turn Left Westbound onto Tole Iskandar
    const ksu2wbPts = [
      ...sliceHelperPts(ksuHelper, 0, ksuHelper.totalLen - 10, 10),
      ksuPt.clone(),
      ...sliceHelperPts(toleHelper, sKsuOnTole - 12, 0, 12),
    ];
    const polyKsuWB = buildLeftHandPolyline(ksu2wbPts, 1.85);
    const ksuWbStop = findClosestS3D(polyKsuWB, ksuPt) - 12.2;
    routes.push({
      id: "KSU_TO_WB", rateShare: 0.06, poly: polyKsuWB, turnType: "left", turnWindow: [ksuWbStop - 28, ksuWbStop + 22],
      stops: [{ s: ksuWbStop, node: "ksu", axis: "minor" }],
      frictionZone: null,
    });

    // 5. Jl. Raden Saleh South -> Turn Left Westbound onto Tole Iskandar (T-Junction!)
    const rs2wbPts = [
      ...sliceHelperPts(rsHelper, 0, rsHelper.totalLen - 9, 10),
      rsPt.clone(),
      ...sliceHelperPts(toleHelper, sRsOnTole - 12, 0, 12),
    ];
    const polyRsWB = buildLeftHandPolyline(rs2wbPts, 1.45);
    const rsWbStop = findClosestS3D(polyRsWB, rsPt) - 10.8;
    routes.push({
      id: "RS_TO_WB", rateShare: 0.08, poly: polyRsWB, turnType: "left", turnWindow: [rsWbStop - 26, rsWbStop + 20],
      stops: [
        { s: rsWbStop, node: "rs", axis: "minor" },
        { s: findClosestS3D(polyRsWB, ksuPt) - 12.2, node: "ksu", axis: "main" },
      ],
      frictionZone: null,
    });

    // 6. Jl. Raden Saleh South -> Turn Right Eastbound onto Tole Iskandar (T-Junction!)
    const rs2ebPts = [
      ...sliceHelperPts(rsHelper, 0, rsHelper.totalLen - 9, 10),
      rsPt.clone(),
      ...sliceHelperPts(toleHelper, sRsOnTole + 12, toleHelper.totalLen, 12),
    ];
    const polyRsEB = buildLeftHandPolyline(rs2ebPts, 1.45);
    const rsEbStop = findClosestS3D(polyRsEB, rsPt) - 10.8;
    routes.push({
      id: "RS_TO_EB", rateShare: 0.06, poly: polyRsEB, turnType: "right", turnWindow: [rsEbStop - 26, rsEbStop + 20],
      stops: [{ s: rsEbStop, node: "rs", axis: "minor" }],
      frictionZone: null,
    });

    return routes;
  }

  /* ------------------------------------------------------------------------
     Exact SSOT 80-Second APILL Phase Engine (42+3+2 + 23+3+2 + 5s Pedestrian)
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
    if (!cfg.apillEnabled) return { state: "GREEN", rem: 0, pedActive: false };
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

    if (axis === "main") {
      if (t < mainEnd) return { state: "GREEN", rem: Math.ceil(mainEnd - t), pedActive: false };
      if (t < mainAmbEnd) return { state: "AMBER", rem: Math.ceil(mainAmbEnd - t), pedActive: false };
      return { state: "RED", rem: Math.ceil(C - t), pedActive };
    }
    if (t >= mainClearEnd && t < minorEnd) return { state: "GREEN", rem: Math.ceil(minorEnd - t), pedActive: false };
    if (t >= minorEnd && t < minorAmbEnd) return { state: "AMBER", rem: Math.ceil(minorAmbEnd - t), pedActive: false };
    const remToMinor = t < mainClearEnd ? mainClearEnd - t : C - t + mainClearEnd;
    return { state: "RED", rem: Math.ceil(remToMinor), pedActive };
  }

  /* ------------------------------------------------------------------------
     Simulation Engine (Strict Signal Compliance: GREEN = GO, RED = STOP!)
     ------------------------------------------------------------------------ */
  function createEngine(vehicleGroup, worldRefs) {
    const routes = buildCorridorRoutes(worldRefs);
    const state = {
      simTime: 0,
      vehicles: [],
      lastSpawn: {},
      nextVehId: 1,
      throughputCount: 0,
      totalDelayAccum: 0,
      passedCount: 0,
      followVehicle: null,
    };

    function reset() {
      state.vehicles.forEach((v) => vehicleGroup.remove(v.mesh));
      state.vehicles = [];
      state.simTime = 0;
      state.lastSpawn = {};
      state.throughputCount = 0;
      state.totalDelayAccum = 0;
      state.passedCount = 0;
      state.followVehicle = null;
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

    function spawnVehicles(cfg) {
      const demand = window.SIM3D.SSOT.getEffectiveDemandRate(cfg.year, cfg.period, cfg.volScale);
      const maxActive = 190;
      if (state.vehicles.length >= maxActive) return;

      for (const route of routes) {
        const ratePerSec = (demand * route.rateShare) / 3600.0;
        const minGapTime = 1.0 / Math.max(0.08, ratePerSec);
        const last = state.lastSpawn[route.id] || -10;
        if (state.simTime - last >= minGapTime * (0.72 + Math.random() * 0.56)) {
          const blocked = state.vehicles.some((v) => v.route.id === route.id && v.s < 11.0);
          if (!blocked) {
            const vType = pickVehicleType();
            const mesh = createVehicleMesh(vType);
            const v0Base = vType === "sm" ? 13.0 : vType === "kb" || vType === "bus" ? 10.0 : 11.8;
            // Realistic Indonesian 2/2-TT lateral offset: motorcycles filter slightly closer to left curb (+0.75m)
            const baseLat = vType === "sm" ? (Math.random() < 0.65 ? 0.72 : -0.45) : 0;
            const veh = {
              id: state.nextVehId++,
              type: vType,
              route,
              s: 1.0,
              v: v0Base * 0.78,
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
            state.lastSpawn[route.id] = state.simTime;
          }
        }
      }
    }

    function step(dt, cfg, wRefs) {
      state.simTime += dt;
      spawnVehicles(cfg);

      const { ksuXY, rsXY } = wRefs;
      const frictionFactor = cfg.frictionPct / 100.0;
      const hasLayby = cfg.scenario !== "alt0";
      const capacityBonus = cfg.scenario === "alt3" ? 1.16 : cfg.scenario === "alt2" ? 1.08 : cfg.scenario === "alt1" ? 1.03 : 1.0;
      const blinkOn = Math.floor(state.simTime * 3.2) % 2 === 0;

      // Group per route sorted by s descending (lead vehicle first)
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

          // 1. Side friction pause (Angkot ngetem on outer edge in Alt 0)
          if (!v.pausedDone && v.route.frictionZone && v.s > v.route.frictionZone[0] && v.s < v.route.frictionZone[1]) {
            const prob = (v.type === "au" && !hasLayby ? 0.55 : 0.06) * frictionFactor;
            if (Math.random() < prob * dt * 0.4) {
              v.pauseTimer = v.type === "au" && !hasLayby ? 3.5 + Math.random() * 4.0 : 1.3 + Math.random() * 1.8;
              v.pausedDone = true;
            }
          }

          let targetLat = v.baseLat;
          if (v.pauseTimer > 0) {
            targetLat = 1.05; // Pull to left curb
            v.pauseTimer -= dt;
            v.v = Math.max(0, v.v - 4.8 * dt);
            v.waitTime += dt;
            setBraking(v, true);
          } else {
            if (lead && lead.pauseTimer > 0 && lead.s - v.s < 16) {
              targetLat = -0.35; // Slight right weave past stopped angkot (still within lane)
            }

            let gap = 999;
            let dv = 0;
            if (lead) {
              gap = Math.max(0.25, lead.s - v.s - (lead.len * 0.5 + v.len * 0.5));
              dv = v.v - lead.v;
            }

            // 2. STRICT SIGNAL COMPLIANCE (GREEN = GO, RED/AMBER = HARD STOP BEHIND STOP LINE!)
            let hardStopAt = null;
            for (const st of v.route.stops) {
              const distToLine = st.s - (v.s + v.len * 0.5);
              if (distToLine > -0.8 && distToLine < 78) {
                let mustStop = false;
                if (cfg.apillEnabled) {
                  const sig = getSignalState(state.simTime, cfg, st.node, st.axis);
                  // Strict rule: RED always stops; AMBER stops if driver is > 6m before line; GREEN NEVER stops!
                  if (sig.state === "RED" || (sig.state === "AMBER" && distToLine > 6.0)) {
                    mustStop = true;
                  }
                } else {
                  // Unsignalized conflict (Alt 0 / Alt 1): minor yields to major
                  const conflictProb = st.axis === "minor" ? 0.48 + 0.32 * frictionFactor : 0.1 + 0.22 * frictionFactor;
                  if (distToLine > 0 && distToLine < 14 && v.v > 2.0 && Math.sin(state.simTime * 1.2 + v.id) > 1.0 - conflictProb * 1.38) {
                    mustStop = true;
                  }
                }
                if (mustStop && distToLine < gap) {
                  gap = Math.max(0.05, distToLine);
                  dv = v.v;
                  hardStopAt = st.s - v.len * 0.5;
                }
              }
            }

            // IDM Car-Following Acceleration
            const s0 = hardStopAt !== null ? 0.6 : 1.9;
            const T = 1.2 / capacityBonus;
            const aMax = 2.25 * capacityBonus;
            const bComf = 2.9;
            const sStar = s0 + Math.max(0, v.v * T + (v.v * dv) / (2 * Math.sqrt(aMax * bComf)));
            const vDes = v.v0 * (1.0 - 0.2 * frictionFactor * (hasLayby ? 0.42 : 1.0));
            const acc = aMax * (1 - Math.pow(v.v / Math.max(2, vDes), 4) - Math.pow(sStar / Math.max(0.25, gap), 2));

            const prevV = v.v;
            v.v = Math.max(0, Math.min(vDes * 1.12, v.v + acc * dt));
            // Hard clamp: NEVER cross a RED stop line!
            let nextS = v.s + v.v * dt;
            if (hardStopAt !== null && v.s <= hardStopAt + 0.4 && nextS > hardStopAt) {
              nextS = hardStopAt;
              v.v = 0;
            }
            v.s = nextS;

            setBraking(v, v.v < prevV - 0.04 || v.v < 1.1);
          }

          v.lateralOffset += (targetLat - v.lateralOffset) * Math.min(1, dt * 4.5);

          if (v.route.turnType && v.route.turnWindow) {
            const inTurn = v.s >= v.route.turnWindow[0] && v.s <= v.route.turnWindow[1];
            const matOn = inTurn && blinkOn ? POOL.mat.turnOn : POOL.mat.turnOff;
            if (v.route.turnType === "left") v.mesh.userData.turnLeftMeshes.forEach((tm) => (tm.material = matOn));
            else v.mesh.userData.turnRightMeshes.forEach((tm) => (tm.material = matOn));
          }

          if (v.v < 2.1) {
            v.waitTime += dt;
            const posNow = sampleRoute(v.route.poly, v.s, v.lateralOffset).pos;
            if (Math.hypot(posNow.x - ksuXY[0], -posNow.z - ksuXY[1]) < 135) ksuQ += v.len + 1.8;
            if (Math.hypot(posNow.x - rsXY[0], -posNow.z - rsXY[1]) < 135) rsQ += v.len + 1.8;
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

      if (cfg.showHeatmap && wRefs.heatmapGroup.userData.hmKsu) {
        wRefs.heatmapGroup.userData.hmKsu.material.opacity = Math.min(0.65, 0.14 + ksuQ / 150);
        wRefs.heatmapGroup.userData.hmRs.material.opacity = Math.min(0.65, 0.14 + rsQ / 150);
      }

      return {
        active: state.vehicles.length,
        avgSpeedKmh: state.vehicles.length ? (speedSum / state.vehicles.length) * 3.6 : 0,
        avgDelayS: state.passedCount ? state.totalDelayAccum / state.passedCount : 0,
        ksuQueueM: Math.min(265, ksuQ * 0.65),
        rsQueueM: Math.min(265, rsQ * 0.65),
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
      step,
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
