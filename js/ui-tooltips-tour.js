/* ==========================================================================
   js/ui-tooltips-tour.js — KAJIAN_2 v4.1 (Simpang Jl. Tole Iskandar - KSU - Raden Saleh)
   Glosarium Hover Otomatis (<abbr class="abbr-term">, 75+ istilah teknis KAJIAN_2)
   + Tooltip (i) WCAG 1.4.13 + Panduan Tur Interaktif 9 Langkah
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  const ABBR_GLOSSARY = {
    "APILL": { full: "Alat Pemberi Isyarat Lalu Lintas", desc: "Lampu pengatur lalu lintas bersinyal pada simpang jalan mengacu Permenhub PM 49/2014." },
    "ATCS": { full: "Area Traffic Control System", desc: "Sistem pengendalian lampu lalu lintas terpadu & adaptif (Green Wave 80 dtk offset 22 dtk) berbasis detektor arus Dishub." },
    "PKJI": { full: "Pedoman Kapasitas Jalan Indonesia", desc: "Pedoman resmi Bina Marga (09/P/BM/2023) untuk menghitung kapasitas, DJ, dan tundaan ruas serta simpang." },
    "PDGJ": { full: "Pedoman Desain Geometrik Jalan", desc: "Pedoman teknis Bina Marga (13/P/BM/2021) mengenai lebar lajur, radius tikung, dan kanalisasi simpang." },
    "DJ": { full: "Derajat Kejenuhan", desc: "Rasio arus lalu lintas terhadap kapasitas (Q/C) pada simpang menurut PKJI 2023; batas ideal desain <= 0,85." },
    "LOS": { full: "Level of Service (Tingkat Pelayanan)", desc: "Klasifikasi mutu pelayanan jalan/simpang dari A (sangat lancar) hingga F (macet parah) sesuai PM 96/2015." },
    "V/C": { full: "Volume-to-Capacity Ratio", desc: "Perbandingan volume lalu lintas terhadap kapasitas ruas jalan 2/2-TT; ambang ideal <= 0,85." },
    "SMP": { full: "Satuan Mobil Penumpang", desc: "Satuan arus lalu lintas terkonversi agar berbagai golongan kendaraan dapat dijumlahkan secara ekuivalen." },
    "smp": { full: "Satuan Mobil Penumpang", desc: "Satuan arus lalu lintas terkonversi (ekuivalen mobil penumpang) sesuai PKJI 2023." },
    "EMP": { full: "Ekuivalen Mobil Penumpang", desc: "Faktor konversi kendaraan ke SMP menurut PKJI 2023 (SM = 0,20; MP/AU = 1,00; Bus/KB = 1,80)." },
    "WH": { full: "Waktu Hijau", desc: "Durasi fase lampu hijau efektif pada satu pendekat simpang APILL dalam satuan detik." },
    "TLL": { full: "Tundaan Lalu Lintas", desc: "Waktu tunda akibat interaksi arus kendaraan dan fase merah APILL (detik/smp)." },
    "TG": { full: "Tundaan Geometrik", desc: "Waktu tunda akibat perlambatan dan percepatan kendaraan saat membelok atau melintasi simpang." },
    "VB": { full: "Kecepatan Arus Bebas", desc: "Kecepatan rata-rata kendaraan pada kondisi arus sangat lengang (km/jam) menurut PKJI 2023." },
    "VBD": { full: "Kecepatan Arus Bebas Dasar", desc: "Nilai awal kecepatan arus bebas ruas perkotaan sebelum koreksi lebar lajur dan hambatan samping." },
    "FHS": { full: "Faktor Koreksi Hambatan Samping", desc: "Faktor penyesuaian kapasitas terhadap kelas hambatan samping koridor (angkot ngetem, PKL, akses toko)." },
    "FUK": { full: "Faktor Ukuran Kota", desc: "Faktor koreksi kapasitas menurut jumlah penduduk; Kota Depok (2,17 juta jiwa) bernilai 1,00." },
    "KHS": { full: "Kelas Hambatan Samping", desc: "Kategori intensitas gangguan tepi jalan: Rendah, Sedang, Tinggi, atau Sangat Tinggi." },
    "PV2": { full: "Indeks Pejalan Kaki x Kuadrat Arus Kendaraan", desc: "Kriteria fasilitas penyeberangan; tingginya arus di depan Yogya Depok / Gema Pesona mensyaratkan Pelican Crossing." },
    "Rumija": { full: "Ruang Milik Jalan", desc: "Lahan koridor jalan milik pemerintah (0 m2 pembebasan lahan baru pada Alternatif 2 Rekomendasi)." },
    "RHK": { full: "Ruang Henti Khusus (Sepeda Motor)", desc: "Kotak merah di depan garis henti mobil agar sepeda motor tertib mengantre di depan saat lampu merah." },
    "YBJ": { full: "Yellow Box Junction", desc: "Marka kotak kuning bergaris silang di tengah simpang untuk melarang kendaraan berhenti dan mengunci simpang." },
    "MRLL": { full: "Manajemen dan Rekayasa Lalu Lintas", desc: "Penataan operasi lalu lintas (rambu, marka, larangan parkir 25 m, teluk halte) tanpa pembebasan lahan." },
    "RPPJ": { full: "Rambu Pendahulu Petunjuk Jurusan", desc: "Papan rambu penunjuk arah lajur agar pengemudi mempersiapkan posisi sejak jauh sebelum simpang." },
    "PJU": { full: "Penerangan Jalan Umum", desc: "Lampu penerangan koridor jalan berbasis LED sesuai Permenhub PM 47/2023." },
    "2/2-TT": { full: "2 Lajur 2 Arah Tak Terbagi", desc: "Tipe jalan eksisting Jl. Tole Iskandar, Jl. KSU, dan Jl. Raden Saleh (1 lajur per arah tanpa median)." },
    "4/2-T": { full: "4 Lajur 2 Arah Terbagi", desc: "Tipe jalan perkotaan 2 lajur per arah bermedian (seperti boulevard akses perumahan)." },
    "KSU": { full: "Jl. Raya Parung Serab (KSU)", desc: "Kaki selatan Titik 2 (Simpang KSU) berjarak 261,99 m di barat Simpang Raden Saleh." },
    "RS": { full: "Simpang Raden Saleh (Titik 1)", desc: "Simpang-T kritis antara Jl. Tole Iskandar dan Jl. Raden Saleh tepat di depan Mosta Furniture." },
    "BKi": { full: "Belok Kiri", desc: "Pergerakan belok ke arah kiri pada kaki simpang." },
    "BKa": { full: "Belok Kanan", desc: "Pergerakan belok ke arah kanan yang memerlukan pengendalian fase sinyal APILL." },
    "SM": { full: "Sepeda Motor", desc: "Golongan kendaraan roda dua (54,0% arus koridor; EMP = 0,20 smp pada PKJI 2023)." },
    "MP": { full: "Mobil Penumpang / Pribadi (MPV/Sedan)", desc: "Golongan kendaraan penumpang pribadi (36,0% arus koridor; EMP = 1,00 smp)." },
    "MPV": { full: "Multi-Purpose Vehicle (Mobil Keluarga)", desc: "Jenis mobil penumpang pribadi yang dominan di koridor Jl. Tole Iskandar." },
    "AU": { full: "Angkutan Umum / Angkot", desc: "Angkutan kota Depok (6,0% arus koridor; EMP = 1,00 smp)." },
    "MPU": { full: "Mobil Penumpang Umum", desc: "Istilah baku regulasi untuk angkutan umum mikro/angkot berkapasitas kecil." },
    "KB": { full: "Kendaraan Berat (Truk / Bus Besar)", desc: "Golongan truk dan kendaraan angkutan berat (3,7% arus koridor; EMP = 1,80 smp)." },
    "LHR": { full: "Lalu Lintas Harian Rata-Rata", desc: "Total volume kendaraan yang melintasi koridor dalam 24 jam (kend/hari)." },
    "TC": { full: "Traffic Counting (Pencacahan Lalu Lintas)", desc: "Pengukuran volume dan komposisi kendaraan per interval 15 menit (survei manual atau CV/YOLO)." },
    "PED": { full: "Pedestrian (Pejalan Kaki)", desc: "Komponen hambatan samping berupa pejalan kaki yang berjalan di tepi jalan atau menyeberang (bobot 0,5)." },
    "PSV": { full: "Parking / Stopping Vehicles", desc: "Komponen hambatan samping akibat kendaraan parkir atau angkot ngetem di badan jalan (bobot 1,0)." },
    "EEV": { full: "Entry / Exit Vehicles", desc: "Komponen hambatan samping akibat kendaraan keluar-masuk Yogya Depok, Gema Pesona, & ruko (bobot 0,7)." },
    "SMV": { full: "Slow Moving Vehicles", desc: "Komponen hambatan samping berupa kendaraan lambat atau tak bermotor di tepi jalan (bobot 0,4)." },
    "SSOT": { full: "Single Source of Truth", desc: "Satu basis data terpadu dari Model Excel teraudit sehingga angka laporan, grafik, dan WebApp 100% sinkron." },
    "NPV": { full: "Net Present Value (Nilai Kini Bersih)", desc: "Selisih nilai sekarang manfaat ekonomi dikurangi biaya pada SDR 10% (20 tahun); layak jika NPV > 0." },
    "BCR": { full: "Benefit-Cost Ratio (Rasio Manfaat-Biaya)", desc: "Perbandingan PV Manfaat terhadap PV Biaya (Pd T-19-2005-B); layak ekonomi jika BCR > 1,0." },
    "IRR": { full: "Internal Rate of Return", desc: "Tingkat pengembalian ekonomi internal proyek (%); layak ekonomi jika melampaui SDR 10%." },
    "PV": { full: "Present Value (Nilai Sekarang)", desc: "Nilai biaya atau manfaat arus kas 20 tahun yang didiskontokan ke tahun dasar 2026." },
    "SDR": { full: "Social Discount Rate", desc: "Tingkat diskonto sosial sebesar 10%/tahun sesuai pedoman kelayakan ekonomi jalan Pd T-19-2005-B." },
    "MCA": { full: "Multi-Criteria Analysis (Evaluasi Multikriteria)", desc: "Penilaian bobot terpadu 7 kriteria KAK (lalu lintas, keselamatan, ekonomi, geometrik, sosial, kebencanaan, pelaksanaan)." },
    "RAB": { full: "Rencana Anggaran Biaya", desc: "Perkiraan biaya investasi konstruksi, peralatan ATCS, marka/rambu, drainase, dan O&M per alternatif." },
    "O&M": { full: "Operasi dan Pemeliharaan", desc: "Biaya operasional dan pemeliharaan rutin tahunan (2,5% nilai fisik non-lahan)." },
    "DED": { full: "Detail Engineering Design", desc: "Perencanaan teknis rinci gambar kerja dan spesifikasi teknis pasca studi kelayakan." },
    "VOT": { full: "Value of Time (Nilai Waktu Perjalanan)", desc: "Nilai ekonomi waktu pengguna jalan (Rp/kend-jam) berdasarkan UMK Kota Depok 2026." },
    "BOK": { full: "Biaya Operasional Kendaraan", desc: "Biaya BBM, ban, oli, dan perawatan kendaraan (Pd T-15-2005-B) yang dihemat akibat penurunan tundaan." },
    "APBD": { full: "Anggaran Pendapatan dan Belanja Daerah", desc: "Sumber pendanaan daerah Pemerintah Kota Depok untuk investasi efisien Rp3,42 M (Alt 2)." },
    "OSM": { full: "OpenStreetMap", desc: "Basis data peta vektor geospasial terbuka (jaringan jalan, Sungai Sugutamu, dan 2.129 tapak bangunan nyata)." },
    "UTM": { full: "Universal Transverse Mercator", desc: "Sistem proyeksi koordinat metrik (EPSG:32748 / Zona 48S) untuk akurasi jarak 1:1 dalam meter." },
    "GEH": { full: "Geoffrey E. Havers Statistic", desc: "Uji statistik kalibrasi volume model mikrosimulasi terhadap data lapangan; target validasi GEH < 5,0." },
    "YOLO": { full: "You Only Look Once (Computer Vision)", desc: "Algoritma deteksi objek berbasis AI untuk pencacahan otomatis 5 golongan kendaraan dari video CCTV." },
    "CSV": { full: "Comma-Separated Values", desc: "Format berkas tabel teks standar untuk ekspor telemetri dan impor data Traffic Counting." },
    "JSON": { full: "JavaScript Object Notation", desc: "Format pertukaran data terstruktur untuk sinkronisasi otomatis SSOT dan geometri 3D." },
    "INPX": { full: "PTV VISSIM Network File (.inpx)", desc: "Berkas jaringan XML resmi yang dapat dibuka langsung di perangkat lunak PTV VISSIM." },
    "VISSIM": { full: "PTV VISSIM (Verkehr In Stadten - SIMulationsmodell)", desc: "Perangkat lunak standar internasional mikrosimulasi lalu lintas berbasis model Wiedemann-74." },
    "FPS": { full: "Frames Per Second", desc: "Jumlah bingkai grafis 3D yang dirender per detik pada layar simulasi." },
    "DPUPR": { full: "Dinas Pekerjaan Umum dan Penataan Ruang", desc: "Instansi pemberi tugas Pemerintah Kota Depok (Bidang Bina Marga)." },
    "SPBU": { full: "Stasiun Pengisian Bahan Bakar Umum", desc: "SPBU Pertamina 34-16416 di sisi selatan Jl. Tole Iskandar (~95 m barat Simpang KSU)." },
    "PKL": { full: "Pedagang Kaki Lima", desc: "Aktivitas usaha tepi jalan yang memengaruhi kapasitas efektif dan keselamatan pejalan kaki." },
    "KAK": { full: "Kerangka Acuan Kerja", desc: "Dokumen resmi lingkup Studi Kelayakan Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (6 Okt 2026)." },
  };

  const ABBR_KEYS_SORTED = Object.keys(ABBR_GLOSSARY).sort((a, b) => b.length - a.length);
  const ABBR_REGEX = new RegExp(
    `(?<![A-Za-z0-9/\\-])(${ABBR_KEYS_SORTED.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![A-Za-z0-9/\\-])`,
    "g"
  );
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "OPTION", "SELECT", "INPUT", "TEXTAREA", "CODE", "ABBR", "SVG", "CANVAS", "TITLE"]);

  function decorateAbbreviations(rootEl) {
    if (!rootEl) return;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || node.nodeValue.trim().length < 2) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p || SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (p.closest("abbr, code, select, svg, .info-btn, .hotspot-num, .sc-chip-num, #appTooltip, #hotspotHovercard")) {
          return NodeFilter.FILTER_REJECT;
        }
        ABBR_REGEX.lastIndex = 0;
        return ABBR_REGEX.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });

    const targets = [];
    let cur;
    while ((cur = walker.nextNode())) targets.push(cur);

    for (const textNode of targets) {
      const txt = textNode.nodeValue;
      ABBR_REGEX.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let match;
      while ((match = ABBR_REGEX.exec(txt)) !== null) {
        if (match.index > lastIdx) frag.appendChild(document.createTextNode(txt.slice(lastIdx, match.index)));
        const token = match[1];
        const abbr = document.createElement("abbr");
        abbr.className = "abbr-term";
        abbr.tabIndex = 0;
        abbr.dataset.abbr = token;
        abbr.textContent = token;
        frag.appendChild(abbr);
        lastIdx = match.index + token.length;
      }
      if (lastIdx < txt.length) frag.appendChild(document.createTextNode(txt.slice(lastIdx)));
      textNode.parentNode?.replaceChild(frag, textNode);
    }
  }

  function initTooltips() {
    const tipEl = document.getElementById("appTooltip");
    const tipTitle = document.getElementById("appTooltipTitle");
    const tipBody = document.getElementById("appTooltipBody");
    if (!tipEl) return;

    const hasNativePopover = typeof tipEl.showPopover === "function";
    let activeTrigger = null;
    let hideTimer = null;

    function showFor(triggerEl) {
      if (!triggerEl) return;
      clearTimeout(hideTimer);
      activeTrigger = triggerEl;
      if (triggerEl.dataset.abbr && ABBR_GLOSSARY[triggerEl.dataset.abbr]) {
        const entry = ABBR_GLOSSARY[triggerEl.dataset.abbr];
        tipTitle.textContent = `${triggerEl.dataset.abbr} — ${entry.full}`;
        tipBody.textContent = entry.desc;
      } else {
        tipTitle.textContent = triggerEl.dataset.tipTitle || "Informasi";
        tipBody.textContent = triggerEl.dataset.tip || "";
      }

      if (hasNativePopover) {
        try { tipEl.showPopover(); } catch (e) { tipEl.style.display = "block"; }
      } else {
        tipEl.classList.add(":popover-open");
        tipEl.style.display = "block";
      }

      const rect = triggerEl.getBoundingClientRect();
      const tw = tipEl.offsetWidth || 295;
      const th = tipEl.offsetHeight || 98;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const gap = 10;

      let left = Math.max(12, Math.min(vw - tw - 12, rect.left + rect.width / 2 - tw / 2));
      let top = rect.bottom + gap;
      if (top + th > vh - 12) top = rect.top - th - gap;
      if (top < 12) top = 12;

      tipEl.style.left = `${Math.round(left)}px`;
      tipEl.style.top = `${Math.round(top)}px`;
    }

    function hideImmediate() {
      clearTimeout(hideTimer);
      activeTrigger = null;
      if (hasNativePopover) {
        try { if (tipEl.matches(":popover-open")) tipEl.hidePopover(); } catch (e) { tipEl.style.display = "none"; }
      } else {
        tipEl.classList.remove(":popover-open");
        tipEl.style.display = "none";
      }
    }

    function scheduleHide() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideImmediate, 180);
    }

    const matchTrigger = (el) => el?.closest?.(".info-btn, abbr.abbr-term");

    document.addEventListener("pointerenter", (e) => { const t = matchTrigger(e.target); if (t) showFor(t); }, true);
    document.addEventListener("pointerleave", (e) => { const t = matchTrigger(e.target); if (t && t === activeTrigger) scheduleHide(); }, true);
    document.addEventListener("focusin", (e) => { const t = matchTrigger(e.target); if (t) showFor(t); });
    document.addEventListener("focusout", (e) => { const t = matchTrigger(e.target); if (t && t === activeTrigger) scheduleHide(); });
    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(".info-btn");
      if (btn) {
        e.preventDefault(); e.stopPropagation();
        if (activeTrigger === btn) hideImmediate(); else showFor(btn);
      } else if (!e.target?.closest?.("#appTooltip") && !e.target?.closest?.("abbr.abbr-term")) {
        hideImmediate();
      }
    });

    tipEl.addEventListener("pointerenter", () => clearTimeout(hideTimer));
    tipEl.addEventListener("pointerleave", scheduleHide);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideImmediate(); });

    decorateAbbreviations(document.body);
    window.SIM3D.Glossary = { terms: ABBR_GLOSSARY, decorate: decorateAbbreviations };
  }

  const TOUR_STEPS = [
    {
      target: "#tourTargetHeader",
      title: "Selamat Datang di Mikrosimulasi Lalu Lintas 3D",
      body: "Visualisasi interaktif Bidang Bina Marga DPUPR Kota Depok untuk Simpang Ganda 261,99 m Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (2/2-TT) di atas citra satelit 1:1 UTM lengkap landmark Yogya Depok, Gema Pesona Estate, Mosta Furniture, Masjid Baiturrahman, SPBU 34-16416, dan Jembatan Sungai Sugutamu.",
    },
    {
      target: "#tourTargetToolbar",
      title: "Skenario Alt 0–3, Proyeksi +20 Thn (2026–2046) & 24 Jam",
      body: "Bandingkan 4 skenario (Alt 0 Eksisting, Alt 1 MRLL, Alt 2 Rekomendasi Green Wave, Alt 3 Pelebaran + Lahan) pada horizon 2026–2046 dan 4 periode jam termasuk Dinamis 24 Jam dengan transisi PJU otomatis.",
    },
    {
      target: "#tourTargetCamera",
      title: "Preset Kamera & 5 Pin Hotspot Intervensi 3D",
      body: "Berpindah cepat ke Simpang KSU, Pelican Crossing Yogya Depok / Gema Pesona, Simpang Raden Saleh / Mosta Furniture, dan Jembatan Sungai Sugutamu. Arahkan kursor ke pin angka 1–5 di peta 3D untuk melihat dampak SSOT secara langsung.",
    },
    {
      target: "#tourTargetMapNav",
      title: "Kompas Utara (U) & Mode Putar / Geser Layar",
      body: "Klik ikon Kompas (U) untuk mengembalikan pandangan Utara di Atas. Klik Putar/Geser untuk beralih antara rotasi 3D dan pan layar menggunakan klik kiri mouse.",
    },
    {
      target: "#tourTargetApill",
      title: "APILL Green Wave 80d (Offset 22d) + RHK + Pelican",
      body: "Uji koordinasi sinyal Simpang KSU dan Raden Saleh (80d, offset 22d), perilaku aktif RHK Motor saat merah, serta Pelican Crossing midblock di depan Yogya Depok dengan pejalan kaki 3D terartikulasi off-aspal.",
    },
    {
      target: "#tourTargetTelemetry",
      title: "Telemetri Real-Time & Status Spillback 261,99 m",
      body: "Pantau kendaraan aktif, throughput, kecepatan, tundaan, antrean Simpang KSU, antrean Simpang Raden Saleh, status spillback, dan Tingkat Pelayanan (LOS) secara langsung.",
    },
    {
      target: "#btnDashboard",
      title: "Mini Dashboard Analitik 5 Tab (SSOT 2026–2046)",
      body: "Buka Mini Dashboard untuk memeriksa proyeksi 20 tahun (2026–2046), 6 ruas & hambatan samping, arus 24 jam, RAB & ekonomi 20 tahun (NPV/BCR/IRR/Sensitivitas), serta MCA. Arahkan kursor pada singkatan bergaris bawah titik-titik untuk definisinya.",
    },
    {
      target: "#btnDataSync",
      title: "Sinkronisasi SSOT & Impor Traffic Counting",
      body: "Setiap pembaruan data SSOT terdeteksi otomatis. Anda juga dapat mengunggah berkas CSV/JSON pencacahan YOLO-OpenCV atau survei 3 sesi langsung di browser.",
    },
    {
      target: "#btnVissimExport",
      title: "Ekspor Paket Siap-Buka PTV VISSIM (.ZIP)",
      body: "Unduh paket ZIP siap impor PTV VISSIM (.inpx XML valid 2 simpang terkoordinasi + CSV volume + panduan) sesuai skenario dan tahun proyeksi aktif.",
    },
  ];

  let tourIdx = -1;

  function initTour() {
    const dlg = document.getElementById("tourDialog");
    const spot = document.getElementById("tourSpotlight");
    const counter = document.getElementById("tourStepCounter");
    const titleEl = document.getElementById("tourStepTitle");
    const bodyEl = document.getElementById("tourStepBody");
    const dotsEl = document.getElementById("tourDots");
    const btnPrev = document.getElementById("btnTourPrev");
    const btnNext = document.getElementById("btnTourNext");
    const btnSkip = document.getElementById("btnTourSkip");
    const btnSkipTop = document.getElementById("btnTourSkipTop");
    const btnStart = document.getElementById("btnStartTour");
    if (!dlg || !spot) return;

    const hasNativePopover = typeof dlg.showPopover === "function";

    function positionTourStep(step) {
      const target = document.querySelector(step.target);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dw = dlg.offsetWidth || 360;
      const dh = dlg.offsetHeight || 220;

      if (target) {
        const r = target.getBoundingClientRect();
        const pad = 6;
        spot.hidden = false;
        spot.style.left = `${Math.max(2, r.left - pad)}px`;
        spot.style.top = `${Math.max(2, r.top - pad)}px`;
        spot.style.width = `${Math.min(vw - 4, r.width + pad * 2)}px`;
        spot.style.height = `${Math.min(vh - 4, r.height + pad * 2)}px`;

        let left = r.right + 16;
        let top = r.top;
        if (left + dw > vw - 14) left = r.left - dw - 16;
        if (left < 14) {
          left = Math.max(14, Math.min(vw - dw - 14, r.left + r.width / 2 - dw / 2));
          top = r.bottom + 16;
          if (top + dh > vh - 14) top = Math.max(14, r.top - dh - 16);
        }
        top = Math.max(14, Math.min(vh - dh - 14, top));
        dlg.style.left = `${Math.round(left)}px`;
        dlg.style.top = `${Math.round(top)}px`;
      } else {
        spot.hidden = true;
        dlg.style.left = `${Math.round((vw - dw) / 2)}px`;
        dlg.style.top = `${Math.round((vh - dh) / 2)}px`;
      }
    }

    function renderStep(idx) {
      if (idx < 0 || idx >= TOUR_STEPS.length) { stopTour(); return; }
      tourIdx = idx;
      const step = TOUR_STEPS[idx];
      counter.textContent = `Langkah ${idx + 1} / ${TOUR_STEPS.length}`;
      titleEl.textContent = step.title;
      bodyEl.textContent = step.body;
      dotsEl.innerHTML = TOUR_STEPS.map((_, i) => `<span class="tour-dot ${i === idx ? "active" : ""}"></span>`).join("");
      btnPrev.hidden = idx === 0;
      btnNext.textContent = idx === 0 ? "Lanjutkan" : idx === TOUR_STEPS.length - 1 ? "Selesai" : "Lanjut";

      if (hasNativePopover) {
        try { if (!dlg.matches(":popover-open")) dlg.showPopover(); } catch (e) { dlg.setAttribute("open", ""); }
      } else {
        dlg.setAttribute("open", "");
        dlg.style.display = "block";
      }
      requestAnimationFrame(() => { positionTourStep(step); btnNext.focus(); });
    }

    function startTour() { renderStep(0); }

    function stopTour() {
      tourIdx = -1;
      spot.hidden = true;
      if (hasNativePopover) {
        try { if (dlg.matches(":popover-open")) dlg.hidePopover(); } catch (e) { dlg.removeAttribute("open"); }
      } else {
        dlg.removeAttribute("open");
        dlg.style.display = "none";
      }
    }

    btnStart?.addEventListener("click", startTour);
    btnSkip?.addEventListener("click", stopTour);
    btnSkipTop?.addEventListener("click", stopTour);
    btnPrev?.addEventListener("click", () => renderStep(tourIdx - 1));
    btnNext?.addEventListener("click", () => { if (tourIdx >= TOUR_STEPS.length - 1) stopTour(); else renderStep(tourIdx + 1); });
    document.addEventListener("keydown", (e) => {
      if (tourIdx < 0) return;
      if (e.key === "Escape") stopTour();
      else if (e.key === "ArrowRight") renderStep(tourIdx + 1);
      else if (e.key === "ArrowLeft" && tourIdx > 0) renderStep(tourIdx - 1);
    });
    window.addEventListener("resize", () => { if (tourIdx >= 0) positionTourStep(TOUR_STEPS[tourIdx]); });

    window.SIM3D.Tour = { start: startTour, stop: stopTour, isActive: () => tourIdx >= 0 };

    const params = new URLSearchParams(window.location.search);
    if (params.get("notour") !== "1") {
      setTimeout(() => startTour(), 550);
    }
  }

  window.SIM3D.TooltipsTour = {
    init() {
      initTooltips();
      initTour();
    },
  };
})();
