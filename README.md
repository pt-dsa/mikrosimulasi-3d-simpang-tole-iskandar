# Mikrosimulasi Lalu Lintas 3D — Jl. Tole Iskandar - Jl. KSU - Jl. Raden Saleh

**Bidang Bina Marga — Dinas Pekerjaan Umum dan Penataan Ruang (DPUPR) Kota Depok**
*Konsultan Pelaksana: PT. Dipha Spasia Aksata (Studi Kelayakan ABT TA. 2026)*

WebApp Mikrosimulasi Lalu Lintas 3D berbasis WebGL (*Three.js* modular ringan + *InstancedMesh*) untuk memvisualisasikan dan mengevaluasi kinerja koridor simpang ganda **Jl. Tole Iskandar – Jl. KSU – Jl. Raden Saleh** sepanjang **261,99 m** (radius kajian 500 m, `EPSG:32748`).

## Fitur Utama
1. **Sinkronisasi Penuh SSOT (2026–2041):** Seluruh metrik PKJI 2023 (Simpang Raden Saleh, Simpang KSU, dan 6 ruas jalan pendekat), profil arus 24 jam, komposisi 5 golongan, hambatan samping, RAB, kelayakan ekonomi (`Pd T-19-2005-B`), dan MCA tersinkron otomatis dari `data/ssot_sim_data.json`.
2. **Visualisasi 3D Realistis & Ringan:** Model 5 golongan kendaraan khas Depok (*Sepeda Motor + pengendara & helm, Mobil Pribadi/MPV, Angkot Depok biru, Bus Biskita Trans Depok, Truk/KB*), marka jalan lengkap (*yellow box junction*, garis ganda anti *U-turn*, *zebra cross*, panah lajur), pulau kanalisasi *teardrop*, teluk halte (*bus lay-by*), 1.109 massa bangunan OSM, landmark lokal (*Yogya Depok, SPBU 34-16416, Masjid Jami' Baiturrahman, Halte Trans Depok, Sungai Sugutamu*), serta siklus APILL 80 detik (`42+3+2+23+3+2+5` proteksi pejalan kaki, offset *Green Wave* `22 detik`).
3. **Neumorphism UI + Toggle Light/Dark Mode:** Default Light Mode Neumorphism yang bersih dengan tombol toggle cepat ke Dark Mode (otomatis menyelaraskan langit malam & lampu PJU 3D).
4. **Tooltip `(i)` & Panduan Tur Interaktif:** Ikon informasi `(i)` di setiap komponen dan panduan tur langkah demi langkah otomatis saat diakses (dengan opsi *Lanjutkan* atau *Lewati*).
5. **Live Auto-Update & Impor Traffic Counting:** Mendukung pembaruan otomatis dari pipeline Excel SSOT maupun unggah langsung berkas CSV/JSON hasil pencacahan *Traffic Counting* (`counts_15min.csv` dari pipeline YOLO-OpenCV atau profil 24 jam).
6. **Mini Dashboard Analitik (Drawer Geser):** Menyajikan grafik proyeksi 2026–2041, 6 ruas jalan, hambatan samping, arus 24 jam, RAB/ekonomi/sensitivitas, dan MCA sementara simulasi 3D tetap berjalan.
7. **Ekspor Paket Siap-Buka PTV VISSIM (`.ZIP`):** Menghasilkan jaringan `.inpx` XML valid, `vissim_hourly_profile.csv`, `vissim_turning_volumes.csv`, `vissim_network_spec.json`, dan `README_IMPOR_VISSIM.txt` langsung dari browser.

## Menjalankan Secara Lokal
Aplikasi bersifat **100% statis** (kompatibel langsung dengan GitHub Pages maupun server lokal):
```bash
# Opsi 1: Server lokal proyek
python E:\depok\KAJIAN_2\scripts\run_simulasi_webapp.py
# Buka http://127.0.0.1:8765

# Opsi 2: Server HTTP statis apa pun di dalam folder webapp_simulasi/
python -m http.server 8765
```

## Memperbarui Data dari Excel SSOT / Traffic Counting
Jalankan skrip sinkronisasi satu perintah:
```powershell
powershell -ExecutionPolicy Bypass -File E:\depok\KAJIAN_2\scripts\sync_webapp_ssot.ps1
```
Untuk menyinkronkan sekaligus memublikasikan ke GitHub Pages:
```powershell
powershell -ExecutionPolicy Bypass -File E:\depok\KAJIAN_2\scripts\sync_webapp_ssot.ps1 -PushToGitHub
```
