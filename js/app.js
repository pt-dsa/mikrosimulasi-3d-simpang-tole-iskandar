/* ==========================================================================
   js/app.js — KAJIAN_2 v4.1 (Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh)
   Koordinator Utama WebApp Mikrosimulasi 3D:
   - Citra Satelit 1:1 UTM EPSG:32748 + Geometri Real OSM 2/2-TT (Jarak 261,99 m)
   - Horizon +20 Tahun (2026-2046) & Periode Pagi/Siang/Sore/Dinamis 24 Jam (PJU Auto)
   - Auto-Zoom Skenario + Kartu Ringkasan Skenario + 5 Pin Hotspot 3D & Hovercard WCAG 1.4.13
   - 6 APILL Terarah + Pelican Crossing Yogya Depok + RHK Motor + Pejalan Kaki 3D Off-Aspal
   ========================================================================== */
(() => {
  "use strict";

  const CFG = {
    scenario: "alt2",
    year: "2026",
    period: "sore",
    playing: true,
    speedMul: 1.0,
    cycleLen: 80,
    greenMain: 42,
    offsetSec: 22,
    apillEnabled: true,
    volScale: 1.0,
    frictionPct: 20,
    lighting: "day",
    lightingManualOverride: false,
    showSatellite: true,
    autoZoomScenario: true,
    showScenarioHotspots: true,
    showLabelsMain: true,
    showLabelsDetail: false,
    showBuildings: true,
    showHeatmap: false,
    camPreset: "iso",
    navMode: "orbit",
    ssotMiniTab: "rs",
    freezeRender: false,
  };

  let renderer, scene, camera, controls, lights, worldRefs, engine;
  let telemetryHistory = [];
  let lastHudUpdate = 0;
  let lastCycle24Hour = -1;
  let toastTimer = null;
  let activeCamAnim = null;
  let activeHotspots = [];
  let hovercardHideTimer = null;

  function showToast(msg, durationMs = 3600) {
    const el = document.getElementById("toastBanner");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, durationMs);
  }

  function getActiveTheme() {
    return document.querySelector('meta[name="color-scheme"]')?.content === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, syncSceneLighting = true) {
    const normalized = theme === "dark" ? "dark" : "light";
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = normalized;
    try { localStorage.setItem("sim3d-k2-color-scheme", normalized); } catch (e) {}

    if (syncSceneLighting && scene && lights && worldRefs) {
      const targetLight = normalized === "dark" ? "night" : "day";
      CFG.lighting = targetLight;
      const sel = document.getElementById("lightSelect");
      if (sel) sel.value = targetLight;
      window.SIM3D.World.applySceneLighting(targetLight, scene, lights, worldRefs);
    }
    drawLiveChart();
    window.SIM3D.Dashboard.refresh();
  }

  /* ------------------------------------------------------------------------
     APILL Green Wave & Pelican Readout + 3D Gantry Bulb Synchronization
     ------------------------------------------------------------------------ */
  function updatePhaseBreakdown() {
    const p = window.SIM3D.Engine.computePhaseDurations(CFG.cycleLen, CFG.greenMain);
    const el = document.getElementById("phaseBreakdown");
    if (el) {
      el.textContent = CFG.apillEnabled
        ? `Siklus ${p.cycleLen}d: Mayor ${p.gMain}d | Minor ${p.gMinor}d | Pejalan Kaki ${p.pedProtect}d`
        : "Mode Tak Bersinyal (Priority / Gap Acceptance)";
      window.SIM3D.Glossary?.decorate?.(el);
    }
  }

  function updateSignalVisuals() {
    const showSig = CFG.apillEnabled;
    worldRefs.signalGroup.visible = showSig;
    const pedBadge = document.getElementById("pedPhaseBadge");
    const sPel = engine.getSignalState(CFG, "pelican", "midblock");

    const applyGantryList = (gantryList, st) => {
      const idx = { RED: 0, AMBER: 1, GREEN: 2 }[st];
      const onCols = [0xff2a2a, 0xffb800, 0x22ff66];
      const offCols = [0x3b0a0a, 0x3b2a00, 0x063b17];
      (gantryList || []).forEach((bulbs) => {
        bulbs.forEach((b, i) => b.material.color.setHex(i === idx ? onCols[i] : offCols[i]));
      });
    };

    applyGantryList(worldRefs.signalBulbs.pelican, sPel.state);

    if (!showSig) {
      ["dotKsuMain", "dotKsuMinor", "dotRsMain", "dotRsMinor"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.style.background = "#f59e0b";
      });
      document.getElementById("lblSigKsuMain").textContent = "BEBAS";
      document.getElementById("lblSigKsuMinor").textContent = "YIELD";
      document.getElementById("lblSigRsMain").textContent = "BEBAS";
      document.getElementById("lblSigRsMinor").textContent = "YIELD";
      if (pedBadge) pedBadge.hidden = true;
      return;
    }

    const kMain = engine.getSignalState(CFG, "ksu", "main");
    const kMin = engine.getSignalState(CFG, "ksu", "minor");
    const rMain = engine.getSignalState(CFG, "rs", "main");
    const rMin = engine.getSignalState(CFG, "rs", "minor");

    applyGantryList(worldRefs.signalBulbs.ksuMain, kMain.state);
    applyGantryList(worldRefs.signalBulbs.ksuMinor, kMin.state);
    applyGantryList(worldRefs.signalBulbs.rsMain, rMain.state);
    applyGantryList(worldRefs.signalBulbs.rsMinor, rMin.state);

    const anyInterPed = kMain.pedActive || rMain.pedActive;
    const anyPelPed = Boolean(sPel.pedActive);
    if (pedBadge) {
      pedBadge.hidden = !(anyInterPed || anyPelPed);
      const pedLbl = document.getElementById("lblPedPhase");
      if (pedLbl) {
        if (anyPelPed) pedLbl.textContent = `PELICAN YOGYA (${Math.ceil(sPel.pedRem)}d)`;
        else if (anyInterPed) pedLbl.textContent = `PEJALAN KAKI SIMPANG (${Math.ceil(Math.max(kMain.pedRem, rMain.pedRem))}d)`;
      }
    }

    const colCss = { GREEN: "#10b981", AMBER: "#f59e0b", RED: "#ef4444" };
    const txtId = { GREEN: "HIJAU", AMBER: "KUNING", RED: "MERAH" };
    const setHudSig = (dotId, lblId, sigObj) => {
      const dot = document.getElementById(dotId);
      const lbl = document.getElementById(lblId);
      if (dot) dot.style.background = colCss[sigObj.state];
      if (lbl) lbl.textContent = `${txtId[sigObj.state]} (${sigObj.rem}d)`;
    };

    setHudSig("dotKsuMain", "lblSigKsuMain", kMain);
    setHudSig("dotKsuMinor", "lblSigKsuMinor", kMin);
    setHudSig("dotRsMain", "lblSigRsMain", rMain);
    setHudSig("dotRsMinor", "lblSigRsMinor", rMin);
  }

  /* ------------------------------------------------------------------------
     Map Navigation Helpers: North Compass + Pan/Orbit Mode + Zoom
     ------------------------------------------------------------------------ */
  function setNavMode(mode) {
    CFG.navMode = mode === "pan" ? "pan" : "orbit";
    const btn = document.getElementById("btnNavMode");
    const iconEl = document.getElementById("navModeIcon");
    const lblEl = document.getElementById("navModeLabel");
    const canvas = document.getElementById("simCanvas");

    if (CFG.navMode === "pan") {
      controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
      if (btn) { btn.dataset.mode = "pan"; btn.classList.add("pan-active"); }
      if (iconEl) iconEl.innerHTML = "&#10021;";
      if (lblEl) lblEl.textContent = "Geser";
      canvas?.classList.add("mode-pan");
    } else {
      controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      if (btn) { btn.dataset.mode = "orbit"; btn.classList.remove("pan-active"); }
      if (iconEl) iconEl.innerHTML = "&#8635;";
      if (lblEl) lblEl.textContent = "Putar";
      canvas?.classList.remove("mode-pan");
    }
  }

  function resetNorthUp() {
    cancelCamAnim();
    const offset = camera.position.clone().sub(controls.target);
    const horiz = Math.hypot(offset.x, offset.z);
    camera.position.set(controls.target.x, controls.target.y + offset.y, controls.target.z + Math.max(1, horiz));
    controls.update();
    showToast("Orientasi kamera diatur ulang ke Arah Utara di Atas (North-Up).");
  }

  function zoomCamera(factor) {
    cancelCamAnim();
    const offset = camera.position.clone().sub(controls.target);
    const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, offset.length() * factor));
    offset.setLength(nextDist);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }

  function updateCompassNeedle() {
    const needle = document.getElementById("compassNeedle");
    if (!needle || !controls) return;
    needle.style.transform = `rotate(${((controls.getAzimuthalAngle() * 180) / Math.PI).toFixed(1)}deg)`;
  }

  /* ------------------------------------------------------------------------
     Time Context (Year 2026-2046 & Period Pagi/Siang/Sore/Dinamis 24 Jam)
     ------------------------------------------------------------------------ */
  function updateTimeContextBadges() {
    const dynHr = engine?.state?.dynamicHour ?? 17;
    const snap = window.SIM3D.SSOT.getPeriodSnapshot
      ? window.SIM3D.SSOT.getPeriodSnapshot(CFG.year, CFG.period, CFG.volScale, dynHr)
      : null;
    if (!snap) return null;

    const yrEl = document.getElementById("lblTimeYear");
    const perEl = document.getElementById("lblTimePeriod");
    const volEl = document.getElementById("lblTimeVolume");
    if (yrEl) {
      const gStr = snap.growthPct > 0.1 ? `+${snap.growthPct.toFixed(1).replace(".", ",")}%` : "Dasar";
      yrEl.textContent = `${snap.year} (${gStr})`;
    }
    if (perEl) perEl.textContent = snap.periodLabel;
    if (volEl) volEl.textContent = `${snap.corridorKendHr.toLocaleString("id-ID")} kend/j (${Math.round(snap.corridorSmpHr).toLocaleString("id-ID")} smp/j)`;
    return snap;
  }

  function syncCycle24LightingIfAuto(forceApply = false) {
    if (!scene || !lights || !worldRefs || CFG.lightingManualOverride) return;
    let targetLight = getActiveTheme() === "dark" ? "night" : "day";
    if (CFG.period === "cycle24") {
      targetLight = window.SIM3D.SSOT.getLightingForHour(engine?.state?.dynamicHour ?? 17);
    }
    if (forceApply || CFG.lighting !== targetLight) {
      CFG.lighting = targetLight;
      const sel = document.getElementById("lightSelect");
      if (sel) sel.value = targetLight;
      window.SIM3D.World.applySceneLighting(targetLight, scene, lights, worldRefs);
      renderer.shadowMap.needsUpdate = true;
    }
  }

  function applyTimeContext(opts = {}) {
    const targetHour = CFG.period === "pagi" ? 7.0 : CFG.period === "siang" ? 12.0 : CFG.period === "sore" ? 17.0 : 5.5;
    if (engine) {
      if (opts.reseed) {
        telemetryHistory = [];
        const stats = engine.reseedForContext(CFG, worldRefs, targetHour, 56);
        lastCycle24Hour = Math.floor(engine.state.dynamicHour);
        lastHudUpdate = -1;
        updateSignalVisuals();
        if (stats) updateTelemetryUI(stats);
      } else if (CFG.period !== "cycle24") {
        engine.state.dynamicHour = targetHour;
      }
    }
    syncCycle24LightingIfAuto(true);
    const snap = updateTimeContextBadges();
    renderSSOTBox();
    if (worldRefs) renderScenarioSpotlight(CFG.scenario);
    window.SIM3D.Dashboard.refresh();

    if (opts.announce && snap) {
      const met = window.SIM3D.SSOT.getScenarioMetricsForYear(
        CFG.scenario, CFG.year, CFG.period, engine?.state?.dynamicHour ?? targetHour, CFG.volScale
      );
      const gTag = snap.growthPct > 0.1 ? ` (+${snap.growthPct.toFixed(1).replace(".", ",")}%)` : " (Dasar)";
      const autoNote = CFG.period === "cycle24"
        ? (CFG.lightingManualOverride ? " · Pencahayaan dikunci manual" : " · Transisi PJU 24J otomatis")
        : "";
      showToast(
        `Tahun ${snap.year}${gTag} · ${snap.periodLabel} — Beban ${snap.corridorKendHr.toLocaleString("id-ID")} kend/j | DJ RS ${met.rs.djEff.toFixed(3).replace(".", ",")} (LOS ${met.rs.losEff})${autoNote}.`,
        4200
      );
    }
  }

  /* ------------------------------------------------------------------------
     Telemetry UI, Live Chart & Right-Panel SSOT Benchmark (2026-2046)
     ------------------------------------------------------------------------ */
  function updateTelemetryUI(stats) {
    if (engine.state.simTime - lastHudUpdate < 0.32) return;
    lastHudUpdate = engine.state.simTime;

    const sec = Math.floor(engine.state.simTime);
    const hh = String(Math.floor(sec / 3600)).padStart(2, "0");
    const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    const dynHrInt = Math.floor(engine.state.dynamicHour);
    const dynMinInt = Math.floor((engine.state.dynamicHour - dynHrInt) * 60);
    document.getElementById("lblSimTime").textContent =
      CFG.period === "cycle24"
        ? `Jam ${String(dynHrInt).padStart(2, "0")}:${String(dynMinInt).padStart(2, "0")} WIB`
        : `${hh}:${mm}:${ss}`;

    if (CFG.period === "cycle24" && dynHrInt !== lastCycle24Hour) {
      lastCycle24Hour = dynHrInt;
      syncCycle24LightingIfAuto(false);
      updateTimeContextBadges();
      renderSSOTBox();
      if (worldRefs) renderScenarioSpotlight(CFG.scenario);
      window.SIM3D.Dashboard.refresh();
    } else {
      updateTimeContextBadges();
    }

    const demand = window.SIM3D.SSOT.getEffectiveDemandRate(CFG.year, CFG.period, CFG.volScale, engine.state.dynamicHour);
    const thrHr =
      engine.state.simTime > 8
        ? Math.round((engine.state.throughputCount / engine.state.simTime) * 3600)
        : Math.round(demand * 0.85);

    document.getElementById("kpiActive").textContent = stats.active;
    document.getElementById("kpiThroughput").textContent = thrHr.toLocaleString("id-ID");
    document.getElementById("kpiSpeed").textContent = `${stats.avgSpeedKmh.toFixed(1).replace(".", ",")} km/j`;
    document.getElementById("kpiDelay").textContent = `${stats.avgDelayS.toFixed(1).replace(".", ",")} det`;
    document.getElementById("kpiQueueKsu").textContent = `${Math.round(stats.ksuQueueM)} m`;
    document.getElementById("kpiQueueRs").textContent = `${Math.round(stats.rsQueueM)} m`;

    const d = stats.avgDelayS;
    const los = d <= 5 ? "A" : d <= 15 ? "B" : d <= 25 ? "C" : d <= 40 ? "D" : d <= 60 ? "E" : "F";
    const losEl = document.getElementById("losGrade");
    const banEl = document.getElementById("losBanner");
    losEl.textContent = los;
    const okLos = los === "A" || los === "B" || los === "C" || los === "D";
    banEl.style.borderColor = okLos ? "var(--accent-green)" : "var(--accent-red)";
    losEl.style.color = okLos ? "var(--accent-green)" : "var(--accent-red)";

    const spEl = document.getElementById("lblSpillback");
    const combQ = stats.rsQueueM + stats.ksuQueueM;
    if (combQ > 250 || stats.rsQueueM > 175 || stats.ksuQueueM > 175) {
      spEl.textContent = "RISIKO TINGGI";
      spEl.style.color = "var(--accent-red)";
    } else if (combQ > 155 || stats.rsQueueM > 95 || stats.ksuQueueM > 95) {
      spEl.textContent = "WASPADA";
      spEl.style.color = "var(--accent-amber)";
    } else {
      spEl.textContent = "AMAN";
      spEl.style.color = "var(--accent-green)";
    }

    telemetryHistory.push({
      t: sec, active: stats.active, throughput: thrHr,
      speed: Number(stats.avgSpeedKmh.toFixed(2)),
      delay: Number(stats.avgDelayS.toFixed(2)),
      qKsu: Math.round(stats.ksuQueueM), qRs: Math.round(stats.rsQueueM), los,
    });
    if (telemetryHistory.length > 140) telemetryHistory.shift();
    drawLiveChart();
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
        const y = H - 8 - Math.min(1, p.speed / 50) * (H - 24);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.strokeStyle = isDark ? "#fbbf24" : "#d97706";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      hist.forEach((p, idx) => {
        const x = (idx / (hist.length - 1)) * (W - 10) + 5;
        const y = H - 8 - Math.min(1, Math.max(p.qKsu, p.qRs) / 260) * (H - 24);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    ctx.font = "700 10px Calibri, sans-serif";
    ctx.fillStyle = isDark ? "#2dd4bf" : "#0d9488";
    ctx.fillText("Kecepatan (km/j)", 7, 13);
    ctx.fillStyle = isDark ? "#fbbf24" : "#b45309";
    ctx.fillText("Puncak Antrean (m)", 118, 13);
  }

  function renderSSOTBox() {
    const box = document.getElementById("ssotBox");
    const ssot = window.SIM3D.SSOT.ssot;
    if (!box || !ssot) return;

    const dynHr = engine?.state?.dynamicHour ?? 17;
    const snap = window.SIM3D.SSOT.getPeriodSnapshot(CFG.year, CFG.period, CFG.volScale, dynHr);
    const yrKey = ["2026", "2031", "2036", "2041", "2046"].includes(CFG.year) ? CFG.year : "2026";
    const yrShort = yrKey.slice(-2);
    const scKeys = ["alt0", "alt1", "alt2", "alt3"];
    const activeScIdx = Math.max(0, scKeys.indexOf(CFG.scenario));
    const alt2Ek = ssot.ekonomi?.[1];
    const mcaAlt2 = ssot.mca_totals?.alt2;
    const periodNote = `Beban ${snap.year} · ${snap.periodLabel}: ${snap.corridorKendHr.toLocaleString("id-ID")} kend/j (${Math.round(snap.corridorSmpHr).toLocaleString("id-ID")} smp/j)`;

    if (CFG.ssotMiniTab === "ruas") {
      const ruasRows = (ssot.kinerja_ruas_2026 || [])
        .map((r) => {
          const vcDyn = Number((r.vc_ratio * snap.totalFactor).toFixed(3));
          const losDyn = vcDyn <= 0.45 ? "B" : vcDyn <= 0.7 ? "C" : vcDyn <= 0.85 ? "D" : vcDyn <= 1.0 ? "E" : "F";
          return `<tr><td>${r.segmen.replace("Jl. ", "")}</td><td>${r.vc_ratio.toFixed(3).replace(".", ",")}</td><td class="col-active-year">${vcDyn.toFixed(3).replace(".", ",")}</td><td><strong>${losDyn}</strong></td></tr>`;
        })
        .join("");
      box.innerHTML = `
        <table>
          <thead><tr><th>Segmen Ruas</th><th>Puncak 26</th><th class="col-active-year">${yrKey === "2026" ? "Aktif 26" : `V/C ${yrShort}`}</th><th>LOS</th></tr></thead>
          <tbody>${ruasRows}</tbody>
        </table>
        <div class="ssot-highlight-pill">
          ${periodNote}<br/>2/2-TT Real: Segmen Penghubung V/C 2026 = 0,802 (LOS D); Hambatan Samping 748 &rarr; 322 (-57%).
        </div>`;
      window.SIM3D.Glossary?.decorate?.(box);
      return;
    }

    const srcArr = CFG.ssotMiniTab === "ksu" ? ssot.proyeksi_ksu : ssot.proyeksi;
    const nodeProp = CFG.ssotMiniTab === "ksu" ? "ksu" : "rs";
    const rows = (srcArr || [])
      .map((p, idx) => {
        const tag = ["Alt 0", "Alt 1", "Alt 2*", "Alt 3"][idx] || `Alt ${idx}`;
        const hl = idx === activeScIdx ? ' style="font-weight:800;color:var(--accent-green)"' : "";
        const met = window.SIM3D.SSOT.getScenarioMetricsForYear(scKeys[idx] || "alt2", yrKey, CFG.period, dynHr, CFG.volScale);
        const nm = met[nodeProp];
        return `<tr${hl}><td>${tag}</td><td>${p.dj_2026.toFixed(3).replace(".", ",")}</td><td class="col-active-year">${nm.djEff.toFixed(3).replace(".", ",")}</td><td>${nm.losEff}</td></tr>`;
      })
      .join("");

    box.innerHTML = `
      <table>
        <thead><tr><th>Skenario</th><th>Puncak 26</th><th class="col-active-year">${yrKey === "2026" ? "Aktif 26" : `DJ ${yrShort}`}</th><th>LOS</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${
        alt2Ek
          ? `<div class="ssot-highlight-pill">
              ${periodNote}<br/>Alt 2* (20 Thn): BCR ${alt2Ek.bcr.toFixed(2).replace(".", ",")} | IRR ${alt2Ek.irr_pct.toFixed(1).replace(".", ",")}% | NPV Rp${(alt2Ek.npv / 1e9).toFixed(2).replace(".", ",")} M | MCA ${mcaAlt2 ? mcaAlt2.toFixed(2).replace(".", ",") : "4,51"}
            </div>`
          : ""
      }`;
    window.SIM3D.Glossary?.decorate?.(box);
  }

  function refreshDataStatusUI() {
    const store = window.SIM3D.SSOT.state;
    const ssot = window.SIM3D.SSOT.ssot;
    const meta = window.SIM3D.SSOT.meta || {};
    if (!ssot) return;

    const comp = window.SIM3D.SSOT.getComposition();
    const fmtPct = (v) => `${(v * 100).toFixed(1).replace(".", ",")}%`;
    document.getElementById("legSm").textContent = fmtPct(comp.sm);
    document.getElementById("legMp").textContent = fmtPct(comp.mp);
    document.getElementById("legAu").textContent = fmtPct(comp.au);
    document.getElementById("legKb").textContent = fmtPct(comp.kb);
    document.getElementById("legBus").textContent = fmtPct(comp.bus);

    const badgeTxt = document.getElementById("dataStatusText");
    const syncDot = document.getElementById("headerSyncDot");
    const statusDot = document.getElementById("statusPillDot");
    if (badgeTxt) {
      const srcShort = store.isCustomOverride
        ? store.customLabel
        : `SSOT ${meta.version_hash || ""} | Simpang Ganda OSM 2/2-TT`;
      badgeTxt.textContent = `${srcShort} | Puncak: ${ssot.totals_24h.peak_kend.toLocaleString("id-ID")} kend/j | Jarak: 261,99 m`;
    }
    syncDot?.classList.toggle("custom", store.isCustomOverride);
    if (statusDot) statusDot.style.background = store.isCustomOverride ? "var(--accent-amber)" : "var(--accent-green)";

    document.getElementById("syncSourceLabel").textContent = store.isCustomOverride
      ? store.customLabel
      : meta.source_label || ssot.status_sumber || "SSOT Baseline 2026-2046";
    document.getElementById("syncVersionHash").textContent = meta.version_hash || "-";
    document.getElementById("syncTimestamp").textContent = meta.exported_at_iso ? meta.exported_at_iso.replace("T", " ").slice(0, 19) : "-";
    document.getElementById("syncPeakFlow").textContent = `${ssot.totals_24h.peak_kend.toLocaleString("id-ID")} kend/jam (${ssot.totals_24h.total_kend.toLocaleString("id-ID")}/hr)`;
    document.getElementById("btnResetBaseline").hidden = !store.isCustomOverride;

    renderSSOTBox();
    if (worldRefs) renderScenarioSpotlight(CFG.scenario);
    window.SIM3D.Dashboard.refresh();
  }

  /* ------------------------------------------------------------------------
     2-Layer Projected Toponymy Labels
     ------------------------------------------------------------------------ */
  function update2DLabels() {
    const layer = document.getElementById("labelLayer");
    if (!CFG.showLabelsMain && !CFG.showLabelsDetail) {
      layer.style.display = "none";
      return;
    }
    layer.style.display = "block";
    const anchors = worldRefs.labelAnchors;
    if (layer.childElementCount !== anchors.length) {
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

    const w = layer.clientWidth;
    const h = layer.clientHeight;
    anchors.forEach((la, idx) => {
      const el = layer.children[idx];
      const allowed = (la.tier === "main" && CFG.showLabelsMain) || (la.tier === "detail" && CFG.showLabelsDetail);
      if (!allowed) { if (el.style.display !== "none") el.style.display = "none"; return; }
      const p = la.pos.clone().project(camera);
      if (p.z > 1 || p.x < -0.96 || p.x > 0.96 || p.y < -0.94 || p.y > 0.94) {
        if (el.style.display !== "none") el.style.display = "none";
      } else {
        if (el.style.display !== "block") el.style.display = "block";
        const px = (p.x * 0.5 + 0.5) * w;
        const py = (-p.y * 0.5 + 0.5) * h;
        const halfW = la._halfW || (la._halfW = (el.offsetWidth || 80) * 0.5 + 8);
        const nx = Math.round(Math.max(halfW, Math.min(w - halfW, px)));
        const ny = Math.round(Math.max(46, Math.min(h - 56, py)));
        if (la._lx !== nx) { el.style.left = `${nx}px`; la._lx = nx; }
        if (la._ly !== ny) { el.style.top = `${ny}px`; la._ly = ny; }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Smooth Camera Fly-To, Scenario Spotlight Card & 5 Interactive 3D Hotspots
     ------------------------------------------------------------------------ */
  function cancelCamAnim() {
    activeCamAnim = null;
  }

  function flyCameraTo(posArr, tgtArr, durationMs = 820) {
    if (!camera || !controls) return;
    if (CFG.freezeRender || durationMs <= 0) {
      activeCamAnim = null;
      camera.position.set(posArr[0], posArr[1], posArr[2]);
      controls.target.set(tgtArr[0], tgtArr[1], tgtArr[2]);
      controls.update();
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
    if (t >= 1) activeCamAnim = null;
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
      { lbl: `Antrean RS`, val: `${fmt(met.rs.qEff, 1)} m` },
      { lbl: "BCR / MCA", val: bcrTxt },
    ];
    const ctxLine = `Tahun ${snap.year}${snap.growthPct > 0.1 ? ` (+${fmt(snap.growthPct, 1)}%)` : " (Dasar)"} · ${snap.periodLabel} · ${snap.corridorKendHr.toLocaleString("id-ID")} kend/j | Investasi ${invTxt}`;

    // 5 Verified Corridor Hotspots (User-Approved Q3!)
    const baseHotspots = [
      {
        id: `${sc}_ksu`, num: 1, label: "Simpang KSU", area: "Titik 2 · Preservasi Hotmix 2026",
        worldPos: pt(kx, ky, 8.2), camPos: [kx - 42, 50, -ky + 76], camTgt: [kx, 0, -ky],
        desc: sc === "alt0"
          ? "Simpang-T 3 lengan tak bersinyal di atas aspal hotmix 2/2-TT (preservasi AC-BC/AC-WC Nov–Des 2026); belum ada APILL, zebra cross, maupun rambu larangan parkir—hanya rambu peringatan persimpangan."
          : sc === "alt1"
            ? "Pemasangan rambu Larangan Parkir 25 m (PM 13/2014) & papan RPPJ hijau tanpa APILL di Simpang KSU menurunkan hambatan samping, namun konflik prioritas masih terjadi."
            : `Master APILL ATCS (offset 0d, siklus ${CFG.cycleLen}d) + YBJ + RHK Motor + zebra cross/trotoar tactile + RPPJ & pulau kanalisasi menjaga kelancaran hulu koridor.`,
        impact: `SSOT ${yrLbl}: DJ KSU = ${fmt(met.ksu.djEff, 3)} (LOS ${met.ksu.losEff}) | Tundaan ${fmt(met.ksu.tEff, 2)} det | Antrean ${fmt(met.ksu.qEff, 1)} m.`,
      },
      {
        id: `${sc}_yogya`, num: 2, label: "Yogya & Pelican", area: "Segmen Penghubung 261,99 m",
        worldPos: pt(yx, yy, 7.6), camPos: [yx, 44, -yy + 68], camTgt: [yx, 0, -yy - 8],
        desc: sc === "alt0"
          ? "Depan gerbang bermedian Gema Pesona Estate & Yogya Depok: kondisi eksisting hanya dilengkapi tiang warning light kuning 2-aspek berkedip tanpa sinyal Pelican, sementara angkot ngetem di tepi jalan."
          : sc === "alt1"
            ? "Penambahan 2 teluk halte Biskita (Raden Saleh I & II) & rambu larangan berhenti 25 m menurunkan skor hambatan samping 57% (748 -> 322)."
            : "Pembaruan Pelican Crossing midblock penuh (sinyal + rambu biru penyeberangan) + pad trotoar beton terangkat & tactile paving kuning + 2 teluk halte Biskita melindungi pejalan kaki.",
        impact: "Hambatan Samping Eksisting 748 (Tinggi) -> Terkelola 322 (Sedang, -57%) | 0 tabrakan pejalan kaki.",
      },
      {
        id: `${sc}_rs`, num: 3, label: "Raden Saleh / Mosta", area: "Titik 1 · Simpang Kritis",
        worldPos: pt(rx, ry, 8.2), camPos: [rx + 28, 48, -ry + 74], camTgt: [rx, 0, -ry],
        desc: sc === "alt0"
          ? "T-junction tak bersinyal di depan Mosta Furniture (tanpa APILL & tanpa zebra cross/lampu pejalan kaki) dengan kaki selatan Jl. Raden Saleh sempit (~5,5 m), memicu antrean balik."
          : sc === "alt1"
            ? "Pemasangan rambu Larangan Parkir 25 m, RPPJ hijau, & marka bantu di mulut Jl. Raden Saleh meringankan gesekan namun belum memisahkan fase konflik belok kanan."
            : `Slave APILL ATCS Green Wave (offset ${CFG.offsetSec}d) + RHK Motor + YBJ + zebra cross/trotoar tactile + pulau kanalisasi mengurai simpul paling kritis koridor.`,
        impact: `SSOT ${yrLbl}: DJ RS = ${fmt(met.rs.djEff, 3)} (LOS ${met.rs.losEff}) | Tundaan ${fmt(met.rs.tEff, 2)} det | Antrean ${fmt(met.rs.qEff, 1)} m (<261,99 m).`,
      },
      {
        id: `${sc}_baitur`, num: 4, label: "Baiturrahman 25 m", area: "Masjid Jami' Baiturrahman (+65 m E)",
        worldPos: pt(192.1, -18, 7.2), camPos: [195, 58, 92], camTgt: [188, 0, 12],
        desc: "Zona peralihan menuju tikungan S Jl. Tole Iskandar di depan Masjid Jami' Baiturrahman; marka kuning ganda & larangan parkir 25 m mencegah penyempitan lajur 2/2-TT.",
        impact: `Segmen 2/2-TT terjaga bebas menyalip berbahaya | ${ek ? `NPV ${npvTxt} | BCR ${fmt(ek.bcr, 2)} | IRR ${irrTxt}` : "Baseline tanpa mitigasi"}.`,
      },
      {
        id: `${sc}_sugutamu`, num: 5, label: "Jemb. Sugutamu", area: "Sisi Timur Koridor (~350 m SE RS)",
        worldPos: pt(421, -168, 7.2), camPos: [365, 62, 235], camTgt: [422, 0, 168],
        desc: "Tikungan melintasi lembah Sungai Sugutamu dengan pagar pipa besi putih-abu; normalisasi inlet drainase & gorong-gorong mencegah genangan banjir pemicu kecelakaan.",
        impact: sc === "alt3"
          ? `Alt 3 butuh pembebasan lahan 1.450 m2 (Rp15,23 M) -> Total ${invTxt}, BCR ${fmt(ek?.bcr, 2)} (Tidak Layak Ekonomi).`
          : `Komponen mitigasi kebencanaan & drainase 0 m2 pembebasan lahan | Skor MCA Alt 2 = 4,51 (#1).`,
      },
    ];

    if (sc === "alt0") {
      return {
        badge: "BASELINE KRITIS", tone: "tone-red",
        title: "Alt 0: Eksisting 2/2-TT (Without Project)",
        desc: `${ctxLine} — Kedua simpang tak bersinyal di atas jalan 2/2-TT (jarak 261,99 m) dengan hambatan samping tinggi (skor 748), risiko kunci antrean pada 2046.`,
        kpis: commonKpis,
        defaultCam: { pos: [10, 175, 290], tgt: [10, 0, 10] },
        hotspots: baseHotspots,
      };
    }
    if (sc === "alt1") {
      return {
        badge: "ALTERNATIF MRLL", tone: "tone-amber",
        title: "Alt 1: MRLL + Larangan Parkir 25 m + Teluk Halte",
        desc: `${ctxLine} — Penertiban parkir 25 m, 2 teluk halte Biskita, & rambu MRLL tanpa APILL; efisien (BCR ${fmt(ek?.bcr, 2)}) namun belum tuntas mengurai konflik simpang.`,
        kpis: commonKpis,
        defaultCam: { pos: [-18, 86, 132], tgt: [-18, 0, -4] },
        hotspots: baseHotspots,
      };
    }
    if (sc === "alt3") {
      return {
        badge: "TIDAK LAYAK EKONOMI", tone: "tone-blue",
        title: "Alt 3: Pelebaran Mayor + Pembebasan Lahan (1.450 m2)",
        desc: `${ctxLine} — Pelebaran kantong belok di kedua simpang membutuhkan pembebasan lahan 1.450 m2 (Rp15,23 M) sehingga BCR ${fmt(ek?.bcr, 2)} (< 1,00) & NPV ${npvTxt}.`,
        kpis: commonKpis,
        defaultCam: { pos: [132, 62, 108], tgt: [122, 0, 14] },
        hotspots: baseHotspots,
      };
    }
    return {
      badge: "REKOMENDASI 2026–2046", tone: "tone-teal",
      title: "Alt 2: Kanalisasi Rumija + APILL Green Wave (80d / 22d)",
      desc: `${ctxLine} — Rekomendasi optimal tanpa pembebasan lahan (0 m2): APILL ATCS terkoordinasi 80d offset 22d, RHK Motor, YBJ, pulau kanalisasi, 2 teluk halte, & Pelican Yogya Depok.`,
      kpis: commonKpis,
      defaultCam: { pos: [10, 168, 275], tgt: [10, 0, 8] },
      hotspots: baseHotspots,
    };
  }

  function hideHotspotHovercard(immediate = false) {
    const hc = document.getElementById("hotspotHovercard");
    if (!hc) return;
    clearTimeout(hovercardHideTimer);
    const doHide = () => {
      if (typeof hc.hidePopover === "function") {
        try { if (hc.matches(":popover-open")) hc.hidePopover(); } catch (e) { hc.style.display = "none"; }
      } else {
        hc.classList.remove(":popover-open");
        hc.style.display = "none";
      }
    };
    if (immediate) doHide();
    else hovercardHideTimer = setTimeout(doHide, 170);
  }

  function showHotspotHovercard(hotspot, anchorEl) {
    const hc = document.getElementById("hotspotHovercard");
    if (!hc || !hotspot || !anchorEl) return;
    clearTimeout(hovercardHideTimer);
    document.getElementById("hcTag").textContent = `TITIK #${hotspot.num}`;
    document.getElementById("hcLoc").textContent = hotspot.area || "";
    document.getElementById("hcTitle").textContent = hotspot.label || "";
    document.getElementById("hcDesc").textContent = hotspot.desc || "";
    document.getElementById("hcImpact").textContent = hotspot.impact || "";
    window.SIM3D.Glossary?.decorate?.(hc);

    if (typeof hc.showPopover === "function") {
      try { if (!hc.matches(":popover-open")) hc.showPopover(); } catch (e) { hc.style.display = "block"; }
    } else {
      hc.classList.add(":popover-open");
      hc.style.display = "block";
    }

    const r = anchorEl.getBoundingClientRect();
    const hw = hc.offsetWidth || 312;
    const hh = hc.offsetHeight || 168;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = Math.max(12, Math.min(vw - hw - 12, r.left + r.width * 0.5 - hw * 0.5));
    let top = r.bottom + 10;
    if (top + hh > vh - 12) top = r.top - hh - 10;
    if (top < 12) top = 12;
    hc.style.left = `${Math.round(left)}px`;
    hc.style.top = `${Math.round(top)}px`;
  }

  function focusHotspot(hotspotId) {
    const hs = activeHotspots.find((h) => h.id === hotspotId);
    if (!hs) return;
    hideHotspotHovercard(true);
    flyCameraTo(hs.camPos, hs.camTgt, 820);
    showToast(`Fokus #${hs.num}: ${hs.label} (${hs.area}).`, 3600);
  }

  function renderScenarioSpotlight(sc) {
    const guide = buildScenarioGuide(sc);
    activeHotspots = guide.hotspots || [];

    const badge = document.getElementById("scCardBadge");
    const title = document.getElementById("scCardTitle");
    const desc = document.getElementById("scCardDesc");
    const kpis = document.getElementById("scCardKpis");
    const chips = document.getElementById("scCardChips");
    if (badge) { badge.textContent = guide.badge; badge.className = `sc-badge ${guide.tone}`; }
    if (title) title.textContent = guide.title;
    if (desc) desc.textContent = guide.desc;
    if (kpis) {
      kpis.innerHTML = guide.kpis.map((k) => `<div class="sc-kpi-pill"><span>${k.lbl}</span><strong>${k.val}</strong></div>`).join("");
    }
    if (chips) {
      chips.innerHTML = "";
      activeHotspots.forEach((hs) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sc-hotspot-chip";
        btn.dataset.hotspotId = hs.id;
        btn.innerHTML = `<span class="sc-chip-num">${hs.num}</span><span>${hs.label}</span>`;
        btn.addEventListener("pointerenter", () => showHotspotHovercard(hs, btn));
        btn.addEventListener("pointerleave", () => hideHotspotHovercard(false));
        btn.addEventListener("focus", () => showHotspotHovercard(hs, btn));
        btn.addEventListener("blur", () => hideHotspotHovercard(false));
        btn.addEventListener("click", () => focusHotspot(hs.id));
        chips.appendChild(btn);
      });
    }

    const layer = document.getElementById("hotspotLayer");
    if (layer) {
      layer.innerHTML = "";
      activeHotspots.forEach((hs) => {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = `hotspot-pin ${guide.tone}`;
        pin.dataset.hotspotId = hs.id;
        pin.setAttribute("aria-label", `Titik ${hs.num}: ${hs.label}`);
        pin.innerHTML = `<span class="hotspot-num">${hs.num}</span><span>${hs.label}</span>`;
        pin.addEventListener("pointerenter", () => showHotspotHovercard(hs, pin));
        pin.addEventListener("pointerleave", () => hideHotspotHovercard(false));
        pin.addEventListener("focus", () => showHotspotHovercard(hs, pin));
        pin.addEventListener("blur", () => hideHotspotHovercard(false));
        pin.addEventListener("click", () => focusHotspot(hs.id));
        layer.appendChild(pin);
      });
    }
    window.SIM3D.Glossary?.decorate?.(document.getElementById("scenarioSpotlightCard"));
    return guide;
  }

  function updateHotspotPins() {
    const layer = document.getElementById("hotspotLayer");
    if (!layer) return;
    if (!CFG.showScenarioHotspots || activeHotspots.length === 0) {
      if (layer.style.display !== "none") layer.style.display = "none";
      return;
    }
    if (layer.style.display !== "block") layer.style.display = "block";
    const w = layer.clientWidth;
    const h = layer.clientHeight;
    activeHotspots.forEach((hs, idx) => {
      const el = layer.children[idx];
      if (!el || !hs.worldPos) return;
      const p = hs.worldPos.clone().project(camera);
      if (p.z > 1 || p.x < -0.96 || p.x > 0.96 || p.y < -0.94 || p.y > 0.94) {
        if (el.style.display !== "none") el.style.display = "none";
      } else {
        if (el.style.display !== "inline-flex") el.style.display = "inline-flex";
        const px = (p.x * 0.5 + 0.5) * w;
        const py = (-p.y * 0.5 + 0.5) * h;
        const halfW = hs._halfW || (hs._halfW = (el.offsetWidth || 90) * 0.5 + 8);
        const nx = Math.round(Math.max(halfW, Math.min(w - halfW, px)));
        const ny = Math.round(Math.max(54, Math.min(h - 62, py)));
        if (hs._lx !== nx) { el.style.left = `${nx}px`; hs._lx = nx; }
        if (hs._ly !== ny) { el.style.top = `${ny}px`; hs._ly = ny; }
      }
    });
  }

  function hideScenarioOverlays(hidden) {
    const card = document.getElementById("scenarioSpotlightCard");
    if (card) card.hidden = Boolean(hidden);
    CFG.showScenarioHotspots = !hidden;
    updateHotspotPins();
    if (hidden) hideHotspotHovercard(true);
  }

  /* ------------------------------------------------------------------------
     Scenario & Camera Presets (4 Scenarios + 6 Unobstructed Camera Presets)
     ------------------------------------------------------------------------ */
  function applyScenarioSettings(sc, opts = {}) {
    CFG.scenario = sc;
    const alt2Sig = window.SIM3D.SSOT.getAlt2SignalDesign();

    if (sc === "alt0") {
      CFG.apillEnabled = false;
      CFG.frictionPct = 75;
      worldRefs.laybyGroup.visible = false;
      worldRefs.islandsGroup.visible = false;
      worldRefs.wideningGroup.visible = false;
    } else if (sc === "alt1") {
      CFG.apillEnabled = false;
      CFG.frictionPct = 25;
      worldRefs.laybyGroup.visible = true;
      worldRefs.islandsGroup.visible = false;
      worldRefs.wideningGroup.visible = false;
    } else if (sc === "alt2") {
      CFG.apillEnabled = true;
      CFG.frictionPct = 20;
      CFG.cycleLen = alt2Sig.cycle_s || 80;
      CFG.greenMain = alt2Sig.major_green_s || 42;
      CFG.offsetSec = alt2Sig.offset_ksu_to_rs_s || 22;
      worldRefs.laybyGroup.visible = true;
      worldRefs.islandsGroup.visible = true;
      worldRefs.wideningGroup.visible = false;
    } else {
      CFG.apillEnabled = true;
      CFG.frictionPct = 15;
      worldRefs.laybyGroup.visible = true;
      worldRefs.islandsGroup.visible = true;
      worldRefs.wideningGroup.visible = true;
    }

    window.SIM3D.World.updateRoadMarkingStyle(worldRefs, sc);
    if (engine) engine.syncPedestrians(CFG, worldRefs);
    if (engine) updateSignalVisuals();
    renderer.shadowMap.needsUpdate = true;

    document.getElementById("chkApill").checked = CFG.apillEnabled;
    document.getElementById("rngCycle").value = CFG.cycleLen;
    document.getElementById("lblCycle").textContent = `${CFG.cycleLen} det`;
    document.getElementById("rngGreenMain").value = CFG.greenMain;
    document.getElementById("lblGreenMain").textContent = `${CFG.greenMain} det`;
    document.getElementById("rngOffset").value = CFG.offsetSec;
    document.getElementById("lblOffset").textContent = `${CFG.offsetSec} det`;
    document.getElementById("rngFriction").value = CFG.frictionPct;
    document.getElementById("lblFriction").textContent = `${CFG.frictionPct}%`;
    updatePhaseBreakdown();
    renderSSOTBox();

    const guide = renderScenarioSpotlight(sc);
    if (opts.autoFly && CFG.autoZoomScenario && guide?.defaultCam) {
      flyCameraTo(guide.defaultCam.pos, guide.defaultCam.tgt, 840);
      showToast(`Skenario aktif: ${guide.title} — arahkan kursor pada pin angka untuk detail perubahan.`, 4200);
    }
  }

  function setCameraPreset(preset, animate = false) {
    CFG.camPreset = preset;
    document.querySelectorAll(".btn-cam").forEach((b) => b.classList.toggle("active", b.dataset.cam === preset));

    const [kx, ky] = worldRefs.ksuXY;
    const [rx, ry] = worldRefs.rsXY;
    const [yx, yy] = worldRefs.yogyaPelicanXY;
    let pos, tgt;

    if (preset === "iso") {
      pos = [10, 172, 285]; tgt = [10, 0, 10];
    } else if (preset === "top") {
      pos = [15, 430, 12]; tgt = [15, 0, 10];
    } else if (preset === "ksu") {
      pos = [kx - 44, 52, -ky + 78]; tgt = [kx, 0, -ky];
    } else if (preset === "yogya") {
      pos = [yx, 44, -yy + 66]; tgt = [yx, 0, -yy - 8];
    } else if (preset === "rs") {
      pos = [rx + 28, 48, -ry + 76]; tgt = [rx, 0, -ry];
    } else if (preset === "sugutamu") {
      pos = [360, 66, 240]; tgt = [422, 0, 168];
    } else {
      return;
    }

    if (animate) flyCameraTo(pos, tgt, 680);
    else {
      cancelCamAnim();
      camera.position.set(pos[0], pos[1], pos[2]);
      controls.target.set(tgt[0], tgt[1], tgt[2]);
      controls.update();
    }
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  function setupDialogClosedByFallback() {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const outside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let downOut = false;
      dlg.addEventListener("pointerdown", (e) => (downOut = outside(e, dlg)));
      dlg.addEventListener("pointerup", (e) => { if (downOut && outside(e, dlg)) dlg.close(); });
    });
  }

  function handleUploadedFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = window.SIM3D.SSOT.importTrafficDataFile(file.name, String(reader.result || ""));
        const out = document.getElementById("tcImportResult");
        out.hidden = false;
        out.innerHTML = `
          <strong>Berhasil mengimpor ${res.fileName}</strong> (${res.mode})<br/>
          Arus Harian Terhitung: <strong>${res.totalKend.toLocaleString("id-ID")} kend/hari</strong> |
          Jam Puncak: <strong>${res.peakKend.toLocaleString("id-ID")} kend/jam</strong>
          ${res.peakRatioPct ? `(Rasio ${res.peakRatioPct}% terhadap baseline)` : ""}
          ${res.expanded3SessionEst ? `<br/>Estimasi Ekspansi 3 Sesi (&times;2,033): <strong>${res.expanded3SessionEst.toLocaleString("id-ID")} kend/hari</strong>` : ""}
        `;
        showToast(`Data Traffic Counting "${file.name}" diterapkan ke simulasi 3D & Mini Dashboard.`);
      } catch (err) {
        const out = document.getElementById("tcImportResult");
        out.hidden = false;
        out.innerHTML = `<strong style="color:var(--accent-red)">Gagal mengimpor berkas:</strong> ${err.message}`;
      }
    };
    reader.readAsText(file);
  }

  function setupEvents(wrap) {
    setupDialogClosedByFallback();

    document.getElementById("btnCompassNorth").addEventListener("click", resetNorthUp);
    document.getElementById("btnNavMode").addEventListener("click", () => {
      const next = CFG.navMode === "orbit" ? "pan" : "orbit";
      setNavMode(next);
      showToast(next === "pan" ? "Mode Geser Layar (Pan) aktif." : "Mode Putar 3D (Orbit) aktif.");
    });
    document.getElementById("btnZoomIn").addEventListener("click", () => zoomCamera(0.78));
    document.getElementById("btnZoomOut").addEventListener("click", () => zoomCamera(1.28));

    document.getElementById("btnThemeToggle").addEventListener("click", () => {
      const next = getActiveTheme() === "dark" ? "light" : "dark";
      CFG.lightingManualOverride = true;
      applyTheme(next, true);
      showToast(next === "dark" ? "Mode Gelap (Dark Neumorphism + PJU Malam) aktif." : "Mode Terang (Light Neumorphism + Siang Cerah) aktif.");
    });

    const ws = document.getElementById("mainWorkspace");
    const btnL = document.getElementById("btnToggleLeft");
    const btnR = document.getElementById("btnToggleRight");
    const triggerResize = () => {
      setTimeout(() => {
        const w = wrap.clientWidth, h = wrap.clientHeight;
        if (w > 10 && h > 10) { camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
      }, 280);
    };
    btnL?.addEventListener("click", () => { const col = ws.classList.toggle("left-collapsed"); btnL.innerHTML = col ? "&#9654;" : "&#9664;"; triggerResize(); });
    btnR?.addEventListener("click", () => { const col = ws.classList.toggle("right-collapsed"); btnR.innerHTML = col ? "&#9664;" : "&#9654;"; triggerResize(); });

    document.getElementById("scenarioSelect").addEventListener("change", (e) => applyScenarioSettings(e.target.value, { autoFly: true }));
    document.getElementById("btnScZoomMain")?.addEventListener("click", () => {
      const g = buildScenarioGuide(CFG.scenario);
      if (g?.defaultCam) flyCameraTo(g.defaultCam.pos, g.defaultCam.tgt, 760);
    });
    document.getElementById("btnScToggleCollapse")?.addEventListener("click", (e) => {
      const card = document.getElementById("scenarioSpotlightCard");
      const collapsed = card.classList.toggle("collapsed");
      e.target.innerHTML = collapsed ? "+" : "&minus;";
      e.target.setAttribute("aria-expanded", collapsed ? "false" : "true");
    });

    const hcEl = document.getElementById("hotspotHovercard");
    hcEl?.addEventListener("pointerenter", () => clearTimeout(hovercardHideTimer));
    hcEl?.addEventListener("pointerleave", () => hideHotspotHovercard(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideHotspotHovercard(true); });
    renderer.domElement.addEventListener("pointerdown", cancelCamAnim);
    renderer.domElement.addEventListener("wheel", cancelCamAnim, { passive: true });

    document.getElementById("lightSelect").addEventListener("change", (e) => {
      CFG.lighting = e.target.value;
      CFG.lightingManualOverride = true;
      window.SIM3D.World.applySceneLighting(CFG.lighting, scene, lights, worldRefs);
      renderer.shadowMap.needsUpdate = true;
      showToast(`Pencahayaan 3D dikunci manual: ${e.target.options[e.target.selectedIndex]?.text || CFG.lighting}.`);
    });
    document.getElementById("yearSelect").addEventListener("change", (e) => {
      CFG.year = e.target.value;
      applyTimeContext({ reseed: true, announce: true });
    });
    document.getElementById("periodSelect").addEventListener("change", (e) => {
      CFG.period = e.target.value;
      if (CFG.period === "cycle24") CFG.lightingManualOverride = false;
      applyTimeContext({ reseed: true, announce: true });
    });
    document.getElementById("speedSelect").addEventListener("change", (e) => (CFG.speedMul = parseFloat(e.target.value)));

    document.getElementById("btnPlayPause").addEventListener("click", (e) => {
      CFG.playing = !CFG.playing;
      e.target.textContent = CFG.playing ? "Jeda" : "Mulai";
    });
    document.getElementById("btnReset").addEventListener("click", () => {
      applyTimeContext({ reseed: true, announce: false });
      showToast(`Simulasi diatur ulang untuk Tahun ${CFG.year} (${document.getElementById("periodSelect")?.selectedOptions?.[0]?.text || CFG.period}).`);
    });

    document.querySelectorAll(".btn-cam").forEach((btn) => btn.addEventListener("click", () => setCameraPreset(btn.dataset.cam, true)));

    document.getElementById("chkApill").addEventListener("change", (e) => { CFG.apillEnabled = e.target.checked; updatePhaseBreakdown(); });
    document.getElementById("rngCycle").addEventListener("input", (e) => { CFG.cycleLen = parseInt(e.target.value, 10); document.getElementById("lblCycle").textContent = `${CFG.cycleLen} det`; updatePhaseBreakdown(); });
    document.getElementById("rngGreenMain").addEventListener("input", (e) => { CFG.greenMain = parseInt(e.target.value, 10); document.getElementById("lblGreenMain").textContent = `${CFG.greenMain} det`; updatePhaseBreakdown(); });
    document.getElementById("rngOffset").addEventListener("input", (e) => { CFG.offsetSec = parseInt(e.target.value, 10); document.getElementById("lblOffset").textContent = `${CFG.offsetSec} det`; });
    document.getElementById("rngVolScale").addEventListener("input", (e) => {
      CFG.volScale = parseFloat(e.target.value);
      document.getElementById("lblVolScale").textContent = `${CFG.volScale.toFixed(2).replace(".", ",")}x`;
      applyTimeContext({ reseed: false, announce: false });
    });
    document.getElementById("rngFriction").addEventListener("input", (e) => { CFG.frictionPct = parseInt(e.target.value, 10); document.getElementById("lblFriction").textContent = `${CFG.frictionPct}%`; });

    document.getElementById("chkSatellite").addEventListener("change", (e) => {
      CFG.showSatellite = e.target.checked;
      window.SIM3D.World.setSatelliteVisible(worldRefs, CFG.showSatellite);
    });
    document.getElementById("chkAutoZoomScenario")?.addEventListener("change", (e) => (CFG.autoZoomScenario = e.target.checked));
    document.getElementById("chkScenarioHotspots")?.addEventListener("change", (e) => {
      CFG.showScenarioHotspots = e.target.checked;
      updateHotspotPins();
    });
    document.getElementById("chkLabelsMain").addEventListener("change", (e) => (CFG.showLabelsMain = e.target.checked));
    document.getElementById("chkLabelsDetail").addEventListener("change", (e) => (CFG.showLabelsDetail = e.target.checked));
    document.getElementById("chkBuildings").addEventListener("change", (e) => {
      CFG.showBuildings = e.target.checked;
      if (worldRefs.osmBuildingsMesh) worldRefs.osmBuildingsMesh.visible = CFG.showBuildings;
      renderer.shadowMap.needsUpdate = true;
    });
    document.getElementById("chkHeatmap").addEventListener("change", (e) => {
      CFG.showHeatmap = e.target.checked;
      worldRefs.heatmapGroup.visible = CFG.showHeatmap;
    });

    document.querySelectorAll(".mini-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        CFG.ssotMiniTab = tab.dataset.ssotNode;
        document.querySelectorAll(".mini-tab").forEach((t) => {
          const on = t === tab;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderSSOTBox();
      });
    });

    document.getElementById("btnExportCsv").addEventListener("click", () => {
      const cols = ["t", "active", "throughput", "speed", "delay", "qKsu", "qRs", "los"];
      const lines = [cols.join(","), ...telemetryHistory.map((r) => cols.map((c) => r[c]).join(","))];
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" }));
      a.download = `telemetri_tole_iskandar_${CFG.scenario}_${CFG.year}.csv`;
      a.click();
    });

    document.getElementById("btnSnapshot").addEventListener("click", () => {
      renderer.render(scene, camera);
      const a = document.createElement("a");
      a.href = renderer.domElement.toDataURL("image/png");
      a.download = `sim3d_tole_iskandar_${CFG.scenario}_${CFG.year}.png`;
      a.click();
    });

    const dataDlg = document.getElementById("dataSyncDialog");
    document.getElementById("btnDataSync").addEventListener("click", () => {
      refreshDataStatusUI();
      window.SIM3D.Glossary?.decorate?.(dataDlg);
      dataDlg.showModal();
    });
    document.getElementById("chkAutoPoll").addEventListener("change", (e) => window.SIM3D.SSOT.setAutoPoll(e.target.checked));
    document.getElementById("btnReloadSsot").addEventListener("click", async () => {
      const res = await window.SIM3D.SSOT.checkAndReload(true);
      showToast(res.error ? `Gagal memuat ulang SSOT: ${res.error}` : `Data SSOT dimuat ulang (hash ${res.hash || "terbaru"}).`);
    });
    document.getElementById("btnResetBaseline").addEventListener("click", () => {
      window.SIM3D.SSOT.resetToBaseline();
      document.getElementById("tcImportResult").hidden = true;
      showToast("Data dikembalikan ke Baseline SSOT 2026-2046.");
    });

    const dz = document.getElementById("tcDropzone");
    const fileInput = document.getElementById("tcFileInput");
    dz.addEventListener("click", () => fileInput.click());
    dz.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => { e.preventDefault(); dz.classList.remove("dragover"); if (e.dataTransfer?.files?.[0]) handleUploadedFile(e.dataTransfer.files[0]); });
    fileInput.addEventListener("change", () => { if (fileInput.files?.[0]) handleUploadedFile(fileInput.files[0]); fileInput.value = ""; });

    document.getElementById("btnDownloadSampleTc").addEventListener("click", () => {
      const csv = window.SIM3D.SSOT.generateSampleTrafficCountingCsv();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      a.download = "template_counts_15min_tole_iskandar.csv";
      a.click();
    });

    document.getElementById("btnVissimExport").addEventListener("click", () => window.SIM3D.VissimExporter.openDialog(CFG));
    document.getElementById("btnDownloadVissimZip").addEventListener("click", () => {
      const res = window.SIM3D.VissimExporter.exportZipPackage(CFG);
      showToast(`Paket PTV VISSIM (${res.fileCount} berkas) berhasil diunduh: ${res.zipName}`);
    });
    document.getElementById("btnDownloadInpxOnly").addEventListener("click", () => {
      const fn = window.SIM3D.VissimExporter.exportInpxOnly(CFG);
      showToast(`Berkas jaringan XML PTV VISSIM diunduh: ${fn}`);
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap WebGL + Simulation Loop
     ------------------------------------------------------------------------ */
  async function init() {
    try {
      await window.SIM3D.SSOT.loadInitial();
    } catch (err) {
      console.error("SSOT initial load error:", err);
      showToast("Peringatan: Gagal memuat ssot_sim_data.json.");
    }

    const canvas = document.getElementById("simCanvas");
    const wrap = canvas.parentElement;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(wrap.clientWidth, wrap.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(44, wrap.clientWidth / wrap.clientHeight, 1, 2000);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 24;
    controls.maxDistance = 680;
    controls.screenSpacePanning = false;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.28);
    const hemiLight = new THREE.HemisphereLight(0xe8f4fd, 0x5b7060, 0.6);
    const sunLight = new THREE.DirectionalLight(0xfffaf0, 0.94);
    sunLight.position.set(170, 250, 130);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -460;
    sunLight.shadow.camera.right = 460;
    sunLight.shadow.camera.top = 460;
    sunLight.shadow.camera.bottom = -460;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 960;
    scene.add(ambientLight, hemiLight, sunLight);
    lights = { ambientLight, hemiLight, sunLight };

    worldRefs = window.SIM3D.World.buildWorld(scene, window.SIM3D.SSOT.geometry);
    engine = window.SIM3D.Engine.createEngine(worldRefs.vehicleGroup, worldRefs);

    worldRefs.heatmapGroup.visible = CFG.showHeatmap;
    window.SIM3D.World.setSatelliteVisible(worldRefs, CFG.showSatellite);
    applyScenarioSettings(CFG.scenario);
    applyTheme(getActiveTheme(), true);
    setNavMode("orbit");
    setCameraPreset("iso");
    renderer.shadowMap.needsUpdate = true;

    window.SIM3D.Dashboard.init();
    window.SIM3D.TooltipsTour.init();
    setupEvents(wrap);

    window.SIM3D.SSOT.subscribe((_bundle, reason) => {
      refreshDataStatusUI();
      if (reason === "auto-update") showToast("Pembaruan otomatis Excel SSOT terdeteksi dan diterapkan!");
    });
    refreshDataStatusUI();

    window.addEventListener("resize", () => {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      if (w > 10 && h > 10) { camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
    });

    window.SIM3D.App = {
      getConfig: () => CFG,
      getEngine: () => engine,
      getWorldRefs: () => worldRefs,
      setCameraPreset,
      flyCameraTo,
      focusHotspot,
      hideScenarioOverlays,
      getActiveHotspots: () => activeHotspots,
      setCustomCamera: (pos, tgt) => {
        cancelCamAnim();
        camera.position.set(pos[0], pos[1], pos[2]);
        controls.target.set(tgt[0], tgt[1], tgt[2]);
        controls.update();
      },
      applyScenarioSettings,
      applyTimeContext,
      renderOnce: (stats) => {
        updateSignalVisuals();
        if (stats) { lastHudUpdate = -1; updateTelemetryUI(stats); }
        controls.update();
        updateCompassNeedle();
        renderer.render(scene, camera);
        update2DLabels();
        updateHotspotPins();
      },
    };

    const initStats = engine.reseedForContext(CFG, worldRefs, 17.0, 56);
    updateTimeContextBadges();
    updateSignalVisuals();
    if (initStats) { lastHudUpdate = -1; updateTelemetryUI(initStats); }

    let lastTime = performance.now();
    let fpsFrames = 0;
    let fpsTimer = lastTime;

    function animate(now) {
      requestAnimationFrame(animate);
      if (CFG.freezeRender) return;
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (CFG.playing) {
        const dt = rawDt * CFG.speedMul;
        const subSteps = Math.max(1, Math.ceil(dt / 0.05));
        let stats;
        for (let s = 0; s < subSteps; s++) stats = engine.step(dt / subSteps, CFG, worldRefs);
        updateSignalVisuals();
        if (stats) updateTelemetryUI(stats);
      } else {
        updateSignalVisuals();
      }

      stepCameraAnim(now);
      controls.update();
      updateCompassNeedle();
      renderer.render(scene, camera);
      update2DLabels();
      updateHotspotPins();

      fpsFrames++;
      if (now - fpsTimer >= 600) {
        const fps = Math.round((fpsFrames * 1000) / (now - fpsTimer));
        const fpsEl = document.getElementById("lblFps");
        if (fpsEl) fpsEl.textContent = `${fps} FPS`;
        fpsFrames = 0;
        fpsTimer = now;
      }
    }
    requestAnimationFrame(animate);
  }

  window.addEventListener("DOMContentLoaded", init);
})();
