/* ==========================================================================
   js/sim-engine.js
   Mesin Mikrosimulasi IDM/Wiedemann-74 + Kurva Belok Halus + 5 Model Kendaraan Depok
   + Siklus APILL Eksak SSOT 80 Detik (42+3+2+23+3+2+5) & Green Wave Offset 22 Detik
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  // Shared Geometry & Material Pool (Minimizes GC & GPU memory on integrated GPUs)
  const POOL = { ready: false, geo: {}, mat: {} };

  function initPool() {
    if (POOL.ready) return;
    POOL.ready = true;

    const g = POOL.geo;
    const m = POOL.mat;

    // Shared Materials
    m.tire = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 });
    m.hub = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.3 });
    m.glassDark = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.16, metalness: 0.65 });
    m.headlight = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    m.brakeOff = new THREE.MeshBasicMaterial({ color: 0x5c1111 });
    m.brakeOn = new THREE.MeshBasicMaterial({ color: 0xff2424 });
    m.turnOff = new THREE.MeshBasicMaterial({ color: 0x5c3a0a });
    m.turnOn = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    m.grille = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

    // Car body colors (popular Indonesian MPV/Sedan palette: white, silver, dark grey, black, maroon, navy)
    m.mpColors = [0xf8fafc, 0xcbd5e1, 0x475569, 0x1e293b, 0x991b1b, 0x1e3a8a].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.34, metalness: 0.38 })
    );

    // Motorcycle colors + rider jacket + helmet variations
    m.smBody = [0x1e293b, 0xdc2626, 0x0284c7, 0xfacc15, 0xf8fafc].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42 })
    );
    m.jacket = [0x15803d, 0x1e293b, 0x334155, 0x0369a1, 0x7c2d12].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 })
    );
    m.helmet = [0xf8fafc, 0x111827, 0x0284c7, 0xdc2626].map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.25, metalness: 0.15 })
    );

    // Iconic Depok Blue Angkot (Carry / GranMax)
    m.angkotBlue = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.42, metalness: 0.18 });
    m.angkotTop = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.38 });
    m.angkotStripe = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

    // Biskita Trans Depok (White + Depok Sky Blue + Orange Stripe)
    m.busWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    m.busBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38 });
    m.busOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    m.busAc = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.5 });

    // Truk / KB
    m.truckCab = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.15 });
    m.truckCargo = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.68 });
    m.truckRib = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });

    // Shared Geometries
    g.wheelCar = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
    g.wheelCar.rotateZ(Math.PI / 2);
    g.wheelHeavy = new THREE.CylinderGeometry(0.44, 0.44, 0.28, 10);
    g.wheelHeavy.rotateZ(Math.PI / 2);
    g.wheelSm = new THREE.CylinderGeometry(0.24, 0.24, 0.12, 8);
    g.wheelSm.rotateZ(Math.PI / 2);

    // SM parts
    g.smFrame = new THREE.BoxGeometry(0.44, 0.46, 1.55);
    g.smFairing = new THREE.BoxGeometry(0.5, 0.56, 0.42);
    g.smBar = new THREE.BoxGeometry(0.68, 0.07, 0.08);
    g.smTorso = new THREE.BoxGeometry(0.44, 0.58, 0.34);
    g.smHelmet = new THREE.SphereGeometry(0.2, 9, 8);

    // MP (MPV/Sedan) parts
    g.mpLower = new THREE.BoxGeometry(1.78, 0.64, 4.25);
    g.mpCabin = new THREE.BoxGeometry(1.56, 0.58, 2.38);
    g.mpWind = new THREE.BoxGeometry(1.58, 0.44, 2.18);
    g.mpBumper = new THREE.BoxGeometry(1.82, 0.24, 0.22);

    // AU (Angkot Depok) parts
    g.auBody = new THREE.BoxGeometry(1.66, 0.92, 3.95);
    g.auUpper = new THREE.BoxGeometry(1.58, 0.72, 3.35);
    g.auGlass = new THREE.BoxGeometry(1.61, 0.52, 2.95);
    g.auStripe = new THREE.BoxGeometry(1.69, 0.18, 3.97);

    // Bus (Biskita Trans Depok) parts
    g.busLower = new THREE.BoxGeometry(2.34, 1.1, 8.4);
    g.busUpper = new THREE.BoxGeometry(2.3, 1.35, 8.25);
    g.busGlass = new THREE.BoxGeometry(2.35, 0.92, 7.6);
    g.busStripe = new THREE.BoxGeometry(2.37, 0.28, 8.42);
    g.busAc = new THREE.BoxGeometry(1.4, 0.28, 2.8);

    // KB (Truk) parts
    g.kbCab = new THREE.BoxGeometry(2.16, 1.95, 2.15);
    g.kbCabGlass = new THREE.BoxGeometry(2.19, 0.72, 1.2);
    g.kbBox = new THREE.BoxGeometry(2.28, 2.45, 5.1);
    g.kbChassis = new THREE.BoxGeometry(1.9, 0.42, 7.2);

    // Lights
    g.lightStrip = new THREE.BoxGeometry(0.32, 0.14, 0.08);
    g.turnBulb = new THREE.BoxGeometry(0.18, 0.14, 0.1);
  }

  function createVehicleMesh(type) {
    initPool();
    const g = POOL.geo;
    const m = POOL.mat;
    const grp = new THREE.Group();

    const brakeMeshes = [];
    const turnLeftMeshes = [];
    const turnRightMeshes = [];
    let length = 4.25;
    let width = 1.8;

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
      length = 1.9;
      width = 0.72;
      const bodyMat = m.smBody[Math.floor(Math.random() * m.smBody.length)];
      const jacketMat = m.jacket[Math.floor(Math.random() * m.jacket.length)];
      const helmetMat = m.helmet[Math.floor(Math.random() * m.helmet.length)];

      const frame = new THREE.Mesh(g.smFrame, bodyMat);
      frame.position.set(0, 0.48, 0);
      const fairing = new THREE.Mesh(g.smFairing, bodyMat);
      fairing.position.set(0, 0.76, 0.52);
      const bar = new THREE.Mesh(g.smBar, m.grille);
      bar.position.set(0, 1.03, 0.44);
      const torso = new THREE.Mesh(g.smTorso, jacketMat);
      torso.position.set(0, 1.12, -0.06);
      torso.rotation.x = 0.14;
      const helmet = new THREE.Mesh(g.smHelmet, helmetMat);
      helmet.position.set(0, 1.56, -0.02);

      const wf = new THREE.Mesh(g.wheelSm, m.tire);
      wf.position.set(0, 0.24, 0.62);
      const wr = new THREE.Mesh(g.wheelSm, m.tire);
      wr.position.set(0, 0.24, -0.62);

      const head = new THREE.Mesh(g.turnBulb, m.headlight);
      head.position.set(0, 0.86, 0.76);
      const brake = new THREE.Mesh(g.turnBulb, m.brakeOff);
      brake.position.set(0, 0.68, -0.8);
      brakeMeshes.push(brake);

      grp.add(frame, fairing, bar, torso, helmet, wf, wr, head, brake);
    } else if (type === "au") {
      length = 4.05;
      width = 1.68;
      const body = new THREE.Mesh(g.auBody, m.angkotBlue);
      body.position.set(0, 0.78, 0);
      const upper = new THREE.Mesh(g.auUpper, m.angkotTop);
      upper.position.set(0, 1.56, -0.15);
      const glass = new THREE.Mesh(g.auGlass, m.glassDark);
      glass.position.set(0, 1.54, -0.12);
      const stripe = new THREE.Mesh(g.auStripe, m.angkotStripe);
      stripe.position.set(0, 0.96, 0);
      grp.add(body, upper, glass, stripe);
      addWheels(g.wheelCar, 0.76, [-1.25, 1.25], 0.32);
    } else if (type === "bus") {
      length = 8.5;
      width = 2.36;
      const lower = new THREE.Mesh(g.busLower, m.busBlue);
      lower.position.set(0, 0.95, 0);
      const upper = new THREE.Mesh(g.busUpper, m.busWhite);
      upper.position.set(0, 2.15, 0);
      const glass = new THREE.Mesh(g.busGlass, m.glassDark);
      glass.position.set(0, 2.15, 0.12);
      const stripe = new THREE.Mesh(g.busStripe, m.busOrange);
      stripe.position.set(0, 1.44, 0);
      const ac = new THREE.Mesh(g.busAc, m.busAc);
      ac.position.set(0, 2.94, 0.2);
      grp.add(lower, upper, glass, stripe, ac);
      addWheels(g.wheelHeavy, 1.08, [-2.7, 2.65], 0.44);
    } else if (type === "kb") {
      length = 7.5;
      width = 2.3;
      const chassis = new THREE.Mesh(g.kbChassis, m.grille);
      chassis.position.set(0, 0.56, 0);
      const cab = new THREE.Mesh(g.kbCab, m.truckCab);
      cab.position.set(0, 1.55, 2.52);
      const cabGlass = new THREE.Mesh(g.kbCabGlass, m.glassDark);
      cabGlass.position.set(0, 1.92, 2.86);
      const cargo = new THREE.Mesh(g.kbBox, m.truckCargo);
      cargo.position.set(0, 1.88, -1.15);
      grp.add(chassis, cab, cabGlass, cargo);
      addWheels(g.wheelHeavy, 1.05, [-2.55, -1.55, 2.45], 0.44);
    } else {
      // Private MPV / Sedan (MP)
      length = 4.3;
      width = 1.8;
      const bodyMat = m.mpColors[Math.floor(Math.random() * m.mpColors.length)];
      const lower = new THREE.Mesh(g.mpLower, bodyMat);
      lower.position.set(0, 0.62, 0);
      const cabin = new THREE.Mesh(g.mpCabin, bodyMat);
      cabin.position.set(0, 1.2, -0.22);
      const wind = new THREE.Mesh(g.mpWind, m.glassDark);
      wind.position.set(0, 1.18, -0.18);
      const bumperF = new THREE.Mesh(g.mpBumper, m.grille);
      bumperF.position.set(0, 0.44, 2.08);
      grp.add(lower, cabin, wind, bumperF);
      addWheels(g.wheelCar, 0.82, [-1.32, 1.32], 0.32);
    }

    // Dual headlights, dual brake lights & turn indicators for 4-wheeled vehicles
    if (type !== "sm") {
      const ly = type === "bus" || type === "kb" ? 0.92 : 0.66;
      for (const sx of [-width * 0.33, width * 0.33]) {
        const hl = new THREE.Mesh(g.lightStrip, m.headlight);
        hl.position.set(sx, ly, length * 0.495);
        const bl = new THREE.Mesh(g.lightStrip, m.brakeOff);
        bl.position.set(sx, ly + 0.04, -length * 0.495);
        brakeMeshes.push(bl);
        grp.add(hl, bl);
      }
      // Left (+X in local vehicle frame facing +Z) and Right (-X) turn signals
      const tlF = new THREE.Mesh(g.turnBulb, m.turnOff);
      tlF.position.set(width * 0.44, ly, length * 0.47);
      const tlR = new THREE.Mesh(g.turnBulb, m.turnOff);
      tlR.position.set(width * 0.44, ly, -length * 0.47);
      turnLeftMeshes.push(tlF, tlR);

      const trF = new THREE.Mesh(g.turnBulb, m.turnOff);
      trF.position.set(-width * 0.44, ly, length * 0.47);
      const trR = new THREE.Mesh(g.turnBulb, m.turnOff);
      trR.position.set(-width * 0.44, ly, -length * 0.47);
      turnRightMeshes.push(trF, trR);
      grp.add(tlF, tlR, trF, trR);
    }

    grp.userData = {
      length,
      brakeMeshes,
      turnLeftMeshes,
      turnRightMeshes,
      braking: false,
    };
    return grp;
  }

  /* ------------------------------------------------------------------------
     Catmull-Rom Smoothed Routes (No 90-degree Sharp Snapping!)
     ------------------------------------------------------------------------ */
  function buildSmoothPolyline(coords2D, laneOffset = 0, sampleStep = 2.6) {
    const { pt } = window.SIM3D.World;
    const rawPts = coords2D.map(([dx, dy]) => pt(dx, dy, 0.09));
    const curve = new THREE.CatmullRomCurve3(rawPts, false, "centripetal", 0.45);
    const approxLen = curve.getLength();
    const nSamples = Math.max(24, Math.round(approxLen / sampleStep));
    const densePts = curve.getPoints(nSamples);

    const offsetPts = [];
    for (let i = 0; i < densePts.length; i++) {
      const pPrev = densePts[Math.max(0, i - 1)];
      const pNext = densePts[Math.min(densePts.length - 1, i + 1)];
      const dir = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
      const right = new THREE.Vector3(-dir.z, 0, dir.x); // Left-hand Indonesian traffic: keep-left offset
      offsetPts.push(densePts[i].clone().addScaledVector(right, laneOffset));
    }

    const cum = [0];
    for (let i = 1; i < offsetPts.length; i++) {
      cum.push(cum[i - 1] + offsetPts[i].distanceTo(offsetPts[i - 1]));
    }
    return { pts: offsetPts, cum, totalLen: cum[cum.length - 1] };
  }

  function sampleRoute(poly, s, lateralShift = 0) {
    const cl = Math.max(0, Math.min(poly.totalLen, s));
    const cum = poly.cum;
    let lo = 0;
    let hi = cum.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= cl) lo = mid;
      else hi = mid - 1;
    }
    const idx = lo;
    const segLen = Math.max(0.001, cum[idx + 1] - cum[idx]);
    const t = (cl - cum[idx]) / segLen;
    const pos = new THREE.Vector3().lerpVectors(poly.pts[idx], poly.pts[idx + 1], t);
    const dir = new THREE.Vector3().subVectors(poly.pts[idx + 1], poly.pts[idx]).normalize();
    if (lateralShift !== 0) {
      const right = new THREE.Vector3(-dir.z, 0, dir.x);
      pos.addScaledVector(right, lateralShift);
    }
    return { pos, dir };
  }

  function findClosestS(poly, xy) {
    const { pt } = window.SIM3D.World;
    const target = pt(xy[0], xy[1], 0.09);
    let bestS = 0;
    let bestD = 1e9;
    for (let s = 0; s <= poly.totalLen; s += 2.0) {
      const d = sampleRoute(poly, s).pos.distanceTo(target);
      if (d < bestD) {
        bestD = d;
        bestS = s;
      }
    }
    return bestS;
  }

  function buildCorridorRoutes() {
    const { KSU_XY, RS_XY, mainRoadY } = window.SIM3D.World;
    const routes = [];

    const toleW2E = [];
    for (let x = -420; x <= 420; x += 28) toleW2E.push([x, mainRoadY(x)]);
    const toleE2W = [...toleW2E].reverse();

    const ksuS = [[-360, -195], [-285, -138], [-212, -92], [-164, -46], [-142, -12]];
    const rsS = [[108, -300], [116, -200], [123, -108], [128, -38]];

    // Indonesian left-hand driving: outer slow lane (4.4m) & inner fast lane (2.2m)
    const polyEB1 = buildSmoothPolyline(toleW2E, 2.2);
    const polyEB2 = buildSmoothPolyline(toleW2E, 4.4);
    const polyWB1 = buildSmoothPolyline(toleE2W, 2.2);
    const polyWB2 = buildSmoothPolyline(toleE2W, 4.4);

    const ebKsuS = findClosestS(polyEB1, KSU_XY) - 10;
    const ebRsS = findClosestS(polyEB1, RS_XY) - 10;
    const wbRsS = findClosestS(polyWB1, RS_XY) - 10;
    const wbKsuS = findClosestS(polyWB1, KSU_XY) - 10;

    routes.push({
      id: "EB_L1", rateShare: 0.21, poly: polyEB1, turnType: null,
      stops: [{ s: ebKsuS, node: "ksu", axis: "main" }, { s: ebRsS, node: "rs", axis: "main" }],
      frictionZone: null,
    });
    routes.push({
      id: "EB_L2", rateShare: 0.18, poly: polyEB2, turnType: null,
      stops: [{ s: ebKsuS, node: "ksu", axis: "main" }, { s: ebRsS, node: "rs", axis: "main" }],
      frictionZone: [ebKsuS + 42, ebRsS - 38],
    });
    routes.push({
      id: "WB_L1", rateShare: 0.21, poly: polyWB1, turnType: null,
      stops: [{ s: wbRsS, node: "rs", axis: "main" }, { s: wbKsuS, node: "ksu", axis: "main" }],
      frictionZone: null,
    });
    routes.push({
      id: "WB_L2", rateShare: 0.18, poly: polyWB2, turnType: null,
      stops: [{ s: wbRsS, node: "rs", axis: "main" }, { s: wbKsuS, node: "ksu", axis: "main" }],
      frictionZone: [wbRsS + 45, wbKsuS - 38],
    });

    // Smooth curved turning routes at KSU & Raden Saleh
    const ksu2eb = buildSmoothPolyline(
      [...ksuS, [-126, 9], [-102, mainRoadY(-102)], [-30, mainRoadY(-30)], [60, mainRoadY(60)], [130.26, -13.81], [250, mainRoadY(250)], [410, mainRoadY(410)]],
      2.3
    );
    const ksu2ebStop = findClosestS(ksu2eb, KSU_XY) - 12;
    routes.push({
      id: "KSU_TO_EB", rateShare: 0.06, poly: ksu2eb, turnType: "right", turnWindow: [ksu2ebStop - 30, ksu2ebStop + 25],
      stops: [{ s: ksu2ebStop, node: "ksu", axis: "minor" }, { s: findClosestS(ksu2eb, RS_XY) - 10, node: "rs", axis: "main" }],
      frictionZone: null,
    });

    const ksu2wb = buildSmoothPolyline(
      [...ksuS, [-136, 12], [-162, mainRoadY(-162)], [-250, mainRoadY(-250)], [-410, mainRoadY(-410)]],
      2.4
    );
    const ksu2wbStop = findClosestS(ksu2wb, KSU_XY) - 12;
    routes.push({
      id: "KSU_TO_WB", rateShare: 0.05, poly: ksu2wb, turnType: "left", turnWindow: [ksu2wbStop - 30, ksu2wbStop + 25],
      stops: [{ s: ksu2wbStop, node: "ksu", axis: "minor" }],
      frictionZone: null,
    });

    const rs2wb = buildSmoothPolyline(
      [...rsS, [126, -15], [96, mainRoadY(96)], [10, mainRoadY(10)], [-130.26, 13.81], [-260, mainRoadY(-260)], [-410, mainRoadY(-410)]],
      2.3
    );
    const rs2wbStop = findClosestS(rs2wb, RS_XY) - 12;
    routes.push({
      id: "RS_TO_WB", rateShare: 0.06, poly: rs2wb, turnType: "left", turnWindow: [rs2wbStop - 30, rs2wbStop + 25],
      stops: [{ s: rs2wbStop, node: "rs", axis: "minor" }, { s: findClosestS(rs2wb, KSU_XY) - 10, node: "ksu", axis: "main" }],
      frictionZone: null,
    });

    const rs2eb = buildSmoothPolyline(
      [...rsS, [135, -16], [168, mainRoadY(168)], [270, mainRoadY(270)], [410, mainRoadY(410)]],
      2.4
    );
    const rs2ebStop = findClosestS(rs2eb, RS_XY) - 12;
    routes.push({
      id: "RS_TO_EB", rateShare: 0.05, poly: rs2eb, turnType: "right", turnWindow: [rs2ebStop - 30, rs2ebStop + 25],
      stops: [{ s: rs2ebStop, node: "rs", axis: "minor" }],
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
    return { state: "RED", rem: Math.ceil(t < mainClearEnd ? mainClearEnd - t : C - t + mainClearEnd), pedActive };
  }

  /* ------------------------------------------------------------------------
     Simulation Engine Class
     ------------------------------------------------------------------------ */
  function createEngine(vehicleGroup) {
    const routes = buildCorridorRoutes();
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
      const maxActive = 215;
      if (state.vehicles.length >= maxActive) return;

      for (const route of routes) {
        const ratePerSec = (demand * route.rateShare) / 3600.0;
        const minGapTime = 1.0 / Math.max(0.08, ratePerSec);
        const last = state.lastSpawn[route.id] || -10;
        if (state.simTime - last >= minGapTime * (0.72 + Math.random() * 0.56)) {
          const blocked = state.vehicles.some((v) => v.route.id === route.id && v.s < 11.5);
          if (!blocked) {
            const vType = pickVehicleType();
            const mesh = createVehicleMesh(vType);
            const v0Base = vType === "sm" ? 13.6 : vType === "kb" || vType === "bus" ? 10.4 : 12.3;
            const veh = {
              id: state.nextVehId++,
              type: vType,
              route,
              s: 1.0,
              v: v0Base * 0.78,
              v0: v0Base * (0.92 + Math.random() * 0.16),
              len: mesh.userData.length,
              mesh,
              pauseTimer: 0,
              pausedDone: false,
              lateralOffset: 0,
              waitTime: 0,
            };
            const smp = sampleRoute(route.poly, veh.s, 0);
            mesh.position.copy(smp.pos);
            mesh.lookAt(smp.pos.clone().add(smp.dir));
            vehicleGroup.add(mesh);
            state.vehicles.push(veh);
            state.lastSpawn[route.id] = state.simTime;
          }
        }
      }
    }

    function step(dt, cfg, worldRefs) {
      state.simTime += dt;
      spawnVehicles(cfg);

      const { KSU_XY, RS_XY } = window.SIM3D.World;
      const frictionFactor = cfg.frictionPct / 100.0;
      const hasLayby = cfg.scenario !== "alt0";
      const capacityBonus = cfg.scenario === "alt3" ? 1.18 : cfg.scenario === "alt2" ? 1.09 : cfg.scenario === "alt1" ? 1.03 : 1.0;
      const blinkOn = Math.floor(state.simTime * 3.2) % 2 === 0;

      const byRoute = {};
      for (const v of state.vehicles) {
        if (!byRoute[v.route.id]) byRoute[v.route.id] = [];
        byRoute[v.route.id].push(v);
      }
      for (const rid in byRoute) {
        byRoute[rid].sort((a, b) => b.s - a.s);
      }

      const toRemove = [];
      let speedSum = 0;
      let ksuQ = 0;
      let rsQ = 0;

      for (const rid in byRoute) {
        const list = byRoute[rid];
        for (let i = 0; i < list.length; i++) {
          const v = list[i];
          const lead = i > 0 ? list[i - 1] : null;

          // 1. Side friction (Angkot ngetem / Yogya roadside friction)
          if (!v.pausedDone && v.route.frictionZone && v.s > v.route.frictionZone[0] && v.s < v.route.frictionZone[1]) {
            const prob = (v.type === "au" && !hasLayby ? 0.58 : 0.08) * frictionFactor;
            if (Math.random() < prob * dt * 0.42) {
              v.pauseTimer = v.type === "au" && !hasLayby ? 3.5 + Math.random() * 4.5 : 1.4 + Math.random() * 2.0;
              v.pausedDone = true;
            }
          }

          // Smooth lateral shift: ngetem pulls slightly to curb (+0.65m), following cars weave slightly left (-0.55m)
          let targetLat = 0;
          if (v.pauseTimer > 0) {
            targetLat = 0.65;
            v.pauseTimer -= dt;
            v.v = Math.max(0, v.v - 4.6 * dt);
            v.waitTime += dt;
            setBraking(v, true);
          } else {
            if (lead && lead.pauseTimer > 0 && lead.s - v.s < 18) {
              targetLat = -0.65;
            }
            let gap = 999;
            let dv = 0;
            if (lead) {
              gap = Math.max(0.25, lead.s - v.s - (lead.len * 0.5 + v.len * 0.5));
              dv = v.v - lead.v;
            }

            // Signal / Unsignalized conflict check
            for (const st of v.route.stops) {
              if (v.s < st.s && st.s - v.s < 88) {
                let mustYield = false;
                if (cfg.apillEnabled) {
                  const sig = getSignalState(state.simTime, cfg, st.node, st.axis);
                  if (sig.state === "RED" || (sig.state === "AMBER" && st.s - v.s > 9)) {
                    mustYield = true;
                  }
                } else {
                  const conflictProb = st.axis === "minor" ? 0.46 + 0.36 * frictionFactor : 0.14 + 0.28 * frictionFactor;
                  if (st.s - v.s < 18 && v.v > 2.2 && Math.sin(state.simTime * 1.25 + v.id) > 1.0 - conflictProb * 1.42) {
                    mustYield = true;
                  }
                }
                if (mustYield) {
                  const sg = Math.max(0.25, st.s - v.s - v.len * 0.5);
                  if (sg < gap) {
                    gap = sg;
                    dv = v.v;
                  }
                }
              }
            }

            // IDM / Wiedemann-74 inspired car-following acceleration
            const s0 = 2.0;
            const T = 1.22 / capacityBonus;
            const aMax = 2.15 * capacityBonus;
            const bComf = 2.7;
            const sStar = s0 + Math.max(0, v.v * T + (v.v * dv) / (2 * Math.sqrt(aMax * bComf)));
            const vDes = v.v0 * (1.0 - 0.22 * frictionFactor * (hasLayby ? 0.42 : 1.0));
            const acc = aMax * (1 - Math.pow(v.v / Math.max(2, vDes), 4) - Math.pow(sStar / Math.max(0.3, gap), 2));

            const prevV = v.v;
            v.v = Math.max(0, Math.min(vDes * 1.14, v.v + acc * dt));
            v.s += v.v * dt;

            setBraking(v, v.v < prevV - 0.04 || v.v < 1.25);
          }

          // Smooth lateral interpolation
          v.lateralOffset += (targetLat - v.lateralOffset) * Math.min(1, dt * 4.5);

          // Turn signal blinkers when in turning window
          if (v.route.turnType && v.route.turnWindow) {
            const inTurn = v.s >= v.route.turnWindow[0] && v.s <= v.route.turnWindow[1];
            const matOn = inTurn && blinkOn ? POOL.mat.turnOn : POOL.mat.turnOff;
            if (v.route.turnType === "left") {
              v.mesh.userData.turnLeftMeshes.forEach((tm) => (tm.material = matOn));
            } else {
              v.mesh.userData.turnRightMeshes.forEach((tm) => (tm.material = matOn));
            }
          }

          if (v.v < 2.2) {
            v.waitTime += dt;
            const posNow = sampleRoute(v.route.poly, v.s, v.lateralOffset).pos;
            if (Math.abs(posNow.x - KSU_XY[0]) < 140) ksuQ += v.len + 2.0;
            if (Math.abs(posNow.x - RS_XY[0]) < 140) rsQ += v.len + 2.0;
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

      if (cfg.showHeatmap && worldRefs.heatmapGroup.userData.hmKsu) {
        worldRefs.heatmapGroup.userData.hmKsu.material.opacity = Math.min(0.65, 0.14 + ksuQ / 165);
        worldRefs.heatmapGroup.userData.hmRs.material.opacity = Math.min(0.65, 0.14 + rsQ / 165);
      }

      return {
        active: state.vehicles.length,
        avgSpeedKmh: state.vehicles.length ? (speedSum / state.vehicles.length) * 3.6 : 0,
        avgDelayS: state.passedCount ? state.totalDelayAccum / state.passedCount : 0,
        ksuQueueM: Math.min(265, ksuQ * 0.54),
        rsQueueM: Math.min(265, rsQ * 0.54),
      };
    }

    function setBraking(v, isBraking) {
      if (v.mesh.userData.braking === isBraking) return;
      v.mesh.userData.braking = isBraking;
      const targetMat = isBraking ? POOL.mat.brakeOn : POOL.mat.brakeOff;
      v.mesh.userData.brakeMeshes.forEach((bm) => {
        bm.material = targetMat;
      });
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
