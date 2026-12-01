/* ==========================================================================
   js/vissim-exporter.js
   Generator Paket File Siap-Buka PTV VISSIM (.inpx XML + CSV + JSON + README)
   Pure Client-Side ZIP Encoder (Zero CDN / Zero External Dependencies) (2I)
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

  /* ------------------------------------------------------------------------
     Lightweight Standard ZIP (STORE method + IEEE CRC-32)
     ------------------------------------------------------------------------ */
  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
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

      // Local file header (30 bytes + name)
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lh.setUint16(8, 0, true); // STORE
      lh.setUint16(10, 0, true);
      lh.setUint16(12, 0x5d81, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, size, true);
      lh.setUint32(22, size, true);
      lh.setUint16(26, nameBytes.length, true);
      lh.setUint16(28, 0, true);

      localParts.push(new Uint8Array(lh.buffer), nameBytes, dataBytes);

      // Central directory header (46 bytes + name)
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

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd.buffer)], {
      type: "application/zip",
    });
  }

  /* ------------------------------------------------------------------------
     Valid PTV VISSIM .inpx XML Builder
     ------------------------------------------------------------------------ */
  function buildInpxXml(cfg) {
    const ssot = window.SIM3D.SSOT.ssot || {};
    const comp = window.SIM3D.SSOT.getComposition();
    const demandHr = Math.round(window.SIM3D.SSOT.getEffectiveDemandRate(cfg.year, cfg.period, cfg.volScale));
    const phase = window.SIM3D.Engine.computePhaseDurations(cfg.cycleLen, cfg.greenMain);
    const hasSignals = cfg.apillEnabled;

    // Proportional approach inputs (veh/h) matching corridor split
    const volEB = Math.round(demandHr * 0.39);
    const volWB = Math.round(demandHr * 0.39);
    const volKsu = Math.round(demandHr * 0.11);
    const volRs = Math.round(demandHr * 0.11);

    const sc1Xml = hasSignals
      ? `
    <signalController no="1" name="APILL Simpang KSU (Master Offset 0d)" type="FIXEDTIME" cycTm="${phase.cycleLen}" offset="0">
      <sgs>
        <signalGroup no="1" name="SG1 Mayor Jl. Tole Iskandar (KSU)" minGreen="${phase.gMain}" amber="${phase.amber}" redAmber="0" greenStart="0" greenEnd="${phase.gMain}" />
        <signalGroup no="2" name="SG2 Minor Jl. KSU / Parung Serab" minGreen="${phase.gMinor}" amber="${phase.amber}" redAmber="0" greenStart="${phase.gMain + phase.amber + phase.allRed}" greenEnd="${phase.gMain + phase.amber + phase.allRed + phase.gMinor}" />
        <signalGroup no="3" name="SG3 Proteksi Pejalan Kaki (All-Red 5d)" minGreen="${phase.pedProtect}" amber="0" redAmber="0" greenStart="${phase.cycleLen - phase.pedProtect}" greenEnd="${phase.cycleLen}" />
      </sgs>
    </signalController>
    <signalController no="2" name="APILL Simpang Raden Saleh (Green Wave Offset ${cfg.offsetSec}d)" type="FIXEDTIME" cycTm="${phase.cycleLen}" offset="${cfg.offsetSec}">
      <sgs>
        <signalGroup no="1" name="SG1 Mayor Jl. Tole Iskandar (RS)" minGreen="${phase.gMain}" amber="${phase.amber}" redAmber="0" greenStart="0" greenEnd="${phase.gMain}" />
        <signalGroup no="2" name="SG2 Minor Jl. Raden Saleh" minGreen="${phase.gMinor}" amber="${phase.amber}" redAmber="0" greenStart="${phase.gMain + phase.amber + phase.allRed}" greenEnd="${phase.gMain + phase.amber + phase.allRed + phase.gMinor}" />
        <signalGroup no="3" name="SG3 Proteksi Pejalan Kaki (All-Red 5d)" minGreen="${phase.pedProtect}" amber="0" redAmber="0" greenStart="${phase.cycleLen - phase.pedProtect}" greenEnd="${phase.cycleLen}" />
      </sgs>
    </signalController>`
      : "";

    const signalHeadsXml = hasSignals
      ? `
  <signalHeads>
    <signalHead no="1" name="SH_KSU_EB_L1" lane="1 1" pos="280.0" sg="1 1" />
    <signalHead no="2" name="SH_KSU_EB_L2" lane="1 2" pos="280.0" sg="1 1" />
    <signalHead no="3" name="SH_RS_EB_L1" lane="1 1" pos="542.0" sg="2 1" />
    <signalHead no="4" name="SH_RS_EB_L2" lane="1 2" pos="542.0" sg="2 1" />
    <signalHead no="5" name="SH_RS_WB_L1" lane="2 1" pos="280.0" sg="2 1" />
    <signalHead no="6" name="SH_RS_WB_L2" lane="2 2" pos="280.0" sg="2 1" />
    <signalHead no="7" name="SH_KSU_WB_L1" lane="2 1" pos="542.0" sg="1 1" />
    <signalHead no="8" name="SH_KSU_WB_L2" lane="2 2" pos="542.0" sg="1 1" />
    <signalHead no="9" name="SH_KSU_MINOR" lane="3 1" pos="268.0" sg="1 2" />
    <signalHead no="10" name="SH_RS_MINOR" lane="4 1" pos="272.0" sg="2 2" />
  </signalHeads>`
      : "  <signalHeads />";

    const turningComment = (ssot.turning || [])
      .map((t) => `${t.simpang} - ${t.pendekat}: BKi=${t.bki_kend}, Lurus=${t.lurus_kend}, BKa=${t.bka_kend}`)
      .join(" | ");

    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Paket Jaringan PTV VISSIM — Studi Kelayakan Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (ABT TA. 2026) -->
<!-- Pemberi Tugas: Bidang Bina Marga, DPUPR Kota Depok | Konsultan: PT. Dipha Spasia Aksata -->
<!-- Skenario: ${xmlEsc(cfg.scenario.toUpperCase())} | Tahun: ${xmlEsc(cfg.year)} | Periode: ${xmlEsc(cfg.period)} | Jarak Simpang: 261.99 m -->
<!-- Matriks Arus Belok SSOT: ${xmlEsc(turningComment)} -->
<network version="1102" vissimVersion="2024.00">
  <simulation simPeriod="4200" simRes="10" randSeed="42" useMaxSimSpeed="false">
    <comment>Warm-up 600 det + Evaluasi 3600 det | Kalibrasi Target GEH &lt; 5.0 | Multi-seed: 42, 77, 101, 205, 309</comment>
  </simulation>

  <drivingBehaviors>
    <drivingBehavior no="1" name="Urban Depok (Wiedemann 74)" carFollowModType="WIEDEMANN74" w74ax="2.00" w74bxAdd="2.00" w74bxMult="3.00" latDirChgMinTm="0.50" />
  </drivingBehaviors>

  <vehicleTypes>
    <vehicleType no="100" name="MP (Mobil Pribadi)" category="CAR" length="4.30" width="1.80" />
    <vehicleType no="200" name="KB (Truk / Kendaraan Berat)" category="HGV" length="7.50" width="2.30" />
    <vehicleType no="300" name="Bus (Biskita Trans Depok)" category="BUS" length="8.50" width="2.36" />
    <vehicleType no="400" name="AU (Angkot Depok)" category="CAR" length="4.05" width="1.68" />
    <vehicleType no="600" name="SM (Sepeda Motor)" category="BIKE" length="1.90" width="0.72" />
  </vehicleTypes>

  <vehicleCompositions>
    <vehicleComposition no="1" name="Komposisi 5 Golongan Koridor Tole Iskandar">
      <vehCompRelFlows>
        <vehicleCompositionRelativeFlow vehType="600" relFlow="${comp.sm.toFixed(4)}" desSpeedDistr="45" />
        <vehicleCompositionRelativeFlow vehType="100" relFlow="${comp.mp.toFixed(4)}" desSpeedDistr="42" />
        <vehicleCompositionRelativeFlow vehType="400" relFlow="${comp.au.toFixed(4)}" desSpeedDistr="36" />
        <vehicleCompositionRelativeFlow vehType="200" relFlow="${comp.kb.toFixed(4)}" desSpeedDistr="34" />
        <vehicleCompositionRelativeFlow vehType="300" relFlow="${comp.bus.toFixed(4)}" desSpeedDistr="36" />
      </vehCompRelFlows>
    </vehicleComposition>
  </vehicleCompositions>

  <links>
    <!-- Koordinat metrik lokal berpusat di titik tengah koridor (EPSG:32748, KSU=(-130.26,13.81), RS=(130.26,-13.81)) -->
    <link no="1" name="Jl. Tole Iskandar Eastbound (Barat -> Timur)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="-420.00" y="41.52" zOffset="0" />
          <point3D x="-130.26" y="13.81" zOffset="0" />
          <point3D x="130.26" y="-13.81" zOffset="0" />
          <point3D x="420.00" y="-32.00" zOffset="0" />
        </points3D>
      </geometry>
      <lanes>
        <lane width="3.10" />
        <lane width="3.10" />
      </lanes>
    </link>
    <link no="2" name="Jl. Tole Iskandar Westbound (Timur -> Barat)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="420.00" y="-25.50" zOffset="0" />
          <point3D x="130.26" y="-7.31" zOffset="0" />
          <point3D x="-130.26" y="20.31" zOffset="0" />
          <point3D x="-420.00" y="48.02" zOffset="0" />
        </points3D>
      </geometry>
      <lanes>
        <lane width="3.10" />
        <lane width="3.10" />
      </lanes>
    </link>
    <link no="3" name="Pendekat Selatan Jl. KSU (Parung Serab -> Simpang KSU)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="-360.00" y="-195.00" zOffset="0" />
          <point3D x="-215.00" y="-95.00" zOffset="0" />
          <point3D x="-130.26" y="13.81" zOffset="0" />
        </points3D>
      </geometry>
      <lanes>
        <lane width="3.50" />
        <lane width="3.50" />
      </lanes>
    </link>
    <link no="4" name="Pendekat Selatan Jl. Raden Saleh (-> Simpang Raden Saleh)" linkBehavType="1">
      <geometry>
        <points3D>
          <point3D x="108.00" y="-295.00" zOffset="0" />
          <point3D x="123.00" y="-105.00" zOffset="0" />
          <point3D x="130.26" y="-13.81" zOffset="0" />
        </points3D>
      </geometry>
      <lanes>
        <lane width="3.20" />
        <lane width="3.20" />
      </lanes>
    </link>
    <!-- Connectors Belok di Simpang KSU dan Simpang Raden Saleh -->
    <link no="101" name="Connector KSU Selatan -> Tole Iskandar Timur" linkBehavType="1">
      <fromLinkEndSpec lane="3 1" pos="295.0" />
      <toLinkEndSpec lane="1 1" pos="305.0" />
    </link>
    <link no="102" name="Connector KSU Selatan -> Tole Iskandar Barat" linkBehavType="1">
      <fromLinkEndSpec lane="3 2" pos="295.0" />
      <toLinkEndSpec lane="2 2" pos="560.0" />
    </link>
    <link no="103" name="Connector Raden Saleh -> Tole Iskandar Barat" linkBehavType="1">
      <fromLinkEndSpec lane="4 2" pos="280.0" />
      <toLinkEndSpec lane="2 1" pos="295.0" />
    </link>
    <link no="104" name="Connector Raden Saleh -> Tole Iskandar Timur" linkBehavType="1">
      <fromLinkEndSpec lane="4 1" pos="280.0" />
      <toLinkEndSpec lane="1 2" pos="565.0" />
    </link>
  </links>

  <vehicleInputs>
    <vehicleInput no="1" name="Arus Mayor Barat-Timur (Jl. Tole Iskandar)" link="1">
      <timeIntVehVols>
        <timeIntervalVehVolume timeInt="1 0" volume="${volEB}" vehComp="1" />
      </timeIntVehVols>
    </vehicleInput>
    <vehicleInput no="2" name="Arus Mayor Timur-Barat (Jl. Tole Iskandar)" link="2">
      <timeIntVehVols>
        <timeIntervalVehVolume timeInt="1 0" volume="${volWB}" vehComp="1" />
      </timeIntVehVols>
    </vehicleInput>
    <vehicleInput no="3" name="Arus Minor Jl. KSU / Parung Serab" link="3">
      <timeIntVehVols>
        <timeIntervalVehVolume timeInt="1 0" volume="${volKsu}" vehComp="1" />
      </timeIntVehVols>
    </vehicleInput>
    <vehicleInput no="4" name="Arus Minor Jl. Raden Saleh" link="4">
      <timeIntVehVols>
        <timeIntervalVehVolume timeInt="1 0" volume="${volRs}" vehComp="1" />
      </timeIntVehVols>
    </vehicleInput>
  </vehicleInputs>

  <vehicleRoutingDecisionsStatic>
    <vehicleRoutingDecisionStatic no="1" name="Routing Simpang KSU Selatan" link="3" pos="240.0">
      <vehRoutSta>
        <vehicleRouteStatic no="1" name="KSU ke Timur (Tole Iskandar)" destLink="1" destPos="780.0" relFlow="0.55" />
        <vehicleRouteStatic no="2" name="KSU ke Barat (Margonda)" destLink="2" destPos="780.0" relFlow="0.45" />
      </vehRoutSta>
    </vehicleRoutingDecisionStatic>
    <vehicleRoutingDecisionStatic no="2" name="Routing Simpang Raden Saleh Selatan" link="4" pos="230.0">
      <vehRoutSta>
        <vehicleRouteStatic no="1" name="Raden Saleh ke Barat (KSU/Margonda)" destLink="2" destPos="780.0" relFlow="0.55" />
        <vehicleRouteStatic no="2" name="Raden Saleh ke Timur (Simpangan)" destLink="1" destPos="780.0" relFlow="0.45" />
      </vehRoutSta>
    </vehicleRoutingDecisionStatic>
  </vehicleRoutingDecisionsStatic>

  <signalControllers>${sc1Xml}
  </signalControllers>
${signalHeadsXml}
</network>
`;
  }

  function toCsv(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return "";
    const keys = Object.keys(rows[0]);
    return [keys.join(","), ...rows.map((r) => keys.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  }

  function buildReadme(cfg, inpxName) {
    const phase = window.SIM3D.Engine.computePhaseDurations(cfg.cycleLen, cfg.greenMain);
    const demandHr = Math.round(window.SIM3D.SSOT.getEffectiveDemandRate(cfg.year, cfg.period, cfg.volScale));
    return [
      "================================================================================",
      "PAKET IMPOR PTV VISSIM — STUDI KELAYAKAN SIMPANG GANDA KOTA DEPOK (ABT TA. 2026)",
      "Koridor: Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (Jarak 261,99 m)",
      "Instansi: Bidang Bina Marga, DPUPR Kota Depok | Konsultan: PT. Dipha Spasia Aksata",
      "================================================================================",
      "",
      `Skenario Aktif    : ${cfg.scenario.toUpperCase()}`,
      `Tahun Proyeksi    : ${cfg.year}`,
      `Periode Jam       : ${cfg.period.toUpperCase()}`,
      `Volume Jam Puncak : ${demandHr.toLocaleString("id-ID")} kend/jam (pengali ${cfg.volScale.toFixed(2)}x)`,
      `APILL Terkoordinasi: ${cfg.apillEnabled ? "AKTIF" : "TIDAK AKTIF (Tak Bersinyal)"}`,
      `Waktu Siklus      : ${phase.cycleLen} det (Mayor ${phase.gMain}d + Kuning 3d + AllRed 2d + Minor ${phase.gMinor}d + Kuning 3d + AllRed 2d + Pejalan Kaki ${phase.pedProtect}d)`,
      `Offset Green Wave : ${cfg.offsetSec} det (Simpang KSU -> Simpang Raden Saleh)`,
      "",
      "LANGKAH IMPOR KE PTV VISSIM (v2022 - v2025):",
      `1. Ekstrak seluruh berkas ZIP ini ke satu folder kerja lokal.`,
      `2. Buka PTV VISSIM -> File -> Open -> pilih '${inpxName}'.`,
      "3. Periksa menu Signal Control -> Signal Controllers untuk memverifikasi fase & offset Green Wave.",
      "4. Jika ingin memperbarui volume dari hasil survei lapangan primer, rujuk 'vissim_hourly_profile.csv'",
      "   dan 'vissim_turning_volumes.csv' yang telah disinkronkan dari basis data SSOT / Traffic Counting.",
      "5. Jalankan simulasi multi-seed (5 random seed: 42, 77, 101, 205, 309) dengan warm-up 600 det",
      "   dan evaluasi 3600 det, lalu cek kalibrasi target GEH < 5,0 pada minimal 85% titik pengamatan.",
      "",
    ].join("\r\n");
  }

  function triggerDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function openDialog(cfg) {
    const dlg = document.getElementById("vissimDialog");
    const grid = document.getElementById("vissimSummaryGrid");
    const fnEl = document.getElementById("vissimInpxFilename");
    if (!dlg || !grid) return;

    const phase = window.SIM3D.Engine.computePhaseDurations(cfg.cycleLen, cfg.greenMain);
    const demandHr = Math.round(window.SIM3D.SSOT.getEffectiveDemandRate(cfg.year, cfg.period, cfg.volScale));
    const inpxName = `koridor_tole_iskandar_${cfg.scenario}_${cfg.year}.inpx`;
    if (fnEl) fnEl.textContent = inpxName;

    grid.innerHTML = `
      <div class="vissim-stat"><span>Skenario &amp; Tahun</span><strong>${cfg.scenario.toUpperCase()} — Tahun ${cfg.year} (${cfg.period.toUpperCase()})</strong></div>
      <div class="vissim-stat"><span>Arus Puncak Terpakai</span><strong>${demandHr.toLocaleString("id-ID")} kend/jam (${cfg.volScale.toFixed(2)}x)</strong></div>
      <div class="vissim-stat"><span>Pengaturan APILL</span><strong>${cfg.apillEnabled ? `Siklus ${phase.cycleLen}d (${phase.gMain}d / ${phase.gMinor}d / Ped ${phase.pedProtect}d)` : "Tak Bersinyal (Unsignalized)"}</strong></div>
      <div class="vissim-stat"><span>Offset Green Wave &amp; Model</span><strong>Offset ${cfg.offsetSec}d | Wiedemann-74</strong></div>
    `;

    dlg.showModal();
  }

  function exportZipPackage(cfg) {
    const ssot = window.SIM3D.SSOT.ssot || {};
    const inpxName = `koridor_tole_iskandar_${cfg.scenario}_${cfg.year}.inpx`;
    const phase = window.SIM3D.Engine.computePhaseDurations(cfg.cycleLen, cfg.greenMain);

    const specJson = JSON.stringify(
      {
        proyek: "Studi Kelayakan Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (ABT TA. 2026)",
        instansi: "Bidang Bina Marga, DPUPR Kota Depok",
        konsultan: "PT. Dipha Spasia Aksata",
        skenario_aktif: cfg.scenario,
        tahun: cfg.year,
        periode: cfg.period,
        jarak_antar_simpang_m: 261.99,
        radius_jaringan_m: 500,
        car_following: { model: "Wiedemann 74", ax: 2.0, bx_add: 2.0, bx_mult: 3.0 },
        signal: {
          enabled: cfg.apillEnabled,
          cycle_s: phase.cycleLen,
          major_green_s: phase.gMain,
          minor_green_s: phase.gMinor,
          amber_s: phase.amber,
          all_red_s: phase.allRed,
          pedestrian_protect_s: phase.pedProtect,
          offset_ksu_to_rs_s: cfg.offsetSec,
        },
        random_seeds: [42, 77, 101, 205, 309],
        sumber_data: ssot.status_sumber || "SSOT 2026",
      },
      null,
      2
    );

    const files = [
      { name: inpxName, content: buildInpxXml(cfg) },
      { name: "vissim_hourly_profile.csv", content: toCsv(ssot.hourly_24h || []) },
      { name: "vissim_turning_volumes.csv", content: toCsv(ssot.turning || []) },
      { name: "vissim_network_spec.json", content: specJson },
      { name: "README_IMPOR_VISSIM.txt", content: buildReadme(cfg, inpxName) },
    ];

    const blob = buildZipBlob(files);
    triggerDownload(blob, `PTV_VISSIM_ToleIskandar_${cfg.scenario}_${cfg.year}.zip`);
    return { zipName: `PTV_VISSIM_ToleIskandar_${cfg.scenario}_${cfg.year}.zip`, fileCount: files.length };
  }

  function exportInpxOnly(cfg) {
    const inpxName = `koridor_tole_iskandar_${cfg.scenario}_${cfg.year}.inpx`;
    const blob = new Blob([buildInpxXml(cfg)], { type: "application/xml;charset=utf-8;" });
    triggerDownload(blob, inpxName);
    return inpxName;
  }

  window.SIM3D.VissimExporter = {
    openDialog,
    buildInpxXml,
    exportZipPackage,
    exportInpxOnly,
  };
})();
