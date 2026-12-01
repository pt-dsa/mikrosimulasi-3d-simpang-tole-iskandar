/* ==========================================================================
   js/ssot-store.js
   Manajemen Data SSOT (2A) + Mekanisme Live Auto-Update & Impor Traffic Counting (2F)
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
        if (json && json.ssot) {
          return json;
        }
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
      if (store.autoPollEnabled && !document.hidden) {
        checkAndReload(false);
      }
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
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? "";
      });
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

    // Case 1: JSON Upload (full ssot_sim_data.json or ssot_cached_export.json)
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

    // Case 2: CSV Upload
    const { headers, rows } = parseCsvText(rawText);
    const hourlyMap = new Map(); // hour (0..23) -> { sm, mp, au, bus, kb }

    // Format 2A: YOLO 03_build_report_tables.py (`site, bin_start, golongan, count`)
    if (headers.includes("bin_start") && headers.includes("golongan") && headers.includes("count")) {
      const siteHourGol = new Map();
      const sites = new Set();
      for (const r of rows) {
        const site = r.site || "koridor";
        sites.add(site);
        const dtStr = r.bin_start || "";
        const m = dtStr.match(/(\d{1,2}):\d{2}/);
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
      // Format 2B: Hourly tabular CSV (`jam, periode, sm, mp, au, bus, kb`)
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

    // Merge imported hours into 24h profile; if partial (<= 12 hours, e.g. 3-session peak protocol), scale unmeasured hours proportionally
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
        sm = Math.round(rec.sm);
        mp = Math.round(rec.mp);
        au = Math.round(rec.au);
        bus = Math.round(rec.bus);
        kb = Math.round(rec.kb);
      } else {
        sm = Math.round(baseRow.sm * scaleRatio);
        mp = Math.round(baseRow.mp * scaleRatio);
        au = Math.round(baseRow.au * scaleRatio);
        bus = Math.round(baseRow.bus * scaleRatio);
        kb = Math.round(baseRow.kb * scaleRatio);
      }
      const total_kend = sm + mp + au + bus + kb;
      const total_smp = Number((sm * EMP.sm + mp * EMP.mp + au * EMP.au + bus * EMP.bus + kb * EMP.kb).toFixed(1));
      newHourly.push({
        jam: baseRow.jam,
        periode: hourlyMap.has(h) ? `${baseRow.periode} (TC)` : baseRow.periode,
        sm, mp, au, bus, kb, total_kend, total_smp,
      });
      totals.sm += sm;
      totals.mp += mp;
      totals.au += au;
      totals.bus += bus;
      totals.kb += kb;
      totals.total_kend += total_kend;
      totals.total_smp = Number((totals.total_smp + total_smp).toFixed(1));
      if (total_kend > totals.peak_kend) {
        totals.peak_kend = total_kend;
        totals.peak_smp = total_smp;
      }
    }

    // Apply proportional update to turning volumes and DJ estimates so Dashboard + VISSIM Export reflect the new Traffic Counting immediately!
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
          bki_kend,
          lurus_kend,
          bka_kend,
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
    const lines = [
      "site,bin_start,golongan,count",
      "simpang_raden_saleh,2026-11-04 07:00:00,SM,520",
      "simpang_raden_saleh,2026-11-04 07:00:00,MP,350",
      "simpang_raden_saleh,2026-11-04 07:00:00,AU,62",
      "simpang_raden_saleh,2026-11-04 07:00:00,KB,38",
      "simpang_raden_saleh,2026-11-04 07:00:00,Bus,4",
      "simpang_raden_saleh,2026-11-04 07:15:00,SM,545",
      "simpang_raden_saleh,2026-11-04 07:15:00,MP,362",
      "simpang_raden_saleh,2026-11-04 07:15:00,AU,58",
      "simpang_raden_saleh,2026-11-04 07:15:00,KB,40",
      "simpang_raden_saleh,2026-11-04 07:15:00,Bus,3",
      "simpang_raden_saleh,2026-11-04 07:30:00,SM,530",
      "simpang_raden_saleh,2026-11-04 07:30:00,MP,348",
      "simpang_raden_saleh,2026-11-04 07:30:00,AU,60",
      "simpang_raden_saleh,2026-11-04 07:30:00,KB,35",
      "simpang_raden_saleh,2026-11-04 07:30:00,Bus,4",
      "simpang_raden_saleh,2026-11-04 07:45:00,SM,515",
      "simpang_raden_saleh,2026-11-04 07:45:00,MP,338",
      "simpang_raden_saleh,2026-11-04 07:45:00,AU,55",
      "simpang_raden_saleh,2026-11-04 07:45:00,KB,34",
      "simpang_raden_saleh,2026-11-04 07:45:00,Bus,3",
      "simpang_raden_saleh,2026-11-04 17:00:00,SM,585",
      "simpang_raden_saleh,2026-11-04 17:00:00,MP,392",
      "simpang_raden_saleh,2026-11-04 17:00:00,AU,65",
      "simpang_raden_saleh,2026-11-04 17:00:00,KB,41",
      "simpang_raden_saleh,2026-11-04 17:00:00,Bus,4",
      "simpang_raden_saleh,2026-11-04 17:15:00,SM,600",
      "simpang_raden_saleh,2026-11-04 17:15:00,MP,405",
      "simpang_raden_saleh,2026-11-04 17:15:00,AU,64",
      "simpang_raden_saleh,2026-11-04 17:15:00,KB,40",
      "simpang_raden_saleh,2026-11-04 17:15:00,Bus,4",
      "simpang_raden_saleh,2026-11-04 17:30:00,SM,590",
      "simpang_raden_saleh,2026-11-04 17:30:00,MP,398",
      "simpang_raden_saleh,2026-11-04 17:30:00,AU,66",
      "simpang_raden_saleh,2026-11-04 17:30:00,KB,42",
      "simpang_raden_saleh,2026-11-04 17:30:00,Bus,3",
      "simpang_raden_saleh,2026-11-04 17:45:00,SM,575",
      "simpang_raden_saleh,2026-11-04 17:45:00,MP,385",
      "simpang_raden_saleh,2026-11-04 17:45:00,AU,62",
      "simpang_raden_saleh,2026-11-04 17:45:00,KB,39",
      "simpang_raden_saleh,2026-11-04 17:45:00,Bus,4",
    ];
    return lines.join("\n");
  }

  /* ------------------------------------------------------------------------
     Dynamic SSOT Derived Metrics (ZERO Hardcode)
     ------------------------------------------------------------------------ */
  function getComposition() {
    const t = store.activeBundle?.ssot?.totals_24h;
    if (!t || !t.total_kend) {
      return { sm: 0.54, mp: 0.36, au: 0.06, kb: 0.037, bus: 0.003 };
    }
    return {
      sm: t.sm / t.total_kend,
      mp: t.mp / t.total_kend,
      au: t.au / t.total_kend,
      kb: t.kb / t.total_kend,
      bus: t.bus / t.total_kend,
    };
  }

  function getPeriodHourlyDemand(period) {
    const h24 = store.activeBundle?.ssot?.hourly_24h;
    const peak = store.activeBundle?.ssot?.totals_24h?.peak_kend || 3960;
    if (!Array.isArray(h24) || h24.length < 18) {
      return period === "pagi" ? peak * 0.93 : period === "siang" ? peak * 0.71 : peak;
    }
    if (period === "pagi") return h24[7]?.total_kend || peak * 0.93;
    if (period === "siang") return h24[12]?.total_kend || peak * 0.71;
    return h24[17]?.total_kend || peak;
  }

  function getEffectiveDemandRate(year, period, volScale) {
    const basePeriod = getPeriodHourlyDemand(period);
    const yrOffset = parseInt(year, 10) - 2026;
    const yrMul = Math.pow(1.028, yrOffset);
    return basePeriod * yrMul * volScale;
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
    get state() {
      return store;
    },
    get bundle() {
      return store.activeBundle;
    },
    get ssot() {
      return store.activeBundle?.ssot || null;
    },
    get geometry() {
      return store.activeBundle?.geometry || null;
    },
    get meta() {
      return store.activeBundle?.meta || {};
    },
    subscribe(fn) {
      store.listeners.push(fn);
    },
    loadInitial,
    checkAndReload,
    setAutoPoll,
    resetToBaseline,
    importTrafficDataFile,
    generateSampleTrafficCountingCsv,
    getComposition,
    getPeriodHourlyDemand,
    getEffectiveDemandRate,
    getAlt2SignalDesign,
  };
})();
