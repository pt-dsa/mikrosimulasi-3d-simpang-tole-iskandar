/* ==========================================================================
   js/ssot-store.js — KAJIAN_2 (Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh)
   Manajemen Data SSOT (+20 Tahun 2026-2046) + Live Auto-Update + Impor Traffic Counting
   100% kompatibel dengan hosting statis GitHub Pages maupun server lokal FastAPI
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  const EMP = { sm: 0.2, mp: 1.0, au: 1.0, bus: 1.8, kb: 1.8 };
  const EXPANSION_3_SESSION = 2.033;

  const store = {
    baselineBundle: null,
    activeBundle: null,
    isCustomOverride: false,
    customLabel: "",
    customImportSummary: null,
    lastLoadedAt: null,
    autoPollEnabled: true,
    pollTimerId: null,
    listeners: [],
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function notify(reason) {
    store.listeners.forEach((fn) => {
      try {
        fn(store.activeBundle, reason);
      } catch (err) {
        console.error("SSOT listener error:", err);
      }
    });
  }

  async function fetchBundleFresh() {
    const bust = `t=${Date.now()}`;
    const candidates = [`./data/ssot_sim_data.json?${bust}`, `/api/ssot-data?${bust}`];
    let lastErr = null;
    for (const url of candidates) {
      try {
        const resp = await fetch(url, { cache: "no-store" });
        if (!resp.ok) continue;
        const json = await resp.json();
        if (json && json.ssot) return json;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Gagal memuat ./data/ssot_sim_data.json");
  }

  async function loadInitial() {
    const bundle = await fetchBundleFresh();
    store.baselineBundle = deepClone(bundle);
    store.activeBundle = deepClone(bundle);
    store.isCustomOverride = false;
    store.customLabel = "";
    store.lastLoadedAt = new Date();
    notify("init");
    startAutoPoll();
    return store.activeBundle;
  }

  async function checkAndReload(force = false) {
    try {
      const fresh = await fetchBundleFresh();
      const prevHash = store.baselineBundle?.meta?.version_hash || "";
      const nextHash = fresh?.meta?.version_hash || "";
      const changed = force || (nextHash && prevHash && nextHash !== prevHash);
      if (changed) {
        store.baselineBundle = deepClone(fresh);
        if (!store.isCustomOverride || force) {
          store.activeBundle = deepClone(fresh);
          store.isCustomOverride = false;
          store.customLabel = "";
          store.customImportSummary = null;
          store.lastLoadedAt = new Date();
          notify(force ? "manual-reload" : "auto-update");
          return { updated: true, hash: nextHash };
        }
      }
      return { updated: false, hash: nextHash };
    } catch (err) {
      return { updated: false, error: err.message };
    }
  }

  function startAutoPoll() {
    if (store.pollTimerId) clearInterval(store.pollTimerId);
    store.pollTimerId = setInterval(() => {
      if (store.autoPollEnabled && !document.hidden) checkAndReload(false);
    }, 15000);
  }

  function setAutoPoll(enabled) {
    store.autoPollEnabled = Boolean(enabled);
  }

  function resetToBaseline() {
    if (!store.baselineBundle) return;
    store.activeBundle = deepClone(store.baselineBundle);
    store.isCustomOverride = false;
    store.customLabel = "";
    store.customImportSummary = null;
    store.lastLoadedAt = new Date();
    notify("reset-baseline");
  }

  /* ------------------------------------------------------------------------
     CSV & JSON Parser for Traffic Counting (YOLO counts_15min.csv / 24h CSV / JSON)
     ------------------------------------------------------------------------ */
  function parseCsvText(text) {
    const lines = text
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length < 2) throw new Error("Berkas CSV kosong atau hanya berisi header.");
    const delim = lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
    const headers = lines[0].split(delim).map((h) => h.trim().replace(/^"|"$/g, "").toLowerCase());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(delim).map((c) => c.trim().replace(/^"|"$/g, ""));
      const obj = {};
      headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ""; });
      rows.push(obj);
    }
    return { headers, rows };
  }

  function normalizeGolongan(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (s === "sm" || s.includes("motor") || s.includes("mc")) return "sm";
    if (s === "mp" || s.includes("mobil") || s.includes("car") || s.includes("lv")) return "mp";
    if (s === "au" || s.includes("angkot") || s.includes("mpu")) return "au";
    if (s === "bus" || s.includes("biskita")) return "bus";
    if (s === "kb" || s.includes("truk") || s.includes("truck") || s.includes("hv")) return "kb";
    return "mp";
  }

  function importTrafficDataFile(fileName, rawText) {
    if (!store.baselineBundle) throw new Error("Baseline SSOT belum dimuat.");
    const nextBundle = deepClone(store.baselineBundle);
    const ssot = nextBundle.ssot;
    const lowerName = String(fileName || "").toLowerCase();

    if (lowerName.endsWith(".json") || rawText.trim().startsWith("{")) {
      const parsed = JSON.parse(rawText);
      if (parsed.ssot && parsed.ssot.totals_24h) {
        nextBundle.ssot = parsed.ssot;
        if (parsed.meta) nextBundle.meta = parsed.meta;
      } else if (parsed.totals_24h && parsed.hourly_24h) {
        nextBundle.ssot = parsed;
      } else {
        throw new Error("Format JSON tidak dikenali. Gunakan ssot_sim_data.json atau ssot_cached_export.json.");
      }
      store.activeBundle = nextBundle;
      store.isCustomOverride = true;
      store.customLabel = `Impor JSON: ${fileName}`;
      store.lastLoadedAt = new Date();
      store.customImportSummary = {
        mode: "JSON SSOT Lengkap",
        fileName,
        totalKend: nextBundle.ssot.totals_24h.total_kend,
        peakKend: nextBundle.ssot.totals_24h.peak_kend,
        hoursObserved: (nextBundle.ssot.hourly_24h || []).length,
        expanded: false,
      };
      notify("import-json");
      return store.customImportSummary;
    }

    const { headers, rows } = parseCsvText(rawText);
    const hourlyMap = new Map();

    if (headers.includes("bin_start") && headers.includes("golongan") && headers.includes("count")) {
      const siteHourGol = new Map();
      const sites = new Set();
      for (const r of rows) {
        const site = r.site || "koridor";
        sites.add(site);
        const m = (r.bin_start || "").match(/(\d{1,2}):\d{2}/);
        const hour = m ? Math.max(0, Math.min(23, parseInt(m[1], 10))) : 7;
        const gol = normalizeGolongan(r.golongan);
        const cnt = Math.max(0, Number(r.count) || 0);
        const key = `${site}|${hour}|${gol}`;
        siteHourGol.set(key, (siteHourGol.get(key) || 0) + cnt);
      }
      const nSites = Math.max(1, sites.size);
      for (const [key, val] of siteHourGol.entries()) {
        const [, hStr, gol] = key.split("|");
        const h = parseInt(hStr, 10);
        if (!hourlyMap.has(h)) hourlyMap.set(h, { sm: 0, mp: 0, au: 0, bus: 0, kb: 0 });
        hourlyMap.get(h)[gol] += val / nSites;
      }
    } else if (headers.includes("sm") && headers.includes("mp")) {
      for (let idx = 0; idx < rows.length; idx++) {
        const r = rows[idx];
        const jamStr = r.jam || r.hour || `${String(idx % 24).padStart(2, "0")}:00`;
        const m = jamStr.match(/(\d{1,2})/);
        const h = m ? Math.max(0, Math.min(23, parseInt(m[1], 10))) : idx % 24;
        hourlyMap.set(h, {
          sm: Math.max(0, Number(r.sm) || 0),
          mp: Math.max(0, Number(r.mp) || 0),
          au: Math.max(0, Number(r.au) || 0),
          bus: Math.max(0, Number(r.bus) || 0),
          kb: Math.max(0, Number(r.kb) || 0),
        });
      }
    } else {
      throw new Error(
        "Header CSV tidak sesuai. Gunakan format counts_15min.csv (site,bin_start,golongan,count) atau profil per jam (jam,sm,mp,au,bus,kb)."
      );
    }

    const observedHours = Array.from(hourlyMap.keys()).sort((a, b) => a - b);
    if (observedHours.length === 0) throw new Error("Tidak ada baris volume valid di berkas CSV.");

    const baseHourly = ssot.hourly_24h || [];
    let obsTotalKend = 0;
    let baseMatchedKend = 0;
    for (const h of observedHours) {
      const rec = hourlyMap.get(h);
      obsTotalKend += rec.sm + rec.mp + rec.au + rec.bus + rec.kb;
      const bh = baseHourly[h];
      if (bh) baseMatchedKend += bh.total_kend;
    }
    const scaleRatio = baseMatchedKend > 0 ? obsTotalKend / baseMatchedKend : 1.0;

    const newHourly = [];
    const totals = { sm: 0, mp: 0, au: 0, bus: 0, kb: 0, total_kend: 0, total_smp: 0, peak_kend: 0, peak_smp: 0 };

    for (let h = 0; h < 24; h++) {
      const baseRow = baseHourly[h] || {
        jam: `${String(h).padStart(2, "0")}:00-${String((h + 1) % 24).padStart(2, "0")}:00`,
        periode: "Normal",
        sm: 500, mp: 320, au: 55, bus: 5, kb: 35,
      };
      let sm, mp, au, bus, kb;
      if (hourlyMap.has(h)) {
        const rec = hourlyMap.get(h);
        sm = Math.round(rec.sm); mp = Math.round(rec.mp); au = Math.round(rec.au);
        bus = Math.round(rec.bus); kb = Math.round(rec.kb);
      } else {
        sm = Math.round(baseRow.sm * scaleRatio); mp = Math.round(baseRow.mp * scaleRatio);
        au = Math.round(baseRow.au * scaleRatio); bus = Math.round(baseRow.bus * scaleRatio);
        kb = Math.round(baseRow.kb * scaleRatio);
      }
      const total_kend = sm + mp + au + bus + kb;
      const total_smp = Number((sm * EMP.sm + mp * EMP.mp + au * EMP.au + bus * EMP.bus + kb * EMP.kb).toFixed(1));
      newHourly.push({
        jam: baseRow.jam,
        periode: hourlyMap.has(h) ? `${baseRow.periode} (TC)` : baseRow.periode,
        sm, mp, au, bus, kb, total_kend, total_smp,
      });
      totals.sm += sm; totals.mp += mp; totals.au += au; totals.bus += bus; totals.kb += kb;
      totals.total_kend += total_kend;
      totals.total_smp = Number((totals.total_smp + total_smp).toFixed(1));
      if (total_kend > totals.peak_kend) {
        totals.peak_kend = total_kend;
        totals.peak_smp = total_smp;
      }
    }

    const peakRatio = ssot.totals_24h.peak_kend > 0 ? totals.peak_kend / ssot.totals_24h.peak_kend : 1.0;
    ssot.hourly_24h = newHourly;
    ssot.totals_24h = totals;
    ssot.status_sumber = `DATA TRAFFIC COUNTING TERIMPOR (${fileName}) — Rasio Puncak ${(peakRatio * 100).toFixed(1)}%`;

    if (Array.isArray(ssot.turning)) {
      ssot.turning = ssot.turning.map((t) => {
        const bki_kend = Math.round(t.bki_kend * peakRatio);
        const lurus_kend = Math.round(t.lurus_kend * peakRatio);
        const bka_kend = Math.round(t.bka_kend * peakRatio);
        return {
          ...t,
          bki_kend, lurus_kend, bka_kend,
          total_kend: bki_kend + lurus_kend + bka_kend,
          bki_smp: Number((t.bki_smp * peakRatio).toFixed(1)),
          lurus_smp: Number((t.lurus_smp * peakRatio).toFixed(1)),
          bka_smp: Number((t.bka_smp * peakRatio).toFixed(1)),
          total_smp: Number((t.total_smp * peakRatio).toFixed(1)),
        };
      });
    }

    const rescaleProyeksi = (arr) =>
      (arr || []).map((p) => ({
        ...p,
        dj_2026: Number((p.dj_2026 * peakRatio).toFixed(3)),
        dj_2031: Number((p.dj_2031 * peakRatio).toFixed(3)),
        dj_2036: Number((p.dj_2036 * peakRatio).toFixed(3)),
        dj_2041: Number((p.dj_2041 * peakRatio).toFixed(3)),
        dj_2046: Number(((p.dj_2046 ?? p.dj_2041 * 1.148) * peakRatio).toFixed(3)),
      }));
    ssot.proyeksi = rescaleProyeksi(ssot.proyeksi);
    ssot.proyeksi_ksu = rescaleProyeksi(ssot.proyeksi_ksu);

    nextBundle.meta = {
      ...(nextBundle.meta || {}),
      exported_at_iso: new Date().toISOString(),
      version_hash: `TC-${Date.now().toString(36).slice(-6).toUpperCase()}`,
      source_label: ssot.status_sumber,
    };

    store.activeBundle = nextBundle;
    store.isCustomOverride = true;
    store.customLabel = `Traffic Counting: ${fileName}`;
    store.lastLoadedAt = new Date();
    store.customImportSummary = {
      mode: observedHours.length <= 12 ? `CSV Traffic Counting (${observedHours.length} jam, ekspansi proporsional)` : "CSV Profil 24 Jam",
      fileName,
      totalKend: totals.total_kend,
      peakKend: totals.peak_kend,
      peakRatioPct: (peakRatio * 100).toFixed(1),
      hoursObserved: observedHours.length,
      expanded3SessionEst: observedHours.length === 8 ? Math.round(obsTotalKend * EXPANSION_3_SESSION) : null,
    };
    notify("import-tc");
    return store.customImportSummary;
  }

  function generateSampleTrafficCountingCsv() {
    const h7 = store.baselineBundle?.ssot?.hourly_24h?.[7] || { sm: 1986, mp: 1324, au: 221, bus: 12, kb: 137 };
    const h17 = store.baselineBundle?.ssot?.hourly_24h?.[17] || { sm: 2138, mp: 1426, au: 238, bus: 12, kb: 146 };
    const lines = ["site,bin_start,golongan,count"];
    const emitHour = (hourStr, rec) => {
      const bins = ["00", "15", "30", "45"];
      const weights = [0.24, 0.26, 0.26, 0.24];
      bins.forEach((mm, idx) => {
        const w = weights[idx];
        lines.push(`simpang_raden_saleh,2026-11-04 ${hourStr}:${mm}:00,SM,${Math.round(rec.sm * w)}`);
        lines.push(`simpang_raden_saleh,2026-11-04 ${hourStr}:${mm}:00,MP,${Math.round(rec.mp * w)}`);
        lines.push(`simpang_raden_saleh,2026-11-04 ${hourStr}:${mm}:00,AU,${Math.round(rec.au * w)}`);
        lines.push(`simpang_raden_saleh,2026-11-04 ${hourStr}:${mm}:00,KB,${Math.round(rec.kb * w)}`);
        lines.push(`simpang_raden_saleh,2026-11-04 ${hourStr}:${mm}:00,Bus,${Math.max(1, Math.round(rec.bus * w))}`);
      });
    };
    emitHour("07", h7);
    emitHour("17", h17);
    return lines.join("\n");
  }

  /* ------------------------------------------------------------------------
     Dynamic SSOT Derived Metrics (+20 Thn 2026-2046 & 24h Cycle — ZERO Hardcode)
     ------------------------------------------------------------------------ */
  function getComposition() {
    const t = store.activeBundle?.ssot?.totals_24h;
    if (!t || !t.total_kend) return { sm: 0.54, mp: 0.36, au: 0.06, kb: 0.037, bus: 0.003 };
    return {
      sm: t.sm / t.total_kend,
      mp: t.mp / t.total_kend,
      au: t.au / t.total_kend,
      kb: t.kb / t.total_kend,
      bus: t.bus / t.total_kend,
    };
  }

  function getYearGrowthFactor(year) {
    const yrOffset = Math.max(0, (parseInt(year, 10) || 2026) - 2026);
    const rate = Number(store.activeBundle?.ssot?.parameters?.P09?.nilai || 0.028);
    return Math.pow(1 + rate, yrOffset);
  }

  function getRepresentativeHour(period, dynamicHour = 17) {
    if (period === "cycle24") return Math.max(0, Math.min(23, Math.floor(dynamicHour)));
    if (period === "pagi") return 7;
    if (period === "siang") return 12;
    return 17;
  }

  function getLightingForHour(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    if (h >= 19 || h < 5) return "night";
    if ((h >= 5 && h < 7) || (h >= 17 && h < 19)) return "sunset";
    return "day";
  }

  function getPeriodHourlyDemand(period, dynamicHour = 17) {
    const h24 = store.activeBundle?.ssot?.hourly_24h;
    const peak = store.activeBundle?.ssot?.totals_24h?.peak_kend || 3960;
    if (!Array.isArray(h24) || h24.length < 24) {
      return period === "pagi" ? peak * 0.93 : period === "siang" ? peak * 0.71 : peak;
    }
    const h = getRepresentativeHour(period, dynamicHour);
    return h24[h]?.total_kend || peak;
  }

  function getEffectiveDemandRate(year, period, volScale = 1.0, dynamicHour = 17) {
    const basePeriod = getPeriodHourlyDemand(period, dynamicHour);
    const yrMul = getYearGrowthFactor(year);
    return basePeriod * yrMul * volScale;
  }

  function getPeriodSnapshot(year, period, volScale = 1.0, dynamicHour = 17) {
    const ssot = store.activeBundle?.ssot;
    const h24 = ssot?.hourly_24h || [];
    const peakKend = ssot?.totals_24h?.peak_kend || 3960;
    const peakSmp = ssot?.totals_24h?.peak_smp || 2368;
    const h = getRepresentativeHour(period, dynamicHour);
    const row = h24[h] || { jam: `${String(h).padStart(2, "0")}:00`, periode: "Puncak Sore", total_kend: peakKend, total_smp: peakSmp };
    const yrMul = getYearGrowthFactor(year);
    const growthPct = (yrMul - 1) * 100;
    const periodRatio = row.total_kend / Math.max(1, peakKend);
    const corridorKendHr = Math.round(row.total_kend * yrMul * volScale);
    const corridorSmpHr = Number((row.total_smp * yrMul * volScale).toFixed(1));
    const periodLabelMap = {
      pagi: "Puncak Pagi (07:00)",
      siang: "Siang (12:00)",
      sore: "Puncak Sore (17:00)",
      cycle24: `Dinamis 24J (${String(h).padStart(2, "0")}:00 · ${row.periode || "Normal"})`,
    };
    return {
      year: String(year || "2026"),
      yrMul,
      growthPct,
      period,
      hour: h,
      hourLabel: `${String(h).padStart(2, "0")}:00`,
      periodLabel: periodLabelMap[period] || periodLabelMap.sore,
      periodRatio,
      totalFactor: periodRatio * yrMul * volScale,
      corridorKendHr,
      corridorSmpHr,
      autoLight: getLightingForHour(period === "cycle24" ? dynamicHour : h),
    };
  }

  function classifyLosFromDelay(d) {
    if (d <= 5) return "A";
    if (d <= 15) return "B";
    if (d <= 25) return "C";
    if (d <= 40) return "D";
    if (d <= 60) return "E";
    return "F";
  }

  function computeNodeMetrics(pr, yrKey, scalePeriod, isPeakBase) {
    const djPeak = Number(pr[`dj_${yrKey}`] ?? pr.dj_2026 ?? 0.6);
    const dj26 = Number(pr.dj_2026 ?? djPeak);
    const dj46 = Number(pr.dj_2046 ?? pr.dj_2041 ?? djPeak);
    const t26 = Number(pr.t_2026 ?? 10.0);
    const t46 = Number(pr.t_2046 ?? pr.t_2041 ?? t26);
    const q26 = Number(pr.q_len_2026_m ?? 50.0);
    const q46 = Number(pr.q_len_2046_m ?? pr.q_len_2041_m ?? q26);
    const frac = dj46 > dj26 + 1e-4 ? Math.max(0, Math.min(1, (djPeak - dj26) / (dj46 - dj26))) : 0;
    const curveFrac = Math.pow(frac, 1.38);

    const tPeak = yrKey === "2026" ? t26 : yrKey === "2041" && pr.t_2041 !== undefined ? Number(pr.t_2041) : yrKey === "2046" ? t46 : t26 + (t46 - t26) * curveFrac;
    const qPeak = yrKey === "2026" ? q26 : yrKey === "2041" && pr.q_len_2041_m !== undefined ? Number(pr.q_len_2041_m) : yrKey === "2046" ? q46 : q26 + (q46 - q26) * curveFrac;

    const djEff = Number((djPeak * scalePeriod).toFixed(3));
    const delayScale = scalePeriod < 0.99 ? Math.pow(scalePeriod, 1.25) : Math.pow(scalePeriod, 1.45);
    const tEff = Number(Math.max(4.5, tPeak * delayScale).toFixed(2));
    const qEff = Number(Math.max(6.0, qPeak * delayScale).toFixed(1));
    const losPeak =
      yrKey === "2026"
        ? (pr.los_2026 || classifyLosFromDelay(tPeak))
        : yrKey === "2041" && pr.los_2041
          ? pr.los_2041
          : yrKey === "2046" && pr.los_2046
            ? pr.los_2046
            : classifyLosFromDelay(tPeak);
    const losEff = isPeakBase ? losPeak : classifyLosFromDelay(tEff);
    return { djPeak, djEff, tPeak: Number(tPeak.toFixed(2)), tEff, qPeak: Number(qPeak.toFixed(1)), qEff, losPeak, losEff };
  }

  function getScenarioMetricsForYear(scenario, year = "2026", period = "sore", dynamicHour = 17, volScale = 1.0) {
    const ssot = store.activeBundle?.ssot || {};
    const idxMap = { alt0: 0, alt1: 1, alt2: 2, alt3: 3 };
    const sIdx = idxMap[scenario] ?? 2;
    const prRs = ssot.proyeksi?.[sIdx] || {};
    const prKsu = ssot.proyeksi_ksu?.[sIdx] || {};
    const yrKey = ["2026", "2031", "2036", "2041", "2046"].includes(String(year)) ? String(year) : "2026";
    const snap = getPeriodSnapshot(yrKey, period, volScale, dynamicHour);
    const scalePeriod = Math.max(0.12, snap.periodRatio * volScale);
    const isPeakBase = period === "sore" && Math.abs(volScale - 1.0) < 0.01;

    const rs = computeNodeMetrics(prRs, yrKey, scalePeriod, isPeakBase);
    const ksu = computeNodeMetrics(prKsu, yrKey, scalePeriod, isPeakBase);
    return {
      year: yrKey,
      rs,
      ksu,
      combinedQueueM: Number((rs.qEff + ksu.qEff).toFixed(1)),
      snapshot: snap,
    };
  }

  function getAlt2SignalDesign() {
    return (
      store.activeBundle?.meta?.signal_alt2 || {
        cycle_s: 80,
        major_green_s: 42,
        major_amber_s: 3,
        major_all_red_s: 2,
        minor_green_s: 23,
        minor_amber_s: 3,
        minor_all_red_s: 2,
        pedestrian_protect_s: 5,
        offset_ksu_to_rs_s: 22,
      }
    );
  }

  window.SIM3D.SSOT = {
    get state() { return store; },
    get bundle() { return store.activeBundle; },
    get ssot() { return store.activeBundle?.ssot || null; },
    get geometry() { return store.activeBundle?.geometry || null; },
    get meta() { return store.activeBundle?.meta || {}; },
    subscribe(fn) { store.listeners.push(fn); },
    loadInitial,
    checkAndReload,
    setAutoPoll,
    resetToBaseline,
    importTrafficDataFile,
    generateSampleTrafficCountingCsv,
    getComposition,
    getYearGrowthFactor,
    getRepresentativeHour,
    getLightingForHour,
    getPeriodHourlyDemand,
    getEffectiveDemandRate,
    getPeriodSnapshot,
    getScenarioMetricsForYear,
    getAlt2SignalDesign,
  };
})();
