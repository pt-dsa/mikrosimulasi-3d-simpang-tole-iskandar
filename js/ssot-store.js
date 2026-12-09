/* ============================================================================
 * SSOT Data Store & Hybrid Sync - KAJIAN_2 (Simpang Tole Iskandar - KSU - Raden Saleh)
 * Single Source of Truth (Baseline Hash: c6fb83295125)
 * Mengelola Profil 24 Jam, Proyeksi +20 Tahun (2026-2046), 7 CCTV Dishub, & Sinkronisasi TC
 * ============================================================================ */
(function () {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  const STORAGE_KEY_OVERRIDE = "sim3d-k2-ssot-override-v1";
  const STORAGE_KEY_LABEL = "sim3d-k2-ssot-label-v1";

  const EMP = { sm: 0.50, mp: 1.00, au: 1.00, bus: 1.30, kb: 1.30 };

  const TC_SURVEY_STATIONS = [
    { id: "TC-KSU", name: "Simpang Jl. Tole Iskandar - Jl. KSU (Titik 2)", lat: -6.403941, lng: 106.838466 },
    { id: "TC-RS", name: "Simpang Jl. Tole Iskandar - Jl. Raden Saleh (Titik 1)", lat: -6.404183, lng: 106.840821 },
    { id: "TC-LINK", name: "Segmen Penghubung Yogya Depok / Gema Pesona", lat: -6.404062, lng: 106.839644 },
  ];

  // 7 Kamera CCTV Resmi Dishub Kota Depok (Audit Live 8 Des 2026: https://dishub.depok.go.id/cctv)
  // 5 Pin 3D presisi UTM EPSG:32748 tepi jalan radius 500 m + 2 Kamera Referensi Koridor Sidebar
  const DISHUB_CCTV_CAMERAS = [
    {
      id: "20228024",
      name: "SP KSU TOLE ISKANDAR",
      ip: "20.22.80.24",
      lat: -6.403959,
      lng: 106.838482,
      localXY: [-127.28, 4.97],
      pinDx: -127.28,
      pinDy: 4.97,
      distKm: 0.13,
      showPin: true,
      portalStatus: "online",
      area: "Sudut Simpang KSU (Jl. Tole Iskandar)",
      streamFile: "20228024.m3u8",
      streamUrl: "https://dishub.depok.go.id/vi/20228024.m3u8",
      statusLabel: "Terverifikasi LIVE On-Demand (Audit 8 Des 2026)",
      corridorRole: "Tiang CCTV pemantau kaki utama & konflik belok Simpang KSU",
      portalUrl: "https://dishub.depok.go.id/cctv",
    },
    {
      id: "20228025",
      name: "SP KSU TOLE ISKANDAR 2",
      ip: "20.22.80.25",
      lat: -6.4042727,
      lng: 106.8385257,
      localXY: [-135.34, -13.89],
      pinDx: -135.34,
      pinDy: -13.89,
      distKm: 0.13,
      showPin: true,
      portalStatus: "online",
      area: "Tepi Jl. Raya Parung Serab (Pendekat Selatan KSU)",
      streamFile: "20228025.m3u8",
      streamUrl: "https://dishub.depok.go.id/vi/20228025.m3u8",
      statusLabel: "Terverifikasi Online & LIVE (Audit 8 Des 2026)",
      corridorRole: "Pemantau antrean pendekat minor arah Selatan (Parung Serab / GDC)",
      portalUrl: "https://dishub.depok.go.id/cctv",
    },
    {
      id: "20228053",
      name: "SP AL HUDA 1",
      ip: "20.22.80.53",
      lat: -6.403784,
      lng: 106.837210,
      localXY: [-269.16, 31.72],
      pinDx: -269.16,
      pinDy: 31.72,
      distKm: 0.27,
      showPin: true,
      portalStatus: "online",
      area: "Tepi Jl. Tole Iskandar (Segmen Masjid Al-Huda)",
      streamFile: "20228053.m3u8",
      streamUrl: "https://dishub.depok.go.id/vi/20228053.m3u8",
      statusLabel: "Terverifikasi LIVE On-Demand (Audit 8 Des 2026)",
      corridorRole: "Pemantau arus pendekat barat arah SPBU 34-16416 & Simpang KSU",
      portalUrl: "https://dishub.depok.go.id/cctv",
    },
    {
      id: "20228054",
      name: "SP AL HUDA 2",
      ip: "20.22.80.54",
      lat: -6.4032702,
      lng: 106.8367584,
      localXY: [-320.21, 81.91],
      pinDx: -320.21,
      pinDy: 81.91,
      distKm: 0.33,
      showPin: true,
      portalStatus: "online",
      area: "Tepi Jl. Tole Iskandar Barat (Akses Al-Huda)",
      streamFile: "20228054.m3u8",
      streamUrl: "https://dishub.depok.go.id/vi/20228054.m3u8",
      statusLabel: "Terverifikasi LIVE On-Demand (Audit 8 Des 2026)",
      corridorRole: "Pemantau ekor antrean barat menuju Jembatan Panus",
      portalUrl: "https://dishub.depok.go.id/cctv",
    },
    {
      id: "20228052",
      name: "SP RADEN SALEH",
      ip: "20.22.80.52",
      lat: -6.404231,
      lng: 106.840778,
      localXY: [120.73, -17.43],
      pinDx: 120.73,
      pinDy: -17.43,
      distKm: 0.13,
      showPin: true,
      portalStatus: "offline",
      area: "Sudut Simpang Jl. Tole Iskandar - Jl. Raden Saleh",
      streamFile: "20228052.m3u8",
      streamUrl: "https://dishub.depok.go.id/vi/20228052.m3u8",
      statusLabel: "Terpantau Offline (Audit 8 Des 2026)",
      corridorRole: "Tiang CCTV pemantau mulut simpang & belok Jl. Raden Saleh",
      portalUrl: "https://dishub.depok.go.id/cctv",
    },
    {
      id: "10109018",
      name: "Jembatan Panus",
      ip: "10.10.90.18",
      lat: -6.4006347,
      lng: 106.8317285,
      localXY: [-874.40, 382.19],
      pinDx: -874.40,
      pinDy: 382.19,
      distKm: 0.95,
      showPin: false,
      portalStatus: "online",
      area: "Jembatan Panus (~950 m barat Simpang KSU)",
      streamFile: "10109018.m3u8",
      streamUrl: "https://dishub.depok.go.id/vi/10109018.m3u8",
      statusLabel: "Terverifikasi Online & LIVE (Luar Radius 500 m)",
      corridorRole: "Pemantau Aliran Barat Menuju Jembatan Panus (~950 m barat Simpang KSU)",
      portalUrl: "https://dishub.depok.go.id/cctv",
    },
    {
      id: "20228051",
      name: "SP POLSEK SUKMAJAYA",
      ip: "20.22.80.51",
      lat: -6.405207,
      lng: 106.850148,
      localXY: [1161.75, -130.81],
      pinDx: 1161.75,
      pinDy: -130.81,
      distKm: 1.17,
      showPin: false,
      portalStatus: "offline",
      area: "Simpang Polsek Sukmajaya (~1,17 km timur)",
      streamFile: "20228051.m3u8",
      streamUrl: "https://dishub.depok.go.id/vi/20228051.m3u8",
      statusLabel: "Terpantau Offline (Luar Radius 500 m)",
      corridorRole: "Pemantau Aliran Timur Menuju Polsek Sukmajaya (~1,1 km timur Simpang Raden Saleh)",
      portalUrl: "https://dishub.depok.go.id/cctv",
    },
  ];

  const store = {
    baselineBundle: null,
    activeBundle: null,
    baselineHash: null,
    activeHash: null,
    isCustomOverride: false,
    customLabel: "",
    customImportSummary: null,
    tcObservations: [],
    hasFastApiBackend: false,
    lastPersistInfo: null,
    autoPoll: true,
    pollTimerId: null,
    lastLoadedAt: null,
    lastCheckedAt: null,
    error: null,
    listeners: [],
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function notify(reason) {
    store.listeners.forEach((fn) => {
      try { fn(store.activeBundle, reason); } catch (e) { console.error("SSOT listener error:", e); }
    });
  }

  function wgs84ToLocalXY(lat, lng) {
    const center = store.activeBundle?.geometry?.utm_center || [703471.72, 9291764.76];
    const originLat = -6.404062;
    const originLng = 106.839644;
    const mPerDegLat = 110574;
    const mPerDegLng = 111320 * Math.cos((originLat * Math.PI) / 180);
    return [(lng - originLng) * mPerDegLng, (lat - originLat) * mPerDegLat, center];
  }

  function normalizeConsultantLabel(str) {
    return String(str || "")
      .replace(/\[TERPILIH\]/gi, "[REKOMENDASI]")
      .replace(/Terpilih/gi, "Rekomendasi");
  }

  async function fetchBundleFresh() {
    const url = `data/ssot_sim_data.json?t=${Date.now()}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status} saat memuat ssot_sim_data.json`);
    if (res.headers.get("X-Sim3D-Backend") === "fastapi") {
      store.hasFastApiBackend = true;
    }
    const json = await res.json();
    if (!json || !json.ssot || !json.geometry) {
      throw new Error("Struktur ssot_sim_data.json tidak valid (wajib ada meta, ssot, geometry).");
    }
    return json;
  }

  async function persistBundleToDatabase(bundle, label = "") {
    try {
      localStorage.setItem(STORAGE_KEY_OVERRIDE, JSON.stringify(bundle));
      if (label) localStorage.setItem(STORAGE_KEY_LABEL, label);
    } catch (_e) { /* storage quota noop */ }

    if (!store.hasFastApiBackend) {
      store.lastPersistInfo = { synced: "localStorage" };
      return store.lastPersistInfo;
    }
    try {
      const res = await fetch("/api/ssot-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bundle),
      });
      if (res.ok) {
        store.lastPersistInfo = await res.json();
        return store.lastPersistInfo;
      }
    } catch (_e2) { /* keep localStorage */ }
    store.lastPersistInfo = { synced: "localStorage" };
    return store.lastPersistInfo;
  }

  async function loadInitial() {
    try {
      const fresh = await fetchBundleFresh();
      store.baselineBundle = deepClone(fresh);
      store.baselineHash = fresh.meta?.version_hash || null;

      let loaded = fresh;
      try {
        const savedRaw = localStorage.getItem(STORAGE_KEY_OVERRIDE);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw);
          if (parsed && parsed.ssot && parsed.geometry) {
            loaded = parsed;
            store.isCustomOverride = true;
            store.customLabel = localStorage.getItem(STORAGE_KEY_LABEL) || "Override Data Survei TC Lokal";
            store.tcObservations = parsed.ssot.tc_observations || [];
          }
        }
      } catch (_e) { /* ignore corrupt cache */ }

      store.activeBundle = loaded;
      store.activeHash = loaded.meta?.version_hash || store.baselineHash;
      store.lastLoadedAt = new Date();
      store.lastCheckedAt = new Date();
      store.error = null;
      notify("initial");
      startAutoPoll();
      return store.activeBundle;
    } catch (err) {
      store.error = err.message;
      throw err;
    }
  }

  async function checkAndReload(force = false) {
    if (store.isCustomOverride && !force) return { updated: false, skipped: "custom-override" };
    try {
      const fresh = await fetchBundleFresh();
      store.lastCheckedAt = new Date();
      const nextHash = fresh.meta?.version_hash || JSON.stringify(fresh.ssot?.totals_24h || {});
      if (force || nextHash !== store.baselineHash) {
        store.baselineBundle = deepClone(fresh);
        store.baselineHash = nextHash;
        if (!store.isCustomOverride || force) {
          store.activeBundle = fresh;
          store.activeHash = nextHash;
          store.isCustomOverride = false;
          store.customLabel = "";
          store.customImportSummary = null;
          store.tcObservations = [];
          try {
            localStorage.removeItem(STORAGE_KEY_OVERRIDE);
            localStorage.removeItem(STORAGE_KEY_LABEL);
          } catch (_e) { /* noop */ }
          store.lastLoadedAt = new Date();
          notify("reload");
          return { updated: true, hash: nextHash };
        }
      }
      return { updated: false, hash: nextHash };
    } catch (err) {
      store.error = err.message;
      return { updated: false, error: err.message };
    }
  }

  function startAutoPoll() {
    if (store.pollTimerId) clearInterval(store.pollTimerId);
    store.pollTimerId = setInterval(() => {
      if (store.autoPoll && !store.isCustomOverride) checkAndReload(false);
    }, 30000);
  }

  function setAutoPoll(enabled) {
    store.autoPoll = Boolean(enabled);
    if (store.autoPoll) startAutoPoll();
  }

  async function resetToBaseline() {
    if (!store.baselineBundle) return;
    try {
      localStorage.removeItem(STORAGE_KEY_OVERRIDE);
      localStorage.removeItem(STORAGE_KEY_LABEL);
    } catch (_e) { /* noop */ }
    if (store.hasFastApiBackend) {
      try {
        const res = await fetch("/api/ssot-reset", { method: "POST" });
        if (res.ok) {
          const restored = await fetchBundleFresh();
          store.baselineBundle = deepClone(restored);
          store.baselineHash = restored.meta?.version_hash || store.baselineHash;
        }
      } catch (_e2) { /* fallback client restore */ }
    }
    store.activeBundle = deepClone(store.baselineBundle);
    store.activeHash = store.baselineHash;
    store.isCustomOverride = false;
    store.customLabel = "";
    store.customImportSummary = null;
    store.tcObservations = [];
    store.lastLoadedAt = new Date();
    notify("reset");
  }

  function parseCsvText(text) {
    const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    if (lines.length < 2) throw new Error("Berkas CSV kosong atau hanya berisi header.");
    const delim = lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
    const headers = lines[0].split(delim).map((h) => h.trim().toLowerCase());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(delim).map((c) => c.trim());
      if (cols.length !== headers.length) continue;
      const obj = {};
      headers.forEach((h, idx) => { obj[h] = cols[idx]; });
      rows.push(obj);
    }
    return { headers, rows };
  }

  function normalizeGolongan(raw) {
    const g = String(raw || "").trim().toUpperCase();
    if (g.includes("SM") || g.includes("MOTOR") || g.includes("MC")) return "sm";
    if (g.includes("AU") || g.includes("ANGKUTAN") || g.includes("ANGKOT")) return "au";
    if (g.includes("BUS") || g.includes("BIS")) return "bus";
    if (g.includes("KB") || g.includes("TRUK") || g.includes("HV") || g.includes("KS") || g.includes("BERAT")) return "kb";
    return "mp";
  }

  function getExpansionFactor() {
    return Number(store.activeBundle?.meta?.expansion_factor_3session || 2.033);
  }

  function importTrafficDataFile(fileName, rawText) {
    const nextBundle = deepClone(store.baselineBundle || store.activeBundle);
    const ssot = nextBundle.ssot;
    const expFactor = getExpansionFactor();

    if (fileName.toLowerCase().endsWith(".json")) {
      const parsed = JSON.parse(rawText);
      if (parsed.ssot && parsed.geometry) {
        store.activeBundle = parsed;
        store.activeHash = parsed.meta?.version_hash || "CUSTOM-JSON";
      } else if (Array.isArray(parsed.hourly_24h)) {
        ssot.hourly_24h = parsed.hourly_24h;
        store.activeBundle = nextBundle;
      } else {
        throw new Error("Format JSON tidak dikenal (wajib memiliki hourly_24h atau ssot+geometry).");
      }
      store.isCustomOverride = true;
      store.customLabel = `Data JSON: ${fileName}`;
      store.lastLoadedAt = new Date();
      store.customImportSummary = {
        mode: "JSON SSOT",
        fileName,
        totalKend: store.activeBundle.ssot.totals_24h?.total_kend || 0,
        peakKend: store.activeBundle.ssot.totals_24h?.peak_kend || 0,
      };
      persistBundleToDatabase(store.activeBundle, store.customLabel);
      notify("import-json");
      return store.customImportSummary;
    }

    const { headers, rows } = parseCsvText(rawText);
    const hourlyMap = new Map();

    if (headers.includes("bin_start") && headers.includes("golongan") && headers.includes("count")) {
      const siteHourGol = new Map();
      const sites = new Set();
      for (const r of rows) {
        const site = r.site || "simpang_tole_iskandar_rs";
        sites.add(site);
        const dtStr = r.bin_start || "";
        const m = dtStr.match(/(\d{1,2}):\d{2}/);
        const hour = m ? Math.max(0, Math.min(23, parseInt(m[1], 10))) : 17;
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
      throw new Error("Header CSV tidak sesuai. Gunakan format (site,bin_start,golongan,count) atau (jam,sm,mp,au,bus,kb).");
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
      const baseRow = baseHourly[h] || { jam: `${String(h).padStart(2, "0")}:00-${String((h + 1) % 24).padStart(2, "0")}:00`, periode: "Normal", sm: 700, mp: 450, au: 75, bus: 4, kb: 45 };
      let sm, mp, au, bus, kb;
      if (hourlyMap.has(h)) {
        const rec = hourlyMap.get(h);
        sm = Math.round(rec.sm); mp = Math.round(rec.mp); au = Math.round(rec.au); bus = Math.round(rec.bus); kb = Math.round(rec.kb);
      } else {
        sm = Math.round(baseRow.sm * scaleRatio); mp = Math.round(baseRow.mp * scaleRatio); au = Math.round(baseRow.au * scaleRatio); bus = Math.round(baseRow.bus * scaleRatio); kb = Math.round(baseRow.kb * scaleRatio);
      }
      const total_kend = sm + mp + au + bus + kb;
      const total_smp = Number((sm * EMP.sm + mp * EMP.mp + au * EMP.au + bus * EMP.bus + kb * EMP.kb).toFixed(1));
      newHourly.push({ jam: baseRow.jam, periode: hourlyMap.has(h) ? `${baseRow.periode} (TC)` : baseRow.periode, sm, mp, au, bus, kb, total_kend, total_smp });
      totals.sm += sm; totals.mp += mp; totals.au += au; totals.bus += bus; totals.kb += kb;
      totals.total_kend += total_kend;
      totals.total_smp = Number((totals.total_smp + total_smp).toFixed(1));
      if (total_kend > totals.peak_kend) { totals.peak_kend = total_kend; totals.peak_smp = total_smp; }
    }

    const peakRatio = ssot.totals_24h.peak_kend > 0 ? totals.peak_kend / ssot.totals_24h.peak_kend : 1.0;
    ssot.hourly_24h = newHourly;
    ssot.totals_24h = totals;
    ssot.status_sumber = `DATA TRAFFIC COUNTING TERIMPOR (${fileName}) - Rasio Puncak ${(peakRatio * 100).toFixed(1)}%`;

    ssot.proyeksi = (ssot.proyeksi || []).map((p) => ({
      ...p,
      dj_2026: Number((p.dj_2026 * peakRatio).toFixed(3)),
      dj_2031: Number((p.dj_2031 * peakRatio).toFixed(3)),
      dj_2036: Number((p.dj_2036 * peakRatio).toFixed(3)),
      dj_2041: Number((p.dj_2041 * peakRatio).toFixed(3)),
      dj_2046: Number(((p.dj_2046 || p.dj_2041 * 1.1481) * peakRatio).toFixed(3)),
    }));
    ssot.proyeksi_ksu = (ssot.proyeksi_ksu || []).map((p) => ({
      ...p,
      dj_2026: Number((p.dj_2026 * peakRatio).toFixed(3)),
      dj_2031: Number((p.dj_2031 * peakRatio).toFixed(3)),
      dj_2036: Number((p.dj_2036 * peakRatio).toFixed(3)),
      dj_2041: Number((p.dj_2041 * peakRatio).toFixed(3)),
      dj_2046: Number(((p.dj_2046 || p.dj_2041 * 1.1481) * peakRatio).toFixed(3)),
    }));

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
      expansionFactor: expFactor,
      expanded3SessionEst: observedHours.length === 8 ? Math.round(obsTotalKend * expFactor) : null,
    };
    persistBundleToDatabase(nextBundle, store.customLabel);
    notify("import-tc");
    return store.customImportSummary;
  }

  function addManualTcObservation({ stationId, hour, sm, mp, au, kb, bus, note = "" }) {
    const station = TC_SURVEY_STATIONS.find((s) => s.id === stationId) || TC_SURVEY_STATIONS[0];
    const h = Math.max(0, Math.min(23, parseInt(hour, 10) || 17));
    const vSm = Math.max(0, Math.round(Number(sm) || 0));
    const vMp = Math.max(0, Math.round(Number(mp) || 0));
    const vAu = Math.max(0, Math.round(Number(au) || 0));
    const vKb = Math.max(0, Math.round(Number(kb) || 0));
    const vBus = Math.max(0, Math.round(Number(bus) || 0));
    const obsKend = vSm + vMp + vAu + vKb + vBus;
    if (obsKend <= 0) throw new Error("Total volume kendaraan harus lebih dari 0.");

    const nextBundle = deepClone(store.activeBundle || store.baselineBundle);
    const ssot = nextBundle.ssot;
    const baseHourly = ssot.hourly_24h || [];
    const baseRowAtH = baseHourly[h] || { total_kend: 3960, sm: 2138, mp: 1426, au: 238, bus: 12, kb: 146 };
    const ratioAtH = baseRowAtH.total_kend > 0 ? obsKend / baseRowAtH.total_kend : 1.0;

    const obsShare = { sm: vSm / obsKend, mp: vMp / obsKend, au: vAu / obsKend, kb: vKb / obsKend, bus: vBus / obsKend };
    const totals = { sm: 0, mp: 0, au: 0, bus: 0, kb: 0, total_kend: 0, total_smp: 0, peak_kend: 0, peak_smp: 0 };
    const newHourly = [];
    for (let hr = 0; hr < 24; hr++) {
      const br = baseHourly[hr] || baseRowAtH;
      let rSm, rMp, rAu, rKb, rBus;
      if (hr === h) {
        rSm = vSm; rMp = vMp; rAu = vAu; rKb = vKb; rBus = vBus;
      } else {
        const scaledTotal = Math.max(20, Math.round((br.total_kend || 400) * ratioAtH));
        rSm = Math.round(scaledTotal * obsShare.sm);
        rMp = Math.round(scaledTotal * obsShare.mp);
        rAu = Math.round(scaledTotal * obsShare.au);
        rKb = Math.round(scaledTotal * obsShare.kb);
        rBus = Math.max(0, scaledTotal - rSm - rMp - rAu - rKb);
      }
      const total_kend = rSm + rMp + rAu + rKb + rBus;
      const total_smp = Number((rSm * EMP.sm + rMp * EMP.mp + rAu * EMP.au + rBus * EMP.bus + rKb * EMP.kb).toFixed(1));
      newHourly.push({
        jam: br.jam || `${String(hr).padStart(2, "0")}:00-${String((hr + 1) % 24).padStart(2, "0")}:00`,
        periode: hr === h ? `${String(br.periode || "Survei").replace(/ \(TC.*\)$/, "")} (TC ${station.id})` : br.periode,
        sm: rSm, mp: rMp, au: rAu, bus: rBus, kb: rKb, total_kend, total_smp,
      });
      totals.sm += rSm; totals.mp += rMp; totals.au += rAu; totals.bus += rBus; totals.kb += rKb;
      totals.total_kend += total_kend;
      totals.total_smp = Number((totals.total_smp + total_smp).toFixed(1));
      if (total_kend > totals.peak_kend) { totals.peak_kend = total_kend; totals.peak_smp = total_smp; }
    }

    const basePeak = store.baselineBundle?.ssot?.totals_24h?.peak_kend || 3960;
    const peakRatioFromBaseline = basePeak > 0 ? totals.peak_kend / basePeak : 1.0;
    ssot.hourly_24h = newHourly;
    ssot.totals_24h = totals;

    const scaleProj = (arr) => (arr || []).map((p) => ({
      ...p,
      dj_2026: Number((p.dj_2026 * peakRatioFromBaseline).toFixed(3)),
      dj_2031: Number((p.dj_2031 * peakRatioFromBaseline).toFixed(3)),
      dj_2036: Number((p.dj_2036 * peakRatioFromBaseline).toFixed(3)),
      dj_2041: Number((p.dj_2041 * peakRatioFromBaseline).toFixed(3)),
      dj_2046: Number(((p.dj_2046 || p.dj_2041 * 1.1481) * peakRatioFromBaseline).toFixed(3)),
    }));
    ssot.proyeksi = scaleProj(store.baselineBundle?.ssot?.proyeksi || ssot.proyeksi);
    ssot.proyeksi_ksu = scaleProj(store.baselineBundle?.ssot?.proyeksi_ksu || ssot.proyeksi_ksu);

    const obsEntry = {
      id: `OBS-${Date.now().toString(36).toUpperCase()}`,
      stationId: station.id,
      stationName: station.name,
      lat: station.lat,
      lng: station.lng,
      hour: h,
      sm: vSm, mp: vMp, au: vAu, kb: vKb, bus: vBus,
      totalKend: obsKend,
      note: String(note || "").trim(),
      createdAt: new Date().toISOString(),
    };
    const nextObs = [obsEntry, ...(store.tcObservations || []).filter((x) => !(x.stationId === station.id && x.hour === h))].slice(0, 30);
    ssot.tc_observations = nextObs;
    ssot.status_sumber = `DATA SURVEI TC (${station.id} Jam ${String(h).padStart(2, "0")}:00) - Rasio Puncak ${(peakRatioFromBaseline * 100).toFixed(1)}%`;
    nextBundle.meta = {
      ...(nextBundle.meta || {}),
      exported_at_iso: new Date().toISOString(),
      version_hash: `TC-${station.id.replace("-", "")}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      source_label: ssot.status_sumber,
    };

    store.activeBundle = nextBundle;
    store.isCustomOverride = true;
    store.tcObservations = nextObs;
    store.customLabel = `Survei TC Manual (${station.id})`;
    store.lastLoadedAt = new Date();
    obsEntry.persistPromise = persistBundleToDatabase(nextBundle, store.customLabel);
    notify("manual-tc");
    return obsEntry;
  }

  function exportCurrentSsotJson() {
    return JSON.stringify(store.activeBundle || {}, null, 2);
  }

  function generateSampleTrafficCountingCsv() {
    const lines = ["site,bin_start,golongan,count"];
    const comp = getComposition();
    const peakKend = store.activeBundle?.ssot?.totals_24h?.peak_kend || 3960;
    const hours = [6, 7, 8, 12, 13, 17, 18, 19];
    const hWeights = { 6: 0.65, 7: 0.90, 8: 0.85, 12: 0.72, 13: 0.70, 17: 1.00, 18: 0.96, 19: 0.78 };
    for (const h of hours) {
      const hrVol = Math.round(peakKend * (hWeights[h] || 0.75) * 1.05);
      const bins = [
        ["SM", Math.round((hrVol * comp.sm) / 4)],
        ["MP", Math.round((hrVol * comp.mp) / 4)],
        ["AU", Math.round((hrVol * comp.au) / 4)],
        ["BUS", Math.max(1, Math.round((hrVol * comp.bus) / 4))],
        ["KB", Math.round((hrVol * comp.kb) / 4)],
      ];
      for (const m of ["00", "15", "30", "45"]) {
        for (const [gol, c] of bins) {
          lines.push(`simpang_tole_iskandar_rs,2026-10-12 ${String(h).padStart(2, "0")}:${m},${gol},${c}`);
        }
      }
    }
    return lines.join("\n");
  }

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
    const params = store.activeBundle?.ssot?.parameters;
    let rate = 0.028;
    if (Array.isArray(params)) {
      const pGrow = params.find((p) => p.kode === "P06" || /pertumbuhan/i.test(String(p.nama || "")));
      if (pGrow && pGrow.nilai !== undefined) {
        const v = Number(pGrow.nilai);
        if (Number.isFinite(v) && v > 0 && v < 0.25) rate = v;
      }
    } else if (params?.P06?.nilai !== undefined) {
      const v = Number(params.P06.nilai);
      if (Number.isFinite(v) && v > 0 && v < 0.25) rate = v;
    }
    const yDiff = Math.max(0, Number(year || 2026) - 2026);
    return Math.pow(1 + rate, yDiff);
  }

  function getRepresentativeHour(period, dynamicHour = 7) {
    if (period === "peak_am" || period === "pagi") return 7;
    if (period === "off_peak" || period === "siang") return 12;
    if (period === "night" || period === "malam") return 20;
    if (period === "cycle_24h" || period === "cycle24") return Math.max(0, Math.min(23, Math.floor(dynamicHour)));
    return 17;
  }

  function getLightingForHour(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    if (h >= 19 || h < 5.5) return "night";
    if ((h >= 16.75 && h < 19) || (h >= 5.5 && h < 6.75)) return "sunset";
    return "day";
  }

  function getPeriodHourlyDemand(period, dynamicHour = 7) {
    const ssot = store.activeBundle?.ssot;
    const rows = ssot?.hourly_24h || [];
    if (!rows.length) return 3960;
    const hr = getRepresentativeHour(period, dynamicHour);
    return Number(rows[hr]?.total_kend || ssot?.totals_24h?.peak_kend || 3960);
  }

  function getEffectiveDemandRate(year, period, volScale = 1.0, dynamicHour = 7) {
    const basePeriod = getPeriodHourlyDemand(period, dynamicHour);
    const yrMul = getYearGrowthFactor(year);
    return basePeriod * yrMul * volScale;
  }

  function getPeriodSnapshot(year, period, volScale = 1.0, dynamicHour = 7) {
    const ssot = store.activeBundle?.ssot;
    const rows = ssot?.hourly_24h || [];
    const hr = getRepresentativeHour(period, dynamicHour);
    const row = rows[hr] || { jam: "07:00-08:00", periode: "Pagi (06-09)", total_kend: 3960, total_smp: 2376 };
    const peakKend = Number(ssot?.totals_24h?.peak_kend || 3960);
    const yrMul = getYearGrowthFactor(year);
    const baseHourKend = Number(row.total_kend || peakKend);
    const baseHourSmp = Number(row.total_smp || baseHourKend * 0.6);
    const ratioPeriod = Math.max(0.14, baseHourKend / Math.max(1, peakKend));
    const linkBase = (ssot?.kinerja_ruas_2026 || []).find((r) => String(r.segmen || "").toLowerCase().includes("penghubung"));
    const linkVcPeak = Number(linkBase?.vc || 0.802);
    const linkVcEff = Number((linkVcPeak * ratioPeriod * yrMul * volScale).toFixed(3));
    const periodLabelMap = {
      pagi: "Pagi (06-09)",
      siang: "Siang (11-14)",
      sore: "Sore (16-19)",
      malam: "Malam (19-22)",
      cycle24: `Dinamis 24J (${String(hr).padStart(2, "0")}:00 · ${row.periode || "Normal"})`,
    };
    const pLabel = periodLabelMap[period] || row.periode || "Pagi (06-09)";
    return {
      year: String(year || "2026"),
      hour: hr,
      jamLabel: row.jam || `${String(hr).padStart(2, "0")}:00-${String((hr + 1) % 24).padStart(2, "0")}:00`,
      periodeLabel: pLabel,
      periodLabel: pLabel,
      baseHourKend,
      scaledHourKend: Math.round(baseHourKend * yrMul * volScale),
      scaledHourSmp: Math.round(baseHourSmp * yrMul * volScale),
      corridorKendHr: Math.round(baseHourKend * yrMul * volScale),
      corridorSmpHr: Math.round(baseHourSmp * yrMul * volScale),
      growthPct: Number(((yrMul - 1) * 100).toFixed(1)),
      totalFactor: Number((ratioPeriod * yrMul * volScale).toFixed(4)),
      ratioVsPeak: ratioPeriod,
      linkVcEff,
    };
  }

  function classifyLosFromDelay(d) {
    const x = Number(d);
    if (x <= 5.0) return "A";
    if (x <= 15.0) return "B";
    if (x <= 25.0) return "C";
    if (x <= 40.0) return "D";
    if (x <= 60.0) return "E";
    return "F";
  }

  function computeNodeMetrics(pr, yrKey, scalePeriod, isPeakBase, isRsNode) {
    if (!pr) {
      return {
        djPeak: 0.72, djEff: 0.72, tPeak: 22.0, tEff: 22.0,
        qPeak: 85.0, qEff: 85.0, pa_m: 85.0, losPeak: "C", losEff: "C",
      };
    }
    const djPeak = Number(pr[`dj_${yrKey}`] ?? pr.dj_2026 ?? 0.85);
    const djEff = Number(Math.max(0.10, djPeak * scalePeriod).toFixed(3));
    const tPeak = Number(
      pr[`t_${yrKey}`] ?? (isRsNode ? (pr.t_2026 || 18) : (pr.t_2026 || 14)) * Math.pow(Math.max(0.75, djPeak / Math.max(0.2, pr.dj_2026 || 0.7)), 1.9)
    );
    const tEff = isPeakBase
      ? Number(tPeak.toFixed(2))
      : Number(Math.max(4.5, tPeak * Math.pow(Math.max(0.2, djEff / Math.max(0.2, djPeak)), 1.65)).toFixed(2));
    const qPeak = Number(pr[`q_len_${yrKey}_m`] ?? pr[`pa_${yrKey}`] ?? (djPeak > 1.0 ? 220 * djPeak : 140 * Math.pow(djPeak, 1.45)));
    const qEff = isPeakBase
      ? Number(qPeak.toFixed(1))
      : Number(Math.max(6.0, qPeak * Math.pow(Math.max(0.2, djEff / Math.max(0.2, djPeak)), 1.45)).toFixed(1));
    const losPeak = pr[`los_${yrKey}`] || classifyLosFromDelay(tPeak);
    const losEff = isPeakBase ? losPeak : classifyLosFromDelay(tEff);
    return { djPeak, djEff, tPeak: Number(tPeak.toFixed(2)), tEff, qPeak: Number(qPeak.toFixed(1)), qEff, pa_m: qEff, losPeak, losEff };
  }

  function getScenarioMetricsForYear(scenario, year = "2026", period = "peak_pm", dynamicHour = 17, volScale = 1.0) {
    const ssot = store.activeBundle?.ssot;
    const scIdx = { alt0: 0, alt1: 1, alt2: 2, alt3: 3 }[scenario] ?? 2;
    const yrKey = ["2026", "2031", "2036", "2041", "2046"].includes(String(year)) ? String(year) : "2026";
    const snap = getPeriodSnapshot(yrKey, period, volScale, dynamicHour);
    const isPeakBase = (period === "peak_pm" || period === "sore") && Math.abs(volScale - 1.0) < 0.01;
    const scalePeriod = Math.max(0.14, snap.ratioVsPeak * volScale);

    const rs = computeNodeMetrics(ssot?.proyeksi?.[scIdx], yrKey, scalePeriod, isPeakBase, true);
    const ksu = computeNodeMetrics(ssot?.proyeksi_ksu?.[scIdx], yrKey, scalePeriod, isPeakBase, false);

    return {
      scenario,
      year: yrKey,
      period,
      snapshot: snap,
      rs,
      ksu,
      djPeak: rs.djPeak,
      djEff: rs.djEff,
      tPeak: rs.tPeak,
      tEff: rs.tEff,
      qPeak: rs.qPeak,
      qEff: rs.qEff,
      losPeak: rs.losPeak,
      losEff: rs.losEff,
      spillback: scenario === "alt0" || scenario === "alt1" ? rs.qEff >= 261.99 : false,
      linkVcEff: snap.linkVcEff,
    };
  }

  function getComparisonVsAlt0(scenario, year = "2026", period = "peak_pm", dynamicHour = 17, volScale = 1.0) {
    const base = getScenarioMetricsForYear("alt0", year, period, dynamicHour, volScale);
    const cur = getScenarioMetricsForYear(scenario, year, period, dynamicHour, volScale);
    const djDelta = Number((base.djEff - cur.djEff).toFixed(3));
    const djDropPct = base.djEff > 0 ? Number(((djDelta / base.djEff) * 100).toFixed(1)) : 0;
    const delayDeltaS = Number((base.tEff - cur.tEff).toFixed(1));
    const delayDropPct = base.tEff > 0 ? Number(((delayDeltaS / base.tEff) * 100).toFixed(1)) : 0;
    const queueDeltaM = Number((base.qEff - cur.qEff).toFixed(1));
    const queueDropPct = base.qEff > 0 ? Number(((queueDeltaM / base.qEff) * 100).toFixed(1)) : 0;
    return {
      isBaseline: scenario === "alt0",
      scenario,
      year: cur.year,
      base,
      cur,
      snapshot: cur.snapshot,
      djDelta,
      djDropPct,
      delayDeltaS,
      delayDropPct,
      queueDeltaM,
      queueDropPct,
      losFrom: base.losEff,
      losTo: cur.losEff,
    };
  }

  function getAlt2SignalDesign() {
    const s2 = store.activeBundle?.meta?.signal_alt2 || {
      cycle_s: 80, major_green_s: 42, major_amber_s: 3, major_all_red_s: 2,
      minor_green_s: 23, minor_amber_s: 3, minor_all_red_s: 2, pedestrian_protect_s: 5, offset_ksu_to_rs_s: 22,
    };
    return s2;
  }

  function formatAltCode(sc) {
    const k = String(sc || "alt0").toLowerCase();
    const m = k.match(/^alt[-_]?(\d+)$/);
    return m ? `ALT-${m[1]}` : k.toUpperCase();
  }

  function getScenarioDefaults(scenario) {
    const s2 = getAlt2SignalDesign();
    if (scenario === "alt0") {
      return {
        apillEnabled: false,
        frictionPct: 75,
        frictionLabel: "Tinggi (748)",
        volScale: 1.0,
        cycle_s: 0,
        major_green_s: 0,
        minor_green_s: 0,
        amber_s: 0,
        all_red_s: 0,
        pedestrian_protect_s: 0,
        offset_ksu_to_rs_s: 0,
      };
    }
    if (scenario === "alt1") {
      return {
        apillEnabled: false,
        frictionPct: 32,
        frictionLabel: "Sedang (322, -57%)",
        volScale: 1.0,
        cycle_s: 0,
        major_green_s: 0,
        minor_green_s: 0,
        amber_s: 0,
        all_red_s: 0,
        pedestrian_protect_s: 0,
        offset_ksu_to_rs_s: 0,
      };
    }
    if (scenario === "alt3") {
      return {
        apillEnabled: true,
        frictionPct: 20,
        frictionLabel: "Rendah (20%)",
        volScale: 1.0,
        cycle_s: 75,
        major_green_s: 40,
        minor_green_s: 20,
        amber_s: 3,
        all_red_s: 2,
        pedestrian_protect_s: 5,
        offset_ksu_to_rs_s: 20,
      };
    }
    return {
      apillEnabled: true,
      frictionPct: 25,
      frictionLabel: "Terkelola (25%)",
      volScale: 1.0,
      cycle_s: Number(s2.cycle_s || 80),
      major_green_s: Number(s2.major_green_s || 42),
      minor_green_s: Number(s2.minor_green_s || 23),
      amber_s: Number(s2.major_amber_s || 3),
      all_red_s: Number(s2.major_all_red_s || 2),
      pedestrian_protect_s: Number(s2.pedestrian_protect_s ?? 5),
      offset_ksu_to_rs_s: Number(s2.offset_ksu_to_rs_s ?? 22),
    };
  }

  function getScenarioSignalDesign(scenario) {
    return getScenarioDefaults(scenario);
  }

  function computeDynamicAdjustmentFactor(scenario, frictionPct, weatherMode, signalCfg) {
    const def = getScenarioDefaults(scenario);
    const fDelta = (Number(frictionPct ?? def.frictionPct) - def.frictionPct) / 100;
    const fMul = Math.max(0.84, Math.min(1.36, 1.0 + fDelta * 0.42));

    let effW = weatherMode || "clear";
    if (effW === "live") {
      effW = window.SIM3D.HazardWeather?.state?.liveWeather?.suggestedWeatherMode || "clear";
    }
    const upgraded = scenario === "alt2" || scenario === "alt3";
    const wMul = effW === "heavy"
      ? (upgraded ? 1.08 : 1.24)
      : effW === "light"
        ? (upgraded ? 1.03 : 1.09)
        : 1.0;

    let sigMul = 1.0;
    if (upgraded && signalCfg && def.cycle_s > 0) {
      const cyRatio = Number(signalCfg.cycleLen || def.cycle_s) / def.cycle_s;
      const gRatio = Number(signalCfg.major_green_s ?? signalCfg.greenMain ?? def.major_green_s) / Math.max(1, def.major_green_s);
      sigMul = Math.max(0.86, Math.min(1.22, 1.0 + (cyRatio - 1.0) * 0.16 - (gRatio - 1.0) * 0.12));
    }
    return Number((fMul * wMul * sigMul).toFixed(3));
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
    addManualTcObservation,
    exportCurrentSsotJson,
    persistBundleToDatabase,
    generateSampleTrafficCountingCsv,
    wgs84ToLocalXY,
    getTcStations: () => TC_SURVEY_STATIONS,
    getCctvCameras: () => DISHUB_CCTV_CAMERAS,
    getExpansionFactor,
    getComposition,
    getYearGrowthFactor,
    getRepresentativeHour,
    getLightingForHour,
    getPeriodHourlyDemand,
    getPeriodSnapshot,
    getEffectiveDemandRate,
    getScenarioMetricsForYear,
    getComparisonVsAlt0,
    normalizeConsultantLabel,
    formatAltCode,
    getAlt2SignalDesign,
    getScenarioDefaults,
    getScenarioSignalDesign,
    computeDynamicAdjustmentFactor,
  };
})();
