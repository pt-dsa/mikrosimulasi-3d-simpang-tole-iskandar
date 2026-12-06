/* ============================================================================
 * Modul Kebencanaan, Deliniasi Genangan, & Cuaca Realtime (BMKG + Open-Meteo + GloFAS)
 * Koridor Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (Kel. Sukmajaya, Kota Depok)
 * Sumber Geospasial: 09_zona_rawan_genangan.shp & 05_saluran_sungai_sugutamu.shp
 * ============================================================================ */
(function () {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  const DEPOK_LAT = -6.404062;
  const DEPOK_LON = 106.839644;
  const BMKG_ADM4 = "32.76.05.1001"; // Kel. Sukmajaya, Kec. Sukmajaya, Kota Depok

  const state = {
    hazardData: null,
    liveWeather: null,
    bmkgForecast: null,
    riverData: null,
    floodReports: [],
    lastFetchedAt: null,
    fetchError: null,
    loading: false,
    listeners: [],
  };

  function notify() {
    state.listeners.forEach((fn) => {
      try { fn(state); } catch (_e) { /* noop */ }
    });
  }

  async function loadHazardJson() {
    if (state.hazardData) return state.hazardData;
    try {
      const res = await fetch(`data/disaster_hazard_data.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.hazardData = await res.json();
    } catch (err) {
      state.fetchError = `Gagal memuat disaster_hazard_data.json: ${err.message}`;
      state.hazardData = { meta: {}, zones: [], evacuation_anchor: null, realtime_sources: [] };
    }
    notify();
    return state.hazardData;
  }

  function decodeWmoWeather(code) {
    const c = Number(code);
    if (c === 0) return { label: "Cerah", autoWeather: "clear" };
    if (c >= 1 && c <= 3) return { label: "Berawan", autoWeather: "clear" };
    if (c === 45 || c === 48) return { label: "Berkabut", autoWeather: "clear" };
    if ((c >= 51 && c <= 65) || (c >= 80 && c <= 82)) {
      if (c >= 63 || c === 82) return { label: "Hujan Deras", autoWeather: "heavy" };
      return { label: "Hujan Ringan-Sedang", autoWeather: "light" };
    }
    if (c >= 95) return { label: "Badai Petir / Hujan Lebat", autoWeather: "heavy" };
    return { label: "Cerah Berawan", autoWeather: "clear" };
  }

  async function fetchLiveOpenMeteo() {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${DEPOK_LAT}&longitude=${DEPOK_LON}&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&hourly=precipitation_probability,precipitation&forecast_days=1&timezone=Asia%2FBangkok`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();
    const cur = data.current || {};
    const wmo = decodeWmoWeather(cur.weather_code);
    state.liveWeather = {
      source: "Open-Meteo (Live CORS)",
      tempC: cur.temperature_2m ?? 29.0,
      humidityPct: cur.relative_humidity_2m ?? 76,
      precipMm: cur.precipitation ?? 0.0,
      rainMm: cur.rain ?? 0.0,
      windKmh: cur.wind_speed_10m ?? 7.5,
      weatherCode: cur.weather_code ?? 1,
      conditionLabel: wmo.label,
      suggestedWeatherMode: wmo.autoWeather,
      timeIso: cur.time || new Date().toISOString(),
    };
  }

  async function fetchLiveRiverDischarge() {
    const url = `https://flood-api.open-meteo.com/v1/flood?latitude=${DEPOK_LAT}&longitude=${DEPOK_LON}&daily=river_discharge&forecast_days=3`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`GloFAS HTTP ${res.status}`);
    const data = await res.json();
    const vals = data?.daily?.river_discharge || [];
    const todayVal = vals.length ? Number(vals[0] || 0) : null;
    state.riverData = {
      source: "Open-Meteo GloFAS DAS Sugutamu/Ciliwung",
      dischargeM3s: todayVal,
      unit: "m3/dtk",
    };
  }

  async function fetchLiveBmkg() {
    const applyBmkg = (json) => {
      const root = Array.isArray(json?.data) ? json.data[0] : null;
      const lokasi = json?.lokasi || root?.lokasi || {};
      const blocks = Array.isArray(root?.cuaca) ? root.cuaca.flat() : [];
      const cur = blocks[0] || {};
      state.bmkgForecast = {
        adm4: BMKG_ADM4,
        kelurahan: lokasi.desa || "Kel. Sukmajaya",
        kecamatan: lokasi.kecamatan || "Kec. Sukmajaya",
        kota: lokasi.kotkab || "Kota Depok",
        desc: cur.weather_desc || cur.weather_desc_en || "Berawan",
        tempC: cur.t ?? null,
        humidityPct: cur.hu ?? null,
        windKmh: cur.ws ?? null,
        tpMm: cur.tp ?? 0,
        localDatetime: cur.local_datetime || "",
        portalUrl: `https://www.bmkg.go.id/cuaca/prakiraan-cuaca/${BMKG_ADM4}`,
      };
    };

    if (window.SIM3D.SSOT?.state?.hasFastApiBackend) {
      try {
        const proxyRes = await fetch(`/api/bmkg-weather?adm4=${BMKG_ADM4}`, { cache: "no-store" });
        if (proxyRes.ok) {
          applyBmkg(await proxyRes.json());
          return;
        }
      } catch (_e) { /* fallback direct BMKG */ }
    }

    try {
      const directRes = await fetch(`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${BMKG_ADM4}`, { cache: "no-store" });
      if (directRes.ok) applyBmkg(await directRes.json());
    } catch (_e2) {
      state.bmkgForecast = {
        adm4: BMKG_ADM4,
        kelurahan: "Kel. Sukmajaya",
        kecamatan: "Kec. Sukmajaya",
        kota: "Kota Depok",
        desc: "Prakiraan Portal BMKG (Fallback Lokal)",
        portalUrl: `https://www.bmkg.go.id/cuaca/prakiraan-cuaca/${BMKG_ADM4}`,
      };
    }
  }

  async function fetchPetaBencana() {
    try {
      const res = await fetch("https://data.petabencana.id/reports?timeperiod=604800", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const feats = data?.result?.features || [];
      // Filter within ~8 km of Sukmajaya / Jl. Tole Iskandar
      state.floodReports = feats.filter((f) => {
        const coords = f?.geometry?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) return false;
        const dLat = coords[1] - DEPOK_LAT;
        const dLon = coords[0] - DEPOK_LON;
        return Math.hypot(dLat, dLon) < 0.08;
      });
    } catch (_e) {
      state.floodReports = [];
    }
  }

  async function fetchAllLiveFeeds() {
    state.loading = true;
    notify();
    await Promise.allSettled([
      loadHazardJson(),
      fetchLiveOpenMeteo(),
      fetchLiveRiverDischarge(),
      fetchLiveBmkg(),
      fetchPetaBencana(),
    ]);
    state.lastFetchedAt = new Date();
    state.loading = false;
    notify();
    return state;
  }

  async function init() {
    await loadHazardJson();
    fetchAllLiveFeeds().catch(() => {});
    return state.hazardData;
  }

  function hasDrainUpgrade(scenario) {
    return scenario === "alt2" || scenario === "alt3";
  }

  function getWeatherFactor(weatherMode = "clear") {
    if (weatherMode === "heavy") return 0.72;
    if (weatherMode === "light") return 0.88;
    return 1.0;
  }

  function describeFloodImpact(zoneId, weatherMode = "clear", scenario = "alt2") {
    const upgraded = hasDrainUpgrade(scenario);
    if (zoneId === "GEN_01") {
      if (weatherMode === "clear") return "Kering normal (0 cm); potensi limpasan tepi di segmen KSU - Yogya Depok saat hujan sore.";
      if (weatherMode === "light") {
        return upgraded
          ? "Genangan tipis < 4 cm (saluran U-Ditch 30x40 HD sisi utara-selatan mengalirkan limpasan)."
          : "Genangan tepi 6-12 cm sepanjang tepi Jl. Tole Iskandar (hambatan samping & perlambatan ~14%).";
      }
      return upgraded
        ? "Terkendali 5-10 cm berkat U-Ditch 30x40 HD ganda (kecepatan terjaga ~86%)."
        : "Genangan 10-20 cm pada segmen penghubung KSU - Yogya Depok; kecepatan kendaraan turun ~28%.";
    }
    if (zoneId === "GEN_02") {
      if (weatherMode === "clear") return "Kering normal (0 cm); cekungan mulut Simpang Raden Saleh perlu perawatan inlet berkala.";
      if (weatherMode === "light") {
        return upgraded
          ? "Terserap inlet baru tiap 10-15 m (< 5 cm), belok Raden Saleh tetap lancar."
          : "Genangan 8-15 cm di mulut Simpang Raden Saleh & tikungan timur (antrean melambat ~18%).";
      }
      return upgraded
        ? "Limpasan dialirkan cepat ke outfall Sungai Sugutamu (sisa genangan 6-12 cm)."
        : "Genangan kritis 15-25 cm pada mulut Simpang Raden Saleh & cekungan timur; kecepatan turun ~34%.";
    }
    if (zoneId === "GEN_03") {
      if (weatherMode === "heavy") return "Debit badan air Sungai Sugutamu meningkat; sempadan & outfall timur bekerja menampung limpasan koridor.";
      return "Koridor sempadan hidrologi & badan air penerima Sungai Sugutamu (~320-380 m timur Simpang Raden Saleh).";
    }
    return "Koridor selatan Jl. Raden Saleh menuju RS Hasanah Graha Afiah (~460 m) & SMAN 3 Depok (~445 m).";
  }

  function getSimulationEnvironment(weatherMode = "clear", scenario = "alt2") {
    const speedFactor = getWeatherFactor(weatherMode);
    const upgraded = hasDrainUpgrade(scenario);
    const zones = [];
    if (weatherMode === "light" || weatherMode === "heavy") {
      zones.push({
        id: "GEN_01",
        x: -65.0,
        y: 8.0,
        radius: 26.0,
        speedMul: upgraded ? (weatherMode === "heavy" ? 0.88 : 0.95) : (weatherMode === "heavy" ? 0.72 : 0.86),
      });
      zones.push({
        id: "GEN_02",
        x: 130.0,
        y: -14.0,
        radius: 28.0,
        speedMul: upgraded ? (weatherMode === "heavy" ? 0.85 : 0.94) : (weatherMode === "heavy" ? 0.66 : 0.82),
      });
    }
    return {
      weatherMode,
      speedFactor,
      hasDrainUpgrade: upgraded,
      hazardZones: zones,
    };
  }

  function getRainTrafficImpact(weatherMode = "clear", scenario = "alt2") {
    let eff = weatherMode;
    if (weatherMode === "live") {
      eff = state.liveWeather?.suggestedWeatherMode || "clear";
    }
    const upgraded = hasDrainUpgrade(scenario);
    const factor = getWeatherFactor(eff);
    if (eff === "heavy") {
      return {
        mode: "heavy",
        levelLabel: "Hujan Deras",
        speedFactor: factor,
        hasDrainUpgrade: upgraded,
        floodDepthRatio: upgraded ? 0.36 : 0.92,
        depthText: upgraded
          ? "Terkendali (5-12 cm) via U-Ditch 30x40 HD & Inlet Outfall Sugutamu"
          : "Genangan 10-25 cm (GEN_01 KSU & GEN_02 Raden Saleh, kecepatan turun 28%)",
      };
    }
    if (eff === "light") {
      return {
        mode: "light",
        levelLabel: "Hujan Ringan",
        speedFactor: factor,
        hasDrainUpgrade: upgraded,
        floodDepthRatio: upgraded ? 0.12 : 0.38,
        depthText: upgraded
          ? "Basah terkendali (< 4 cm), saluran baru mengalirkan limpasan"
          : "Genangan tepi 5-12 cm (hambatan samping tepi Jl. Tole Iskandar)",
      };
    }
    return {
      mode: "clear",
      levelLabel: "Cerah / Jalan Kering",
      speedFactor: 1.0,
      hasDrainUpgrade: upgraded,
      floodDepthRatio: 0,
      depthText: "Jalan Kering Normal (100% kecepatan bebas)",
    };
  }

  window.SIM3D.HazardWeather = {
    DEPOK_LAT,
    DEPOK_LON,
    BMKG_ADM4,
    get state() { return state; },
    get hazardData() { return state.hazardData; },
    get realtime() {
      return {
        openMeteo: state.liveWeather
          ? { ok: true, desc: state.liveWeather.conditionLabel, tempC: Number(state.liveWeather.tempC || 29), rainMm: Number(state.liveWeather.rainMm || 0), humidity: state.liveWeather.humidityPct, windKmh: state.liveWeather.windKmh }
          : { ok: false },
        glofas: state.riverData?.dischargeM3s != null
          ? { ok: true, dischargeM3s: Number(state.riverData.dischargeM3s) }
          : { ok: false },
        petaBencana: { ok: true, count: (state.floodReports || []).length },
        bmkg: state.bmkgForecast
          ? { ok: true, desc: state.bmkgForecast.desc, tempC: state.bmkgForecast.tempC ?? 29, humidity: state.bmkgForecast.humidityPct ?? 78 }
          : { ok: false },
      };
    },
    subscribe(fn) { state.listeners.push(fn); },
    init,
    loadHazardJson,
    loadDisasterData: loadHazardJson,
    fetchAllLiveFeeds,
    hasDrainUpgrade,
    getWeatherFactor,
    getRainTrafficImpact,
    describeFloodImpact,
    getSimulationEnvironment,
  };
})();
