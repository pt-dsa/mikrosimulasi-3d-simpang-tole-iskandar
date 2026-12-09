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
  let matrixViewMode = "sessions";
  let tsAnimRaf = 0;
  let tcAnimRaf = 0;

  const prefersReducedMotion = () => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  const fmtCompactK = (v) => {
    const n = Number(v || 0);
    if (n >= 1000) return `${(n / 1000).toFixed(1).replace(".", ",")}rb`;
    return String(Math.round(n));
  };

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

  function drawProjectionLineChart(canvas, projRows, yMax = 1.65, activeYear = "2026", activeScIdx = 2) {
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
      ctx.lineWidth = sIdx === activeScIdx ? 3.4 : (sIdx === 2 ? 2.4 : 1.7);
      ctx.beginPath();
      pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      pts.forEach((pt, i) => {
        ctx.fillStyle = colors[sIdx % colors.length];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, i === activeYrIdx ? 5.2 : (sIdx === activeScIdx ? 4.3 : (sIdx === 2 ? 3.5 : 2.8)), 0, Math.PI * 2);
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

  function drawTrafficTimeseriesChart(canvas, tipEl, alt0Series, alt2Series, activeHour = 7, onPickHour = null, compareMeta = null) {
    if (!canvas || !alt0Series?.length) return;
    if (tsAnimRaf) { cancelAnimationFrame(tsAnimRaf); tsAnimRaf = 0; }
    const cmpLabel = compareMeta?.legend || "ALT-2 Rekomendasi (With Project)";
    const cmpTipLabel = compareMeta?.tip || "ALT-2 Rekomendasi (With)";
    const cmpColor = compareMeta?.color || "#0d9488";
    const { ctx, w, h, tc } = prepCanvas(canvas, 256);
    const pad = { l: 44, r: 18, t: 28, b: 30 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const yMax = 45;

    // Key crossover / divergence / peak nodes highlighted along the 24h curve
    const keyNodeMeta = {
      6: "Titik Divergensi Awal Sibuk",
      7: "Puncak Komuter Pagi",
      12: "Periode Sibuk Siang",
      17: "Puncak Kemacetan Sore",
      21: "Titik Temu Kembali Landai",
    };
    const keyHours = [6, 7, 12, 17, 21];

    const xOf = (hr) => pad.l + (hr / 23) * pw;
    const yOf = (spd) => pad.t + ph - (Math.min(yMax, Math.max(0, spd)) / yMax) * ph;

    let hoverHr = -1;
    let currentProg = prefersReducedMotion() ? 1 : 0;

    function renderFrame(prog) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = tc.bg;
      ctx.fillRect(0, 0, w, h);

      // Active hour band
      const ax = xOf(activeHour);
      ctx.fillStyle = tc.isDark ? "rgba(45,212,191,0.14)" : "rgba(13,148,136,0.10)";
      ctx.fillRect(ax - 9, pad.t, 18, ph);

      // Horizontal grid + Y labels
      ctx.font = "600 10px Calibri, sans-serif";
      for (let i = 0; i <= 3; i++) {
        const val = (yMax / 3) * i;
        const y = pad.t + ph - (val / yMax) * ph;
        ctx.strokeStyle = tc.grid;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillStyle = tc.muted;
        ctx.textAlign = "right";
        ctx.fillText(`${Math.round(val)} km/j`, pad.l - 6, y + 3);
      }

      // Animated left-to-right clip reveal
      ctx.save();
      const clipW = pad.l + pw * prog + 12;
      ctx.beginPath();
      ctx.rect(0, 0, clipW, h);
      ctx.clip();

      // Soft shaded benefit band between ALT-0 (red) and ALT-2 (teal)
      if (alt2Series?.length === alt0Series.length) {
        ctx.fillStyle = tc.isDark ? "rgba(45,212,191,0.15)" : "rgba(13,148,136,0.11)";
        ctx.beginPath();
        alt2Series.forEach((pt, i) => {
          const x = xOf(i), y = yOf(pt.avgSpeedKmh);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        for (let i = alt0Series.length - 1; i >= 0; i--) {
          ctx.lineTo(xOf(i), yOf(alt0Series[i].avgSpeedKmh));
        }
        ctx.closePath();
        ctx.fill();
      }

      const drawCurve = (series, color, lineW) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineW;
        ctx.lineJoin = "round";
        ctx.beginPath();
        series.forEach((pt, i) => {
          const x = xOf(i), y = yOf(pt.avgSpeedKmh);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      };

      drawCurve(alt0Series, "#dc2626", 2.4);
      if (alt2Series?.length) drawCurve(alt2Series, cmpColor, 2.7);

      // Draw crossover & key inflection nodes
      keyHours.forEach((kh) => {
        const p0 = alt0Series[kh];
        const p2 = alt2Series?.[kh];
        const x = xOf(kh);
        if (p0 && p2) {
          const y0 = yOf(p0.avgSpeedKmh);
          const y2 = yOf(p2.avgSpeedKmh);
          ctx.save();
          ctx.setLineDash([2, 2]);
          ctx.strokeStyle = tc.isDark ? "rgba(148,163,184,0.45)" : "rgba(15,23,42,0.22)";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, y2); ctx.lineTo(x, y0); ctx.stroke();
          ctx.restore();

          for (const [yy, col] of [[y0, "#dc2626"], [y2, cmpColor]]) {
            ctx.fillStyle = "#ffffff";
            ctx.beginPath(); ctx.arc(x, yy, 4.3, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.0;
            ctx.stroke();
          }
        }
      });

      // Active hour solid marker
      const ap0 = alt0Series[activeHour];
      const ap2 = alt2Series?.[activeHour];
      if (ap0) {
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.arc(ax, yOf(ap0.avgSpeedKmh), 4.8, 0, Math.PI * 2); ctx.fill();
      }
      if (ap2) {
        ctx.fillStyle = cmpColor;
        ctx.beginPath(); ctx.arc(ax, yOf(ap2.avgSpeedKmh), 5.0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Interactive hover crosshair & glowing rings
      if (hoverHr >= 0 && hoverHr < 24) {
        const hx = xOf(hoverHr);
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = tc.isDark ? "rgba(56,189,248,0.75)" : "rgba(2,132,199,0.65)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(hx, pad.t); ctx.lineTo(hx, pad.t + ph); ctx.stroke();
        ctx.restore();
        const hp0 = alt0Series[hoverHr];
        const hp2 = alt2Series?.[hoverHr];
        if (hp0) {
          ctx.fillStyle = "#dc2626";
          ctx.beginPath(); ctx.arc(hx, yOf(hp0.avgSpeedKmh), 6.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
        }
        if (hp2) {
          ctx.fillStyle = cmpColor;
          ctx.beginPath(); ctx.arc(hx, yOf(hp2.avgSpeedKmh), 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
        }
      }

      // X-axis hour ticks
      for (let hr = 0; hr < 24; hr += 3) {
        const x = xOf(hr);
        const hi = hr === activeHour || hr === hoverHr;
        ctx.fillStyle = hi ? "#0d9488" : tc.muted;
        ctx.font = hi ? "800 10px Calibri, sans-serif" : "600 10px Calibri, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${String(hr).padStart(2, "0")}:00`, x, h - 10);
      }

      // Legend
      ctx.textAlign = "left";
      ctx.font = "700 10px Calibri, sans-serif";
      ctx.fillStyle = "#dc2626";
      ctx.fillText("- ALT-0 Eksisting (Without Project)", pad.l, 15);
      ctx.fillStyle = cmpColor;
      ctx.fillText(`- ${cmpLabel}`, pad.l + 184, 15);
      ctx.fillStyle = tc.muted;
      ctx.fillText("○ Node Jam Sibuk", pad.l + 382, 15);
    }

    function updateHoverTip(hr, clientX, clientY) {
      if (!tipEl) return;
      if (hr < 0 || hr >= 24) { tipEl.hidden = true; return; }
      const p0 = alt0Series[hr] || { avgSpeedKmh: 30, avgCi: 1.1 };
      const p2 = alt2Series?.[hr] || { avgSpeedKmh: 32, avgCi: 1.0 };
      const diff = Number((p2.avgSpeedKmh - p0.avgSpeedKmh).toFixed(1));
      const pct = p0.avgSpeedKmh > 0 ? Math.round((diff / p0.avgSpeedKmh) * 100) : 0;
      const tag = keyNodeMeta[hr] || (hr >= 6 && hr <= 19 ? "Periode Operasional" : "Periode Lengang");
      tipEl.innerHTML = `
        <div class="cht-head"><span>Pukul ${String(hr).padStart(2, "0")}:00 WIB</span><span class="cht-tag">${tag}</span></div>
        <div class="cht-row"><span style="color:#dc2626;font-weight:700">ALT-0 Eksisting (Without)</span><strong>${fmtId(p0.avgSpeedKmh, 1)} km/j (CI ${fmtId(p0.avgCi, 2)})</strong></div>
        <div class="cht-row"><span style="color:${cmpColor};font-weight:700">${cmpTipLabel}</span><strong>${fmtId(p2.avgSpeedKmh, 1)} km/j (CI ${fmtId(p2.avgCi, 2)})</strong></div>
        <div class="cht-row"><span>Kenaikan Kecepatan</span><strong style="color:var(--accent-green)">${diff >= 0 ? "+" : ""}${fmtId(diff, 1)} km/j (${diff >= 0 ? "+" : ""}${pct}%)</strong></div>
        <div class="cht-foot">Klik node jam untuk sinkronisasi langsung ke peta 3D</div>`;
      tipEl.hidden = false;
      const stageRect = canvas.getBoundingClientRect();
      const relX = clientX - stageRect.left;
      const relY = clientY - stageRect.top;
      const tipW = tipEl.offsetWidth || 225;
      const tipH = tipEl.offsetHeight || 96;
      const left = relX + 14 + tipW > stageRect.width ? Math.max(6, relX - tipW - 12) : Math.min(stageRect.width - tipW - 6, relX + 14);
      const top = Math.max(6, Math.min(stageRect.height - tipH - 6, relY - tipH * 0.45));
      tipEl.style.left = `${Math.round(left)}px`;
      tipEl.style.top = `${Math.round(top)}px`;
    }

    if (currentProg >= 1) {
      renderFrame(1);
    } else {
      const t0 = performance.now();
      const dur = 620;
      const tick = (now) => {
        const raw = Math.min(1, (now - t0) / dur);
        currentProg = 1 - Math.pow(1 - raw, 3);
        renderFrame(currentProg);
        if (raw < 1) tsAnimRaf = requestAnimationFrame(tick);
        else tsAnimRaf = 0;
      };
      tsAnimRaf = requestAnimationFrame(tick);
    }

    canvas.onpointermove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const rx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
      const hr = Math.max(0, Math.min(23, Math.round(((rx - pad.l) / Math.max(1, pw)) * 23)));
      if (hr !== hoverHr) {
        hoverHr = hr;
        renderFrame(currentProg);
      }
      updateHoverTip(hr, e.clientX, e.clientY);
    };
    canvas.onpointerleave = () => {
      hoverHr = -1;
      if (tipEl) tipEl.hidden = true;
      renderFrame(currentProg);
    };
    canvas.onclick = () => {
      if (hoverHr >= 0 && typeof onPickHour === "function") onPickHour(hoverHr);
    };
  }

  function drawTc7DaysChart(canvas, tipEl, wk7, activeDay = "avg7", nodeKey = "koridor", onPickDay = null) {
    if (!canvas || !wk7?.days) return;
    if (tcAnimRaf) { cancelAnimationFrame(tcAnimRaf); tcAnimRaf = 0; }
    const { ctx, w, h, tc } = prepCanvas(canvas, 236);
    const pad = { l: 48, r: 16, t: 32, b: 28 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const dayKeys = wk7.day_order || Object.keys(wk7.days);
    const kField = nodeKey === "ksu" ? "ksu_kend" : nodeKey === "rs" ? "rs_kend" : "total_kend";
    const sField = nodeKey === "ksu" ? "ksu_smp" : nodeKey === "rs" ? "rs_smp" : "total_smp";

    let maxVal = 1000;
    const series = dayKeys.map((dk) => {
      const d = wk7.days[dk];
      const pagi = Number(d?.sessions?.pagi?.subtotal?.[kField] || 0);
      const siang = Number(d?.sessions?.siang?.subtotal?.[kField] || 0);
      const sore = Number(d?.sessions?.sore?.subtotal?.[kField] || 0);
      const pagiSmp = Number(d?.sessions?.pagi?.subtotal?.[sField] || 0);
      const siangSmp = Number(d?.sessions?.siang?.subtotal?.[sField] || 0);
      const soreSmp = Number(d?.sessions?.sore?.subtotal?.[sField] || 0);
      maxVal = Math.max(maxVal, pagi, siang, sore);
      return { id: dk, label: d?.label || dk, short: d?.short || dk, vals: [pagi, siang, sore], smps: [pagiSmp, siangSmp, soreSmp] };
    });
    const yMax = Math.ceil((maxVal * 1.24) / 1000) * 1000;
    const avgBySes = [0, 1, 2].map((k) => series.reduce((a, b) => a + b.vals[k], 0) / Math.max(1, series.length));

    const slotW = pw / Math.max(1, series.length);
    const bw = Math.max(8, Math.min(20, (slotW - 14) / 3));
    const cols = ["#0284c7", "#f59e0b", "#0d9488"];
    const sesNames = ["Pagi (06:00-09:00)", "Siang (11:00-14:00)", "Sore (16:00-19:00)"];

    const barRects = [];
    let hoverHit = null;
    let currentElapsed = prefersReducedMotion() ? 1000 : 0;

    function renderFrame(elapsedMs) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = tc.bg;
      ctx.fillRect(0, 0, w, h);

      ctx.font = "600 10px Calibri, sans-serif";
      for (let i = 0; i <= 4; i++) {
        const v = (yMax / 4) * i;
        const y = pad.t + ph - (i / 4) * ph;
        ctx.strokeStyle = tc.grid;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillStyle = tc.muted;
        ctx.textAlign = "right";
        ctx.fillText(Math.round(v).toLocaleString("id-ID"), pad.l - 6, y + 3);
      }

      barRects.length = 0;
      series.forEach((it, idx) => {
        const gx = pad.l + idx * slotW + slotW * 0.5;
        if (activeDay === it.id) {
          ctx.fillStyle = tc.isDark ? "rgba(45,212,191,0.14)" : "rgba(13,148,136,0.10)";
          ctx.fillRect(pad.l + idx * slotW + 2, pad.t, slotW - 4, ph);
        }
        const localT = Math.max(0, Math.min(1, (elapsedMs - idx * 38) / 520));
        const ease = 1 - Math.pow(1 - localT, 3);

        it.vals.forEach((v, k) => {
          const fullBh = (v / yMax) * ph;
          const bh = fullBh * ease;
          const bx = gx - (bw * 1.5 + 2) + k * (bw + 2);
          const by = pad.t + ph - bh;
          const isHov = hoverHit && hoverHit.dayIdx === idx && hoverHit.sesIdx === k;

          ctx.fillStyle = cols[k];
          ctx.beginPath(); ctx.roundRect(bx, by, bw, Math.max(1, bh), [3, 3, 0, 0]); ctx.fill();
          if (isHov) {
            ctx.strokeStyle = tc.isDark ? "#ffffff" : "#0f172a";
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }

          barRects.push({
            x: bx, y: pad.t + ph - fullBh, w: bw, h: fullBh,
            dayIdx: idx, sesIdx: k, item: it, val: v, smp: it.smps[k],
          });

          // Crisp compact value label above every single bar once rise passes 60%
          if (ease > 0.6) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (ease - 0.6) / 0.4);
            ctx.font = isHov ? "800 9px Calibri, sans-serif" : "700 8.2px Calibri, sans-serif";
            ctx.fillStyle = isHov ? (tc.isDark ? "#ffffff" : "#0f172a") : tc.text;
            ctx.textAlign = "center";
            ctx.fillText(fmtCompactK(v), bx + bw * 0.5, by - 4);
            ctx.restore();
          }
        });

        ctx.fillStyle = activeDay === it.id ? "#0d9488" : tc.text;
        ctx.font = activeDay === it.id ? "800 10px Calibri, sans-serif" : "600 10px Calibri, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(it.short, gx, h - 9);
      });

      const avgSore = avgBySes[2];
      const avgY = pad.t + ph - (avgSore / yMax) * ph;
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(pad.l, avgY); ctx.lineTo(w - pad.r, avgY); ctx.stroke();
      ctx.restore();

      ctx.font = "700 10px Calibri, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = cols[0]; ctx.fillText("■ Pagi (06-09)", pad.l, 15);
      ctx.fillStyle = cols[1]; ctx.fillText("■ Siang (11-14)", pad.l + 94, 15);
      ctx.fillStyle = cols[2]; ctx.fillText("■ Sore (16-19)", pad.l + 194, 15);
      ctx.fillStyle = "#dc2626"; ctx.fillText(`-- Rerata Sore (${Math.round(avgSore).toLocaleString("id-ID")})`, pad.l + 290, 15);
    }

    function showBarTip(hit, clientX, clientY) {
      if (!tipEl) return;
      if (!hit) { tipEl.hidden = true; return; }
      const avg = avgBySes[hit.sesIdx] || 1;
      const pctDiff = ((hit.val - avg) / avg) * 100;
      const pctStr = `${pctDiff >= 0 ? "+" : ""}${pctDiff.toFixed(1).replace(".", ",")}% vs rerata 7H`;
      tipEl.innerHTML = `
        <div class="cht-head"><span>${hit.item.label}</span><span class="cht-tag">${sesNames[hit.sesIdx]}</span></div>
        <div class="cht-row"><span>Volume 3 Jam</span><strong>${Math.round(hit.val).toLocaleString("id-ID")} kend</strong></div>
        <div class="cht-row"><span>Konversi PKJI 2023</span><strong>${fmtId(hit.smp, 1)} smp</strong></div>
        <div class="cht-row"><span>Variasi Harian</span><strong style="color:${pctDiff >= 0 ? "var(--accent-amber)" : "var(--accent-green)"}">${pctStr}</strong></div>
        <div class="cht-foot">Klik batang untuk menampilkan rincian hari ${hit.item.label}</div>`;
      tipEl.hidden = false;
      const stageRect = canvas.getBoundingClientRect();
      const relX = clientX - stageRect.left;
      const relY = clientY - stageRect.top;
      const tipW = tipEl.offsetWidth || 215;
      const tipH = tipEl.offsetHeight || 96;
      const left = relX + 14 + tipW > stageRect.width ? Math.max(6, relX - tipW - 12) : Math.min(stageRect.width - tipW - 6, relX + 14);
      const top = Math.max(6, Math.min(stageRect.height - tipH - 6, relY - tipH * 0.45));
      tipEl.style.left = `${Math.round(left)}px`;
      tipEl.style.top = `${Math.round(top)}px`;
    }

    if (currentElapsed >= 1000) {
      renderFrame(1000);
    } else {
      const t0 = performance.now();
      const totalDur = 760;
      const tick = (now) => {
        currentElapsed = now - t0;
        renderFrame(currentElapsed);
        if (currentElapsed < totalDur) tcAnimRaf = requestAnimationFrame(tick);
        else { currentElapsed = 1000; renderFrame(1000); tcAnimRaf = 0; }
      };
      tcAnimRaf = requestAnimationFrame(tick);
    }

    canvas.onpointermove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
      const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
      let hit = null;
      for (const b of barRects) {
        if (mx >= b.x - 2 && mx <= b.x + b.w + 2 && my >= Math.max(pad.t, b.y - 16) && my <= pad.t + ph + 4) {
          hit = b;
          break;
        }
      }
      if (hit !== hoverHit) {
        hoverHit = hit;
        renderFrame(currentElapsed);
      }
      showBarTip(hit, e.clientX, e.clientY);
    };
    canvas.onpointerleave = () => {
      hoverHit = null;
      if (tipEl) tipEl.hidden = true;
      renderFrame(currentElapsed);
    };
    canvas.onclick = () => {
      if (hoverHit && typeof onPickDay === "function") onPickDay(hoverHit.item.id);
    };
  }

  /* ------------------------------------------------------------------------
     6-Tab Renderers (Proyeksi, Ruas, Ekonomi, MCA, VISSIM, Kemacetan + TC 7H)
     ------------------------------------------------------------------------ */
  function renderTabContent() {
    const body = document.getElementById("dashboardBody");
    const ssot = window.SIM3D.SSOT.ssot;
    const meta = window.SIM3D.SSOT.meta || {};
    if (!body || !ssot) return;
    const appCfg = window.SIM3D.App?.getConfig?.() || { scenario: "alt0", year: "2026", period: "pagi" };
    const activeSc = appCfg.scenario || "alt0";
    const scKeys = ["alt0", "alt1", "alt2", "alt3"];
    const activeScIdx = Math.max(0, scKeys.indexOf(activeSc));
    const scShortNames = ["ALT-0", "ALT-1", "ALT-2", "ALT-3"];
    const scFullNames = [
      "ALT-0 Eksisting",
      "ALT-1 MRLL + Teluk Halte",
      "ALT-2 Rekomendasi",
      "ALT-3 Pelebaran Mayor",
    ];
    const scColors = ["#ef4444", "#f59e0b", "#0d9488", "#3b82f6"];
    const activeScShort = scShortNames[activeScIdx] || "ALT-0";
    const activeScFull = scFullNames[activeScIdx] || "ALT-0 Eksisting";
    const cmpSc = activeSc === "alt0" ? "alt2" : activeSc;
    const cmpIdx = Math.max(1, scKeys.indexOf(cmpSc));
    const cmpShort = scShortNames[cmpIdx];
    const cmpFull = scFullNames[cmpIdx];
    const cmpColor = scColors[cmpIdx];
    const activeYear = String(appCfg.year || "2026");
    const dynHr = window.SIM3D.App?.getEngine?.()?.state?.dynamicHour ?? 7;
    const activeHour = window.SIM3D.SSOT.getRepresentativeHour
      ? window.SIM3D.SSOT.getRepresentativeHour(appCfg.period || "pagi", dynHr)
      : 7;

    // Update Mini Dashboard title with active scenario & year
    const drawerH2 = document.querySelector("#dashboardDrawer .drawer-title-group h2");
    if (drawerH2) {
      drawerH2.textContent = `Mini Dashboard Analitik: Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (${activeScShort} · ${activeYear})`;
    }

    if (activeTab === "proyeksi") {
      const projRs = ssot.proyeksi || [];
      const projKsu = ssot.proyeksi_ksu || [];
      const rs0 = projRs[0] || {};
      const rsCmp = projRs[cmpIdx] || projRs[2] || {};
      const ksuCmp = projKsu[cmpIdx] || projKsu[2] || {};
      const yrCols = ["2026", "2031", "2036", "2041", "2046"];
      const clsYr = (y) => (y === activeYear ? "col-active-year" : "");

      const makeRows = (rows) => rows.map((p, i) => `
        <tr class="${i === activeScIdx ? "row-best" : ""}">
          <td>${["ALT-0 (Without)", "ALT-1 (MRLL)", "ALT-2 [Rekomendasi]", "ALT-3 (Pelebaran)"][i] || normLbl(p.skenario)}${i === activeScIdx ? " &bull;" : ""}</td>
          ${yrCols.map((y) => `<td class="${clsYr(y)}">${y === "2046" || y === activeYear ? `<strong>${mTip("dj", fmtId(p[`dj_${y}`], 3))}</strong>` : mTip("dj", fmtId(p[`dj_${y}`], 3))}</td>`).join("")}
          <td>${mTip("antrean", `${fmtId(p.q_len_2046_m, 1)} m`)}</td>
          <td><span class="badge-los ${losClass(p.los_2026)}">${p.los_2026}</span> &rarr; <span class="badge-los ${losClass(p.los_2046)}">${p.los_2046}</span></td>
        </tr>`).join("");

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>DJ R. Saleh ${activeYear} (ALT-0 &rarr; ${cmpShort})</span><strong style="color:var(--accent-green)">${mTip("dj", `${fmtId(rs0[`dj_${activeYear}`], 3)} &rarr; ${fmtId(rsCmp[`dj_${activeYear}`], 3)}`)}</strong></div>
            <div class="dash-kpi"><span>DJ R. Saleh 2046 (ALT-0 &rarr; ${cmpShort})</span><strong style="color:var(--accent-green)">${mTip("dj", `${fmtId(rs0.dj_2046, 3)} (${rs0.los_2046}) &rarr; ${fmtId(rsCmp.dj_2046, 3)} (${rsCmp.los_2046})`)}</strong></div>
            <div class="dash-kpi"><span>Antrean R. Saleh 2046 (${cmpShort}, Batas 261,99 m)</span><strong style="color:${Number(rsCmp.q_len_2046_m) > 261.99 ? "var(--accent-red)" : "var(--accent-green)"}">${mTip("antrean", `${fmtId(rs0.q_len_2046_m, 1)} m &rarr; ${fmtId(rsCmp.q_len_2046_m, 1)} m`)}</strong></div>
            <div class="dash-kpi"><span>DJ Simpang KSU 2026 &rarr; 2046 (${cmpShort})</span><strong>${mTip("dj", `${fmtId(ksuCmp.dj_2026, 3)} (${ksuCmp.los_2026}) &rarr; ${fmtId(ksuCmp.dj_2046, 3)} (${ksuCmp.los_2046})`)}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Proyeksi DJ Simpang Raden Saleh (2026-2046 &middot; ${activeScShort} &middot; ${activeYear})</h3>
              <canvas id="chartProjRs" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Proyeksi Simpang Raden Saleh">
                <table class="dash-table">
                  <thead><tr><th>Skenario</th>${yrCols.map((y) => `<th class="${clsYr(y)}">DJ ${y.slice(-2)}</th>`).join("")}<th>PA 46</th><th>LOS</th></tr></thead>
                  <tbody>${makeRows(projRs)}</tbody>
                </table>
              </div>
            </div>
            <div class="dash-card">
              <h3>Proyeksi DJ Simpang KSU / Parung Serab (2026-2046 &middot; ${activeScShort} &middot; ${activeYear})</h3>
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

      drawProjectionLineChart(document.getElementById("chartProjRs"), projRs, 1.65, activeYear, activeScIdx);
      drawProjectionLineChart(document.getElementById("chartProjKsu"), projKsu, 1.45, activeYear, activeScIdx);
    } else if (activeTab === "ruas") {
      const ruas = ssot.kinerja_ruas_2026 || [];
      const hamb = ssot.hambatan || [];
      const ht = ssot.hambatan_total || {};
      const t24 = ssot.totals_24h || {};
      const ruasScMulMap = { alt0: 1.0, alt1: 0.90, alt2: 0.78, alt3: 0.64 };
      const scM = ruasScMulMap[activeSc] ?? 1.0;
      const yrMulR = window.SIM3D.SSOT?.getYearGrowthFactor?.(activeYear) || 1.0;
      const ruasAdj = ruas.map((r) => {
        const baseVc = Number(r.vc_ratio ?? r.vc ?? 0.5);
        const vcEff = Number((baseVc * yrMulR * scM).toFixed(3));
        const losEff = vcEff <= 0.45 ? "B" : vcEff <= 0.7 ? "C" : vcEff <= 0.85 ? "D" : vcEff <= 1.0 ? "E" : "F";
        return { ...r, vcEff, losEff };
      });
      const linkSeg = ruasAdj.find((r) => String(r.segmen || "").toLowerCase().includes("penghubung")) || ruasAdj[0] || {};
      const hsEks = ht.skor_eksisting || 748;
      const hsTerk = ht.skor_terkelola || 322;
      const hsAktif = activeSc === "alt0" ? hsEks : activeSc === "alt1" ? hsEks * 0.60 : activeSc === "alt2" ? hsTerk : hsTerk * 0.85;
      const dropPct = ht.skor_eksisting ? (((hsEks - hsAktif) / hsEks) * 100).toFixed(1).replace(".", ",") : "0,0";

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>LHR Koridor Jl. Tole Iskandar (24 Jam)</span><strong>${mTip("volume_lhr", `${fmtId(t24.total_kend)} kend/hari`)}</strong></div>
            <div class="dash-kpi"><span>Arus Puncak Sore (17:00-18:00)</span><strong>${mTip("volume_lhr", `${fmtId(t24.peak_kend)} kend/j (${fmtId(t24.peak_smp, 1)} smp)`)}</strong></div>
            <div class="dash-kpi"><span>V/C Segmen Penghubung (${activeScShort} &middot; ${activeYear})</span><strong style="color:${linkSeg.vcEff >= 0.85 ? "var(--accent-red)" : linkSeg.vcEff >= 0.7 ? "var(--accent-amber)" : "var(--accent-green)"}">${mTip("ruas_vc", `${fmtId(linkSeg.vcEff, 3)} (LOS ${linkSeg.losEff})`)}</strong></div>
            <div class="dash-kpi"><span>Hambatan Samping (${activeScShort}${activeSc !== "alt0" ? `, Turun ${dropPct}%` : ""})</span><strong style="color:${hsAktif >= 500 ? "var(--accent-red)" : "var(--accent-green)"}">${mTip("hambatan_samping", `${fmtId(hsEks, 1)} &rarr; ${fmtId(hsAktif, 1)}`)}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Kinerja Segmen Ruas 2/2-TT (${activeScShort} &middot; Tahun ${activeYear})</h3>
              <canvas id="chartRuas" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Kinerja Ruas 2/2-TT">
                <table class="dash-table">
                  <thead><tr><th>Segmen Ruas</th><th>Tipe</th><th>C (smp)</th><th>V/C Eks</th><th>V/C (${activeScShort})</th><th>LOS</th></tr></thead>
                  <tbody>
                    ${ruasAdj.map((r) => `
                      <tr>
                        <td>${r.segmen}</td><td>${r.tipe}</td>
                        <td>${mTip("ruas_vc", fmtId(r.c_smp, 0))}</td><td>${mTip("ruas_vc", fmtId(r.vc_ratio, 3))}</td><td><strong>${mTip("ruas_vc", fmtId(r.vcEff, 3))}</strong></td>
                        <td><span class="badge-los ${losClass(r.losEff)}">${r.losEff}</span></td>
                      </tr>`).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="dash-card">
              <h3>Profil Arus 24 Jam &amp; Mitigasi Hambatan Samping (${activeScShort})</h3>
              <canvas id="chartHourly24" class="dash-canvas"></canvas>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Hambatan Samping">
                <table class="dash-table">
                  <thead><tr><th>Komponen Hambatan</th><th>Eksisting</th><th>Terkelola</th><th>Mitigasi Penanganan</th></tr></thead>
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
        ruasAdj.map((r) => ({ label: r.segmen, val: r.vcEff, dec: 3, color: r.vcEff >= 0.85 ? "#dc2626" : r.vcEff >= 0.70 ? "#f59e0b" : "#0284c7" })),
        Math.max(0.95, ...ruasAdj.map((r) => r.vcEff)), "", -1, { val: 0.85, label: "Batas V/C 0,85" }
      );
      drawHourly24Chart(document.getElementById("chartHourly24"), ssot.hourly_24h || [], activeHour);
    } else if (activeTab === "ekonomi") {
      const ek = ssot.ekonomi || [];
      const sens = ssot.sensitivitas || [];
      const alt2 = ek[1] || {};
      const activeEkIdx = activeScIdx > 0 ? activeScIdx - 1 : -1;
      const actEk = activeEkIdx >= 0 ? (ek[activeEkIdx] || alt2) : null;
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

      const isActLayak = actEk ? (Number(actEk.bcr) >= 1 && Number(actEk.npv) > 0) : false;
      const kpiStripEcon = actEk
        ? `
          <div class="dash-kpi"><span>Investasi ${activeScShort} (${activeSc === "alt3" ? "1.450 m&sup2; Lahan" : "0 m&sup2; Lahan"})</span><strong>${mTip("rab_investasi", fmtRpM(actEk.investasi))}</strong></div>
          <div class="dash-kpi"><span>NPV ${activeScShort} (20 Thn, SDR 10%)</span><strong style="color:${isActLayak ? "var(--accent-green)" : "var(--accent-red)"}">${mTip("ekonomi_npv", fmtRpM(actEk.npv))}</strong></div>
          <div class="dash-kpi"><span>BCR &amp; IRR ${activeScShort}</span><strong style="color:${isActLayak ? "var(--accent-green)" : "var(--accent-red)"}">${mTip("ekonomi_bcr", `BCR ${fmtId(actEk.bcr, 2)} | IRR ${fmtId(actEk.irr_pct, 1)}%`)}</strong></div>
          <div class="dash-kpi"><span>Status Kelayakan (${activeScShort})</span><strong style="color:${isActLayak ? "var(--accent-green)" : "var(--accent-red)"}">${mTip("sensitivitas", isActLayak ? `${actEk.status}${activeSc === "alt2" ? ` (6/6 Min BCR ${fmtId(minBcr, 2)})` : ""}` : `${actEk.status} (BCR < 1,0)`)}</strong></div>`
        : `
          <div class="dash-kpi"><span>Investasi ALT-0 (Baseline)</span><strong>${mTip("rab_investasi", "Rp0,00 M (Tanpa Intervensi)")}</strong></div>
          <div class="dash-kpi"><span>NPV Rekomendasi ALT-2 (20 Thn)</span><strong style="color:var(--accent-green)">${mTip("ekonomi_npv", fmtRpM(alt2.npv))}</strong></div>
          <div class="dash-kpi"><span>BCR &amp; IRR Rekomendasi ALT-2</span><strong style="color:var(--accent-green)">${mTip("ekonomi_bcr", `BCR ${fmtId(alt2.bcr, 2)} | IRR ${fmtId(alt2.irr_pct, 1)}%`)}</strong></div>
          <div class="dash-kpi"><span>Ketahanan 6 Uji Sensitivitas (ALT-2)</span><strong style="color:var(--accent-green)">${mTip("sensitivitas", `6/6 Layak (Min BCR ${fmtId(minBcr, 2)})`)}</strong></div>`;

      const sensNote = activeSc !== "alt2"
        ? `<div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:0.35rem">Catatan jujur: Database Kajian menguji kepekaan 6 skenario pada <strong>ALT-2 Rekomendasi</strong>. Skenario aktif <strong>${activeScShort}</strong> pada kondisi dasar berstatus <strong>${actEk ? actEk.status : "Baseline Rp0 (Without Project)"}</strong>.</div>`
        : "";

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">${kpiStripEcon}</div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Perbandingan Kelayakan Ekonomi 20 Tahun (Aktif: ${activeScShort})</h3>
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
                      <tr class="${i === activeEkIdx || (activeEkIdx < 0 && i === 1) ? "row-best" : ""}">
                        <td>${normLbl(e.alternatif)}${i === activeEkIdx ? " &bull;" : ""}</td>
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
              ${sensNote}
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
        4.5, "", activeEkIdx >= 0 ? activeEkIdx : 1, { val: 1.0, label: "Batas Layak BCR = 1,0" }
      );
      drawHorizontalBars(
        document.getElementById("chartSensitivitas"),
        sens.map((s, i) => ({ label: s.skenario, val: s.bcr, dec: 2, color: i === 0 ? "#0d9488" : "#0284c7" })),
        3.8, "", 0, { val: 1.0, label: "BCR 1,0" }
      );
    } else if (activeTab === "mca") {
      const mca = ssot.mca_kriteria || [];
      const mt = ssot.mca_totals || {};
      const mcaHlStyle = ' style="color:var(--accent-green);font-weight:800;background:rgba(13,148,136,0.10)"';
      const mcaBarIdx = activeSc === "alt2" ? 0 : activeSc === "alt3" ? 1 : activeSc === "alt1" ? 2 : 0;
      const kpiActiveStyle = ' style="outline:2px solid var(--accent-blue);border-radius:8px"';

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"${activeSc === "alt2" ? kpiActiveStyle : ""}><span>Peringkat #1 - ALT-2 [Rekomendasi]${activeSc === "alt2" ? " · Aktif" : ""}</span><strong style="color:var(--accent-green)">${mTip("mca_skor", `${fmtId(mt.alt2, 2)} / 5,00`)}</strong></div>
            <div class="dash-kpi"${activeSc === "alt3" ? kpiActiveStyle : ""}><span>Peringkat #2 - ALT-3 (Pelebaran)${activeSc === "alt3" ? " · Aktif" : ""}</span><strong style="${activeSc === "alt3" ? "color:var(--accent-blue)" : ""}">${mTip("mca_skor", `${fmtId(mt.alt3, 2)} / 5,00`)}</strong></div>
            <div class="dash-kpi"${activeSc === "alt1" ? kpiActiveStyle : ""}><span>Peringkat #3 - ALT-1 (MRLL)${activeSc === "alt1" ? " · Aktif" : ""}</span><strong style="${activeSc === "alt1" ? "color:var(--accent-amber)" : ""}">${mTip("mca_skor", `${fmtId(mt.alt1, 2)} / 5,00`)}</strong></div>
            <div class="dash-kpi"${activeSc === "alt0" ? kpiActiveStyle : ""}><span>Skor Baseline ALT-0${activeSc === "alt0" ? " · Aktif" : ""}</span><strong>${mTip("mca_skor", `${fmtId(mt.alt0 ?? 2.45, 2)} / 5,00`)}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card">
              <h3>Peringkat Total Multi-Criteria Analysis (MCA 7 Kriteria · Aktif: ${activeScShort})</h3>
              <canvas id="chartMca" class="dash-canvas"></canvas>
            </div>
            <div class="dash-card">
              <h3>Matriks Skor Terbobot MCA Bina Marga (Aktif: ${activeScShort})</h3>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel MCA 7 Kriteria">
                <table class="dash-table">
                  <thead><tr><th>Kriteria Evaluasi</th><th>Bobot</th><th${activeSc === "alt1" ? ' class="col-active-year"' : ""}>ALT-1</th><th${activeSc === "alt2" ? ' class="col-active-year"' : ""}>ALT-2</th><th${activeSc === "alt3" ? ' class="col-active-year"' : ""}>ALT-3</th></tr></thead>
                  <tbody>
                    ${mca.map((k) => `
                      <tr>
                        <td>${k.kriteria}</td><td>${Math.round(k.bobot * 100)}%</td>
                        <td${activeSc === "alt1" ? mcaHlStyle : ""}>${mTip("mca_skor", fmtId(k.alt1, 1))}</td>
                        <td${activeSc === "alt2" ? mcaHlStyle : ' style="font-weight:700"'}>${mTip("mca_skor", fmtId(k.alt2, 1))}</td>
                        <td${activeSc === "alt3" ? mcaHlStyle : ""}>${mTip("mca_skor", fmtId(k.alt3, 1))}</td>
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
      ], 5.0, " / 5", mcaBarIdx);
    } else if (activeTab === "vissim") {
      const rambu = ssot.rambu_rows || [];
      const scDef = window.SIM3D.SSOT?.getScenarioDefaults?.(activeSc) || {};
      const sigTxt = scDef.apillEnabled
        ? `S = ${scDef.cycleLen || 80}d (Offset ${scDef.offsetSec || 22}d, Pelican ${scDef.pelicanSec || 5}d)`
        : activeSc === "alt0"
          ? "Tak Bersinyal (3 Juru Parkir)"
          : "Tak Bersinyal (2 Juru Parkir + MRLL)";

      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Model Car-Following VISSIM</span><strong>${mTip("vissim_geh", "Wiedemann-74 Urban")}</strong></div>
            <div class="dash-kpi"><span>Target Validasi Lapangan</span><strong>${mTip("vissim_geh", "5 Random Seed | GEH < 5,0")}</strong></div>
            <div class="dash-kpi"><span>Pengaturan Simpang (${activeScShort})</span><strong>${mTip("pelican_apill", sigTxt)}</strong></div>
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
      const wk7 = window.SIM3D.App?.getWeeklyTc7d?.();
      const gmSnap = window.SIM3D.App?.getGmapsSnapshot?.();
      const curHr = Number(appCfg.gmapsHour ?? 7);
      const gmBase = window.SIM3D.App?.getGmapsSnapshot?.(curHr, "alt0", "scenario");
      const gmCmp = window.SIM3D.App?.getGmapsSnapshot?.(curHr, cmpSc, "scenario");
      const profKey = appCfg.gmapsProfile || "peak_observed";
      const prof = gmData?.profiles?.[profKey];
      const segs = gmData?.segments || [];
      const keyHours = [6, 7, 8, 9, 10, 12, 14, 16, 17, 18, 20, 22];

      const alt0Series = [];
      const cmpSeries = [];
      for (let h = 0; h < 24; h++) {
        alt0Series.push(window.SIM3D.App?.getGmapsSnapshot?.(h, "alt0", "scenario") || { avgSpeedKmh: 30, avgCi: 1.1 });
        cmpSeries.push(window.SIM3D.App?.getGmapsSnapshot?.(h, cmpSc, "scenario") || { avgSpeedKmh: 35, avgCi: 1.0 });
      }

      const lvlWord = (l) => (l >= 4 ? "Macet" : l === 3 ? "Padat" : l === 2 ? "Ramai" : "Lancar");
      const lvlLong = (l) => (l >= 4 ? "Macet Parah (CI > 2,60)" : l === 3 ? "Padat (CI 1,76-2,60)" : l === 2 ? "Ramai (CI 1,26-1,75)" : "Lancar (CI <= 1,25)");
      const lvlFromCi = (ci) => (ci <= 1.25 ? 1 : ci <= 1.75 ? 2 : ci <= 2.60 ? 3 : 4);
      const escAttr = (s) => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const sesDefs = [
        { id: "pagi", label: "Pagi (06-09)", hours: [6, 7, 8], jump: 7 },
        { id: "siang", label: "Siang (11-14)", hours: [11, 12, 13], jump: 12 },
        { id: "sore", label: "Sore (16-19)", hours: [16, 17, 18], jump: 17 },
        { id: "malam", label: "Malam (19-22)", hours: [19, 20, 21, 22], jump: 20 },
      ];

      let matrixHeadHtml = "";
      let matrixBodyHtml = "";
      if (matrixViewMode === "sessions") {
        matrixHeadHtml = `<tr><th>Ruas &amp; Arah Koridor</th>${sesDefs.map((s) => `<th class="${s.hours.includes(curHr) ? "col-active-year" : ""}">${s.label}</th>`).join("")}</tr>`;
        matrixBodyHtml = segs.map((sd) => {
          const vbKmh = Number(sd.freeFlowKmh || 38);
          const cells = sesDefs.map((s) => {
            let spdSum = 0, ciSum = 0, spd0Sum = 0, spdCmpSum = 0;
            const hrParts = [];
            for (const h of s.hours) {
              const sn = window.SIM3D.App?.getGmapsSnapshot?.(h, activeSc, appCfg.gmapsMode || "scenario");
              const sn0 = window.SIM3D.App?.getGmapsSnapshot?.(h, "alt0", "scenario");
              const snC = window.SIM3D.App?.getGmapsSnapshot?.(h, cmpSc, "scenario");
              const c = sn?.segments?.[sd.id] || { lvl: 1, spdKmh: 35, ci: 1.0 };
              const c0 = sn0?.segments?.[sd.id] || c;
              const cC = snC?.segments?.[sd.id] || c;
              spdSum += c.spdKmh; ciSum += c.ci; spd0Sum += c0.spdKmh; spdCmpSum += cC.spdKmh;
              hrParts.push(`${String(h).padStart(2, "0")}:00 (${fmtId(c.spdKmh, 1)} km/j)`);
            }
            const avgSpd = Math.round(spdSum / s.hours.length);
            const avgSpd0 = Math.round(spd0Sum / s.hours.length);
            const avgSpdC = Math.round(spdCmpSum / s.hours.length);
            const avgCiNum = ciSum / s.hours.length;
            const avgCi = avgCiNum.toFixed(2).replace(".", ",");
            const sesLvl = lvlFromCi(avgCiNum);
            const diff0C = avgSpdC - avgSpd0;
            const isNow = s.hours.includes(curHr) ? " is-now" : "";
            const tipTitle = `${sd.friendlyName || sd.nama} - ${s.label} (${activeScShort})`;
            const tipBody = [
              `Arti angka "${lvlWord(sesLvl)} · ${avgSpd} km/j" (${activeScShort}): kecepatan rerata kendaraan ${avgSpd} km/jam (turun dari arus bebas ${fmtId(vbKmh, 1)} km/jam), menghasilkan Indeks Kemacetan CI = ${avgCi} -> ${lvlLong(sesLvl)}.`,
              `Rincian per jam: ${hrParts.join(" · ")}.`,
              `Perbandingan: ALT-0 Eksisting (Without Project) ${avgSpd0} km/j dibanding ${cmpFull} ${avgSpdC} km/j (${diff0C >= 0 ? "+" : ""}${diff0C} km/j).`,
              `Klik tombol ini untuk menyinkronkan peta 3D ke sesi ${s.label}.`,
            ].join("\n");
            return `<td><button type="button" class="gm-ses-pill lvl${sesLvl}${isNow} status-tip" data-jump-hour="${s.jump}" data-tip-title="${escAttr(tipTitle)}" data-tip="${escAttr(tipBody)}" data-tip-refs="pkji2023,pm96"><span>${lvlWord(sesLvl)}</span>&middot;<strong>${avgSpd} km/j</strong></button></td>`;
          }).join("");
          return `<tr><td><div class="gm-seg-title"><strong>${sd.friendlyName || sd.short}</strong><small>${sd.dirLabel || ""}</small></div></td>${cells}</tr>`;
        }).join("");
      } else {
        matrixHeadHtml = `<tr><th>Ruas Koridor</th>${keyHours.map((h) => `<th class="${h === curHr ? "col-active-year" : ""}">${String(h).padStart(2, "0")}</th>`).join("")}</tr>`;
        matrixBodyHtml = segs.map((sd) => {
          const vbKmh = Number(sd.freeFlowKmh || 38);
          const cells = keyHours.map((h) => {
            const sn = window.SIM3D.App?.getGmapsSnapshot?.(h, activeSc, appCfg.gmapsMode || "scenario");
            const sn0 = window.SIM3D.App?.getGmapsSnapshot?.(h, "alt0", "scenario");
            const snC = window.SIM3D.App?.getGmapsSnapshot?.(h, cmpSc, "scenario");
            const cell = sn?.segments?.[sd.id] || { lvl: 1, spdKmh: 35, ci: 1.0 };
            const c0 = sn0?.segments?.[sd.id] || cell;
            const cC = snC?.segments?.[sd.id] || cell;
            const cLvl = lvlFromCi(cell.ci);
            const diff0C = Number((cC.spdKmh - c0.spdKmh).toFixed(1));
            const nowCls = h === curHr ? " is-now" : "";
            const tipTitle = `${sd.friendlyName || sd.nama} - Pukul ${String(h).padStart(2, "0")}:00 WIB (${activeScShort})`;
            const tipBody = [
              `Kecepatan operasional (${activeScShort}): ${fmtId(cell.spdKmh, 1)} km/jam dari arus bebas ${fmtId(vbKmh, 1)} km/jam (CI = ${fmtId(cell.ci, 2)} -> ${lvlLong(cLvl)}).`,
              `Perbandingan: ALT-0 Eksisting (Without Project) ${fmtId(c0.spdKmh, 1)} km/j dibanding ${cmpFull} ${fmtId(cC.spdKmh, 1)} km/j (${diff0C >= 0 ? "+" : ""}${fmtId(diff0C, 1)} km/j).`,
              `Klik sel ini untuk memutar simulasi 3D ke pukul ${String(h).padStart(2, "0")}:00 WIB.`,
            ].join("\n");
            return `<td><button type="button" class="gm-matrix-cell lvl${cLvl}${nowCls} status-tip" data-jump-hour="${h}" data-tip-title="${escAttr(tipTitle)}" data-tip="${escAttr(tipBody)}" data-tip-refs="pkji2023,pm96">${Math.round(cell.spdKmh)}</button></td>`;
          }).join("");
          return `<tr><td><strong>${sd.friendlyName || sd.short}</strong></td>${cells}</tr>`;
        }).join("");
      }

      // Compute summary metrics for Kurva Kecepatan 24J card footer (dynamic per active scenario!)
      const p0Pagi = alt0Series[7]?.avgSpeedKmh ?? 13;
      const pCmpPagi = cmpSeries[7]?.avgSpeedKmh ?? 22;
      const p0Sore = alt0Series[17]?.avgSpeedKmh ?? 13;
      const pCmpSore = cmpSeries[17]?.avgSpeedKmh ?? 22;
      let maxGain = 0, maxGainHr = 17;
      for (let h = 0; h < 24; h++) {
        const g = (cmpSeries[h]?.avgSpeedKmh ?? 0) - (alt0Series[h]?.avgSpeedKmh ?? 0);
        if (g > maxGain) { maxGain = g; maxGainHr = h; }
      }

      const selDay = appCfg.tcDashDay || "avg7";
      const selNode = appCfg.tcDashNode || "koridor";
      const dayKeys = wk7?.day_order || ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu", "minggu"];
      const nodeShare = selNode === "ksu"
        ? Number(wk7?.meta?.rasio_simpang?.ksu_share ?? 0.84596)
        : selNode === "rs"
          ? Number(wk7?.meta?.rasio_simpang?.rs_share ?? 0.95455)
          : 1.0;
      const nodeLabel = selNode === "ksu" ? "Simpang KSU (Titik 2)" : selNode === "rs" ? "Simpang R. Saleh (Titik 1)" : "Koridor Total (Jl. Tole Iskandar)";
      const ratio24 = Number(wk7?.meta?.rasio_24j_ke_9j ?? 1.79892);

      function buildDayView(dk) {
        if (!wk7?.days) return null;
        if (dk !== "avg7" && wk7.days[dk]) return wk7.days[dk];
        const sessionsAvg = {};
        let tot9k = 0, tot9s = 0;
        for (const sMeta of wk7.sessions_meta || []) {
          const sid = sMeta.id;
          const slotCount = wk7.days[dayKeys[0]]?.sessions?.[sid]?.slots?.length || 3;
          const slots = [];
          let sSm = 0, sMp = 0, sAu = 0, sBus = 0, sKb = 0, sK = 0, sS = 0, spdSum = 0, ciSum = 0;
          for (let i = 0; i < slotCount; i++) {
            let sm = 0, mp = 0, au = 0, bus = 0, kb = 0, spd = 0, ci = 0;
            const refSlot = wk7.days[dayKeys[0]].sessions[sid].slots[i];
            for (const d of dayKeys) {
              const sl = wk7.days[d].sessions[sid].slots[i];
              sm += sl.sm; mp += sl.mp; au += sl.au; bus += sl.bus; kb += sl.kb;
              spd += sl.avg_speed_kmj; ci += sl.avg_ci;
            }
            sm = Math.round(sm / 7); mp = Math.round(mp / 7); au = Math.round(au / 7);
            bus = Math.round(bus / 7); kb = Math.round(kb / 7);
            const tk = sm + mp + au + bus + kb;
            const ts = Number((sm * 0.2 + mp + au + bus * 1.8 + kb * 1.8).toFixed(1));
            const aSpd = Number((spd / 7).toFixed(1));
            const aCi = Number((ci / 7).toFixed(2));
            slots.push({ hour: refSlot.hour, jam: refSlot.jam, sm, mp, au, bus, kb, total_kend: tk, total_smp: ts, avg_speed_kmj: aSpd, avg_ci: aCi });
            sSm += sm; sMp += mp; sAu += au; sBus += bus; sKb += kb; sK += tk; sS += ts; spdSum += aSpd; ciSum += aCi;
          }
          sessionsAvg[sid] = {
            id: sid, label: sMeta.label, short: sMeta.short,
            subtotal: { sm: sSm, mp: sMp, au: sAu, bus: sBus, kb: sKb, total_kend: sK, total_smp: Number(sS.toFixed(1)), avg_speed_kmj: Number((spdSum / slotCount).toFixed(1)), avg_ci: Number((ciSum / slotCount).toFixed(2)) },
            slots,
          };
          tot9k += sK; tot9s += sS;
        }
        return {
          id: "avg7", label: "Rata-rata 7 Hari (Senin-Minggu)", kind: "Analisis Database Kajian",
          auditNote: "Estimasi profil volume 5 golongan 7 hari (21 sesi) diturunkan dari Analisis Database Kajian (Puncak 17:00 = 3.960 kend/j, LHR = 53.410 kend/hari, deviasi -0,001%).",
          total_9h_kend: tot9k, total_9h_smp: Number(tot9s.toFixed(1)),
          lhr_est_kend: Math.round(tot9k * ratio24), lhr_est_smp: Number((tot9s * ratio24).toFixed(1)),
          sessions: sessionsAvg,
        };
      }

      const dayView = buildDayView(selDay);
      const tcRowsHtml = [];
      if (dayView && wk7?.sessions_meta) {
        const scaleCls = (val) => Math.round(val * nodeShare);
        const scaleSmp = (val) => Number((val * nodeShare).toFixed(1));
        for (const sMeta of wk7.sessions_meta) {
          const ses = dayView.sessions?.[sMeta.id];
          if (!ses) continue;
          for (const sl of ses.slots || []) {
            const sm = scaleCls(sl.sm), mp = scaleCls(sl.mp), au = scaleCls(sl.au), bus = Math.round(sl.bus * (selNode === "koridor" ? 1 : nodeShare)), kb = scaleCls(sl.kb);
            const tk = selNode === "koridor" ? sl.total_kend : scaleCls(sl.total_kend);
            const ts = selNode === "koridor" ? sl.total_smp : scaleSmp(sl.total_smp);
            const jumpDay = selDay === "avg7" ? "all" : selDay;
            tcRowsHtml.push(`
              <tr class="tc7d-row-btn" data-tc-jump-day="${jumpDay}" data-tc-jump-hour="${sl.hour}" title="Klik untuk sinkronisasi peta 3D ke ${dayView.label} pukul ${sl.jam}">
                <td><strong>${sl.jam}</strong> <span style="font-size:0.64rem;color:var(--text-muted)">(${sMeta.short.split(" ")[0]})</span></td>
                <td>${sm.toLocaleString("id-ID")}</td>
                <td>${mp.toLocaleString("id-ID")}</td>
                <td>${au.toLocaleString("id-ID")}</td>
                <td>${bus.toLocaleString("id-ID")}</td>
                <td>${kb.toLocaleString("id-ID")}</td>
                <td><strong>${tk.toLocaleString("id-ID")}</strong></td>
                <td><strong>${fmtId(ts, 1)}</strong></td>
                <td>${fmtId(sl.avg_speed_kmj, 1)}</td>
                <td>${fmtId(sl.avg_ci, 2)}</td>
              </tr>`);
          }
          const sub = ses.subtotal;
          const subK = selNode === "koridor" ? sub.total_kend : scaleCls(sub.total_kend);
          const subS = selNode === "koridor" ? sub.total_smp : scaleSmp(sub.total_smp);
          tcRowsHtml.push(`
            <tr class="tc7d-row-sub">
              <td>Subtotal ${sMeta.short}</td>
              <td>${scaleCls(sub.sm).toLocaleString("id-ID")}</td>
              <td>${scaleCls(sub.mp).toLocaleString("id-ID")}</td>
              <td>${scaleCls(sub.au).toLocaleString("id-ID")}</td>
              <td>${scaleCls(sub.bus).toLocaleString("id-ID")}</td>
              <td>${scaleCls(sub.kb).toLocaleString("id-ID")}</td>
              <td>${subK.toLocaleString("id-ID")}</td>
              <td>${fmtId(subS, 1)}</td>
              <td>${fmtId(sub.avg_speed_kmj, 1)}</td>
              <td>${fmtId(sub.avg_ci, 2)}</td>
            </tr>`);
        }
        const tot9K = selNode === "koridor" ? dayView.total_9h_kend : Math.round(dayView.total_9h_kend * nodeShare);
        const tot9S = selNode === "koridor" ? dayView.total_9h_smp : Number((dayView.total_9h_smp * nodeShare).toFixed(1));
        const lhrK = selNode === "koridor" ? dayView.lhr_est_kend : Math.round(dayView.lhr_est_kend * nodeShare);
        const lhrS = selNode === "koridor" ? dayView.lhr_est_smp : Number((dayView.lhr_est_smp * nodeShare).toFixed(1));
        tcRowsHtml.push(`
          <tr class="tc7d-row-sub">
            <td colspan="6">Total 3 Sesi Jam Sibuk (9 Jam) - ${nodeLabel}</td>
            <td>${tot9K.toLocaleString("id-ID")}</td>
            <td>${fmtId(tot9S, 1)}</td>
            <td colspan="2">Faktor 24J/9J: ${fmtId(ratio24, 3)}</td>
          </tr>
          <tr class="tc7d-row-lhr">
            <td colspan="6">${mTip("tc_7hari_lhr", `Estimasi LHR 24 Jam (${dayView.label})`)}</td>
            <td>${mTip("tc_7hari_lhr", `${lhrK.toLocaleString("id-ID")} kend/hr`)}</td>
            <td>${mTip("tc_7hari_lhr", `${fmtId(lhrS, 1)} smp/hr`)}</td>
            <td colspan="2">Database Kajian: 53.410/hr</td>
          </tr>`);
      }

      const isPrimaryTc = Boolean(wk7?.isPrimary);
      const obsDateTxt = gmData?.directions_observations?.observation_date_label || gmData?.meta?.tanggal_observasi_label || "9 Des 2026";
      const obsDirRoutes = gmData?.directions_observations?.routes || [];
      const obsBadgeHtml = `<span class="tc7d-badge" id="gmapsObsBadge">Observasi Typical Traffic &amp; Direction &middot; ${obsDateTxt}</span>`;
      const tcStatusBadge = isPrimaryTc
        ? `<span class="tc7d-badge is-primary metric-tip" tabindex="0" data-metric-key="tc_7hari_method" id="tc7dStatusBadge">Data Primer CSV (${wk7.primaryCount} slot)</span>`
        : `<span class="tc7d-badge metric-tip" tabindex="0" data-metric-key="tc_7hari_method" id="tc7dStatusBadge">Analisis Database Kajian</span>`;

      const dirObsCardHtml = obsDirRoutes.length
        ? `<div class="dash-card" id="gmapsDirectionsCard" style="margin-top:0.65rem">
            <div class="dash-card-head-row" style="flex-wrap:wrap;gap:0.4rem">
              <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap">
                <h3 style="margin:0">Rekap Pengukuran Rute A &rarr; B (Observasi Typical Traffic &amp; Direction)</h3>
                ${obsBadgeHtml}
              </div>
              <span style="font-size:0.68rem;color:var(--text-muted)">Jarak aktual (m), rentang waktu tempuh (mnt), kecepatan operasional (V = jarak / waktu), &amp; CI = VB / V</span>
            </div>
            <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Pengukuran Rute Directions Koridor">
              <table class="dash-table" id="tblDirectionsObs">
                <thead>
                  <tr>
                    <th>Rute &amp; Arah</th>
                    <th>Jarak</th>
                    <th>Arus Bebas 03:00 (VB)</th>
                    <th>Rabu Pagi 07:30</th>
                    <th>Rabu Siang 12:30</th>
                    <th>Rabu Sore 17:25</th>
                    <th>Jumat Sore 17:25</th>
                    <th>Akhir Pekan (Sab/Min)</th>
                  </tr>
                </thead>
                <tbody>
                  ${obsDirRoutes.map((rt) => {
                    const fmtSlot = (sl) => sl ? `<strong>${fmtId(sl.v_kmh, 1)} km/j</strong><br/><span style="font-size:0.64rem;color:var(--text-muted)">${sl.time_txt} &middot; CI ${fmtId(sl.ci, 2)}</span>` : "-";
                    const wknd = rt.sabtu_1725 || rt.sabtu_1230 || rt.minggu_1725;
                    const wkndSub = rt.minggu_1725 ? `Min 17:25: ${fmtId(rt.minggu_1725.v_kmh, 1)} km/j` : "";
                    return `<tr>
                      <td><strong>${rt.code}</strong> &middot; ${rt.name}<br/><span style="font-size:0.64rem;color:var(--text-muted)">${rt.origin_label} &rarr; ${rt.dest_label}</span></td>
                      <td>${Number(rt.distance_m || 0).toLocaleString("id-ID")} m</td>
                      <td><strong>${fmtId(rt.vb_kmh, 1)} km/j</strong><br/><span style="font-size:0.64rem;color:var(--text-muted)">${rt.freeflow_time_txt || "-"}</span></td>
                      <td>${fmtSlot(rt.rabu_0730)}</td>
                      <td>${fmtSlot(rt.rabu_1230)}</td>
                      <td>${fmtSlot(rt.rabu_1725)}</td>
                      <td>${fmtSlot(rt.jumat_1725)}</td>
                      <td>${wknd ? `<strong>${fmtId(wknd.v_kmh, 1)} km/j</strong><br/><span style="font-size:0.64rem;color:var(--text-muted)">Sab: ${wknd.time_txt}${wkndSub ? ` | ${wkndSub}` : ""}</span>` : "-"}</td>
                    </tr>`;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>`
        : "";

      const scCode = activeScShort;
      body.innerHTML = `
        <div class="dash-pane">
          <div class="dash-kpi-strip">
            <div class="dash-kpi"><span>Bagian 1 · Observasi Typical Traffic &amp; Direction</span><strong>${prof?.short || "Puncak Aktual"} (${String(curHr).padStart(2, "0")}:00 WIB &middot; ${obsDateTxt})</strong></div>
            <div class="dash-kpi"><span>Kecepatan Koridor (${scCode})</span><strong style="color:${(gmSnap?.avgCi ?? 1.5) > 1.75 ? "var(--accent-red)" : "var(--accent-green)"}">${fmtId(gmSnap?.avgSpeedKmh ?? 22, 1)} km/j (ALT-0 Eksisting ${fmtId(gmBase?.avgSpeedKmh ?? 13, 1)})</strong></div>
            <div class="dash-kpi"><span>Indeks Kemacetan (CI) ${scCode}</span><strong style="color:${(gmSnap?.avgCi ?? 1.5) > 1.75 ? "var(--accent-red)" : "var(--accent-green)"}">${fmtId(gmSnap?.avgCi ?? 1.5, 2)} (${cmpShort}: ${fmtId(gmCmp?.avgCi ?? 1.2, 2)})</strong></div>
            <div class="dash-kpi"><span>Bagian 2 · Profil Volume 5 Golongan</span><strong>${mTip("tc_7hari_method", "Analisis Database Kajian | Deviasi -0,001%")}</strong></div>
          </div>
          <div class="dash-grid-2">
            <div class="dash-card dash-card-flex">
              <div class="dash-card-head-row">
                <h3>Bagian 1 · Kurva Kecepatan 24 Jam (ALT-0 Eksisting dibanding ${cmpFull})</h3>
                <button type="button" id="btnExportGmapsCsv" class="btn btn-teal btn-sm">Unduh CSV Timeseries</button>
              </div>
              <div style="margin-bottom:0.35rem">${obsBadgeHtml}</div>
              <div class="chart-stage" id="stageGmapsTs">
                <canvas id="chartGmapsTs" class="dash-canvas"></canvas>
                <div class="chart-hover-tip" id="tipGmapsTs" hidden></div>
              </div>
              <div class="gm-curve-summary">
                <div class="gm-cs-pill"><span>Puncak Pagi (07:00)</span><strong>${fmtId(p0Pagi, 1)} &rarr; ${fmtId(pCmpPagi, 1)} km/j</strong></div>
                <div class="gm-cs-pill"><span>Puncak Sore (17:00)</span><strong>${fmtId(p0Sore, 1)} &rarr; ${fmtId(pCmpSore, 1)} km/j</strong></div>
                <div class="gm-cs-pill"><span>Kenaikan Maks. (${String(maxGainHr).padStart(2, "0")}:00)</span><strong style="color:var(--accent-green)">+${fmtId(maxGain, 1)} km/j</strong></div>
              </div>
              <div class="gm-curve-foot">
                <span>${String(prof?.note || "").replace(/ALT-2/g, cmpShort)}</span>
                <a href="${gmData?.meta?.gmaps_live_url || "https://www.google.com/maps/@-6.4041,106.8400,17z/data=!5m1!1e1"}" target="_blank" rel="noopener noreferrer" style="font-weight:700;color:var(--accent-blue);white-space:nowrap">Peta Kondisi Lalu Lintas Eksisting &#8599;</a>
              </div>
            </div>
            <div class="dash-card dash-card-flex">
              <div class="dash-card-head-row">
                <h3>Pola Kemacetan per Ruas (${scCode} &middot; ${matrixViewMode === "sessions" ? "Ringkasan 4 Sesi" : "Rinci 12 Jam"} &middot; km/j)</h3>
                <div class="gm-mode-switch" role="group" aria-label="Mode Tampilan Tabel Pola Kemacetan">
                  <button type="button" class="gm-mode-btn${matrixViewMode === "sessions" ? " active" : ""}" data-matrix-mode="sessions">Ringkas 4 Sesi</button>
                  <button type="button" class="gm-mode-btn${matrixViewMode === "hourly" ? " active" : ""}" data-matrix-mode="hourly">Rinci 12 Jam</button>
                </div>
              </div>
              <div class="gm-read-guide">Cara membaca (${scCode}): <strong>Status &middot; Kecepatan Rerata (km/jam)</strong> berbasis Observasi Typical Traffic &amp; Direction (${obsDateTxt}). Arahkan kursor pada tombol untuk rincian per jam dan perbandingan ALT-0 dibanding ${cmpFull}.</div>
              <div class="table-wrapper is-full-fit" tabindex="0" role="region" aria-label="Tabel Pola Kemacetan Koridor">
                <table class="dash-table" id="tblCongestionMatrix">
                  <thead>${matrixHeadHtml}</thead>
                  <tbody>${matrixBodyHtml}</tbody>
                </table>
              </div>
              <div class="gmaps-legend-bar" style="margin-top:0.25rem;max-width:360px">
                <span>Status:</span>
                <i class="gm-sw lvl1"></i><span style="font-size:0.64rem">Lancar</span>
                <i class="gm-sw lvl2"></i><span style="font-size:0.64rem">Ramai</span>
                <i class="gm-sw lvl3"></i><span style="font-size:0.64rem">Padat</span>
                <i class="gm-sw lvl4"></i><span style="font-size:0.64rem">Macet</span>
              </div>
            </div>
          </div>

          ${dirObsCardHtml}

          <div class="dash-card" id="tc7dSectionCard" style="margin-top:0.75rem">
            <div class="tc7d-toolbar">
              <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap">
                <h3 style="margin:0">Bagian 2 · Estimasi Profil Volume 5 Golongan (7 Hari x 3 Sesi Jam Sibuk)</h3>
                <button type="button" class="info-btn" data-metric-key="tc_7hari_method" data-tip-refs="gmaps_traffic,pkji2023,pedomanFs2026,pm96,nurhakim2023" aria-label="Detail Metodologi Estimasi Profil Volume 5 Golongan">i</button>
                ${tcStatusBadge}
              </div>
              <div class="tc7d-controls">
                <select id="selDashTcDay" aria-label="Pilih Hari Estimasi Profil Volume 7 Hari">
                  <option value="avg7"${selDay === "avg7" ? " selected" : ""}>Rata-rata 7 Hari (Database Kajian)</option>
                  ${dayKeys.map((dk) => `<option value="${dk}"${selDay === dk ? " selected" : ""}>${wk7?.days?.[dk]?.label || dk}</option>`).join("")}
                </select>
                <select id="selDashTcNode" aria-label="Pilih Lokasi Estimasi Profil Volume 7 Hari">
                  <option value="koridor"${selNode === "koridor" ? " selected" : ""}>Koridor Total</option>
                  <option value="ksu"${selNode === "ksu" ? " selected" : ""}>Simpang KSU (84,6%)</option>
                  <option value="rs"${selNode === "rs" ? " selected" : ""}>Simpang R. Saleh (95,5%)</option>
                </select>
                <button type="button" id="btnExportTc7dCsv" class="btn btn-teal btn-sm">Unduh CSV 7 Hari</button>
                <button type="button" id="btnImportTc7dCsv" class="btn btn-sm" title="Unggah CSV pencacahan lapangan opsional (kolom: hari,jam,sm,mp,au,bus,kb)">Impor CSV Survei</button>
                <input type="file" id="inpImportTc7dCsv" accept=".csv,text/csv" hidden />
                ${isPrimaryTc ? `<button type="button" id="btnResetTc7d" class="btn btn-sm" style="color:var(--accent-red)">Reset Analisis</button>` : ""}
              </div>
            </div>
            <div class="dash-grid-2">
              <div class="dash-card-flex" style="gap:0.45rem">
                <div class="chart-stage" id="stageTc7d">
                  <canvas id="chartTc7d" class="dash-canvas"></canvas>
                  <div class="chart-hover-tip" id="tipTc7d" hidden></div>
                </div>
                <div class="tc7d-audit-box">
                  <strong>Catatan Pemisahan Sumber (${dayView?.label || "7 Hari"}):</strong> ${dayView?.auditNote || ""} Profil volume 5 golongan di bagian ini bersumber dari <strong>Analisis Database Kajian</strong> (terpisah dari data warna kepadatan &amp; kecepatan Observasi Typical Traffic &amp; Direction pada Bagian 1).<br/>
                  <span style="font-size:0.67rem;color:var(--text-muted)">Arahkan kursor pada batang grafik untuk angka presisi, atau pada ikon <strong>(i)</strong> untuk rincian rumus PKJI 2023 dan rujukan resmi.</span>
                </div>
              </div>
              <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel Estimasi Profil Volume 5 Golongan 7 Hari">
                <table class="dash-table" id="tblTc7d">
                  <thead>
                    <tr>
                      <th>Jam (Sesi)</th>
                      <th>SM</th>
                      <th>MP</th>
                      <th>AU</th>
                      <th>Bus</th>
                      <th>KB</th>
                      <th>${mTip("tc_7hari_method", "Total (kend)")}</th>
                      <th>${mTip("tc_7hari_method", "Total (SMP)")}</th>
                      <th>V (km/j)</th>
                      <th>CI</th>
                    </tr>
                  </thead>
                  <tbody>${tcRowsHtml.join("")}</tbody>
                </table>
              </div>
            </div>
          </div>
        </div>`;

      drawTrafficTimeseriesChart(
        document.getElementById("chartGmapsTs"),
        document.getElementById("tipGmapsTs"),
        alt0Series,
        cmpSeries,
        curHr,
        (hr) => window.SIM3D.App?.setGmapsHour?.(hr),
        { legend: `${cmpFull} (With Project)`, tip: `${cmpFull} (With)`, color: cmpColor }
      );
      drawTc7DaysChart(
        document.getElementById("chartTc7d"),
        document.getElementById("tipTc7d"),
        wk7,
        selDay,
        selNode,
        (dk) => {
          appCfg.tcDashDay = dk;
          appCfg.gmapsDay = dk;
          window.SIM3D.App?.updateGmapsTrafficOverlay?.();
          renderTabContent();
        }
      );

      body.querySelectorAll("[data-matrix-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          matrixViewMode = btn.dataset.matrixMode === "hourly" ? "hourly" : "sessions";
          renderTabContent();
        });
      });
      body.querySelectorAll("[data-jump-hour]").forEach((btn) => {
        btn.addEventListener("click", () => {
          window.SIM3D.App?.setGmapsHour?.(Number(btn.dataset.jumpHour));
        });
      });
      body.querySelectorAll("[data-tc-jump-hour]").forEach((tr) => {
        tr.addEventListener("click", () => {
          const d = tr.dataset.tcJumpDay || "all";
          const h = Number(tr.dataset.tcJumpHour || 17);
          window.SIM3D.App?.setGmapsDay?.(d);
          window.SIM3D.App?.setGmapsHour?.(h);
        });
      });
      document.getElementById("selDashTcDay")?.addEventListener("change", (e) => {
        appCfg.tcDashDay = e.target.value || "avg7";
        appCfg.gmapsDay = appCfg.tcDashDay === "avg7" ? "all" : appCfg.tcDashDay;
        window.SIM3D.App?.updateGmapsTrafficOverlay?.();
        renderTabContent();
      });
      document.getElementById("selDashTcNode")?.addEventListener("change", (e) => {
        appCfg.tcDashNode = e.target.value || "koridor";
        renderTabContent();
      });
      document.getElementById("btnExportGmapsCsv")?.addEventListener("click", () => {
        const lines = ["jam,profil,skenario,segmen,level_kemacetan,kecepatan_kmj,indeks_ci,volume_basis_kend"];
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
        a.download = `Rekap_Pola_Kemacetan_${profKey}_${appCfg.scenario || "alt0"}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      document.getElementById("btnExportTc7dCsv")?.addEventListener("click", () => {
        if (!wk7?.days) return;
        const lines = ["hari,sesi,jam,sm,mp,au,bus,kb,total_kend,total_smp,ksu_kend,rs_kend,kecepatan_kmj,indeks_ci,status_sumber"];
        const srcTag = isPrimaryTc ? "DATA_PRIMER_CSV" : "ANALISIS_DATABASE_KAJIAN";
        for (const dk of dayKeys) {
          const dObj = wk7.days[dk];
          if (!dObj) continue;
          for (const sMeta of wk7.sessions_meta || []) {
            const ses = dObj.sessions?.[sMeta.id];
            for (const sl of ses?.slots || []) {
              lines.push(`${dk},${sMeta.id},${sl.jam},${sl.sm},${sl.mp},${sl.au},${sl.bus},${sl.kb},${sl.total_kend},${sl.total_smp},${sl.ksu_kend},${sl.rs_kend},${sl.avg_speed_kmj},${sl.avg_ci},${sl.isPrimarySlot ? "DATA_PRIMER_CSV" : srcTag}`);
            }
          }
        }
        const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Estimasi_Profil_Volume_7Hari_Tole_Iskandar_${isPrimaryTc ? "Data_Primer_CSV" : "Analisis_Database_Kajian"}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      document.getElementById("btnImportTc7dCsv")?.addEventListener("click", () => {
        document.getElementById("inpImportTc7dCsv")?.click();
      });
      document.getElementById("inpImportTc7dCsv")?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const txt = await file.text();
        const res = window.SIM3D.App?.importPrimaryTc7dCsv?.(txt, file.name);
        if (res && !res.ok) alert(res.message);
        renderTabContent();
      });
      document.getElementById("btnResetTc7d")?.addEventListener("click", () => {
        window.SIM3D.App?.resetPrimaryTc7d?.();
        renderTabContent();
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
