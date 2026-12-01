# Mikrosimulasi Lalu Lintas 3D - Jl. Tole Iskandar, Jl. KSU, dan Jl. Raden Saleh

**Bidang Bina Marga, Dinas Pekerjaan Umum dan Penataan Ruang (DPUPR) Kota Depok**  
*Konsultan Pelaksana: PT. Dipha Spasia Aksata (Studi Kelayakan ABT TA. 2026)*

Aplikasi web mikrosimulasi lalu lintas 3D berbasis WebGL (*Three.js* modular) untuk memvisualisasikan dan mengevaluasi koridor simpang ganda **Jalan Tole Iskandar - Jalan KSU - Jalan Raden Saleh** sepanjang **261,99 m** (area kajian radius 500 m, proyeksi WGS 84 / UTM Zone 48S `EPSG:32748`).

## Tautan Publik (GitHub Pages)
- **Live Demo:** https://pt-dsa.github.io/mikrosimulasi-3d-simpang-tole-iskandar/

## Fitur Utama
1. **Sinkronisasi Penuh Data Kajian `2/2-TT` (2026-2041):** Menampilkan metrik PKJI 2023 untuk Simpang 3 T-junction Raden Saleh, Simpang 4 asimetris KSU, dan 6 ruas jalan pendekat `2/2-TT` (Segmen Penghubung KSU-Raden Saleh dengan `V/C = 0,802` / LOS D), profil arus 24 jam (`53.410 kend/hari`, puncak sore `3.960 kend/jam`), komposisi 5 golongan kendaraan, hambatan samping, RAB awal (`Rp3,42 miliar` untuk Alternatif 2), kelayakan ekonomi (`NPV Rp6,18 miliar`, `BCR 2,56`, `IRR 27,0%`), dan skor MCA (`4,51`).
2. **Geometri Real OSM `2/2-TT` dan Kepatuhan Sinyal:** Trase jalan sesuai kondisi lapangan (Jl. Tole Iskandar 8,8 m, KSU 7,0 m, Raden Saleh 5,5 m), 232 ruas jalan lokal, 2.064 massa bangunan poligon tanpa tumpang tindih, 5 golongan kendaraan (sepeda motor, mobil pribadi, angkot Depok, bus Biskita Trans Depok, dan kendaraan berat), marka jalan, teluk halte (*bus lay-by*), landmark lapangan (*Yogya Depok, Mosta Furniture & Electronics Centre, SPBU Pertamina 34-16416 di sisi selatan, Masjid Jami' Baiturrahman, Masjid Jami' Al-Huda, Jl. Gema Pesona Estate, Sungai Sugutamu*), 6 tiang APILL terarah dengan panel fase 2-tahap (siklus 80 detik: 42+3+2+23+3+2+5 detik, offset *Green Wave* 22 detik), Kompas Utara (`U`), dan tombol alih mode *Putar 3D / Geser Layar*.
3. **Antarmuka Terang/Gelap & Panduan Interaktif:** Default mode terang dengan tombol cepat ke mode gelap (menyesuaikan pencahayaan 3D dan lampu PJU), tombol informasi `(i)` di setiap panel, serta panduan tur langkah demi langkah otomatis (tambahkan `?notour=1` untuk melewatinya).
4. **Mini Dashboard Analitik (5 Tab):** Menampilkan grafik proyeksi 2026-2041, kinerja 6 ruas jalan, hambatan samping, fluktuasi 24 jam, RAB/ekonomi/sensitivitas, dan evaluasi multi-kriteria sementara simulasi 3D tetap berjalan.
5. **Pembaruan Data & Ekspor PTV VISSIM (`.ZIP`):** Mendukung unggah langsung berkas CSV/JSON hasil pencacahan *Traffic Counting* serta ekspor paket `.ZIP` berisi jaringan `.inpx` XML valid, `vissim_hourly_profile.csv`, `vissim_turning_volumes.csv`, `vissim_network_spec.json`, dan `README_IMPOR_VISSIM.txt`.

## Status Data
Seluruh angka volume lalu lintas tahun dasar 2026 pada aplikasi ini berstatus **Estimasi Sekunder Tervalidasi** (aliran publik CCTV ATCS Dishub Depok mengalami gangguan sejak 21 November 2026). Ketika data pencacahan primer tersedia, seluruh angka dapat diperbarui otomatis melalui fitur impor CSV/JSON atau skrip sinkronisasi di bawah.

## Menjalankan Secara Lokal
Aplikasi bersifat statis sehingga dapat dijalankan dari server HTTP apa pun:
```bash
# Opsi 1: Server lokal proyek
python E:\depok\KAJIAN_2\scripts\run_simulasi_webapp.py
# Buka http://127.0.0.1:8765

# Opsi 2: Server HTTP statis bawaan Python di folder webapp_simulasi/
python -m http.server 8765
```

## Sinkronisasi Data Kajian
```powershell
powershell -ExecutionPolicy Bypass -File E:\depok\KAJIAN_2\scripts\sync_webapp_ssot.ps1
```
Untuk menyinkronkan sekaligus memublikasikan ke GitHub Pages:
```powershell
powershell -ExecutionPolicy Bypass -File E:\depok\KAJIAN_2\scripts\sync_webapp_ssot.ps1 -PushToGitHub
```
