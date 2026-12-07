/* ==========================================================================
   js/ui-dashboard.js - KAJIAN_2 (Simpang Tole Iskandar - KSU - Raden Saleh)
   Mini Dashboard Analitik 5 Tab (Proyeksi 20 Thn, Ruas, Ekonomi, MCA, VISSIM)
   100% Dinamis dari SSOT (Hash c6fb83295125) + Hover Metodologi & Kelayakan
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  let activeTab = "proyeksi";
  let isOpen = false;
  let isExpanded = false;
  let isDockSide = false;

  const fmtId = (n, dec = 0) => {
    const num = Number(n ?? 0);
    if (!Number.isFinite(num)) return "-";
    return num.toLocaleString("id-ID", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };

  const fmtRpM = (n) => {
    const raw = Number(n ?? 0);
    if (!Number.isFinite(raw)) return "-";
    const num = Math.abs(raw) >= 1e6 ? raw / 1e9 : raw;
    return num < 0 ? `-Rp${fmtId(Math.abs(num), 2)} M` : `Rp${fmtId(num, 2)} M`;
  };

  const normLbl = (str) => window.SIM3D.SSOT?.normalizeConsultantLabel?.(str) ?? String(str || "");

  function mTip(key, htmlTxt, ctx = "") {
    const safeCtx = String(ctx || "").replace(/"/g, "&quot;");
    return `<span class="metric-tip" tabindex="0" data-metric-key="${key}"${safeCtx ? ` data-metric-ctx="${safeCtx}"` : ""}>${htmlTxt}</span>`;
  }

  function losClass(los) {
    const l = String(los || "C").trim().toUpperCase();
    if (l === "A" || l === "B" || l === "C") return "los-ok";
    if (l === "D") return "los-warn";
    return "los-bad";
  }

  function getThemeColors() {
    const isDark = document.documentElement.dataset.theme === "dark";
    return {
      isDark,
      text: isDark ? "#e2e8f0" : "#0f2439",
      muted: isDark ? "#94a3b8" : "#56708a",
      grid: isDark ? "rgba(148,163,184,0.16)" : "rgba(15,36,57,0.12)",
      bg: isDark ? "#101724" : "#f8fafc",
    };
  }

  function prepCanvas(canvas, heightCss = 190) {
    const tc = getThemeColors();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, canvas.parentElement?.clientWidth - 20 || 420);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(heightCss * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${heightCss}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, heightCss);
    return { ctx, w, h: heightCss, tc };
  }

  function drawProjectionLineChart(canvas, projRows, yMax = 1.65, activeYear = "2026") {
    if (!canvas || !projRows?.length) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, 186);
    const pad = { l: 42, r: 18, t: 24, b: 30 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const years = [2026, 2031, 2036, 2041, 2046];

    ctx.font = "600 10px Calibri, sans-serif";
    const activeYrIdx = years.indexOf(Number(activeYear));
    if (activeYrIdx >= 0) {
      const ax = pad.l + (activeYrIdx / (years.length - 1)) * pw;
      ctx.save();
      ctx.fillStyle = tc.isDark ? "rgba(45,212,191,0.14)" : "rgba(13,148,136,0.11)";
      ctx.fillRect(ax - 12, pad.t, 24, ph);
      ctx.restore();
    }

    for (let i = 0; i <= 4; i++) {
      const val = (yMax / 4) * i;
      const y = pad.t + ph - (val / yMax) * ph;
      ctx.strokeStyle = tc.grid;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = tc.muted;
      ctx.textAlign = "right";
      ctx.fillText(val.toFixed(2).replace(".", ","), pad.l - 6, y + 3);
    }

    const limY = pad.t + ph - (0.85 / yMax) * ph;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, limY); ctx.lineTo(w - pad.r, limY); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#d97706";
    ctx.textAlign = "right";
    ctx.fillText("Batas Ideal DJ = 0,85", w - pad.r - 4, limY - 4);

    years.forEach((yr, idx) => {
      const x = pad.l + (idx / (years.length - 1)) * pw;
      ctx.fillStyle = String(yr) === String(activeYear) ? "#0d9488" : tc.muted;
      ctx.font = String(yr) === String(activeYear) ? "800 10px Calibri, sans-serif" : "600 10px Calibri, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(yr), x, h - 10);
    });

    const colors = ["#ef4444", "#f59e0b", "#0d9488", "#3b82f6"];
    const labels = ["Alt 0", "Alt 1", "Alt 2*", "Alt 3"];
    projRows.forEach((p, sIdx) => {
      const pts = years.map((yr, idx) => {
        const val = Number(p[`dj_${yr}`] || 0);
        return {
          x: pad.l + (idx / (years.length - 1)) * pw,
          y: pad.t + ph - (Math.min(yMax, val) / yMax) * ph,
          val,
        };
      });
      ctx.strokeStyle = colors[sIdx % colors.length];
      ctx.lineWidth = sIdx === 2 ? 3 : 2;
      ctx.beginPath();
      pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      pts.forEach((pt, i) => {
        ctx.fillStyle = colors[sIdx % colors.length];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, i === activeYrIdx ? 5 : (sIdx === 2 ? 3.8 : 3), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = colors[sIdx % colors.length];
      ctx.textAlign = "left";
      ctx.font = "700 10px Calibri, sans-serif";
      ctx.fillText(labels[sIdx] || `Alt ${sIdx}`, pad.l + sIdx * 52, 14);
    });
  }

  function drawHorizontalBars(canvas, items, maxVal, unit = "", highlightIdx = -1, refLine = null) {
    if (!canvas || !items?.length) return;
    const h = Math.max(150, items.length * 30 + 36);
    const { ctx, w, tc } = prepCanvas(canvas, h);
    const pad = { l: 158, r: 58, t: 18, b: 20 };
    const pw = w - pad.l - pad.r;
    const barH = 18;
    const gap = 11;
    const effectiveMax = Math.max(maxVal, ...items.map((x) => x.val), refLine?.val || 0) * 1.08;

    if (refLine) {
      const rx = pad.l + (refLine.val / effectiveMax) * pw;
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(rx, pad.t - 6); ctx.lineTo(rx, h - pad.b + 4); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#dc2626";
      ctx.font = "700 10px Calibri, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(refLine.label, rx, 11);
    }

    items.forEach((it, idx) => {
      const y = pad.t + idx * (barH + gap);
      const bw = Math.max(3, (Math.max(0, it.val) / effectiveMax) * pw);
      ctx.fillStyle = tc.text;
      ctx.font = idx === highlightIdx ? "800 10.5px Calibri, sans-serif" : "600 10.5px Calibri, sans-serif";
      ctx.textAlign = "right";
      const lbl = it.label.length > 26 ? `${it.label.slice(0, 25)}...` : it.label;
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
    ctx.fillText("- SMP/Jam (PKJI 2023)", pad.l + 195, 14);
  }

  function drawTrafficTimeseriesChart(canvas, alt0Series, alt2Series, activeHour = 17) {
    if (!canvas || !alt0Series?.length) return;
    const { ctx, w, h, tc } = prepCanvas(canvas, 192);
    const pad = { l: 42, r: 18, t: 26, b: 28 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const yMax = 45;

    const ax = pad.l + (activeHour / 23) * pw;
    ctx.save();
    ctx.fillStyle = tc.isDark ? "rgba(45,212,191,0.14)" : "rgba(13,148,136,0.11)";
    ctx.fillRect(ax - 9, pad.t, 18, ph);
    ctx.restore();

    ctx.font = "600 10px Calibri, sans-serif";
    for (let i = 0; i <= 3; i++) {
      const val = (yMax / 3) * i;
      const y = pad.t + ph - (val / yMax) * ph;
      ctx.strokeStyle = tc.grid;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = tc.muted;
      ctx.textAlign = "right";
      ctx.fillText(`${Math.round(val)} km/j`, pad.l - 5, y + 3);
    }

    const drawCurve = (series, color, lineW) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.beginPath();
      series.forEach((pt, i) => {
        const x = pad.l + (i / 23) * pw;
        const y = pad.t + ph - (Math.min(yMax, pt.avgSpeedKmh) / yMax) * ph;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      const ap = series[activeHour];
      if (ap) {
        const x = pad.l + (activeHour / 23) * pw;
        const y = pad.t + ph - (Math.min(yMax, ap.avgSpeedKmh) / yMax) * ph;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    };

    drawCurve(alt0Series, "#dc2626", 2.4);
    if (alt2Series?.length) drawCurve(alt2Series, "#0d9488", 2.6);

    for (let hr = 0; hr < 24; hr += 3) {
      const x = pad.l + (hr / 23) * pw;
      ctx.fillStyle = hr === activeHour ? "#0d9488" : tc.muted;
      ctx.textAlign = "center";
      ctx.fillText(`${String(hr).padStart(2, "0")}`, x, h - 9);
    }
    ctx.textAlign = "left";
    ctx.font = "700 10px Calibri, sans-serif";
    ctx.fillStyle = "#dc2626";
    ctx.fillText("- ALT-0 (Observasi Google Maps)", pad.l, 14);
    ctx.fillStyle = "#0d9488";
    ctx.fillText("- ALT-2 (Proyeksi Rekomendasi)", pad.l + 185, 14);
  }

  /* ------------------------------------------------------------------------
     5-Tab Renderers (Proyeksi, Ruas, Ekonomi, MCA, VISSIM)
     ------------------------------------------------------------------------ */
  function renderTabContent() {
    const body = document.getElementById("dashboardBody");
    const ssot = window.SIM3D.SSOT.ssot;
    const meta = window.SIM3D.SSOT.meta || {};
    if (!body || !ssot) return;
    const appCfg = window.SIM3D.App?.getConfig?.() || { year: "2026", period: "sore" };
    const activeYear = String(appCfg.year || "2026");
    const dynHr = window.SIM3D.App?.getEngine?.()?.state?.dynamicHour ?? 17;
    const activeHour = window.SIM3D.SSOT.getRepresentativeHour
      ? window.SIM3D.SSOT.getRepresentativeHour(appCfg.period || "sore", dynHr)
      : 17;

    if (activeTab === "proyeksi") {
      const projRs = ssot.proyeksi || [];
      const projKsu = ssot.proyeksi_ksu || [];
      const rs0 = projRs[0] || {};
      const rs2 = projRs[2] || {};
      const ksu0 = projKsu[0] || {};
      const ksu2 = projKsu[2] || {};
      const yrCols = ["2026", "2031", "2036", "2041", "2046"];
      const clsYr = (y) => (y === activeYear ? "col-active-year" : "");

      const makeRows = (rows) => rows.map((p, i) => `
        <tr class="${i === 2 ? "row-best" : ""}">
          <td>${["ALT-0 (Without)", "ALT-1 (MRLL)", "ALT-2 [Rekomendasi]", "ALT-3 (Pelebaran)"][i] || normLbl(p.skenario)}</td>
          ${yrCols.map((y) => `<td class="${clsYr(y)}">${y === "2046" || y === activeYear ? `<strong>${mTip("dj", fmtId(p[`dj_${y}`], 3))}</strong>` : mTip("dj", fmtId(p[`dj_${y}`], 3))}</td>`).join("")}
          <td>${mTip("antrean", `${fmtId(p.q_len_2046_m, 1)} m`)}</td>
          <td><span class="badge-los ${losClass(p.los_2026)}">${p.los_2026}</span> &rarr; <span class="badge-los ${losClass(p.los_2046)}">${p.los_2046}</span></td>
        </tr>`).join("");

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>DJ R. Saleh 2026 (ALT-0 &rarr; ALT-2*)</span><strong style="color:var(--accent-green)">${mTip("dj", `${fmtId(rs0.dj_2026, 3)} &rarr; ${fmtId(rs2.dj_2026, 3)}`)}</strong></div>
            <div class="dash-kpi"><span>DJ R. Saleh 2046 (ALT-0 &rarr; ALT-2*)</span><strong style="color:var(--accent-green)">${mTip("dj", `${fmtId(rs0.dj_2046, 3)} (${rs0.los_2046}) &rarr; ${fmtId(rs2.dj_2046, 3)} (${rs2.los_2046})`)}</strong></div>
            <div class="dash-kpi"><span>Antrean R. Saleh 2046 (Batas 261,99 m)</span><strong style="color:var(--accent-green)">${mTip("antrean", `${fmtId(rs0.q_len_2046_m, 1)} m &rarr; ${fmtId(rs2.q_len_2046_m, 1)} m`)}</strong></div>
            <div class="dash-kpi"><span>DJ Simpang KSU 2026 &rarr; 2046 (ALT-2*)</span><strong>${mTip("dj", `${fmtId(ksu2.dj_2026, 3)} (${ksu2.los_2026}) &rarr; ${fmtId(ksu2.dj_2046, 3)} (${ksu2.los_2046})`)}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Proyeksi DJ Simpang Raden Saleh (2026-2046 &middot; Aktif: ${activeYear})</h3>
              <canvas id="chartProjRs" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Proyeksi Simpang Raden Saleh">
                <table class="dash-table">
                  <thead><tr><th>Skenario</th>${yrCols.map((y) => `<th class="${clsYr(y)}">DJ ${y.slice(-2)}</th>`).join("")}<th>PA 46</th><th>LOS</th></tr></thead>
                  <tbody>${makeRows(projRs)}</tbody>
                </table>
              </div>
            </div>
            <div class="dash-card">
              <h3>Proyeksi DJ Simpang KSU / Parung Serab (2026-2046 &middot; Aktif: ${activeYear})</h3>
              <canvas id="chartProjKsu" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Proyeksi Simpang KSU">
                <table class="dash-table">
                  <thead><tr><th>Skenario</th>${yrCols.map((y) => `<th class="${clsYr(y)}">DJ ${y.slice(-2)}</th>`).join("")}<th>PA 46</th><th>LOS</th></tr></thead>
                  <tbody>${makeRows(projKsu)}</tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawProjectionLineChart(document.getElementById("chartProjRs"), projRs, 1.65, activeYear);
      drawProjectionLineChart(document.getElementById("chartProjKsu"), projKsu, 1.45, activeYear);
    } else if (activeTab === "ruas") {
      const ruas = ssot.kinerja_ruas_2026 || [];
      const hamb = ssot.hambatan || [];
      const ht = ssot.hambatan_total || {};
      const t24 = ssot.totals_24h || {};
      const linkSeg = ruas.find((r) => String(r.segmen || "").toLowerCase().includes("penghubung")) || ruas[0] || {};
      const dropPct = ht.skor_eksisting ? (((ht.skor_eksisting - ht.skor_terkelola) / ht.skor_eksisting) * 100).toFixed(1).replace(".", ",") : "48,5";

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>LHR Koridor Jl. Tole Iskandar (24 Jam)</span><strong>${mTip("volume_lhr", `${fmtId(t24.total_kend)} kend/hari`)}</strong></div>
            <div class="dash-kpi"><span>Arus Puncak Sore (17:00-18:00)</span><strong>${mTip("volume_lhr", `${fmtId(t24.peak_kend)} kend/j (${fmtId(t24.peak_smp, 1)} smp)`)}</strong></div>
            <div class="dash-kpi"><span>V/C Segmen Penghubung (261,99 m)</span><strong style="color:var(--accent-amber)">${mTip("ruas_vc", `${fmtId(linkSeg.vc_ratio ?? linkSeg.vc, 3)} (LOS ${linkSeg.los || "D"})`)}</strong></div>
            <div class="dash-kpi"><span>Hambatan Samping (Turun ${dropPct}%)</span><strong style="color:var(--accent-green)">${mTip("hambatan_samping", `${fmtId(ht.skor_eksisting, 1)} &rarr; ${fmtId(ht.skor_terkelola, 1)}`)}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Kinerja Segmen Ruas 2/2-TT Koridor Jl. Tole Iskandar (PKJI 2023)</h3>
              <canvas id="chartRuas" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Kinerja Ruas 2/2-TT">
                <table class="dash-table">
                  <thead><tr><th>Segmen Ruas</th><th>Tipe</th><th>VB</th><th>C (smp)</th><th>V/C</th><th>LOS</th></tr></thead>
                  <tbody>
                    ${ruas.map((r) => `
                      <tr>
                        <td>${r.segmen}</td><td>${r.tipe}</td><td>${mTip("ruas_vc", fmtId(r.vb_kmj, 1))}</td>
                        <td>${mTip("ruas_vc", fmtId(r.c_smp, 0))}</td><td><strong>${mTip("ruas_vc", fmtId(r.vc_ratio ?? r.vc, 3))}</strong></td>
                        <td><span class="badge-los ${losClass(r.los)}">${r.los}</span></td>
                      </tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="dash-card">
              <h3>Profil Arus 24 Jam &amp; Mitigasi Hambatan Samping</h3>
              <canvas id="chartHourly24" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Hambatan Samping">
                <table class="dash-table">
                  <thead><tr><th>Komponen Hambatan</th><th>Eksisting</th><th>Terkelola</th><th>Mitigasi ALT-2</th></tr></thead>
                  <tbody>
                    ${hamb.map((h) => `
                      <tr>
                        <td>${h.komponen}</td><td>${mTip("hambatan_samping", fmtId(h.skor_eksisting, 1))}</td>
                        <td style="color:var(--accent-green);font-weight:700">${mTip("hambatan_samping", fmtId(h.skor_terkelola, 1))}</td>
                        <td>${h.mitigasi}</td>
                      </tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(
        document.getElementById("chartRuas"),
        ruas.map((r) => ({ label: r.segmen, val: r.vc_ratio ?? r.vc, dec: 3, color: (r.vc_ratio ?? r.vc) >= 0.75 ? "#f59e0b" : "#0284c7" })),
        0.95, "", -1, { val: 0.85, label: "Batas V/C 0,85" }
      );
      drawHourly24Chart(document.getElementById("chartHourly24"), ssot.hourly_24h || [], activeHour);
    } else if (activeTab === "ekonomi") {
      const ek = ssot.ekonomi || [];
      const sens = ssot.sensitivitas || [];
      const alt2 = ek[1] || {};
      const minBcr = sens.length ? Math.min(...sens.map((s) => s.bcr)) : 2.52;

      const buildEconReason = (e, idx) => {
        const pvB = fmtRpM(e.pv_biaya);
        const pvM = fmtRpM(e.pv_manfaat);
        const npvS = fmtRpM(e.npv);
        const bcrS = fmtId(e.bcr, 2);
        const irrS = `${fmtId(e.irr_pct, 1)}%`;
        const isLayak = Number(e.bcr) >= 1 && Number(e.npv) > 0;
        let shortTxt = "";
        if (idx === 0) {
          shortTxt = `Investasi ringan (${fmtRpM(e.investasi)}, 0 m2 lahan); PV Manfaat (${pvM}) > PV Biaya (${pvB}) menghasilkan BCR tertinggi, namun belum memasang sinyal APILL Green Wave.`;
        } else if (idx === 1) {
          shortTxt = `Tanpa pembebasan lahan (0 m2, ${fmtRpM(e.investasi)}); PV Manfaat (${pvM}) melampaui 3,4x PV Biaya (${pvB}) menghasilkan NPV tertinggi (+${npvS}) & tahan 6/6 sensitivitas.`;
        } else if (idx === 2) {
          shortTxt = `Terbebani biaya pengadaan lahan 1.450 m2 (Rp15,23 M dari total ${fmtRpM(e.investasi)}); PV Biaya (${pvB}) melebihi PV Manfaat (${pvM}) sehingga NPV negatif, BCR < 1,0, & IRR < SDR 10%.`;
        } else {
          shortTxt = isLayak
            ? `PV Manfaat (${pvM}) melampaui PV Biaya (${pvB}) dengan NPV > 0, BCR ${bcrS} > 1,0, & IRR ${irrS} > SDR 10%.`
            : `PV Biaya (${pvB}) melebihi PV Manfaat (${pvM}) sehingga NPV < 0, BCR ${bcrS} < 1,0, & IRR ${irrS} < SDR 10%.`;
        }
        const tipTitle = `${e.status} - ${normLbl(e.alternatif)}`;
        const tipBody = `Perbandingan 20 Tahun (Pd T-19-2005-B, SDR 10%): PV Manfaat ${pvM} dibanding PV Biaya ${pvB} | NPV ${npvS} | BCR ${bcrS} | IRR ${irrS}. ${isLayak ? "Memenuhi seluruh ambang kelayakan ekonomi (NPV > Rp0, BCR > 1,0, IRR > 10%)." : "Tidak memenuhi ambang kelayakan ekonomi karena biaya investasi dan lahan melebihi manfaat penghematan waktu dan BOK."}`;
        return { shortTxt, tipTitle, tipBody };
      };

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Investasi ALT-2 (0 m&sup2; Lahan)</span><strong>${mTip("rab_investasi", fmtRpM(alt2.investasi))}</strong></div>
            <div class="dash-kpi"><span>NPV ALT-2 (20 Thn, SDR 10%)</span><strong style="color:var(--accent-green)">${mTip("ekonomi_npv", fmtRpM(alt2.npv))}</strong></div>
            <div class="dash-kpi"><span>BCR &amp; IRR ALT-2 Rekomendasi</span><strong style="color:var(--accent-green)">${mTip("ekonomi_bcr", `BCR ${fmtId(alt2.bcr, 2)} | IRR ${fmtId(alt2.irr_pct, 1)}%`)}</strong></div>
            <div class="dash-kpi"><span>Ketahanan 6 Uji Sensitivitas</span><strong style="color:var(--accent-green)">${mTip("sensitivitas", `6/6 Layak (Min BCR ${fmtId(minBcr, 2)})`)}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Perbandingan Kelayakan Ekonomi 20 Tahun (Pd T-19-2005-B)</h3>
              <canvas id="chartEkonomiBcr" class="dash-canvas"></canvas>
              <div class="table-wrapper econ-table-wrap" tabindex="0" role="region" aria-label="Tabel Kelayakan Ekonomi">
                <table class="dash-table econ-table">
                  <thead><tr><th>Alternatif</th><th>Investasi</th><th>NPV</th><th>BCR</th><th>IRR</th><th>Status</th><th>Keterangan Kelayakan</th></tr></thead>
                  <tbody>
                    ${ek.map((e, i) => {
                      const info = buildEconReason(e, i);
                      const safeTitle = info.tipTitle.replace(/"/g, "&quot;");
                      const safeTip = info.tipBody.replace(/"/g, "&quot;");
                      return `
                      <tr class="${i === 1 ? "row-best" : ""}">
                        <td>${normLbl(e.alternatif)}</td>
                        <td>${mTip("rab_investasi", fmtRpM(e.investasi))}</td>
                        <td>${mTip("ekonomi_npv", fmtRpM(e.npv))}</td>
                        <td><strong>${mTip("ekonomi_bcr", fmtId(e.bcr, 2))}</strong></td>
                        <td>${mTip("ekonomi_bcr", `${fmtId(e.irr_pct, 1)}%`)}</td>
                        <td><span class="badge-los ${e.bcr >= 1 ? "los-ok" : "los-bad"} status-tip" tabindex="0" data-tip-title="${safeTitle}" data-tip="${safeTip}" data-tip-refs="pdt19,pedomanFs2026,pdt15">${e.status}</span></td>
                        <td class="econ-reason-cell">${info.shortTxt}</td>
                      </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>
              <div class="econ-criteria-note" role="note" aria-label="Kriteria Penentuan Status Kelayakan Ekonomi">
                <strong>Dasar Penentuan Status (Pd T-19-2005-B, Horizon 20 Tahun, SDR 10%):</strong>
                <ul>
                  <li><span class="badge-los los-ok">LAYAK EKONOMI</span> Memenuhi seluruh syarat ambang: <strong>NPV &gt; Rp0</strong>, <strong>BCR &gt; 1,0</strong>, dan <strong>IRR &gt; 10%</strong> (PV Manfaat penghematan waktu perjalanan / VOT &amp; BOK melampaui PV Biaya investasi + O&amp;M).</li>
                  <li><span class="badge-los los-bad">TIDAK LAYAK</span> <strong>PV Biaya</strong> melampaui <strong>PV Manfaat</strong> (<strong>NPV &lt; Rp0</strong>, <strong>BCR &lt; 1,0</strong>, <strong>IRR &lt; 10%</strong>), dipicu tingginya biaya pembebasan lahan 1.450 m2 pada Alt 3.</li>
                </ul>
              </div>
            </div>
            <div class="dash-card">
              <h3>Uji Sensitivitas ALT-2 (Horizon 20 Tahun)</h3>
              <canvas id="chartSensitivitas" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Sensitivitas ALT-2">
                <table class="dash-table">
                  <thead><tr><th>Skenario Sensitivitas ALT-2</th><th>PV Biaya</th><th>PV Manfaat</th><th>NPV</th><th>BCR</th></tr></thead>
                  <tbody>
                    ${sens.map((s, i) => `
                      <tr class="${i === 0 ? "row-best" : ""}">
                        <td>${s.skenario}</td><td>${mTip("sensitivitas", fmtRpM(s.pv_biaya))}</td><td>${mTip("sensitivitas", fmtRpM(s.pv_manfaat))}</td>
                        <td>${mTip("sensitivitas", fmtRpM(s.npv))}</td><td><strong>${mTip("sensitivitas", fmtId(s.bcr, 2))}</strong></td>
                      </tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(
        document.getElementById("chartEkonomiBcr"),
        ek.map((e, i) => ({
          label: ["ALT-1 (MRLL)", "ALT-2 [Rekomendasi]", "ALT-3 (+Lahan 1.450 m2)"][i] || normLbl(e.alternatif),
          val: e.bcr, dec: 2, color: ["#f59e0b", "#0d9488", "#dc2626"][i] || "#0284c7",
        })),
        4.5, "", 1, { val: 1.0, label: "Batas Layak BCR = 1,0" }
      );
      drawHorizontalBars(
        document.getElementById("chartSensitivitas"),
        sens.map((s, i) => ({ label: s.skenario, val: s.bcr, dec: 2, color: i === 0 ? "#0d9488" : "#0284c7" })),
        3.8, "", 0, { val: 1.0, label: "BCR 1,0" }
      );
    } else if (activeTab === "mca") {
      const mca = ssot.mca_kriteria || [];
      const mt = ssot.mca_totals || {};

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Peringkat #1 - ALT-2 [Rekomendasi]</span><strong style="color:var(--accent-green)">${mTip("mca_skor", `${fmtId(mt.alt2, 2)} / 5,00`)}</strong></div>
            <div class="dash-kpi"><span>Peringkat #2 - ALT-3 (Pelebaran)</span><strong>${mTip("mca_skor", `${fmtId(mt.alt3, 2)} / 5,00`)}</strong></div>
            <div class="dash-kpi"><span>Peringkat #3 - ALT-1 (MRLL)</span><strong>${mTip("mca_skor", `${fmtId(mt.alt1, 2)} / 5,00`)}</strong></div>
            <div class="dash-kpi"><span>Skor Baseline ALT-0</span><strong>${mTip("mca_skor", `${fmtId(mt.alt0 ?? 2.45, 2)} / 5,00`)}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Peringkat Total Multi-Criteria Analysis (MCA 7 Kriteria)</h3>
              <canvas id="chartMca" class="dash-canvas"></canvas>
            </div>
            <div class="dash-card">
              <h3>Matriks Skor Terbobot MCA Bina Marga (ALT-1 - ALT-3)</h3>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel MCA 7 Kriteria">
                <table class="dash-table">
                  <thead><tr><th>Kriteria Evaluasi</th><th>Bobot</th><th>ALT-1</th><th>ALT-2</th><th>ALT-3</th></tr></thead>
                  <tbody>
                    ${mca.map((k) => `
                      <tr>
                        <td>${k.kriteria}</td><td>${Math.round(k.bobot * 100)}%</td>
                        <td>${mTip("mca_skor", fmtId(k.alt1, 1))}</td>
                        <td style="color:var(--accent-green);font-weight:800">${mTip("mca_skor", fmtId(k.alt2, 1))}</td>
                        <td>${mTip("mca_skor", fmtId(k.alt3, 1))}</td>
                      </tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawHorizontalBars(document.getElementById("chartMca"), [
        { label: "Alt 2: Kanalisasi + Green Wave", val: mt.alt2 || 4.51, dec: 2, color: "#0d9488" },
        { label: "Alt 3: Pelebaran Mayor + Lahan", val: mt.alt3 || 3.79, dec: 2, color: "#3b82f6" },
        { label: "Alt 1: MRLL + Teluk Halte", val: mt.alt1 || 3.75, dec: 2, color: "#f59e0b" },
      ], 5.0, " / 5", 0);
    } else if (activeTab === "vissim") {
      const rambu = ssot.rambu_rows || [];
      const s2 = meta.signal_alt2 || {};

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Model Car-Following VISSIM</span><strong>${mTip("vissim_geh", "Wiedemann-74 Urban")}</strong></div>
            <div class="dash-kpi"><span>Target Validasi Lapangan</span><strong>${mTip("vissim_geh", "5 Random Seed | GEH < 5,0")}</strong></div>
            <div class="dash-kpi"><span>Koordinasi Green Wave Alt 2</span><strong>${mTip("pelican_apill", `S = ${s2.cycle_s || 80}d (Offset ${s2.offset_ksu_to_rs_s || 22}d)`)}</strong></div>
            <div class="dash-kpi"><span>Jarak Simpang Ganda</span><strong>${fmtId(meta.corridor_distance_m || 261.99, 2)} m (2/2-TT)</strong></div>
          </div>
          <div class="dash-card">
            <h3>
              <span>Daftar Kebutuhan Perlengkapan Jalan (PM 13/2014, PM 34/2014, PM 47 &amp; 48/2023)</span>
              <button type="button" id="btnDashOpenVissim" class="btn btn-teal btn-sm" style="float:right">Buka Menu Download (CSV / VISSIM)</button>
            </h3>
            <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Perlengkapan Jalan">
              <table class="dash-table">
                <thead><tr><th>Jenis Perlengkapan</th><th>Kebutuhan</th><th>Lokasi Utama</th><th>Regulasi Acuan</th></tr></thead>
                <tbody>
                  ${rambu.map((rb) => `<tr><td><strong>${rb.jenis}</strong></td><td>${rb.kebutuhan} ${rb.satuan}</td><td>${rb.lokasi}</td><td>${rb.regulasi}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;

      document.getElementById("btnDashOpenVissim")?.addEventListener("click", () => document.getElementById("btnVissimExport")?.click());
    } else if (activeTab === "kemacetan") {
      const gmData = window.SIM3D.App?.getGmapsTrafficData?.();
      const gmSnap = window.SIM3D.App?.getGmapsSnapshot?.();
      const gmBase = window.SIM3D.App?.getGmapsSnapshot?.(appCfg.gmapsHour ?? 17, "alt0", "observed");
      const gmAlt2 = window.SIM3D.App?.getGmapsSnapshot?.(appCfg.gmapsHour ?? 17, "alt2", "scenario");
      const profKey = appCfg.gmapsProfile || "peak_observed";
      const prof = gmData?.profiles?.[profKey];
      const segs = gmData?.segments || [];
      const curHr = Number(appCfg.gmapsHour ?? 17);
      const keyHours = [6, 7, 8, 9, 10, 12, 14, 16, 17, 18, 20, 22];

      const alt0Series = [];
      const alt2Series = [];
      for (let h = 0; h < 24; h++) {
        alt0Series.push(window.SIM3D.App?.getGmapsSnapshot?.(h, "alt0", "observed") || { avgSpeedKmh: 30, avgCi: 1.1 });
        alt2Series.push(window.SIM3D.App?.getGmapsSnapshot?.(h, "alt2", "scenario") || { avgSpeedKmh: 35, avgCi: 1.0 });
      }

      const matrixRows = segs.map((sd) => {
        const cells = keyHours.map((h) => {
          const sn = window.SIM3D.App?.getGmapsSnapshot?.(h, appCfg.scenario || "alt0", appCfg.gmapsMode || "scenario");
          const cell = sn?.segments?.[sd.id] || { lvl: 1, spdKmh: 35, ci: 1.0 };
          const nowCls = h === curHr ? " is-now" : "";
          return `<td><button type="button" class="gm-matrix-cell lvl${cell.lvl}${nowCls}" data-jump-hour="${h}" title="${sd.nama} (${String(h).padStart(2, "0")}:00 WIB): ${cell.spdKmh} km/j, CI ${cell.ci}">${Math.round(cell.spdKmh)}</button></td>`;
        }).join("");
        return `<tr><td><strong>${sd.short}</strong></td>${cells}</tr>`;
      }).join("");

      const scCode = window.SIM3D.SSOT?.formatAltCode?.(appCfg.scenario || "alt0") || "ALT-0";
      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Profil Data Google Maps (Gratis)</span><strong>${prof?.short || "Puncak Aktual"} (${String(curHr).padStart(2, "0")}:00 WIB)</strong></div>
            <div class="dash-kpi"><span>Kecepatan Koridor (${scCode})</span><strong style="color:var(--accent-green)">${fmtId(gmSnap?.avgSpeedKmh ?? 22, 1)} km/j (vs Eksisting ${fmtId(gmBase?.avgSpeedKmh ?? 16, 1)})</strong></div>
            <div class="dash-kpi"><span>Indeks Kemacetan (CI) Aktif</span><strong style="color:${(gmSnap?.avgCi ?? 1.5) > 1.8 ? "var(--accent-red)" : "var(--accent-green)"}">${fmtId(gmSnap?.avgCi ?? 1.5, 2)} (ALT-2: ${fmtId(gmAlt2?.avgCi ?? 1.2, 2)})</strong></div>
            <div class="dash-kpi"><span>Validasi Sumber Data</span><strong>Audit Langsung 7 Des 2026 (0 Rp API)</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>
                <span>Kurva Kecepatan Timeseries 24 Jam (ALT-0 Eksisting vs ALT-2 Rekomendasi)</span>
                <button type="button" id="btnExportGmapsCsv" class="btn btn-teal btn-sm" style="float:right">Unduh CSV Timeseries</button>
              </h3>
              <canvas id="chartGmapsTs" class="dash-canvas"></canvas>
              <p style="font-size:0.72rem;color:var(--text-secondary);margin-top:0.4rem;line-height:1.45">${prof?.note || ""} <a href="${gmData?.meta?.gmaps_live_url || "https://www.google.com/maps/@-6.4041,106.8400,17z/data=!5m1!1e1"}" target="_blank" rel="noopener noreferrer" style="font-weight:700;color:var(--accent-blue)">Buka Google Maps Traffic Live &#8599;</a></p>
            </div>
            <div class="dash-card">
              <h3>Matriks Pola Kemacetan per Segmen &times; Jam (Angka = Kecepatan km/j, Klik Jam untuk Sinkron Peta 3D)</h3>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Matriks Pola Kemacetan Google Maps 24 Jam">
                <table class="dash-table">
                  <thead><tr><th>Segmen Koridor</th>${keyHours.map((h) => `<th class="${h === curHr ? "col-active-year" : ""}">${String(h).padStart(2, "0")}</th>`).join("")}</tr></thead>
                  <tbody>${matrixRows}</tbody>
                </table>
              </div>
              <div class="gmaps-legend-bar" style="margin-top:0.45rem;max-width:340px">
                <span>Cepat</span>
                <i class="gm-sw lvl1"></i><span style="font-size:0.64rem">Lancar</span>
                <i class="gm-sw lvl2"></i><span style="font-size:0.64rem">Ramai</span>
                <i class="gm-sw lvl3"></i><span style="font-size:0.64rem">Padat</span>
                <i class="gm-sw lvl4"></i><span style="font-size:0.64rem">Macet Parah</span>
              </div>
            </div>
          </div>
        </div>`;

      drawTrafficTimeseriesChart(document.getElementById("chartGmapsTs"), alt0Series, alt2Series, curHr);
      body.querySelectorAll("[data-jump-hour]").forEach((btn) => {
        btn.addEventListener("click", () => {
          window.SIM3D.App?.setGmapsHour?.(Number(btn.dataset.jumpHour));
        });
      });
      document.getElementById("btnExportGmapsCsv")?.addEventListener("click", () => {
        const lines = ["jam,profil,skenario,segmen,level_kemacetan,kecepatan_kmj,indeks_ci,volume_ssot_kend"];
        for (let h = 0; h < 24; h++) {
          const sn = window.SIM3D.App?.getGmapsSnapshot?.(h, appCfg.scenario || "alt0", appCfg.gmapsMode || "scenario");
          if (!sn) continue;
          for (const sd of segs) {
            const st = sn.segments?.[sd.id];
            if (!st) continue;
            lines.push(`${sn.label},${sn.profileKey},${sn.scenario},${sd.id},${st.lvl},${st.spdKmh},${st.ci},${sn.ssotKend}`);
          }
        }
        const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Rekap_Kemacetan_GoogleMaps_${profKey}_${appCfg.scenario || "alt0"}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }
    window.SIM3D.Glossary?.decorate?.(body);
  }

  function setActiveTab(tabId, focusTab = false) {
    activeTab = tabId;
    const tabs = Array.from(document.querySelectorAll(".drawer-tabs .dash-tab"));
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

    const tabs = Array.from(document.querySelectorAll(".drawer-tabs .dash-tab"));
    tabs.forEach((btn, idx) => {
      btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") setActiveTab(tabs[(idx + 1) % tabs.length].dataset.tab, true);
        else if (e.key === "ArrowLeft") setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length].dataset.tab, true);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !isOpen) return;
      const tipEl = document.getElementById("appTooltip");
      const tipOpen = tipEl && (tipEl.matches?.(":popover-open") || tipEl.style.display === "block");
      const justClosedTip = (performance.now() - (window.SIM3D._lastTipClosedAt || 0)) < 250;
      if (!tipOpen && !justClosedTip) setOpen(false);
    });

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (isOpen) renderTabContent(); }, 200);
    });

    window.SIM3D.SSOT?.subscribe?.(() => { if (isOpen) renderTabContent(); });
  }

  window.SIM3D.Dashboard = {
    init,
    refresh: () => { if (isOpen) renderTabContent(); },
    open: (tabId) => { setOpen(true); if (tabId) setActiveTab(tabId); },
    close: () => setOpen(false),
    setActiveTab,
  };
})();
