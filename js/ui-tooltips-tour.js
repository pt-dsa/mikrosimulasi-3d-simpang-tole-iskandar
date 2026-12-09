/* ==========================================================================
   js/ui-tooltips-tour.js - KAJIAN_2 (Simpang Tole Iskandar - KSU - Raden Saleh)
   - Glosarium Hover Otomatis 95+ Istilah & Singkatan (termasuk PELICAN & Green Wave)
   - Hover Metodologi, Rumus Eksak, Database SSOT & Rujukan Resmi Terverifikasi
   - Popover Hint WCAG 1.4.13 (Modern Web Guidance) + Panduan Tur 9 Langkah
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  /* ------------------------------------------------------------------------
     1. Kamus Istilah & Singkatan Transportasi Resmi (95+ Entri)
     ------------------------------------------------------------------------ */
  const ABBR_GLOSSARY = {
    "PELICAN": { full: "Pedestrian Light Controlled Crossing", desc: "Fasilitas penyeberangan pejalan kaki bersinyal dengan jendela proteksi All-Red 5 detik di simpang dan siklus midblock 46 detik di depan Yogya Depok agar penyeberang bebas konflik kendaraan." },
    "Pelican": { full: "Pedestrian Light Controlled Crossing", desc: "Penyeberangan pejalan kaki bersinyal dengan jendela proteksi khusus di simpang dan depan Yogya Depok sesuai kriteria indeks PV2." },
    "Green Wave": { full: "Gelombang Hijau Terkoordinasi", desc: "Sinkronisasi lampu hijau antara Simpang KSU (Titik 2) dan Simpang Raden Saleh (Titik 1) dengan offset 22 detik (S = 80d) pada jarak 261,99 m untuk mencegah spillback." },
    "APILL": { full: "Alat Pemberi Isyarat Lalu Lintas", desc: "Lampu pengatur lalu lintas bersinyal 3 warna (kendaraan) dan 2 warna (pejalan kaki) mengacu Permenhub PM 49/2014." },
    "ATCS": { full: "Area Traffic Control System", desc: "Sistem pengendalian lampu lalu lintas terpadu & terkoordinasi berbasis pusat kendali Dishub Kota Depok." },
    "PKJI": { full: "Pedoman Kapasitas Jalan Indonesia", desc: "Pedoman resmi Ditjen Bina Marga (No. 09/P/BM/2023) untuk menghitung kapasitas, derajat kejenuhan (DJ), tundaan, dan antrean jalan/simpang." },
    "PDGJ": { full: "Pedoman Desain Geometrik Jalan", desc: "Pedoman teknis Ditjen Bina Marga (No. 13/P/BM/2021) mengenai lebar lajur, kanalisasi, radius putar, dan bahu/trotoar jalan." },
    "DJ": { full: "Derajat Kejenuhan", desc: "Perbandingan volume lalu lintas terhadap kapasitas (Q/C) pada simpang menurut PKJI 2023; batas ideal desain <= 0,85." },
    "LOS": { full: "Level of Service (Tingkat Pelayanan)", desc: "Klasifikasi mutu pelayanan jalan/simpang dari A (sangat lancar) hingga F (macet parah) sesuai Lampiran I-II Permenhub PM 96/2015." },
    "V/C": { full: "Volume-to-Capacity Ratio", desc: "Rasio perbandingan volume arus lalu lintas terhadap kapasitas efektif segmen jalan 2/2-TT Jl. Tole Iskandar; batas ideal <= 0,85." },
    "SMP": { full: "Satuan Mobil Penumpang", desc: "Satuan arus lalu lintas terkonversi agar berbagai golongan kendaraan (motor, mobil, angkot, bus, truk) dapat dijumlahkan secara ekuivalen." },
    "smp": { full: "Satuan Mobil Penumpang", desc: "Satuan arus lalu lintas terkonversi (ekuivalen mobil penumpang) sesuai PKJI 2023." },
    "EMP": { full: "Ekuivalen Mobil Penumpang", desc: "Faktor konversi tiap golongan kendaraan ke SMP menurut PKJI 2023 (SM = 0,50 pada ruas; 0,20 pada simpang APILL)." },
    "WH": { full: "Waktu Hijau", desc: "Durasi nyala lampu hijau efektif pada satu pendekat simpang APILL dalam satuan detik (Mayor 42d, Minor 23d)." },
    "TLL": { full: "Tundaan Lalu Lintas", desc: "Rata-rata waktu tunggu kendaraan akibat antrean dan fase lampu merah APILL atau konflik tak bersinyal (detik/smp)." },
    "TG": { full: "Tundaan Geometrik", desc: "Waktu tambahan akibat perlambatan dan percepatan kendaraan saat membelok atau berhenti di simpang." },
    "PA": { full: "Panjang Antrean", desc: "Estimasi panjang ekor kendaraan menunggu di pendekat simpang (meter). Jarak antara Simpang KSU dan Raden Saleh = 261,99 m." },
    "Spillback": { full: "Luapan Antrean Antar-Simpang", desc: "Kondisi saat ekor antrean dari Simpang Raden Saleh (>261,99 m) meluber ke belakang dan mengunci Simpang KSU (terjadi pada Alt 0 proyeksi 2046 PA 397,2 m)." },
    "spillback": { full: "Luapan Antrean Antar-Simpang", desc: "Kondisi saat antrean melampaui panjang segmen penghubung 261,99 m hingga mengunci simpang hulu." },
    "VB": { full: "Kecepatan Arus Bebas", desc: "Kecepatan rata-rata kendaraan pada kondisi arus lengang tanpa hambatan antar-kendaraan (km/jam) menurut PKJI 2023." },
    "VBD": { full: "Kecepatan Arus Bebas Dasar", desc: "Nilai awal kecepatan arus bebas ruas perkotaan 2/2-TT sebelum koreksi lebar lajur, hambatan samping, dan ukuran kota." },
    "VBL": { full: "Koreksi Lebar Lajur terhadap VB", desc: "Penyesuaian kecepatan arus bebas berdasarkan lebar jalur efektif Jl. Tole Iskandar (7,5-9,0 m)." },
    "FVBHS": { full: "Faktor Koreksi Hambatan Samping (VB)", desc: "Faktor reduksi kecepatan arus bebas akibat aktivitas tepi jalan (parkir, angkot berhenti, akses keluar-masuk)." },
    "FHS": { full: "Faktor Koreksi Hambatan Samping", desc: "Faktor penyesuaian arus jenuh simpang terhadap kelas hambatan samping koridor." },
    "FUK": { full: "Faktor Ukuran Kota", desc: "Faktor koreksi kapasitas menurut jumlah penduduk; Kota Depok (2,17 juta jiwa) termasuk Kota Besar dengan FUK = 1,00." },
    "KHS": { full: "Kelas Hambatan Samping", desc: "Kategori tingkat gangguan tepi jalan (Sangat Rendah, Rendah, Sedang, Tinggi, Sangat Tinggi) menurut PKJI 2023." },
    "PV2": { full: "Indeks Pejalan Kaki x Kuadrat Arus Kendaraan", desc: "Kriteria penentuan fasilitas penyeberangan; nilai PV^2 tinggi di depan Yogya Depok mensyaratkan Pelican Crossing." },
    "Rumija": { full: "Ruang Milik Jalan", desc: "Ruang sepanjang jalan yang dibatasi kepemilikan pemerintah (0 m2 pembebasan lahan baru pada Alt 1 dan Alt 2)." },
    "RHK": { full: "Ruang Henti Khusus (Sepeda Motor)", desc: "Kotak marka merah di depan garis henti mobil agar sepeda motor menumpuk tertib saat fase merah APILL." },
    "YBJ": { full: "Yellow Box Junction", desc: "Marka kotak kuning di tengah area simpang KSU dan Raden Saleh untuk mencegah kendaraan mengunci kotak konflik persimpangan." },
    "Teluk Halte": { full: "Teluk Pemberhentian Bus / Angkot (Lay-By)", desc: "Kantong pemberhentian menjorok di luar lajur utama (depan Yogya Depok & selatan KSU) untuk menaik-turunkan penumpang Biskita & angkot." },
    "All-Red": { full: "Fase Merah Semua Arah", desc: "Jeda waktu ketika seluruh kaki kendaraan menyala merah bersamaan untuk pengosongan simpang (2d) atau proteksi Pelican (5d)." },
    "Headway": { full: "Jarak Waktu Antar-Kendaraan", desc: "Selang waktu (detik) atau jarak antar kendaraan berturutan pada lajur yang sama." },
    "Throughput": { full: "Keluaran Arus Jaringan", desc: "Jumlah kendaraan per jam yang berhasil keluar melintasi koridor Simpang Ganda Jl. Tole Iskandar." },
    "Without Project": { full: "Skenario Tanpa Penanganan (Alt 0)", desc: "Kondisi dasar pembanding apabila simpang dibiarkan tak bersinyal seperti saat ini." },
    "With Project": { full: "Skenario Dengan Penanganan (Alt 1-3)", desc: "Kondisi koridor setelah diterapkan alternatif perbaikan untuk diukur selisih manfaatnya terhadap Alt 0." },
    "MRLL": { full: "Manajemen dan Rekayasa Lalu Lintas", desc: "Penataan operasi lalu lintas (rambu larangan parkir 25 m, marka, kanalisasi, optimasi APILL) mengacu Permenhub PM 96/2015." },
    "RPPJ": { full: "Rambu Pendahulu Petunjuk Jurusan", desc: "Papan rambu penunjuk arah hijau (PM 13/2014) menuju Depok Tengah/Jembatan Panus, Parung Serab/GDC, Raden Saleh/HGA, dan Sukmajaya/Cibinong." },
    "PJU": { full: "Penerangan Jalan Umum (Alat Penerangan Jalan)", desc: "Lampu penerangan koridor jalan berbasis LED sesuai persyaratan teknis Permenhub PM 47/2023." },
    "SMKK": { full: "Sistem Manajemen Keselamatan Konstruksi", desc: "Sistem keselamatan kerja dan rekayasa lalu lintas konstruksi sesuai Permen PUPR No. 10/2021." },
    "2/2-TT": { full: "2 Lajur 2 Arah Tak Terbagi", desc: "Tipe jalan 1 lajur per arah tanpa median fisik (karakteristik aktual Jl. Tole Iskandar, Jl. KSU, & Jl. Raden Saleh setelah preservasi hotmix Nov-Des 2026)." },
    "4/2-T": { full: "4 Lajur 2 Arah Terbagi", desc: "Tipe jalan 2 lajur per arah bermedian tengah (rencana pelebaran mayor Alt 3 yang membutuhkan pembebasan lahan 1.450 m2)." },
    "AC-BC": { full: "Asphalt Concrete - Binder Course", desc: "Lapisan perkerasan aspal hotmix antara (tebal rencana 6 cm pada preservasi Jl. Tole Iskandar Nov-Des 2026)." },
    "AC-WC": { full: "Asphalt Concrete - Wearing Course", desc: "Lapisan aus perkerasan aspal hotmix permukaan (tebal rencana 4 cm berwarna hitam gelap seragam)." },
    "BKi": { full: "Belok Kiri", desc: "Pergerakan membelok ke kiri pada pendekat simpang." },
    "BKa": { full: "Belok Kanan", desc: "Pergerakan membelok ke kanan memotong arus berlawanan pada simpang jalan." },
    "SM": { full: "Sepeda Motor", desc: "Golongan kendaraan roda dua (sekitar 54% volume lalu lintas koridor Jl. Tole Iskandar)." },
    "MP": { full: "Mobil Penumpang / Pribadi (MPV/Sedan)", desc: "Golongan kendaraan penumpang pribadi (sekitar 36% volume koridor)." },
    "MPV": { full: "Multi-Purpose Vehicle (Mobil Keluarga)", desc: "Jenis mobil penumpang pribadi dominan pada koridor arteri Depok." },
    "AU": { full: "Angkutan Umum / Angkot", desc: "Angkutan kota Depok berwarna biru muda (sekitar 6% volume koridor)." },
    "MPU": { full: "Mobil Penumpang Umum", desc: "Istilah regulasi untuk angkutan umum penumpang berkapasitas kecil." },
    "KB": { full: "Kendaraan Berat (Truk / Angkutan Barang)", desc: "Golongan truk boks/bak logistik koridor Sukmajaya-Cibinong (~3,7% volume)." },
    "Biskita": { full: "Bus Rapid Transit Biskita Trans Depok", desc: "Layanan bus sedang melintasi koridor Jl. Tole Iskandar (Halte Griya Depok Asri I/II & Raden Saleh I/II)." },
    "LHR": { full: "Lalu Lintas Harian Rata-Rata", desc: "Total volume kendaraan melintasi koridor dalam 24 jam (53.410 kend/hari atau 32.046,0 smp/hari tahun dasar 2026)." },
    "TC": { full: "Traffic Counting (Pencacahan Lalu Lintas)", desc: "Survei pengukuran volume & komposisi 5 golongan kendaraan per 15 menit pada 8 titik pengamatan (TC-01..TC-08)." },
    "CCTV": { full: "Closed-Circuit Television", desc: "Kamera pemantau lalu lintas ATCS Dishub Kota Depok (5 titik dalam 500 m: SP KSU 1/2, SP Raden Saleh, SP Al-Huda 1/2)." },
    "NVR": { full: "Network Video Recorder", desc: "Perangkat penyimpanan arsip rekaman video CCTV pada pusat kendali Dishub Kota Depok." },
    "PED": { full: "Pedestrian (Pejalan Kaki)", desc: "Komponen hambatan samping berupa pejalan kaki melintas/menyeberang (bobot 0,5 menurut PKJI 2023)." },
    "PSV": { full: "Parking / Stopping Vehicles", desc: "Komponen hambatan samping kendaraan parkir atau berhenti/ngetem di badan jalan (bobot 1,0)." },
    "EEV": { full: "Entry / Exit Vehicles", desc: "Komponen hambatan samping kendaraan keluar-masuk akses toko/SPBU/perumahan (bobot 0,7)." },
    "SMV": { full: "Slow Moving Vehicles", desc: "Komponen hambatan samping kendaraan lambat di tepi jalan (bobot 0,4)." },
    "Database Kajian": {
      full: "Hasil Analisis Berbagai Sumber",
      desc: "Diolah dan dianalisa dari berbagai sumber terverifikasi: Nurhakim (2023, PTDI-STTD Bekasi), Dishub Kota Depok & BPTJ Kemenhub (Biskita Trans Depok & ATCS), BPS Kota Depok (2025), BBPJN DKI-Jabar (Preservasi Hotmix 2026), OpenStreetMap (OSM), serta pedoman PKJI 2023 & Pd T-19-2005-B.",
      refKeys: ["nurhakim2023", "dishub_depok", "bptj_biskita", "bpsDepok", "bbpjn_hotmix", "osm", "pkji2023", "pdt19"],
    },
    "Pd T-19-2005-B": { full: "Pedoman Studi Kelayakan Proyek Jalan dan Jembatan", desc: "Pedoman evaluasi kelayakan ekonomi 20 tahun proyek jalan (kriteria NPV > 0, BCR > 1,0, IRR > SDR 10%)." },
    "Pd T-15-2005-B": { full: "Pedoman Perhitungan Biaya Operasi Kendaraan (BOK)", desc: "Pedoman resmi perhitungan biaya bahan bakar, pelumas, ban, perawatan, dan penyusutan kendaraan sebagai manfaat ekonomi." },
    "EIRR": { full: "Economic Internal Rate of Return", desc: "Tingkat pengembalian ekonomi internal proyek terhadap masyarakat (%); layak jika > SDR 10%." },
    "Bottleneck": { full: "Penyempitan Kapasitas (Leher Botol)", desc: "Titik penyempitan lebar jalan 7,5-8,5 m di tikungan S timur Jl. Tole Iskandar & akses Jl. Raden Saleh (5,0-5,5 m)." },
    "U-Ditch": { full: "Saluran Drainase Beton Pracetak Terbuka/Tertutup", desc: "Saluran tepi jalan beton 30x40 cm Heavy Duty di segmen KSU-Yogya dan outfall menuju Sungai Sugutamu (Alt 2-3)." },
    "Inlet": { full: "Bak Tangkapan Air Hujan Tepi Jalan", desc: "Lubang resapan pengarah aliran limpasan permukaan tiap 10-15 m di mulut Simpang Raden Saleh menuju outfall timur." },
    "BMKG": { full: "Badan Meteorologi, Klimatologi, dan Geofisika", desc: "Lembaga resmi penyedia prakiraan cuaca & peringatan dini curah hujan (Kel. Sukmajaya 32.76.05.1001, Kota Depok)." },
    "BNPB": { full: "Badan Nasional Penanggulangan Bencana", desc: "Lembaga nasional penanggulangan bencana penyedia portal kajian risiko InaRISK." },
    "InaRISK": { full: "Portal Kajian Risiko Bencana Nasional (BNPB)", desc: "Sistem informasi geospasial resmi BNPB untuk indeks bahaya & risiko banjir." },
    "BPBD": { full: "Badan Penanggulangan Bencana Daerah", desc: "Instansi Kota Depok yang menginventarisasi titik genangan dan koordinasi evakuasi (akses RS Hasanah Graha Afiah)." },
    "GloFAS": { full: "Global Flood Awareness System", desc: "Sistem pemodelan hidrologi global untuk estimasi debit Sungai Sugutamu / DAS Ciliwung realtime." },
    "HLS": { full: "HTTP Live Streaming", desc: "Protokol aliran video untuk menayangkan kamera CCTV lalu lintas ATCS Dishub Kota Depok." },
    "NPV": { full: "Net Present Value (Nilai Kini Bersih)", desc: "Selisih nilai sekarang manfaat ekonomi dikurangi biaya pada SDR 10% (20 tahun); layak jika NPV > 0 (Alt 2 = Rp9,70 M)." },
    "BCR": { full: "Benefit-Cost Ratio (Rasio Manfaat-Biaya)", desc: "Perbandingan PV Manfaat terhadap PV Biaya selama 20 tahun; layak jika > 1,0 (Alt 2 = 3,41)." },
    "IRR": { full: "Internal Rate of Return", desc: "Tingkat pengembalian ekonomi internal proyek; layak jika > SDR 10% (Alt 2 = 28,7%)." },
    "SDR": { full: "Social Discount Rate (Tingkat Diskonto Sosial)", desc: "Suku bunga diskonto sosial standar studi kelayakan jalan sebesar 10% per tahun (Pd T-19-2005-B)." },
    "VOT": { full: "Value of Time (Nilai Waktu Perjalanan)", desc: "Nilai ekonomi waktu pengguna jalan berbasis UMK Kota Depok 2026 (Rp5.522.662/bln) sebagai komponen manfaat penghematan tundaan." },
    "BOK": { full: "Biaya Operasi Kendaraan", desc: "Biaya konsumsi BBM, pelumas, ban, suku cadang, & penyusutan kendaraan yang dihemat saat kemacetan berkurang (Pd T-15-2005-B)." },
    "CI": { full: "Congestion Index (Indeks Kemacetan)", desc: "Rasio waktu tempuh aktual terhadap kondisi arus bebas (V_bebas / V_aktual); nilai 1,00 berarti lancar bebas hambatan, > 2,60 berarti macet parah." },
    "Profil Historis": { full: "Profil Lalu Lintas Historis Koridor", desc: "Pola kemacetan dan kecepatan rata-rata historis per jam pada hari kerja serta akhir pekan hasil survei dan analisis koridor Jl. Tole Iskandar." },
    "RAB": { full: "Rencana Anggaran Biaya", desc: "Perhitungan detail biaya fisik, DED/supervisi/kontingensi, PPN 11%, dan lahan (Alt 2 = Rp3,42 M, 0 m2 lahan)." },
    "AHSP": { full: "Analisa Harga Satuan Pekerjaan", desc: "Standar harga satuan konstruksi resmi mengacu Permen PUPR No. 8 Tahun 2023 & SE Dirjen Bina Konstruksi 47/2026." },
    "MCA": { full: "Multi-Criteria Analysis (Evaluasi Multikriteria)", desc: "Metode pembobotan 7 kriteria (Lalu Lintas, Keselamatan, Ekonomi, Geometrik, Sosial/Lahan, Drainase/Bencana, Pelaksanaan); Alt 2 skor tertinggi 4,51." },
    "PTV VISSIM": { full: "Software Mikrosimulasi Lalu Lintas Mikroskopis", desc: "Perangkat lunak mikrosimulasi berbasis perilaku pengemudi Wiedemann-74/99 yang dapat menerima ekspor .inpx dari aplikasi ini." },
    "VISSIM": { full: "Software Mikrosimulasi Lalu Lintas PTV VISSIM", desc: "Model mikrosimulasi dengan target kalibrasi GEH < 5,0 pada >=85% titik pengamatan." },
    "Wiedemann-74": { full: "Model Perilaku Mengikuti Kendaraan Perkotaan", desc: "Model jarak aman psychophysical car-following standar PTV VISSIM (ax=2,0 m; bx_add=2,0; bx_mult=3,0)." },
    "GEH": { full: "Geoffrey E. Havers Statistic", desc: "Statistik uji kesesuaian volume model terhadap lapangan; terkalibrasi baik jika GEH = sqrt(2*(M-C)^2/(M+C)) < 5,0." },
    "UTM": { full: "Universal Transverse Mercator (EPSG:32748)", desc: "Sistem koordinat proyeksi metrik akurat Zona 48S yang digunakan untuk skala 1:1 seluruh peta dan citra satelit." },
    "WGS84": { full: "World Geodetic System 1984", desc: "Sistem koordinat geografis lintang-bujur GPS resmi." },
    "OSM": { full: "OpenStreetMap", desc: "Data tapak 2.127 bangunan dan jaringan jalan lokal akurat sekitar koridor Jl. Tole Iskandar." },
    "FS": { full: "Feasibility Study (Studi Kelayakan)", desc: "Kajian kelayakan teknis, lalu lintas, keselamatan, geospasial, dan ekonomi 20 tahun sebelum tahap DED." },
    "DED": { full: "Detail Engineering Design", desc: "Tahap penyusunan gambar kerja teknis rinci dan spesifikasi pelelangan pasca Studi Kelayakan." },
    "APBD": { full: "Anggaran Pendapatan dan Belanja Daerah", desc: "Sumber pendanaan utama pembangunan infrastruktur Pemerintah Kota Depok." },
    "CBD": { full: "Central Business District (Pusat Komersial Padat)", desc: "Kawasan komersial padat sepanjang Jl. Tole Iskandar dengan harga pembebasan lahan tinggi (Rp10,5 juta/m2 pada Alt 3)." },
    "O&M": { full: "Operation and Maintenance (Operasi & Pemeliharaan)", desc: "Biaya operasional dan pemeliharaan tahunan ATCS, marka, rambu, dan drainase selama 20 tahun." },
    "PV": { full: "Present Value (Nilai Sekarang)", desc: "Nilai seluruh arus biaya atau manfaat sepanjang 20 tahun yang didiskonto ke tahun dasar 2026 dengan SDR 10%." },
    "FPS": { full: "Frames Per Second (Kecepatan Render 3D)", desc: "Jumlah bingkai visual 3D WebGL per detik di layar pengguna." },
    "CSV": { full: "Comma-Separated Values", desc: "Format berkas tabel teks terbuka untuk olah data Excel atau analisis statistik." },
    "JSON": { full: "JavaScript Object Notation", desc: "Format berkas pertukaran data terstruktur standar web dan Database Kajian." },
    "YOLO": { full: "You Only Look Once (Deteksi Objek Vision)", desc: "Model visi komputer opsional untuk mencacah 5 golongan kendaraan secara otomatis dari rekaman video." },
    "ALT-0": { full: "Alternatif 0 (Eksisting Tanpa Penanganan)", desc: "Kondisi eksisting Simpang Ganda Jl. Tole Iskandar - KSU - Raden Saleh tanpa APILL, dengan pengaturan Juru Parkir pada 3 titik padat dan hambatan samping tinggi (75%)." },
    "ALT-1": { full: "Alternatif 1 (MRLL & Teluk Halte)", desc: "Penataan Manajemen & Rekayasa Lalu Lintas (MRLL) berupa rambu larangan parkir 25 m, 2 Teluk Halte, dan marka pendukung tanpa pembebasan lahan (investasi Rp1,26 M, 2 Juru Parkir simpang)." },
    "ALT-2": { full: "Alternatif 2 (Rekomendasi ATCS Green Wave + Kanalisasi)", desc: "Paket Rekomendasi optimal tanpa pembebasan lahan (0 m2, Rp3,42 M): APILL ATCS Green Wave S=80d offset 22d, kanalisasi RHK/YBJ, Pelican Yogya Depok, & drainase U-Ditch (BCR 3,41; MCA 4,51)." },
    "ALT-3": { full: "Alternatif 3 (Paket ALT-2 + Pelebaran Mayor)", desc: "Perluasan geometrik 4/2-T bermedian yang memerlukan pembebasan lahan CBD 1.450 m2 senilai Rp15,23 M (total Rp20,32 M; NPV -Rp4,09 M / Tidak Layak Ekonomi)." },
    "KSU": { full: "Jl. Kemakmuran Sukmajaya Utama (Simpang KSU / Titik 2)", desc: "Kaki simpang minor arah Selatan menuju Parung Serab / Grand Depok City (jarak 261,99 m di sebelah Barat Simpang Raden Saleh)." },
    "RS": { full: "Jl. Raden Saleh (Simpang Raden Saleh / Titik 1)", desc: "Kaki simpang minor arah Selatan menuju Studio Alam / RS Hasanah Graha Afiah tepat di depan Mosta Furniture." },
    "kend/jam": { full: "Kendaraan per Jam", desc: "Satuan volume arus lalu lintas fisik seluruh golongan kendaraan yang melintas selama 1 jam." },
    "kend/j": { full: "Kendaraan per Jam", desc: "Singkatan volume arus lalu lintas fisik per jam (kendaraan/jam)." },
    "smp/j": { full: "Satuan Mobil Penumpang per Jam", desc: "Singkatan arus lalu lintas ekuivalen mobil penumpang per jam sesuai PKJI 2023." },
    "det": { full: "Detik", desc: "Satuan durasi waktu tundaan simpang atau fase sinyal APILL." },
    "dtk": { full: "Detik", desc: "Singkatan satuan durasi waktu dalam detik." },
    "F1": { full: "Fase 1 (Koridor Mayor Jl. Tole Iskandar)", desc: "Fase sinyal hijau untuk arus utama Barat-Timur Jl. Tole Iskandar pada skenario APILL ALT-2 dan ALT-3." },
    "F2": { full: "Fase 2 (Pendekat Minor Jl. KSU & Jl. Raden Saleh)", desc: "Fase sinyal hijau untuk arus keluar dari kaki minor Jl. KSU / Parung Serab dan Jl. Raden Saleh." },
    "Lost": { full: "Waktu Hilang (Lost Time / Intergreen)", desc: "Total waktu kuning dan All-Red pengosongan antar-fase simpang (total 10 detik per siklus pada ALT-2/3)." },
    "Offset": { full: "Beda Fase Koordinasi (Green Wave)", desc: "Selisih waktu penyalaan hijau antara Simpang KSU dan Simpang Raden Saleh (22 detik pada arah Timur) agar peleton lolos segmen 261,99 m." },
    "HD": { full: "Heavy Duty (Mutu Beban Berat)", desc: "Spesifikasi struktur beton pracetak U-Ditch bertulang untuk beban lalu lintas kendaraan berat tepi jalan." },
    "GEN_01": { full: "Zona Genangan 01 (Koridor KSU - Yogya Depok)", desc: "Cekungan permukaan jalan Jl. Tole Iskandar antara Simpang KSU dan depan Yogya Depok seluas 1.798,3 m2 (potensi genangan 10-20 cm saat hujan deras sebelum U-Ditch ALT-2/3)." },
    "GEN_02": { full: "Zona Genangan 02 (Mulut Simpang Raden Saleh / Mosta)", desc: "Area konflik elevasi mulut Jl. Raden Saleh - Mosta Furniture seluas 1.698,5 m2 (potensi limpasan 15-25 cm saat hujan lebat sebelum inlet & U-Ditch ALT-2/3)." },
    "GEN_03": { full: "Zona Sempadan Banjir Sungai Sugutamu", desc: "Koridor sempadan 15 m kanan-kiri Sungai Sugutamu (43 titik koordinat akurat di sisi Jembatan Sugutamu) seluas 29.224,4 m2 (Permen PUPR 28/2015)." },
    "EVAC_MED": { full: "Koridor Akses Evakuasi Medis RS HGA", desc: "Jalur akses tanggap darurat menuju RS Hasanah Graha Afiah melalui Jl. Raden Saleh yang wajib bebas penguncian antrean." },
    "adm4": { full: "Kode Wilayah Administrasi Tingkat IV (Kelurahan)", desc: "Kode wilayah referensi prakiraan cuaca BMKG untuk Kelurahan Sukmajaya (32.76.05.1001, Kota Depok)." },
    "RTSP": { full: "Real Time Streaming Protocol", desc: "Protokol aliran video kamera IP CCTV lapangan menuju server NVR Dishub Depok sebelum ditranskode ke HLS." },
    "T-junction": { full: "Simpang Tiga Berbentuk Huruf T", desc: "Geometri pertemuan satu jalan minor tegak lurus ke jalan mayor (Simpang KSU dan Simpang Raden Saleh pada Jl. Tole Iskandar)." },
    "midblock": { full: "Penyeberangan di Tengah Ruas Jalan", desc: "Fasilitas penyeberangan pejalan kaki yang ditempatkan di segmen jalan antar-simpang (depan Yogya Depok)." },
    "tactile": { full: "Ubin Pemandu Disabilitas (Guiding Block)", desc: "Ubin bertekstur kuning standar aksesibilitas pejalan kaki/tunanetra pada area tunggu Pelican Crossing ALT-2 dan ALT-3." },
    "outfall": { full: "Titik Pembuangan Akhir Drainase", desc: "Muara saluran drainase tepi jalan yang mengalirkan air hujan menuju Sungai Sugutamu di sisi timur." },
    "warning light": { full: "Lampu Isyarat Peringatan Kuning Berkedip", desc: "Rambu lampu 2-aspek kuning berkedip di pintu keluar timur Yogya Depok untuk kewaspadaan pengemudi pada kondisi eksisting ALT-0." },
    "hotmix": { full: "Perkerasan Aspal Campuran Panas (AC-BC / AC-WC)", desc: "Lapisan perkerasan aspal baru berwarna hitam seragam hasil preservasi Jl. Tole Iskandar Nov-Des 2026." },
    "kanalisasi": { full: "Pemisahan Alur & Lajur Lalu Lintas", desc: "Penataan lajur lalu lintas, marka garis ganda, YBJ, RHK, dan teluk halte agar konflik belok dan hambatan samping terkendali." },
    "sempadan": { full: "Garis Sempadan Sungai", desc: "Zona penyangga 15 m di kanan-kiri alur Sungai Sugutamu yang dilindungi Permen PUPR No. 28/PRT/M/2015." },
    "ngetem": { full: "Angkutan Umum Berhenti Lama Menunggu Penumpang", desc: "Aktivitas angkot berhenti di tepi jalan (depan Yogya Depok / mulut KSU) yang menyita lebar efektif lajur 2/2-TT." },
    "Juru Parkir": { full: "Petugas Pengatur Arus Informal (Pak Ogah)", desc: "Relawan pengatur lalu lintas lapangan pada simpang tak bersinyal (3 titik pada ALT-0: KSU, Raden Saleh, & Yogya Depok; 2 titik pada ALT-1)." },
    "Pak Ogah": { full: "Juru Parkir Pengatur Lalu Lintas Informal", desc: "Petugas lapangan tak berseragam yang menghentikan sementara arus mayor untuk memberi celah kendaraan belok & penyeberang pada ALT-0/1." },
    "rumble strips": { full: "Pita Penggaduh Melintang Jalan", desc: "Marka garis melintang timbul berwarna putih menjelang tikungan S Masjid Baiturrahman arah Jembatan Sugutamu untuk menurunkan kecepatan." },
    "Lay-By": { full: "Teluk Pemberhentian Bus / Angkot", desc: "Kantong berhenti di luar lajur lalu lintas utama agar aktivitas naik-turun penumpang tidak menghambat arus Jl. Tole Iskandar." },
  };

  /* ------------------------------------------------------------------------
     2. Katalog Rujukan Resmi Terverifikasi KAJIAN_2 (BPK JDIH, Bina Marga, STTD)
     ------------------------------------------------------------------------ */
  const REF_URLS = {
    pedomanFs2026: "https://binamarga.pu.go.id/index.php/nspk/detail/02pbm2026-pedoman-studi-kelayakan-proyek-jalan",
    pkji2023: "https://binamarga.pu.go.id/index.php/nspk/detail/09pbm2023-pedoman-kapasitas-jalan-indonesia-",
    pdgj2021: "https://binamarga.pu.go.id/index.php/nspk/detail/surat-edaran-direktur-jenderal-bina-marga-nomor-20sedb2021-tentang-pedoman-desain-geometrik-jalan-pedoman-nomor-13pbm2021",
    pm96: "https://peraturan.bpk.go.id/Details/103494/permenhub-no-96-tahun-2015",
    pm49: "https://peraturan.bpk.go.id/Details/103764/permenhub-no-49-tahun-2014",
    pm13: "https://peraturan.bpk.go.id/Details/103683/permenhub-no-13-tahun-2014",
    pm34: "https://peraturan.bpk.go.id/Details/103399/permenhub-no-34-tahun-2014",
    pm47_2023: "https://peraturan.bpk.go.id/Details/283747/permenhub-no-47-tahun-2023",
    pm48_2023: "https://peraturan.bpk.go.id/Details/283748/permenhub-no-48-tahun-2023",
    pupr5_2023: "https://peraturan.bpk.go.id/Details/257264/permen-pupr-no-5-tahun-2023",
    pupr8_2023: "https://peraturan.bpk.go.id/Details/261909/permen-pupr-no-8-tahun-2023",
    pupr10_2021: "https://peraturan.bpk.go.id/Details/216875/permen-pupr-no-10-tahun-2021",
    pupr28_2015: "https://peraturan.bpk.go.id/Details/159992/permen-pupr-no-28prtm2015-tahun-2015",
    pdt19: "https://binamarga.pu.go.id/index.php/nspk",
    pdt15: "https://binamarga.pu.go.id/index.php/nspk/detail/pedoman-perhitungan-biaya-operasi-kendaraan-bagian-i-biaya-tidak-tetap-running-cost",
    uu22_2009: "https://peraturan.bpk.go.id/Details/38654/uu-no-22-tahun-2009",
    uu2_2022: "https://peraturan.bpk.go.id/Details/218312/uu-no-2-tahun-2022",
    perda9_2022: "https://jdih.depok.go.id/uploads/FileFinalProduk/20261127104611_2022abstrakperda3224009.pdf",
    se47: "https://binamarga.pu.go.id/index.php/nspk",
    lkpp3: "https://jdih.lkpp.go.id/",
    bpsDepok: "https://depokkota.bps.go.id/id/publication/2025/02/28/3afc7179869757450705db62/kota-depok-dalam-angka-2025.html",
    umkDepok: "https://jdih.jabarprov.go.id/",
    asbDepok: "https://jdih.depok.go.id/",
    ptvVissim: "https://www.ptvgroup.com/en/products/ptv-vissim",
    tagM31: "https://www.gov.uk/government/publications/tag-unit-m3-1-highway-assignment-modelling",
    nurhakim2023: "https://ptdisttd.ac.id/",
    bptj_biskita: "https://dephub.go.id/",
    bbpjn_hotmix: "https://berita.depok.go.id/",
    bmkg_depok: "https://www.bmkg.go.id/cuaca/prakiraan-cuaca/32.76.05.1001",
    open_meteo: "https://open-meteo.com/en/docs",
    glofas: "https://global-flood.emergency.copernicus.eu/",
    osm: "https://www.openstreetmap.org/",
    inarisk_bnpb: "https://inarisk.bnpb.go.id/",
    bpbd_depok: "https://bpbd.depok.go.id/",
    petabencana: "https://petabencana.id/map/jabodetabek",
    dishub_depok: "https://dishub.depok.go.id/cctv",
  };

  const REF_CATALOG = {
    pedomanFs2026: { label: "Pedoman No. 02/P/BM/2026 - Studi Kelayakan Proyek Jalan (Kementerian PU)", url: REF_URLS.pedomanFs2026 },
    pkji2023: { label: "PKJI 2023 - Pedoman Kapasitas Jalan Indonesia (09/P/BM/2023)", url: REF_URLS.pkji2023 },
    pdgj2021: { label: "PDGJ 2021 - Pedoman Desain Geometrik Jalan (13/P/BM/2021)", url: REF_URLS.pdgj2021 },
    pm96: { label: "Permenhub PM No. 96 Tahun 2015 - Pedoman Manajemen & Rekayasa Lalu Lintas (LOS)", url: REF_URLS.pm96 },
    pm49: { label: "Permenhub PM No. 49 Tahun 2014 - Alat Pemberi Isyarat Lalu Lintas (APILL & Pelican)", url: REF_URLS.pm49 },
    pm13: { label: "Permenhub PM No. 13 Tahun 2014 - Rambu Lalu Lintas & RPPJ", url: REF_URLS.pm13 },
    pm34: { label: "Permenhub PM No. 34 Tahun 2014 - Marka Jalan, RHK, YBJ & Zebra Cross", url: REF_URLS.pm34 },
    pm47_2023: { label: "Permenhub PM No. 47 Tahun 2023 - Alat Penerangan Jalan (PJU LED)", url: REF_URLS.pm47_2023 },
    pm48_2023: { label: "Permenhub PM No. 48 Tahun 2023 - Alat Pengendali dan Pengaman Pengguna Jalan", url: REF_URLS.pm48_2023 },
    pupr5_2023: { label: "Permen PUPR No. 5 Tahun 2023 - Persyaratan Teknis Jalan & Geometrik", url: REF_URLS.pupr5_2023 },
    pupr8: { label: "Permen PUPR No. 8 Tahun 2023 - Analisa Harga Satuan Pekerjaan (AHSP)", url: REF_URLS.pupr8_2023 },
    pupr10_2021: { label: "Permen PUPR No. 10 Tahun 2021 - Pedoman Sistem Manajemen Keselamatan Konstruksi (SMKK)", url: REF_URLS.pupr10_2021 },
    pupr28_2015: { label: "Permen PUPR No. 28/PRT/M/2015 - Garis Sempadan Sungai & Drainase", url: REF_URLS.pupr28_2015 },
    pdt19: { label: "Pd T-19-2005-B - Pedoman Studi Kelayakan Proyek Jalan dan Jembatan (NPV, BCR, IRR)", url: REF_URLS.pdt19 },
    pdt15: { label: "Pd T-15-2005-B - Perhitungan Biaya Operasi Kendaraan (BOK)", url: REF_URLS.pdt15 },
    uu22_2009: { label: "UU No. 22 Tahun 2009 - Lalu Lintas dan Angkutan Jalan", url: REF_URLS.uu22_2009 },
    uu2_2022: { label: "UU No. 2 Tahun 2022 - Perubahan Kedua UU No. 38/2004 tentang Jalan", url: REF_URLS.uu2_2022 },
    perda9_2022: { label: "Perda Kota Depok No. 9 Tahun 2022 - RTRW Kota Depok 2022-2042", url: REF_URLS.perda9_2022 },
    se47: { label: "SE Dirjen Bina Konstruksi No. 47/SE/Dk/2026 & SE Bina Marga 07/SE/Db/2025", url: REF_URLS.se47 },
    lkpp3: { label: "Peraturan LKPP No. 3 Tahun 2026 tentang Pengadaan Barang/Jasa Pemerintah", url: REF_URLS.lkpp3 },
    bpsDepok: { label: "BPS Kota Depok (2025) - Kota Depok Dalam Angka (FUK & Pertumbuhan)", url: REF_URLS.bpsDepok },
    umkDepok: { label: "SK Gubernur Jabar UMK Kota Depok 2026 (Rp5.522.662/bln - Dasar VOT)", url: REF_URLS.umkDepok },
    asbDepok: { label: "Perwali Kota Depok No. 25 Tahun 2025 - Analisis Standar Belanja TA 2026", url: REF_URLS.asbDepok },
    ptvVissim: { label: "PTV Group - PTV VISSIM Reference Manual (Wiedemann-74 Urban Car-Following)", url: REF_URLS.ptvVissim },
    tagM31: { label: "UK DfT TAG Unit M3.1 - Highway Assignment Modelling (Target Kalibrasi GEH < 5,0)", url: REF_URLS.tagM31 },
    nurhakim2023: { label: "Nurhakim, M. L. (2023) - Optimalisasi Simpang Al Huda, KSU & Raden Saleh di Jl. Tole Iskandar (PTDI-STTD Bekasi)", url: REF_URLS.nurhakim2023 },
    bptj_biskita: { label: "Kementerian Perhubungan / BPTJ - Layanan Angkutan Massal Biskita Trans Depok", url: REF_URLS.bptj_biskita },
    bbpjn_hotmix: { label: "BBPJN DKI-Jabar & Pemkot Depok - Preservasi Pengaspalan Hotmix Jl. Tole Iskandar (2026)", url: REF_URLS.bbpjn_hotmix },
    bmkg_depok: { label: "BMKG - Prakiraan Cuaca Resmi Kel. Sukmajaya (32.76.05.1001, Kota Depok)", url: REF_URLS.bmkg_depok },
    open_meteo: { label: "Open-Meteo - Prakiraan Cuaca & Curah Hujan Realtime Kota Depok", url: REF_URLS.open_meteo },
    glofas: { label: "Copernicus GloFAS - Estimasi Debit Sungai Sugutamu / DAS Ciliwung", url: REF_URLS.glofas },
    osm: { label: "OpenStreetMap - Peta 2.127 Bangunan & Jaringan Jalan Koridor Jl. Tole Iskandar", url: REF_URLS.osm },
    inarisk_bnpb: { label: "BNPB InaRISK - Peta Kajian & Indeks Risiko Banjir Kota Depok", url: REF_URLS.inarisk_bnpb },
    bpbd_depok: { label: "BPBD Kota Depok - Inventarisasi Titik Genangan & Evakuasi Medis", url: REF_URLS.bpbd_depok },
    petabencana: { label: "PetaBencana.id - Laporan Kejadian Genangan & Banjir Jabodetabek", url: REF_URLS.petabencana },
    dishub_depok: { label: "Dishub Kota Depok - Portal CCTV Pemantauan Lalu Lintas ATCS Resmi", url: REF_URLS.dishub_depok },
    gmaps_traffic: { label: "Observasi Typical Traffic & Direction Koridor Jl. Tole Iskandar - KSU - Raden Saleh (9 Desember 2026)", url: "https://www.google.com/maps/@-6.4041,106.8400,17z/data=!5m1!1e1" },
  };

  function resolveAbbrRefKey(abbr) {
    const t = String(abbr || "").trim();
    if (["FPS", "CSV", "JSON", "YOLO", "UTM", "WGS84", "CBD", "FS", "DED", "APBD", "O&M", "PV", "HLS", "NVR", "RTSP", "det", "dtk", "Juru Parkir", "Pak Ogah"].includes(t)) return null;
    if (t === "OSM") return "osm";
    if (["PKJI", "DJ", "V/C", "SMP", "smp", "smp/j", "EMP", "WH", "TLL", "TG", "PA", "VB", "VBD", "VBL", "FVBHS", "FHS", "FUK", "KHS", "PED", "PSV", "EEV", "SMV", "2/2-TT", "4/2-T", "BKi", "BKa", "SM", "MP", "MPV", "AU", "MPU", "KB", "Spillback", "spillback", "Headway", "Throughput", "kend/j", "kend/jam", "KSU", "RS", "T-junction", "ngetem"].includes(t)) return "pkji2023";
    if (["LOS", "MRLL", "Without Project", "With Project", "ALT-0", "ALT-1", "ALT-2", "ALT-3", "kanalisasi"].includes(t)) return "pm96";
    if (["APILL", "ATCS", "All-Red", "PELICAN", "Pelican", "Green Wave", "F1", "F2", "Lost", "Offset", "midblock"].includes(t)) return "pm49";
    if (["RPPJ", "RHK", "YBJ", "PV2"].includes(t)) return "pm34";
    if (["warning light", "rumble strips"].includes(t)) return "pm13";
    if (t === "PJU") return "pm47_2023";
    if (t === "SMKK") return "pupr10_2021";
    if (["Teluk Halte", "Lay-By", "Rumija", "Bottleneck", "tactile"].includes(t)) return "pdgj2021";
    if (["AC-BC", "AC-WC", "hotmix", "HD"].includes(t)) return "pupr5_2023";
    if (["Pd T-19-2005-B", "NPV", "BCR", "IRR", "EIRR", "SDR"].includes(t)) return "pdt19";
    if (["Pd T-15-2005-B", "BOK"].includes(t)) return "pdt15";
    if (t === "VOT") return "umkDepok";
    if (["RAB", "AHSP"].includes(t)) return "pupr8";
    if (["Database Kajian", "MCA", "LHR", "TC", "Biskita"].includes(t)) return "pedomanFs2026";
    if (["PTV VISSIM", "VISSIM", "Wiedemann-74"].includes(t)) return "ptvVissim";
    if (t === "GEH") return "tagM31";
    if (["BMKG", "adm4"].includes(t)) return "bmkg_depok";
    if (["BNPB", "InaRISK"].includes(t)) return "inarisk_bnpb";
    if (["BPBD", "GEN_01", "GEN_02", "EVAC_MED"].includes(t)) return "bpbd_depok";
    if (t === "GloFAS") return "glofas";
    if (t === "CCTV") return "dishub_depok";
    if (["CI", "Profil Historis"].includes(t)) return "gmaps_traffic";
    if (["U-Ditch", "Inlet", "GEN_03", "outfall", "sempadan"].includes(t)) return "pupr28_2015";
    return null;
  }

  function renderRefLinksHtml(refIds) {
    const keys = Array.isArray(refIds)
      ? refIds
      : String(refIds || "").split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
    const items = [];
    const seen = new Set();
    for (const k of keys) {
      if (seen.has(k)) continue;
      seen.add(k);
      const ref = typeof k === "object" ? k : REF_CATALOG[k];
      if (!ref) continue;
      const lbl = escapeHtml(ref.label || "");
      if (ref.url) items.push(`<li><a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${lbl} &#8599;</a></li>`);
      else items.push(`<li>${lbl}</li>`);
    }
    return items.join("");
  }

  /* ------------------------------------------------------------------------
     3. Katalog Hover Metodologi 4 Blok (Basis Data SSOT Hash c6fb83295125)
     ------------------------------------------------------------------------ */
  const METRIC_CATALOG = {
    dj: {
      title: "Derajat Kejenuhan Simpang Ganda (DJ)",
      awam: "Menunjukkan seberapa penuh kapasitas Simpang Raden Saleh atau Simpang KSU terpakai. Nilai <= 0,85 berarti simpang mengalir sehat; > 1,00 berarti volume telah melampaui kapasitas simpang.",
      formula: "DJ = Q / C  |  C = J x (WH / S)  |  Batas ideal desain perkotaan <= 0,85",
      ssot: "Diolah dan dianalisa dari Database Kajian: Simpang Raden Saleh Alt 0 0,858 -> Alt 2 0,596 (2026) & 1,491 -> 1,035 (2046); Simpang KSU Alt 2 0,512 -> 0,890.",
      refs: [REF_CATALOG.pkji2023, REF_CATALOG.pm96, REF_CATALOG.nurhakim2023],
    },
    tundaan: {
      title: "Tundaan Rata-Rata Simpang (T) & LOS",
      awam: "Rata-rata waktu tunggu (detik/smp) yang dialami kendaraan di simpang sebagai dasar penentuan Tingkat Pelayanan (LOS) A sampai F.",
      formula: "T = TLL + TG (det/smp)  |  LOS PM 96/2015: A (<=5d), B (>5-15d), C (>15-25d), D (>25-40d), E (>40-60d), F (>60d)",
      ssot: "Diolah dan dianalisa dari Database Kajian: Evaluasi Simpang Raden Saleh & Simpang KSU periode 2026-2046.",
      refs: [REF_CATALOG.pm96, REF_CATALOG.pkji2023],
    },
    antrean: {
      title: "Panjang Antrean (PA) & Batas Spillback 261,99 m",
      awam: "Estimasi panjang ekor antrean (meter). Karena jarak antar-pusat Simpang KSU dan Raden Saleh hanya 261,99 m, antrean > 261,99 m memicu spillback yang mengunci kedua simpang.",
      formula: "PA = Nq x 20 / Lebar Efektif (m)  |  Syarat bebas spillback: PA < 261,99 m",
      ssot: "Diolah dan dianalisa dari Database Kajian: Tahun 2046 Simpang Raden Saleh Alt 0 PA = 397,2 m (spillback!) dibanding Alt 2 Rekomendasi PA = 163,5 m (aman).",
      refs: [REF_CATALOG.pkji2023, REF_CATALOG.pm96, REF_CATALOG.nurhakim2023],
    },
    volume_lhr: {
      title: "Volume Lalu Lintas & Proyeksi +20 Tahun (2026-2046)",
      awam: "Banyaknya kendaraan yang melintas per jam atau per hari di koridor Jl. Tole Iskandar, diproyeksikan tumbuh +2,8% per tahun selama 20 tahun.",
      formula: "Q_t = Q_2026 x (1 + 0,028)^(t - 2026)  |  Faktor Ekspansi 3 Sesi = 2,033",
      ssot: "Diolah dan dianalisa dari Database Kajian: LHR 2026 = 53.410 kend/hari (32.046,0 smp/hari), Puncak Sore = 3.960 kend/jam (2.376,0 smp/jam).",
      refs: [REF_CATALOG.pedomanFs2026, REF_CATALOG.bpsDepok, REF_CATALOG.nurhakim2023],
    },
    ruas_vc: {
      title: "Kinerja Segmen Ruas 2/2-TT Jl. Tole Iskandar (V/C & VB)",
      awam: "Perbandingan volume terhadap kapasitas jalan 2/2-TT tanpa median pada segmen penghubung antara KSU dan Raden Saleh.",
      formula: "V/C = Q / C  |  C = C0 x FCLJ x FCPA x FCHS x FCUK  (C0 = 2.800 smp/jam untuk tipe 2/2-TT)",
      ssot: "Diolah dan dianalisa dari Database Kajian: Segmen Penghubung 261,99 m V/C = 0,802 (LOS D) pada puncak sore 2026.",
      refs: [REF_CATALOG.pkji2023, REF_CATALOG.pupr5_2023],
    },
    hambatan_samping: {
      title: "Skor & Kelas Hambatan Samping (KHS)",
      awam: "Ukuran gangguan tepi jalan akibat parkir 25 m dekat simpang, angkot ngetem depan Yogya Depok, antrean SPBU, serta akses pejalan kaki.",
      formula: "Skor HS = 0,5*PED + 1,0*PSV + 0,7*EEV + 0,4*SMV (per 200 m per jam)",
      ssot: "Diolah dan dianalisa dari Database Kajian: Hambatan Samping terkelola turun melalui rambu larangan parkir 25 m & 2 Teluk Halte pada Alt 1-3.",
      refs: [REF_CATALOG.pkji2023, REF_CATALOG.pm96],
    },
    ekonomi_npv: {
      title: "Net Present Value (NPV) Horizon 20 Tahun",
      awam: "Selisih bersih manfaat ekonomi bagi masyarakat (hemat waktu & BOK) dikurangi biaya konstruksi serta O&M selama 20 tahun. Positif (> Rp0) berarti layak.",
      formula: "NPV = Sum_{t=0..20} [ (Manfaat_t - Biaya_t) / (1 + SDR)^t ]  |  SDR = 10%/thn",
      ssot: "Diolah dan dianalisa dari Database Kajian: Alt 2 PV Manfaat Rp13,72 M - PV Biaya Rp4,02 M = NPV Rp9,70 M (Alt 3 NPV -Rp4,09 M).",
      refs: [REF_CATALOG.pdt19, REF_CATALOG.pedomanFs2026, REF_CATALOG.pdt15, REF_CATALOG.umkDepok],
    },
    ekonomi_bcr: {
      title: "Benefit-Cost Ratio (BCR) & IRR (20 Tahun)",
      awam: "Perbandingan setiap Rp1 biaya APBD terhadap nilai manfaat ekonomi yang kembali ke masyarakat. BCR Alt 2 = 3,41 menghasilkan Rp3,41 manfaat tiap Rp1 investasi.",
      formula: "BCR = PV Manfaat / PV Biaya (Layak > 1,0)  |  IRR = r saat NPV(r) = 0 (Layak > SDR 10%)",
      ssot: "Diolah dan dianalisa dari Database Kajian: Alt 1 BCR 4,05 / IRR 32,9%; Alt 2 BCR 3,41 / IRR 28,7%; Alt 3 BCR 0,81 / IRR 7,8% (Tidak Layak).",
      refs: [REF_CATALOG.pdt19, REF_CATALOG.pedomanFs2026],
    },
    sensitivitas: {
      title: "Uji Sensitivitas 6 Skenario Ketidakpastian",
      awam: "Uji ketahanan proyek apabila biaya konstruksi naik (+15% s.d. +25%) atau manfaat turun (-15% s.d. -25%). Alt 2 tetap layak di seluruh 6 skenario (BCR min 2,52).",
      formula: "Evaluasi NPV & BCR pada skenario Dasar, Biaya +15%/+25%, Manfaat -15%/-25%, & Kombinasi Pesimis",
      ssot: "Diolah dan dianalisa dari Database Kajian: 6/6 Uji Sensitivitas Alt 2 berstatus LAYAK EKONOMI (BCR terendah 2,52).",
      refs: [REF_CATALOG.pdt19, REF_CATALOG.pedomanFs2026],
    },
    rab_investasi: {
      title: "Estimasi Investasi Awal (RAB & Pengadaan Lahan)",
      awam: "Perkiraan biaya fisik, DED/supervisi/kontingensi, PPN 11%, serta pengadaan lahan khusus Alt 3 (1.450 m2 senilai Rp15,23 M).",
      formula: "Investasi = Pekerjaan Fisik + Jasa DED/Kontingensi + PPN 11% + Lahan (0 m2 untuk Alt 1-2)",
      ssot: "Diolah dan dianalisa dari Database Kajian: Alt 1 Rp1,26 M; Alt 2 Rp3,42 M (0 m2 lahan); Alt 3 Rp20,32 M (1.450 m2 lahan).",
      refs: [REF_CATALOG.pupr8, REF_CATALOG.se47, REF_CATALOG.lkpp3, REF_CATALOG.asbDepok],
    },
    mca_skor: {
      title: "Skor Evaluasi Multi-Kriteria (MCA 7 Kriteria)",
      awam: "Penilaian komprehensif (skala 1-5) menimbang lalu lintas, keselamatan, ekonomi APBD, geometrik, sosial/lahan, drainase, dan kemudahan konstruksi.",
      formula: "Skor MCA = Sum(Bobot_i x Nilai_i)  |  Peringkat #1 Alt 2 = 4,51 / 5,00",
      ssot: "Diolah dan dianalisa dari Database Kajian: Alt 2 = 4,51 (#1 Rekomendasi), Alt 3 = 3,79, Alt 1 = 3,75.",
      refs: [REF_CATALOG.pedomanFs2026, REF_CATALOG.pdgj2021],
    },
    vissim_geh: {
      title: "Kalibrasi Mikrosimulasi 3D & PTV VISSIM (GEH < 5)",
      awam: "Standar pengujian internasional agar aliran lalu lintas model sesuai dengan kondisi lapangan sebelum desain rinci disusun.",
      formula: "GEH = sqrt( 2 x (M - C)^2 / (M + C) ) < 5,0  |  Wiedemann-74 Urban (ax = 2,0 m; bx_add = 2,0; bx_mult = 3,0)",
      ssot: "Diolah dan dianalisa dari Database Kajian & paket ekspor .inpx/.ZIP WebApp 3D (5 random seed).",
      refs: [REF_CATALOG.tagM31, REF_CATALOG.ptvVissim],
    },
    pelican_apill: {
      title: "ATCS Green Wave (S=80d, Offset 22d) & Pelican Yogya",
      awam: "Pengaturan sinyal hijau berurutan antara Simpang KSU dan Simpang Raden Saleh agar kendaraan tidak tertahan di segmen penghubung 261,99 m, dilengkapi Pelican depan Yogya Depok.",
      formula: "Alt 2: S = 80d (Mayor 42d, Minor 23d, Lost 10d, Pelican 5d, Offset KSU->RS 22d) + Pelican Midblock 46d",
      ssot: "Diolah dan dianalisa dari Database Kajian: Alt 0-1 tak bersinyal; Alt 2-3 APILL ATCS Green Wave + RHK + YBJ.",
      refs: [REF_CATALOG.pm49, REF_CATALOG.pm34],
    },
    telemetri_live: {
      title: "Telemetri Real-Time Mikrosimulasi 3D",
      awam: "Pengukuran langsung pergerakan kendaraan 3D di layar (jumlah aktif, keluaran arus, kecepatan, tundaan, dan antrean kedua simpang).",
      formula: "Throughput = (Kend_Keluar / Waktu_Simulasi) x 3600  |  Kecepatan = Rerata(v_i) x 3,6 km/j",
      ssot: "Disuplai langsung oleh profil arus 24 jam & pertumbuhan 20 tahun Database Kajian.",
      refs: [REF_CATALOG.pkji2023, REF_CATALOG.pm96, REF_CATALOG.ptvVissim],
    },
    tc_7hari_method: {
      title: "Metodologi Pola Kemacetan & Estimasi Volume 5 Golongan",
      awam: "Bagian pola kemacetan & kecepatan bersumber dari Observasi Typical Traffic & Direction (9 Des 2026) pada koridor Jl. Tole Iskandar - KSU - Raden Saleh. Bagian profil volume 5 golongan (7 hari x 3 sesi, 63 slot) diturunkan dari Analisis Database Kajian yang terekonsiliasi presisi.",
      formula: "Q(hari,jam) = Q_Basis(jam) x f_Profil(hari,sesi) | mean_7hari(f_Profil) = 1,000 | SMP = 0,20*SM + 1,00*MP + 1,00*AU + 1,80*BUS + 1,80*KB (EMP PKJI 2023) | Q_KSU = 0,846*Q | Q_RS = 0,955*Q",
      ssot: "Analisis Database Kajian: rata-rata 7 hari jam puncak 17:00 = 3.960 kend/j (2.376 smp/j) & LHR = 53.409 kend/hr (rekonsiliasi -0,001% terhadap 53.410).",
      refs: [REF_CATALOG.gmaps_traffic, REF_CATALOG.pkji2023, REF_CATALOG.pedomanFs2026, REF_CATALOG.pm96, REF_CATALOG.nurhakim2023],
    },
    tc_7hari_lhr: {
      title: "Ekspansi 3 Sesi Jam Sibuk (9 Jam) ke LHR 24 Jam",
      awam: "Konversi total volume 9 jam sibuk harian (Pagi 06-09, Siang 11-14, Sore 16-19) menjadi estimasi Lalu Lintas Harian Rata-rata (LHR 24 jam) untuk memvalidasi konsistensi harian terhadap beban desain Database Kajian.",
      formula: "LHR_24J(hari) = Sum_9Jam(hari) x (53.410 / 29.690) = Sum_9Jam(hari) x 1,7989 | Faktor Ekspansi 3-Sesi Bina Marga = 2,033",
      ssot: "Analisis Database Kajian: total 9 jam sibuk baseline = 29.690 kend (55,6% dari LHR 53.410 kend/hr); rata-rata 7 hari terekonsiliasi tepat pada 53.409 kend/hr.",
      refs: [REF_CATALOG.pedomanFs2026, REF_CATALOG.pkji2023, REF_CATALOG.gmaps_traffic],
    },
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
        if (p.closest("abbr, code, select, svg, .info-btn, .hotspot-num, .sc-chip-num, #appTooltip, #hotspotHovercard, .metric-tip")) {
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

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initTooltips() {
    const tipEl = document.getElementById("appTooltip");
    const tipTitle = document.getElementById("appTooltipTitle");
    const tipBody = document.getElementById("appTooltipBody");
    if (!tipEl) return;

    const hasNativePopover = typeof tipEl.showPopover === "function";
    let activeTrigger = null;
    let hideTimer = null;

    function buildMetricHtml(meta, ctxNote) {
      const refLis = (meta.refs || [])
        .map((r) => {
          if (typeof r === "string") return `<li>${escapeHtml(r)}</li>`;
          const labelHtml = escapeHtml(r.label || "");
          if (r.url) return `<li><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${labelHtml} &#8599;</a></li>`;
          return `<li>${labelHtml}</li>`;
        })
        .join("");
      const ctxHtml = ctxNote ? `<div class="mt-ctx">${escapeHtml(ctxNote)}</div>` : "";
      return `
        ${ctxHtml}
        <div class="mt-block">
          <span class="mt-lbl">1. Penjelasan Ringkas</span>
          <p>${escapeHtml(meta.awam)}</p>
        </div>
        <div class="mt-block">
          <span class="mt-lbl">2. Metode &amp; Rumus Perhitungan</span>
          <p class="mt-formula">${escapeHtml(meta.formula)}</p>
        </div>
        <div class="mt-block">
          <span class="mt-lbl">3. Database Kajian (Hasil Analisis Berbagai Sumber)</span>
          <p>${escapeHtml(meta.ssot)}</p>
        </div>
        <div class="mt-block">
          <span class="mt-lbl">4. Rujukan Resmi (Daftar Pustaka)</span>
          <ul class="mt-refs">${refLis}</ul>
        </div>
      `;
    }

    function showFor(triggerEl) {
      if (!triggerEl) return;
      clearTimeout(hideTimer);
      activeTrigger = triggerEl;

      const metricKey = triggerEl.dataset.metricKey;
      if (metricKey && METRIC_CATALOG[metricKey]) {
        const meta = METRIC_CATALOG[metricKey];
        tipEl.classList.add("is-metric-rich");
        tipTitle.textContent = triggerEl.dataset.metricTitle || meta.title;
        tipBody.innerHTML = buildMetricHtml(meta, triggerEl.dataset.metricCtx || "");
      } else if (triggerEl.dataset.abbr && ABBR_GLOSSARY[triggerEl.dataset.abbr]) {
        const entry = ABBR_GLOSSARY[triggerEl.dataset.abbr];
        const multiKeys = Array.isArray(entry.refKeys) ? entry.refKeys : null;
        const singleKey = !multiKeys ? (entry.refKey || resolveAbbrRefKey(triggerEl.dataset.abbr)) : null;
        const refsHtml = multiKeys
          ? renderRefLinksHtml(multiKeys)
          : (singleKey && REF_CATALOG[singleKey] ? renderRefLinksHtml([singleKey]) : "");
        tipEl.classList.toggle("is-metric-rich", Boolean(multiKeys && multiKeys.length > 2));
        tipTitle.textContent = `${triggerEl.dataset.abbr} - ${entry.full}`;
        const refFoot = refsHtml
          ? `<div class="mt-block mt-abbr-ref"><span class="mt-lbl">${multiKeys ? "Tautan Sumber Terverifikasi" : "Rujukan Resmi"}</span><ul class="mt-refs">${refsHtml}</ul></div>`
          : "";
        tipBody.innerHTML = `<p class="tip-justify">${escapeHtml(entry.desc)}</p>${refFoot}`;
      } else {
        const refKeys = triggerEl.dataset.tipRefs || "";
        const refHtml = refKeys ? renderRefLinksHtml(refKeys) : "";
        tipEl.classList.toggle("is-metric-rich", Boolean(refHtml));
        tipTitle.textContent = triggerEl.dataset.tipTitle || "Informasi";
        const rawTip = String(triggerEl.dataset.tip || "");
        const tipHtml = rawTip.includes("\n")
          ? `<div class="tip-lines">${rawTip.split("\n").filter(Boolean).map((ln) => `<p class="tip-justify">${escapeHtml(ln)}</p>`).join("")}</div>`
          : `<p class="tip-justify">${escapeHtml(rawTip)}</p>`;
        if (refHtml) {
          tipBody.innerHTML = `
            <div class="mt-block">
              <span class="mt-lbl">Penjelasan</span>
              ${tipHtml}
            </div>
            <div class="mt-block">
              <span class="mt-lbl">Rujukan Resmi (Daftar Pustaka)</span>
              <ul class="mt-refs">${refHtml}</ul>
            </div>
          `;
        } else {
          tipBody.innerHTML = tipHtml;
        }
      }

      if (hasNativePopover) {
        try { if (!tipEl.matches(":popover-open")) tipEl.showPopover(); } catch (e) { tipEl.style.display = "block"; }
      } else {
        tipEl.classList.add(":popover-open");
        tipEl.style.display = "block";
      }

      const rect = triggerEl.getBoundingClientRect();
      const tw = tipEl.offsetWidth || (metricKey ? 410 : 295);
      const th = tipEl.offsetHeight || (metricKey ? 280 : 98);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const gap = 10;

      let left = rect.left + rect.width / 2 - tw / 2;
      left = Math.max(12, Math.min(vw - tw - 12, left));
      let top = rect.bottom + gap;
      if (top + th > vh - 12) {
        const above = rect.top - th - gap;
        if (above >= 12) top = above;
        else {
          top = Math.max(12, Math.min(vh - th - 12, rect.top - th * 0.25));
          if (rect.right + gap + tw <= vw - 12) left = rect.right + gap;
          else if (rect.left - gap - tw >= 12) left = rect.left - gap - tw;
        }
      }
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
      hideTimer = setTimeout(hideImmediate, 210);
    }

    const matchTrigger = (el) => el?.closest?.(".info-btn, abbr.abbr-term, .metric-tip, .status-tip");

    document.addEventListener("pointerenter", (e) => {
      const trig = matchTrigger(e.target);
      if (trig) showFor(trig);
    }, true);
    document.addEventListener("pointerleave", (e) => {
      const trig = matchTrigger(e.target);
      if (trig && trig === activeTrigger) scheduleHide();
    }, true);
    document.addEventListener("focusin", (e) => {
      const trig = matchTrigger(e.target);
      if (trig) showFor(trig);
    });
    document.addEventListener("focusout", (e) => {
      const trig = matchTrigger(e.target);
      if (trig && trig === activeTrigger) scheduleHide();
    });
    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(".info-btn");
      if (btn) {
        e.preventDefault();
        e.stopPropagation();
        if (activeTrigger === btn) hideImmediate();
        else showFor(btn);
      } else if (!e.target?.closest?.("#appTooltip") && !e.target?.closest?.("abbr.abbr-term") && !e.target?.closest?.(".metric-tip") && !e.target?.closest?.(".status-tip")) {
        hideImmediate();
      }
    });

    tipEl.addEventListener("pointerenter", () => clearTimeout(hideTimer));
    tipEl.addEventListener("pointerleave", scheduleHide);
    tipEl.addEventListener("toggle", (e) => {
      if (e.newState === "closed") window.SIM3D._lastTipClosedAt = performance.now();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        window.SIM3D._lastTipClosedAt = performance.now();
        hideImmediate();
      }
    });

    decorateAbbreviations(document.body);
    window.SIM3D.Glossary = {
      terms: ABBR_GLOSSARY,
      metrics: METRIC_CATALOG,
      refs: REF_CATALOG,
      refUrls: REF_URLS,
      renderRefLinksHtml,
      decorate: decorateAbbreviations,
      showMetricFor: showFor,
      hideTooltip: hideImmediate,
    };
  }

  const TOUR_STEPS = [
    {
      target: "#tourTargetHeader",
      title: "Selamat Datang di Mikrosimulasi Lalu Lintas 3D",
      body: "Visualisasi interaktif Bidang Bina Marga DPUPR Kota Depok untuk Simpang Ganda Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (jarak 261,99 m) lengkap Sungai Sugutamu, kebencanaan realtime, dan CCTV Dishub Depok.",
    },
    {
      target: "#tourTargetToolbar",
      title: "Skenario ALT-0 s.d. ALT-3, Tahun 2026-2046 & Mode Malam",
      body: "Bandingkan 4 skenario (ALT-0 Eksisting Tak Bersinyal sebagai default, ALT-1 MRLL, ALT-2 Rekomendasi ATCS Green Wave, ALT-3 Pelebaran + Lahan) lengkap proyeksi +20 Tahun (2026-2046), cuaca hujan, dan pencahayaan malam PJU LED.",
    },
    {
      target: "#scenarioSpotlightCard",
      title: "Kartu Ringkasan & Titik Intervensi",
      body: "Kartu kiri atas merangkum kondisi aktual segmen penghubung 261,99 m, penanganan skenario aktif, dan perbandingan terukur vs ALT-0. Arahkan kursor pada angka bergaris bawah untuk rumus & rujukan resminya.",
    },
    {
      target: "#tourTargetCamera",
      title: "Preset Kamera Titik Strategis Koridor",
      body: "Berpindah cepat ke Ikhtisar Koridor, Simpang Raden Saleh (Titik 1), Simpang KSU (Titik 2), Segmen Yogya Depok + Pelican, maupun Jembatan Sungai Sugutamu.",
    },
    {
      target: "#tourTargetMapNav",
      title: "Kompas Utara (U) & Mode Putar / Geser Layar",
      body: "Klik Kompas (U) untuk mengembalikan orientasi Utara di Atas. Klik Putar/Geser untuk beralih antara rotasi 3D dan pan layar.",
    },
    {
      target: "#tourTargetApill",
      title: "Kontrol APILL & Juru Parkir per Skenario",
      body: "Pada ALT-0 dan ALT-1 simpang diatur natural oleh Juru Parkir (slider APILL nonaktif otomatis). Aktifkan ALT-2 atau ALT-3 untuk mengatur siklus APILL Green Wave (S=80d, offset 22d) dan Pelican 5d.",
    },
    {
      target: "#tourTargetTelemetry",
      title: "Telemetri Langsung & Hover Metodologi Resmi",
      body: "Pantau kendaraan aktif, throughput, kecepatan, tundaan, antrean Simpang Raden Saleh vs Simpang KSU, serta tingkat pelayanan (LOS).",
    },
    {
      target: "#btnDashboard",
      title: "Mini Dashboard Analitik 6 Tab (Dinamis Database Kajian)",
      body: "Buka Mini Dashboard untuk meninjau proyeksi 20 tahun (2026-2046), kinerja ruas 2/2-TT & hambatan samping, ekonomi 20 tahun & 6 uji sensitivitas, evaluasi MCA, serta parameter PTV VISSIM.",
    },
    {
      target: "#btnVissimExport",
      title: "Menu Download (Data CSV, PTV VISSIM, atau Keduanya)",
      body: "Unduh Data CSV, paket siap-buka PTV VISSIM (.inpx XML + JSON + panduan), atau keduanya sekaligus dalam satu berkas ZIP.",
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
        try { target.scrollIntoView({ block: "nearest", behavior: "instant" }); }
        catch (e) { target.scrollIntoView({ block: "nearest" }); }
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
      decorateAbbreviations(bodyEl);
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
    btnNext?.addEventListener("click", () => {
      if (tourIdx >= TOUR_STEPS.length - 1) stopTour();
      else renderStep(tourIdx + 1);
    });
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
