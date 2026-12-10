/* ==========================================================================
   js/app.js - KAJIAN_2 v5.8 (Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh)
   WebGL Orchestrator: Locked DPR 1.2, Near 2.5, Responsive Drawers, 5 Hotspot Pins,
   4 Hazard Pins + Live Cuaca, 5 CCTV Pins + 7-Cam Modal, Queue Ribbons & Ringkasan
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};
  const THREE = window.THREE;
  const THEME_STORAGE_KEY = "sim3d-k2-color-scheme";

  const CFG = {
    scenario: "alt0",
    lighting: "day",
    lightingManualOverride: false,
    weatherMode: "clear",
    year: "2026",
    period: "pagi",
    speedMul: 1.0,
    volScale: 1.0,
    frictionPct: 75,
    cycleLen: 0,
    greenMain: 0,
    pelicanSec: 0,
    offsetSec: 0,
    paused: false,
    showSatellite: true,
    autoZoomScenario: true,
    showScenarioHotspots: true,
    showTcPins: false,
    showCctvPins: true,
    showDirectionSigns: true,
    showDisasterLayer: false,
    showLabelsMain: true,
    showLabelsDetail: false,
    showBuildings: true,
    showHeatmap: true,
    showGmapsTraffic: true,
    gmapsProfile: "peak_observed",
    gmapsMode: "scenario",
    gmapsDay: "all",
    gmapsSession: "pagi",
    gmapsHour: 7,
    tcDashDay: "avg7",
    tcDashNode: "koridor",
    ssotMiniTab: "rs",
    scenarioCardTab: "awam",
    navMode: "orbit",
    freezeRender: false,
  };

  let renderer, scene, camera, controls, lights, worldRefs, engine;
  let cachedWrapW = 1024;
  let cachedWrapH = 720;
  let activeCamAnim = null;
  let activeHotspots = [];
  let activeDirectionBadges = [];
  let activeHazardPins = [];
  let activeTcPins = [];
  let activeCctvPins = [];
  let activeMobileDrawer = null;
  let userToggledScenarioCard = false;
  let hovercardHideTimer = null;
  let activeHoverTrigger = null;
  let lastHudUpdate = -1;
  let lastSsotLiveRefresh = -1;
  let lastCycle24Hour = 17;
  let lastSigVisualKey = "";
  let lastCompassDeg = "";
  let dtSmooth = 0.0167;
  const frameSamplesMs = [];
  let telemetryHistory = [];
  let cameraDirty = true;
  let fpsFrames = 0;
  let fpsLastCheck = performance.now();
  let lastSimWallTime = performance.now();
  let activeHlsInstance = null;
  let hlsScriptPromise = null;
  let activeCctvCamId = "20228025";
  let activeCctvStreamIp = null;
  let cctvHeartbeatTimer = null;
  let cctvSelectSeq = 0;
  let gmapsTrafficData = null;
  let gmapsSweepTimer = null;
  let primaryTc7dOverride = null;
  const TC7D_STORAGE_KEY = "sim3d-k2-tc7d-primary-v1";

  const _projVec = new THREE.Vector3();
  const _projVec2 = new THREE.Vector3();
  const _occupiedRects = [];

  /* ------------------------------------------------------------------------
     Theme & Toast Helpers
     ------------------------------------------------------------------------ */
  function getActiveTheme() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, silent = false) {
    const t = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = t;
    const metaCs = document.querySelector('meta[name="color-scheme"]');
    if (metaCs) metaCs.content = t;
    try { localStorage.setItem(THEME_STORAGE_KEY, t); } catch (_e) {}
    if (!silent) {
      drawLiveChart();
      window.SIM3D.Dashboard?.refresh?.();
    }
  }

  let toastTimer = null;
  function showToast(msg, durationMs = 3600) {
    const el = document.getElementById("toastBanner");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, durationMs);
  }

  /* ------------------------------------------------------------------------
     APILL Green Wave & Pelican Breakdown Bar + Reset Controls
     ------------------------------------------------------------------------ */
  function syncApillControlBounds() {
    const p = window.SIM3D.Engine.computePhaseDurations(CFG);
    CFG.cycleLen = p.cycleLen;
    CFG.greenMain = p.gMain;
    CFG.pelicanSec = p.pedProtect;
    CFG.offsetSec = p.offsetSec;

    const apillOn = CFG.scenario === "alt2" || CFG.scenario === "alt3";
    const secEl = document.getElementById("tourTargetApill");
    if (secEl) secEl.classList.toggle("apill-disabled-state", !apillOn);

    const noticeEl = document.getElementById("apillModeNotice");
    if (noticeEl) {
      noticeEl.classList.toggle("is-marshal", !apillOn);
      noticeEl.textContent = !apillOn
        ? `Mode Tak Bersinyal (${CFG.scenario === "alt0" ? "ALT-0: 3 Juru Parkir" : "ALT-1: 2 Juru Parkir"}) - pengaturan sinyal APILL hanya aktif pada ALT-2 & ALT-3.`
        : `APILL ATCS Green Wave aktif (S=${CFG.cycleLen}d, F1 Mayor ${CFG.greenMain}d, Offset ${CFG.offsetSec}d, Pelican ${CFG.pelicanSec}d).`;
    }

    const rngCycle = document.getElementById("rngCycle");
    const lblCycle = document.getElementById("lblCycle");
    const rngGreenMain = document.getElementById("rngGreenMain");
    const lblGreenMain = document.getElementById("lblGreenMain");
    const rngPelican = document.getElementById("rngPelican");
    const lblPelican = document.getElementById("lblPelican");
    const btnResetApill = document.getElementById("btnResetApill");

    if (rngCycle) {
      rngCycle.disabled = !apillOn;
      rngCycle.value = String(apillOn ? CFG.cycleLen : 80);
    }
    if (lblCycle) lblCycle.textContent = apillOn ? `${CFG.cycleLen} det` : "Nonaktif";
    if (rngGreenMain) {
      rngGreenMain.disabled = !apillOn;
      rngGreenMain.min = String(p.minGreenMain || 24);
      rngGreenMain.max = String(p.maxGreenMain || 60);
      rngGreenMain.value = String(apillOn ? CFG.greenMain : 42);
    }
    if (lblGreenMain) lblGreenMain.textContent = apillOn ? `${CFG.greenMain} det` : "Nonaktif";
    if (rngPelican) {
      rngPelican.disabled = !apillOn;
      rngPelican.value = String(apillOn ? CFG.pelicanSec : 5);
    }
    if (lblPelican) lblPelican.textContent = apillOn ? `${CFG.pelicanSec} det` : "Nonaktif";
    if (btnResetApill) btnResetApill.disabled = !apillOn;
    return p;
  }

  function updatePhaseBreakdown() {
    const p = syncApillControlBounds();
    const apillOn = CFG.scenario === "alt2" || CFG.scenario === "alt3";
    const altCode = window.SIM3D.SSOT?.formatAltCode?.(CFG.scenario) || CFG.scenario.toUpperCase();
    const barEl = document.getElementById("phaseVisualBar");
    if (barEl) {
      if (!apillOn) {
        barEl.innerHTML = `<span class="phase-seg seg-lost" style="width:100%" title="Simpang Tak Bersinyal dengan Pengaturan Juru Parkir">Tak Bersinyal (${CFG.scenario === "alt0" ? "3 Juru Parkir" : "2 Juru Parkir"})</span>`;
      } else {
        const total = Math.max(1, p.cycleLen);
        const segs = [
          { cls: "seg-f1", lbl: `F1 ${p.gMain}d`, val: p.gMain, title: `Fase 1 Mayor Tole Iskandar (${p.gMain} detik)` },
          { cls: "seg-f2", lbl: `F2 ${p.gMinor}d`, val: p.gMinor, title: `Fase 2 Minor KSU & R. Saleh (${p.gMinor} detik)` },
          { cls: "seg-lost", lbl: `L ${p.lost}d`, val: p.lost, title: `Waktu Hilang Amber+All-Red (${p.lost} detik)` },
        ];
        if (p.pedProtect > 0) {
          segs.push({ cls: "seg-pel", lbl: `P ${p.pedProtect}d`, val: p.pedProtect, title: `Proteksi Pelican (${p.pedProtect} detik)` });
        }
        barEl.innerHTML = segs
          .map((s) => `<span class="phase-seg ${s.cls}" style="width:${((s.val / total) * 100).toFixed(2)}%" title="${s.title}">${s.val >= 9 ? s.lbl : ""}</span>`)
          .join("");
      }
    }

    const el = document.getElementById("phaseBreakdown");
    if (!el) return;
    if (!apillOn) {
      el.innerHTML = `<div class="pb-head"><strong>Mode Tak Bersinyal (${altCode})</strong></div><div class="pb-detail">Prioritas arus Jl. Tole Iskandar; Juru Parkir mengatur giliran keluar Jl. KSU &amp; Jl. Raden Saleh secara natural.</div>`;
    } else {
      el.innerHTML = `<div class="pb-head"><strong>Siklus ${p.cycleLen}d (Green Wave)</strong> &middot; Offset ${p.offsetSec}d</div><div class="pb-detail">F1 Mayor ${p.gMain}d | F2 Minor ${p.gMinor}d | Lost ${p.lost}d | Pelican ${p.pedProtect}d</div>`;
    }
    window.SIM3D.Glossary?.decorate?.(el);
  }

  const SIG_ON_COL_OBJS = [new THREE.Color(0xff2a2a), new THREE.Color(0xffb800), new THREE.Color(0x22ff66)];
  const SIG_OFF_COL_OBJS = [new THREE.Color(0x3b0a0a), new THREE.Color(0x3b2a00), new THREE.Color(0x063b17)];
  const SIG_ON_COLS = [0xff2a2a, 0xffb800, 0x22ff66];
  const SIG_OFF_COLS = [0x3b0a0a, 0x3b2a00, 0x063b17];

  function updateSignalVisuals(force = false) {
    if (!worldRefs || !engine) return;
    const apillOn = CFG.scenario === "alt2" || CFG.scenario === "alt3";
    const sKsuMain = engine.getSignalState(CFG, "ksu", "main");
    const sKsuMin = engine.getSignalState(CFG, "ksu", "minor");
    const sRsMain = engine.getSignalState(CFG, "rs", "main");
    const sRsMin = engine.getSignalState(CFG, "rs", "minor");
    const sPel = engine.getSignalState(CFG, "pelican", "midblock");
    const ms = engine.state.marshalState || {};
    const visKey = apillOn
      ? `A|${sKsuMain.state}:${sKsuMain.rem}|${sKsuMin.state}:${sKsuMin.rem}|${sRsMain.state}:${sRsMain.rem}|${sRsMin.state}:${sRsMin.rem}|${sPel.state}:${sPel.pedActive ? Math.ceil(sPel.pedRem) : 0}|${sKsuMain.pedActive ? 1 : 0}|${sRsMain.pedActive ? 1 : 0}`
      : `M|${CFG.scenario}|${ms.ksu?.phase || ""}|${ms.rs?.phase || ""}|${ms.yogya?.phase || ""}`;
    if (!force && visKey === lastSigVisualKey) return;
    lastSigVisualKey = visKey;

    const applyGantry = (list, st) => {
      if (!list || !list.length) return;
      const idx = st === "OFF" ? -1 : { RED: 0, AMBER: 1, GREEN: 2 }[st];
      list.forEach((bulbs) => bulbs.forEach((b, i) => {
        const isLit = i === idx;
        if (b && b.inst && typeof b.index === "number") {
          b.inst.setColorAt(b.index, isLit ? SIG_ON_COL_OBJS[i] : SIG_OFF_COL_OBJS[i]);
          if (b.inst.instanceColor) b.inst.instanceColor.needsUpdate = true;
        } else if (b && b.material) {
          b.material.color.setHex(isLit ? SIG_ON_COLS[i] : SIG_OFF_COLS[i]);
        }
      }));
    };

    applyGantry(worldRefs.signalBulbs.ksuMain, sKsuMain.state);
    applyGantry(worldRefs.signalBulbs.ksuMinor, sKsuMin.state);
    applyGantry(worldRefs.signalBulbs.rsMain, sRsMain.state);
    applyGantry(worldRefs.signalBulbs.rsMinor, sRsMin.state);
    applyGantry(worldRefs.signalBulbs.pelican, apillOn ? sPel.state : "OFF");

    const setDot = (dotId, lblId, obj) => {
      const dot = document.getElementById(dotId);
      const lbl = document.getElementById(lblId);
      if (dot) {
        dot.className = "sig-dot";
        if (obj.state === "GREEN") dot.classList.add("sig-green");
        else if (obj.state === "AMBER") dot.classList.add("sig-amber");
        else if (obj.state === "RED") dot.classList.add("sig-red");
        else dot.classList.add("sig-off");
      }
      if (lbl) lbl.textContent = obj.state === "OFF" ? "OFF" : `${obj.rem}d`;
    };

    if (!apillOn) {
      const ms = engine.state.marshalState || {};
      const setMarshalDot = (dotId, lblId, nodePhase, role) => {
        const dot = document.getElementById(dotId);
        const lbl = document.getElementById(lblId);
        const st = nodePhase || "MAJOR_GO";
        let cls = "marshal";
        let txt = "JUKIR";
        if (role === "main") {
          if (st === "MAJOR_GO") { cls = "sig-green"; txt = "JALAN"; }
          else if (st === "MINOR_GO") { cls = "sig-red"; txt = "TAHAN"; }
          else { cls = "marshal"; txt = "JEDA"; }
        } else {
          if (st === "MINOR_GO") { cls = "sig-green"; txt = "JALAN"; }
          else if (st === "MAJOR_GO") { cls = "sig-red"; txt = "TAHAN"; }
          else { cls = "marshal"; txt = "JEDA"; }
        }
        if (dot) dot.className = `sig-dot ${cls}`;
        if (lbl) lbl.textContent = txt;
      };
      setMarshalDot("dotKsuMain", "lblKsuMain", ms.ksu?.phase, "main");
      setMarshalDot("dotKsuMinor", "lblKsuMinor", ms.ksu?.phase, "minor");
      setMarshalDot("dotRsMain", "lblRsMain", ms.rs?.phase, "main");
      setMarshalDot("dotRsMinor", "lblRsMinor", ms.rs?.phase, "minor");

      const pedBadge = document.getElementById("pedPhaseBadge");
      if (pedBadge) {
        const yogyaPed = CFG.scenario === "alt0" && ms.yogya?.phase === "PED_CROSS";
        pedBadge.hidden = !yogyaPed;
        const pedLbl = document.getElementById("lblPedPhase");
        if (pedLbl && yogyaPed) pedLbl.textContent = "JURU PARKIR YOGYA (PENYEBERANG)";
      }
      return;
    }

    setDot("dotKsuMain", "lblKsuMain", sKsuMain);
    setDot("dotKsuMinor", "lblKsuMinor", sKsuMin);
    setDot("dotRsMain", "lblRsMain", sRsMain);
    setDot("dotRsMinor", "lblRsMinor", sRsMin);

    const pedBadge = document.getElementById("pedPhaseBadge");
    if (pedBadge) {
      const pelActive = apillOn && (sPel.pedActive || sKsuMain.pedActive || sRsMain.pedActive);
      pedBadge.hidden = !pelActive;
      const pedLbl = document.getElementById("lblPedPhase");
      if (pedLbl && pelActive) {
        pedLbl.textContent = sPel.pedActive
          ? `PELICAN YOGYA (${Math.ceil(sPel.pedRem)}d)`
          : `PELICAN SIMPANG (${Math.ceil(Math.max(sKsuMain.pedRem || 0, sRsMain.pedRem || 0))}d)`;
      }
    }
  }

  /* ------------------------------------------------------------------------
     Time / Year / Period Context + Auto Lighting
     ------------------------------------------------------------------------ */
  function mapHourToPeriod(hr) {
    const h = Math.max(0, Math.min(23, Math.round(Number(hr) || 0)));
    if (h >= 6 && h <= 8) return { period: "pagi", session: "pagi" };
    if (h >= 11 && h <= 13) return { period: "siang", session: "siang" };
    if (h >= 16 && h <= 18) return { period: "sore", session: "sore" };
    if (h >= 19 && h <= 22) return { period: "malam", session: "malam" };
    return { period: "cycle24", session: "all" };
  }

  function syncPeriodFromGmapsHour(hr, opts = {}) {
    const h = Math.max(0, Math.min(23, Math.round(Number(hr) || 0)));
    CFG.gmapsHour = h;
    const mapped = mapHourToPeriod(h);
    if (!opts.keepSession) CFG.gmapsSession = mapped.session;
    CFG.period = mapped.period;
    CFG.lightingManualOverride = false;
    const perSel = document.getElementById("periodSelect");
    if (perSel && perSel.value !== CFG.period) perSel.value = CFG.period;
    if (engine) {
      engine.state.dynamicHour = h;
      lastCycle24Hour = h;
    }
    applyTimeContext({ reseed: false, syncTrafficHour: false });
  }

  function applyTimeContext(opts = {}) {
    const repHr = window.SIM3D.SSOT.getRepresentativeHour(CFG.period, engine?.state?.dynamicHour ?? 7);
    const dynHr = CFG.period === "cycle24" ? (engine?.state?.dynamicHour ?? repHr) : repHr;
    if (engine && CFG.period !== "cycle24") {
      engine.state.dynamicHour = repHr;
    }
    const perSel = document.getElementById("periodSelect");
    if (perSel && perSel.value !== CFG.period) perSel.value = CFG.period;
    const snap = window.SIM3D.SSOT.getPeriodSnapshot(CFG.year, CFG.period, CFG.volScale, dynHr);
    const yrEl = document.getElementById("lblTimeYear");
    const pdEl = document.getElementById("lblTimePeriod");
    const volEl = document.getElementById("lblTimeVolume");
    if (yrEl) yrEl.textContent = CFG.year === "2026" ? "2026 (Dasar)" : `${CFG.year} (+${Number(CFG.year) - 2026} Thn)`;
    if (pdEl) pdEl.textContent = `${snap.periodLabel} (${String(snap.hour).padStart(2, "0")}:00)`;
    if (volEl) volEl.textContent = `${snap.corridorKendHr.toLocaleString("id-ID")} kend/j (${snap.corridorSmpHr.toLocaleString("id-ID")} smp/j)`;

    if (!CFG.lightingManualOverride && worldRefs && scene && lights) {
      const targetLight = window.SIM3D.SSOT.getLightingForHour(dynHr);
      if (targetLight !== CFG.lighting) {
        CFG.lighting = targetLight;
        const lSel = document.getElementById("lightSelect");
        if (lSel) lSel.value = CFG.lighting;
        window.SIM3D.World.applySceneLighting(CFG.lighting, scene, lights, worldRefs, CFG.weatherMode);
        if (engine?.setEnvironmentMap && window.SIM3D.VehicleModels?.getProceduralEnvMap) {
          engine.setEnvironmentMap(window.SIM3D.VehicleModels.getProceduralEnvMap(renderer, CFG.lighting));
        }
        if (engine?.syncVehicleInstances) engine.syncVehicleInstances(CFG);
        if (renderer) renderer.shadowMap.needsUpdate = true;
      }
    }

    if (opts.reseed && engine && worldRefs) {
      const hr = window.SIM3D.SSOT.getRepresentativeHour(CFG.period, dynHr);
      const st = engine.reseedForContext(CFG, worldRefs, hr, 52);
      lastCycle24Hour = Math.floor(hr);
      lastHudUpdate = -1;
      if (st) updateLiveHud(st);
    }
    renderSSOTBox();
    renderScenarioSpotlight(CFG.scenario);
    if (opts.syncTrafficHour !== false) {
      if (CFG.period === "pagi" || CFG.period === "siang" || CFG.period === "sore" || CFG.period === "malam") {
        CFG.gmapsHour = Math.floor(repHr);
        CFG.gmapsSession = CFG.period;
      } else {
        CFG.gmapsHour = Math.max(0, Math.min(23, Math.floor(dynHr)));
        CFG.gmapsSession = "all";
      }
    }
    updateGmapsTrafficOverlay();
    window.SIM3D.Dashboard?.refresh?.();
  }

  /* ------------------------------------------------------------------------
     Google Maps Traffic Pattern Layer & 7-Day TC Timeseries Engine (v6.1)
     ------------------------------------------------------------------------ */
  function loadPrimaryTc7dFromStorage() {
    try {
      const raw = localStorage.getItem(TC7D_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.slots && typeof parsed.slots === "object") primaryTc7dOverride = parsed;
      }
    } catch (_e) {
      primaryTc7dOverride = null;
    }
  }

  async function loadGmapsTrafficData() {
    loadPrimaryTc7dFromStorage();
    try {
      const res = await fetch(`data/gmaps_traffic_timeseries.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) gmapsTrafficData = await res.json();
    } catch (_e) {
      gmapsTrafficData = null;
    }
    return gmapsTrafficData;
  }

  function getActiveWeeklyTc7d() {
    const base = gmapsTrafficData?.weekly_tc_7d;
    if (!base || !base.days) return null;
    if (!primaryTc7dOverride || !primaryTc7dOverride.slots) {
      return { ...base, isPrimary: false, primaryFileName: null, primaryCount: 0 };
    }
    const emp = base.meta?.emp_pkji_2023 || { sm: 0.2, mp: 1.0, au: 1.0, bus: 1.8, kb: 1.8 };
    const ksuShare = Number(base.meta?.rasio_simpang?.ksu_share ?? 0.84596);
    const rsShare = Number(base.meta?.rasio_simpang?.rs_share ?? 0.95455);
    const ratio24 = Number(base.meta?.rasio_24j_ke_9j ?? 1.79892);
    const base9h = Number(base.meta?.baseline_ssot?.total_9h_kend ?? 29690);
    const ovSlots = primaryTc7dOverride.slots;

    const mergedDays = {};
    for (const dk of base.day_order || Object.keys(base.days)) {
      const origDay = base.days[dk];
      const newSessions = {};
      let day9hK = 0;
      let day9hS = 0;
      let peakK = 0;
      let peakH = 17;

      for (const sMeta of base.sessions_meta || []) {
        const sid = sMeta.id;
        const origSes = origDay.sessions[sid];
        let sSm = 0, sMp = 0, sAu = 0, sBus = 0, sKb = 0, sK = 0, sSmp = 0, spdSum = 0, ciSum = 0;
        const newSlots = origSes.slots.map((sl) => {
          const ov = ovSlots[`${dk}_${sl.hour}`];
          const sm = ov ? ov.sm : sl.sm;
          const mp = ov ? ov.mp : sl.mp;
          const au = ov ? ov.au : sl.au;
          const bus = ov ? ov.bus : sl.bus;
          const kb = ov ? ov.kb : sl.kb;
          const totK = sm + mp + au + bus + kb;
          const totS = Number((sm * emp.sm + mp * emp.mp + au * emp.au + bus * emp.bus + kb * emp.kb).toFixed(1));
          const ksuK = Math.round(totK * ksuShare);
          const ksuS = Number((totS * ksuShare).toFixed(1));
          const rsK = Math.round(totK * rsShare);
          const rsS = Number((totS * rsShare).toFixed(1));
          sSm += sm; sMp += mp; sAu += au; sBus += bus; sKb += kb;
          sK += totK; sSmp += totS;
          spdSum += sl.avg_speed_kmj; ciSum += sl.avg_ci;
          if (totK > peakK) { peakK = totK; peakH = sl.hour; }
          return {
            ...sl,
            sm, mp, au, bus, kb,
            total_kend: totK, total_smp: totS,
            ksu_kend: ksuK, ksu_smp: ksuS,
            rs_kend: rsK, rs_smp: rsS,
            isPrimarySlot: Boolean(ov),
          };
        });
        newSessions[sid] = {
          ...origSes,
          subtotal: {
            sm: sSm, mp: sMp, au: sAu, bus: sBus, kb: sKb,
            total_kend: sK, total_smp: Number(sSmp.toFixed(1)),
            ksu_kend: Math.round(sK * ksuShare), ksu_smp: Number((sSmp * ksuShare).toFixed(1)),
            rs_kend: Math.round(sK * rsShare), rs_smp: Number((sSmp * rsShare).toFixed(1)),
            avg_speed_kmj: Number((spdSum / Math.max(1, newSlots.length)).toFixed(1)),
            avg_ci: Number((ciSum / Math.max(1, newSlots.length)).toFixed(2)),
          },
          slots: newSlots,
        };
        day9hK += sK;
        day9hS += sSmp;
      }
      mergedDays[dk] = {
        ...origDay,
        dayFactor: Number((day9hK / Math.max(1, base9h)).toFixed(4)),
        total_9h_kend: day9hK,
        total_9h_smp: Number(day9hS.toFixed(1)),
        lhr_est_kend: Math.round(day9hK * ratio24),
        lhr_est_smp: Number((day9hS * ratio24).toFixed(1)),
        peak_hour: peakH,
        peak_kend: peakK,
        sessions: newSessions,
      };
    }

    return {
      ...base,
      days: mergedDays,
      isPrimary: true,
      primaryFileName: primaryTc7dOverride.fileName || "CSV Primer 7 Hari",
      primaryCount: Object.keys(ovSlots).length,
      primaryImportedAt: primaryTc7dOverride.importedAt || "",
    };
  }

  function importPrimaryTc7dCsv(csvText, fileName = "tc_primer_7hari.csv") {
    const lines = String(csvText || "").replace(/\r\n/g, "\n").split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return { ok: false, count: 0, message: "Berkas CSV kosong atau hanya berisi header." };
    const delim = lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
    const hdr = lines[0].split(delim).map((h) => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""));
    const idxHari = hdr.findIndex((h) => h === "hari" || h === "day");
    const idxJam = hdr.findIndex((h) => h === "jam" || h === "hour" || h === "waktu");
    const idxSm = hdr.findIndex((h) => h === "sm" || h === "motor" || h === "sepeda_motor");
    const idxMp = hdr.findIndex((h) => h === "mp" || h === "mobil" || h === "mpv");
    const idxAu = hdr.findIndex((h) => h === "au" || h === "angkot");
    const idxBus = hdr.findIndex((h) => h === "bus" || h === "biskita");
    const idxKb = hdr.findIndex((h) => h === "kb" || h === "truk" || h === "kend_berat");
    if (idxHari < 0 || idxJam < 0 || idxSm < 0 || idxMp < 0) {
      return { ok: false, count: 0, message: "Header wajib minimal: hari, jam, sm, mp (opsional: au, bus, kb)." };
    }
    const dayAlias = {
      senin: "senin", sen: "senin", mon: "senin", monday: "senin",
      selasa: "selasa", sel: "selasa", tue: "selasa", tuesday: "selasa",
      rabu: "rabu", rab: "rabu", wed: "rabu", wednesday: "rabu",
      kamis: "kamis", kam: "kamis", thu: "kamis", thursday: "kamis",
      jumat: "jumat", jum: "jumat", fri: "jumat", friday: "jumat",
      sabtu: "sabtu", sab: "sabtu", sat: "sabtu", saturday: "sabtu",
      minggu: "minggu", min: "minggu", sun: "minggu", sunday: "minggu",
    };
    const validHours = new Set([6, 7, 8, 11, 12, 13, 16, 17, 18]);
    const parsedSlots = {};
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(delim).map((c) => c.trim());
      const dk = dayAlias[String(cols[idxHari] || "").toLowerCase()];
      const hrMatch = String(cols[idxJam] || "").match(/^(\d{1,2})/);
      const hr = hrMatch ? Number(hrMatch[1]) : -1;
      if (!dk || !validHours.has(hr)) continue;
      const sm = Math.max(0, Math.round(Number(cols[idxSm]) || 0));
      const mp = Math.max(0, Math.round(Number(cols[idxMp]) || 0));
      const au = idxAu >= 0 ? Math.max(0, Math.round(Number(cols[idxAu]) || 0)) : 0;
      const bus = idxBus >= 0 ? Math.max(0, Math.round(Number(cols[idxBus]) || 0)) : 0;
      const kb = idxKb >= 0 ? Math.max(0, Math.round(Number(cols[idxKb]) || 0)) : 0;
      if (sm + mp + au + bus + kb <= 0) continue;
      parsedSlots[`${dk}_${hr}`] = { sm, mp, au, bus, kb };
    }
    const cnt = Object.keys(parsedSlots).length;
    if (cnt === 0) {
      return { ok: false, count: 0, message: "Tidak ditemukan baris slot jam sibuk valid (Pagi 06-08, Siang 11-13, Sore 16-18)." };
    }
    primaryTc7dOverride = {
      fileName,
      importedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
      slots: parsedSlots,
    };
    try { localStorage.setItem(TC7D_STORAGE_KEY, JSON.stringify(primaryTc7dOverride)); } catch (_e) {}
    updateGmapsTrafficOverlay();
    window.SIM3D.Dashboard?.refresh?.();
    return { ok: true, count: cnt, message: `Berhasil memuat ${cnt} slot jam sibuk Data Primer CSV (${fileName}).` };
  }

  function resetPrimaryTc7d() {
    primaryTc7dOverride = null;
    try { localStorage.removeItem(TC7D_STORAGE_KEY); } catch (_e) {}
    updateGmapsTrafficOverlay();
    window.SIM3D.Dashboard?.refresh?.();
  }

  function computeGmapsSnapshot(hourArg = null, scenarioOverride = null, modeOverride = null, dayOverride = null) {
    if (!gmapsTrafficData || !gmapsTrafficData.profiles) return null;
    const hr = Math.max(0, Math.min(23, Math.round(hourArg !== null ? hourArg : CFG.gmapsHour)));
    const dayKey = dayOverride !== null ? dayOverride : (CFG.gmapsDay || "all");
    const wk7 = getActiveWeeklyTc7d();
    const dayObj = dayKey !== "all" && wk7?.days?.[dayKey] ? wk7.days[dayKey] : null;

    const profKey = dayObj
      ? (dayKey === "sabtu" || dayKey === "minggu" ? "weekend" : "weekday")
      : (gmapsTrafficData.profiles[CFG.gmapsProfile] ? CFG.gmapsProfile : "peak_observed");
    const prof = gmapsTrafficData.profiles[profKey];
    const row = prof.hourly?.[hr] || prof.hourly?.[17];
    if (!row) return null;

    let daySlot = null;
    if (dayObj) {
      for (const sKey of ["pagi", "siang", "sore"]) {
        const found = dayObj.sessions?.[sKey]?.slots?.find((sl) => sl.hour === hr);
        if (found) { daySlot = found; break; }
      }
    }

    const sc = scenarioOverride || CFG.scenario || "alt0";
    const mode = modeOverride || CFG.gmapsMode || "scenario";
    const scFactor = mode === "observed"
      ? 1.0
      : Number(gmapsTrafficData.scenario_improvement_factors?.[sc]?.sevMul ?? 1.0);
    const yrMul = mode === "observed"
      ? 1.0
      : Math.pow(window.SIM3D.SSOT?.getYearGrowthFactor?.(CFG.year || "2026") || 1.0, 0.55);
    const volMul = mode === "observed" ? 1.0 : Math.max(0.75, Math.min(1.35, Number(CFG.volScale || 1.0)));

    const segMap = {};
    let spdSum = 0, ciSum = 0, cnt = 0, maxLvl = 1;
    const segDefs = gmapsTrafficData.segments || [];
    for (const sd of segDefs) {
      const vb = Number(sd.freeFlowKmh || 38);
      const raw = (daySlot?.segments?.[sd.id]) || row.segments?.[sd.id] || { lvl: 1, sev: 1.0, spdKmh: vb, ci: 1.0 };
      const dayScale = dayObj && !daySlot ? Number(dayObj.dayFactor || 1.0) : 1.0;
      const rawSpd = Math.max(4.0, Number(raw.spdKmh || vb));
      const rawCi = Math.max(1.0, Number(raw.ci || (vb / rawSpd)));
      const baseExcess = Math.max(0, rawCi - 1.0) * dayScale;
      const adjCi = Number(Math.max(1.0, Math.min(6.0, 1.0 + baseExcess * scFactor * yrMul * volMul)).toFixed(2));
      const spdKmh = Number(Math.max(4.5, Math.min(vb * 0.95, vb / adjCi)).toFixed(1));
      const ci = Number(Math.max(1.0, vb / Math.max(4.5, spdKmh)).toFixed(2));
      const lvl = ci > 2.60 ? 4 : ci > 1.75 ? 3 : ci > 1.25 ? 2 : 1;
      segMap[sd.id] = { lvl, sev: ci, spdKmh, ci, obsTypicalLvl: raw.obsTypicalLvl ?? null };
      spdSum += spdKmh;
      ciSum += ci;
      if (lvl > maxLvl) maxLvl = lvl;
      cnt++;
    }

    const ssotHrRow = window.SIM3D.SSOT?.ssot?.hourly_24h?.[hr];
    const tcKend = daySlot
      ? daySlot.total_kend
      : Math.round((row.ssotKend || ssotHrRow?.total_kend || 0) * (dayObj ? dayObj.dayFactor : 1.0));
    const tcSmp = daySlot
      ? daySlot.total_smp
      : Number(((ssotHrRow?.total_smp ?? tcKend * 0.6) * (dayObj ? dayObj.dayFactor : 1.0)).toFixed(1));

    return {
      profileKey: profKey,
      profileLabel: dayObj ? `${dayObj.label} (${dayObj.kind})` : prof.label,
      dayKey,
      dayLabel: dayObj ? dayObj.label : "Rata-rata 7 Hari",
      isPrimaryTc: Boolean(daySlot?.isPrimarySlot || wk7?.isPrimary),
      mode,
      scenario: sc,
      hour: hr,
      label: `${String(hr).padStart(2, "0")}:00`,
      periode: row.periode || "Normal",
      ssotKend: tcKend,
      tcKend,
      tcSmp,
      avgSpeedKmh: cnt ? Number((spdSum / cnt).toFixed(1)) : 30.0,
      avgCi: cnt ? Number((ciSum / cnt).toFixed(2)) : 1.0,
      maxLvl,
      segments: segMap,
    };
  }

  function updateGmapsTrafficOverlay() {
    const snap = computeGmapsSnapshot();
    const rng = document.getElementById("rngTrafficHour");
    const lblH = document.getElementById("lblGmapsHour");
    const lblS = document.getElementById("lblGmapsAvgSpd");
    const lblC = document.getElementById("lblGmapsAvgCi");
    const lblTc = document.getElementById("lblGmapsTcVol");
    const lblSrc = document.getElementById("lblGmapsTcStatus");
    const selDay = document.getElementById("selGmapsDay");
    const selSes = document.getElementById("selGmapsSession");
    if (selDay && selDay.value !== CFG.gmapsDay) selDay.value = CFG.gmapsDay;
    if (selSes && selSes.value !== CFG.gmapsSession) selSes.value = CFG.gmapsSession;
    const hrStr = `${String(CFG.gmapsHour).padStart(2, "0")}:00 WIB`;
    if (rng) {
      rng.value = String(CFG.gmapsHour);
      rng.setAttribute("aria-valuetext", hrStr);
      rng.style.setProperty("--attr-min", rng.min || "0");
      rng.style.setProperty("--attr-max", rng.max || "23");
      rng.style.setProperty("--control-value", String(CFG.gmapsHour));
    }
    if (lblH) lblH.textContent = hrStr;
    if (snap) {
      if (lblS) lblS.textContent = `Kecepatan: ${snap.avgSpeedKmh.toFixed(1).replace(".", ",")} km/j`;
      if (lblC) lblC.textContent = `Indeks CI: ${snap.avgCi.toFixed(2).replace(".", ",")}`;
      if (lblTc) lblTc.textContent = `TC (${snap.dayKey === "all" ? "Rata2 7H" : snap.dayLabel}): ${snap.tcKend.toLocaleString("id-ID")} kend/j (${Math.round(snap.tcSmp).toLocaleString("id-ID")} smp/j)`;
      if (lblSrc) {
        lblSrc.textContent = snap.isPrimaryTc ? "Primer CSV" : "Analisis Database Kajian";
        lblSrc.classList.toggle("is-primary", Boolean(snap.isPrimaryTc));
      }
      if (worldRefs && window.SIM3D.World?.updateGmapsTrafficLayer) {
        window.SIM3D.World.updateGmapsTrafficLayer(worldRefs, snap.segments, CFG.showGmapsTraffic);
      }
    } else if (worldRefs?.gmapsTrafficGroup) {
      worldRefs.gmapsTrafficGroup.visible = Boolean(CFG.showGmapsTraffic);
    }
  }

  /* ------------------------------------------------------------------------
     Live Telemetry HUD, Vehicle Legend, & Chart
     ------------------------------------------------------------------------ */
  function updateLiveHud(stats) {
    if (!engine || !stats) return;
    if (engine.state.simTime - lastHudUpdate < 0.30) return;
    lastHudUpdate = engine.state.simTime;

    const sec = Math.floor(engine.state.simTime);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    document.getElementById("lblSimTime").textContent =
      `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

    if (CFG.period === "cycle24") {
      const nextHr = Math.floor((17 + engine.state.simTime / 14) % 24);
      if (nextHr !== lastCycle24Hour) {
        lastCycle24Hour = nextHr;
        engine.state.dynamicHour = nextHr;
        applyTimeContext({ reseed: false });
      }
    }

    const throughput = engine.state.simTime > 6
      ? Math.round((engine.state.throughputCount / engine.state.simTime) * 3600)
      : Math.round(window.SIM3D.SSOT.getEffectiveDemandRate(CFG.year, CFG.period, CFG.volScale, engine.state.dynamicHour));

    document.getElementById("kpiActive").textContent = String(stats.activeVehicles);
    document.getElementById("kpiThroughput").textContent = throughput.toLocaleString("id-ID");
    document.getElementById("kpiSpeed").textContent = `${stats.avgSpeedKmh.toFixed(1).replace(".", ",")} km/j`;
    document.getElementById("kpiDelay").textContent = `${(stats.avgDelayS ?? 4.5).toFixed(1).replace(".", ",")} det`;
    const kpiQRs = document.getElementById("kpiQueueRs");
    const kpiQKsu = document.getElementById("kpiQueueKsu");
    const kpiQRsSub = document.getElementById("kpiQueueRsSub");
    const kpiQKsuSub = document.getElementById("kpiQueueKsuSub");
    const qRsVal = Math.round(stats.rsQueueM || 0);
    const qKsuVal = Math.round(stats.ksuQueueM || 0);
    if (kpiQRs) {
      kpiQRs.textContent = `${qRsVal} m`;
      const rb = stats.rsQueueBreakdown;
      if (rb) kpiQRs.title = `Kaki R. Saleh: ${rb.south} m | Tole Timur: ${rb.wb} m | Segmen Yogya: ${rb.linkEb} m`;
    }
    if (kpiQKsu) {
      kpiQKsu.textContent = `${qKsuVal} m`;
      const kb = stats.ksuQueueBreakdown;
      if (kb) kpiQKsu.title = `Kaki KSU: ${kb.south} m | Tole Barat: ${kb.eb} m | Segmen Yogya: ${kb.wb} m`;
    }
    if (kpiQRsSub) {
      kpiQRsSub.textContent = stats.rsQueueLeg || (qRsVal >= 6 ? "Pendekat R. Saleh" : "Lancar");
      kpiQRsSub.className = qRsVal >= 65 ? "kpi-sub is-bad" : qRsVal >= 25 ? "kpi-sub is-warn" : "kpi-sub";
    }
    if (kpiQKsuSub) {
      kpiQKsuSub.textContent = stats.ksuQueueLeg || (qKsuVal >= 6 ? "Pendekat KSU" : "Lancar");
      kpiQKsuSub.className = qKsuVal >= 65 ? "kpi-sub is-bad" : qKsuVal >= 25 ? "kpi-sub is-warn" : "kpi-sub";
    }

    const d = stats.avgDelayS ?? 14.5;
    const los = d <= 5 ? "A" : d <= 15 ? "B" : d <= 25 ? "C" : d <= 40 ? "D" : d <= 60 ? "E" : "F";
    const losEl = document.getElementById("losGrade");
    const losBanner = document.getElementById("losBanner");
    if (losEl) losEl.textContent = los;
    if (losBanner) {
      losBanner.className = "los-banner";
      losBanner.classList.add(los === "A" || los === "B" || los === "C" ? "los-good" : los === "D" ? "los-warn" : "los-bad");
    }

    const spBadge = document.getElementById("spillbackBadge");
    const spLbl = document.getElementById("lblSpillbackStatus");
    if (spLbl && spBadge) {
      const qRs = Math.round(stats.rsQueueM);
      const qKsu = Math.round(stats.ksuQueueM);
      const spdKmh = Number(stats.avgSpeedKmh ?? 25);
      spBadge.className = "hud-chip spillback-badge";
      if (qRs >= 110 && qKsu >= 100 && spdKmh <= 10.5) {
        spLbl.textContent = "SPILLBACK KSU!";
        spBadge.classList.add("is-danger");
      } else if (qRs >= 100 || (qRs + qKsu >= 165 && spdKmh <= 14.5) || los === "E" || los === "F" || spdKmh <= 12.0) {
        spLbl.textContent = qRs >= 100 ? "PADAT (<262 m)" : `TERHAMBAT (LOS ${los})`;
        spBadge.classList.add("is-danger");
      } else if (qRs >= 78 || (qRs + qKsu >= 130 && spdKmh <= 15.5) || los === "D" || spdKmh <= 14.5) {
        spLbl.textContent = "RAMAI (<262 m)";
        spBadge.classList.add("is-warn");
      } else {
        spLbl.textContent = "TERKENDALI";
      }
    }

    // Update Live Vehicle Legend Counters & Bars
    const vc = engine.state.variantCounts || { SM: 0, MP: 0, AU: 0, BUS: 0, KB: 0 };
    const totalLive = Math.max(1, (vc.SM || 0) + (vc.MP || 0) + (vc.AU || 0) + (vc.BUS || 0) + (vc.KB || 0));
    const compSsot = window.SIM3D.SSOT.getComposition();
    const rowDefs = [
      ["legSm", "legBarSm", vc.SM || 0, compSsot.sm],
      ["legMp", "legBarMp", vc.MP || 0, compSsot.mp],
      ["legAu", "legBarAu", vc.AU || 0, compSsot.au],
      ["legKb", "legBarKb", vc.KB || 0, compSsot.kb],
      ["legBus", "legBarBus", vc.BUS || 0, compSsot.bus],
    ];
    rowDefs.forEach(([txtId, barId, cnt, ssotShare]) => {
      const pct = ((cnt / totalLive) * 100).toFixed(1).replace(".", ",");
      const ssotPct = ((ssotShare || 0) * 100).toFixed(1).replace(".", ",");
      const txtEl = document.getElementById(txtId);
      const barEl = document.getElementById(barId);
      if (txtEl) txtEl.textContent = `${cnt} (${pct}% / ${ssotPct}%)`;
      if (barEl) barEl.style.width = `${Math.max(2, (cnt / totalLive) * 100).toFixed(1)}%`;
    });

    telemetryHistory.push({
      waktu_simulasi: document.getElementById("lblSimTime").textContent,
      kendaraan_aktif: stats.activeVehicles,
      throughput_per_jam: throughput,
      kecepatan_kmj: Number(stats.avgSpeedKmh.toFixed(2)),
      tundaan_rs_det: Number((stats.avgDelayS ?? 14.5).toFixed(2)),
      antrean_rs_m: Math.round(stats.rsQueueM),
      antrean_ksu_m: Math.round(stats.ksuQueueM),
      los,
    });
    if (telemetryHistory.length > 140) telemetryHistory.shift();
    drawLiveChart();
    if (lastSsotLiveRefresh < 0 || engine.state.simTime < lastSsotLiveRefresh || engine.state.simTime - lastSsotLiveRefresh >= 0.6) {
      lastSsotLiveRefresh = engine.state.simTime;
      updateSsotLivePill();
    }
  }

  function updateSsotLivePill() {
    const spdEl = document.getElementById("ssotLiveSpeedVal");
    const adjEl = document.getElementById("ssotLiveAdjVal");
    if (!spdEl || !adjEl) {
      renderSSOTBox();
      return;
    }
    const lt = engine?.state?.liveTelemetry;
    const lastHist = telemetryHistory[telemetryHistory.length - 1];
    const spdLive = lt?.speedKmh ?? lastHist?.kecepatan_kmj ?? null;
    const dlyLive = lt?.rsWaitS ?? lastHist?.tundaan_rs_det ?? null;
    const dynAdj = window.SIM3D.SSOT.computeDynamicAdjustmentFactor?.(CFG.scenario, CFG.frictionPct, CFG.weatherMode, CFG) ?? 1.0;
    spdEl.textContent = spdLive !== null
      ? `${Number(spdLive).toFixed(1).replace(".", ",")} km/j · ${Number(dlyLive || 0).toFixed(1).replace(".", ",")} det`
      : "Siap";
    adjEl.textContent = `${dynAdj.toFixed(2).replace(".", ",")}x (HS ${CFG.frictionPct}%)`;
  }

  function drawLiveChart() {
    const cvs = document.getElementById("liveChart");
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    const W = cvs.width, H = cvs.height;
    const isDark = getActiveTheme() === "dark";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = isDark ? "#101724" : "#dde5ef";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isDark ? "rgba(148,163,184,0.16)" : "rgba(51,78,104,0.14)";
    ctx.lineWidth = 1;
    for (let y = 22; y < H; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const hist = telemetryHistory.slice(-55);
    if (hist.length >= 2) {
      ctx.strokeStyle = isDark ? "#2dd4bf" : "#0d9488";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      hist.forEach((p, idx) => {
        const x = (idx / (hist.length - 1)) * (W - 10) + 5;
        const spdVal = Number(p.kecepatan_kmj ?? p.speed ?? 0);
        const y = H - 8 - Math.min(1, Math.max(0, spdVal / 50)) * (H - 24);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.strokeStyle = isDark ? "#fbbf24" : "#d97706";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      hist.forEach((p, idx) => {
        const x = (idx / (hist.length - 1)) * (W - 10) + 5;
        const qVal = Math.max(Number(p.antrean_ksu_m || 0), Number(p.antrean_rs_m || 0));
        const y = H - 8 - Math.min(1, Math.max(0, qVal / 260)) * (H - 24);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    const latest = hist[hist.length - 1];
    const spdStr = latest ? `${Number(latest.kecepatan_kmj ?? 0).toFixed(1).replace(".", ",")} km/j` : "-";
    const qStr = latest ? `${Math.round(Math.max(latest.antrean_rs_m || 0, latest.antrean_ksu_m || 0))} m` : "-";
    ctx.font = "700 10px Calibri, sans-serif";
    ctx.fillStyle = isDark ? "#2dd4bf" : "#0d9488";
    ctx.fillText(`Kecepatan: ${spdStr}`, 7, 13);
    ctx.fillStyle = isDark ? "#fbbf24" : "#b45309";
    ctx.fillText(`Antrean Max: ${qStr}`, 136, 13);
  }

  function renderSSOTBox() {
    const box = document.getElementById("ssotBox");
    const ssot = window.SIM3D.SSOT.ssot;
    if (!box || !ssot) return;

    const dynHr = engine?.state?.dynamicHour ?? 7;
    const snap = window.SIM3D.SSOT.getPeriodSnapshot(CFG.year, CFG.period, CFG.volScale, dynHr);
    const yrKey = ["2026", "2031", "2036", "2041", "2046"].includes(CFG.year) ? CFG.year : "2026";
    const yrShort = yrKey.slice(-2);
    const scKeys = ["alt0", "alt1", "alt2", "alt3"];
    const activeScIdx = Math.max(0, scKeys.indexOf(CFG.scenario));
    const activeScTag = window.SIM3D.SSOT.formatAltCode?.(scKeys[activeScIdx]) || `ALT-${activeScIdx}`;
    const activeEk = activeScIdx > 0 ? ssot.ekonomi?.[activeScIdx - 1] : null;
    const alt2Ek = ssot.ekonomi?.[1];
    const activeMca = ssot.mca_totals?.[scKeys[activeScIdx]];
    const mcaAlt2 = ssot.mca_totals?.alt2;
    const dynAdj = window.SIM3D.SSOT.computeDynamicAdjustmentFactor?.(CFG.scenario, CFG.frictionPct, CFG.weatherMode, CFG) ?? 1.0;
    const lt = engine?.state?.liveTelemetry;
    const lastHist = telemetryHistory[telemetryHistory.length - 1];
    const spdLive = lt?.speedKmh ?? lastHist?.kecepatan_kmj ?? null;
    const dlyLive = lt?.rsWaitS ?? lastHist?.tundaan_rs_det ?? null;
    const liveStrip = `
      <div class="ssot-live-row">
        <div class="ssot-live-pill"><span>Live Simulasi 3D</span><strong id="ssotLiveSpeedVal">${spdLive !== null ? `${Number(spdLive).toFixed(1).replace(".", ",")} km/j &middot; ${Number(dlyLive || 0).toFixed(1).replace(".", ",")} det` : "Siap"}</strong></div>
        <div class="ssot-live-pill"><span>Koreksi HS &amp; Cuaca</span><strong id="ssotLiveAdjVal">${dynAdj.toFixed(2).replace(".", ",")}x (HS ${CFG.frictionPct}%)</strong></div>
      </div>`;
    const periodNote = `Beban ${snap.year} &middot; ${snap.periodLabel}: ${snap.corridorKendHr.toLocaleString("id-ID")} kend/j (${Math.round(snap.corridorSmpHr).toLocaleString("id-ID")} smp/j)`;
    const ruasScMulMap = { alt0: 1.0, alt1: 0.90, alt2: 0.78, alt3: 0.64 };
    const ruasScMul = ruasScMulMap[CFG.scenario] ?? 1.0;

    if (CFG.ssotMiniTab === "ruas") {
      const ruasRows = (ssot.kinerja_ruas_2026 || [])
        .map((r) => {
          const baseVc = Number(r.vc_ratio ?? r.vc ?? 0.802);
          const vcDyn = Number((baseVc * snap.totalFactor * dynAdj * ruasScMul).toFixed(3));
          const losDyn = vcDyn <= 0.45 ? "B" : vcDyn <= 0.7 ? "C" : vcDyn <= 0.85 ? "D" : vcDyn <= 1.0 ? "E" : "F";
          return `<tr><td>${String(r.segmen || "").replace("Jl. ", "")}</td><td>${baseVc.toFixed(3).replace(".", ",")}</td><td class="col-active-year">${vcDyn.toFixed(3).replace(".", ",")}</td><td><strong>${losDyn}</strong></td></tr>`;
        })
        .join("");
      box.innerHTML = `
        ${liveStrip}
        <table>
          <thead><tr><th>Segmen Ruas</th><th>Puncak 26</th><th class="col-active-year">${activeScTag} '${yrShort}</th><th>LOS</th></tr></thead>
          <tbody>${ruasRows}</tbody>
        </table>
        <div class="ssot-highlight-pill">
          ${periodNote}<br/>${activeScTag}: Segmen Penghubung 261,99 m (HS ${CFG.frictionPct}%, faktor kapasitas ruas ${ruasScMul.toFixed(2).replace(".", ",")}x).
        </div>`;
      window.SIM3D.Glossary?.decorate?.(box);
      return;
    }

    const srcArr = CFG.ssotMiniTab === "ksu" ? ssot.proyeksi_ksu : ssot.proyeksi;
    const nodeProp = CFG.ssotMiniTab === "ksu" ? "ksu" : "rs";
    const rows = (srcArr || [])
      .map((p, idx) => {
        const tag = window.SIM3D.SSOT.formatAltCode?.(scKeys[idx] || `alt${idx}`) || `ALT-${idx}`;
        const hl = idx === activeScIdx ? ' style="font-weight:800;color:var(--accent-green)"' : "";
        const met = window.SIM3D.SSOT.getScenarioMetricsForYear(scKeys[idx] || "alt2", yrKey, CFG.period, dynHr, CFG.volScale);
        const nm = met[nodeProp];
        const rowAdj = idx === activeScIdx ? dynAdj : 1.0;
        const djShown = nm.djEff * rowAdj;
        const losShown = djShown <= 0.45 ? "B" : djShown <= 0.7 ? "C" : djShown <= 0.85 ? "D" : djShown <= 1.0 ? "E" : "F";
        return `<tr${hl}><td>${tag}</td><td>${Number(p.dj_2026 || 0).toFixed(3).replace(".", ",")}</td><td class="col-active-year">${djShown.toFixed(3).replace(".", ",")}</td><td>${rowAdj !== 1.0 ? losShown : nm.losEff}</td></tr>`;
      })
      .join("");

    let econPillHtml = "";
    if (activeEk) {
      const npvM = activeEk.npv / 1e9;
      const npvStr = npvM < 0 ? `-Rp${Math.abs(npvM).toFixed(2).replace(".", ",")} M` : `Rp${npvM.toFixed(2).replace(".", ",")} M`;
      const statusTag = Number(activeEk.bcr) >= 1 ? "LAYAK" : "TIDAK LAYAK";
      econPillHtml = `<div class="ssot-highlight-pill">${periodNote}<br/>${activeScTag} (20 Thn): BCR ${activeEk.bcr.toFixed(2).replace(".", ",")} | IRR ${activeEk.irr_pct.toFixed(1).replace(".", ",")}% | NPV ${npvStr} | <strong>${statusTag}</strong> | MCA ${activeMca ? activeMca.toFixed(2).replace(".", ",") : "-"}</div>`;
    } else if (alt2Ek) {
      econPillHtml = `<div class="ssot-highlight-pill">${periodNote}<br/>ALT-0 Baseline (Rp0): Tanpa Penanganan | Rekomendasi ALT-2: BCR ${alt2Ek.bcr.toFixed(2).replace(".", ",")} | NPV Rp${(alt2Ek.npv / 1e9).toFixed(2).replace(".", ",")} M | MCA ${mcaAlt2 ? mcaAlt2.toFixed(2).replace(".", ",") : "4,51"}</div>`;
    }

    box.innerHTML = `
      ${liveStrip}
      <table>
        <thead><tr><th>Skenario</th><th>Puncak 26</th><th class="col-active-year">${yrKey === "2026" ? "Aktif 26" : `DJ ${yrShort}`}</th><th>LOS</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${econPillHtml}`;
    window.SIM3D.Glossary?.decorate?.(box);
  }

  function refreshDataStatusUI() {
    const store = window.SIM3D.SSOT.state;
    const ssot = window.SIM3D.SSOT.ssot;
    const meta = window.SIM3D.SSOT.meta || {};
    if (!ssot) return;

    const badgeTxt = document.getElementById("dataStatusText");
    const syncDot = document.getElementById("headerSyncDot");
    const statusDot = document.getElementById("statusPillDot");
    if (badgeTxt) {
      const srcShort = store.isCustomOverride
        ? store.customLabel
        : "Database Kajian | Simpang Ganda OSM 2/2-TT";
      badgeTxt.textContent = `${srcShort} | Puncak: ${ssot.totals_24h.peak_kend.toLocaleString("id-ID")} kend/j | Jarak: 261,99 m`;
      window.SIM3D.Glossary?.decorate?.(badgeTxt);
    }
    syncDot?.classList.toggle("custom", store.isCustomOverride);
    if (statusDot) statusDot.style.background = store.isCustomOverride ? "var(--accent-amber)" : "var(--accent-green)";

    document.getElementById("syncSourceLabel").textContent = store.isCustomOverride
      ? store.customLabel
      : "Analisis Database Kajian (2026-2046)";
    document.getElementById("syncVersionHash").textContent = store.isCustomOverride ? "Data Kustom" : "Terverifikasi";
    document.getElementById("syncTimestamp").textContent = meta.exported_at_iso ? meta.exported_at_iso.replace("T", " ").slice(0, 19) : "-";
    document.getElementById("syncPeakFlow").textContent = `${ssot.totals_24h.peak_kend.toLocaleString("id-ID")} kend/jam (${ssot.totals_24h.total_kend.toLocaleString("id-ID")}/hr)`;
    document.getElementById("btnResetBaseline").hidden = !store.isCustomOverride;

    renderSSOTBox();
    if (worldRefs) renderScenarioSpotlight(CFG.scenario);
    window.SIM3D.Dashboard?.refresh?.();
  }

  /* ------------------------------------------------------------------------
     Overlays Collision Packing + 4 Direction Badges + 4 Hazard Pins + 5 CCTV Pins
     ------------------------------------------------------------------------ */
  function projectOverlayGroup(items, containerEl, visible, displayStyle, occupied, hideIfBusy, filterFn) {
    if (!containerEl) return;
    if (!visible || !items || !items.length) {
      containerEl.style.display = "none";
      return;
    }
    containerEl.style.display = "block";
    const w = cachedWrapW;
    const h = cachedWrapH;
    const els = containerEl.children;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const el = els[i];
      if (!el) continue;
      if (filterFn && !filterFn(it)) {
        el.style.display = "none";
        continue;
      }
      _projVec.copy(it.worldPos || it.pos).project(camera);
      if (_projVec.z > 1 || _projVec.x < -0.97 || _projVec.x > 0.97 || _projVec.y < -0.95 || _projVec.y > 0.95) {
        el.style.display = "none";
        continue;
      }
      const px = (_projVec.x * 0.5 + 0.5) * w;
      const py = (-_projVec.y * 0.5 + 0.5) * h;
      const ew = it._ew || (it._ew = el.offsetWidth || 88);
      const eh = it._eh || (it._eh = el.offsetHeight || 24);
      const nx = Math.round(Math.max(ew * 0.5 + 6, Math.min(w - ew * 0.5 - 6, px)));
      const ny = Math.round(Math.max(42, Math.min(h - 54, py)));
      const rect = [nx - ew * 0.5 - 4, ny - eh * 0.5 - 3, nx + ew * 0.5 + 4, ny + eh * 0.5 + 3];

      let overlaps = false;
      if (hideIfBusy) {
        for (let r = 0; r < occupied.length; r++) {
          const o = occupied[r];
          if (!(rect[2] < o[0] || rect[0] > o[2] || rect[3] < o[1] || rect[1] > o[3])) {
            overlaps = true;
            break;
          }
        }
      }
      if (overlaps) {
        el.style.display = "none";
        continue;
      }
      el.style.display = displayStyle;
      el.style.left = `${nx}px`;
      el.style.top = `${ny}px`;
      occupied.push(rect);
    }
  }

  function ensureLabelDomBuilt() {
    const layer = document.getElementById("labelLayer");
    const anchors = worldRefs?.labelAnchors || [];
    if (layer && layer.childElementCount !== anchors.length) {
      layer.innerHTML = "";
      anchors.forEach((la) => {
        const div = document.createElement("div");
        const cls = ["scene-label"];
        if (la.kind === "road") cls.push("lbl-road");
        if (la.tier === "detail") cls.push("lbl-detail");
        div.className = cls.join(" ");
        div.textContent = la.text;
        layer.appendChild(div);
      });
    }
    return layer;
  }

  function buildDirectionBadges() {
    const layer = document.getElementById("directionLayer");
    const anchors = worldRefs?.directionAnchors || [];
    activeDirectionBadges = anchors.map((d) => ({ ...d, worldPos: d.pos }));
    if (!layer) return;
    layer.innerHTML = "";
    activeDirectionBadges.forEach((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dir-sign-badge";
      btn.dataset.dirId = d.id;
      btn.dataset.arrowDeg = "0";
      btn.setAttribute("aria-label", `${d.title} (${d.sub})`);
      btn.innerHTML = `<span class="dir-arrow"><svg class="dir-arrow-svg" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M4 12h14m0 0-5.5-5.5M18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="dir-txt"><strong>${d.title}</strong><span>${d.sub}</span></span>`;
      btn.addEventListener("click", () => {
        flyCameraTo(d.camPos, d.camTgt, 760);
        showToast(`${d.title} (${d.sub})`, 3600);
      });
      layer.appendChild(btn);
    });
  }

  function updateDirectionArrows() {
    const layer = document.getElementById("directionLayer");
    if (!layer || !CFG.showDirectionSigns || !camera) return;
    const w = cachedWrapW, h = cachedWrapH;
    const els = layer.children;
    for (let i = 0; i < activeDirectionBadges.length; i++) {
      const d = activeDirectionBadges[i];
      const el = els[i];
      if (!el || !d.dirVec || el.style.display === "none") continue;
      _projVec.copy(d.worldPos).project(camera);
      const distCam = camera.position.distanceTo(d.worldPos);
      const step = Math.max(3.5, Math.min(22.0, distCam * 0.14));
      _projVec2.copy(d.worldPos).addScaledVector(d.dirVec, step).project(camera);
      if (_projVec2.z > 1.0) _projVec2.copy(d.worldPos).addScaledVector(d.dirVec, 2.5).project(camera);
      const dxPx = (_projVec2.x - _projVec.x) * 0.5 * w;
      const dyPx = -(_projVec2.y - _projVec.y) * 0.5 * h;
      if (Math.hypot(dxPx, dyPx) < 0.4) continue;
      const degStr = ((Math.atan2(dyPx, dxPx) * 180) / Math.PI).toFixed(1);
      if (el.dataset.arrowDeg !== degStr) {
        el.dataset.arrowDeg = degStr;
        const svg = el.querySelector(".dir-arrow-svg");
        if (svg) svg.style.rotate = `${degStr}deg`;
      }
    }
  }

  function buildHazardPins() {
    const layer = document.getElementById("hazardPinLayer");
    const anchors = worldRefs?.hazardAnchors || [];
    activeHazardPins = anchors.map((hz) => ({
      ...hz,
      worldPos: hz.pos ? hz.pos.clone().setY(5.6) : window.SIM3D.World.pt(hz.anchor_xy?.[0] || 0, hz.anchor_xy?.[1] || 0, 5.6),
    }));
    if (!layer) return;
    layer.innerHTML = "";
    activeHazardPins.forEach((hz) => {
      const tone = hz.id === "EVAC_MED" ? "tone-evac" : hz.id === "GEN_03" ? "tone-river" : "tone-flood";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hazard-pin ${tone}`;
      btn.dataset.hzId = hz.id;
      btn.innerHTML = `<span class="hazard-pin-tag">${hz.id}</span><span>${hz.kategori}</span>`;
      btn.addEventListener("pointerenter", () => showHazardHovercard(hz, btn));
      btn.addEventListener("pointerleave", () => hideHotspotHovercard(false));
      btn.addEventListener("focus", () => showHazardHovercard(hz, btn));
      btn.addEventListener("blur", () => hideHotspotHovercard(false));
      btn.addEventListener("click", () => {
        hideHotspotHovercard(true);
        if (hz.camPos && hz.camTgt) flyCameraTo(hz.camPos, hz.camTgt, 780);
        else flyCameraTo([hz.worldPos.x + 24, 66, hz.worldPos.z + 92], [hz.worldPos.x, 0, hz.worldPos.z], 780);
        showToast(`${hz.nama} (${hz.kedalaman})`, 3800);
      });
      layer.appendChild(btn);
    });
  }

  function showHazardHovercard(hz, anchorEl) {
    const hc = document.getElementById("hotspotHovercard");
    if (!hc || !hz || !anchorEl) return;
    clearTimeout(hovercardHideTimer);
    activeHoverTrigger = anchorEl;
    const hw = window.SIM3D.HazardWeather;
    const rt = hw?.realtime;
    const zm = hw?.getZoneActiveMetrics
      ? hw.getZoneActiveMetrics(hz, CFG.weatherMode, CFG.scenario)
      : { activeDepth: hz.kedalaman || "0 cm", areaTxt: hz.luas_m2 ? `${hz.luas_m2} m2` : "-", speedImpact: "Normal", statusText: hz.kedalaman || "-" };
    const rtLine = rt?.openMeteo?.ok
      ? `Info BMKG/Open-Meteo Depok (Live): ${rt.openMeteo.desc} (${rt.openMeteo.tempC.toFixed(1).replace(".", ",")}°C, hujan ${rt.openMeteo.rainMm.toFixed(1).replace(".", ",")} mm/j)`
      : (rt?.bmkg?.ok ? `BMKG Depok (Live): ${rt.bmkg.desc}` : "Terhubung portal resmi BMKG/BPBD/InaRISK");

    document.getElementById("hcTag").textContent = `KEBENCANAAN · ${hz.id}`;
    document.getElementById("hcLoc").textContent = `${hz.luas_m2 > 0 ? `Luas ${zm.areaTxt} · ` : ""}${zm.activeDepth}`;
    document.getElementById("hcTitle").textContent = hz.nama;
    document.getElementById("hcDesc").textContent = `${hz.deskripsi} ${hz.mitigasi_detail || ""}. ${rtLine}.`;
    document.getElementById("hcImpact").textContent = `Status Simulasi: ${zm.statusText} (${zm.speedImpact})`;

    const refMap = {
      GEN_01: ["bpbd_depok", "inarisk_bnpb", "pupr28_2015"],
      GEN_02: ["bpbd_depok", "inarisk_bnpb", "petabencana"],
      GEN_03: ["pupr28_2015", "glofas", "bpbd_depok"],
      EVAC_MED: ["bpbd_depok", "inarisk_bnpb", "bmkg_depok"],
    };
    const hcRefsWrap = document.getElementById("hcRefsWrap");
    const hcRefsEl = document.getElementById("hcRefs");
    if (hcRefsWrap && hcRefsEl && window.SIM3D.Glossary?.renderRefLinksHtml) {
      const refHtml = window.SIM3D.Glossary.renderRefLinksHtml(refMap[hz.id] || ["bpbd_depok"]);
      hcRefsEl.innerHTML = refHtml;
      hcRefsWrap.hidden = !refHtml;
    }
    const hcFoot = document.getElementById("hcFoot");
    if (hcFoot) hcFoot.textContent = "Klik pin untuk terbang (zoom) ke zona kebencanaan";

    showHotspotPopoverAt(hc, anchorEl);
  }

  function renderHazardPanel() {
    const hw = window.SIM3D.HazardWeather;
    if (!hw) return;
    const rt = hw.realtime;
    const imp = hw.getRainTrafficImpact(CFG.weatherMode, CFG.scenario);
    const effWeather = hw.resolveEffectiveWeather ? hw.resolveEffectiveWeather(CFG.weatherMode) : CFG.weatherMode;

    const badge = document.getElementById("hazardWeatherBadge");
    if (badge) {
      badge.textContent = imp.levelLabel;
      badge.className = "hazard-status-pill";
      if (imp.mode === "heavy") badge.classList.add("is-heavy");
      else if (imp.mode === "light") badge.classList.add("is-rain");
    }

    const wEl = document.getElementById("hzWeatherVal");
    if (wEl) wEl.textContent = rt.openMeteo?.ok ? `${rt.openMeteo.desc} (${rt.openMeteo.tempC.toFixed(1).replace(".", ",")}°C)` : "Siang/Berawan Depok";
    const rEl = document.getElementById("hzRiverVal");
    if (rEl) rEl.textContent = rt.glofas?.ok ? `${rt.glofas.dischargeM3s.toFixed(1).replace(".", ",")} m3/dtk` : "Normal (Sugutamu)";
    const fEl = document.getElementById("hzFloodRepVal");
    if (fEl) fEl.textContent = `${rt.petaBencana?.count || 0} laporan (7 hari)`;
    const bEl = document.getElementById("hzBmkgVal");
    if (bEl) bEl.textContent = rt.bmkg?.ok ? `${rt.bmkg.desc}` : "Kel. Sukmajaya (adm4 32.76.05.1001)";
    const iEl = document.getElementById("hzTrafficImpactVal");
    if (iEl) iEl.textContent = `${Math.round(imp.speedFactor * 100)}% arus (${imp.hasDrainUpgrade ? "Drainase ALT-2/3" : "Eksisting"})`;

    const listEl = document.getElementById("hazardZonesList");
    const hd = hw.hazardData;
    if (listEl && hd) {
      const items = [...(hd.zones || []), ...(hd.evacuation_anchor ? [hd.evacuation_anchor] : [])];
      listEl.innerHTML = items.map((z) => {
        const zm = hw.getZoneActiveMetrics
          ? hw.getZoneActiveMetrics(z, CFG.weatherMode, CFG.scenario)
          : { activeDepth: z.kedalaman || "-", areaTxt: z.luas_m2 ? `${z.luas_m2} m2` : "-", statusText: z.kedalaman || "-" };
        const isDry = effWeather === "clear";
        return `
          <div class="hz-zone-wrap">
            <button type="button" class="hazard-zone-btn" data-hz-focus="${z.id}">
              <strong>${z.id}: ${z.nama}</strong>
              <small>${zm.statusText}</small>
            </button>
            <div class="hz-meta-pills">
              <span class="hz-pill">Luas: ${zm.areaTxt}</span>
              <span class="hz-pill ${isDry ? "is-dry" : ""}">Tinggi: ${zm.activeDepth}</span>
            </div>
          </div>`;
      }).join("");
      listEl.querySelectorAll(".hazard-zone-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const z = items.find((x) => x.id === btn.dataset.hzFocus);
          if (!z) return;
          setDisasterLayerVisible(true);
          const [x, y] = z.anchor_xy;
          flyCameraTo([x + 24, 66, -y + 92], [x, 0, -y], 760);
        });
      });
      window.SIM3D.Glossary?.decorate?.(listEl);
    }
  }

  function setDisasterLayerVisible(on) {
    CFG.showDisasterLayer = Boolean(on);
    const chk = document.getElementById("chkDisasterLayer");
    if (chk) chk.checked = CFG.showDisasterLayer;
    if (worldRefs?.hazardLayerGroup) worldRefs.hazardLayerGroup.visible = CFG.showDisasterLayer;
    updateAllOverlays();
    renderHazardPanel();
  }

  function setWeatherMode(mode, announce = true) {
    CFG.weatherMode = mode || "clear";
    const sel = document.getElementById("weatherSelect");
    if (sel && sel.value !== CFG.weatherMode) sel.value = CFG.weatherMode;
    const hw = window.SIM3D.HazardWeather;
    const imp = hw ? hw.getRainTrafficImpact(CFG.weatherMode, CFG.scenario) : { mode: "clear", levelLabel: "Cerah" };

    if (imp.mode !== "clear" && !CFG.showDisasterLayer) {
      CFG.showDisasterLayer = true;
      const chk = document.getElementById("chkDisasterLayer");
      if (chk) chk.checked = true;
      if (worldRefs?.hazardLayerGroup) worldRefs.hazardLayerGroup.visible = true;
    } else if (imp.mode === "clear" && CFG.showDisasterLayer) {
      CFG.showDisasterLayer = false;
      const chk = document.getElementById("chkDisasterLayer");
      if (chk) chk.checked = false;
      if (worldRefs?.hazardLayerGroup) worldRefs.hazardLayerGroup.visible = false;
    }

    window.SIM3D.World.applySceneLighting(CFG.lighting, scene, lights, worldRefs, CFG.weatherMode);
    if (engine?.setEnvironmentMap && window.SIM3D.VehicleModels?.getProceduralEnvMap) {
      engine.setEnvironmentMap(window.SIM3D.VehicleModels.getProceduralEnvMap(renderer, CFG.lighting));
    }
    window.SIM3D.World.updateWeatherVisuals(worldRefs, 0.016, CFG.weatherMode, CFG.scenario, controls?.target, lights, scene, CFG.lighting);
    if (engine?.syncVehicleInstances) engine.syncVehicleInstances(CFG);
    updateAllOverlays();
    renderHazardPanel();
    if (announce) showToast(`Cuaca 3D: ${imp.levelLabel}`, 3400);
  }

  /* ------------------------------------------------------------------------
     5 CCTV 3D Map Pins + 7-Camera Dual-Tab Modal (HLS + Portal Dishub)
     ------------------------------------------------------------------------ */
  function buildCctvPins() {
    const layer = document.getElementById("cctvPinLayer");
    const cams = (window.SIM3D.SSOT?.getCctvCameras?.() || []).filter((c) => c.showPin !== false);
    activeCctvPins = cams.map((c) => ({
      ...c,
      worldPos: window.SIM3D.World.pt(c.pinDx, c.pinDy, 5.2),
      camPos: [c.pinDx + 38, 52, -c.pinDy + 64],
      camTgt: [c.pinDx, 0, -c.pinDy],
    }));
    if (!layer) return;
    layer.innerHTML = "";
    activeCctvPins.forEach((cam) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cctv-pin ${cam.portalStatus}`;
      btn.dataset.cctvId = cam.id;
      btn.setAttribute("aria-label", `CCTV ${cam.name}`);
      btn.innerHTML = `<span class="cctv-pin-dot"></span><span>&#128249; ${cam.name}</span>`;
      const hsCompat = {
        tag: `CCTV DISHUB DEPOK (${cam.portalStatus === "online" ? "PORTAL ONLINE" : "PORTAL OFFLINE"})`,
        area: `Jarak ${cam.distKm.toFixed(2).replace(".", ",")} km · ${cam.lat.toFixed(5)}, ${cam.lng.toFixed(5)}`,
        title: cam.name,
        desc: `Lokasi: ${cam.area}. ${cam.corridorRole}.`,
        impact: "Klik pin kamera untuk membuka popup pemantauan siaran HLS & portal resmi Dishub Kota Depok.",
        refs: ["dishub_depok"],
        foot: "Klik pin kamera untuk membuka popup CCTV Dishub Depok",
      };
      btn.addEventListener("pointerenter", () => showHotspotHovercard(hsCompat, btn));
      btn.addEventListener("pointerleave", () => hideHotspotHovercard(false));
      btn.addEventListener("focus", () => showHotspotHovercard(hsCompat, btn));
      btn.addEventListener("blur", () => hideHotspotHovercard(false));
      btn.addEventListener("click", () => {
        hideHotspotHovercard(true);
        openCctvModal(cam.id);
      });
      layer.appendChild(btn);
    });
    updateAllOverlays();
  }

  function ensureHlsLib() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (hlsScriptPromise) return hlsScriptPromise;
    hlsScriptPromise = new Promise((resolve) => {
      const sc = document.createElement("script");
      sc.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.15/dist/hls.min.js";
      sc.async = true;
      sc.onload = () => resolve(window.Hls || null);
      sc.onerror = () => resolve(null);
      document.head.appendChild(sc);
    });
    return hlsScriptPromise;
  }

  function getCctvProxyBase() {
    if (window.SIM3D?.SSOT?.state?.hasFastApiBackend) return "";
    try {
      const q = new URLSearchParams(window.location.search).get("cctvProxy");
      if (q && /^https?:\/\//i.test(q)) return q.replace(/\/+$/, "");
    } catch (_e) {}
    if (typeof window.SIM3D_CCTV_PROXY_BASE === "string" && /^https?:\/\//i.test(window.SIM3D_CCTV_PROXY_BASE)) {
      return window.SIM3D_CCTV_PROXY_BASE.replace(/\/+$/, "");
    }
    return null;
  }

  function stopCctvStream() {
    if (cctvHeartbeatTimer) {
      clearInterval(cctvHeartbeatTimer);
      cctvHeartbeatTimer = null;
    }
    if (activeCctvStreamIp) {
      const prevIp = activeCctvStreamIp;
      activeCctvStreamIp = null;
      const proxyBase = getCctvProxyBase();
      if (proxyBase !== null) {
        fetch(`${proxyBase}/api/cctv-stop/${encodeURIComponent(prevIp)}`, { method: "POST", keepalive: true }).catch(() => {});
      }
    }
    if (activeHlsInstance) {
      try { activeHlsInstance.destroy(); } catch (_e) {}
      activeHlsInstance = null;
    }
    const vid = document.getElementById("cctvVideo");
    if (vid) {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
    }
  }

  function renderCctvSidebarList() {
    const listEl = document.getElementById("cctvCamList");
    const cams = window.SIM3D.SSOT?.getCctvCameras?.() || [];
    if (!listEl) return;
    listEl.innerHTML = cams.map((c) => `
      <button type="button" class="cctv-cam-btn${c.id === activeCctvCamId ? " active" : ""}" data-cam-id="${c.id}">
        <div class="cctv-cam-top">
          <strong>${c.name}</strong>
          <span class="cctv-pill ${c.portalStatus}">${c.portalStatus === "online" ? "Online" : "Offline"}</span>
        </div>
        <div class="cctv-cam-sub">${c.showPin === false ? "Koridor (Luar 500 m)" : "Pin 3D (500 m)"} &middot; ${c.distKm.toFixed(2).replace(".", ",")} km &middot; ${c.ip}</div>
      </button>`).join("");
    listEl.querySelectorAll(".cctv-cam-btn").forEach((b) => {
      b.addEventListener("click", () => selectCctvCamera(b.dataset.camId));
    });
  }

  async function refreshLiveCctvStatuses() {
    const proxyBase = getCctvProxyBase();
    if (proxyBase === null) return;
    try {
      const res = await fetch(`${proxyBase}/api/cctv-statuses`, { cache: "no-store" });
      if (!res.ok) return;
      const j = await res.json();
      if (!j?.ok || !j?.by_ip) return;
      const cams = window.SIM3D.SSOT?.getCctvCameras?.() || [];
      let changed = false;
      cams.forEach((c) => {
        const live = j.by_ip[c.ip];
        if (!live) return;
        const st = Number(live.status_on) === 1 || Number(live.exists) === 1 ? "online" : "offline";
        if (st === "online" && c.portalStatus !== "online") {
          c.portalStatus = "online";
          changed = true;
        }
      });
      if (changed) {
        renderCctvSidebarList();
        buildCctvPins();
      }
    } catch (_e) {}
  }

  function setCctvTab(tab) {
    const isHls = tab !== "portal";
    const pH = document.getElementById("cctvPaneHls");
    const pP = document.getElementById("cctvPanePortal");
    const bH = document.getElementById("btnCctvTabHls");
    const bP = document.getElementById("btnCctvTabPortal");
    if (pH) pH.hidden = !isHls;
    if (pP) pP.hidden = isHls;
    bH?.classList.toggle("active", isHls);
    bH?.setAttribute("aria-selected", isHls ? "true" : "false");
    bP?.classList.toggle("active", !isHls);
    bP?.setAttribute("aria-selected", !isHls ? "true" : "false");
    if (!isHls) {
      const frame = document.getElementById("cctvPortalFrame");
      if (frame && !frame.src) frame.src = "https://dishub.depok.go.id/cctv";
    }
  }

  async function selectCctvCamera(camId) {
    const cams = window.SIM3D.SSOT?.getCctvCameras?.() || [];
    const cam = cams.find((c) => c.id === camId) || cams[0];
    if (!cam) return;
    const reqSeq = ++cctvSelectSeq;
    activeCctvCamId = cam.id;

    document.querySelectorAll("#cctvCamList .cctv-cam-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.camId === cam.id);
    });

    const nameEl = document.getElementById("cctvActiveName");
    const metaEl = document.getElementById("cctvActiveMeta");
    const hintEl = document.getElementById("cctvPortalHint");
    const noteEl = document.getElementById("cctvStreamNote");
    const focusBtn = document.getElementById("btnCctvFocus3d");
    const ov = document.getElementById("cctvStreamOverlay");
    const ovTitle = document.getElementById("cctvOverlayTitle");
    const ovDesc = document.getElementById("cctvOverlayDesc");

    if (nameEl) nameEl.textContent = cam.name;
    if (metaEl) metaEl.textContent = `${cam.area} · ${cam.showPin === false ? "Referensi Luar 500 m" : "Pin 3D (500 m)"} · Jarak ${cam.distKm.toFixed(2).replace(".", ",")} km · WGS84: ${cam.lat.toFixed(5)}, ${cam.lng.toFixed(5)}`;
    if (hintEl) hintEl.textContent = cam.name;
    if (focusBtn) focusBtn.hidden = cam.showPin === false;
    if (noteEl) {
      noteEl.innerHTML = `<strong>Sumber Stream Resmi:</strong> <code>${cam.streamUrl}</code> &middot; IP: <code>${cam.ip}</code> &middot; Status Audit 8 Des 2026: <strong>${cam.portalStatus === "online" ? "Online / LIVE" : "Offline"}</strong>.`;
    }

    stopCctvStream();
    if (ov) ov.hidden = false;

    const proxyBase = getCctvProxyBase();
    const vid = document.getElementById("cctvVideo");

    if (proxyBase === null) {
      if (vid && vid.canPlayType("application/vnd.apple.mpegurl") && cam.portalStatus === "online") {
        vid.src = cam.streamUrl;
        vid.play().then(() => { if (ov) ov.hidden = true; }).catch(() => {});
      }
      if (ovTitle) {
        ovTitle.textContent = cam.portalStatus === "online"
          ? `Kamera "${cam.name}" Aktif LIVE di Portal Dishub Depok`
          : `Kamera "${cam.name}" Terpantau Offline pada Audit 8 Des 2026`;
      }
      if (ovDesc) {
        ovDesc.textContent = cam.portalStatus === "online"
          ? `Server dishub.depok.go.id mengunci header CORS khusus domain dsw.depok.go.id serta memulai aliran HLS secara on-demand, sehingga mode statis GitHub Pages tidak dapat memutar .m3u8 langsung. Klik "Tampilkan Portal di Popup" di bawah untuk memantau di dalam jendela ini, atau jalankan server lokal FastAPI (localhost:8765) untuk pemutaran video LIVE otomatis.`
          : `Kamera ini belum merespons RTSP pada audit 8 Des 2026. Pilih kamera koridor aktif LIVE di daftar kiri (SP KSU TOLE ISKANDAR 1/2, SP AL HUDA 1/2, Jembatan Panus) atau periksa langsung pada Tab Portal Resmi Dishub di dalam popup ini.`;
      }
      return;
    }

    if (ovTitle) ovTitle.textContent = `Memulai Siaran On-Demand "${cam.name}"...`;
    if (ovDesc) ovDesc.textContent = `Menghubungi server resmi dishub.depok.go.id untuk mengaktifkan aliran HLS kamera ${cam.ip} (maks. ~10 detik).`;

    try {
      const startRes = await fetch(`${proxyBase}/api/cctv-start/${encodeURIComponent(cam.ip)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: cam.name }),
      });
      if (reqSeq !== cctvSelectSeq) return;
      const startJson = await startRes.json();
      if (!startJson?.ok || !startJson?.proxy_url) {
        if (ovTitle) ovTitle.textContent = `Kamera "${cam.name}" Sedang Tidak Merespons RTSP`;
        if (ovDesc) ovDesc.textContent = `${startJson?.error || "Server Dishub Depok belum dapat mengaktifkan siaran untuk kamera ini."} Coba kamera aktif LIVE lain di daftar kiri atau klik "Coba Muat Ulang Stream".`;
        return;
      }

      activeCctvStreamIp = cam.ip;
      if (cam.portalStatus !== "online") {
        cam.portalStatus = "online";
        renderCctvSidebarList();
        buildCctvPins();
      }
      const streamSrc = `${proxyBase}${startJson.proxy_url}?t=${Date.now()}`;
      cctvHeartbeatTimer = setInterval(() => {
        if (!activeCctvStreamIp) return;
        fetch(`${proxyBase}/api/cctv-heartbeat/${encodeURIComponent(activeCctvStreamIp)}`, { method: "POST" }).catch(() => {});
      }, 20000);

      const HlsCtor = await ensureHlsLib();
      if (reqSeq !== cctvSelectSeq) return;
      if (HlsCtor && HlsCtor.isSupported() && vid) {
        const hls = new HlsCtor({ lowLatencyMode: true, maxBufferLength: 10, liveSyncDurationCount: 2 });
        activeHlsInstance = hls;
        hls.loadSource(streamSrc);
        hls.attachMedia(vid);
        hls.on(HlsCtor.Events.MANIFEST_PARSED, () => {
          if (ov) ov.hidden = true;
          vid.play().catch(() => {});
        });
        hls.on(HlsCtor.Events.ERROR, (_ev, data) => {
          if (data?.fatal && ov) {
            ov.hidden = false;
            if (ovTitle) ovTitle.textContent = `Gagal Mendekode Stream "${cam.name}"`;
            if (ovDesc) ovDesc.textContent = "Koneksi segmen video HLS terputus dari server Dishub Depok. Klik Coba Muat Ulang Stream atau buka Tab Portal di popup ini.";
          }
        });
      } else if (vid && vid.canPlayType("application/vnd.apple.mpegurl")) {
        vid.src = streamSrc;
        if (ov) ov.hidden = true;
        vid.play().catch(() => {});
      }
    } catch (_e) {
      if (reqSeq !== cctvSelectSeq) return;
      if (ovTitle) ovTitle.textContent = `Tidak Dapat Terhubung ke Stream "${cam.name}"`;
      if (ovDesc) ovDesc.textContent = "Gunakan Tab Portal Resmi Dishub Depok di dalam popup ini untuk memantau status terkini.";
    }
  }

  function openCctvModal(camId = null) {
    const dlg = document.getElementById("cctvDialog");
    const listEl = document.getElementById("cctvCamList");
    const cams = window.SIM3D.SSOT?.getCctvCameras?.() || [];
    if (!dlg || !listEl) return;
    const firstOnline = cams.find((c) => c.portalStatus === "online");
    const targetId = camId || activeCctvCamId || firstOnline?.id || cams[0]?.id;
    activeCctvCamId = targetId;
    renderCctvSidebarList();
    setCctvTab("hls");
    if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute("open", "");
    }
    refreshLiveCctvStatuses();
    selectCctvCamera(targetId);
  }

  function updateAllOverlays() {
    if (!camera || !controls || !worldRefs) return;
    const camDist = camera.position.distanceTo(controls.target);
    _occupiedRects.length = 0;

    projectOverlayGroup(activeDirectionBadges, document.getElementById("directionLayer"), CFG.showDirectionSigns, "inline-flex", _occupiedRects, false);
    updateDirectionArrows();
    projectOverlayGroup(activeHazardPins, document.getElementById("hazardPinLayer"), CFG.showDisasterLayer, "inline-flex", _occupiedRects, false);
    projectOverlayGroup(activeHotspots, document.getElementById("hotspotLayer"), CFG.showScenarioHotspots, "inline-flex", _occupiedRects, false);
    projectOverlayGroup(activeCctvPins, document.getElementById("cctvPinLayer"), CFG.showCctvPins, "inline-flex", _occupiedRects, false);
    projectOverlayGroup(activeTcPins, document.getElementById("tcPinLayer"), CFG.showTcPins, "inline-flex", _occupiedRects, camDist > 340);

    const lblLayer = ensureLabelDomBuilt();
    const anchors = worldRefs.labelAnchors || [];
    projectOverlayGroup(
      anchors,
      lblLayer,
      CFG.showLabelsMain || CFG.showLabelsDetail,
      "block",
      _occupiedRects,
      true,
      (la) => (la.tier === "main" && CFG.showLabelsMain) || (la.tier === "detail" && CFG.showLabelsDetail)
    );
  }

  /* ------------------------------------------------------------------------
     Smooth Camera Fly-To, Hotspot Hovercard, & Ringkasan Dinamis
     ------------------------------------------------------------------------ */
  function cancelCamAnim() { activeCamAnim = null; }

  function flyCameraTo(posArr, tgtArr, durationMs = 820) {
    if (!camera || !controls) return;
    if (CFG.freezeRender || durationMs <= 0) {
      activeCamAnim = null;
      camera.position.set(posArr[0], posArr[1], posArr[2]);
      controls.target.set(tgtArr[0], tgtArr[1], tgtArr[2]);
      controls.update();
      camera.updateMatrixWorld(true);
      cameraDirty = true;
      return;
    }
    activeCamAnim = {
      startTime: performance.now(),
      duration: durationMs,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(posArr[0], posArr[1], posArr[2]),
      fromTgt: controls.target.clone(),
      toTgt: new THREE.Vector3(tgtArr[0], tgtArr[1], tgtArr[2]),
    };
  }

  function stepCameraAnim(now) {
    if (!activeCamAnim) return;
    const t = Math.min(1, (now - activeCamAnim.startTime) / activeCamAnim.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(activeCamAnim.fromPos, activeCamAnim.toPos, ease);
    controls.target.lerpVectors(activeCamAnim.fromTgt, activeCamAnim.toTgt, ease);
    cameraDirty = true;
    if (t >= 1) activeCamAnim = null;
  }

  function showHotspotPopoverAt(hc, anchorEl) {
    if (typeof hc.showPopover === "function") {
      try { if (!hc.matches(":popover-open")) hc.showPopover(); } catch (_e) { hc.style.display = "block"; }
    } else {
      hc.classList.add(":popover-open");
      hc.style.display = "block";
    }
    const r = anchorEl.getBoundingClientRect();
    const hw = hc.offsetWidth || 318;
    const hh = hc.offsetHeight || 176;
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = Math.max(12, Math.min(vw - hw - 12, r.left + r.width * 0.5 - hw * 0.5));
    let top = r.bottom + 10;
    if (top + hh > vh - 12) top = Math.max(12, r.top - hh - 10);
    hc.style.left = `${Math.round(left)}px`;
    hc.style.top = `${Math.round(top)}px`;
  }

  function hideHotspotHovercard(immediate = false) {
    const hc = document.getElementById("hotspotHovercard");
    if (!hc) return;
    clearTimeout(hovercardHideTimer);
    const doHide = () => {
      activeHoverTrigger = null;
      if (typeof hc.hidePopover === "function") {
        try { if (hc.matches(":popover-open")) hc.hidePopover(); } catch (_e) { hc.style.display = "none"; }
      } else {
        hc.classList.remove(":popover-open");
        hc.style.display = "none";
      }
    };
    if (immediate) doHide();
    else hovercardHideTimer = setTimeout(doHide, 180);
  }

  function showHotspotHovercard(hotspot, anchorEl) {
    const hc = document.getElementById("hotspotHovercard");
    if (!hc || !hotspot || !anchorEl) return;
    clearTimeout(hovercardHideTimer);
    activeHoverTrigger = anchorEl;
    document.getElementById("hcTag").textContent =
      hotspot.tag || (hotspot.num != null ? `TITIK #${hotspot.num}` : "TITIK INTERVENSI");
    document.getElementById("hcLoc").textContent = hotspot.area || "";
    document.getElementById("hcTitle").textContent = hotspot.title || hotspot.label || "";
    document.getElementById("hcDesc").textContent = hotspot.desc || "";
    document.getElementById("hcImpact").textContent = hotspot.impact || "";
    const hcFoot = document.getElementById("hcFoot");
    if (hcFoot) hcFoot.textContent = hotspot.foot || "Klik pin / tombol untuk terbang (zoom) ke lokasi ini";

    const hcRefsWrap = document.getElementById("hcRefsWrap");
    const hcRefsEl = document.getElementById("hcRefs");
    if (hcRefsWrap && hcRefsEl && window.SIM3D.Glossary?.renderRefLinksHtml) {
      const refIds = Array.isArray(hotspot.refs) ? hotspot.refs : [];
      const refHtml = refIds.length ? window.SIM3D.Glossary.renderRefLinksHtml(refIds) : "";
      hcRefsEl.innerHTML = refHtml;
      hcRefsWrap.hidden = !refHtml;
    }
    window.SIM3D.Glossary?.decorate?.(hc);
    showHotspotPopoverAt(hc, anchorEl);
  }

  function focusHotspot(hotspotId) {
    const hs = activeHotspots.find((h) => h.id === hotspotId);
    if (!hs) return;
    hideHotspotHovercard(true);
    flyCameraTo(hs.camPos, hs.camTgt, 820);
    showToast(`Fokus #${hs.num}: ${hs.label} (${hs.area}).`, 3600);
  }

  function buildScenarioGuide(sc) {
    const ssot = window.SIM3D.SSOT.ssot || {};
    const idxMap = { alt0: 0, alt1: 1, alt2: 2, alt3: 3 };
    const sIdx = idxMap[sc] ?? 2;
    const ek = sIdx >= 1 ? ssot.ekonomi?.[sIdx - 1] : null;
    const mcaVal = sIdx >= 1 ? ssot.mca_totals?.[`alt${sIdx}`] : null;
    const dynHr = engine?.state?.dynamicHour ?? 17;
    const met = window.SIM3D.SSOT.getScenarioMetricsForYear(sc, CFG.year, CFG.period, dynHr, CFG.volScale);
    const snap = met.snapshot;
    const fmt = (v, d = 2) => (v === undefined || v === null ? "-" : Number(v).toFixed(d).replace(".", ","));
    const invTxt = ek ? `Rp${(ek.investasi / 1e9).toFixed(2).replace(".", ",")} M` : "Rp0";
    const npvTxt = ek ? `${ek.npv < 0 ? "-" : ""}Rp${(Math.abs(ek.npv) / 1e9).toFixed(2).replace(".", ",")} M` : "-";
    const irrTxt = ek ? `${fmt(ek.irr_pct, 1)}%` : "-";
    const yrLbl = met.year;
    const bcrTxt = ek ? `${fmt(ek.bcr, 2)}${mcaVal ? ` | MCA ${fmt(mcaVal, 2)}` : ""}` : "Baseline";

    const [kx, ky] = worldRefs?.ksuXY || [-130.1, 12.6];
    const [rx, ry] = worldRefs?.rsXY || [126.7, -13.0];
    const [yx, yy] = worldRefs?.yogyaPelicanXY || [-32.0, 7.8];
    const { pt } = window.SIM3D.World;

    const commonKpis = [
      { lbl: `DJ RS ${yrLbl}`, val: `${fmt(met.rs.djEff, 3)} (${met.rs.losEff})` },
      { lbl: `DJ KSU ${yrLbl}`, val: `${fmt(met.ksu.djEff, 3)} (${met.ksu.losEff})` },
      { lbl: "Antrean RS", val: `${fmt(met.rs.qEff, 1)} m` },
      { lbl: "BCR / MCA", val: bcrTxt },
    ];
    const ctxLine = `Tahun ${snap.year}${snap.growthPct > 0.1 ? ` (+${fmt(snap.growthPct, 1)}%)` : " (Dasar)"} · ${snap.periodLabel} · ${snap.corridorKendHr.toLocaleString("id-ID")} kend/j | Investasi ${invTxt}`;

    const baseHotspots = [
      {
        id: `${sc}_ksu`, num: 1, label: "Simpang KSU", area: "Titik 2 · Jl. Tole Iskandar - KSU",
        worldPos: pt(kx, ky, 8.2), camPos: [kx - 42, 50, -ky + 76], camTgt: [kx, 0, -ky],
        desc: sc === "alt0"
          ? "Simpang tak bersinyal di atas aspal hotmix 2/2-TT (preservasi AC-BC/AC-WC Nov-Des 2026); belum ada APILL maupun rambu larangan parkir 25 m."
          : sc === "alt1"
            ? "Pemasangan rambu Larangan Parkir 25 m & papan RPPJ hijau tanpa APILL menurunkan hambatan samping di kaki KSU."
            : `Master APILL ATCS Green Wave (offset 0d, siklus ${CFG.cycleLen}d) + YBJ + RHK Motor + zebra cross/tactile + kanalisasi.`,
        impact: `Database Kajian ${yrLbl}: DJ KSU = ${fmt(met.ksu.djEff, 3)} (LOS ${met.ksu.losEff}) | Tundaan ${fmt(met.ksu.tEff, 2)} det | Antrean ${fmt(met.ksu.qEff, 1)} m.`,
        refs: sc === "alt0" || sc === "alt1" ? ["pm13", "pm96", "pkji2023"] : ["pm49", "pkji2023", "pm34"],
      },
      {
        id: `${sc}_yogya`, num: 2, label: "Yogya & Pelican", area: "Segmen Penghubung 261,99 m",
        worldPos: pt(yx, yy, 7.6), camPos: [yx, 44, -yy + 68], camTgt: [yx, 0, -yy - 8],
        desc: sc === "alt0"
          ? "Depan gerbang Gema Pesona Estate & Yogya Depok hanya dilengkapi warning light kuning 2-aspek serta rentan ngetem angkot di lajur 2/2-TT."
          : sc === "alt1"
            ? "Penambahan 2 teluk halte Biskita & larangan berhenti 25 m menurunkan hambatan samping koridor secara terukur."
            : "Pelican Crossing midblock 46d + pad trotoar beton tactile kuning + 2 Teluk Halte Biskita memisahkan pejalan kaki dan angkutan umum.",
        impact: "Segmen 2/2-TT bebas gangguan berhenti di badan jalan | 0 konflik pejalan kaki.",
        refs: ["pdgj2021", "pm34", "pkji2023"],
      },
      {
        id: `${sc}_rs`, num: 3, label: "Raden Saleh / Mosta", area: "Titik 1 · Simpang Kritis",
        worldPos: pt(rx, ry, 8.2), camPos: [rx + 28, 48, -ry + 74], camTgt: [rx, 0, -ry],
        desc: sc === "alt0"
          ? "T-junction tak bersinyal depan Mosta Furniture dengan kaki Jl. Raden Saleh sempit (~5,5 m), memicu ekor antrean melampaui 261,99 m pada 2046."
          : sc === "alt1"
            ? "Penertiban parkir 25 m dan rambu RPPJ belum memisahkan konflik belok kanan keluar Jl. Raden Saleh."
            : `Slave APILL ATCS Green Wave (offset ${CFG.offsetSec}d) + RHK Motor + YBJ + kanalisasi mengurai simpul paling kritis.`,
        impact: `Database Kajian ${yrLbl}: DJ RS = ${fmt(met.rs.djEff, 3)} (LOS ${met.rs.losEff}) | Antrean ${fmt(met.rs.qEff, 1)} m (< 261,99 m bebas spillback).`,
        refs: ["pkji2023", "pm49", "nurhakim2023"],
      },
      {
        id: `${sc}_baitur`, num: 4, label: "Baiturrahman 25 m", area: "Masjid Jami' Baiturrahman (+65 m E)",
        worldPos: pt(192.1, -18, 7.2), camPos: [195, 58, 92], camTgt: [188, 0, 12],
        desc: "Zona transisi menuju tikungan S timur depan Masjid Jami' Baiturrahman; larangan parkir 25 m & marka kuning ganda menjaga lajur 2/2-TT.",
        impact: ek ? `Ekonomi 20 Thn (SDR 10%): NPV ${npvTxt} | BCR ${fmt(ek.bcr, 2)} | IRR ${irrTxt}` : "Baseline tanpa intervensi konstruksi.",
        refs: ["pm13", "pm96", "pdt19"],
      },
      {
        id: `${sc}_sugutamu`, num: 5, label: "Jemb. Sugutamu", area: "Jembatan Sungai Sugutamu (+380 m SE RS)",
        worldPos: pt(477.47, -256.71, 7.2), camPos: [380, 78, 326], camTgt: [462, 0, 240],
        desc: "Jembatan aktual Jl. Tole Iskandar di atas Sungai Sugutamu (43 titik koordinat akurat) dengan parapet kuning/hitam; normalisasi inlet mencegah genangan GEN_02 & luapan GEN_03.",
        impact: sc === "alt3"
          ? `ALT-3 butuh pembebasan lahan 1.450 m2 (Rp15,23 M) -> Total ${invTxt}, BCR ${fmt(ek?.bcr, 2)} (Tidak Layak Ekonomi).`
          : "Mitigasi drainase U-Ditch 30x40 HD & outfall Sungai Sugutamu (0 m2 lahan) | Skor MCA ALT-2 = 4,51 (#1).",
        refs: ["pupr28_2015", "bpbd_depok", "inarisk_bnpb"],
      },
    ];

    if (sc === "alt0") {
      return {
        badge: "BASELINE KRITIS", tone: "tone-red",
        title: "ALT-0: Eksisting 2/2-TT Tak Bersinyal",
        desc: `${ctxLine}. Kedua simpang tak bersinyal pada tipe jalan 2/2-TT (jarak 261,99 m) diatur Juru Parkir dan berisiko spillback pada proyeksi 2046.`,
        kpis: commonKpis, defaultCam: { pos: [10, 175, 290], tgt: [10, 0, 10] }, hotspots: baseHotspots,
      };
    }
    if (sc === "alt1") {
      return {
        badge: "ALTERNATIF MRLL", tone: "tone-amber",
        title: "ALT-1: MRLL & Teluk Halte (Tanpa APILL)",
        desc: `${ctxLine}. Penertiban parkir 25 m, 2 teluk halte Biskita, & rambu MRLL tanpa APILL; BCR ${fmt(ek?.bcr, 2)} namun konflik belok masih tersisa.`,
        kpis: commonKpis, defaultCam: { pos: [-18, 86, 132], tgt: [-18, 0, -4] }, hotspots: baseHotspots,
      };
    }
    if (sc === "alt3") {
      return {
        badge: "TIDAK LAYAK EKONOMI", tone: "tone-blue",
        title: "ALT-3: Pelebaran Mayor (+Lahan 1.450 m2)",
        desc: `${ctxLine}. Pelebaran kantong belok di kedua simpang memerlukan pembebasan lahan 1.450 m2 (Rp15,23 M) sehingga BCR ${fmt(ek?.bcr, 2)} (< 1,00).`,
        kpis: commonKpis, defaultCam: { pos: [132, 62, 108], tgt: [122, 0, 14] }, hotspots: baseHotspots,
      };
    }
    return {
      badge: "REKOMENDASI 2026-2046", tone: "tone-teal",
      title: "ALT-2: Kanalisasi + Green Wave (80d)",
      desc: `${ctxLine}. Rekomendasi optimal tanpa pembebasan lahan (0 m2): APILL ATCS Green Wave S=80d offset 22d, RHK, YBJ, 2 teluk halte, & Pelican Yogya Depok.`,
      kpis: commonKpis, defaultCam: { pos: [10, 168, 275], tgt: [10, 0, 8] }, hotspots: baseHotspots,
    };
  }

  function renderPublicNarrative(sc) {
    const box = document.getElementById("scNarrativeBox");
    if (!box || !window.SIM3D.SSOT?.getComparisonVsAlt0) return;
    const altCode = window.SIM3D.SSOT.formatAltCode?.(sc) || sc.toUpperCase();
    const dynHr = engine?.state?.dynamicHour ?? 17;
    const cmp = window.SIM3D.SSOT.getComparisonVsAlt0(sc, CFG.year, CFG.period, dynHr, CFG.volScale);
    const snap = cmp.snapshot;
    const cur = cmp.cur;
    const fmt = (v, d = 1) => Number(v || 0).toFixed(d).replace(".", ",");
    const mTip = (key, txt, ctx = "") => {
      const safeCtx = String(ctx || "").replace(/"/g, "&quot;");
      return `<span class="metric-tip" tabindex="0" data-metric-key="${key}"${safeCtx ? ` data-metric-ctx="${safeCtx}"` : ""}>${txt}</span>`;
    };
    const locBtn = (locId, label) =>
      `<span role="button" tabindex="0" class="nar-loc-link" data-loc-focus="${locId}" title="Klik untuk mengarahkan peta 3D ke ${label}">${label}</span>`;

    const flowState = (dj, los) => {
      if (dj > 1.0) return "melampaui daya tampung jalan dan memicu luapan antrean antar-simpang";
      if (dj > 0.85) return "padat melampaui batas ideal kapasitas simpang (DJ > 0,85)";
      if (dj >= 0.75) return "padat mendekati batas ideal kapasitas simpang dengan antrean panjang";
      if (dj <= 0.60 && (los === "A" || los === "B")) return "lancar dengan antrean pendek";
      if (dj <= 0.74) return "mengalir stabil dan terkendali";
      return "ramai namun masih terkendali pada jam sibuk";
    };

    const hrTag = `${String(snap.hour).padStart(2, "0")}:00`;
    const kondisiTxt =
      `Pada <strong>Tahun ${snap.year}, ${snap.periodLabel} &middot; ${hrTag} WIB</strong>, sekitar <strong>${mTip("volume_lhr", `${snap.corridorKendHr.toLocaleString("id-ID")}&nbsp;kend/jam`)}</strong> melintasi koridor 2/2-TT antara ${locBtn("ksu", "Simpang KSU")} dan ${locBtn("rs", "Simpang Raden Saleh")} yang berjarak <strong>261,99&nbsp;m</strong>. Arus di Simpang Raden Saleh terpantau <strong>${flowState(cur.rs.djEff, cur.rs.losEff)}</strong>, melewati segmen komersial ${locBtn("link", "Yogya Depok")} hingga ${locBtn("sugutamu", "Jembatan Sugutamu")}.`;

    const solusiMap = {
      alt0: "Skenario <strong>ALT-0 Tanpa Penanganan</strong> membiarkan Simpang KSU, mulut Raden Saleh, dan penyeberangan Yogya Depok beroperasi tak bersinyal dengan pengaturan 3 Juru Parkir serta hambatan samping tinggi (75%).",
      alt1: "Skenario <strong>ALT-1 MRLL</strong> menertibkan parkir liar 25&nbsp;m, membangun 2 Teluk Halte Biskita, serta menambah rambu RPPJ dengan pengaturan 2 Juru Parkir simpang tanpa APILL.",
      alt2: "Skenario <strong>ALT-2 Rekomendasi (0&nbsp;m&sup2; Lahan)</strong> memasang APILL ATCS Green Wave (siklus 80&nbsp;det, offset 22&nbsp;det), RHK, YBJ, 2 Teluk Halte, Pelican Yogya Depok, serta drainase U-Ditch 30x40 HD.",
      alt3: "Skenario <strong>ALT-3 Pelebaran Mayor</strong> melebarkan kantong belok di kedua simpang disertai pembebasan lahan komersial seluas 1.450&nbsp;m&sup2; (Rp15,23&nbsp;M) dan pemasangan APILL Green Wave.",
    };

    const dampakHtml = cmp.isBaseline
      ? `<div class="nar-cmp-grid">
          <div class="nar-cmp-card is-warn"><span class="nar-cmp-lbl">Antrean R. Saleh</span><strong class="nar-cmp-val">${mTip("antrean", `${fmt(cur.rs.qEff, 1)}&nbsp;m`)}</strong><span class="nar-cmp-sub">Batas spillback 261,99&nbsp;m</span></div>
          <div class="nar-cmp-card is-bad"><span class="nar-cmp-lbl">Tundaan &amp; LOS</span><strong class="nar-cmp-val">${mTip("tundaan", `${fmt(cur.rs.tEff, 1)}&nbsp;det (${cur.rs.losEff})`)}</strong><span class="nar-cmp-sub">DJ RS ${mTip("dj", fmt(cur.rs.djEff, 3))}</span></div>
        </div>`
      : `<div class="nar-cmp-grid">
          <div class="nar-cmp-card ${cmp.delayDropPct > 10 ? "is-good" : "is-warn"}">
            <span class="nar-cmp-lbl">Tundaan R. Saleh</span>
            <strong class="nar-cmp-val">${mTip("tundaan", `${fmt(cur.rs.tEff, 1)}&nbsp;det`)} (LOS ${cmp.losFrom} &rarr; ${cmp.losTo})</strong>
            <span class="nar-cmp-sub">${cmp.delayDeltaS >= 0 ? `Hemat ${fmt(cmp.delayDeltaS, 1)}&nbsp;det (-${fmt(cmp.delayDropPct, 1)}%)` : `Tambah ${fmt(Math.abs(cmp.delayDeltaS), 1)}&nbsp;det`}</span>
          </div>
          <div class="nar-cmp-card ${cmp.queueDropPct > 10 ? "is-good" : "is-warn"}">
            <span class="nar-cmp-lbl">Panjang Antrean RS</span>
            <strong class="nar-cmp-val">${mTip("antrean", `${fmt(cur.rs.qEff, 1)}&nbsp;m`)}</strong>
            <span class="nar-cmp-sub">${cmp.queueDeltaM >= 0 ? `Lebih pendek ${fmt(cmp.queueDeltaM, 1)}&nbsp;m (-${fmt(cmp.queueDropPct, 1)}%)` : `Naik ${fmt(Math.abs(cmp.queueDeltaM), 1)}&nbsp;m`}</span>
          </div>
          <div class="nar-cmp-card ${cur.ksu.djEff <= 0.85 ? "is-good" : "is-warn"}">
            <span class="nar-cmp-lbl">Kinerja Simpang KSU</span>
            <strong class="nar-cmp-val">${mTip("dj", `DJ ${fmt(cur.ksu.djEff, 3)}`)} (LOS ${cur.ksu.losEff})</strong>
            <span class="nar-cmp-sub">DJ RS ${mTip("dj", fmt(cur.rs.djEff, 3))}</span>
          </div>
          <div class="nar-cmp-card ${sc === "alt3" ? "is-bad" : "is-good"}">
            <span class="nar-cmp-lbl">Kelayakan 20 Tahun</span>
            <strong class="nar-cmp-val">${sc === "alt1" ? mTip("ekonomi_bcr", "BCR 4,05") : sc === "alt2" ? mTip("ekonomi_bcr", "BCR 3,41 | MCA #1") : mTip("ekonomi_bcr", "BCR 0,81 (Tidak Layak)")}</strong>
            <span class="nar-cmp-sub">${sc === "alt1" ? "NPV Rp4,53 M (0 m2)" : sc === "alt2" ? "NPV Rp9,70 M (0 m2)" : "NPV -Rp4,09 M (1.450 m2)"}</span>
          </div>
        </div>`;

    box.innerHTML = `
      <div class="nar-pill-row"><span class="nar-pill">${snap.year}</span><span class="nar-pill">${snap.periodLabel} &middot; ${hrTag}</span><span class="nar-pill">${altCode}</span></div>
      <div class="nar-block"><span class="nar-lbl">Kondisi Lalu Lintas Koridor</span><p class="nar-txt">${kondisiTxt}</p></div>
      <div class="nar-block"><span class="nar-lbl">Penanganan Pada Skenario Ini</span><p class="nar-txt">${solusiMap[sc] || solusiMap.alt0}</p></div>
      <div class="nar-block"><span class="nar-lbl">Dampak Dibandingkan Kondisi Eksisting (ALT-0)</span>${dampakHtml}<div class="nar-hover-hint">Arahkan kursor pada angka bergaris bawah untuk melihat rumus &amp; rujukan resminya.</div></div>`;

    box.querySelectorAll(".nar-loc-link").forEach((btn) => {
      const go = () => setCameraPreset(btn.dataset.locFocus || "iso");
      btn.addEventListener("click", go);
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
      });
    });
    window.SIM3D.Glossary?.decorate?.(box);
  }

  function renderScenarioSpotlight(sc) {
    const guide = buildScenarioGuide(sc);
    const card = document.getElementById("scenarioSpotlightCard");
    if (!card) return;
    card.className = `scenario-spotlight-card ${guide.tone}${card.classList.contains("collapsed") ? " collapsed" : ""}`;
    document.getElementById("scCardBadge").textContent = guide.badge;
    document.getElementById("scCardTitle").textContent = guide.title;
    document.getElementById("scCardDesc").textContent = guide.desc;

    document.getElementById("scCardKpis").innerHTML = guide.kpis
      .map((k) => `<div class="sc-kpi-pill"><span>${k.lbl}</span><strong>${k.val}</strong></div>`)
      .join("");

    const chipsEl = document.getElementById("scCardChips");
    chipsEl.innerHTML = guide.hotspots
      .map((h) => `<button type="button" class="sc-hotspot-chip" data-hs-id="${h.id}"><span class="sc-chip-num">${h.num}</span>${h.label}</button>`)
      .join("");
    chipsEl.querySelectorAll(".sc-hotspot-chip").forEach((btn) => {
      const hs = guide.hotspots.find((h) => h.id === btn.dataset.hsId);
      btn.addEventListener("pointerenter", () => showHotspotHovercard(hs, btn));
      btn.addEventListener("pointerleave", () => hideHotspotHovercard(false));
      btn.addEventListener("focus", () => showHotspotHovercard(hs, btn));
      btn.addEventListener("blur", () => hideHotspotHovercard(false));
      btn.addEventListener("click", () => focusHotspot(hs.id));
    });

    activeHotspots = guide.hotspots;
    const hsLayer = document.getElementById("hotspotLayer");
    if (hsLayer) {
      hsLayer.innerHTML = "";
      activeHotspots.forEach((h) => {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = `hotspot-pin ${guide.tone}`;
        pin.dataset.hsId = h.id;
        pin.innerHTML = `<span class="hotspot-num">${h.num}</span><span>${h.label}</span>`;
        pin.addEventListener("pointerenter", () => showHotspotHovercard(h, pin));
        pin.addEventListener("pointerleave", () => hideHotspotHovercard(false));
        pin.addEventListener("focus", () => showHotspotHovercard(h, pin));
        pin.addEventListener("blur", () => hideHotspotHovercard(false));
        pin.addEventListener("click", () => focusHotspot(h.id));
        hsLayer.appendChild(pin);
      });
    }

    renderPublicNarrative(sc);
    window.SIM3D.Glossary?.decorate?.(card);
    updateAllOverlays();
  }

  function setScenarioCardTab(tabName) {
    CFG.scenarioCardTab = tabName === "teknis" ? "teknis" : "awam";
    const isAwam = CFG.scenarioCardTab === "awam";
    const btnA = document.getElementById("btnScTabAwam");
    const btnT = document.getElementById("btnScTabTeknis");
    const paneA = document.getElementById("scTabAwam");
    const paneT = document.getElementById("scTabTeknis");
    btnA?.classList.toggle("active", isAwam);
    btnA?.setAttribute("aria-selected", isAwam ? "true" : "false");
    btnT?.classList.toggle("active", !isAwam);
    btnT?.setAttribute("aria-selected", !isAwam ? "true" : "false");
    if (paneA) paneA.hidden = !isAwam;
    if (paneT) paneT.hidden = isAwam;
  }

  function setScenarioCardCollapsed(collapsed) {
    const card = document.getElementById("scenarioSpotlightCard");
    const body = document.getElementById("scCardBody");
    const btn = document.getElementById("btnScToggleCollapse");
    if (!card || !body) return;
    card.classList.toggle("collapsed", collapsed);
    body.hidden = collapsed;
    if (btn) {
      btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      btn.innerHTML = collapsed ? "+" : "&minus;";
    }
  }

  /* ------------------------------------------------------------------------
     Camera Presets, Navigation Widget & Scenario Switching
     ------------------------------------------------------------------------ */
  const CAM_PRESETS = {
    iso: { pos: [10, 170, 285], tgt: [10, 0, 8] },
    top: { pos: [0, 390, 6], tgt: [0, 0, 0] },
    rs: { pos: [152, 52, 92], tgt: [126.7, 0, 13.0] },
    ksu: { pos: [-168, 54, 72], tgt: [-130.1, 0, -12.6] },
    link: { pos: [-32, 50, 74], tgt: [-32.0, 0, -7.8] },
    sugutamu: { pos: [380, 82, 328], tgt: [462, 0, 242] },
  };

  function setCameraPreset(camKey) {
    const p = CAM_PRESETS[camKey] || CAM_PRESETS.iso;
    document.querySelectorAll(".btn-cam").forEach((b) => b.classList.toggle("active", b.dataset.cam === camKey));
    flyCameraTo(p.pos, p.tgt, 780);
  }

  function setNavMode(mode) {
    CFG.navMode = mode === "pan" ? "pan" : "orbit";
    const isPan = CFG.navMode === "pan";
    if (controls && THREE?.MOUSE) {
      controls.mouseButtons.LEFT = isPan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      controls.mouseButtons.RIGHT = isPan ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
    }
    const btn = document.getElementById("btnNavMode");
    const ic = document.getElementById("navModeIcon");
    const lbl = document.getElementById("navModeLabel");
    if (btn) {
      btn.dataset.mode = CFG.navMode;
      btn.classList.toggle("is-pan", isPan);
    }
    if (ic) ic.innerHTML = isPan ? "&#10021;" : "&#8635;";
    if (lbl) lbl.textContent = isPan ? "Geser" : "Putar";
  }

  function applyScenarioSettings(sc, opts = {}) {
    CFG.scenario = sc || "alt0";
    const sel = document.getElementById("scenarioSelect");
    if (sel && sel.value !== CFG.scenario) sel.value = CFG.scenario;

    const defs = window.SIM3D.SSOT.getScenarioDefaults(CFG.scenario);
    CFG.cycleLen = defs.cycle_s;
    CFG.greenMain = defs.major_green_s;
    CFG.pelicanSec = defs.pedestrian_protect_s;
    CFG.offsetSec = defs.offset_ksu_to_rs_s;
    CFG.frictionPct = defs.frictionPct;

    const rngF = document.getElementById("rngFriction");
    const lblF = document.getElementById("lblFriction");
    if (rngF) rngF.value = String(CFG.frictionPct);
    if (lblF) lblF.textContent = `${CFG.frictionPct}%`;

    const apillOn = CFG.scenario === "alt2" || CFG.scenario === "alt3";
    if (worldRefs) {
      worldRefs.noParkingGroup.visible = CFG.scenario !== "alt0";
      worldRefs.existingSignsGroup.visible = CFG.scenario === "alt0";
      worldRefs.mrllSignsGroup.visible = CFG.scenario === "alt1";
      worldRefs.alt2CrossingInfraGroup.visible = apillOn;
      worldRefs.laybyGroup.visible = CFG.scenario !== "alt0";
      worldRefs.islandsGroup.visible = apillOn;
      worldRefs.wideningGroup.visible = CFG.scenario === "alt3";
      worldRefs.signalGroup.visible = apillOn;
      window.SIM3D.World.updateRoadMarkingStyle(worldRefs, CFG.scenario);
      window.SIM3D.World.updateWeatherVisuals(worldRefs, 0.016, CFG.weatherMode, CFG.scenario, controls?.target, lights, scene, CFG.lighting);
    }

    syncApillControlBounds();
    updatePhaseBreakdown();
    renderScenarioSpotlight(CFG.scenario);
    renderSSOTBox();
    renderHazardPanel();
    updateGmapsTrafficOverlay();

    if (engine) {
      engine.syncPedestrians(CFG, worldRefs);
      if (opts.reseed) {
        const dynHr = engine.state.dynamicHour ?? window.SIM3D.SSOT.getRepresentativeHour(CFG.period, 17);
        const st = engine.reseedForContext(CFG, worldRefs, dynHr, 52);
        lastHudUpdate = -1;
        if (st) updateLiveHud(st);
      }
      updateSignalVisuals();
    }

    if (opts.autoFly && CFG.autoZoomScenario) {
      const g = buildScenarioGuide(CFG.scenario);
      if (g?.defaultCam) flyCameraTo(g.defaultCam.pos, g.defaultCam.tgt, 780);
    }
    window.SIM3D.Dashboard?.refresh?.();
  }

  /* ------------------------------------------------------------------------
     DOM Events Setup
     ------------------------------------------------------------------------ */
  function setupEvents(wrap) {
    const ws = document.getElementById("mainWorkspace");
    const btnL = document.getElementById("btnToggleLeft");
    const btnR = document.getElementById("btnToggleRight");
    const btnMobL = document.getElementById("btnMobileLeft");
    const btnMobR = document.getElementById("btnMobileRight");
    const backdrop = document.getElementById("drawerBackdrop");

    const setMobileDrawer = (side) => {
      const next = side === activeMobileDrawer ? null : side;
      activeMobileDrawer = next;
      ws?.classList.toggle("mobile-left-open", next === "left");
      ws?.classList.toggle("mobile-right-open", next === "right");
      if (backdrop) backdrop.hidden = !next;
      btnMobL?.setAttribute("aria-expanded", next === "left" ? "true" : "false");
      btnMobR?.setAttribute("aria-expanded", next === "right" ? "true" : "false");
    };

    const applyResponsiveLayout = () => {
      const vw = window.innerWidth;
      if (vw > 1024 && activeMobileDrawer) setMobileDrawer(null);
      if (!userToggledScenarioCard) setScenarioCardCollapsed(vw <= 1480);
    };

    const triggerResize = () => {
      setTimeout(() => {
        const w = wrap.clientWidth, h = wrap.clientHeight;
        if (w > 10 && h > 10) {
          cachedWrapW = w;
          cachedWrapH = h;
          cameraDirty = true;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          camera.updateMatrixWorld(true);
          updateAllOverlays();
          renderer.render(scene, camera);
        }
      }, 280);
    };

    btnL?.addEventListener("click", () => { const col = ws.classList.toggle("left-collapsed"); btnL.innerHTML = col ? "&#9654;" : "&#9664;"; triggerResize(); });
    btnR?.addEventListener("click", () => { const col = ws.classList.toggle("right-collapsed"); btnR.innerHTML = col ? "&#9664;" : "&#9654;"; triggerResize(); });
    btnMobL?.addEventListener("click", () => setMobileDrawer("left"));
    btnMobR?.addEventListener("click", () => setMobileDrawer("right"));
    backdrop?.addEventListener("click", () => setMobileDrawer(null));
    document.querySelectorAll(".mobile-drawer-close").forEach((b) => b.addEventListener("click", () => setMobileDrawer(null)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (activeMobileDrawer) setMobileDrawer(null);
        hideHotspotHovercard(true);
      }
    });

    applyResponsiveLayout();
    window._simApplyResponsive = applyResponsiveLayout;
    window.addEventListener("resize", () => { applyResponsiveLayout(); triggerResize(); });

    document.getElementById("scenarioSelect")?.addEventListener("change", (e) => applyScenarioSettings(e.target.value, { autoFly: true, reseed: true }));
    document.getElementById("btnScTabAwam")?.addEventListener("click", () => setScenarioCardTab("awam"));
    document.getElementById("btnScTabTeknis")?.addEventListener("click", () => setScenarioCardTab("teknis"));
    document.getElementById("btnScZoomMain")?.addEventListener("click", () => {
      const g = buildScenarioGuide(CFG.scenario);
      if (g?.defaultCam) flyCameraTo(g.defaultCam.pos, g.defaultCam.tgt, 760);
    });
    document.getElementById("btnScToggleCollapse")?.addEventListener("click", () => {
      userToggledScenarioCard = true;
      const card = document.getElementById("scenarioSpotlightCard");
      setScenarioCardCollapsed(!card.classList.contains("collapsed"));
    });

    const hcEl = document.getElementById("hotspotHovercard");
    hcEl?.addEventListener("pointerenter", () => clearTimeout(hovercardHideTimer));
    hcEl?.addEventListener("pointerleave", () => hideHotspotHovercard(false));
    renderer.domElement.addEventListener("pointerdown", cancelCamAnim);
    renderer.domElement.addEventListener("wheel", cancelCamAnim, { passive: true });

    document.getElementById("lightSelect")?.addEventListener("change", (e) => {
      CFG.lighting = e.target.value;
      CFG.lightingManualOverride = true;
      window.SIM3D.World.applySceneLighting(CFG.lighting, scene, lights, worldRefs, CFG.weatherMode);
    if (engine?.setEnvironmentMap && window.SIM3D.VehicleModels?.getProceduralEnvMap) {
      engine.setEnvironmentMap(window.SIM3D.VehicleModels.getProceduralEnvMap(renderer, CFG.lighting));
    }
      if (engine?.syncVehicleInstances) engine.syncVehicleInstances(CFG);
      renderer.shadowMap.needsUpdate = true;
      showToast(`Pencahayaan 3D: ${e.target.options[e.target.selectedIndex]?.text || CFG.lighting}.`);
    });
    document.getElementById("weatherSelect")?.addEventListener("change", (e) => setWeatherMode(e.target.value, true));
    document.getElementById("btnRefreshHazard")?.addEventListener("click", async () => {
      showToast("Memperbarui data cuaca & banjir realtime...");
      await window.SIM3D.HazardWeather?.fetchAllLiveFeeds?.();
      renderHazardPanel();
      if (CFG.weatherMode === "live") setWeatherMode("live", false);
    });
    document.getElementById("yearSelect")?.addEventListener("change", (e) => {
      CFG.year = e.target.value;
      applyTimeContext({ reseed: true });
    });
    document.getElementById("periodSelect")?.addEventListener("change", (e) => {
      CFG.period = e.target.value;
      CFG.lightingManualOverride = false;
      applyTimeContext({ reseed: true });
    });

    const btnPlayPause = document.getElementById("btnPlayPause");
    btnPlayPause?.addEventListener("click", () => {
      CFG.paused = !CFG.paused;
      btnPlayPause.textContent = CFG.paused ? "Lanjut" : "Jeda";
    });
    document.getElementById("btnReset")?.addEventListener("click", () => {
      telemetryHistory = [];
      applyTimeContext({ reseed: true });
      showToast("Simulasi diatur ulang ke kondisi tunak (steady-state).");
    });
    document.getElementById("speedSelect")?.addEventListener("change", (e) => {
      CFG.speedMul = Number(e.target.value) || 1.0;
    });
    document.getElementById("btnThemeToggle")?.addEventListener("click", () => {
      applyTheme(getActiveTheme() === "dark" ? "light" : "dark");
    });

    document.querySelectorAll(".btn-cam").forEach((btn) => {
      btn.addEventListener("click", () => setCameraPreset(btn.dataset.cam));
    });

    document.getElementById("btnCompassNorth")?.addEventListener("click", () => {
      const dist = camera.position.distanceTo(controls.target);
      const t = controls.target;
      flyCameraTo([t.x, Math.max(45, camera.position.y), t.z + Math.max(55, dist * 0.72)], [t.x, t.y, t.z], 680);
    });
    document.getElementById("btnNavMode")?.addEventListener("click", () => setNavMode(CFG.navMode === "orbit" ? "pan" : "orbit"));
    document.getElementById("btnZoomIn")?.addEventListener("click", () => {
      const v = camera.position.clone().sub(controls.target).multiplyScalar(0.78).add(controls.target);
      flyCameraTo([v.x, v.y, v.z], [controls.target.x, controls.target.y, controls.target.z], 340);
    });
    document.getElementById("btnZoomOut")?.addEventListener("click", () => {
      const v = camera.position.clone().sub(controls.target).multiplyScalar(1.26).add(controls.target);
      flyCameraTo([v.x, v.y, v.z], [controls.target.x, controls.target.y, controls.target.z], 340);
    });

    // Left Sliders & Checkboxes
    document.getElementById("rngVolScale")?.addEventListener("input", (e) => {
      CFG.volScale = Number(e.target.value) || 1.0;
      document.getElementById("lblVolScale").textContent = `${CFG.volScale.toFixed(2).replace(".", ",")}x`;
      applyTimeContext({ reseed: false });
    });
    document.getElementById("rngFriction")?.addEventListener("input", (e) => {
      CFG.frictionPct = Number(e.target.value) || 0;
      document.getElementById("lblFriction").textContent = `${CFG.frictionPct}%`;
      renderSSOTBox();
      renderScenarioSpotlight(CFG.scenario);
    });
    document.getElementById("btnResetFriction")?.addEventListener("click", () => {
      const defs = window.SIM3D.SSOT.getScenarioDefaults(CFG.scenario);
      CFG.volScale = defs.volScale ?? 1.0;
      CFG.frictionPct = defs.frictionPct ?? 75;
      const rV = document.getElementById("rngVolScale");
      const lV = document.getElementById("lblVolScale");
      const rF = document.getElementById("rngFriction");
      const lF = document.getElementById("lblFriction");
      if (rV) rV.value = String(CFG.volScale);
      if (lV) lV.textContent = `${CFG.volScale.toFixed(2).replace(".", ",")}x`;
      if (rF) rF.value = String(CFG.frictionPct);
      if (lF) lF.textContent = `${CFG.frictionPct}%`;
      applyTimeContext({ reseed: false });
      const altCode = window.SIM3D.SSOT.formatAltCode?.(CFG.scenario) || CFG.scenario.toUpperCase();
      showToast(`Arus & hambatan samping dikembalikan ke desain ${altCode} (HS ${CFG.frictionPct}%).`);
    });

    document.getElementById("chkSatellite")?.addEventListener("change", (e) => {
      CFG.showSatellite = e.target.checked;
      window.SIM3D.World.setSatelliteVisible(worldRefs, CFG.showSatellite);
    });
    document.getElementById("chkAutoZoomScenario")?.addEventListener("change", (e) => { CFG.autoZoomScenario = e.target.checked; });
    document.getElementById("chkScenarioHotspots")?.addEventListener("change", (e) => { CFG.showScenarioHotspots = e.target.checked; updateAllOverlays(); });
    document.getElementById("chkCctvPins")?.addEventListener("change", (e) => { CFG.showCctvPins = e.target.checked; updateAllOverlays(); });
    document.getElementById("chkDirectionSigns")?.addEventListener("change", (e) => { CFG.showDirectionSigns = e.target.checked; updateAllOverlays(); });
    document.getElementById("chkDisasterLayer")?.addEventListener("change", (e) => setDisasterLayerVisible(e.target.checked));
    document.getElementById("chkLabelsMain")?.addEventListener("change", (e) => { CFG.showLabelsMain = e.target.checked; updateAllOverlays(); });
    document.getElementById("chkLabelsDetail")?.addEventListener("change", (e) => { CFG.showLabelsDetail = e.target.checked; updateAllOverlays(); });
    document.getElementById("chkBuildings")?.addEventListener("change", (e) => {
      CFG.showBuildings = e.target.checked;
      if (worldRefs?.osmBuildingsMesh) worldRefs.osmBuildingsMesh.visible = CFG.showBuildings;
      if (worldRefs?.landmarksGroup) worldRefs.landmarksGroup.visible = CFG.showBuildings;
    });
    document.getElementById("chkHeatmap")?.addEventListener("change", (e) => {
      CFG.showHeatmap = e.target.checked;
      if (worldRefs?.heatmapGroup) worldRefs.heatmapGroup.visible = CFG.showHeatmap;
    });
    document.getElementById("chkGmapsTraffic")?.addEventListener("change", (e) => {
      CFG.showGmapsTraffic = e.target.checked;
      updateGmapsTrafficOverlay();
    });
    document.getElementById("selGmapsProfile")?.addEventListener("change", (e) => {
      CFG.gmapsProfile = e.target.value || "peak_observed";
      updateGmapsTrafficOverlay();
      window.SIM3D.Dashboard?.refresh?.();
    });
    document.getElementById("selGmapsMode")?.addEventListener("change", (e) => {
      CFG.gmapsMode = e.target.value || "scenario";
      updateGmapsTrafficOverlay();
      window.SIM3D.Dashboard?.refresh?.();
    });
    document.getElementById("selGmapsDay")?.addEventListener("change", (e) => {
      CFG.gmapsDay = e.target.value || "all";
      if (CFG.gmapsDay !== "all") CFG.tcDashDay = CFG.gmapsDay;
      else CFG.tcDashDay = "avg7";
      updateGmapsTrafficOverlay();
      window.SIM3D.Dashboard?.refresh?.();
    });
    document.getElementById("selGmapsSession")?.addEventListener("change", (e) => {
      if (gmapsSweepTimer) {
        clearInterval(gmapsSweepTimer);
        gmapsSweepTimer = null;
        const b = document.getElementById("btnGmapsSweep");
        if (b) b.textContent = "Putar 24J";
      }
      const ses = e.target.value || "all";
      CFG.gmapsSession = ses;
      if (ses === "all") {
        CFG.period = "cycle24";
        CFG.lightingManualOverride = false;
        applyTimeContext({ reseed: false });
        return;
      }
      const nextHr = ses === "pagi" ? 7 : ses === "siang" ? 12 : ses === "malam" ? 20 : 17;
      syncPeriodFromGmapsHour(nextHr, { keepSession: true });
    });
    document.getElementById("rngTrafficHour")?.addEventListener("input", (e) => {
      if (gmapsSweepTimer) {
        clearInterval(gmapsSweepTimer);
        gmapsSweepTimer = null;
        const b = document.getElementById("btnGmapsSweep");
        if (b) b.textContent = "Putar 24J";
      }
      syncPeriodFromGmapsHour(Number(e.target.value) || 0);
    });
    document.getElementById("btnGmapsSweep")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      if (gmapsSweepTimer) {
        clearInterval(gmapsSweepTimer);
        gmapsSweepTimer = null;
        btn.textContent = "Putar 24J";
        return;
      }
      CFG.showGmapsTraffic = true;
      const chk = document.getElementById("chkGmapsTraffic");
      if (chk) chk.checked = true;
      btn.textContent = "Hentikan";
      gmapsSweepTimer = setInterval(() => {
        const nextHr = CFG.gmapsHour >= 22 ? 6 : CFG.gmapsHour + 1;
        syncPeriodFromGmapsHour(nextHr);
      }, 650);
    });
    document.getElementById("btnOpenTimeseriesTab")?.addEventListener("click", () => {
      window.SIM3D.Dashboard?.open?.("kemacetan");
    });

    // APILL & Pelican Sliders + Reset Button
    document.getElementById("rngCycle")?.addEventListener("input", (e) => {
      CFG.cycleLen = Number(e.target.value) || 80;
      updatePhaseBreakdown();
      updateSignalVisuals();
    });
    document.getElementById("rngGreenMain")?.addEventListener("input", (e) => {
      CFG.greenMain = Number(e.target.value) || 42;
      updatePhaseBreakdown();
      updateSignalVisuals();
    });
    document.getElementById("rngPelican")?.addEventListener("input", (e) => {
      CFG.pelicanSec = Number(e.target.value) || 0;
      updatePhaseBreakdown();
      updateSignalVisuals();
    });
    document.getElementById("btnResetApill")?.addEventListener("click", () => {
      const sig = window.SIM3D.SSOT.getScenarioSignalDesign(CFG.scenario);
      CFG.cycleLen = sig.cycle_s;
      CFG.greenMain = sig.major_green_s;
      CFG.pelicanSec = sig.pedestrian_protect_s;
      CFG.offsetSec = sig.offset_ksu_to_rs_s;
      updatePhaseBreakdown();
      updateSignalVisuals();
      renderSSOTBox();
      const altCode = window.SIM3D.SSOT.formatAltCode?.(CFG.scenario) || CFG.scenario.toUpperCase();
      showToast(`Pengaturan APILL dikembalikan ke desain Database Kajian ${altCode}.`);
    });

    // SSOT Benchmark Mini Tabs
    document.querySelectorAll(".mini-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        CFG.ssotMiniTab = btn.dataset.ssotNode || "rs";
        document.querySelectorAll(".mini-tab").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderSSOTBox();
      });
    });

    // Snapshot & Download Center
    document.getElementById("btnSnapshot")?.addEventListener("click", () => {
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `Simulasi3D_ToleIskandar_${CFG.scenario}_${CFG.year}.png`;
      a.click();
      showToast("Tangkapan visual 3D (PNG) berhasil diunduh.");
    });

    document.getElementById("btnVissimExport")?.addEventListener("click", () => {
      window.SIM3D.VissimExporter.openDialog(CFG, telemetryHistory);
    });
    document.getElementById("btnDownloadVissimZip")?.addEventListener("click", () => {
      const res = window.SIM3D.VissimExporter.exportSelectedFormat(CFG, telemetryHistory);
      showToast(`Paket diunduh: ${res.zipName} (${res.fileCount} berkas)`);
    });
    document.getElementById("btnDownloadCsvOnly")?.addEventListener("click", () => {
      const res = window.SIM3D.VissimExporter.exportCsvTelemetryOnly(CFG, telemetryHistory);
      showToast(`CSV diunduh: ${res.fileName}`);
    });
    document.getElementById("btnDownloadInpxOnly")?.addEventListener("click", () => {
      const fn = window.SIM3D.VissimExporter.exportInpxOnly(CFG);
      showToast(`Berkas PTV VISSIM diunduh: ${fn}`);
    });

    // CCTV Dialog Events
    document.getElementById("btnCctvTabHls")?.addEventListener("click", () => setCctvTab("hls"));
    document.getElementById("btnCctvTabPortal")?.addEventListener("click", () => setCctvTab("portal"));
    document.getElementById("btnCctvRetryHls")?.addEventListener("click", () => selectCctvCamera(activeCctvCamId));
    document.getElementById("btnCctvSwitchPortal")?.addEventListener("click", () => setCctvTab("portal"));
    document.getElementById("btnCctvCopyName")?.addEventListener("click", () => {
      const nm = document.getElementById("cctvActiveName")?.textContent || "";
      if (nm && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(nm).then(() => showToast(`Nama kamera "${nm}" disalin ke papan klip.`, 2600)).catch(() => {});
      }
    });
    document.getElementById("btnCctvFocus3d")?.addEventListener("click", () => {
      const pin = activeCctvPins.find((p) => p.id === activeCctvCamId);
      if (pin) {
        document.getElementById("cctvDialog")?.close?.();
        flyCameraTo(pin.camPos, pin.camTgt, 780);
      } else {
        showToast("Kamera referensi luar radius 500 m (tampil di daftar sidebar).");
      }
    });
    document.getElementById("cctvDialog")?.addEventListener("close", stopCctvStream);
  }

  /* ------------------------------------------------------------------------
     Bootstrap WebGL & Animation Loop
     ------------------------------------------------------------------------ */
  async function init() {
    try {
      await Promise.all([
        window.SIM3D.SSOT.loadInitial(),
        window.SIM3D.HazardWeather ? window.SIM3D.HazardWeather.init() : Promise.resolve(null),
        loadGmapsTrafficData(),
      ]);
    } catch (err) {
      console.error("SSOT initial load error:", err);
      showToast("Peringatan: Gagal memuat ssot_sim_data.json.");
    }

    const canvas = document.getElementById("simCanvas");
    const wrap = canvas.parentElement;
    cachedWrapW = wrap.clientWidth || 1024;
    cachedWrapH = wrap.clientHeight || 720;

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
    // Locked DPR <= 1.2 once at init prevents WebGL backbuffer blitz/jitter
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
    renderer.setSize(cachedWrapW, cachedWrapH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(44, cachedWrapW / cachedWrapH, 1.4, 1850);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 10;
    controls.maxDistance = 680;
    controls.screenSpacePanning = false;
    controls.addEventListener("change", () => { cameraDirty = true; });

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.28);
    const hemiLight = new THREE.HemisphereLight(0xe8f4fd, 0x5b7060, 0.6);
    const sunLight = new THREE.DirectionalLight(0xfffaf0, 0.94);
    sunLight.position.set(170, 250, 130);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;
    sunLight.shadow.camera.left = -460;
    sunLight.shadow.camera.right = 460;
    sunLight.shadow.camera.top = 460;
    sunLight.shadow.camera.bottom = -460;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 960;
    scene.add(ambientLight, hemiLight, sunLight);
    lights = { ambientLight, hemiLight, sunLight };

    worldRefs = window.SIM3D.World.buildWorld(
      scene,
      window.SIM3D.SSOT.geometry,
      window.SIM3D.HazardWeather?.hazardData
    );
    if (window.SIM3D.HazardWeather?.hazardData) {
      window.SIM3D.World.buildHazardLayer(worldRefs, window.SIM3D.HazardWeather.hazardData);
    }
    engine = window.SIM3D.Engine.createEngine(worldRefs.vehicleGroup, worldRefs);

    worldRefs.heatmapGroup.visible = CFG.showHeatmap;
    worldRefs.gmapsTrafficGroup.visible = CFG.showGmapsTraffic;
    worldRefs.hazardLayerGroup.visible = CFG.showDisasterLayer;
    window.SIM3D.World.setSatelliteVisible(worldRefs, CFG.showSatellite);
    window.SIM3D.World.applySceneLighting(CFG.lighting, scene, lights, worldRefs, CFG.weatherMode);
    if (engine?.setEnvironmentMap && window.SIM3D.VehicleModels?.getProceduralEnvMap) {
      engine.setEnvironmentMap(window.SIM3D.VehicleModels.getProceduralEnvMap(renderer, CFG.lighting));
    }

    applyScenarioSettings(CFG.scenario);
    applyTheme(getActiveTheme(), true);
    setNavMode("orbit");
    setCameraPreset("iso");
    renderer.shadowMap.needsUpdate = true;

    window.SIM3D.Dashboard.init();
    window.SIM3D.TooltipsTour.init();
    setupEvents(wrap);

    buildDirectionBadges();
    buildHazardPins();
    buildCctvPins();
    renderHazardPanel();

    window.SIM3D.HazardWeather?.subscribe?.(() => {
      renderHazardPanel();
      if (CFG.weatherMode === "live") setWeatherMode("live", false);
    });
    window.SIM3D.SSOT.subscribe((_bundle, reason) => {
      refreshDataStatusUI();
      if (reason === "import-tc" || reason === "manual-tc" || reason === "import-json" || reason === "reset" || reason === "reload") {
        applyTimeContext({ reseed: true });
      }
    });

    const domPeriod = document.getElementById("periodSelect")?.value;
    if (domPeriod && ["pagi", "siang", "sore", "malam", "cycle24"].includes(domPeriod)) CFG.period = domPeriod;
    const domYear = document.getElementById("yearSelect")?.value;
    if (domYear) CFG.year = domYear;
    const initHr = window.SIM3D.SSOT.getRepresentativeHour(CFG.period, 7);
    const initStats = engine.reseedForContext(CFG, worldRefs, initHr, 52);
    updateLiveHud(initStats);
    updateSignalVisuals();
    refreshDataStatusUI();
    applyTimeContext({ reseed: false });

    ["tourTargetHud", "dataStatusBadge", "hazardLiveBox", "gmapsTrafficCard", "tourTargetFriction", "tourTargetTelemetry", "tourTargetApill"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) window.SIM3D.Glossary?.decorate?.(el);
    });
    updateGmapsTrafficOverlay();

    function animate(now) {
      requestAnimationFrame(animate);
      const rawMs = Math.max(1, now - lastSimWallTime);
      lastSimWallTime = now;
      if (frameSamplesMs.length >= 180) frameSamplesMs.shift();
      frameSamplesMs.push(rawMs);

      const dtClamped = Math.min(0.05, Math.max(0.001, rawMs / 1000));
      dtSmooth = CFG.speedMul <= 1.1 ? (dtSmooth * 0.72 + dtClamped * 0.28) : dtClamped;
      const dtReal = Math.min(0.05, dtSmooth);

      stepCameraAnim(now);
      controls.update();

      if (!CFG.paused && !CFG.freezeRender) {
        const simDt = dtReal * CFG.speedMul;
        // Preserve <= 0.038s physics fidelity even at 8x playback speed
        const subSteps = simDt > 0.045 ? Math.min(12, Math.ceil(simDt / 0.038)) : 1;
        let stats = null;
        for (let s = 0; s < subSteps; s++) {
          stats = engine.step(simDt / subSteps, CFG, worldRefs, false, s < subSteps - 1);
        }
        window.SIM3D.World.updateWeatherVisuals(worldRefs, dtReal, CFG.weatherMode, CFG.scenario, controls.target, lights, scene, CFG.lighting);
        updateSignalVisuals(false);
        if (stats) updateLiveHud(stats);
      }

      if (!CFG.freezeRender) {
        if (cameraDirty) {
          const compassEl = document.getElementById("compassNeedle");
          if (compassEl) {
            const az = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
            const degStr = ((az * 180) / Math.PI).toFixed(1);
            if (degStr !== lastCompassDeg) {
              lastCompassDeg = degStr;
              compassEl.style.transform = `rotate(${degStr}deg)`;
            }
          }
          updateAllOverlays();
          cameraDirty = false;
        }

        renderer.render(scene, camera);
      }

      fpsFrames++;
      if (now - fpsLastCheck >= 600) {
        const fps = Math.round((fpsFrames * 1000) / (now - fpsLastCheck));
        const fpsEl = document.getElementById("lblFps");
        if (fpsEl) fpsEl.textContent = `${fps} FPS`;
        fpsFrames = 0;
        fpsLastCheck = now;
      }
    }

    requestAnimationFrame(animate);
  }

  window.SIM3D.App = {
    getConfig: () => CFG,
    getEngine: () => engine,
    getWorldRefs: () => worldRefs,
    getTelemetryHistory: () => telemetryHistory,
    getRenderer: () => renderer,
    getScene: () => scene,
    getCamera: () => camera,
    getControls: () => controls,
    getActiveHazardPins: () => activeHazardPins,
    getActiveCctvPins: () => activeCctvPins,
    getActiveHotspots: () => activeHotspots,
    getRenderStats: () => ({
      calls: renderer?.info?.render?.calls ?? 0,
      triangles: renderer?.info?.render?.triangles ?? 0,
    }),
    getFrameTiming: () => {
      if (!frameSamplesMs.length) return { count: 0, avgMs: 0, p95Ms: 0, maxMs: 0 };
      const sorted = frameSamplesMs.slice().sort((a, b) => a - b);
      const sum = sorted.reduce((a, b) => a + b, 0);
      return {
        count: sorted.length,
        avgMs: Number((sum / sorted.length).toFixed(2)),
        p95Ms: Number(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))].toFixed(2)),
        maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
      };
    },
    renderOnce: () => {
      if (renderer && scene && camera) {
        const wrapEl = renderer.domElement?.parentElement;
        const w = wrapEl?.clientWidth || cachedWrapW;
        const h = wrapEl?.clientHeight || cachedWrapH;
        if (w > 10 && h > 10 && (w !== cachedWrapW || h !== cachedWrapH)) {
          cachedWrapW = w;
          cachedWrapH = h;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
        camera.updateMatrixWorld(true);
        updateAllOverlays();
        renderer.render(scene, camera);
      }
    },
    setCustomCamera: (pos, tgt) => {
      if (camera && controls) {
        activeCamAnim = null;
        camera.position.set(pos[0], pos[1], pos[2]);
        controls.target.set(tgt[0], tgt[1], tgt[2]);
        controls.update();
        camera.updateMatrixWorld(true);
        cameraDirty = true;
      }
    },
    hideScenarioOverlays: (hide) => {
      const card = document.getElementById("scenarioSpotlightCard");
      const hud = document.getElementById("tourTargetHud");
      if (card) card.style.visibility = hide ? "hidden" : "";
      if (hud) hud.style.visibility = hide ? "hidden" : "";
    },
    applyScenarioSettings,
    setScenarioCardCollapsed,
    setCameraPreset,
    setWeatherMode,
    setDisasterLayerVisible,
    setDisasterLayer: setDisasterLayerVisible,
    getGmapsTrafficData: () => gmapsTrafficData,
    getWeeklyTc7d: getActiveWeeklyTc7d,
    isPrimaryTc7dActive: () => Boolean(primaryTc7dOverride && primaryTc7dOverride.slots),
    importPrimaryTc7dCsv,
    resetPrimaryTc7d,
    getGmapsSnapshot: computeGmapsSnapshot,
    updateGmapsTrafficOverlay,
    setGmapsDay: (dayKey) => {
      CFG.gmapsDay = dayKey || "all";
      CFG.tcDashDay = CFG.gmapsDay === "all" ? "avg7" : CFG.gmapsDay;
      updateGmapsTrafficOverlay();
      window.SIM3D.Dashboard?.refresh?.();
    },
    setGmapsSession: (sesKey) => {
      CFG.gmapsSession = sesKey || "all";
      if (CFG.gmapsSession === "all") {
        CFG.period = "cycle24";
        CFG.lightingManualOverride = false;
        applyTimeContext({ reseed: false });
        return;
      }
      const nextHr = sesKey === "pagi" ? 7 : sesKey === "siang" ? 12 : sesKey === "malam" ? 20 : 17;
      syncPeriodFromGmapsHour(nextHr, { keepSession: true });
    },
    setGmapsTrafficVisible: (on) => {
      CFG.showGmapsTraffic = Boolean(on);
      const chk = document.getElementById("chkGmapsTraffic");
      if (chk) chk.checked = CFG.showGmapsTraffic;
      updateGmapsTrafficOverlay();
    },
    setGmapsHour: (hr) => {
      syncPeriodFromGmapsHour(hr);
    },
    getRoutePolylines: () =>
      (engine?.routes || []).map((r) => ({
        id: r.id,
        pts: (r.poly?.pts || []).map((p) => [Number(p.x.toFixed(2)), Number((-p.z).toFixed(2))]),
      })),
    getIslandAuditPolys: () => worldRefs?.islandAuditPolys || [],
    getGmapsTrafficRibbonMeta: () => worldRefs?.gmapsTrafficRibbonMeta || [],
    getPedWaitCoords: () =>
      (worldRefs?.zebraMeta || []).map((z) => ({
        id: z.id,
        waitA: [Number(z.pA.x.toFixed(2)), Number((-z.pA.z).toFixed(2))],
        waitB: [Number(z.pB.x.toFixed(2)), Number((-z.pB.z).toFixed(2))],
        curbA: [Number(z.curbA.x.toFixed(2)), Number((-z.curbA.z).toFixed(2))],
        curbB: [Number(z.curbB.x.toFixed(2)), Number((-z.curbB.z).toFixed(2))],
      })),
    openCctvModal,
    applyResponsiveLayout: () => window._simApplyResponsive?.(),
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
