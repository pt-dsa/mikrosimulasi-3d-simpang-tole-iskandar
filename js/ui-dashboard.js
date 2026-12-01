/* ==========================================================================
   js/ui-dashboard.js
   Mini Dashboard Analitik Terintegrasi (2G) — Drawer Geser Beranimasi
   Menampilkan Proyeksi 2026-2041 (RS & KSU), 6 Ruas, Arus 24 Jam, Ekonomi & MCA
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

  const fmtRpM = (val) => `Rp${fmtId((val || 0) / 1e9, 2)} M`;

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

  /* ------------------------------------------------------------------------
     Canvas Chart Helpers (Sharp HiDPI, Zero External Library Dependency)
     ------------------------------------------------------------------------ */
  function prepCanvas(canvas, cssH = 195) {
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

  function drawProjectionLineChart(canvas, rows, titleMaxY = 1.45) {
    if (!canvas || !Array.isArray(rows) || rows.length === 0) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, 185);
    const pad = { l: 42, r: 18, t: 26, b: 30 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const years = ["2026", "2031", "2036", "2041"];

    // Grid & Y labels
    ctx.font = "600 10px Calibri, sans-serif";
    ctx.textAlign = "right";
    for (let v = 0; v <= 1.4; v += 0.35) {
      const y = pad.t + ph - (v / titleMaxY) * ph;
      ctx.strokeStyle = tc.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = tc.muted;
      ctx.fillText(v.toFixed(2).replace(".", ","), pad.l - 6, y + 3);
    }

    // Critical threshold DJ = 0.85
    const yCrit = pad.t + ph - (0.85 / titleMaxY) * ph;
    ctx.save();
    ctx.strokeStyle = "#dc2626";
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.l, yCrit);
    ctx.lineTo(w - pad.r, yCrit);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#dc2626";
    ctx.textAlign = "right";
    ctx.fillText("Batas Ideal DJ = 0,85", w - pad.r - 4, yCrit - 4);

    // X Labels
    ctx.textAlign = "center";
    ctx.fillStyle = tc.text;
    years.forEach((yr, idx) => {
      const x = pad.l + (idx / (years.length - 1)) * pw;
      ctx.fillText(yr, x, h - 10);
    });

    // Lines per alternative
    const labels = ["Alt 0", "Alt 1", "Alt 2*", "Alt 3"];
    rows.forEach((row, rIdx) => {
      const vals = [row.dj_2026, row.dj_2031, row.dj_2036, row.dj_2041];
      const col = tc.altCols[rIdx % tc.altCols.length];
      ctx.strokeStyle = col;
      ctx.lineWidth = rIdx === 2 ? 3.2 : 2.0;
      ctx.beginPath();
      vals.forEach((val, idx) => {
        const x = pad.l + (idx / 3) * pw;
        const y = pad.t + ph - Math.min(titleMaxY, val) / titleMaxY * ph;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      vals.forEach((val, idx) => {
        const x = pad.l + (idx / 3) * pw;
        const y = pad.t + ph - Math.min(titleMaxY, val) / titleMaxY * ph;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, rIdx === 2 ? 4 : 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Legend at top
      const lx = pad.l + rIdx * 66;
      ctx.fillStyle = col;
      ctx.fillRect(lx, 8, 12, 6);
      ctx.fillStyle = tc.text;
      ctx.textAlign = "left";
      ctx.fillText(labels[rIdx], lx + 16, 14);
    });
  }

  function drawHorizontalBars(canvas, items, maxVal, unit = "", highlightIdx = -1, refLine = null) {
    if (!canvas || !items.length) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, Math.max(175, items.length * 29 + 26));
    const pad = { l: 155, r: 58, t: 16, b: 18 };
    const pw = Math.max(60, w - pad.l - pad.r);
    const barH = Math.min(18, (h - pad.t - pad.b) / items.length - 7);

    if (refLine && refLine.val <= maxVal) {
      const rx = pad.l + (refLine.val / maxVal) * pw;
      ctx.save();
      ctx.strokeStyle = "#dc2626";
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(rx, pad.t - 4);
      ctx.lineTo(rx, h - pad.b + 4);
      ctx.stroke();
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
      ctx.beginPath();
      ctx.roundRect(pad.l, y, bw, barH, 4);
      ctx.fill();

      ctx.fillStyle = tc.text;
      ctx.textAlign = "left";
      ctx.fillText(`${fmtId(it.val, it.dec ?? 2)}${unit}`, pad.l + bw + 6, y + barH * 0.78);
    });
  }

  function drawHourly24Chart(canvas, hourly) {
    if (!canvas || !hourly?.length) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, 195);
    const pad = { l: 46, r: 16, t: 24, b: 28 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const maxK = Math.max(...hourly.map((x) => x.total_kend), 4200) * 1.1;

    // Highlight 3 Peak Sessions (06-08, 11-14, 16-19)
    const sessions = [[6, 8], [11, 14], [16, 19]];
    ctx.fillStyle = tc.isDark ? "rgba(56,189,248,0.12)" : "rgba(2,132,199,0.11)";
    sessions.forEach(([s, e]) => {
      const x1 = pad.l + (s / 24) * pw;
      const x2 = pad.l + (e / 24) * pw;
      ctx.fillRect(x1, pad.t, x2 - x1, ph);
    });

    // Grid
    ctx.font = "600 10px Calibri, sans-serif";
    for (let i = 0; i <= 4; i++) {
      const val = (maxK / 4) * i;
      const y = pad.t + ph - (i / 4) * ph;
      ctx.strokeStyle = tc.grid;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = tc.muted;
      ctx.textAlign = "right";
      ctx.fillText(Math.round(val).toLocaleString("id-ID"), pad.l - 6, y + 3);
    }

    // Bars (kend/jam)
    const barW = Math.max(4, pw / 24 - 3);
    hourly.forEach((row, i) => {
      const x = pad.l + (i / 24) * pw + 1.5;
      const bh = (row.total_kend / maxK) * ph;
      const y = pad.t + ph - bh;
      const isPeak = (i >= 6 && i < 8) || (i >= 11 && i < 14) || (i >= 16 && i < 19);
      ctx.fillStyle = isPeak ? "#0284c7" : tc.isDark ? "#475569" : "#94a3b8";
      ctx.beginPath();
      ctx.roundRect(x, y, barW, bh, [3, 3, 0, 0]);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = tc.text;
        ctx.textAlign = "center";
        ctx.fillText(String(i).padStart(2, "0"), x + barW / 2, h - 9);
      }
    });

    // SMP Line
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    hourly.forEach((row, i) => {
      const x = pad.l + ((i + 0.5) / 24) * pw;
      const y = pad.t + ph - (row.total_smp / maxK) * ph;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#0284c7";
    ctx.fillText("■ Kend/Jam (Arsir = 3 Sesi Survei)", pad.l, 14);
    ctx.fillStyle = "#f97316";
    ctx.fillText("— SMP/Jam (PKJI 2023)", pad.l + 195, 14);
  }

  /* ------------------------------------------------------------------------
     Tab Renderers
     ------------------------------------------------------------------------ */
  function renderTabContent() {
    const body = document.getElementById("dashboardBody");
    const ssot = window.SIM3D.SSOT.ssot;
    if (!body || !ssot) return;

    if (activeTab === "proyeksi") {
      const alt0Rs = ssot.proyeksi[0];
      const alt2Rs = ssot.proyeksi[2];
      const alt0Ksu = ssot.proyeksi_ksu[0];
      const alt2Ksu = ssot.proyeksi_ksu[2];
      const gabAlt0 = (alt0Rs.q_len_2041_m + alt0Ksu.q_len_2041_m).toFixed(1).replace(".", ",");
      const gabAlt2 = (alt2Rs.q_len_2041_m + alt2Ksu.q_len_2041_m).toFixed(1).replace(".", ",");

      const makeRows = (arr) =>
        arr
          .map((p, idx) => {
            const name = idx === 0 ? "Alt 0 (Without)" : idx === 1 ? "Alt 1 (MRLL)" : idx === 2 ? "Alt 2 [TERPILIH]" : "Alt 3 (Pelebaran)";
            return `<tr class="${idx === 2 ? "row-best" : ""}">
              <td>${name}</td>
              <td>${fmtId(p.dj_2026, 3)}</td>
              <td>${fmtId(p.dj_2041, 3)}</td>
              <td>${fmtId(p.t_2026, 2)} / ${fmtId(p.t_2041, 2)} d</td>
              <td>${fmtId(p.q_len_2026_m, 1)} / ${fmtId(p.q_len_2041_m, 1)} m</td>
              <td><span class="badge-los ${losClass(p.los_2026)}">${p.los_2026}</span> &rarr; <span class="badge-los ${losClass(p.los_2041)}">${p.los_2041}</span></td>
            </tr>`;
          })
          .join("");

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Jarak Eksak Antar Simpang</span><strong>261,99 m</strong></div>
            <div class="dash-kpi"><span>Antrean Gabungan 2041 (Alt 0)</span><strong style="color:var(--accent-red)">${gabAlt0} m (Gridlock)</strong></div>
            <div class="dash-kpi"><span>Antrean Gabungan 2041 (Alt 2)</span><strong style="color:var(--accent-green)">${gabAlt2} m (Aman)</strong></div>
            <div class="dash-kpi"><span>Siklus APILL Green Wave Alt 2</span><strong>80 det (Offset 22 det)</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Proyeksi Derajat Kejenuhan (DJ) — Simpang Raden Saleh <button type="button" class="info-btn info-xs" data-tip-title="Proyeksi Simpang Raden Saleh" data-tip="Menunjukkan pertumbuhan DJ 2026-2041. Alt 0 menembus 1,298 (LOS E) pada 2041, sedangkan Alt 2 terjaga pada 0,901 (LOS C)." aria-label="Info Grafik Raden Saleh">i</button></h3>
              <canvas id="chartProjRs" class="dash-canvas"></canvas>
              <table class="dash-table" style="margin-top:8px;">
                <thead><tr><th>Skenario</th><th>DJ 26</th><th>DJ 41</th><th>Tundaan 26/41</th><th>Antrean 26/41</th><th>LOS</th></tr></thead>
                <tbody>${makeRows(ssot.proyeksi)}</tbody>
              </table>
            </div>
            <div class="dash-card">
              <h3>Proyeksi Derajat Kejenuhan (DJ) — Simpang KSU <button type="button" class="info-btn info-xs" data-tip-title="Proyeksi Simpang KSU" data-tip="Simpang KSU sebagai titik hulu gelombang hijau (offset 0d) terjaga pada LOS B hingga 2041 (DJ 0,775) pada skenario Alt 2." aria-label="Info Grafik KSU">i</button></h3>
              <canvas id="chartProjKsu" class="dash-canvas"></canvas>
              <table class="dash-table" style="margin-top:8px;">
                <thead><tr><th>Skenario</th><th>DJ 26</th><th>DJ 41</th><th>Tundaan 26/41</th><th>Antrean 26/41</th><th>LOS</th></tr></thead>
                <tbody>${makeRows(ssot.proyeksi_ksu)}</tbody>
              </table>
            </div>
          </div>
        </div>`;
      drawProjectionLineChart(document.getElementById("chartProjRs"), ssot.proyeksi);
      drawProjectionLineChart(document.getElementById("chartProjKsu"), ssot.proyeksi_ksu);
    } else if (activeTab === "ruas") {
      const ruas = ssot.kinerja_ruas_2026 || [];
      const hamb = ssot.hambatan || [];
      const ht = ssot.hambatan_total || {};
      const dropPct = ht.skor_eksisting ? (((ht.skor_eksisting - ht.skor_terkelola) / ht.skor_eksisting) * 100).toFixed(1).replace(".", ",") : "57,0";
      const maxRuas = ruas.reduce((best, r) => (!best || r.vc_ratio > best.vc_ratio ? r : best), null);
      const maxVcText = maxRuas ? `${fmtId(maxRuas.vc_ratio, 3)} (LOS ${maxRuas.los})` : "0,802 (LOS D)";
      const maxVcColor = maxRuas && maxRuas.vc_ratio >= 0.75 ? "var(--accent-amber, #D97706)" : "var(--accent-green)";

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>V/C Maksimum 6 Ruas (2026)</span><strong style="color:${maxVcColor}">${maxVcText}</strong></div>
            <div class="dash-kpi"><span>Diagnosis Akar Masalah</span><strong>Segmen 2/2-TT & Simpang Kritis</strong></div>
            <div class="dash-kpi"><span>Skor Hambatan Samping Eksisting</span><strong style="color:var(--accent-red)">${fmtId(ht.skor_eksisting, 1)} (${ht.kelas_eksisting})</strong></div>
            <div class="dash-kpi"><span>Setelah Penataan (Turun ${dropPct}%)</span><strong style="color:var(--accent-green)">${fmtId(ht.skor_terkelola, 1)} (${ht.kelas_terkelola})</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Kinerja 6 Segmen Ruas Pendekat (PKJI 2023)</h3>
              <canvas id="chartRuas" class="dash-canvas"></canvas>
              <table class="dash-table" style="margin-top:8px;">
                <thead><tr><th>Segmen Ruas</th><th>Tipe</th><th>VB</th><th>C (smp)</th><th>V/C</th><th>LOS</th></tr></thead>
                <tbody>
                  ${ruas
                    .map(
                      (r) => `<tr>
                    <td>${r.segmen}</td><td>${r.tipe}</td><td>${fmtId(r.vb_kmj, 1)}</td>
                    <td>${fmtId(r.c_smp, 0)}</td><td><strong>${fmtId(r.vc_ratio, 3)}</strong></td>
                    <td><span class="badge-los ${losClass(r.los)}">${r.los}</span></td>
                  </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
            <div class="dash-card">
              <h3>Penurunan Hambatan Samping (Segmen 200 m Yogya Depok)</h3>
              <canvas id="chartHambatan" class="dash-canvas"></canvas>
              <table class="dash-table" style="margin-top:8px;">
                <thead><tr><th>Komponen</th><th>Eksisting</th><th>Terkelola</th><th>Mitigasi Utama</th></tr></thead>
                <tbody>
                  ${hamb
                    .map(
                      (h) => `<tr>
                    <td>${h.komponen}</td><td>${fmtId(h.skor_eksisting, 1)}</td>
                    <td style="color:var(--accent-green);font-weight:700">${fmtId(h.skor_terkelola, 1)}</td>
                    <td>${h.mitigasi}</td>
                  </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(
        document.getElementById("chartRuas"),
        ruas.map((r) => ({ label: r.segmen, val: r.vc_ratio, dec: 3, color: r.vc_ratio > 0.45 ? "#0284c7" : "#0d9488" })),
        0.9,
        "",
        -1,
        { val: 0.85, label: "Batas V/C 0,85" }
      );
      drawHorizontalBars(
        document.getElementById("chartHambatan"),
        [
          { label: "Total Eksisting (Tinggi)", val: ht.skor_eksisting || 748, dec: 1, color: "#ef4444" },
          { label: "Total Terkelola (Sedang)", val: ht.skor_terkelola || 322, dec: 1, color: "#059669" },
          ...hamb.map((h) => ({ label: `${h.komponen} (Eks)`, val: h.skor_eksisting, dec: 1, color: "#f59e0b" })),
        ],
        800,
        ""
      );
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
              <table class="dash-table" style="margin-top:8px;">
                <thead><tr><th>Pendekat Jam Puncak</th><th>BKi</th><th>Lurus</th><th>BKa</th><th>Total (smp)</th></tr></thead>
                <tbody>
                  ${turning
                    .slice(0, 4)
                    .map(
                      (tr) => `<tr>
                    <td>${tr.simpang} - ${tr.pendekat}</td>
                    <td>${fmtId(tr.bki_kend)}</td><td>${fmtId(tr.lurus_kend)}</td><td>${fmtId(tr.bka_kend)}</td>
                    <td><strong>${fmtId(tr.total_smp, 1)}</strong></td>
                  </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;

      drawHourly24Chart(document.getElementById("chartHourly24"), ssot.hourly_24h);
      drawHorizontalBars(
        document.getElementById("chartComp5"),
        [
          { label: `Sepeda Motor (${fmtId(t.sm)})`, val: comp.sm * 100, dec: 1, color: "#eab308" },
          { label: `Mobil Pribadi (${fmtId(t.mp)})`, val: comp.mp * 100, dec: 1, color: "#0284c7" },
          { label: `Angkot Depok (${fmtId(t.au)})`, val: comp.au * 100, dec: 1, color: "#38bdf8" },
          { label: `Truk / KB (${fmtId(t.kb)})`, val: comp.kb * 100, dec: 1, color: "#ea580c" },
          { label: `Bus Trans Depok (${fmtId(t.bus)})`, val: comp.bus * 100, dec: 1, color: "#0d9488" },
        ],
        65,
        "%"
      );
    } else if (activeTab === "ekonomi") {
      const ek = ssot.ekonomi || [];
      const sens = ssot.sensitivitas || [];
      const rab = ssot.rab_items || [];
      const alt2 = ek[1] || {};

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Investasi Alt 2 [Terpilih]</span><strong>${fmtRpM(alt2.investasi)}</strong></div>
            <div class="dash-kpi"><span>NPV (15 Thn, SDR 10%)</span><strong style="color:var(--accent-green)">${fmtRpM(alt2.npv)}</strong></div>
            <div class="dash-kpi"><span>Benefit-Cost Ratio (BCR)</span><strong style="color:var(--accent-green)">${fmtId(alt2.bcr, 2)} (Layak)</strong></div>
            <div class="dash-kpi"><span>Economic IRR</span><strong style="color:var(--accent-green)">${fmtId(alt2.irr_pct, 1)}%</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Perbandingan Kelayakan Ekonomi (Pd T-19-2005-B)</h3>
              <table class="dash-table">
                <thead><tr><th>Alternatif</th><th>Investasi</th><th>NPV</th><th>BCR</th><th>IRR</th><th>Status</th></tr></thead>
                <tbody>
                  ${ek
                    .map(
                      (e, idx) => `<tr class="${idx === 1 ? "row-best" : ""}">
                    <td>${e.alternatif}</td>
                    <td>${fmtRpM(e.investasi)}</td>
                    <td>${fmtRpM(e.npv)}</td>
                    <td><strong>${fmtId(e.bcr, 2)}</strong></td>
                    <td>${fmtId(e.irr_pct, 1)}%</td>
                    <td><span class="badge-los ${e.bcr >= 1 ? "los-ok" : "los-bad"}">${e.status}</span></td>
                  </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
              <h3 style="margin-top:12px;">Uji Sensitivitas Alt 2 (BCR vs Ambang Layak 1,00)</h3>
              <canvas id="chartSens" class="dash-canvas"></canvas>
            </div>
            <div class="dash-card">
              <h3>Rincian RAB Awal Alt 2 (0 m² Pembebasan Lahan)</h3>
              <table class="dash-table">
                <thead><tr><th>No</th><th>Uraian Pekerjaan</th><th>Vol</th><th>Sat</th><th>Biaya Alt 2</th></tr></thead>
                <tbody>
                  ${rab
                    .filter((r) => r.biaya2 > 0)
                    .map(
                      (r, seqIdx) => `<tr>
                    <td>${seqIdx + 1}</td><td>${r.uraian}</td>
                    <td>${fmtId(r.vol2, r.vol2 % 1 ? 1 : 0)}</td><td>${r.satuan}</td>
                    <td>Rp${fmtId(r.biaya2)}</td>
                  </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(
        document.getElementById("chartSens"),
        sens.map((s) => ({ label: s.skenario, val: s.bcr, dec: 2, color: s.bcr >= 1.8 ? "#0d9488" : "#0284c7" })),
        3.2,
        "",
        -1,
        { val: 1.0, label: "Layak = 1,00" }
      );
    } else if (activeTab === "mca") {
      const mca = ssot.mca_kriteria || [];
      const mt = ssot.mca_totals || {};
      const rambu = ssot.rambu_rows || [];

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Peringkat 1 — Alt 2 [TERPILIH]</span><strong style="color:var(--accent-green)">${fmtId(mt.alt2, 2)} / 5,00</strong></div>
            <div class="dash-kpi"><span>Peringkat 2 — Alt 3</span><strong>${fmtId(mt.alt3, 2)} / 5,00</strong></div>
            <div class="dash-kpi"><span>Peringkat 3 — Alt 1</span><strong>${fmtId(mt.alt1, 2)} / 5,00</strong></div>
            <div class="dash-kpi"><span>Rekomendasi Utama</span><strong style="font-size:0.77rem;color:var(--accent-strong)">${mt.rekomendasi || "Alternatif 2"}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Evaluasi Multikriteria (MCA) — 7 Kriteria Terbobot</h3>
              <canvas id="chartMca" class="dash-canvas"></canvas>
              <table class="dash-table" style="margin-top:8px;">
                <thead><tr><th>Kriteria</th><th>Bobot</th><th>Alt 1</th><th>Alt 2*</th><th>Alt 3</th></tr></thead>
                <tbody>
                  ${mca
                    .map(
                      (k) => `<tr>
                    <td>${k.kriteria}</td><td>${Math.round(k.bobot * 100)}%</td>
                    <td>${fmtId(k.alt1, 1)}</td><td style="color:var(--accent-green);font-weight:800">${fmtId(k.alt2, 1)}</td><td>${fmtId(k.alt3, 1)}</td>
                  </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
            <div class="dash-card">
              <h3>Kebutuhan Perlengkapan Jalan (PM 13/2014, PM 47 &amp; 48/2023)</h3>
              <table class="dash-table">
                <thead><tr><th>Jenis Perlengkapan</th><th>Kebutuhan</th><th>Lokasi Utama</th><th>Regulasi</th></tr></thead>
                <tbody>
                  ${rambu
                    .map(
                      (rb) => `<tr>
                    <td><strong>${rb.jenis}</strong></td>
                    <td>${rb.kebutuhan} ${rb.satuan}</td>
                    <td>${rb.lokasi}</td>
                    <td>${rb.regulasi}</td>
                  </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(
        document.getElementById("chartMca"),
        [
          { label: "Alt 2: Kanalisasi + APILL Green Wave", val: mt.alt2 || 4.51, dec: 2, color: "#0d9488" },
          { label: "Alt 3: Pelebaran Mayor + Lahan", val: mt.alt3 || 3.79, dec: 2, color: "#3b82f6" },
          { label: "Alt 1: MRLL + Teluk Halte", val: mt.alt1 || 3.75, dec: 2, color: "#f59e0b" },
        ],
        5.0,
        " / 5",
        0
      );
    }
  }

  function setOpen(openState) {
    isOpen = Boolean(openState);
    const drawer = document.getElementById("dashboardDrawer");
    const btn = document.getElementById("btnDashboard");
    if (!drawer) return;
    if (!isOpen && drawer.contains(document.activeElement)) {
      if (btn) btn.focus();
      else document.activeElement?.blur?.();
    }
    drawer.classList.toggle("open", isOpen);
    drawer.setAttribute("aria-hidden", isOpen ? "false" : "true");
    if (btn) btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (isOpen) {
      requestAnimationFrame(() => renderTabContent());
    }
  }

  function init() {
    const btnDash = document.getElementById("btnDashboard");
    const btnClose = document.getElementById("btnDrawerClose");
    const btnExpand = document.getElementById("btnDrawerExpand");
    const btnDock = document.getElementById("btnDrawerDock");
    const drawer = document.getElementById("dashboardDrawer");

    btnDash?.addEventListener("click", () => setOpen(!isOpen));
    btnClose?.addEventListener("click", () => setOpen(false));

    btnExpand?.addEventListener("click", () => {
      isExpanded = !isExpanded;
      drawer.classList.toggle("expanded", isExpanded);
      btnExpand.textContent = isExpanded ? "Perkecil" : "Perluas";
      if (isOpen) setTimeout(() => renderTabContent(), 320);
    });

    btnDock?.addEventListener("click", () => {
      isDockSide = !isDockSide;
      drawer.classList.toggle("dock-side", isDockSide);
      btnDock.textContent = isDockSide ? "Mode Bawah" : "Mode Samping";
      if (isOpen) setTimeout(() => renderTabContent(), 320);
    });

    document.querySelectorAll(".dash-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        activeTab = tab.dataset.tab;
        document.querySelectorAll(".dash-tab").forEach((t) => {
          const on = t === tab;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderTabContent();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen) setOpen(false);
    });

    window.addEventListener("resize", () => {
      if (isOpen) renderTabContent();
    });
  }

  window.SIM3D.Dashboard = {
    init,
    setOpen,
    refresh: () => {
      if (isOpen) renderTabContent();
    },
  };
})();
