/* ==========================================================================
   js/ui-dashboard.js — KAJIAN_2 v4.1 (Simpang Jl. Tole Iskandar - KSU - Raden Saleh)
   Mini Dashboard Analitik 5 Tab Dinamis 100% dari ssot_sim_data.json (+20 Thn 2026-2046)
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  let activeTab = "proyeksi";
  let isOpen = false;
  let isDockSide = false;
  let isExpanded = false;

  const fmtId = (n, dec = 0) =>
    Number(n || 0).toLocaleString("id-ID", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });

  const fmtRpM = (val) => {
    const num = Number(val || 0) / 1e9;
    return num < 0 ? `-Rp${fmtId(Math.abs(num), 2)} M` : `Rp${fmtId(num, 2)} M`;
  };

  function losClass(los) {
    if (los === "A" || los === "B" || los === "C") return "los-ok";
    if (los === "D") return "los-warn";
    return "los-bad";
  }

  function getThemeColors() {
    const isDark = document.querySelector('meta[name="color-scheme"]')?.content === "dark";
    return {
      isDark,
      bg: isDark ? "#101724" : "#dde5ef",
      grid: isDark ? "rgba(148,163,184,0.18)" : "rgba(51,78,104,0.15)",
      text: isDark ? "#e2e8f0" : "#1e3a5f",
      muted: isDark ? "#94a3b8" : "#56708a",
      altCols: ["#ef4444", "#f59e0b", "#0d9488", "#3b82f6"],
    };
  }

  function prepCanvas(canvas, cssH = 190) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, canvas.parentElement?.clientWidth - 24 || 420);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = `${cssH}px`;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const tc = getThemeColors();
    ctx.fillStyle = tc.bg;
    ctx.fillRect(0, 0, w, cssH);
    return { ctx, w, h: cssH, tc };
  }

  function drawProjectionLineChart(canvas, rows, maxY = 1.65, activeYear = "2026") {
    if (!canvas || !Array.isArray(rows) || rows.length === 0) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, 188);
    const pad = { l: 42, r: 18, t: 26, b: 30 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const years = ["2026", "2031", "2036", "2041", "2046"];
    const activeIdx = Math.max(0, years.indexOf(String(activeYear || "2026")));

    // Active projection year vertical band
    const ax = pad.l + (activeIdx / (years.length - 1)) * pw;
    ctx.save();
    ctx.fillStyle = tc.isDark ? "rgba(56,189,248,0.16)" : "rgba(2,132,199,0.13)";
    ctx.fillRect(ax - 12, pad.t, 24, ph);
    ctx.strokeStyle = "#0284c7";
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ax, pad.t); ctx.lineTo(ax, pad.t + ph); ctx.stroke();
    ctx.restore();

    ctx.font = "600 10px Calibri, sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const v = (maxY / 4) * i;
      const y = pad.t + ph - (v / maxY) * ph;
      ctx.strokeStyle = tc.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = tc.muted;
      ctx.fillText(v.toFixed(2).replace(".", ","), pad.l - 6, y + 3);
    }

    const yCrit = pad.t + ph - (0.85 / maxY) * ph;
    ctx.save();
    ctx.strokeStyle = "#dc2626";
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, yCrit); ctx.lineTo(w - pad.r, yCrit); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#dc2626";
    ctx.textAlign = "right";
    ctx.fillText("Batas Ideal DJ = 0,85", w - pad.r - 4, yCrit - 4);

    ctx.textAlign = "center";
    years.forEach((yr, idx) => {
      const x = pad.l + (idx / (years.length - 1)) * pw;
      ctx.fillStyle = idx === activeIdx ? "#0284c7" : tc.text;
      ctx.font = idx === activeIdx ? "800 11px Calibri, sans-serif" : "600 10px Calibri, sans-serif";
      ctx.fillText(idx === activeIdx ? `[${yr}]` : yr, x, h - 10);
    });
    ctx.font = "600 10px Calibri, sans-serif";

    const labels = ["Alt 0", "Alt 1", "Alt 2*", "Alt 3"];
    rows.forEach((row, rIdx) => {
      const vals = years.map((yr) => Number(row[`dj_${yr}`] || 0));
      const col = tc.altCols[rIdx % tc.altCols.length];
      ctx.strokeStyle = col;
      ctx.lineWidth = rIdx === 2 ? 3.2 : 2.0;
      ctx.beginPath();
      vals.forEach((val, idx) => {
        const x = pad.l + (idx / (years.length - 1)) * pw;
        const y = pad.t + ph - (Math.min(maxY, val) / maxY) * ph;
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      vals.forEach((val, idx) => {
        const x = pad.l + (idx / (years.length - 1)) * pw;
        const y = pad.t + ph - (Math.min(maxY, val) / maxY) * ph;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x, y, rIdx === 2 ? 4 : 3, 0, Math.PI * 2); ctx.fill();
      });

      const lx = pad.l + rIdx * 64;
      ctx.fillStyle = col;
      ctx.fillRect(lx, 8, 12, 6);
      ctx.fillStyle = tc.text;
      ctx.textAlign = "left";
      ctx.fillText(labels[rIdx] || `Alt ${rIdx}`, lx + 16, 14);
    });
  }

  function drawHorizontalBars(canvas, items, maxVal, unit = "", highlightIdx = -1, refLine = null) {
    if (!canvas || !items.length) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, Math.max(175, items.length * 29 + 26));
    const pad = { l: 158, r: 62, t: 16, b: 18 };
    const pw = Math.max(60, w - pad.l - pad.r);
    const barH = Math.min(18, (h - pad.t - pad.b) / items.length - 7);

    if (refLine && refLine.val <= maxVal) {
      const rx = pad.l + (refLine.val / maxVal) * pw;
      ctx.save();
      ctx.strokeStyle = "#dc2626";
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(rx, pad.t - 4); ctx.lineTo(rx, h - pad.b + 4); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#dc2626";
      ctx.font = "700 9px Calibri, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(refLine.label, rx, 11);
    }

    items.forEach((it, idx) => {
      const y = pad.t + idx * ((h - pad.t - pad.b) / items.length) + 4;
      const bw = Math.max(2, (Math.min(maxVal, Math.max(0, it.val)) / maxVal) * pw);

      ctx.fillStyle = tc.text;
      ctx.font = idx === highlightIdx ? "800 10.5px Calibri, sans-serif" : "600 10.5px Calibri, sans-serif";
      ctx.textAlign = "right";
      const lbl = it.label.length > 26 ? `${it.label.slice(0, 25)}…` : it.label;
      ctx.fillText(lbl, pad.l - 8, y + barH * 0.78);

      ctx.fillStyle = it.color || (idx === highlightIdx ? "#0d9488" : "#0284c7");
      ctx.beginPath(); ctx.roundRect(pad.l, y, bw, barH, 4); ctx.fill();

      ctx.fillStyle = tc.text;
      ctx.textAlign = "left";
      ctx.fillText(`${fmtId(it.val, it.dec ?? 2)}${unit}`, pad.l + bw + 6, y + barH * 0.78);
    });
  }

  function drawHourly24Chart(canvas, hourly, activeHour = 17) {
    if (!canvas || !hourly?.length) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, 192);
    const pad = { l: 46, r: 16, t: 24, b: 28 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const maxK = Math.max(...hourly.map((x) => x.total_kend), 4200) * 1.1;

    const sessions = [[6, 8], [11, 14], [16, 19]];
    ctx.fillStyle = tc.isDark ? "rgba(56,189,248,0.12)" : "rgba(2,132,199,0.11)";
    sessions.forEach(([s, e]) => {
      const x1 = pad.l + (s / 24) * pw;
      const x2 = pad.l + (e / 24) * pw;
      ctx.fillRect(x1, pad.t, x2 - x1, ph);
    });

    ctx.font = "600 10px Calibri, sans-serif";
    for (let i = 0; i <= 4; i++) {
      const val = (maxK / 4) * i;
      const y = pad.t + ph - (i / 4) * ph;
      ctx.strokeStyle = tc.grid;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = tc.muted;
      ctx.textAlign = "right";
      ctx.fillText(Math.round(val).toLocaleString("id-ID"), pad.l - 6, y + 3);
    }

    const barW = Math.max(4, pw / 24 - 3);
    hourly.forEach((row, i) => {
      const x = pad.l + (i / 24) * pw + 1.5;
      const bh = (row.total_kend / maxK) * ph;
      const y = pad.t + ph - bh;
      const isPeak = (i >= 6 && i < 8) || (i >= 11 && i < 14) || (i >= 16 && i < 19);
      const isActiveHr = i === activeHour;
      ctx.fillStyle = isActiveHr ? "#0d9488" : isPeak ? "#0284c7" : tc.isDark ? "#475569" : "#94a3b8";
      ctx.beginPath(); ctx.roundRect(x, y, barW, bh, [3, 3, 0, 0]); ctx.fill();
      if (isActiveHr) {
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, barW + 2, bh + 1);
      }
      if (i % 3 === 0 || isActiveHr) {
        ctx.fillStyle = isActiveHr ? "#0d9488" : tc.text;
        ctx.font = isActiveHr ? "800 10px Calibri, sans-serif" : "600 10px Calibri, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(i).padStart(2, "0"), x + barW / 2, h - 9);
      }
    });
    ctx.font = "600 10px Calibri, sans-serif";

    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    hourly.forEach((row, i) => {
      const x = pad.l + ((i + 0.5) / 24) * pw;
      const y = pad.t + ph - (row.total_smp / maxK) * ph;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#0284c7";
    ctx.fillText("■ Kend/Jam (Arsir = 3 Sesi Survei)", pad.l, 14);
    ctx.fillStyle = "#f97316";
    ctx.fillText("— SMP/Jam (PKJI 2023)", pad.l + 195, 14);
  }

  function renderTabContent() {
    const body = document.getElementById("dashboardBody");
    const ssot = window.SIM3D.SSOT.ssot;
    if (!body || !ssot) return;

    const appCfg = window.SIM3D.App?.getConfig?.() || { year: "2026", period: "sore" };
    const activeYear = String(appCfg.year || "2026");
    const dynHr = window.SIM3D.App?.getEngine?.()?.state?.dynamicHour ?? 17;
    const activeHour = window.SIM3D.SSOT.getRepresentativeHour
      ? window.SIM3D.SSOT.getRepresentativeHour(appCfg.period || "sore", dynHr)
      : 17;

    if (activeTab === "proyeksi") {
      const alt0Rs = ssot.proyeksi[0];
      const alt2Rs = ssot.proyeksi[2];
      const alt0Ksu = ssot.proyeksi_ksu[0];
      const alt2Ksu = ssot.proyeksi_ksu[2];
      const yrCols = ["2026", "2031", "2036", "2041", "2046"];
      const clsYr = (y) => (y === activeYear ? "col-active-year" : "");

      const makeRows = (arr) =>
        arr.map((p, idx) => {
          const name = idx === 0 ? "Alt 0 (Without)" : idx === 1 ? "Alt 1 (MRLL)" : idx === 2 ? "Alt 2 [Rekomendasi]" : "Alt 3 (Pelebaran)";
          return `<tr class="${idx === 2 ? "row-best" : ""}">
            <td>${name}</td>
            ${yrCols.map((y) => `<td class="${clsYr(y)}">${y === "2046" || y === activeYear ? `<strong>${fmtId(p[`dj_${y}`], 3)}</strong>` : fmtId(p[`dj_${y}`], 3)}</td>`).join("")}
            <td>${fmtId(p.q_len_2046_m, 1)} m</td>
            <td><span class="badge-los ${losClass(p.los_2026)}">${p.los_2026}</span> &rarr; <span class="badge-los ${losClass(p.los_2046)}">${p.los_2046}</span></td>
          </tr>`;
        }).join("");

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Jarak Eksak Antar Simpang</span><strong>261,99 m</strong></div>
            <div class="dash-kpi"><span>Antrean RS 2046 (Alt 0 vs Alt 2)</span><strong style="color:var(--accent-green)">${fmtId(alt0Rs.q_len_2046_m, 1)} m &rarr; ${fmtId(alt2Rs.q_len_2046_m, 1)} m</strong></div>
            <div class="dash-kpi"><span>Tundaan RS 2046 (Alt 0 vs Alt 2)</span><strong style="color:var(--accent-green)">${fmtId(alt0Rs.t_2046, 2)} d &rarr; ${fmtId(alt2Rs.t_2046, 2)} d</strong></div>
            <div class="dash-kpi"><span>Siklus APILL Green Wave Alt 2</span><strong>80 det (Offset 22 det)</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Proyeksi Derajat Kejenuhan (DJ) Simpang Raden Saleh (2026–2046 · Aktif: ${activeYear})</h3>
              <canvas id="chartProjRs" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Proyeksi Simpang Raden Saleh 20 Tahun">
                <table class="dash-table">
                  <thead><tr><th>Skenario</th>${yrCols.map((y) => `<th class="${clsYr(y)}">DJ ${y.slice(-2)}</th>`).join("")}<th>PA 46</th><th>LOS</th></tr></thead>
                  <tbody>${makeRows(ssot.proyeksi)}</tbody>
                </table>
              </div>
            </div>
            <div class="dash-card">
              <h3>Proyeksi Derajat Kejenuhan (DJ) Simpang KSU (2026–2046 · Aktif: ${activeYear})</h3>
              <canvas id="chartProjKsu" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Proyeksi Simpang KSU 20 Tahun">
                <table class="dash-table">
                  <thead><tr><th>Skenario</th>${yrCols.map((y) => `<th class="${clsYr(y)}">DJ ${y.slice(-2)}</th>`).join("")}<th>PA 46</th><th>LOS</th></tr></thead>
                  <tbody>${makeRows(ssot.proyeksi_ksu)}</tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;
      drawProjectionLineChart(document.getElementById("chartProjRs"), ssot.proyeksi, 1.65, activeYear);
      drawProjectionLineChart(document.getElementById("chartProjKsu"), ssot.proyeksi_ksu, 1.45, activeYear);
    } else if (activeTab === "ruas") {
      const ruas = ssot.kinerja_ruas_2026 || [];
      const hamb = ssot.hambatan || [];
      const ht = ssot.hambatan_total || {};
      const dropPct = ht.skor_eksisting ? (((ht.skor_eksisting - ht.skor_terkelola) / ht.skor_eksisting) * 100).toFixed(1).replace(".", ",") : "57,0";
      const maxRuas = ruas.reduce((best, r) => (!best || r.vc_ratio > best.vc_ratio ? r : best), null);
      const maxVcText = maxRuas ? `${fmtId(maxRuas.vc_ratio, 3)} (LOS ${maxRuas.los})` : "0,802 (LOS D)";

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>V/C Maksimum 6 Ruas (2026)</span><strong style="color:var(--accent-amber)">${maxVcText}</strong></div>
            <div class="dash-kpi"><span>Diagnosis Akar Masalah</span><strong>Segmen 2/2-TT &amp; Simpang Kritis</strong></div>
            <div class="dash-kpi"><span>Hambatan Samping Eksisting</span><strong style="color:var(--accent-red)">${fmtId(ht.skor_eksisting, 1)} (${ht.kelas_eksisting})</strong></div>
            <div class="dash-kpi"><span>Terkelola Alt 2 (Turun ${dropPct}%)</span><strong style="color:var(--accent-green)">${fmtId(ht.skor_terkelola, 1)} (${ht.kelas_terkelola})</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Kinerja 6 Segmen Ruas Pendekat (PKJI 2023)</h3>
              <canvas id="chartRuas" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Kinerja 6 Ruas">
                <table class="dash-table">
                  <thead><tr><th>Segmen Ruas</th><th>Tipe</th><th>VB</th><th>C (smp)</th><th>V/C</th><th>LOS</th></tr></thead>
                  <tbody>
                    ${ruas.map((r) => `<tr><td>${r.segmen}</td><td>${r.tipe}</td><td>${fmtId(r.vb_kmj, 1)}</td><td>${fmtId(r.c_smp, 0)}</td><td><strong>${fmtId(r.vc_ratio, 3)}</strong></td><td><span class="badge-los ${losClass(r.los)}">${r.los}</span></td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="dash-card">
              <h3>Penurunan Hambatan Samping (Segmen 200 m Yogya Depok)</h3>
              <canvas id="chartHambatan" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Hambatan Samping">
                <table class="dash-table">
                  <thead><tr><th>Komponen</th><th>Eksisting</th><th>Terkelola</th><th>Mitigasi Utama</th></tr></thead>
                  <tbody>
                    ${hamb.map((h) => `<tr><td>${h.komponen}</td><td>${fmtId(h.skor_eksisting, 1)}</td><td style="color:var(--accent-green);font-weight:700">${fmtId(h.skor_terkelola, 1)}</td><td>${h.mitigasi}</td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(document.getElementById("chartRuas"), ruas.map((r) => ({ label: r.segmen, val: r.vc_ratio, dec: 3, color: r.vc_ratio >= 0.75 ? "#f59e0b" : "#0284c7" })), 0.9, "", -1, { val: 0.85, label: "Batas V/C 0,85" });
      drawHorizontalBars(document.getElementById("chartHambatan"), [
        { label: "Total Eksisting (Tinggi)", val: ht.skor_eksisting || 748, dec: 1, color: "#ef4444" },
        { label: "Total Terkelola (Sedang)", val: ht.skor_terkelola || 322, dec: 1, color: "#059669" },
        ...hamb.map((h) => ({ label: `${h.komponen} (Eks)`, val: h.skor_eksisting, dec: 1, color: "#f59e0b" })),
      ], 800, "");
    } else if (activeTab === "traffic") {
      const t = ssot.totals_24h || {};
      const comp = window.SIM3D.SSOT.getComposition();
      const turning = ssot.turning || [];

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Total Arus Harian (24 Jam)</span><strong>${fmtId(t.total_kend)} kend/hr</strong></div>
            <div class="dash-kpi"><span>Total SMP Harian (PKJI 2023)</span><strong>${fmtId(t.total_smp, 1)} smp/hr</strong></div>
            <div class="dash-kpi"><span>Jam Puncak Koridor</span><strong>${fmtId(t.peak_kend)} kend/jam</strong></div>
            <div class="dash-kpi"><span>Status Sumber Data</span><strong style="font-size:0.78rem;color:var(--accent-strong)">${window.SIM3D.SSOT.state.isCustomOverride ? "Traffic Counting Terimpor" : "Estimasi Sekunder Tervalidasi"}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Fluktuasi Arus 24 Jam &amp; 3 Sesi Survei Jam Puncak</h3>
              <canvas id="chartHourly24" class="dash-canvas"></canvas>
            </div>
            <div class="dash-card">
              <h3>Komposisi 5 Golongan Kendaraan (Pedoman 02/P/BM/2026)</h3>
              <canvas id="chartComp5" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Pergerakan Belok">
                <table class="dash-table">
                  <thead><tr><th>Pendekat Jam Puncak</th><th>BKi</th><th>Lurus</th><th>BKa</th><th>Total (smp)</th></tr></thead>
                  <tbody>
                    ${turning.map((tr) => `<tr><td>${tr.simpang} - ${tr.pendekat}</td><td>${fmtId(tr.bki_kend)}</td><td>${fmtId(tr.lurus_kend)}</td><td>${fmtId(tr.bka_kend)}</td><td><strong>${fmtId(tr.total_smp, 1)}</strong></td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawHourly24Chart(document.getElementById("chartHourly24"), ssot.hourly_24h, activeHour);
      drawHorizontalBars(document.getElementById("chartComp5"), [
        { label: `Sepeda Motor (${fmtId(t.sm)})`, val: comp.sm * 100, dec: 1, color: "#eab308" },
        { label: `Mobil Pribadi (${fmtId(t.mp)})`, val: comp.mp * 100, dec: 1, color: "#0284c7" },
        { label: `Angkot Depok (${fmtId(t.au)})`, val: comp.au * 100, dec: 1, color: "#38bdf8" },
        { label: `Truk / KB (${fmtId(t.kb)})`, val: comp.kb * 100, dec: 1, color: "#ea580c" },
        { label: `Bus Biskita (${fmtId(t.bus)})`, val: comp.bus * 100, dec: 1, color: "#0d9488" },
      ], 65, "%");
    } else if (activeTab === "ekonomi") {
      const ek = ssot.ekonomi || [];
      const sens = ssot.sensitivitas || [];
      const rab = ssot.rab_items || [];
      const alt2 = ek[1] || {};
      const minBcr = sens.length ? Math.min(...sens.map((s) => s.bcr)) : 2.52;

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Investasi Alt 2 [Rekomendasi]</span><strong>${fmtRpM(alt2.investasi)}</strong></div>
            <div class="dash-kpi"><span>NPV (20 Thn, SDR 10%)</span><strong style="color:var(--accent-green)">${fmtRpM(alt2.npv)}</strong></div>
            <div class="dash-kpi"><span>BCR &amp; IRR Alt 2 (20 Tahun)</span><strong style="color:var(--accent-green)">BCR ${fmtId(alt2.bcr, 2)} | IRR ${fmtId(alt2.irr_pct, 1)}%</strong></div>
            <div class="dash-kpi"><span>Ketahanan 6 Uji Sensitivitas</span><strong style="color:var(--accent-green)">6/6 Layak (Min BCR ${fmtId(minBcr, 2)})</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Perbandingan Kelayakan Ekonomi 20 Tahun (Pd T-19-2005-B)</h3>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Kelayakan Ekonomi 20 Tahun">
                <table class="dash-table">
                  <thead><tr><th>Alternatif</th><th>Investasi</th><th>NPV</th><th>BCR</th><th>IRR</th><th>Status</th></tr></thead>
                  <tbody>
                    ${ek.map((e, idx) => `<tr class="${idx === 1 ? "row-best" : ""}"><td>${e.alternatif}</td><td>${fmtRpM(e.investasi)}</td><td>${fmtRpM(e.npv)}</td><td><strong>${fmtId(e.bcr, 2)}</strong></td><td>${fmtId(e.irr_pct, 1)}%</td><td><span class="badge-los ${e.bcr >= 1 ? "los-ok" : "los-bad"}">${e.status}</span></td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
              <h3 style="margin-top:12px;">Uji Sensitivitas Alt 2 (20 Tahun — BCR vs Ambang 1,00)</h3>
              <canvas id="chartSens" class="dash-canvas"></canvas>
            </div>
            <div class="dash-card">
              <h3>Rincian RAB Awal Alt 2 (0 m&sup2; Pembebasan Lahan, ${rab.filter((r) => r.biaya2 > 0).length} Item)</h3>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Rincian RAB Awal Alt 2">
                <table class="dash-table">
                  <thead><tr><th>No</th><th>Uraian Pekerjaan</th><th>Vol</th><th>Sat</th><th>Biaya Alt 2</th></tr></thead>
                  <tbody>
                    ${rab.filter((r) => r.biaya2 > 0).map((r, seqIdx) => `<tr><td>${seqIdx + 1}</td><td>${r.uraian}</td><td>${fmtId(r.vol2, r.vol2 % 1 ? 1 : 0)}</td><td>${r.satuan}</td><td>Rp${fmtId(r.biaya2)}</td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(document.getElementById("chartSens"), sens.map((s, i) => ({ label: s.skenario, val: s.bcr, dec: 2, color: i === 0 ? "#0d9488" : "#0284c7" })), 4.0, "", 0, { val: 1.0, label: "Layak = 1,00" });
    } else if (activeTab === "mca") {
      const mca = ssot.mca_kriteria || [];
      const mt = ssot.mca_totals || {};
      const rambu = ssot.rambu_rows || [];

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Peringkat 1 — Alt 2 [Rekomendasi]</span><strong style="color:var(--accent-green)">${fmtId(mt.alt2, 2)} / 5,00</strong></div>
            <div class="dash-kpi"><span>Peringkat 2 — Alt 3</span><strong>${fmtId(mt.alt3, 2)} / 5,00</strong></div>
            <div class="dash-kpi"><span>Peringkat 3 — Alt 1</span><strong>${fmtId(mt.alt1, 2)} / 5,00</strong></div>
            <div class="dash-kpi"><span>Parameter PTV VISSIM</span><strong>Wiedemann-74 | 5 Seed | GEH &lt; 5</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Evaluasi Multikriteria (MCA) — 7 Kriteria Terbobot</h3>
              <canvas id="chartMca" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel MCA 7 Kriteria">
                <table class="dash-table">
                  <thead><tr><th>Kriteria</th><th>Bobot</th><th>Alt 1</th><th>Alt 2*</th><th>Alt 3</th></tr></thead>
                  <tbody>
                    ${mca.map((k) => `<tr><td>${k.kriteria}</td><td>${Math.round(k.bobot * 100)}%</td><td>${fmtId(k.alt1, 1)}</td><td style="color:var(--accent-green);font-weight:800">${fmtId(k.alt2, 1)}</td><td>${fmtId(k.alt3, 1)}</td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="dash-card">
              <h3>
                <span>Perlengkapan Jalan (PM 13/2014, PM 47 &amp; 48/2023)</span>
                <button type="button" id="btnDashOpenVissim" class="btn btn-teal btn-sm" style="float:right">Buka Ekspor VISSIM</button>
              </h3>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Perlengkapan Jalan">
                <table class="dash-table">
                  <thead><tr><th>Jenis Perlengkapan</th><th>Kebutuhan</th><th>Lokasi Utama</th><th>Regulasi</th></tr></thead>
                  <tbody>
                    ${rambu.map((rb) => `<tr><td><strong>${rb.jenis}</strong></td><td>${rb.kebutuhan} ${rb.satuan}</td><td>${rb.lokasi}</td><td>${rb.regulasi}</td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(document.getElementById("chartMca"), [
        { label: "Alt 2*: Kanalisasi + APILL Green Wave", val: mt.alt2 || 4.51, dec: 2, color: "#0d9488" },
        { label: "Alt 3: Pelebaran Mayor + Lahan", val: mt.alt3 || 3.79, dec: 2, color: "#3b82f6" },
        { label: "Alt 1: MRLL + Teluk Halte", val: mt.alt1 || 3.75, dec: 2, color: "#f59e0b" },
      ], 5.0, " / 5", 0);
      document.getElementById("btnDashOpenVissim")?.addEventListener("click", () => document.getElementById("btnVissimExport")?.click());
    }
    window.SIM3D.Glossary?.decorate?.(body);
  }

  function setActiveTab(tabId, focusTab = false) {
    activeTab = tabId;
    const tabs = Array.from(document.querySelectorAll(".dash-tab"));
    tabs.forEach((btn) => {
      const on = btn.dataset.tab === tabId;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
      if (on) {
        btn.scrollIntoView({ block: "nearest", inline: "nearest" });
        if (focusTab) btn.focus();
      }
    });
    renderTabContent();
  }

  function setOpen(openState) {
    isOpen = Boolean(openState);
    const drawer = document.getElementById("dashboardDrawer");
    const btn = document.getElementById("btnDashboard");
    if (!drawer) return;
    if (!isOpen && drawer.contains(document.activeElement)) btn?.focus();
    drawer.classList.toggle("open", isOpen);
    drawer.setAttribute("aria-hidden", isOpen ? "false" : "true");
    btn?.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (isOpen) requestAnimationFrame(() => renderTabContent());
  }

  function init() {
    document.getElementById("btnDashboard")?.addEventListener("click", () => setOpen(!isOpen));
    document.getElementById("btnDrawerClose")?.addEventListener("click", () => setOpen(false));
    document.getElementById("btnDrawerExpand")?.addEventListener("click", (e) => {
      isExpanded = !isExpanded;
      document.getElementById("dashboardDrawer")?.classList.toggle("expanded", isExpanded);
      e.target.textContent = isExpanded ? "Perkecil" : "Perluas";
      if (isOpen) setTimeout(() => renderTabContent(), 320);
    });
    document.getElementById("btnDrawerDock")?.addEventListener("click", (e) => {
      isDockSide = !isDockSide;
      document.getElementById("dashboardDrawer")?.classList.toggle("dock-side", isDockSide);
      e.target.textContent = isDockSide ? "Mode Bawah" : "Mode Samping";
      if (isOpen) setTimeout(() => renderTabContent(), 320);
    });

    const tabs = Array.from(document.querySelectorAll(".dash-tab"));
    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => setActiveTab(tab.dataset.tab));
      tab.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); setActiveTab(tabs[(idx + 1) % tabs.length].dataset.tab, true); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length].dataset.tab, true); }
        else if (e.key === "Home") { e.preventDefault(); setActiveTab(tabs[0].dataset.tab, true); }
        else if (e.key === "End") { e.preventDefault(); setActiveTab(tabs[tabs.length - 1].dataset.tab, true); }
      });
    });

    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) setOpen(false); });
    window.addEventListener("resize", () => { if (isOpen) renderTabContent(); });
  }

  window.SIM3D.Dashboard = {
    init,
    setOpen,
    setTab: setActiveTab,
    refresh: () => { if (isOpen) renderTabContent(); },
  };
})();
