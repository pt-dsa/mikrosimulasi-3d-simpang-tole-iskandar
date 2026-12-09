/* ==========================================================================
   js/vissim-exporter.js - KAJIAN_2 (Simpang Tole Iskandar - KSU - Raden Saleh)
   Generator Paket Siap-Buka PTV VISSIM (.inpx XML + CSV + JSON + README)
   Pure Client-Side ZIP Encoder (STORE + IEEE CRC-32, Zero External Deps)
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  function xmlEsc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(files) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const f of files) {
      const nameBytes = enc.encode(f.name);
      const dataBytes = enc.encode(f.content);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true);
      lh.setUint16(12, 0x5d81, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, size, true);
      lh.setUint32(22, size, true);
      lh.setUint16(26, nameBytes.length, true);
      lh.setUint16(28, 0, true);
      localParts.push(new Uint8Array(lh.buffer), nameBytes, dataBytes);

      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true);
      ch.setUint16(14, 0x5d81, true);
      ch.setUint32(16, crc, true);
      ch.setUint32(20, size, true);
      ch.setUint32(24, size, true);
      ch.setUint16(28, nameBytes.length, true);
      ch.setUint16(30, 0, true);
      ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true);
      ch.setUint16(36, 0, true);
      ch.setUint32(38, 0, true);
      ch.setUint32(42, offset, true);
      centralParts.push(new Uint8Array(ch.buffer), nameBytes);
      offset += 30 + nameBytes.length + size;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(4, 0, true);
    eocd.setUint16(6, 0, true);
    eocd.setUint16(8, files.length, true);
    eocd.setUint16(10, files.length, true);
    eocd.setUint32(12, centralSize, true);
    eocd.setUint32(16, offset, true);
    eocd.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd.buffer)], { type: "application/zip" });
  }

  function toCsv(rows) {
    if (!rows || !rows.length) return "";
    const keys = Object.keys(rows[0]);
    const esc = (v) => {
      const s = String(v ?? "");
      return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [keys.map(esc).join(",")];
    rows.forEach((r) => lines.push(keys.map((k) => esc(r[k])).join(",")));
    return lines.join("\n");
  }

  function buildTelemetryCsv(telemetryHistory = []) {
    const rows = telemetryHistory && telemetryHistory.length
      ? telemetryHistory
      : [{ waktu_simulasi: "00:00:00", kendaraan_aktif: 0, throughput_per_jam: 0, kecepatan_kmj: 0, tundaan_rs_det: 0, antrean_rs_m: 0, antrean_ksu_m: 0, los: "B" }];
    return toCsv(rows);
  }

  function buildCorridorNodesCsv() {
    const ssot = window.SIM3D.SSOT.ssot || {};
    const rows = [
      ...(ssot.kinerja_ruas_2026 || []).map((r) => ({ tipe: "Ruas 2026", nama: r.segmen, kapasitas_smp: r.c_smp, rasio_vc_atau_dj: r.vc, los: r.los })),
      ...(ssot.proyeksi || []).map((p) => ({ tipe: "Simpang Raden Saleh", nama: p.skenario, dj_2026: p.dj_2026, dj_2036: p.dj_2036, dj_2046: p.dj_2046, pa_2046_m: p.q_len_2046_m, los_2046: p.los_2046 })),
      ...(ssot.proyeksi_ksu || []).map((p) => ({ tipe: "Simpang KSU", nama: p.skenario, dj_2026: p.dj_2026, dj_2036: p.dj_2036, dj_2046: p.dj_2046, pa_2046_m: p.q_len_2046_m, los_2046: p.los_2046 })),
    ];
    return toCsv(rows);
  }

  function buildSsotSummaryCsv() {
    const ssot = window.SIM3D.SSOT.ssot || {};
    const proj = ssot.proyeksi || [];
    const projKsu = ssot.proyeksi_ksu || [];
    const ek = ssot.ekonomi || [];
    const mca = ssot.mca_totals || {};
    const rows = proj.map((p, i) => {
      const k = projKsu[i] || {};
      const e = i > 0 ? ek[i - 1] : null;
      const mKey = `alt${i}`;
      return {
        skenario: p.skenario,
        rs_dj_2026: p.dj_2026,
        rs_dj_2046: p.dj_2046,
        rs_pa_2046_m: p.q_len_2046_m,
        rs_los_2046: p.los_2046,
        ksu_dj_2026: k.dj_2026 ?? "",
        ksu_dj_2046: k.dj_2046 ?? "",
        investasi_rp_m: e ? e.investasi : 0,
        npv_rp_m: e ? e.npv : 0,
        bcr: e ? e.bcr : "",
        irr_pct: e ? e.irr_pct : "",
        status_ekonomi: e ? e.status : "Baseline",
        skor_mca: mca[mKey] ?? "",
      };
    });
    return toCsv(rows);
  }

  function buildInpxXml(cfg) {
    const meta = window.SIM3D.SSOT.meta || {};
    const comp = window.SIM3D.SSOT.getComposition();
    const demand = Math.round(window.SIM3D.SSOT.getEffectiveDemandRate(cfg.year, cfg.period, cfg.volScale));
    const p = window.SIM3D.Engine.computePhaseDurations(cfg);

    const volEb = Math.round(demand * 0.42);
    const volWb = Math.round(demand * 0.36);
    const volKsu = Math.round(demand * 0.12);
    const volRs = Math.round(demand * 0.10);

    const f1End = p.gMain;
    const f2Start = f1End + p.amber + p.allRed;
    const f2End = f2Start + p.gMinor;
    const apillOn = cfg.scenario === "alt2" || cfg.scenario === "alt3";

    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Paket Jaringan PTV VISSIM - Studi Kelayakan Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (ABT TA. 2026) -->
<!-- Pemberi Tugas: Bidang Bina Marga, DPUPR Kota Depok | Konsultan: PT. Dipha Spasia Aksata -->
<!-- Skenario: ${xmlEsc(window.SIM3D.SSOT?.formatAltCode?.(cfg.scenario) || cfg.scenario.toUpperCase())} | Tahun: ${xmlEsc(cfg.year)} | Periode: ${xmlEsc(cfg.period)} | Jarak Simpang: ${meta.corridor_distance_m || 261.99} m -->
<network version="1102" vissimVersion="2024.00">
  <simulation simPeriod="4200" simRes="10" randSeed="42" useMaxSimSpeed="false">
    <comment>Warm-up 600 det + Evaluasi 3600 det | Kalibrasi Target GEH &lt; 5.0 | Multi-seed: 42, 77, 101, 205, 309</comment>
  </simulation>

  <drivingBehaviors>
    <drivingBehavior no="1" name="Urban Depok 2/2-TT (Wiedemann 74)" carFollowModType="WIEDEMANN74" w74ax="2.00" w74bxAdd="2.00" w74bxMult="3.00" latDirChgMinTm="0.50" />
  </drivingBehaviors>

  <vehicleTypes>
    <vehicleType no="100" name="MP (Mobil Pribadi)" category="CAR" length="4.40" width="1.78" />
    <vehicleType no="200" name="KB (Truk / Kendaraan Berat)" category="HGV" length="6.45" width="2.12" />
    <vehicleType no="300" name="Bus (Biskita Trans Depok)" category="BUS" length="8.60" width="2.28" />
    <vehicleType no="400" name="AU (Angkot Biru Depok)" category="CAR" length="4.24" width="1.68" />
    <vehicleType no="600" name="SM (Sepeda Motor)" category="BIKE" length="1.92" width="0.72" />
  </vehicleTypes>

  <vehicleCompositions>
    <vehicleComposition no="1" name="Komposisi 5 Golongan Koridor Jl. Tole Iskandar">
      <vehCompRelFlows>
        <vehicleCompositionRelativeFlow vehType="600" relFlow="${comp.sm.toFixed(4)}" desSpeedDistr="42" />
        <vehicleCompositionRelativeFlow vehType="100" relFlow="${comp.mp.toFixed(4)}" desSpeedDistr="40" />
        <vehicleCompositionRelativeFlow vehType="400" relFlow="${comp.au.toFixed(4)}" desSpeedDistr="34" />
        <vehicleCompositionRelativeFlow vehType="200" relFlow="${comp.kb.toFixed(4)}" desSpeedDistr="32" />
        <vehicleCompositionRelativeFlow vehType="300" relFlow="${comp.bus.toFixed(4)}" desSpeedDistr="34" />
      </vehCompRelFlows>
    </vehicleComposition>
  </vehicleCompositions>

  <links>
    <!-- Koordinat metrik lokal EPSG:32748 berpusat di titik tengah Jl. Tole Iskandar (703471.72, 9291764.76) -->
    <link no="1" name="Jl. Tole Iskandar Eastbound (Barat -> KSU -> Raden Saleh -> Sugutamu)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="-420.00" y="42.15" zOffset="0" />
          <point3D x="-130.12" y="14.72" zOffset="0" />
          <point3D x="126.69" y="-10.84" zOffset="0" />
          <point3D x="440.00" y="-178.00" zOffset="0" />
        </points3D>
      </geometry>
      <lanes><lane width="3.50" /></lanes>
    </link>
    <link no="2" name="Jl. Tole Iskandar Westbound (Sugutamu -> Raden Saleh -> KSU -> Barat)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="440.00" y="-182.30" zOffset="0" />
          <point3D x="126.69" y="-15.14" zOffset="0" />
          <point3D x="-130.12" y="10.42" zOffset="0" />
          <point3D x="-420.00" y="37.85" zOffset="0" />
        </points3D>
      </geometry>
      <lanes><lane width="3.50" /></lanes>
    </link>
    <link no="3" name="Jl. KSU / Raya Parung Serab Northbound (Kaki Minor Simpang Titik 2)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="-350.00" y="-215.00" zOffset="0" />
          <point3D x="-220.00" y="-85.00" zOffset="0" />
          <point3D x="-130.12" y="12.57" zOffset="0" />
        </points3D>
      </geometry>
      <lanes><lane width="3.25" /></lanes>
    </link>
    <link no="4" name="Jl. Raden Saleh Northbound (Kaki Minor Simpang Titik 1)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="95.00" y="-360.00" zOffset="0" />
          <point3D x="112.00" y="-180.00" zOffset="0" />
          <point3D x="126.69" y="-12.99" zOffset="0" />
        </points3D>
      </geometry>
      <lanes><lane width="2.75" /></lanes>
    </link>
  </links>

  <vehicleInputs>
    <vehicleInput no="1" link="1" volume="${volEb}" vehComp="1" />
    <vehicleInput no="2" link="2" volume="${volWb}" vehComp="1" />
    <vehicleInput no="3" link="3" volume="${volKsu}" vehComp="1" />
    <vehicleInput no="4" link="4" volume="${volRs}" vehComp="1" />
  </vehicleInputs>

  <signalControllers>
    <signalController no="1" name="${apillOn ? "ATCS_KSU_GreenWave" : "Simpang_KSU_TakBersinyal"}" cycTm="${p.cycleLen}" offset="0">
      <sgs>
        <signalGroup no="1" name="Mayor Tole Iskandar (KSU)" greenStart="0" greenEnd="${f1End}" amber="${p.amber}" />
        <signalGroup no="2" name="Minor Jl. KSU / Parung Serab" greenStart="${f2Start}" greenEnd="${f2End}" amber="${p.amber}" />
      </sgs>
    </signalController>
    <signalController no="2" name="${apillOn ? "ATCS_RadenSaleh_GreenWave" : "Simpang_RS_TakBersinyal"}" cycTm="${p.cycleLen}" offset="${apillOn ? p.offsetSec : 0}">
      <sgs>
        <signalGroup no="1" name="Mayor Tole Iskandar (R. Saleh)" greenStart="0" greenEnd="${f1End}" amber="${p.amber}" />
        <signalGroup no="2" name="Minor Jl. Raden Saleh" greenStart="${f2Start}" greenEnd="${f2End}" amber="${p.amber}" />
      </sgs>
    </signalController>
    <signalController no="3" name="Pelican_Midblock_Yogya_Depok" cycTm="46" offset="0">
      <sgs>
        <signalGroup no="1" name="Kendaraan Midblock" greenStart="0" greenEnd="32" amber="3" />
        <signalGroup no="2" name="Pejalan Kaki Pelican" greenStart="36" greenEnd="44" amber="0" />
      </sgs>
    </signalController>
  </signalControllers>
</network>`;
  }

  function buildReadme(cfg, inpxName) {
    return [
      "========================================================================",
      "PAKET DATA & MODEL JARINGAN PTV VISSIM - KAJIAN 2 (DPUPR KOTA DEPOK)",
      "Studi Kelayakan Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh",
      "========================================================================",
      `Skenario Aktif : ${window.SIM3D.SSOT?.formatAltCode?.(cfg.scenario) || cfg.scenario.toUpperCase()}`,
      `Tahun Proyeksi : ${cfg.year}`,
      `Periode Arus   : ${cfg.period}`,
      `Berkas Jaringan: ${inpxName}`,
      "",
      "CATATAN KALIBRASI & KOORDINASI GREEN WAVE:",
      "- Panjang segmen penghubung antar pusat simpang: 261,99 m (2/2-TT).",
      "- Koordinasi Green Wave ALT-2/3: Siklus S = 80 det, Mayor = 42 det,",
      "  Minor = 23 det, Pelican = 5 det, Offset KSU -> Raden Saleh = 22 det.",
      "- Model ikutan kendaraan: Wiedemann 74 Urban Depok (ax = 2,00 m).",
      "- Kalibrasi 5 random seed (42, 77, 101, 205, 309) target GEH < 5,0.",
      "========================================================================",
    ].join("\n");
  }

  function buildCsvFiles(cfg, telemetryHistory) {
    return {
      zipName: `Data_CSV_ToleIskandar_${cfg.scenario}_${cfg.year}.zip`,
      files: [
        { name: "telemetri_simulasi_live.csv", content: buildTelemetryCsv(telemetryHistory || []) },
        { name: "vissim_hourly_profile.csv", content: toCsv(window.SIM3D.SSOT.ssot?.hourly_24h || []) },
        { name: "vissim_corridor_nodes.csv", content: buildCorridorNodesCsv() },
        { name: "ringkasan_kinerja_ssot_20thn.csv", content: buildSsotSummaryCsv() },
      ],
    };
  }

  function buildPackageFiles(cfg, telemetryHistory = null) {
    const ssot = window.SIM3D.SSOT.ssot || {};
    const meta = window.SIM3D.SSOT.meta || {};
    const inpxName = `simpang_tole_iskandar_${cfg.scenario}_${cfg.year}.inpx`;
    const p = window.SIM3D.Engine.computePhaseDurations(cfg);

    const specJson = JSON.stringify({
      proyek: "Studi Kelayakan Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (ABT TA. 2026)",
      instansi: "Bidang Bina Marga, DPUPR Kota Depok",
      konsultan: "PT. Dipha Spasia Aksata",
      skenario_aktif: cfg.scenario,
      tahun: cfg.year,
      periode: cfg.period,
      jarak_antar_simpang_m: meta.corridor_distance_m || 261.99,
      radius_jaringan_m: 500,
      car_following: { model: "Wiedemann 74", ax: 2.0, bx_add: 2.0, bx_mult: 3.0 },
      signal: {
        apill_enabled: cfg.scenario === "alt2" || cfg.scenario === "alt3",
        cycle_s: p.cycleLen,
        major_green_s: p.gMain,
        minor_green_s: p.gMinor,
        amber_s: p.amber,
        all_red_s: p.allRed,
        pedestrian_protect_s: p.pedProtect,
        offset_ksu_to_rs_s: p.offsetSec,
      },
      random_seeds: [42, 77, 101, 205, 309],
      version_hash: meta.version_hash || "c6fb83295125",
      sumber_data: "Analisis Database Kajian (2026)",
    }, null, 2);

    const files = [
      { name: inpxName, content: buildInpxXml(cfg) },
      { name: "vissim_hourly_profile.csv", content: toCsv(ssot.hourly_24h || []) },
      { name: "vissim_corridor_nodes.csv", content: buildCorridorNodesCsv() },
      { name: "vissim_network_spec.json", content: specJson },
      { name: "README_IMPOR_VISSIM.txt", content: buildReadme(cfg, inpxName) },
    ];

    if (telemetryHistory !== null) {
      files.splice(1, 0, { name: "telemetri_simulasi_live.csv", content: buildTelemetryCsv(telemetryHistory) });
      files.splice(4, 0, { name: "ringkasan_kinerja_ssot_20thn.csv", content: buildSsotSummaryCsv() });
    }

    return {
      inpxName,
      zipName: telemetryHistory !== null
        ? `Paket_Lengkap_CSV_VISSIM_ToleIskandar_${cfg.scenario}_${cfg.year}.zip`
        : `PTV_VISSIM_ToleIskandar_${cfg.scenario}_${cfg.year}.zip`,
      files,
    };
  }

  function triggerDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  const CAD_FALLBACK_INFO = {
    alt0: {
      code: "ALT-0",
      title_main: "GAMBAR KONDISI EKSISTING (ALT-0 - TANPA PENANGANAN)",
      rar_file: "Paket_CAD_A3_ALT0_Eksisting_UTM48S.rar",
      rar_url: "data/cad/Paket_CAD_A3_ALT0_Eksisting_UTM48S.rar",
      dwg_file: "CAD_A3_ALT0_Eksisting_Tole_Iskandar_UTM48S.dwg",
      rar_bytes: 258249,
      layer_count: 29,
      layout_count: 7,
    },
    alt1: {
      code: "ALT-1",
      title_main: "GAMBAR KONSEP DESAIN AWAL / PRADESAIN (ALT-1 MRLL - TAHAP STUDI KELAYAKAN)",
      rar_file: "Paket_CAD_A3_ALT1_MRLL_UTM48S.rar",
      rar_url: "data/cad/Paket_CAD_A3_ALT1_MRLL_UTM48S.rar",
      dwg_file: "CAD_A3_ALT1_MRLL_Tole_Iskandar_UTM48S.dwg",
      rar_bytes: 259858,
      layer_count: 29,
      layout_count: 7,
    },
    alt2: {
      code: "ALT-2",
      title_main: "GAMBAR KONSEP DESAIN AWAL / PRADESAIN (ALT-2 REKOMENDASI - TAHAP STUDI KELAYAKAN)",
      rar_file: "Paket_CAD_A3_ALT2_Rekomendasi_UTM48S.rar",
      rar_url: "data/cad/Paket_CAD_A3_ALT2_Rekomendasi_UTM48S.rar",
      dwg_file: "CAD_A3_ALT2_Rekomendasi_Tole_Iskandar_UTM48S.dwg",
      rar_bytes: 270220,
      layer_count: 29,
      layout_count: 7,
    },
    alt3: {
      code: "ALT-3",
      title_main: "GAMBAR KONSEP DESAIN AWAL / PRADESAIN (ALT-3 PELEBARAN MAYOR - TAHAP STUDI KELAYAKAN)",
      rar_file: "Paket_CAD_A3_ALT3_Pelebaran_UTM48S.rar",
      rar_url: "data/cad/Paket_CAD_A3_ALT3_Pelebaran_UTM48S.rar",
      dwg_file: "CAD_A3_ALT3_Pelebaran_Tole_Iskandar_UTM48S.dwg",
      rar_bytes: 272554,
      layer_count: 29,
      layout_count: 7,
    },
    bundle: {
      rar_file: "Paket_CAD_A3_Semua_ALT0_sd_ALT3_UTM48S.rar",
      rar_url: "data/cad/Paket_CAD_A3_Semua_ALT0_sd_ALT3_UTM48S.rar",
      rar_bytes: 1055971,
    },
  };

  let cadManifestCache = null;

  async function loadCadManifest() {
    if (cadManifestCache) return cadManifestCache;
    try {
      const res = await fetch("data/cad/cad_manifest.json", { cache: "no-store" });
      if (res.ok) {
        cadManifestCache = await res.json();
        return cadManifestCache;
      }
    } catch (_e) { /* use fallback metadata */ }
    return null;
  }

  function fmtSizeKb(bytes) {
    const b = Number(bytes || 0);
    if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2).replace(".", ",")} MB`;
    return `${Math.round(b / 1024)} KB`;
  }

  function getCadDownloadInfo(cfg, fmt = "cad_alt") {
    const sc = (cfg?.scenario && CAD_FALLBACK_INFO[cfg.scenario]) ? cfg.scenario : "alt0";
    const meta = cadManifestCache?.meta;
    if (fmt === "cad_all") {
      return {
        isBundle: true,
        rarFile: meta?.bundle_rar_file || CAD_FALLBACK_INFO.bundle.rar_file,
        rarUrl: meta?.bundle_rar_url || CAD_FALLBACK_INFO.bundle.rar_url,
        rarBytes: meta?.bundle_rar_bytes || CAD_FALLBACK_INFO.bundle.rar_bytes,
        titleMain: "Bundel Lengkap 4 Alternatif (ALT-0 s.d. ALT-3) A3 Landscape",
        dwgFile: "4 berkas .dwg biner (AC1015) + 4 .dxf + 4 .prj",
        layerCount: meta?.layer_count || 29,
        layoutCount: meta?.sheet_count || 7,
      };
    }
    const item = cadManifestCache?.alternatives?.[sc] || CAD_FALLBACK_INFO[sc];
    return {
      isBundle: false,
      scenario: sc,
      code: item.code || sc.toUpperCase(),
      rarFile: item.rar_file,
      rarUrl: item.rar_url,
      rarBytes: item.rar_bytes,
      titleMain: item.title_main,
      dwgFile: item.dwg_file,
      layerCount: item.layer_count || 29,
      layoutCount: item.layout_count || 7,
    };
  }

  function triggerUrlDownload(url, fileName) {
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); }, 300);
  }

  function getSelectedDownloadFormat() {
    const checked = document.querySelector('input[name="downloadFormat"]:checked');
    return checked ? checked.value : "both";
  }

  function updateDownloadDialogPreview(cfg) {
    const fmt = getSelectedDownloadFormat();
    const isCad = fmt === "cad_alt" || fmt === "cad_all";
    document.querySelectorAll(".dl-opt-card").forEach((lbl) => {
      const inp = lbl.querySelector("input");
      lbl.classList.toggle("is-selected", Boolean(inp?.checked));
    });
    const altCode = window.SIM3D.SSOT?.formatAltCode?.(cfg?.scenario || "alt0") || String(cfg?.scenario || "alt0").toUpperCase();
    const cadOptLbl = document.getElementById("lblDlOptCadAlt");
    if (cadOptLbl) {
      const tag = cfg?.scenario === "alt0" ? "Kondisi Eksisting" : cfg?.scenario === "alt2" ? "Rekomendasi" : "Pradesain";
      cadOptLbl.textContent = `Gambar Teknik CAD A3 Landscape - ${altCode} (${tag}, .DWG / .RAR)`;
    }

    const cadInfo = getCadDownloadInfo(cfg, fmt === "cad_all" ? "cad_all" : "cad_alt");
    const grid = document.getElementById("vissimSummaryGrid");
    if (grid && cfg) {
      const p = window.SIM3D.Engine.computePhaseDurations(cfg);
      const demand = Math.round(window.SIM3D.SSOT.getEffectiveDemandRate(cfg.year, cfg.period, cfg.volScale));
      const apillOn = cfg.scenario === "alt2" || cfg.scenario === "alt3";
      const fmtLabel = fmt === "csv"
        ? "Data CSV (4 Berkas)"
        : fmt === "vissim"
          ? "PTV VISSIM (5 Berkas)"
          : fmt === "cad_alt"
            ? `CAD ${altCode} A3 (${fmtSizeKb(cadInfo.rarBytes)} RAR)`
            : fmt === "cad_all"
              ? `CAD 4 ALT A3 (${fmtSizeKb(cadInfo.rarBytes)} RAR)`
              : "Lengkap (7 Berkas ZIP)";
      grid.innerHTML = `
        <div class="vissim-stat"><span>Skenario &amp; Tahun</span><strong>${altCode} &middot; ${cfg.year}</strong></div>
        <div class="vissim-stat"><span>Arus Koridor Aktif</span><strong>${demand.toLocaleString("id-ID")} kend/jam</strong></div>
        <div class="vissim-stat"><span>Kontrol Simpang</span><strong>${apillOn ? `APILL S=${p.cycleLen}d (Offset ${p.offsetSec}d)` : "Tak Bersinyal (Juru Parkir)"}</strong></div>
        <div class="vissim-stat"><span>Format Dipilih</span><strong>${fmtLabel}</strong></div>`;
    }
    const listEl = document.getElementById("dlFilesList");
    const headEl = document.getElementById("dlFilesHeading");
    const inpxName = `simpang_tole_iskandar_${cfg?.scenario || "alt2"}_${cfg?.year || "2026"}.inpx`;
    if (headEl) {
      headEl.textContent = fmt === "csv"
        ? "Isi Paket Data CSV (.ZIP)"
        : fmt === "vissim"
          ? "Isi Paket PTV VISSIM (.ZIP)"
          : fmt === "cad_alt"
            ? `Isi Paket Gambar Teknik CAD A3 Landscape - ${altCode} (.RAR)`
            : fmt === "cad_all"
              ? "Isi Bundel Lengkap Gambar Teknik CAD A3 Landscape - Semua 4 ALT (.RAR)"
              : "Isi Paket Lengkap CSV + VISSIM (.ZIP)";
    }
    if (listEl) {
      if (fmt === "csv") {
        listEl.innerHTML = `
          <li><code>telemetri_simulasi_live.csv</code> : Rekaman telemetri simulasi live (kendaraan aktif, kecepatan, tundaan, antrean)</li>
          <li><code>vissim_hourly_profile.csv</code> : Profil arus lalu lintas 24 jam (SM, MP, AU, Bus, KB)</li>
          <li><code>vissim_corridor_nodes.csv</code> : Ringkasan titik Simpang KSU, Raden Saleh, dan Segmen 2/2-TT</li>
          <li><code>ringkasan_kinerja_ssot_20thn.csv</code> : Ringkasan proyeksi +20 Thn (2026-2046) &amp; kelayakan ekonomi</li>`;
      } else if (fmt === "vissim") {
        listEl.innerHTML = `
          <li><code id="vissimInpxFilename">${inpxName}</code> : Jaringan XML lengkap PTV VISSIM (261,99 m, ATCS Green Wave + Pelican, Wiedemann-74)</li>
          <li><code>vissim_hourly_profile.csv</code> &amp; <code>vissim_corridor_nodes.csv</code> : Arus &amp; titik pendekat</li>
          <li><code>vissim_network_spec.json</code> &amp; <code>README_IMPOR_VISSIM.txt</code> : Spesifikasi parameter &amp; panduan impor</li>`;
      } else if (fmt === "cad_alt") {
        listEl.innerHTML = `
          <li><code>${cadInfo.dwgFile}</code> : Berkas biner AutoCAD R2000 (<code>AC1015</code>) 1:1 UTM Zone 48S (<code>EPSG:32748</code>), <strong>${cadInfo.layerCount} layer bersimbologi</strong> ISO 128/Bina Marga</li>
          <li><strong>7 Layout Paper Space A3 Landscape (420x297 mm) siap cetak</strong> : 01 Sampul &amp; Key Plan, 02 Denah Koridor, 03 Detail KSU-Yogya, 04 Detail R. Saleh-Sugutamu, 05 Potongan A-D, 06 Potongan E-H, 07 Detail Konstruksi &amp; RAB</li>
          <li><strong>8 Potongan Melintang Detail (A-A s.d. H-H)</strong> : Tole Barat, KSU, Yogya/Teluk Halte, R. Saleh, Jl. Raden Saleh 5,5 m, Tikungan Baiturrahman, Jl. KSU 7,0 m, &amp; Jembatan Sugutamu (sungai 4,4 m)</li>
          <li><strong>6 Detail Konstruksi &amp; APILL</strong> : U-Ditch 30x40 HD, Bus Lay-By, Pelican + Tactile, RHK/YBJ, Tiang APILL/PJU, Diagram Fase Green Wave + Tabel Database Kajian/RAB</li>
          <li><code>*.dxf</code> + <code>*.prj</code> + <code>README_PANDUAN_CETAK_A3_CAD.txt</code> : Berkas pendamping siap ArcMap 10.8 &amp; panduan plot A3 (${fmtSizeKb(cadInfo.rarBytes)} .RAR)</li>`;
      } else if (fmt === "cad_all") {
        listEl.innerHTML = `
          <li><code>CAD_A3_ALT0_Eksisting_Tole_Iskandar_UTM48S.dwg</code> (+ .dxf &amp; .prj) : Gambar Kondisi Eksisting (7 Lembar A3, 8 Potongan)</li>
          <li><code>CAD_A3_ALT1_MRLL_Tole_Iskandar_UTM48S.dwg</code> (+ .dxf &amp; .prj) : Pradesain ALT-1 MRLL &amp; 2 Teluk Halte (7 Lembar A3)</li>
          <li><code>CAD_A3_ALT2_Rekomendasi_Tole_Iskandar_UTM48S.dwg</code> (+ .dxf &amp; .prj) : Pradesain ALT-2 Rekomendasi ATCS Green Wave &amp; U-Ditch (7 Lembar A3)</li>
          <li><code>CAD_A3_ALT3_Pelebaran_Tole_Iskandar_UTM48S.dwg</code> (+ .dxf &amp; .prj) : Pradesain ALT-3 Pelebaran &amp; Lahan 1.450 m2 (7 Lembar A3)</li>
          <li><code>README_PANDUAN_CETAK_A3_CAD.txt</code> : Panduan cetak A3 Landscape (420x297 mm) &amp; tabel 29 layer (Total arsip ${fmtSizeKb(cadInfo.rarBytes)} .RAR)</li>`;
      } else {
        listEl.innerHTML = `
          <li><code id="vissimInpxFilename">${inpxName}</code> : Jaringan XML lengkap PTV VISSIM</li>
          <li><code>telemetri_simulasi_live.csv</code> &amp; <code>ringkasan_kinerja_ssot_20thn.csv</code> : Data analisis lengkap</li>
          <li><code>vissim_hourly_profile.csv</code> &amp; <code>vissim_corridor_nodes.csv</code> : Profil 24 jam &amp; titik koridor</li>
          <li><code>vissim_network_spec.json</code> &amp; <code>README_IMPOR_VISSIM.txt</code> : Parameter &amp; panduan (7 berkas ZIP)</li>`;
      }
    }
    const btnMain = document.getElementById("btnDownloadVissimZip");
    const btnCsv = document.getElementById("btnDownloadCsvOnly");
    const btnInpx = document.getElementById("btnDownloadInpxOnly");
    if (btnMain) {
      btnMain.textContent = fmt === "csv"
        ? "Unduh Paket CSV (.ZIP)"
        : fmt === "vissim"
          ? "Unduh Paket VISSIM (.ZIP)"
          : fmt === "cad_alt"
            ? `Unduh CAD ${altCode} A3 (.RAR)`
            : fmt === "cad_all"
              ? "Unduh Bundel CAD 4 ALT (.RAR)"
              : "Unduh Paket Keduanya (.ZIP)";
    }
    if (btnCsv) btnCsv.hidden = fmt === "vissim" || isCad;
    if (btnInpx) btnInpx.hidden = fmt === "csv" || isCad;
  }

  function openDialog(cfg) {
    const dlg = document.getElementById("vissimDialog");
    if (!dlg) return;
    loadCadManifest().then(() => {
      if (dlg.open) updateDownloadDialogPreview(window.SIM3D.App?.getConfig?.() || cfg);
    });
    updateDownloadDialogPreview(cfg);
    document.querySelectorAll('input[name="downloadFormat"]').forEach((r) => {
      if (!r._boundPreview) {
        r._boundPreview = true;
        r.addEventListener("change", () => updateDownloadDialogPreview(window.SIM3D.App?.getConfig?.() || cfg));
      }
    });
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }

  function exportCsvTelemetryOnly(cfg, telemetryHistory) {
    const csv = buildTelemetryCsv(telemetryHistory);
    const fn = `telemetri_tole_iskandar_${cfg.scenario}_${cfg.year}.csv`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    triggerDownload(blob, fn);
    return { fileName: fn, sizeBytes: blob.size };
  }

  function exportCsvBundleZip(cfg, telemetryHistory) {
    const pkg = buildCsvFiles(cfg, telemetryHistory);
    const blob = buildZipBlob(pkg.files);
    triggerDownload(blob, pkg.zipName);
    return { zipName: pkg.zipName, fileCount: pkg.files.length, sizeBytes: blob.size };
  }

  function exportZipPackage(cfg) {
    const pkg = buildPackageFiles(cfg, null);
    const blob = buildZipBlob(pkg.files);
    triggerDownload(blob, pkg.zipName);
    return { zipName: pkg.zipName, fileCount: pkg.files.length, sizeBytes: blob.size };
  }

  function exportCombinedZip(cfg, telemetryHistory) {
    const pkg = buildPackageFiles(cfg, telemetryHistory || []);
    const blob = buildZipBlob(pkg.files);
    triggerDownload(blob, pkg.zipName);
    return { zipName: pkg.zipName, fileCount: pkg.files.length, sizeBytes: blob.size };
  }

  function exportCadArchive(cfg, fmt = "cad_alt") {
    const info = getCadDownloadInfo(cfg, fmt);
    triggerUrlDownload(info.rarUrl, info.rarFile);
    return {
      format: fmt,
      zipName: info.rarFile,
      fileCount: info.isBundle ? 13 : 4,
      sizeBytes: info.rarBytes,
      rarUrl: info.rarUrl,
    };
  }

  function exportSelectedFormat(cfg, telemetryHistory) {
    const fmt = getSelectedDownloadFormat();
    if (fmt === "csv") return { format: "csv", ...exportCsvBundleZip(cfg, telemetryHistory) };
    if (fmt === "vissim") return { format: "vissim", ...exportZipPackage(cfg) };
    if (fmt === "cad_alt" || fmt === "cad_all") return exportCadArchive(cfg, fmt);
    return { format: "both", ...exportCombinedZip(cfg, telemetryHistory) };
  }

  function exportInpxOnly(cfg) {
    const inpxName = `simpang_tole_iskandar_${cfg.scenario}_${cfg.year}.inpx`;
    const blob = new Blob([buildInpxXml(cfg)], { type: "application/xml;charset=utf-8;" });
    triggerDownload(blob, inpxName);
    return inpxName;
  }

  window.SIM3D.VissimExporter = {
    openDialog,
    updateDownloadDialogPreview,
    getSelectedDownloadFormat,
    loadCadManifest,
    getCadDownloadInfo,
    exportCadArchive,
    buildInpxXml,
    buildTelemetryCsv,
    buildSsotSummaryCsv,
    buildCsvFiles,
    buildPackageFiles,
    buildZipBlob,
    exportCsvTelemetryOnly,
    exportCsvBundleZip,
    exportZipPackage,
    exportCombinedZip,
    exportSelectedFormat,
    exportInpxOnly,
  };
})();
