/* ==========================================================================
   js/app.js
   Koordinator Utama WebApp Mikrosimulasi Lalu Lintas 3D Koridor Simpang Ganda
   Menghubungkan SSOT Live Store, 3D World, Simulation Engine, Neumorphism Light/Dark,
   Mini Dashboard Drawer, Tooltip (i), Guided Tour, dan Ekspor PTV VISSIM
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
    showLabels: true,
    showBuildings: true,
    showHeatmap: false,
    camPreset: "iso",
    ssotMiniTab: "rs",
  };

  let renderer, scene, camera, controls, lights, worldRefs, engine;
  let telemetryHistory = [];
  let lastHudUpdate = 0;
  let toastTimer = null;

  function showToast(msg, durationMs = 3400) {
    const el = document.getElementById("toastBanner");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, durationMs);
  }

  /* ------------------------------------------------------------------------
     Theme Management (Default Light Mode Neumorphism + Sync 3D Sky & Lighting)
     ------------------------------------------------------------------------ */
  function getActiveTheme() {
    return document.querySelector('meta[name="color-scheme"]')?.content === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, syncSceneLighting = true) {
    const normalized = theme === "dark" ? "dark" : "light";
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = normalized;
    try {
      localStorage.setItem("sim3d-color-scheme", normalized);
    } catch (e) {
      // Ignore storage restrictions
    }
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
     Phase Readout & 3D Signal Visual Updates
     ------------------------------------------------------------------------ */
  function updatePhaseBreakdown() {
    const p = window.SIM3D.Engine.computePhaseDurations(CFG.cycleLen, CFG.greenMain);
    const el = document.getElementById("phaseBreakdown");
    if (el) {
      el.textContent = CFG.apillEnabled
        ? `Siklus ${p.cycleLen}d: Mayor ${p.gMain}d | Minor ${p.gMinor}d | Pejalan Kaki ${p.pedProtect}d`
        : "Mode Tak Bersinyal (Priority / Gap Acceptance)";
    }
  }

  function updateSignalVisuals() {
    const showSig = CFG.apillEnabled;
    worldRefs.signalGroup.visible = showSig;
    const pedBadge = document.getElementById("pedPhaseBadge");

    if (!showSig) {
      document.getElementById("dotKsuMain").style.background = "#f59e0b";
      document.getElementById("lblSigKsu").textContent = "TAK BERSINYAL";
      document.getElementById("dotRsMain").style.background = "#f59e0b";
      document.getElementById("lblSigRs").textContent = "TAK BERSINYAL";
      if (pedBadge) pedBadge.hidden = true;
      return;
    }

    const applyBulb = (bulbs, st) => {
      const map = { RED: 0, AMBER: 1, GREEN: 2 };
      const activeIdx = map[st];
      const onCols = [0xff2a2a, 0xffb800, 0x22ff66];
      const offCols = [0x3b0a0a, 0x3b2a00, 0x063b17];
      bulbs.forEach((b, i) => b.material.color.setHex(i === activeIdx ? onCols[i] : offCols[i]));
    };

    const kMain = engine.getSignalState(CFG, "ksu", "main");
    const kMin = engine.getSignalState(CFG, "ksu", "minor");
    const rMain = engine.getSignalState(CFG, "rs", "main");
    const rMin = engine.getSignalState(CFG, "rs", "minor");

    applyBulb(worldRefs.signalBulbs.ksuMain, kMain.state);
    applyBulb(worldRefs.signalBulbs.ksuMinor, kMin.state);
    applyBulb(worldRefs.signalBulbs.rsMain, rMain.state);
    applyBulb(worldRefs.signalBulbs.rsMinor, rMin.state);

    const anyPed = kMain.pedActive || rMain.pedActive;
    worldRefs.pedSignalMats.forEach((pm) => pm.color.setHex(anyPed ? 0x22ff66 : 0xef4444));
    if (pedBadge) pedBadge.hidden = !anyPed;

    const colCss = { GREEN: "#10b981", AMBER: "#f59e0b", RED: "#ef4444" };
    const txtId = { GREEN: "HIJAU", AMBER: "KUNING", RED: "MERAH" };
    document.getElementById("dotKsuMain").style.background = colCss[kMain.state];
    document.getElementById("lblSigKsu").textContent = `${txtId[kMain.state]} (${kMain.rem}d)`;
    document.getElementById("dotRsMain").style.background = colCss[rMain.state];
    document.getElementById("lblSigRs").textContent = `${txtId[rMain.state]} (${rMain.rem}d)`;
  }

  /* ------------------------------------------------------------------------
     Telemetry UI, Theme-Aware Live Chart & Right-Panel SSOT Benchmark
     ------------------------------------------------------------------------ */
  function updateTelemetryUI(stats) {
    if (engine.state.simTime - lastHudUpdate < 0.32) return;
    lastHudUpdate = engine.state.simTime;

    const sec = Math.floor(engine.state.simTime);
    const hh = String(Math.floor(sec / 3600)).padStart(2, "0");
    const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    document.getElementById("lblSimTime").textContent = `${hh}:${mm}:${ss}`;

    const demand = window.SIM3D.SSOT.getEffectiveDemandRate(CFG.year, CFG.period, CFG.volScale);
    const thrHr =
      engine.state.simTime > 8
        ? Math.round((engine.state.throughputCount / engine.state.simTime) * 3600)
        : Math.round(demand * 0.86);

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
    const okLos = los === "A" || los === "B" || los === "C";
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
      t: sec,
      active: stats.active,
      throughput: thrHr,
      speed: Number(stats.avgSpeedKmh.toFixed(2)),
      delay: Number(stats.avgDelayS.toFixed(2)),
      qKsu: Math.round(stats.ksuQueueM),
      qRs: Math.round(stats.rsQueueM),
      los,
    });
    if (telemetryHistory.length > 140) telemetryHistory.shift();
    drawLiveChart();
  }

  function drawLiveChart() {
    const cvs = document.getElementById("liveChart");
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    const W = cvs.width;
    const H = cvs.height;
    const isDark = getActiveTheme() === "dark";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = isDark ? "#101724" : "#dde5ef";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isDark ? "rgba(148,163,184,0.16)" : "rgba(51,78,104,0.14)";
    ctx.lineWidth = 1;
    for (let y = 22; y < H; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const hist = telemetryHistory.slice(-55);
    if (hist.length >= 2) {
      // Speed curve (teal) 0..50 km/h
      ctx.strokeStyle = isDark ? "#2dd4bf" : "#0d9488";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      hist.forEach((p, idx) => {
        const x = (idx / (hist.length - 1)) * (W - 10) + 5;
        const y = H - 8 - Math.min(1, p.speed / 50) * (H - 24);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Max queue curve (amber) 0..260 m
      ctx.strokeStyle = isDark ? "#fbbf24" : "#d97706";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      hist.forEach((p, idx) => {
        const x = (idx / (hist.length - 1)) * (W - 10) + 5;
        const y = H - 8 - Math.min(1, Math.max(p.qKsu, p.qRs) / 260) * (H - 24);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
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

    const alt2Ek = ssot.ekonomi?.[1];
    const mcaAlt2 = ssot.mca_totals?.alt2;

    if (CFG.ssotMiniTab === "ruas") {
      const ruasRows = (ssot.kinerja_ruas_2026 || [])
        .map((r) => `<tr><td>${r.segmen.replace("Jl. ", "")}</td><td>${r.vc_ratio.toFixed(3).replace(".", ",")}</td><td><strong>${r.los}</strong></td></tr>`)
        .join("");
      box.innerHTML = `
        <table>
          <thead><tr><th>Segmen Ruas (2026)</th><th>V/C</th><th>LOS</th></tr></thead>
          <tbody>${ruasRows}</tbody>
        </table>
        <div class="ssot-highlight-pill">
          Seluruh 6 ruas LOS A–C (V/C &le; 0,521) &rarr; bottleneck murni di simpang.
        </div>`;
      return;
    }

    const srcArr = CFG.ssotMiniTab === "ksu" ? ssot.proyeksi_ksu : ssot.proyeksi;
    const rows = (srcArr || [])
      .map((p, idx) => {
        const tag = idx === 0 ? "Alt 0" : idx === 1 ? "Alt 1" : idx === 2 ? "Alt 2*" : "Alt 3";
        const hl = idx === 2 ? ' style="font-weight:800;color:var(--accent-green)"' : "";
        return `<tr${hl}><td>${tag}</td><td>${p.dj_2026.toFixed(2).replace(".", ",")}</td><td>${p.dj_2041.toFixed(2).replace(".", ",")}</td><td>${p.los_2026}/${p.los_2041}</td></tr>`;
      })
      .join("");

    box.innerHTML = `
      <table>
        <thead><tr><th>Skenario</th><th>DJ 26</th><th>DJ 41</th><th>LOS</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${
        alt2Ek
          ? `<div class="ssot-highlight-pill">
              Alt 2*: BCR ${alt2Ek.bcr.toFixed(2).replace(".", ",")} | IRR ${alt2Ek.irr_pct.toFixed(1).replace(".", ",")}% | NPV Rp${(alt2Ek.npv / 1e9).toFixed(2).replace(".", ",")} M | MCA ${mcaAlt2 ? mcaAlt2.toFixed(2).replace(".", ",") : "4,51"}
            </div>`
          : ""
      }`;
  }

  function refreshDataStatusUI() {
    const store = window.SIM3D.SSOT.state;
    const ssot = window.SIM3D.SSOT.ssot;
    const meta = window.SIM3D.SSOT.meta;
    if (!ssot) return;

    // Update 5-class composition legend dynamically
    const comp = window.SIM3D.SSOT.getComposition();
    const fmtPct = (v) => `${(v * 100).toFixed(1).replace(".", ",")}%`;
    document.getElementById("legSm").textContent = fmtPct(comp.sm);
    document.getElementById("legMp").textContent = fmtPct(comp.mp);
    document.getElementById("legAu").textContent = fmtPct(comp.au);
    document.getElementById("legKb").textContent = fmtPct(comp.kb);
    document.getElementById("legBus").textContent = fmtPct(comp.bus);

    // Update top viewport data status badge
    const badgeTxt = document.getElementById("dataStatusText");
    const syncDot = document.getElementById("headerSyncDot");
    const statusDot = document.getElementById("statusPillDot");
    if (badgeTxt) {
      const srcShort = store.isCustomOverride
        ? store.customLabel
        : `Basis Data: Estimasi Sekunder Tervalidasi (2026)`;
      badgeTxt.textContent = `${srcShort} | Puncak: ${ssot.totals_24h.peak_kend.toLocaleString("id-ID")} kend/j | Jarak: 261,99 m`;
    }
    if (syncDot) syncDot.classList.toggle("custom", store.isCustomOverride);
    if (statusDot) statusDot.style.background = store.isCustomOverride ? "var(--accent-amber)" : "var(--accent-green)";

    // Update Data Sync modal metadata
    document.getElementById("syncSourceLabel").textContent = store.isCustomOverride
      ? store.customLabel
      : meta.source_label || ssot.status_sumber || "SSOT Baseline 2026";
    document.getElementById("syncVersionHash").textContent = meta.version_hash || "-";
    document.getElementById("syncTimestamp").textContent = meta.exported_at_iso
      ? meta.exported_at_iso.replace("T", " ").slice(0, 19)
      : "-";
    document.getElementById("syncPeakFlow").textContent = `${ssot.totals_24h.peak_kend.toLocaleString("id-ID")} kend/jam (${ssot.totals_24h.total_kend.toLocaleString("id-ID")}/hr)`;
    document.getElementById("btnResetBaseline").hidden = !store.isCustomOverride;

    renderSSOTBox();
    window.SIM3D.Dashboard.refresh();
  }

  /* ------------------------------------------------------------------------
     2D Projected Landmark Labels
     ------------------------------------------------------------------------ */
  function update2DLabels() {
    const layer = document.getElementById("labelLayer");
    if (!CFG.showLabels) {
      layer.style.display = "none";
      return;
    }
    layer.style.display = "block";
    const anchors = worldRefs.labelAnchors;
    if (layer.childElementCount !== anchors.length) {
      layer.innerHTML = "";
      anchors.forEach((la) => {
        const div = document.createElement("div");
        div.className = "scene-label";
        div.textContent = la.text;
        layer.appendChild(div);
      });
    }
    const w = layer.clientWidth;
    const h = layer.clientHeight;
    anchors.forEach((la, idx) => {
      const p = la.pos.clone().project(camera);
      const el = layer.children[idx];
      if (p.z > 1 || p.x < -1.04 || p.x > 1.04 || p.y < -1.04 || p.y > 1.04) {
        el.style.display = "none";
      } else {
        el.style.display = "block";
        el.style.left = `${(p.x * 0.5 + 0.5) * w}px`;
        el.style.top = `${(-p.y * 0.5 + 0.5) * h}px`;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Scenario & Camera Presets
     ------------------------------------------------------------------------ */
  function applyScenarioSettings(sc) {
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
  }

  function setCameraPreset(preset) {
    CFG.camPreset = preset;
    engine.state.followVehicle = null;
    document.querySelectorAll(".btn-cam").forEach((b) => b.classList.toggle("active", b.dataset.cam === preset));

    if (preset === "iso") {
      camera.position.set(0, 170, 290);
      controls.target.set(0, 0, 0);
    } else if (preset === "top") {
      camera.position.set(0, 385, 1);
      controls.target.set(0, 0, 0);
    } else if (preset === "ksu") {
      camera.position.set(-168, 52, 86);
      controls.target.set(-130, 0, -14);
    } else if (preset === "yogya") {
      camera.position.set(-48, 42, 82);
      controls.target.set(-28, 0, -4);
    } else if (preset === "rs") {
      camera.position.set(168, 52, 92);
      controls.target.set(130, 0, 14);
    } else if (preset === "follow") {
      if (engine.state.vehicles.length > 0) {
        const prefer = engine.state.vehicles.filter((v) => v.type === "au" || v.type === "bus" || v.type === "mp");
        const pool = prefer.length ? prefer : engine.state.vehicles;
        engine.state.followVehicle = pool[Math.floor(Math.random() * pool.length)];
      }
    }
    controls.update();
  }

  /* ------------------------------------------------------------------------
     Event Wiring (Controls, Modals, Data Sync, Traffic Counting, VISSIM)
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
      dlg.addEventListener("pointerup", (e) => {
        if (downOut && outside(e, dlg)) dlg.close();
      });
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

    // Theme toggle
    document.getElementById("btnThemeToggle").addEventListener("click", () => {
      const next = getActiveTheme() === "dark" ? "light" : "dark";
      applyTheme(next, true);
      showToast(next === "dark" ? "Mode Gelap (Dark Neumorphism + PJU Malam) aktif." : "Mode Terang (Light Neumorphism + Siang Cerah) aktif.");
    });

    // Panel collapse toggles
    const ws = document.getElementById("mainWorkspace");
    const btnL = document.getElementById("btnToggleLeft");
    const btnR = document.getElementById("btnToggleRight");
    const triggerResize = () => {
      setTimeout(() => {
        const w = wrap.clientWidth;
        const h = wrap.clientHeight;
        if (w > 10 && h > 10) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }, 280);
    };
    btnL?.addEventListener("click", () => {
      const col = ws.classList.toggle("left-collapsed");
      btnL.innerHTML = col ? "&#9654;" : "&#9664;";
      triggerResize();
    });
    btnR?.addEventListener("click", () => {
      const col = ws.classList.toggle("right-collapsed");
      btnR.innerHTML = col ? "&#9664;" : "&#9654;";
      triggerResize();
    });

    // Core simulation selects & buttons
    document.getElementById("scenarioSelect").addEventListener("change", (e) => applyScenarioSettings(e.target.value));
    document.getElementById("yearSelect").addEventListener("change", (e) => {
      CFG.year = e.target.value;
    });
    document.getElementById("periodSelect").addEventListener("change", (e) => {
      CFG.period = e.target.value;
    });
    document.getElementById("speedSelect").addEventListener("change", (e) => {
      CFG.speedMul = parseFloat(e.target.value);
    });
    document.getElementById("lightSelect").addEventListener("change", (e) => {
      CFG.lighting = e.target.value;
      window.SIM3D.World.applySceneLighting(CFG.lighting, scene, lights, worldRefs);
    });

    document.getElementById("btnPlayPause").addEventListener("click", (e) => {
      CFG.playing = !CFG.playing;
      e.target.textContent = CFG.playing ? "Jeda" : "Mulai";
    });
    document.getElementById("btnReset").addEventListener("click", () => {
      engine.reset();
      telemetryHistory = [];
      lastHudUpdate = 0;
      showToast("Simulasi diatur ulang ke t = 00:00:00.");
    });

    document.querySelectorAll(".btn-cam").forEach((btn) => {
      btn.addEventListener("click", () => setCameraPreset(btn.dataset.cam));
    });

    // APILL & Demand Sliders
    document.getElementById("chkApill").addEventListener("change", (e) => {
      CFG.apillEnabled = e.target.checked;
      updatePhaseBreakdown();
    });
    document.getElementById("rngCycle").addEventListener("input", (e) => {
      CFG.cycleLen = parseInt(e.target.value, 10);
      document.getElementById("lblCycle").textContent = `${CFG.cycleLen} det`;
      updatePhaseBreakdown();
    });
    document.getElementById("rngGreenMain").addEventListener("input", (e) => {
      CFG.greenMain = parseInt(e.target.value, 10);
      document.getElementById("lblGreenMain").textContent = `${CFG.greenMain} det`;
      updatePhaseBreakdown();
    });
    document.getElementById("rngOffset").addEventListener("input", (e) => {
      CFG.offsetSec = parseInt(e.target.value, 10);
      document.getElementById("lblOffset").textContent = `${CFG.offsetSec} det`;
    });
    document.getElementById("rngVolScale").addEventListener("input", (e) => {
      CFG.volScale = parseFloat(e.target.value);
      document.getElementById("lblVolScale").textContent = `${CFG.volScale.toFixed(2).replace(".", ",")}x`;
    });
    document.getElementById("rngFriction").addEventListener("input", (e) => {
      CFG.frictionPct = parseInt(e.target.value, 10);
      document.getElementById("lblFriction").textContent = `${CFG.frictionPct}%`;
    });

    document.getElementById("chkLabels").addEventListener("change", (e) => (CFG.showLabels = e.target.checked));
    document.getElementById("chkBuildings").addEventListener("change", (e) => {
      CFG.showBuildings = e.target.checked;
      if (worldRefs.osmBuildingsMesh) worldRefs.osmBuildingsMesh.visible = CFG.showBuildings;
    });
    document.getElementById("chkHeatmap").addEventListener("change", (e) => {
      CFG.showHeatmap = e.target.checked;
      worldRefs.heatmapGroup.visible = CFG.showHeatmap;
    });

    // Right-panel SSOT mini-tabs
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

    // Telemetry CSV & 3D PNG Snapshot
    document.getElementById("btnExportCsv").addEventListener("click", () => {
      const cols = ["t", "active", "throughput", "speed", "delay", "qKsu", "qRs", "los"];
      const lines = [cols.join(","), ...telemetryHistory.map((r) => cols.map((c) => r[c]).join(","))];
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `telemetri_simulasi_${CFG.scenario}_${CFG.year}.csv`;
      a.click();
    });

    document.getElementById("btnSnapshot").addEventListener("click", () => {
      renderer.render(scene, camera);
      const a = document.createElement("a");
      a.href = renderer.domElement.toDataURL("image/png");
      a.download = `sim3d_${CFG.scenario}_${CFG.year}.png`;
      a.click();
    });

    // Data Sync & Traffic Counting Modal (2F)
    const dataDlg = document.getElementById("dataSyncDialog");
    document.getElementById("btnDataSync").addEventListener("click", () => {
      refreshDataStatusUI();
      dataDlg.showModal();
    });
    document.getElementById("chkAutoPoll").addEventListener("change", (e) => {
      window.SIM3D.SSOT.setAutoPoll(e.target.checked);
    });
    document.getElementById("btnReloadSsot").addEventListener("click", async () => {
      const res = await window.SIM3D.SSOT.checkAndReload(true);
      if (res.error) showToast(`Gagal memuat ulang SSOT: ${res.error}`);
      else showToast(`Data SSOT dimuat ulang (versi ${res.hash || "terbaru"}).`);
    });
    document.getElementById("btnResetBaseline").addEventListener("click", () => {
      window.SIM3D.SSOT.resetToBaseline();
      document.getElementById("tcImportResult").hidden = true;
      showToast("Data dikembalikan ke Baseline SSOT 2026.");
    });

    const dz = document.getElementById("tcDropzone");
    const fileInput = document.getElementById("tcFileInput");
    dz.addEventListener("click", () => fileInput.click());
    dz.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
      }
    });
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("dragover");
    });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
      if (e.dataTransfer?.files?.[0]) handleUploadedFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener("change", () => {
      if (fileInput.files?.[0]) handleUploadedFile(fileInput.files[0]);
      fileInput.value = "";
    });

    document.getElementById("btnDownloadSampleTc").addEventListener("click", () => {
      const csv = window.SIM3D.SSOT.generateSampleTrafficCountingCsv();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "template_counts_15min_tole_iskandar.csv";
      a.click();
    });

    // PTV VISSIM Export Modal (2I)
    document.getElementById("btnVissimExport").addEventListener("click", () => {
      window.SIM3D.VissimExporter.openDialog(CFG);
    });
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
     Bootstrap Application
     ------------------------------------------------------------------------ */
  async function init() {
    // 1. Load SSOT + 3D Geometry from static JSON (100% GitHub Pages compatible)
    try {
      await window.SIM3D.SSOT.loadInitial();
    } catch (err) {
      console.error("SSOT initial load error:", err);
      showToast("Peringatan: Gagal memuat ssot_sim_data.json.");
    }

    // 2. Setup Three.js WebGL Renderer & Scene
    const canvas = document.getElementById("simCanvas");
    const wrap = canvas.parentElement;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(wrap.clientWidth, wrap.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Graceful WebGL context loss & CanvasTexture recovery
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    canvas.addEventListener("webglcontextrestored", () => {
      scene?.traverse((obj) => {
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((m) => {
          if (m.map) m.map.needsUpdate = true;
          m.needsUpdate = true;
        });
      });
    });

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, wrap.clientWidth / wrap.clientHeight, 1, 1600);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.minDistance = 22;
    controls.maxDistance = 540;

    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.45);
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x64748b, 0.85);
    const sunLight = new THREE.DirectionalLight(0xfffdf2, 1.25);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.left = -280;
    sunLight.shadow.camera.right = 280;
    sunLight.shadow.camera.top = 180;
    sunLight.shadow.camera.bottom = -180;
    scene.add(ambientLight, hemiLight, sunLight);
    lights = { ambientLight, hemiLight, sunLight };

    // 3. Build 3D World & Simulation Engine
    worldRefs = window.SIM3D.World.buildWorld(scene, window.SIM3D.SSOT.geometry);
    engine = window.SIM3D.Engine.createEngine(worldRefs.vehicleGroup);

    // 4. Initialize UI Modules
    window.SIM3D.Dashboard.init();
    applyScenarioSettings("alt2");
    applyTheme(getActiveTheme(), true);
    setCameraPreset("iso");
    worldRefs.heatmapGroup.visible = false;
    refreshDataStatusUI();
    setupEvents(wrap);

    // Subscribe to live SSOT updates / Traffic Counting imports
    window.SIM3D.SSOT.subscribe((_bundle, reason) => {
      refreshDataStatusUI();
      if (reason === "auto-update") {
        showToast("Pembaruan data SSOT terbaru terdeteksi dan langsung diterapkan!");
      }
    });

    // Expose safe test/debug handle
    window.SIM3D.App = {
      getConfig: () => ({ ...CFG }),
      applyTheme,
      setCameraPreset,
      applyScenarioSettings,
      getEngineState: () => engine.state,
    };

    // 5. Pre-warm corridor traffic (70s) so 3D view is lively right at load
    for (let i = 0; i < 700; i++) engine.step(0.1, CFG, worldRefs);
    updateSignalVisuals();
    updateTelemetryUI(engine.step(0.05, CFG, worldRefs));

    // 6. Initialize Tooltips & Guided Tour (always shown on normal access)
    window.SIM3D.TooltipsTour.init();

    // 7. Resize listener
    window.addEventListener("resize", () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w > 10 && h > 10) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });

    // 8. Main Animation Loop with FPS Meter
    let prevT = performance.now();
    let fpsFrames = 0;
    let fpsLast = prevT;
    const fpsEl = document.getElementById("lblFps");

    function animate(now) {
      requestAnimationFrame(animate);
      const rawDt = Math.min(0.05, (now - prevT) / 1000.0);
      prevT = now;

      fpsFrames++;
      if (now - fpsLast >= 1000) {
        if (fpsEl) fpsEl.textContent = `${Math.round((fpsFrames * 1000) / (now - fpsLast))} FPS`;
        fpsFrames = 0;
        fpsLast = now;
      }

      if (CFG.playing) {
        const steps = Math.max(1, Math.round(CFG.speedMul));
        const stepDt = (rawDt * CFG.speedMul) / steps;
        let stats;
        for (let i = 0; i < steps; i++) stats = engine.step(stepDt, CFG, worldRefs);
        updateSignalVisuals();
        updateTelemetryUI(stats);
      }

      if (engine.state.followVehicle && engine.state.followVehicle.mesh) {
        const vp = engine.state.followVehicle.mesh.position;
        controls.target.lerp(vp, 0.14);
        camera.position.lerp(new THREE.Vector3(vp.x - 16, vp.y + 10, vp.z + 20), 0.08);
      }

      controls.update();
      update2DLabels();
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  }

  window.addEventListener("DOMContentLoaded", init);
})();
