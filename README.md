# Mikrosimulasi Lalu Lintas 3D — Simpang Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh (v4.1)

WebApp mikrosimulasi lalu lintas 3D interaktif **Generasi v4.1** untuk pekerjaan **Studi Kelayakan Simpang Jalan Tole Iskandar - Jalan KSU - Jalan Raden Saleh (ABT TA. 2026)**, Bidang Bina Marga, Dinas Pekerjaan Umum dan Penataan Ruang (DPUPR) Kota Depok — Penyedia Jasa: **PT. Dipha Spasia Aksata**.

## Fitur Utama v4.1
- **Citra Satelit 1:1 UTM (`EPSG:32748`)** ortorektifikasi (Esri World Imagery Z19) + poligon jalan utama (beton rigid barat KSU & aspal `2/2-TT`), jalan lokal, & **Sungai Sugutamu** berbasis Shapely `unary_union`.
- **Landmark Terverifikasi Google Maps & Street View:** Yogya Depok (fasad vertikal warna-warni & kanopi hijau), Gerbang Jl. Gema Pesona Estate (bermedian, pergola hitam, & gazebo kubah marun), Mosta Furniture, Masjid Jami' Baiturrahman (kubah bawang terakota-marun berpita emas & menara persegi sisi barat), Masjid Jami' Al-Huda, SPBU Pertamina 34-16416 sisi selatan, serta Jembatan Sungai Sugutamu.
- **Horizon Proyeksi `+20 Tahun (2026–2046)`** (5 pilihan tahun) & **4 Periode Jam** (`Puncak Pagi`, `Siang`, `Puncak Sore`, dan **`Dinamis 24 Jam`** dengan transisi langit & PJU otomatis).
- **Logika Lalu Lintas Indonesia (LHT) & Pejalan Kaki 3D:** Kepatuhan APILL Green Wave `80 dtk` (`offset 22 dtk`), RHK Motor aktif, *single-winner yielding* bebas deadlock, Pelican Crossing midblock depan Yogya Depok, serta pejalan kaki 3D terartikulasi off-aspal (`WaitOnAsphalt = 0`, `pedVehicleCollisions = 0`).
- **Auto-Zoom Skenario, 5 Pin Hotspot 3D + Hovercard (`popover="hint"`), Glosarium Hover `<abbr>`, Mini Dashboard 5 Tab Dinamis SSOT, & Ekspor PTV VISSIM (`.zip` / `.inpx`).**

## URL Live GitHub Pages
https://pt-dsa.github.io/mikrosimulasi-3d-simpang-tole-iskandar/
