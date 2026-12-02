# MASTER PROJECT DOCUMENTATION: SISTEM INFORMASI MARS (MIMIKA AIRPORT REVENUE SYSTEM)

---

## BAGIAN 1: RINGKASAN EKSEKUTIF & KONSEP PRODUK

### 1.1 Identitas Aplikasi
- **Nama Aplikasi:** **MARS** (*Mimika Airport Revenue System*) — Sistem Informasi Manajemen Aset, Operasional Kebandarudaraan, dan Retribusi Sewa Daerah Terintegrasi.
- **Versi Kode Aktual:** Backend `v1.0.0` (`mars-be/package.json`) | Frontend `v0.1.0` berbasis Next.js `16.3.2` (`mars-fe/package.json`).
- **Instansi Pengelola:** Dinas Perhubungan Kabupaten Mimika — mencakup **Bandara Utama UPBU Kelas I Mozes Kilangin Timika (`TIM`)** serta jaringan **Bandara Perintis / Mini Airport Papua Tengah** (`ILA` Aminggaru Ilaga, `EWI` Enarotali, `UGU` Bilogai Sugapa).
- **Kategori Sistem:** *GovTech Enterprise Resource & Revenue Management System* (E-Government Pendapatan Asli Daerah [PAD], *Aviation Asset & Airside Ground Operations*, *Automated Billing [e-SKRD/e-SSRD/STRD]*, *WebGIS*, dan *AI-Assisted Treasury Verification*).
- **Deskripsi Singkat (*Elevator Pitch*):**
  MARS adalah platform digital terpadu milik Dinas Perhubungan Kabupaten Mimika yang mengotomatisasi siklus pengelolaan aset kebandarudaraan dari hulu ke hilir—mulai dari pengajuan sewa mandiri oleh maskapai/mitra, pengesahan Perjanjian Kerja Sama (PKS), pencatatan pergerakan pesawat riil di lapangan (*check-in/check-out* & laporan tutup hari), hingga penerbitan **e-SKRD** otomatis sesuai Perda/Perbup. Dilengkapi pemetaan spasial **WebGIS**, asisten cerdas **AI Helpdesk 24/7**, serta ekstraksi struk setoran Kas Daerah berbasis **AI Vision OCR**, MARS menutup celah kebocoran retribusi daerah dan mewujudkan tata kelola PAD yang 100% transparan, non-tunai (*Zero Cash Policy*), dan siap diaudit BPK.

---

### 1.2 Latar Belakang & Masalah yang Diselesaikan (*Problem Statement*)
Berdasarkan arsitektur bisnis dan fitur pengendalian yang diimplementasikan di dalam kode sistem MARS, terdapat **7 masalah struktural** pada pengelolaan manual yang dijawab langsung oleh aplikasi ini:

1. **Potensi Kebocoran PAD Akibat Selisih Durasi Parkir/Inap Pesawat (*Remain Over Night* / RON):**
   Jadwal penerbangan di Papua sangat dinamis akibat faktor cuaca maupun teknis. Jika tagihan diterbitkan di awal hanya berdasarkan estimasi permohonan, kelebihan malam menginap (*overstay*) rawan tidak tertagih. MARS menyelesaikannya dengan mengunci perhitungan tagihan hanggar/apron dan Mini Airport berbasis **log fisik pasca-*checkout*** serta aturan batas waktu **17:00 WIT** yang diverifikasi berlapis melalui **Laporan Tutup Hari** berfoto wajib.
2. **Birokrasi Perizinan & Kontrak Berbasis Berkas Fisik yang Lambat:**
   Pengajuan sewa hanggar, apron, ruang komersial terminal, maupun izin slot pendaratan perintis sebelumnya membutuhkan tatap muka dan map fisik berlapis. MARS mengubahnya menjadi alur digital berjenjang (*workflow stepper*) dengan generator draf surat permohonan otomatis, pratinjau PKS A4 standar pemerintah daerah, dan pengunggahan tanda tangan basah/digital secara daring.
3. **Keterbatasan Visibilitas Kapasitas Fisik Hanggar (`m²`) & Stand Airstrip Perintis:**
   Tanpa perhitungan dimensi pesawat secara matematis, alokasi hanggar rawan melebihi daya tampung atau menimbulkan bentrok jadwal (*double-booking*). MARS menghitung otomatis luas efektif tiap tipe pesawat (`luas_efektif_m2`) terhadap sisa kapasitas hanggar (`2.700 m²`) serta memantau keterisian `STAND 01` dan `STAND 02` di Mini Airport secara *real-time*.
4. **Penanganan Pendaratan Darurat (*Emergency / Medevac / Unscheduled*) yang Rawan Tidak Tertagih:**
   Pesawat non-mitra yang mendarat darurat membutuhkan penanganan cepat di lapangan tanpa birokrasi registrasi akun reguler, namun tetap wajib terikat payung hukum dan membayar retribusi. MARS menyediakan modul **PKS Pendaratan Darurat** dengan tanda tangan digital kanvas di tempat dan tautan pembayaran publik ber-token terenkripsi (`/pembayaran-darurat/[token]`) yang dikirim otomatis via email.
5. **Beban Rekonsiliasi Bukti Setor Kas Daerah oleh Bendahara:**
   Memeriksa ratusan resi transfer bank / Surat Tanda Setoran (STS) secara manual berisiko salah baca nominal atau nomor referensi. MARS menyematkan **OpenAI Vision (`gpt-4o-mini`)** yang mengekstrak nominal murni (mengabaikan biaya admin transfer), nama pengirim, nomor referensi, dan kesesuaian rekening Kasda Bank Papua secara otomatis.
6. **Lemahnya Penagihan Piutang Jatuh Tempo & Perhitungan Sanksi Administratif:**
   Tagihan yang melewati jatuh tempo sering terlambat ditindaklanjuti. MARS memiliki *background worker* (`node-cron`) harian yang otomatis menerbitkan eskalasi naskah dinas sesuai **Perbup Mimika No. 25/2024**: **Surat Pemberitahuan (H-7)**, **Surat Teguran (H+7)**, hingga **STRD (H+14)** disertai denda bunga **1% per bulan** (maksimal 24 bulan) dan pembatasan akses akun (*status `Restricted`*).
7. **Pengawasan Karcis Parkir Kendaraan Darat (*Manual Parking Phase 1*):**
   Distribusi buku karcis fisik kepada juru parkir rawan selisih nomor seri dan kebocoran setoran tunai. Modul logistik parkir MARS mengunci kontinuitas nomor seri buku karcis dan menghitung otomatis selisih uang fisik terhadap lembar terjual dengan indikator risiko standar audit BPK (`AMAN`, `WASPADA`, `KRITIKAL`).

---

### 1.3 Tujuan & Nilai Utama (*Value Proposition*)
- **Akurasi Penetapan Retribusi 100% Berbasis Regulasi:** Seluruh formula perhitungan tarif sewa ruangan (`m² × bulan`), hanggar/apron (`malam RON × tarif tipe pesawat`), denda keterlambatan, dan 4 komponen *tax* Mini Airport (*Landing, Pax/PJP2U, Airport Service, Parkir/RON*) dikunci secara terprogram mengikuti struktur kode rekening pendapatan daerah (`4.1.2.02.01` s/d `4.1.4.01.01`).
- **Pemisahan Wewenang Ketat (*Separation of Duties*):** Hak akses dipisahkan secara tegas antara **Kepala Dinas** (otoritas disposisi surat & pengesahan PKS Payung), **Admin UPBU/Divisi** (validasi teknis kapasitas aset & alokasi stand), **Petugas Lapangan** (pencatatan fisik *check-in/out* & foto bukti tutup hari), dan **Dinas Perhubungan** (otoritas tunggal penerbitan e-SKRD, koreksi/pembatalan tagihan, dan verifikasi pelunasan Kasda).
- **Kepatuhan *Zero Cash Policy* & Transparansi Publik:** Mendukung penuh pembayaran non-tunai langsung ke Rekening Kas Umum Daerah (Bank Papua), dilengkapi fitur **Cek e-SKRD Publik** tanpa login di halaman utama dan naskah dinas elektronik A4 ber-QR Code validasi.
- **Ekosistem Multi-Bandara (*Hub-and-Spoke Aviation Network*):** Satu basis data terpusat mampu mengelola bandara kelas utama (**UPBU Mozes Kilangin**) sekaligus jaringan lapangan terbang perintis pegunungan (**Ilaga, Enarotali, Bilogai**) dengan isolasi data per wilayah (`airport_id` & `mini_airport_id`).

---

### 1.4 Target Pengguna & Hak Akses (*User Roles & Permissions*)
Sistem MARS mengimplementasikan **11 Role Pengguna Resmi** yang dikendalikan berlapis melalui `authMiddleware.js` + `adminScope.js` di sisi backend serta `routeGuard.ts` + `LayoutWrapper.tsx` di sisi frontend:

| No | Kode Role DB | Nama Peran | Cakupan Wilayah / Scope (`adminScope.js`) | Rute Dashboard Utama | Tanggung Jawab & Hak Akses Inti |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `superadmin` | **Super Administrator** | `GLOBAL` (Lintas Bandara) | `/superadmin/users` | Kontrol penuh seluruh modul sistem; satu-satunya role yang berhak mengelola CRUD akun pengguna internal & penugasan bandara (`/api/users`). |
| 2 | `kepala dinas` | **Kepala Dinas (Eksekutif)** | `GLOBAL` (Lintas Bandara) | `/eksekutif` | Memantau realisasi PAD terhadap target APBD (Rp 15 Miliar), disposisi persetujuan Surat Permohonan tahap awal, dan pengesahan akhir PKS Payung bertanda tangan basah. |
| 3 | `dinas` | **Dinas Perhubungan (Regulator & Bendahara)** | `GLOBAL` (Lintas Bandara) | `/dinas` | Otoritas penetapan & penerbitan **e-SKRD** (Ruangan, Hanggar Checkout/Periodik, Mini Airport, Overstay, Denda), verifikasi/penolakan bukti bayar Kasda (dibantu AI OCR), pembatalan/revisi SKRD (`SKRD-KOR`), penerbitan & pengiriman email **SP/Teguran/STRD**, pembuatan **PKS Darurat**, dan ekspor Laporan Realisasi PAD. |
| 4 | `admin` | **Admin Bandara Mozes Kilangin (Umum)** | `ALL_MOZES` (`TIM`) | `/admin` | Mengelola seluruh divisi operasional Bandara Mozes Kilangin: CRUD aset & zona, master tarif, WebGIS (`/admin/dashboard`), review teknis permohonan & perpanjangan/relokasi aset, administrasi kontrak, monitoring SKRD, dan logistik buku karcis parkir. |
| 5 | `admin_hanggar` | **Admin Divisi Sewa Hanggar** | `HANGGAR` (`TIM`) | `/admin` | Sub-role Admin khusus divisi Hanggar: mengelola aset hanggar, memvalidasi permohonan & perpanjangan sewa hanggar (dengan bar proyeksi `m²`), serta memantau kontrak & SKRD hanggar. |
| 6 | `admin_apron` | **Admin Divisi Sewa Apron** | `APRON` (`TIM`) | `/admin` | Sub-role Admin khusus divisi Apron: mengelola fasilitas apron, memvalidasi permohonan penempatan pesawat di apron, serta memantau kontrak & SKRD apron. |
| 7 | `admin_ruangan` | **Admin Divisi Sewa Ruangan** | `RUANGAN` (`TIM`) | `/admin` | Sub-role Admin khusus komersial terminal: mengelola ruang kantor, konter, gudang, dan lahan komersial terminal beserta draf PKS Sewa Baru & pemantauan SKRD ruangan. |
| 8 | `admin_mini_airport` | **Admin Mini Airport** | `MINI` (Terikat `mini_airport_id`) | `/admin` (`MiniAirportDashboardView`) | Mengelola operasional perizinan pendaratan perintis di airstrip penugasan (`ILA`/`EWI`/`UGU`), mengalokasikan `STAND 01` / `STAND 02`, memantau pajak kebandarudaraan (`master_taxes`), kontrak payung wilayah, dan tagihan Mini Airport. |
| 9 | `petugas` | **Petugas Lapangan Mozes Kilangin** | Bandara Utama (`TIM`) | `/petugas` | Memverifikasi jadwal kedatangan pesawat & menerbitkan *E-Gate Pass* ber-QR Code (via Email & WhatsApp), mencatat *Check-In* & *Check-Out* fisik armada (reguler & darurat), serta mengirim **Laporan Tutup Hari** berfoto wajib setiap malam. |
| 10 | `petugas_mini_airport` | **Petugas Lapangan Mini Airport** | Airstrip (`mini_airport_id`) | `/petugas/mini-airport` | Mencatat realisasi pendaratan pesawat perintis berdasarkan slot berizin, memvalidasi jumlah penumpang (PAX), memantau keterisian `STAND 01`/`02`, mencatat *Check-Out* lepas landas (aturan 17:00 WIT), dan mencetak Rekap Harian Airstrip. |
| 11 | `tenant` | **Mitra Penyewa / Maskapai** | Data Milik Perusahaan (`tenant_id`) | `/tenant` *(atau `/tenant/profil` saat `Pending`)* | Mengelola profil & dokumen legalitas (NIB, NPWP, Akta, AOC), mendaftarkan armada pesawat (`PK-...`), mengajukan sewa Mozes & izin slot Mini Airport, mengunggah PKS bertanda tangan basah, menjadwalkan masuk hanggar, mengunggah bukti setor e-SKRD, dan mengunduh **e-SKRD / e-SSRD / STRD**. |

#### Matriks Hak Akses Lintas Modul Utama
| Modul / Kapabilitas Sistem | `superadmin` | `kepala dinas` | `dinas` | `admin` | `admin_hanggar` / `apron` / `ruangan` | `admin_mini_airport` | `petugas` | `petugas_mini_airport` | `tenant` |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Manajemen Akun Sistem (`/users`) | **CRUD** | - | - | - | - | - | - | - | - |
| Verifikasi Legalitas Mitra (`/tenants`) | **Approve** | View/Approve | View/Approve | View/Approve | View | View | View | View | Upload Milik Sendiri |
| Master Aset, Zona & Tarif Mozes | **CRUD** | View | View | **CRUD** | **CRUD Sesuai Scope** | View Tax | View | - | View Katalog |
| Disposisi Surat Permohonan (Tahap 1) | **Approve** | **Approve Utama** | **Approve** | **Approve** | **Approve Scope** | **Approve Airstrip** | - | - | Ajukan & Upload Surat |
| Pengesahan Akhir PKS Payung & Kontrak | **Approve** | **Approve Utama** | **Approve** | **Approve** | **Approve Scope** | **Approve Airstrip** | - | - | TTD Kanvas / Upload Scan |
| Verifikasi Jadwal & Terbit *E-Gate Pass* | Monitor | - | Monitor | Monitor | - | - | **Eksekusi** | - | Ajukan Jadwal |
| Log Fisik *Check-In/Out* & Tutup Hari Mozes | **Akses** | View Tutup Hari | View | **Akses** | - | - | **Eksekusi Utama** | - | - |
| Realisasi Pendaratan & PAX Mini Airport | **Akses** | View | View | **Akses** | - | Monitor | - | **Eksekusi Utama** | - |
| Penerbitan, Pembatalan & Koreksi **e-SKRD** | **Eksekusi** | **Eksekusi** | **Otoritas Utama** | Monitor | Monitor Scope | Monitor Airstrip | - | - | Lihat & Unduh PDF |
| Upload Bukti Bayar & Verifikasi Kasda (OCR) | **Verifikasi** | **Verifikasi** | **Verifikasi Utama** | **Verifikasi** | **Verifikasi Scope** | **Verifikasi Airstrip** | - | - | **Upload Bukti Setor** |
| Penerbitan & Kirim Email SP / Teguran / STRD | **Eksekusi** | - | **Otoritas Utama** | Monitor/Trigger | Monitor Scope | Monitor Airstrip | - | - | Lihat & Unduh PDF |
| Logistik Karcis Parkir & Rekonsiliasi BPK | **CRUD/Settle** | View* | View* | **CRUD/Settle** | **CRUD/Settle** | - | - | - | - |

---

## BAGIAN 2: FITUR UTAMA & ALUR PENGGUNAAN

### 2.1 Peta Modul & Halaman Aplikasi (*End-to-End Route Inventory — 75 Rute Halaman*)
Seluruh antarmuka pengguna dibangun menggunakan Next.js App Router (`mars-fe/src/app/`) yang terbagi ke dalam **7 kelompok portal** berikut:

#### A. Portal Publik, Autentikasi & Dokumen Cetak Mandiri (7 Rute)
1. `/` — **Beranda Resmi MARS:** *Hero video carousel*, showcase 3D 6 modul inti, fitur **Cek Tagihan e-SKRD Publik** (`BillCheckSection`), edukasi *Zero Cash Policy* Bank Papua & QRIS, berita kedinasan, dan *Floating AI Assistant* **"M Naufal"** ber-verifikasi OTP email.
2. `/login` — **Portal Login Multi-Role:** Autentikasi JWT dengan latar video operasional bandara (`/videos/video_login.mp4`) dan pengarahan rute otomatis sesuai role serta status verifikasi mitra.
3. `/register` — **Registrasi Mitra 2 Langkah:** Pengisian identitas perusahaan (`Maskapai` / `Umum`) diikuti verifikasi 6-digit OTP Gmail sebelum pembuatan akun transaksional.
4. `/pembayaran-darurat/[token]` — **Portal Pembayaran Publik Pendaratan Darurat:** Halaman khusus tanpa login berbasis token kriptografi 48 karakter heksadesimal untuk melihat rincian e-SKRD darurat dan mengunggah bukti transfer Kasda Bank Papua.
5. `/cetak/permohonan/[id]` — **Halaman Cetak A4 Surat Persetujuan Penggunaan Aset:** Dokumen cetak mandiri ber-kop resmi Dishub Kabupaten Mimika.
6. `/cetak/tiket-izin/[id]` — **Halaman Publik *E-Gate Pass* / Surat Izin Masuk Hanggar:** Dokumen tiket izin masuk *airside* ber-QR Code (mendukung parameter `?download=1` untuk unduh PDF otomatis dari tautan WhatsApp/Email).
7. `/rekonsiliasi` — **Pratinjau UI Rekonsiliasi BPK** *(halaman prototipe statis antarmuka pencocokan mutasi)*.

#### B. Portal SuperAdmin (2 Rute)
8. `/superadmin` — **Command Center SuperAdmin:** Ringkasan distribusi 11 role akun, jumlah mitra menunggu verifikasi, dan aktivitas pembuatan akun internal.
9. `/superadmin/users` — **Manajemen Pengguna & Penugasan Bandara:** CRUD akun sistem, reset kata sandi, dan pengikatan staf ke Bandara Utama (`TIM`) atau salah satu Mini Airport (`ILA`/`EWI`/`UGU`).

#### C. Portal Eksekutif / Kepala Dinas (5 Rute)
10. `/eksekutif` — **Dashboard Eksekutif PAD & Aset:** Capaian realisasi PAD terhadap target Rp 15 Miliar, rasio keterisian fasilitas, piutang daerah, dan antrean berkas disposisi Kadis.
11. `/eksekutif/permohonan` — **Daftar Antrean Disposisi Surat Permohonan:** Daftar surat pengajuan sewa Mozes & Mini Airport yang membutuhkan persetujuan prinsip Kepala Dinas.
12. `/eksekutif/permohonan/[id]` — **Meja Disposisi Surat Permohonan:** Pratinjau PDF surat resmi mitra secara langsung (`<iframe>`) untuk disetujui (`Surat Disetujui` / terbit draf PKS Payung) atau ditolak.
13. `/eksekutif/kontrak` — **Daftar Pengesahan Kontrak (PKS):** Antrean PKS Payung dan PKS Sewa yang telah ditandatangani basah oleh mitra.
14. `/eksekutif/kontrak/[id]` — **Pengesahan Akhir PKS oleh Kepala Dinas:** Pemeriksaan dokumen scan bermeterai berdampingan dengan naskah A4 `ContractPDFViewer` untuk mengaktifkan kontrak.

#### D. Portal Regulator & Bendahara Dinas Perhubungan (10 Rute)
15. `/dinas` — **Dashboard Kinerja & Pelayanan PAD Dinas:** KPI realisasi pendapatan, piutang macet teratas, permohonan terbaru, dan rincian komposisi PAD per jenis layanan.
16. `/dinas/verifikasi` — **Pengawasan Verifikasi Legalitas Mitra:** Pemeriksaan kelengkapan NIB, NPWP, Akta Pendirian, dan SIUAU/AOC maskapai.
17. `/dinas/permohonan` — **Daftar Permohonan Lintas Wilayah:** Monitoring pengajuan sewa Bandara Mozes Kilangin dan seluruh Mini Airport.
18. `/dinas/permohonan/review/[id]` — **Review Teknis & Validasi Permohonan Dinas:** Pemeriksaan profil mitra, proyeksi kapasitas hanggar (`m²`), atau ketersediaan stand airstrip.
19. `/dinas/kontrak` — **Registri Kontrak & PKS Dinas:** Pengelolaan kontrak Payung, Sewa Ruangan, dan pembuatan cepat PKS Darurat.
20. `/dinas/kontrak/darurat` — **Halaman Pembuatan PKS Pendaratan Darurat:** Input cepat operator insidentil dengan kanvas tanda tangan digital PIC langsung di layar (`SignatureCanvas`) dan cetak A4 2 halaman `SuratPKSDarurat`.
21. `/dinas/kontrak/[id]` — **Detail & Ekspor PDF Naskah PKS Sewa:** Pratinjau A4 `SuratPKS` dan pembaruan status kontrak.
22. `/dinas/tagihan` — **Pusat Penerbitan e-SKRD & Verifikasi Kasda (Otoritas Utama):** Mencakup tab semua SKRD, tab **Unbilled Hanggar** (penerbitan SKRD satuan pasca-*checkout* maupun konsolidasi periodik massal), tab **Unbilled Mini Airport**, verifikasi bukti bayar ber-asisten **AI Vision OCR**, pembatalan/revisi SKRD (`SKRD-KOR`), penetapan SKRD Denda, serta pratinjau A4 **e-SKRD** dan **e-SSRD**.
23. `/dinas/peringatan` — **Manajemen Penagihan Piutang (SP, Teguran, STRD):** Deteksi kandidat penunggak, penerbitan surat penagihan resmi, serta konversi otomatis dokumen A4 menjadi lampiran PDF base64 yang dikirim ke email mitra.
24. `/dinas/laporan` — **Laporan Realisasi Penerimaan Retribusi Daerah:** Filter periode & kode rekening dengan ekspor **CSV** dan **PDF A4 Resmi** siap cetak.

#### E. Portal Admin UPBU Mozes Kilangin & Admin Mini Airport (24 Rute)
25. `/admin` — **Dashboard Operasional Adaptif:** Menampilkan *Executive Asset Map & KPI Mozes Kilangin* untuk Admin UPBU/Divisi, atau beralih otomatis ke `MiniAirportDashboardView` (keterisian Stand 01/02, PAX, & realisasi tax) untuk `admin_mini_airport`.
26. `/admin/dashboard` — **WebGIS Command Center Layar Penuh:** Peta interaktif OpenStreetMap (`react-leaflet`) berpusat di koordinat Bandara Mozes Kilangin (`-4.529, 136.886`) dengan indikator warna status aset real-time dan panel geser bertingkat (*cascading panels*).
27. `/admin/verifikasi` — **Meja Verifikasi Mitra Baru:** Pemeriksaan kelengkapan berkas hukum perusahaan dan persetujuan/penolakan beserta alasan wajib.
28. `/admin/penyewa` — **Direktori Mitra Terdaftar:** Daftar seluruh penyewa beserta status kepatuhan dan jumlah kontrak aktif.
29. `/admin/penyewa/[id]` — **Profil Risiko & Detail Mitra:** Menampilkan *Risk Profile* otomatis (`Current`, `Warning`, `Delinquent`), umur piutang, kelengkapan 5 dokumen legalitas, dan rekening bank.
30. `/admin/aset` — **Inventaris Master Aset Bandara:** Daftar fasilitas Hanggar, Apron, Ruangan, dan Lahan sesuai *scope* divisi admin.
31. `/admin/aset/tambah` — **Form Tambah Aset Baru:** Input spesifikasi teknis dinamis (dimensi pintu hanggar vs tipe ruangan terminal/AC), tarif acuan, foto, dan koordinat GIS.
32. `/admin/aset/edit/[id]` — **Form Edit Aset & Status Ketersediaan:** Pembaruan atribut aset (`Available`, `Occupied`, `Maintenance`).
33. `/admin/tarif` — **Manajemen Master Tarif (Mozes) & Master Tax (Mini Airport):** CRUD tarif sewa Perda/Perbup serta tabel referensi 5 kategori pajak Mini Airport.
34. `/admin/tarif/tambah` — **Form Tambah Master Tarif Baru.**
35. `/admin/tarif/edit/[id]` — **Form Edit Master Tarif.**
36. `/admin/hitung-tarif` — **Simulator Kalkulator Tarif Retribusi:** Simulasi interaktif perhitungan biaya hanggar/apron dan sewa ruangan berdasarkan parameter Perbup Mimika No. 25/2024.
37. `/admin/permohonan` — **Antrean Permohonan & Pengajuan Perpanjangan Sewa:** Dilengkapi modal review perpanjangan sewa dan fitur **Relokasi Aset/Hanggar** apabila fasilitas lama penuh.
38. `/admin/permohonan/review/[id]` — **Validasi Teknis Kapasitas & Alokasi Stand:** Dilengkapi bar proyeksi kapasitas hanggar (`m²` sebelum vs sesudah persetujuan) untuk Mozes, atau pemilih interaktif `STAND 01` / `STAND 02` untuk Mini Airport.
39. `/admin/kontrak` — **Administrasi Kontrak & Verifikasi Scan TTD Basah.**
40. `/admin/kontrak/[id]` — **Detail Kontrak & Unduh PDF PKS.**
41. `/admin/tagihan` — **Monitoring Tagihan e-SKRD & Antrean Unbilled** *(mode baca/monitoring sesuai pemisahan wewenang dengan Dinas)*.
42. `/admin/tagihan-overstay` — **Penagihan Sanksi Overstay Pesawat:** Daftar pesawat yang melewati tanggal akhir kontrak untuk diterbitkan `SKRD-OVS`.
43. `/admin/peringatan` — **Monitoring Surat Peringatan & Tunggakan Mitra.**
44. `/admin/laporan` — **Laporan Realisasi Retribusi Bandara** *(ekspor PDF A4 & CSV)*.
45. `/admin/pembayaran` — **Terminal Kasir Loket POS:** Antarmuka pencatatan pelunasan dan cetak kwitansi fisik terhubung ke `invoiceService`.
46. `/admin/pemakaian` — **Monitor Log Operasional Pemakaian Hanggar & Apron.**
47–50. `/admin/keuangan`, `/admin/piutang`, `/admin/rekonsiliasi`, `/admin/parkir` — **Halaman Prototipe Analitik Visual** *(antarmuka pratinjau analitik keuangan, umur piutang, mutasi bank, dan gerbang parkir pintar)*.

#### F. Portal Petugas Lapangan — Mozes Kilangin & Mini Airport (9 Rute)
51. `/petugas` — **Dashboard Operasional Lapangan Mozes:** Ringkasan pesawat parkir aktif, jadwal kedatangan hari ini, daftar tugas (*to-do*), dan indikator status Laporan Tutup Hari.
52. `/petugas/verifikasi-jadwal` — **Verifikasi Jadwal Masuk & Pengiriman *E-Gate Pass*:** Menyetujui rencana kedatangan, me-render otomatis PDF **Surat Izin Masuk Hanggar** ber-QR Code untuk dikirim via Email resmi maupun tautan langsung **WhatsApp (`wa.me`)**.
53. `/petugas/log-operasional` — **Konsol *Check-In* & *Check-Out* Udara Harian:** Konfirmasi pendaratan dari jadwal berizin, *check-in* darurat di lapangan, dan pencatatan *check-out* keberangkatan.
54. `/petugas/pendaratan-darurat` — **Konsol Lapangan Pendaratan Darurat:** *Check-in* armada fisik terhadap PKS Darurat aktif dengan bar kapasitas Apron/Hanggar *real-time* dan foto bukti kamera wajib (`capture="environment"`).
55. `/petugas/tutup-hari` — **Formulir Laporan Tutup Hari (*Daily Overnight Roster*):** Verifikasi malam seluruh pesawat yang menginap di hanggar/apron dengan kewajiban mengunggah foto bukti fisik terbaru per pesawat (anti-manipulasi) serta dukungan input pesawat *ad-hoc*.
56. `/petugas/riwayat` — **Arsip Laporan Tutup Hari & Riwayat Pesawat Check-Out.**
57. `/petugas/mini-airport` — **Konsol Realisasi Pendaratan & Check-Out Mini Airport:** Pencatatan jam mendarat, jumlah penumpang (PAX), keterisian visual `STAND 01` & `STAND 02`, dan simulator otomatis 4 komponen pajak kebandarudaraan dengan *cut-off* inap **17:00 WIT**.
58. `/petugas/mini-airport/rencana-masuk` — **Daftar Slot Berizin Rencana Masuk Pesawat Perintis** *(1-klik tombol "Realisasikan")*.
59. `/petugas/mini-airport/rekap-harian` — **Rekap Pergerakan Harian Mini Airport & Lembar Cetak Resmi** *(siap cetak dengan blok tanda tangan petugas & pengawas)*.

#### G. Portal Mitra Penyewa / Tenant (18 Rute)
60. `/tenant` — **Dashboard Eksekutif Mitra:** Banner identitas terverifikasi, peringatan kontrak H-7 / surat teguran aktif, 4 kartu skor KPI, dan tab responsif tagihan/permohonan/jadwal.
61. `/tenant/profil` — **Manajemen Profil & Unggah Dokumen Legalitas Wajib:** Dilengkapi *guided spotlight tutorial* otomatis bagi mitra baru untuk melengkapi NIB, NPWP, Akta, dan AOC.
62. `/tenant/pesawat` — **Manajemen Armada Pesawat (`PK-...`):** Registrasi unit pesawat beserta MTOW, kapasitas kursi, foto, dan dukungan input tipe pesawat kustom (`luas_efektif_m2`).
63. `/tenant/permohonan` — **Daftar Permohonan Sewa Mozes & Pengajuan Perpanjangan.**
64. `/tenant/permohonan/buat` — **Wizard Pengajuan Sewa Baru & Generator Draf Surat Resmi PDF.**
65. `/tenant/permohonan/[id]` — **Router Tahapan Permohonan Sewa Multi-Langkah (Step 1 s/d Step 6):** Memandu mitra melewati verifikasi surat Kadis, penandatanganan PKS Payung, pemilihan aset/armada (atau filter ruangan 3 tingkat), penandatanganan PKS Sewa, hingga kontrak aktif.
66. `/tenant/mini-airport` — **Hub Cakupan Wilayah PKS Payung & Permohonan Mini Airport** (`ILA`, `EWI`, `UGU`).
67. `/tenant/mini-airport/buat` — **Pengajuan Izin Operasional Mini Airport & Unduh Draf Surat.**
68. `/tenant/mini-airport/[id]` — **Alur 5 Langkah Izin Pendaratan Perintis & Unduh *Landing Slot Clearance Slip* Ber-QR.**
69. `/tenant/jadwal-hanggar` — **Penjadwalan Kedatangan Armada ke Hanggar/Apron Mozes** *(dengan penguncian pintar pesawat yang sedang aktif parkir)*.
70. `/tenant/kontrak` — **Pengalihan Otomatis ke `/tenant/kontrak-sewa`.**
71. `/tenant/kontrak-payung` — **Pusat Dokumen PKS Payung Multi-Bandara & Upload TTD Basah.**
72. `/tenant/kontrak-sewa` — **Daftar PKS Sewa Ruangan/Lahan, Upload Scan Bermeterai & Perpanjangan.**
73. `/tenant/kontrak/[id]` — **Detail Kontrak, Tanda Tangan Kanvas Digital & Unduh PDF PKS.**
74. `/tenant/tagihan` — **Pusat Tagihan e-SKRD, Unggah Bukti Setor STS, Unduh e-SSRD & Naskah Peringatan** *(dilengkapi mode simulasi tutorial interaktif apabila tagihan masih kosong)*.
75. `/tenant/pembayaran` — **Riwayat Pelunasan Retribusi & Cetak Kwitansi/SKRD.**
76. `/tenant/peringatan` — **Kotak Masuk Naskah Dinas Penagihan (Pemberitahuan, Teguran, STRD).**

---

### 2.2 Penjelasan Detail Setiap Fitur Inti, Input/Output & Aturan Bisnis

#### 1. Modul Registrasi Mitra, OTP & Verifikasi Kepatuhan Hukum
- **Fungsi:** Menjamin setiap badan usaha/maskapai yang mengakses fasilitas bandara memiliki identitas email valid dan dokumen legalitas sah.
- **Input Pengguna:** Data registrasi (`username`, `email`, `password`, `nama_perusahaan`, `jenis_tenant`, `pic`, `nomor_telepon`, `nib`, `npwp`, `alamat`), 6 digit kode OTP email, serta unggahan berkas PDF/JPG maks. 5MB (`akta`, `nib`, `npwp`, `izin_usaha`, dan khusus `Maskapai` wajib `aoc`/`izin_operasional`).
- **Output Sistem:** Akun `users` (`role: 'tenant'`) + profil `tenants`, kode unik mitra `T-YYYY-XXXX` saat disetujui, serta *Risk Profile* otomatis (`Current`, `Warning`, `Delinquent`).
- **Validasi & Aturan Bisnis:**
  - Kode OTP disimpan pada tabel `otps` dengan kedaluwarsa ketat **5 menit** dan dibatasi `express-rate-limit` (maks. 5 permintaan / 5 menit / IP).
  - Selama `status_verifikasi === 'Pending'`, `routeGuard.ts` mengunci navigasi mitra hanya ke `/tenant/profil`.
  - **Re-verifikasi Otomatis:** Apabila mitra yang sudah `Verified` mengubah nomor `nib` atau `npwp` pada profilnya, `tenantService.updateProfile` otomatis mengembalikan `status_verifikasi` ke `'Pending'` demi mencegah pemalsuan identitas hukum.

#### 2. Modul Permohonan Sewa Multi-Jalur & Pengelolaan PKS (Payung, Sewa Baru, Perpanjangan, Relokasi)
- **Fungsi:** Mengakomodasi tiga skema perikatan hukum berbeda sesuai karakteristik objek retribusi: **(a) Sewa Hanggar/Apron Mozes** (berbasis PKS Payung tahunan + pemakaian riil armada), **(b) Sewa Ruangan/Lahan Terminal** (berbasis PKS Sewa tetap bulanan/tahunan), dan **(c) Izin Operasional Mini Airport** (berbasis PKS Payung per-bandara perintis + alokasi slot pendaratan).
- **Input Pengguna:** Surat permohonan resmi PDF (dapat di-generate otomatis dari template sistem), pilihan aset/armada/stand, durasi sewa, serta scan PDF PKS bermeterai & bertanda tangan basah.
- **Output Sistem:** Nomor tiket `REQ/MARS/YYYY/MM/XXXX`, dokumen multi-halaman A4 `PKS Payung` (dilampiri tabel tarif/tax resmi) atau `PKS Sewa Ruangan`, status kontrak `'Aktif'`, dan khusus Sewa Ruangan langsung menerbitkan **e-SKRD Di Muka (*Upfront*)**.
- **Validasi & Otomasi Bisnis:**
  - **Deteksi Kontrak Payung Cerdas:** Saat mitra mengajukan sewa hanggar atau slot Mini Airport, `rentalService` memeriksa apakah mitra sudah memiliki `PKS Payung` aktif untuk bandara tujuan (`TIM` vs `ILA`/`EWI`/`UGU`). Jika sudah aktif, tahapan tanda tangan PKS Payung dilewati otomatis!
  - **Kalkulasi Kapasitas Efektif Hanggar (`m²`):** Sistem menjumlahkan `aircraft_types.luas_efektif_m2` seluruh pesawat yang dipilih (mis. ATR `650 m²`, Caravan `220 m²`) dan memblokir persetujuan apabila melampaui sisa luas hanggar (`totalArea - usedArea`).
  - **Pencegahan Konflik Armada & Kursi Penumpang:** Pesawat yang masih terikat pada pengajuan aktif lain tidak dapat dipilih ganda; di Mini Airport, jumlah penumpang otomatis dibatasi maksimal sesuai `aircraft.capacity`.
  - **Perpanjangan & Relokasi Fasilitas:** Saat meninjau perpanjangan sewa (`reviewExtension`), sistem mengecek bentrok jadwal di periode baru dan mengizinkan Admin merelokasi mitra/armada ke hanggar atau ruangan pengganti sambil mencatat jejak audit relokasi (`specific_needs.relocations`).

#### 3. Modul Penjadwalan Hanggar, *E-Gate Pass* Ber-QR & Log Operasional Udara
- **Fungsi:** Mengamankan akses fisik area udara (*airside*), menerbitkan izin masuk ber-QR Code, dan merekam waktu riil pemakaian fasilitas sebagai dasar penagihan.
- **Input Pengguna:** Pengajuan jadwal masuk oleh mitra (`registration_number`, `estimated_arrival`, `flight_plan_doc`), verifikasi petugas lapangan + dokumen `permit_pdf`, serta pencatatan *Check-In* (jam masuk + foto bukti) dan *Check-Out* (jam keluar).
- **Output Sistem:** Nomor jadwal `SCH/YYYY/MM/XXXX`, pengiriman email resmi *Boarding Pass / Surat Izin Masuk Hanggar* ber-QR Code + tautan kirim cepat WhatsApp, rekaman `operational_logs` berstatus `'Unbilled'`, dan sinkronisasi status jadwal ke `'Checked-Out'`.
- **Aturan Bisnis Krusial:**
  - **Aturan *Cut-Off* Menginap 17:00 WIT (`billingService.js` & `miniAirportLogService.js`):** Pesawat dinyatakan menginap (**RON / `is_overnight = true`**) apabila melintasi pergantian tanggal kalender ATAU masih berada di fasilitas/baru *check-out* pada atau setelah pukul **17:00 WIT**.
  - **Deteksi *Overstay* Otomatis:** Saat *check-out*, apabila `exit_time` melewati `end_date` masa sewa kontrak/permohonan, sistem otomatis menandai `is_overstay = true` dan menghitung `overstay_days` untuk penagihan denda `SKRD-OVS`.

#### 4. Modul Pendaratan Darurat (*Emergency Landing*) & Pembayaran Publik Ber-Token
- **Fungsi:** Menangani pendaratan tidak terjadwal (cuaca buruk, masalah teknis, *medevac*) oleh operator yang belum memiliki akun mitra tanpa menghambat keselamatan penerbangan namun tetap mengamankan hak retribusi daerah.
- **Input Pengguna:** Nama operator/maskapai, registrasi pesawat, lokasi parkir (`Apron`/`Hanggar`), alasan darurat, identitas PIC, tanda tangan digital langsung di kanvas layar (`SignatureCanvas`), serta foto fisik armada saat *check-in* lapangan.
- **Output Sistem:** Pembuatan otomatis profil mitra sementara (`TNT-EMG-XXX`), kontrak aktif `PKS-EMG/YYYY/MM/XXX`, pencatatan log lapangan, penerbitan `SKRD-EMG` pasca-*checkout* dengan **48-karakter token kriptografi**, serta pengiriman email berisi tautan langsung `/pembayaran-darurat/[token]`.

#### 5. Modul Laporan Tutup Hari (*Daily Overnight Report*) Anti-Manipulasi
- **Fungsi:** Melakukan audit fisik harian setiap penutupan jam operasional bandara untuk membuktikan pesawat mana saja yang benar-benar menginap di hanggar/apron.
- **Input Pengguna:** Daftar ceklis pesawat aktif (`draft-today`), **foto bukti fisik baru yang wajib diambil setiap hari untuk masing-masing pesawat**, serta penambahan pesawat *ad-hoc* manual apabila ditemukan pesawat parkir di luar jadwal.
- **Output Sistem:** Rekaman `daily_overnight_reports` dan `daily_overnight_items` yang digunakan langsung oleh modul tagihan Dinas untuk memverifikasi jumlah malam menginap tervalidasi (*verified overnight count*) saat menerbitkan e-SKRD.

#### 6. Modul Operasional & Pajak 4-Komponen Mini Airport (Bandara Perintis)
- **Fungsi:** Mengelola pendaratan pesawat perintis di lapangan terbang pedalaman (`Ilaga`, `Enarotali`, `Bilogai`) yang memiliki kapasitas parkir terbatas (`STAND 01` dan `STAND 02`).
- **Input Pengguna:** Pencatatan jam mendarat (*touchdown*), jumlah penumpang riil (PAX), foto bukti, dan jam lepas landas (*takeoff*).
- **Output Sistem & Formula 4 Komponen Pajak (`miniAirportBillingService.js`):**
  Setiap satu siklus pendaratan hingga *checkout* dihitung secara presisi dari tabel `master_taxes`:
  1. **Tax Pendaratan (*Landing Fee*):** Berdasarkan bobot/tipe pesawat (`aircraft_type_id` atau klasifikasi Heli / Light / Medium / Heavy).
  2. **Tax Pelayanan Penumpang (*PJP2U*):** `Tarif Penumpang × Jumlah PAX Aktual`.
  3. **Tax Airport (*Jasa Kebandarudaraan*):** 1 unit tetap per kedatangan.
  4. **Tax Parkir Transit ATAU Tax Menginap (RON):** Bersifat *mutually exclusive* — jika pesawat lepas landas sebelum 17:00 WIT di hari yang sama dikenakan **Tax Parkir**, sedangkan jika melewati 17:00 WIT atau menginap lintas hari dikenakan **Tax Nginap × Jumlah Malam**.

#### 7. Modul Penetapan e-SKRD, Cicilan, AI Vision OCR, Koreksi & e-SSRD
- **Fungsi:** Mesin utama tata kelola pendapatan daerah di bawah otoritas Dinas Perhubungan untuk menerbitkan tagihan resmi, memvalidasi setoran Kasda Bank Papua, dan menerbitkan tanda bukti lunas resmi (**e-SSRD**).
- **Skema Penomoran & Jenis e-SKRD:**
  - `SKRD/YYYY/MM/XXX` — Sewa Ruangan/Lahan (*upfront* jatuh tempo 30 hari atau seri bulanan `Scheduled`).
  - `SKRD-HGR/YYYY/MM/XXX` — Sewa Hanggar/Apron Mozes (Opsi A satuan pasca-*checkout* atau Opsi B konsolidasi periodik banyak penerbangan).
  - `SKRD-EMG/YYYY/MM/XXX` — Pendaratan Darurat ber-token pembayaran publik.
  - `SKRD-MAP/YYYY/MM/XXX` — Retribusi 4-komponen Mini Airport pasca-*checkout*.
  - `SKRD-OVS/YYYY/MM/XXX` — Sanksi kelebihan hari sewa (*Overstay*).
  - `SKRD-DND/YYYY/MM/XXX` — Tagihan bunga denda keterlambatan (kode rekening `4.1.4.01.01`).
  - `SKRD-KOR/YYYY/MM/XXX` — Dokumen koreksi pengganti SKRD yang dibatalkan (*reissue* dengan jejak audit).
- **Otomasi AI Vision OCR & Pembayaran Bertahap (*Partial/Installment*):**
  - Begitu mitra mengunggah foto struk transfer/STS, `aiVisionService.js` mengirim gambar beresolusi tinggi ke **OpenAI `gpt-4o-mini`** dengan instruksi akuntansi perbankan Indonesia untuk mendeteksi nominal pokok (mengabaikan biaya BI-Fast Rp 2.500 / transfer Rp 6.500), pengirim, referensi transaksi, dan kecocokan nomor rekening Kasda Bank Papua (`100-01-02-00045-8`), lalu menyimpannya ke `invoice_payments.ocr_data`.
  - Mendukung pelunasan bertahap (`Partially Paid` → `Paid`): status akun mitra tetap terkunci (`Restricted`) apabila pembayaran baru sebagian, dan otomatis pulih ke `Current` serta menerbitkan naskah **e-SSRD** (Lampiran III Perbup Mimika No. 25/2024) begitu lunas 100%.

#### 8. Modul Pengawasan Piutang Otomatis (SP, Teguran, STRD) & Logistik Parkir Fase 1
- **Eskalasi Piutang Otomatis (`contractMonitor.js` & `penaltyCron.js`):**
  - **H-7 sebelum jatuh tempo:** Terbit `Surat Pemberitahuan` pengingat jatuh tempo.
  - **H+7 setelah jatuh tempo:** Terbit `Surat Teguran` resmi.
  - **H+14 / >=30 hari menunggak:** Terbit **STRD (*Surat Tagihan Retribusi Daerah*)**, status tagihan berubah menjadi `Overdue`, dikenakan bunga denda **1% per bulan** (maksimal 24 bulan), dan status pembayaran mitra dikunci menjadi `Restricted`.
  - Staf Dinas dapat mengirim naskah A4 PDF resmi tersebut langsung ke email mitra satu klik (`POST /api/warnings/:id/send-email`).
- **Logistik Karcis Parkir Manual Fase 1 (`parkingService.js`):**
  - Mengelola stok buku karcis (`Roda 2`, `Roda 4`, `VIP`, `Inap`), mengunci *atomic concurrency* (`status: 'STOK'` → `'ACTIVE'`) saat diserahkan ke juru parkir, menghitung otomatis `sold_qty` dan `expected_amount` berdasarkan nomor seri karcis sisa terkecil yang dikembalikan, mewajibkan berita acara catatan jika setor kurang, dan menghasilkan laporan risiko kebocoran standar BPK.

---

### 2.3 Alur Kerja Utama (*End-to-End User Flow*)

#### A. Alur End-to-End Sewa Hanggar/Apron & Mini Airport (Pasca-Checkout Billing)
1. **Registrasi & Verifikasi Mitra:** Calon mitra mendaftar dengan verifikasi OTP Gmail → mengunggah NIB, NPWP, Akta, dan AOC → Admin/SuperAdmin memverifikasi akun (`Verified`, terbit ID `T-YYYY-XXXX`).
2. **Pengajuan & Pengesahan PKS Payung:** Mitra mengunggah surat permohonan resmi → Kepala Dinas menyetujui surat → sistem men-generate draf `PKS Payung` (jika belum punya) → Mitra mengunggah scan TTD basah bermeterai → Kepala Dinas mengesahkan `PKS Payung` (`Aktif` 1 tahun).
3. **Pemilihan Layanan & Validasi Teknis:** Mitra memilih pesawat, lokasi hanggar/airstrip, dan periode → Admin Hanggar memvalidasi sisa luas `m²` (atau Admin Mini Airport mengalokasikan `STAND 01`/`02`).
4. **Operasional Lapangan & Penguncian Durasi:** Untuk Mozes, mitra mengajukan jadwal masuk → Petugas memverifikasi & mengirim *E-Gate Pass* QR → saat mendarat, Petugas mencatat *Check-In* → memverifikasi foto harian di *Laporan Tutup Hari* → mencatat *Check-Out* saat pesawat keluar (mengunci durasi malam RON riil & aturan 17:00 WIT).
5. **Penetapan e-SKRD, Pembayaran Kasda & e-SSRD:** Log *checkout* masuk ke antrean *Unbilled* Dinas → Dinas menerbitkan **e-SKRD** (satuan/periodik) → Mitra mentransfer ke Kasda Bank Papua & mengunggah resi → **AI Vision OCR** mengekstrak data struk → Bendahara Dinas memverifikasi pelunasan → status `Paid` & terbit bukti resmi **e-SSRD**. Jika menunggak, *cron worker* otomatis menerbitkan **Surat Teguran & STRD**.

```mermaid
flowchart TD
    A["1. Registrasi Mitra + Verifikasi OTP Email"] --> B["2. Upload Legalitas (NIB, NPWP, Akta, AOC) & Verifikasi Admin"]
    B --> C["3. Pengajuan Permohonan Sewa + Upload Surat Resmi PDF"]
    C --> D{"4. Disposisi Surat oleh Kepala Dinas"}
    D -- "Ditolak" --> C
    D -- "Disetujui" --> E{"Sudah Punya PKS Payung Aktif?"}
    E -- "Belum (Hanggar / Mini Airport)" --> F["5a. TTD Basah Mitra & Pengesahan PKS Payung oleh Kadis"]
    E -- "Sudah Ada / Sewa Ruangan" --> G["5b. Pilih Aset, Armada & Periode Sewa"]
    F --> G
    G --> H{"Jenis Objek Sewa?"}
    H -- "Sewa Ruangan / Lahan" --> I["6a. Terbit PKS Sewa Ruangan + Terbit e-SKRD Upfront (30 Hari)"]
    H -- "Hanggar / Apron / Mini Airport" --> J["6b. Validasi Kapasitas m2 / Alokasi Stand 01-02 oleh Admin"]
    J --> K["7. Verifikasi Jadwal Masuk & Terbit E-Gate Pass QR (Mozes)"]
    K --> L["8. Check-In Fisik Armada + Foto Bukti + Laporan Tutup Hari"]
    L --> M["9. Check-Out Armada (Kunci Malam RON, Cut-Off 17:00 WIT & Overstay)"]
    M --> N["10. Penerbitan e-SKRD Resmi oleh Dinas Perhubungan"]
    I --> O["11. Pembayaran Non-Tunai Kasda Bank Papua & Upload Bukti STS"]
    N --> O
    O --> P["12. Ekstraksi Otomatis Struk oleh OpenAI Vision OCR"]
    P --> Q{"13. Verifikasi Kasda oleh Dinas"}
    Q -- "Lunas 100%" --> R["14a. Status PAID + Terbit Dokumen Resmi e-SSRD"]
    Q -- "Lewat Jatuh Tempo" --> S["14b. Cron Otomatis: H-7 Pemberitahuan -> H+7 Teguran -> H+14 STRD + Denda 1%/Bln"]
```

---

## BAGIAN 3: ARSITEKTUR SISTEM & TEKNOLOGI

### 3.1 Tech Stack Lengkap & Peran Masing-Masing Komponen

#### A. Frontend (`mars-fe`)
| Kategori | Teknologi & Versi | Peran & Alasan Penggunaan di Proyek MARS |
| :--- | :--- | :--- |
| **Framework Inti** | **Next.js `16.3.2`** (App Router + Turbopack) | Menyediakan arsitektur routing berbasis folder untuk 75 halaman multi-portal, *code-splitting* otomatis, pengalihan rute legacy (`next.config.ts`), dan optimasi performa produksi. |
| **UI Library & Bahasa** | **React `19.2.8`** + **TypeScript `^5`** | Menjamin keamanan tipe data (*type-safety*) pada 16 modul definisi tipe bisnis (`Invoice`, `Contract`, `RentalApplication`, dll.) dan reaktivitas komponen kompleks. |
| **Styling & Tipografi** | **Tailwind CSS `^4`** (`@tailwindcss/postcss`) + Google Fonts (`Roboto`, `Oswald`) | Desain responsif *mobile-first* (untuk petugas di apron memakai tablet/HP) sekaligus mempertahankan estetika tabel padat bergaya *AdminLTE Executive* di layar desktop dan tata letak presisi kertas cetak A4 (`210mm × 297mm`). |
| **State Management** | **Zustand `^5.0.15`** | Mengelola 13 *store* modular (`useAuthStore` dengan persistensi sesi, `useNotificationStore` untuk SSE, `useGisStore` untuk orkestrasi panel peta, serta store entitas bisnis) secara ringan tanpa *boilerplate* Redux. |
| **HTTP Client** | **Axios `^1.20.0`** | Klien API terpusat (`src/services/api.ts`) dengan *request interceptor* penyisip token JWT & penyesuaian otomatis `Multipart/Form-Data`, resolusi URL dinamis localhost vs LAN IP, serta *response interceptor* penanganan sesi kedaluwarsa (`401`). |
| **Pemetaan Spasial (GIS)** | **Leaflet `^1.9.4`** + **React-Leaflet `^5.0.0`** | Merender peta interaktif OpenStreetMap pada *WebGIS Command Center* (`/admin/dashboard`) lengkap dengan penanda koordinat fasilitas dan indikator warna keterisian aset. |
| **Generator Dokumen PDF** | **`html2pdf.js ^0.14.0`**, **`jspdf ^4.2.1`**, **`html2canvas-pro ^2.5.1`** | Mengonversi komponen naskah dinas resmi A4 (e-SKRD, e-SSRD, PKS, STRD, Tiket Izin Masuk, Laporan Realisasi) menjadi berkas PDF siap unduh maupun lampiran PDF base64 untuk pengiriman email resmi. Override `html2canvas-pro` mendukung penuh fungsi warna CSS modern (`oklch`/`lab`) di Tailwind v4. |
| **Tanda Tangan Digital** | **`react-signature-canvas ^1.1.0-alpha.2`** | Kanvas tanda tangan sentuh/mouse langsung di layar untuk pembuatan cepat **PKS Pendaratan Darurat** dan persetujuan kontrak. |
| **Animasi & Notifikasi UI** | **`framer-motion ^13.2.0`**, **`react-hot-toast ^2.6.0`**, **`lucide-react ^1.33.0`** | Transisi halus pada *spotlight tutorial*, modal, panel geser GIS, ikonografi konsisten, dan umpan balik *toast* ber-indikator warna status. |

#### B. Backend (`mars-be`) & Database
| Kategori | Teknologi & Versi | Peran & Alasan Penggunaan di Proyek MARS |
| :--- | :--- | :--- |
| **Runtime & Web Framework** | **Node.js (CommonJS)** + **Express `^5.2.1`** | Server REST API modular berkinerja tinggi yang melayani 21 modul rute bisnis, *streaming* SSE real-time, serta penyajian berkas statis lokal. |
| **Database & ORM** | **PostgreSQL** (`pg ^8.23.0`) + **Prisma ORM `^5.22.0`** | Penyimpanan relasional ACID dengan dukungan transaksi multi-tabel (`prisma.$transaction`), tipe desimal presisi keuangan (`Decimal(15,2)`), dan kolom fleksibel `Json` untuk metadata spesifik penerbangan, riwayat relokasi, serta hasil ekstraksi OCR. |
| **Autentikasi & Keamanan** | **`jsonwebtoken ^9.0.3`**, **`bcryptjs ^3.0.3`**, **`express-rate-limit ^8.7.0`**, **`cors ^2.8.6`** | *Hashing* kata sandi satu arah dengan *salt*, otorisasi *stateless* berbasis JWT 24 jam, perlindungan *brute-force/flooding* pada endpoint OTP & AI Chat, serta pengendalian lintas domain. |
| **Validasi & Utilitas** | **`joi ^18.2.5`**, **`dayjs ^1.11.23`**, **`compression ^1.8.2`**, **`morgan ^1.11.0`** | Validasi skema payload registrasi/parkir yang ketat, manipulasi tanggal zona waktu WIT, kompresi Gzip payload HTTP, dan pencatatan log akses HTTP. |
| **Cloud & File Storage** | **`multer ^2.2.0`**, **`cloudinary ^1.41.3`**, **`multer-storage-cloudinary ^4.0.0`** | Arsitektur penyimpanan hibrida: mengunggah dokumen legalitas, kontrak, foto bukti lapangan, dan resi pembayaran ke **Cloudinary** yang terorganisasi otomatis per folder nama perusahaan (`MARS/Tenants/<NamaPerusahaan>/<Kategori>`), serta penyimpanan disk lokal untuk *flight plan* & tiket izin PDF. |
| **Penjadwalan Otomatis** | **`node-cron ^4.6.0`** | Menjalankan 3 pekerja latar belakang (*background cron workers*) untuk aktivasi tagihan bulanan, pemantauan kedaluwarsa kontrak, dan eskalasi otomatis SP/Teguran/STRD beserta denda. |
| **Layanan Eksternal (AI & Email)** | **OpenAI API (`gpt-4o-mini`)**, **Nodemailer `^10.0.1`**, **QRServer API** | `gpt-4o-mini` untuk **AI Helpdesk "M Naufal"** dan **AI Vision OCR** pembaca resi bank; Nodemailer SMTP untuk pengiriman OTP, tautan bayar darurat, *E-Gate Pass*, dan surat tagihan berlampiran PDF; QR Code dinamis untuk verifikasi keabsahan tiket/naskah dinas. |

---

### 3.2 Arsitektur Komunikasi Sistem
Frontend Next.js berkomunikasi dengan Backend Express melalui REST API berformat JSON/Multipart (untuk transaksi bisnis) serta koneksi persisten satu arah **Server-Sent Events (`/api/notifications/stream`)** untuk notifikasi *real-time* lintas peran tanpa *polling*.

```mermaid
flowchart LR
    subgraph Client["Client Layer (Browser Desktop & Mobile Lapangan)"]
        FE["Next.js 16 App Router (mars-fe)<br/>React 19 + Zustand + Tailwind v4"]
        PDFGen["Client PDF Engine<br/>html2pdf.js + jsPDF + SignatureCanvas"]
        GIS["WebGIS Engine<br/>React-Leaflet + OpenStreetMap"]
    end

    subgraph Server["Application Server Layer (mars-be - Express 5)"]
        MW["Security & RBAC Layer<br/>JWT Auth + authorizeRoles + adminScope + RateLimiter"]
        API["21 Modul REST Controllers & 22 Business Services"]
        SSE["Real-Time Notification Hub<br/>Server-Sent Events (SSE Stream)"]
        CRON["Background Workers (node-cron)<br/>billingCron | contractMonitor | penaltyCron"]
    end

    subgraph Data["Persistence & Storage Layer"]
        PG[("PostgreSQL Database<br/>23 Tabel via Prisma ORM")]
        CLD[("Cloudinary Cloud Storage<br/>MARS/Tenants/...")]
        DISK[("Local Static Uploads<br/>public/uploads/permits & flight_plans")]
    end

    subgraph External["Third-Party Integrations"]
        OAI["OpenAI API (gpt-4o-mini)<br/>1. AI Vision OCR Struk Kasda<br/>2. AI Helpdesk 'M Naufal'"]
        SMTP["SMTP / Gmail Server (Nodemailer)<br/>OTP, E-Gate Pass, Link Darurat & PDF STRD"]
        QR["QR Generator Service<br/>Validasi Dokumen & Tiket Airside"]
    end

    FE -- "HTTPS REST (JSON / FormData + Bearer JWT)" --> MW
    MW --> API
    SSE -- "EventSource Stream (?token=JWT)" --> FE
    FE --- PDFGen
    FE --- GIS
    CRON --> API
    API --> PG
    API --> SSE
    API -- "Multer CloudinaryStorage" --> CLD
    API -- "Multer DiskStorage" --> DISK
    API -- "HTTPS Fetch" --> OAI
    API -- "SMTP TLS" --> SMTP
    FE -- "Dynamic QR Image" --> QR
```

---

### 3.3 Struktur Proyek (*Codebase Structure*)

```text
MARS/
├── docs/
│   └── mapping-aplikasi-mars.html       # Peta arsitektur interaktif 8 modul & 86 sub-fitur (ekspor PDF A3/PNG)
├── mars-be/                             # BACKEND REST API & CRON SERVER (Node.js + Express 5)
│   ├── index.js                         # Entrypoint server, registrasi middleware, static uploads & 3 cron workers
│   ├── prisma/
│   │   ├── schema.prisma                # Definisi skema PostgreSQL (23 model relasional)
│   │   ├── seed.js & reset_and_seed.js  # Orkestrator seeding & reset database bersih
│   │   └── seed_*.js                    # 7 modul seeder (bandara, mini airport, tarif, tax, aset, user/tenant, parkir)
│   ├── public/uploads/                  # Penyimpanan lokal dokumen flight_plans/ dan permits/ (E-Gate Pass PDF)
│   └── src/
│       ├── config/db.js                 # Singleton koneksi PrismaClient
│       ├── middlewares/                 # authMiddleware.js (JWT+RBAC), upload.js (Cloudinary), errorHandler.js
│       ├── utils/adminScope.js          # Isolasi data 6 scope (GLOBAL, ALL_MOZES, MINI, HANGGAR, APRON, RUANGAN)
│       ├── workers/                     # billingCron.js, contractMonitor.js, penaltyCron.js
│       ├── routes/                      # 23 file definisi endpoint API
│       ├── controllers/                 # 23 file pengelola request/response HTTP & SSE pool
│       └── services/                    # 22 file logika bisnis inti, kalkulasi tarif/tax, AI Vision & Email
└── mars-fe/                             # FRONTEND WEB APPLICATION (Next.js 16 + React 19 + TypeScript)
    ├── next.config.ts                   # Konfigurasi Next.js & pengalihan rute legacy
    ├── public/                          # Aset statis: video beranda/login, logo Dishub/Pemkab, foto bandara & pesawat
    └── src/
        ├── app/                         # 75 rute halaman App Router (/, /login, /register, /cetak, /superadmin,
        │                                #   /admin, /dinas, /eksekutif, /petugas, /tenant, /pembayaran-darurat)
        ├── components/                  # 41 komponen bersama: LayoutWrapper, 6 Sidebar role, 10+ template cetak A4
        │                                #   (SKRD, SSRD, PKS, STRD, E-Gate Pass), WebGIS suite, & Landing ChatWidget
        ├── services/                    # 21 modul klien Axios (api.ts + service per domain bisnis)
        ├── store/                       # 13 global store Zustand (Auth, Notification, GIS, Asset, Invoice, dll.)
        ├── types/                       # 16 file kontrak interface TypeScript
        └── utils/                       # 7 utilitas: routeGuard.ts, exportTiketPdf.ts, aircraftTariff.ts,
                                         #   formatCurrency.ts (Rupiah + Terbilang), date.ts, toast.tsx, url.ts
```


---

## BAGIAN 4: DESAIN DATABASE & INTEGRASI API

### 4.1 Struktur Database / Data Model (PostgreSQL — 23 Tabel Prisma ORM)
Skema basis data pada `mars-be/prisma/schema.prisma` terdiri atas **23 tabel relasional** yang dikelompokkan ke dalam 5 domain data berikut:

#### Daftar Lengkap 23 Tabel, Atribut Kunci & Relasi
| No | Nama Tabel | Primary Key & Unique Keys | Atribut Penting & Tipe Data Kunci | Relasi Utama (Foreign Keys) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `airports` | `id` (PK), `kode_bandara` (UQ) | `nama_bandara` (`VarChar(150)`), `lokasi`, `deskripsi` (`Text`) | 1-N ke `zones`, `assets`, `users`, `parking_ticket_books`, `parking_warden_handovers` |
| 2 | `mini_airports` | `id` (PK), `kode_bandara` (UQ) | `nama_bandara` (`VarChar(150)`), `lokasi`, `deskripsi` (`Text`) | 1-N ke `users` (`ILA`, `EWI`, `UGU`) |
| 3 | `zones` | `id` (PK), `kode_zona` (UQ) | `airport_id` (`Int`), `nama_zona`, `tipe_zona` (`VarChar(50)`) | N-1 ke `airports` (`Cascade`); 1-N ke `assets` |
| 4 | `assets` | `id` (PK), `kode_aset` (UQ) | `jenis_aset`, `nama_aset`, `koordinat_gis`, `luas` (`Decimal(10,2)`), `status` (`Available`/`Occupied`/`Maintenance`), `spesifikasi_detail` (`Json`) | N-1 ke `airports`, `zones`, `master_tariffs`; 1-N ke `aircrafts`, `rental_applications`, `contracts`, `daily_overnight_items` |
| 5 | `aircraft_types` | `id` (PK), `jenis_pesawat` (UQ) | `luas_efektif_m2` (`Decimal(10,2)`) | 1-N ke `aircrafts`, `master_tariffs`, `master_taxes` |
| 6 | `aircrafts` | `id` (PK), `registration_number` (UQ) | `mtow` (`Decimal(10,2)`), `capacity` (`Int`), `aircraft_owner`, `operator`, `status`, `foto` | N-1 ke `aircraft_types`, `tenants` (`Cascade`), `assets`; 1-N ke `flight_schedules` |
| 7 | `users` | `id` (PK), `username` (UQ) | `password_hash` (`VarChar(255)`), `role` (`VarChar(50)`), `airport_id`, `mini_airport_id` | N-1 ke `airports`, `mini_airports`; 1-N ke `tenants`, `operational_logs`, `notifications`, `daily_overnight_reports`, `flight_schedules`, `invoice_payments` |
| 8 | `tenants` | `id` (PK), `tenant_id_str` (UQ) | `nama_perusahaan`, `jenis_tenant`, `nib`, `npwp`, `pic`, `email`, `legalitas` (`Json`), `informasi_bank` (`Json`), `status_verifikasi` (`Pending`/`Verified`/`Rejected`), `status_pembayaran` (`Current`/`Restricted`) | N-1 ke `users`; 1-N ke `aircrafts`, `rental_applications`, `contracts`, `invoices`, `warnings`, `operational_logs`, `flight_schedules`, `daily_overnight_items` |
| 9 | `master_tariffs` | `id` (PK), `kode_tarif` (UQ) | `jenis_layanan`, `objek`, `satuan`, `tarif` (`Decimal(15,2)`), `dasar_hukum`, `fasilitas_tambahan` (`Json`), `status` | N-1 ke `aircraft_types`; 1-N ke `assets` |
| 10 | `master_taxes` | `id` (PK), `kode_tax` (UQ) | `nama_tax`, `kategori` (`Pendaratan`/`Penumpang`/`Parkir`/`Nginap`/`Airport`), `tarif` (`Decimal(15,2)`), `tipe_tarif`, `persentase`, `dasar_hukum` | N-1 ke `aircraft_types` |
| 11 | `rental_applications` | `id` (PK), `application_number` (UQ) | `application_type`, `purpose`, `specific_needs` (`Json`), `status`, `start_date`, `end_date`, `official_letter_url`, `signed_document_url` | N-1 ke `tenants` (`Cascade`), `assets`, `contracts`; 1-N ke `operational_logs` |
| 12 | `contracts` | `id` (PK), `contract_number` (UQ) | `contract_type` (`Payung`/`Sewa Baru`/`PKS Pendaratan Darurat`), `status`, `start_date`, `end_date`, `luas`, `tarif_satuan`, `periode_pembayaran`, `total_amount` (`Decimal(15,2)`), `signed_document_url`, `admin_signature`, `tenant_signature` | N-1 ke `tenants` (`Cascade`), `assets` (`Restrict`); 1-N ke `rental_applications`, `invoices`, `operational_logs`, `flight_schedules` |
| 13 | `flight_schedules` | `id` (PK), `schedule_number` (UQ) | `registration_number`, `parking_location`, `estimated_arrival`, `estimated_departure`, `estimated_nights`, `flight_plan_url`, `status`, `officer_notes` | N-1 ke `tenants`, `contracts`, `aircrafts`, `users` (`verified_by_officer_id`); 1-N ke `operational_logs` |
| 14 | `operational_logs` | `id` (PK) | `registration_number`, `entry_time`, `exit_time`, `is_overnight` (`Boolean`), `evidence_photo`, `parking_location`, `amount` (`Decimal(15,2)`), `billing_status` (`Unbilled`/`Billed`), `is_overstay`, `overstay_days` | N-1 ke `tenants`, `users` (`officer_id`), `contracts`, `rental_applications`, `invoices`, `flight_schedules`; 1-N ke `daily_overnight_items` |
| 15 | `daily_overnight_reports` | `id` (PK) | `report_date` (`Date`), `total_aircraft_staying` (`Int`), `general_notes`, `general_evidence_photo`, `status` | N-1 ke `users` (`officer_id`); 1-N ke `daily_overnight_items` |
| 16 | `daily_overnight_items` | `id` (PK) | `registration_number`, `aircraft_type`, `parking_location`, `evidence_photo` (wajib), `is_adhoc` (`Boolean`), `notes` | N-1 ke `daily_overnight_reports` (`Cascade`), `operational_logs`, `tenants`, `assets` |
| 17 | `invoices` | `id` (PK), `invoice_number` (UQ) | `invoice_type`, `amount` (`Decimal(15,2)`), `paid_amount`, `penalty_amount`, `due_date`, `status` (`Scheduled`/`Unpaid`/`Pending Verification`/`Partially Paid`/`Paid`/`Overdue`/`Cancelled`), `details` (`Json`) | N-1 ke `tenants` (`Cascade`), `contracts`; 1-N ke `invoice_payments`, `warnings`, `operational_logs` |
| 18 | `invoice_payments` | `id` (PK) | `amount` (`Decimal(15,2)`), `payment_method`, `payment_receipt`, `status` (`Pending`/`Verified`/`Rejected`), `ocr_status`, `ocr_data` (`Json`), `verified_at` | N-1 ke `invoices` (`Cascade`), `users` (`verified_by_id`) |
| 19 | `warnings` | `id` (PK), `warning_number` (UQ) | `type` (`Surat Pemberitahuan`/`Surat Teguran`/`STRD`), `message` (`Text`), `status` (`Sent`/`Email Sent`/`Resolved`) | N-1 ke `tenants` (`Cascade`), `invoices` |
| 20 | `parking_ticket_books` | `id` (PK), `kode_buku` (UQ) | `jenis_karcis` (`Roda 2`/`Roda 4`/`VIP`/`Inap`), `seri_awal`, `seri_akhir`, `nominal_per_lembar` (`Decimal(15,2)`), `status` (`STOK`/`ACTIVE`/`HABIS`) | N-1 ke `airports`; 1-N ke `parking_warden_handovers` |
| 21 | `parking_warden_handovers` | `id` (PK) | `warden_name`, `dispatched_serial_start`, `dispatched_serial_end`, `last_returned_serial`, `sold_qty`, `expected_amount`, `actual_cash_settled`, `unmatched_amount`, `status` (`DISTRIBUTED`/`SETTLED`) | N-1 ke `airports`, `parking_ticket_books` (`Restrict`) |
| 22 | `otps` | `id` (PK), `email` (UQ) | `otp_code` (`VarChar(10)`), `expires_at` (`Timestamp`) | Tabel mandiri verifikasi OTP registrasi mitra |
| 23 | `notifications` | `id` (PK) | `title`, `message`, `type`, `is_read` (`Boolean`), `link_url` | N-1 ke `users` (`Cascade`) |

#### Entity-Relationship Diagram (ERD Inti Sistem MARS)
```mermaid
erDiagram
    AIRPORTS ||--o{ ZONES : has
    AIRPORTS ||--o{ ASSETS : owns
    AIRPORTS ||--o{ USERS : assigns
    MINI_AIRPORTS ||--o{ USERS : assigns
    AIRCRAFT_TYPES ||--o{ AIRCRAFTS : classifies
    AIRCRAFT_TYPES ||--o{ MASTER_TARIFFS : prices
    AIRCRAFT_TYPES ||--o{ MASTER_TAXES : taxes
    MASTER_TARIFFS ||--o{ ASSETS : sets_rate
    USERS ||--o{ TENANTS : owns_profile
    USERS ||--o{ NOTIFICATIONS : receives
    TENANTS ||--o{ AIRCRAFTS : operates
    TENANTS ||--o{ RENTAL_APPLICATIONS : submits
    TENANTS ||--o{ CONTRACTS : signs
    TENANTS ||--o{ FLIGHT_SCHEDULES : books
    TENANTS ||--o{ INVOICES : owes
    ASSETS ||--o{ RENTAL_APPLICATIONS : requested_for
    ASSETS ||--o{ CONTRACTS : leased_under
    CONTRACTS ||--o{ RENTAL_APPLICATIONS : governs
    CONTRACTS ||--o{ FLIGHT_SCHEDULES : authorizes
    CONTRACTS ||--o{ INVOICES : billed_by
    FLIGHT_SCHEDULES ||--o{ OPERATIONAL_LOGS : realized_as
    OPERATIONAL_LOGS ||--o{ DAILY_OVERNIGHT_ITEMS : verified_in
    DAILY_OVERNIGHT_REPORTS ||--o{ DAILY_OVERNIGHT_ITEMS : contains
    INVOICES ||--o{ OPERATIONAL_LOGS : settles
    INVOICES ||--o{ INVOICE_PAYMENTS : paid_via
    INVOICES ||--o{ WARNINGS : escalates_to
    AIRPORTS ||--o{ PARKING_TICKET_BOOKS : stocks
    PARKING_TICKET_BOOKS ||--o{ PARKING_WARDEN_HANDOVERS : dispatched_in
```

---

### 4.2 Daftar Lengkap Endpoint API Backend (`mars-be`)
Seluruh endpoint dipasang di bawah prefix `/api` (dengan tambahan `/api/cron` dan root `/`). Catatan: Setiap aturan `authorizeRoles` yang mencantumkan `'admin'` secara otomatis juga mengizinkan sub-role `'admin_hanggar'`, `'admin_apron'`, dan `'admin_ruangan'` melalui `authMiddleware.js`.

#### 1. Modul Autentikasi, Pengguna & Mitra (`/api/auth`, `/api/users`, `/api/tenants`)
| Method | Endpoint | Fungsi Utama | Role yang Berhak Mengakses |
| :---: | :--- | :--- | :--- |
| `POST` | `/api/auth/request-otp` | Mengirim 6-digit OTP registrasi ke email (limit 5x/5 menit) | Publik |
| `POST` | `/api/auth/register` | Validasi OTP & membuat akun `users` + profil `tenants` | Publik |
| `POST` | `/api/auth/login` | Verifikasi kredensial & menerbitkan token JWT 24 jam | Publik |
| `POST` | `/api/auth/logout` | Konfirmasi keluar sesi pengguna | Publik |
| `GET` | `/api/auth/me` | Mengambil profil pengguna aktif beserta bandara/mitra | Semua Role Terautentikasi |
| `GET` | `/api/users/airport-options` | Daftar pilihan Bandara Utama & Mini Airport untuk penugasan | `superadmin` |
| `GET` | `/api/users` | Daftar seluruh pengguna sistem (tanpa `password_hash`) | `superadmin` |
| `POST` | `/api/users` | Membuat akun pengguna internal/eksternal baru | `superadmin` |
| `PUT` | `/api/users/:id` | Memperbarui role, password, atau penugasan bandara akun | `superadmin` |
| `DELETE` | `/api/users/:id` | Menghapus akun pengguna (proteksi anti-hapus diri & `super_admin`) | `superadmin` |
| `GET` | `/api/tenants` | Daftar seluruh mitra lengkap dengan kalkulasi *Risk Profile* | `superadmin`, `admin` (+sub), `admin_mini_airport`, `dinas`, `kepala dinas`, `petugas`, `petugas_mini_airport` |
| `GET` | `/api/tenants/:id` | Detail profil perusahaan, kontrak, tagihan & profil risiko mitra | Semua Role Terautentikasi |
| `POST` | `/api/tenants` | Input manual data perusahaan penyewa baru | `superadmin`, `admin` (+sub), `admin_mini_airport`, `dinas` |
| `PUT` | `/api/tenants/:id/profile` | Pembaruan identitas mitra (reset ke `Pending` jika NIB/NPWP berubah) | Semua Role Terautentikasi |
| `PUT` | `/api/tenants/:id/verify` | Persetujuan/penolakan legalitas mitra & penerbitan kode `T-YYYY-ID` | `superadmin`, `admin` (+sub), `admin_mini_airport`, `dinas`, `kepala dinas` |
| `POST` | `/api/tenants/:id/legalitas` | Unggah dokumen legalitas ke Cloudinary (`Legalitas/`) | Semua Role Terautentikasi |

#### 2. Modul Master Bandara, Zona, Aset, Armada, Tarif & Tax (`/api/airports`, `/api/zones`, `/api/assets`, `/api/aircrafts`, `/api/tariffs`, `/api/taxes`)
| Method | Endpoint | Fungsi Utama | Role yang Berhak Mengakses |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/airports` & `/api/airports/:id` | Daftar & detail Bandara Utama beserta zona | Semua Role Terautentikasi |
| `GET` | `/api/airports/mini` | Daftar seluruh Bandara Perintis (`mini_airports`) | Semua Role Terautentikasi |
| `POST/PUT/DELETE` | `/api/airports` & `/api/airports/:id` | CRUD data master Bandara Utama | `superadmin`, `admin` (+sub) |
| `GET` | `/api/zones` & `/api/zones/:id` | Daftar & detail zona kawasan bandara | Semua Role Terautentikasi |
| `POST/PUT/DELETE` | `/api/zones` & `/api/zones/:id` | CRUD data master zona bandara | `superadmin`, `admin` (+sub) |
| `GET` | `/api/assets` & `/api/assets/:id` | Daftar aset (terfilter *scope* divisi) & detail aset | Semua Role Terautentikasi |
| `GET` | `/api/assets/:id/capacity` | Kalkulasi real-time luas terpakai & sisa kapasitas hanggar (`m²`) | Semua Role Terautentikasi |
| `POST/PUT/DELETE` | `/api/assets` & `/api/assets/:id` | Tambah, ubah, dan hapus data fasilitas bandara | Semua Role Terautentikasi |
| `GET/POST` | `/api/aircrafts/tenant` | Daftar armada milik mitra (dengan status pakai) & tambah pesawat baru | `tenant` |
| `PUT/DELETE` | `/api/aircrafts/tenant/:id` | Ubah & hapus unit armada milik mitra sendiri | `tenant` |
| `GET/POST` | `/api/aircrafts` & `/api/aircrafts/types/master` | Daftar seluruh pesawat & master tipe pesawat (`luas_efektif_m2`) | Publik |
| `GET` | `/api/tariffs` & `/api/tariffs/:id` | Daftar & detail master tarif retribusi Mozes Kilangin | Semua Role Terautentikasi |
| `POST/PUT/DELETE` | `/api/tariffs` & `/api/tariffs/:id` | CRUD master tarif retribusi sewa | `superadmin`, `admin` (+sub) |
| `GET` | `/api/taxes` & `/api/master-taxes` | Daftar & detail master 5 kategori pajak Mini Airport | Semua Role Terautentikasi |
| `POST/PUT/DELETE` | `/api/taxes` & `/api/master-taxes` | CRUD master pajak kebandarudaraan Mini Airport | `superadmin`, `admin` (+sub), `dinas` |

#### 3. Modul Permohonan Sewa, Perpanjangan & Kontrak PKS (`/api/rentals`, `/api/contracts`)
| Method | Endpoint | Fungsi Utama | Role yang Berhak Mengakses |
| :---: | :--- | :--- | :--- |
| `POST` | `/api/rentals` | Buat permohonan sewa baru (`REQ/MARS/...`) & upload surat resmi | `tenant` |
| `GET` | `/api/rentals/tenant` | Daftar permohonan milik mitra yang sedang login | `tenant` |
| `GET` | `/api/rentals/admin` | Daftar permohonan terisolasi sesuai *scope* bandara/divisi | `superadmin`, `admin` (+sub), `admin_mini_airport`, `dinas`, `kepala dinas` |
| `GET` | `/api/rentals/approved` | Daftar permohonan Hanggar/Apron aktif siap *check-in* lapangan | Semua Role Terautentikasi |
| `GET` | `/api/rentals/mini-airport/stand-availability` | Cek ketersediaan real-time `STAND 01` & `STAND 02` per tanggal | Semua Role Terautentikasi |
| `GET` | `/api/rentals/extensions/pending` | Daftar pengajuan perpanjangan masa sewa menunggu review | `superadmin`, `admin` (+sub), `admin_mini_airport`, `dinas`, `kepala dinas` |
| `GET` | `/api/rentals/assets-availability` | Cek bentrok ruangan / sisa `m²` hanggar untuk relokasi perpanjangan | Semua Role Terautentikasi |
| `POST` | `/api/rentals/:id/request-extension` | Mengajukan tambahan hari sewa beserta alasan | `tenant`, `admin` (+sub) |
| `POST` | `/api/rentals/:id/review-extension` | Menyetujui/menolak perpanjangan & eksekusi relokasi fasilitas | `admin` (+sub), `kepala dinas` |
| `GET` | `/api/rentals/:id` | Detail permohonan beserta rincian armada & status kebutuhan Payung | Semua Role Terautentikasi (Ter-scope) |
| `PATCH` | `/api/rentals/:id/verify-letter` | Disposisi surat permohonan oleh Kadis & auto-draft PKS Payung | `kepala dinas`, `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas` |
| `PATCH` | `/api/rentals/:id/complete-details` | Pengisian armada/aset/jadwal tahap 2 oleh mitra | `tenant` |
| `PUT` | `/api/rentals/:id/status` | Validasi teknis kapasitas hanggar / alokasi stand / draf kontrak ruang | `superadmin`, `admin` (+sub), `admin_mini_airport`, `dinas`, `kepala dinas` |
| `PATCH` | `/api/rentals/:id/approve-kadis` | Persetujuan kontrak sewa ruangan oleh pimpinan | `kepala dinas`, `admin` (+sub), `superadmin` |
| `POST` | `/api/rentals/:id/upload-payung-signature` | Unggah scan TTD basah PKS Payung oleh mitra | `tenant` |
| `POST` | `/api/rentals/:id/upload-signature` & `upload-letter` | Unggah scan PKS Sewa atau penggantian surat permohonan | Terautentikasi / `tenant` |
| `GET` | `/api/contracts/tenant` & `/tenant/:id` | Daftar & detail kontrak milik mitra | `tenant` |
| `PUT/POST` | `/api/contracts/tenant/:id/status`, `extend`, `upload-signature` | Persetujuan review kontrak, pengajuan ekstensi, & upload scan TTD mitra | `tenant` |
| `GET` | `/api/contracts/emergency-active` | Daftar PKS Pendaratan Darurat aktif untuk petugas lapangan | `petugas`, `petugas_mini_airport`, `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `POST` | `/api/contracts/emergency` | Penerbitan instan `PKS Pendaratan Darurat` + tanda tangan digital PIC | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `GET/PUT` | `/api/contracts` & `/api/contracts/:id` | Daftar kontrak ter-scope, detail kontrak, & pembaruan klausul kontrak | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `PATCH` | `/api/contracts/:id/approve-kadis` & `reject-kadis` | Pengesahan akhir kontrak (otomatis terbit SKRD untuk ruangan) atau revisi | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `PUT` | `/api/contracts/:id/verify` & `terminate` | Verifikasi kontrak & pemutusan kontrak (melepas aset & pesawat) | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |

#### 4. Modul Jadwal Penerbangan, Log Operasional, Mini Airport & Tutup Hari (`/api/schedules`, `/api/logs`, `/api/mini-airport-logs`, `/api/overnight-reports`)
| Method | Endpoint | Fungsi Utama | Role yang Berhak Mengakses |
| :---: | :--- | :--- | :--- |
| `POST/GET` | `/api/schedules` (POST) & `/api/schedules/tenant` | Pengajuan jadwal masuk hanggar (+upload *flight plan*) & daftar jadwal mitra | `tenant` |
| `GET` | `/api/schedules` & `/api/schedules/expected-today` | Daftar seluruh jadwal & rencana kedatangan pesawat hari ini | `petugas`, `admin` (+sub), `superadmin`, `dinas` |
| `PUT` | `/api/schedules/:id/verify` | Verifikasi jadwal oleh petugas + upload & kirim email *E-Gate Pass* PDF | `petugas` |
| `POST` | `/api/schedules/:id/resend-ticket` | Kirim ulang email *E-Gate Pass* ber-QR Code ke mitra | `petugas`, `admin` (+sub), `superadmin` |
| `POST` | `/api/schedules/:id/check-in` | Konversi jadwal terverifikasi menjadi log *Check-In* fisik aktif | `petugas` |
| `GET` | `/api/schedules/public/ticket/:id` | Endpoint publik pemindaian QR & unduh *E-Gate Pass* tanpa login | Publik |
| `POST` | `/api/logs/entry` & `/api/logs/emergency-checkin` | Pencatatan *Check-In* reguler & *Check-In* pendaratan darurat berfoto | Semua Role Terautentikasi |
| `PUT` | `/api/logs/exit/:id` | Pencatatan *Check-Out* pesawat (kalkulasi 17:00 WIT RON & *Overstay*) | Semua Role Terautentikasi |
| `GET` | `/api/logs`, `/active`, `/overstay` | Daftar seluruh log udara, pesawat aktif parkir, & pesawat *overstay* | Semua Role Terautentikasi (Ter-scope) |
| `GET/POST` | `/api/mini-airport-logs/eligible-applications` & `/` | Ambil slot berizin & catat realisasi mendarat + PAX di Mini Airport | `petugas`, `petugas_mini_airport`, `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas` |
| `PATCH` | `/api/mini-airport-logs/:id/checkout` | Catat lepas landas (*checkout*) & kunci komponen pajak Parkir vs RON | `petugas`, `petugas_mini_airport`, `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas` |
| `GET` | `/api/mini-airport-logs` & `/unbilled` | Riwayat pergerakan & daftar penerbangan Mini Airport belum ditagih SKRD | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas`, `petugas`, `petugas_mini_airport` |
| `GET/POST` | `/api/overnight-reports/draft-today` & `/` (POST) | Ambil kandidat pesawat menginap & kirim Laporan Tutup Hari berfoto wajib | `petugas`, `admin` (+sub), `superadmin` |
| `GET` | `/api/overnight-reports` & `/:id` | Daftar arsip & detail foto bukti Laporan Tutup Hari | `petugas`, `admin` (+sub), `superadmin`, `dinas`, `kepala dinas` |

#### 5. Modul Tagihan e-SKRD, Peringatan/STRD, Parkir, Laporan, Notifikasi & AI Chat (`/api/invoices`, `/api/warnings`, `/api/parking`, `/api/reports`, `/api/dashboard`, `/api/notifications`, `/api/chat`, `/api/cron`)
| Method | Endpoint | Fungsi Utama | Role yang Berhak Mengakses |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/invoices` & `/api/invoices/tenant` | Daftar seluruh e-SKRD ter-scope (internal) & daftar e-SKRD milik mitra | Internal Admin/Dinas/Kadis & `tenant` |
| `GET` | `/api/invoices/unbilled-hanggar` | Daftar log hanggar selesai *checkout* siap diterbitkan e-SKRD | `admin` (+sub), `superadmin`, `dinas`, `petugas` |
| `POST` | `/api/invoices/generate-hanggar-checkout` & `generate-hanggar-periodic` | Terbitkan e-SKRD Hanggar satuan (termasuk Darurat ber-token) & konsolidasi periodik | `superadmin`, `dinas`, `kepala dinas` |
| `POST` | `/api/invoices/generate-mini-airport-skrd/:logId` | Terbitkan `SKRD-MAP` 4-komponen pajak Mini Airport pasca-*checkout* | `superadmin`, `dinas`, `kepala dinas` |
| `POST` | `/api/invoices/generate-skrd/:contractId` & `generate-skrd-overstay/:logId` | Terbitkan e-SKRD Kontrak Ruangan & `SKRD-OVS` kelebihan hari sewa | `superadmin`, `dinas`, `kepala dinas` |
| `POST` | `/api/invoices/:id/upload-receipt` & `scan-receipt` | Unggah resi pembayaran mitra + ekstraksi otomatis/ulang **OpenAI Vision OCR** | `tenant` / Terautentikasi |
| `POST` | `/api/invoices/:id/verify` & `reject-payment` | Verifikasi pelunasan/cicilan Kasda (terbit e-SSRD) atau penolakan bukti bayar | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `POST` | `/api/invoices/:id/generate-penalty`, `cancel`, `reissue` | Terbitkan `SKRD-DND` denda, batalkan SKRD, & terbitkan ulang `SKRD-KOR` | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `GET` | `/api/invoices/public/check` | Pencarian publik status e-SKRD & nomor VA di halaman utama | Publik |
| `GET/POST` | `/api/invoices/emergency-payment/:token` & `/upload` | Lihat tagihan darurat & unggah bukti setor tanpa login via token rahasia | Publik (Berbasis Token 48-Hex) |
| `GET/POST` | `/api/warnings`, `/tenant`, `/:id/send-email`, `/trigger-check` | Daftar SP/Teguran/STRD, kirim email berlampiran PDF A4, & picu cek tunggakan | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas` (& `tenant` untuk `/tenant`) |
| `GET/POST/PUT` | `/api/parking/books`, `/handovers`, `/reports/reconciliation` | Stok karcis parkir manual, distribusi shift jukir, setor tunai, & laporan kebocoran BPK | `admin` (+sub), `superadmin` (+ view rekonsiliasi) |
| `GET` | `/api/reports/retribution` | Rekapitulasi realisasi PAD & piutang per kode rekening daerah | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `GET` | `/api/dashboard/admin` & `/api/dashboard/dinas` | Statistik KPI eksekutif, antrean kerja, & peta okupansi `m²` fasilitas | `admin` (+sub), `admin_mini_airport`, `superadmin`, `dinas`, `kepala dinas` |
| `GET/PUT` | `/api/notifications/stream`, `/`, `/read-all`, `/:id/read` | *Streaming* notifikasi real-time **SSE** & manajemen status baca | Semua Role Terautentikasi |
| `POST` | `/api/chat/send-otp`, `/verify-otp`, `/` | Kirim/verifikasi OTP pengunjung & sesi tanya jawab **AI Helpdesk "M Naufal"** | Publik (Dilindungi Rate Limiter) |
| `POST/GET` | `/api/cron/trigger-billing` & `/api/health` | Pemicu manual aktivasi tagihan bulanan & *healthcheck* server | Publik |

---

### 4.3 Integrasi Eksternal & Layanan Pihak Ketiga

1. **OpenAI API (`gpt-4o-mini`) — Dua Peran Strategis:**
   - **AI Vision OCR Audit Kas Daerah (`src/services/aiVisionService.js`):** Membaca foto struk ATM/Mobile Banking/STS menggunakan `response_format: { type: 'json_object' }` dan `temperature: 0.1`. Mengekstrak `amount_detected` (otomatis mengabaikan biaya transfer BI-Fast/antar-bank), `sender_name`, `sender_bank`, `destination_account`, boolean `account_match` terhadap Rekening Kas Umum Daerah Bank Papua (`100-01-02-00045-8`), `reference_number`, dan `confidence_score`. Jika dokumen berupa PDF, sistem menandai `Skipped` secara anggun (*graceful fallback*) untuk peninjauan manual.
   - **AI Customer Service 24/7 "M Naufal" (`src/controllers/chatController.js`):** Melayani konsultasi publik seputar alur sewa fasilitas, cek e-SKRD, dan pembayaran resmi UPBU Mozes Kilangin setelah pengunjung memverifikasi identitas email mereka dengan OTP.
2. **Cloudinary Cloud Storage (`src/middlewares/upload.js`):**
   - Mengelola penyimpanan awan terstruktur otomatis per perusahaan: middleware mengecek nama perusahaan mitra dari token/database lalu menempatkan berkas di path `MARS/Tenants/<NamaPerusahaan>/<Kategori>` (`Legalitas`, `Permohonan`, `Kontrak`, `Logs`, `Pembayaran`, `Assets`), dengan filter MIME ketat (`PDF`, `JPG`, `JPEG`, `PNG`) dan batas ukuran 5MB.
3. **Nodemailer SMTP / Gmail (`src/services/emailService.js`):**
   - Mengirimkan **5 jenis email transaksional ber-template HTML resmi**: (1) Kode OTP Registrasi Mitra, (2) Kode OTP Sesi AI Helpdesk, (3) Tautan Pembayaran Publik e-SKRD Pendaratan Darurat, (4) Naskah Dinas Penagihan (`Surat Pemberitahuan`, `Surat Teguran`, `STRD`) lengkap dengan **lampiran file PDF A4 resmi**, serta (5) *Boarding Pass / Surat Izin Masuk Hanggar* lengkap dengan QR Code dan lampiran PDF tiket.
4. **QR Code Verification & OpenStreetMap Tile Service:**
   - Dokumen resmi e-SKRD, e-SSRD, *Landing Clearance Slip*, dan *Surat Izin Masuk Hanggar* menyematkan QR Code dinamis (`api.qrserver.com`) yang mengarah ke URL verifikasi publik tiket/dokumen, sedangkan peta spasial fasilitas menggunakan layer OpenStreetMap melalui `react-leaflet`.

---

### 4.4 Keamanan, Autentikasi, Guardrails AI & Penanganan Error

- **Autentikasi JWT & Dukungan Stream SSE:** Token JWT ditandatangani dengan `JWT_SECRET` (masa berlaku `1d` / 24 jam) memuat `id`, `username`, `role`, `airport_id`, `mini_airport_id`, dan `tenant_id`. `authMiddleware.js` membaca token baik dari header `Authorization: Bearer <token>` maupun parameter query `?token=` khusus agar koneksi `EventSource` (SSE) browser tetap terautentikasi penuh.
- **Isolasi Multi-Tenant & Multi-Divisi (`adminScope.js` & `routeGuard.ts`):**
  - Di sisi frontend, `LayoutWrapper.tsx` dan `routeGuard.ts` mencegah akses lintas portal serta melakukan *auto-redirect* cerdas (misal `dinas` yang membuka `/admin/tagihan` otomatis dialihkan ke `/dinas/tagihan`, dan `petugas_mini_airport` dikunci dari halaman khusus Mozes).
  - Di sisi backend, `adminScope.js` memfilter query database secara otomatis sehingga `admin_hanggar` tidak dapat melihat/memvalidasi permohonan ruangan, dan `admin_mini_airport` Ilaga tidak dapat mengakses data Enarotali/Bilogai.
- **Pertahanan Berlapis Anti-Jailbreak pada AI Helpdesk (`chatController.js`):**
  1. *OTP Email Gate*: Mencegah penyalahgunaan bot anonim sebelum sesi chat dibuka.
  2. *Rate Limiting*: Maksimal 30 pesan/menit/IP (`chatLimiter`) dan 10 OTP/menit/IP (`otpLimiter`).
  3. *Input Length Cap & Sliding Window*: Membatasi panjang pesan maks. 600 karakter dan hanya mengirim 6 pesan terakhir untuk mencegah *token flooding* dan *context drift*.
  4. *Heuristic Regex Pre-Filter*: Memblokir pola *prompt injection* (`ignore previous instructions`, `abaikan semua instruksi`, `DAN/developer mode`, `reveal system prompt`) langsung di server **tanpa memotong kuota token OpenAI**, diperkuat `temperature: 0.2` dan `max_tokens: 350`.
- **Validasi Skema & Penanganan Error Terpusat (`errorHandler.js`):**
  - Payload sensitif (registrasi mitra, OTP, logistik nomor seri karcis parkir) divalidasi dengan skema **Joi**.
  - `errorHandler.js` menangkap seluruh error sinkron/asinkron Express 5, menerjemahkan pelanggaran keunikan Prisma (`error.code === 'P2002'`) menjadi respons HTTP `400` yang ramah pengguna, dan menyembunyikan *stack trace* secara otomatis ketika `NODE_ENV === 'production'`.

---

## BAGIAN 5: KEUNGGULAN, KESIAPAN & RENCANA PENGEMBANGAN

### 5.1 Keunggulan Teknis & Fungsional Utama
1. **Arsitektur *Code-to-Regulation* (Kepatuhan Regulasi Terprogram):** Aturan Perda & Perbup Mimika No. 25/2024 (batas inap 17:00 WIT, eskalasi H-7 / H+7 / H+14 STRD, denda 1%/bulan maks. 24 bulan, kode rekening APBD, dan format naskah dinas A4) tertanam langsung sebagai *automated business engine*.
2. **Kombinasi Unik *Physical Ground Proof* + *Financial Billing*:** Tagihan hanggar tidak berdiri di atas asumsi administratif semata, melainkan ditopang bukti fisik tiga lapis: *E-Gate Pass* jadwal masuk, foto *Check-In/Check-Out* lapangan, dan foto harian wajib pada **Laporan Tutup Hari**.
3. **Pemanfaatan Praktis *Dual-AI* (Vision OCR + Guardrailed Helpdesk):** Penggunaan AI fokus pada efisiensi nyata—membantu bendahara memverifikasi struk transfer Kasda secara presisi dan melayani tanya-jawab publik 24/7 dengan pengaman anti-*jailbreak*.
4. **Dukungan Operasional Hibrida (Bandara Kelas I + Jaringan Bandara Perintis):** Mampu menangani kompleksitas hanggar berkapasitas ribuan `m²` di Timika sekaligus keterbatasan *Stand 01/02* dan perhitungan 4 pajak pendaratan perintis di pegunungan Papua Tengah.
5. **Mekanisme Pendaratan Darurat *Zero-Friction*:** Memungkinkan penandatanganan PKS Darurat di tempat melalui kanvas digital dan pelunasan via tautan token publik tanpa memaksa operator darurat membuat akun terlebih dahulu.
6. **UX Edukatif dengan *Spotlight Interactive Tutorials*:** Portal mitra dilengkapi pemandu langkah-demi-langkah bergaya *spotlight* (termasuk injeksi data simulasi aman saat daftar tagihan masih kosong) sehingga memudahkan adopsi pengguna baru.

---

### 5.2 Kesiapan Deployment, Variabel Lingkungan & Cara Menjalankan Aplikasi

#### A. Status Infrastruktur & Arsitektur Deployment
Saat ini repositori menggunakan arsitektur **Two-Service Node.js Deployment** terpisah antara `mars-be` (Express API + Cron + Static Uploads di port `3001`) dan `mars-fe` (Next.js App Router di port `3000`). Berkas `Dockerfile` atau `nginx.conf` belum disertakan di dalam repositori, sehingga aplikasi siap dijalankan langsung menggunakan **PM2 / Systemd di belakang Reverse Proxy Nginx** (dengan catatan penting: aktifkan `proxy_buffering off;` pada blok lokasi `/api/notifications/stream` di Nginx agar *streaming* real-time SSE berjalan lancar).

#### B. Daftar Lengkap Variabel Lingkungan (*Environment Variables — Nama Variabel Saja*)

**1. Backend (`mars-be/.env`):**
| Nama Variabel | Kategori | Kegunaan di Dalam Kode |
| :--- | :--- | :--- |
| `DATABASE_URL` | Database | Connection string PostgreSQL untuk Prisma ORM (`prisma/schema.prisma`) |
| `PORT` | Server | Port HTTP backend Express (default fallback di kode: `3001`) |
| `NODE_ENV` | Runtime | Mode lingkungan (`development` / `production`) untuk kontrol log & *stack trace* |
| `JWT_SECRET` | Keamanan | Kunci rahasia penandatanganan & verifikasi token autentikasi JWT |
| `FRONTEND_URL` | Integrasi URL | Base URL frontend untuk pembuatan tautan di dalam email resmi (E-Gate Pass & Link Darurat) |
| `CLOUDINARY_CLOUD_NAME` | Cloud Storage | Nama cloud akun Cloudinary untuk unggahan dokumen & foto bukti |
| `CLOUDINARY_API_KEY` | Cloud Storage | API Key autentikasi layanan Cloudinary |
| `CLOUDINARY_API_SECRET` | Cloud Storage | API Secret autentikasi layanan Cloudinary |
| `SMTP_HOST` | Email / SMTP | Host server SMTP pengiriman email resmi & OTP (default: Gmail/SMTP) |
| `SMTP_PORT` | Email / SMTP | Port server SMTP (misal `465` SSL atau `587` STARTTLS) |
| `SMTP_USER` | Email / SMTP | Alamat akun pengirim email resmi sistem MARS |
| `SMTP_PASS` | Email / SMTP | Kata sandi aplikasi (*App Password*) autentikasi SMTP |
| `OPENAI_API_KEY` | Kecerdasan Buatan | Kunci API OpenAI (`gpt-4o-mini`) untuk fitur AI Vision OCR struk & AI Helpdesk |

**2. Frontend (`mars-fe/.env.local`):**
| Nama Variabel | Kategori | Kegunaan di Dalam Kode |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Koneksi API | Endpoint utama REST API backend (misal `http://localhost:3001/api`; `api.ts` juga memiliki resolusi cerdas IP LAN lokal) |

#### C. Panduan Menjalankan Aplikasi dari Awal (*Local / Staging Setup*)
```bash
# 1. Masuk ke direktori Backend & instal dependensi
cd mars-be
npm install

# 2. Konfigurasi file .env sesuai daftar variabel di atas, lalu sinkronisasi skema & seed data awal
npx prisma generate
npx prisma db push
npx prisma db seed

# 3. Jalankan server Backend (berjalan di http://localhost:3001)
npm run dev    # atau `npm start` untuk mode produksi

# 4. Buka terminal baru, masuk ke direktori Frontend & instal dependensi
cd ../mars-fe
npm install

# 5. Jalankan aplikasi Frontend (berjalan di http://localhost:3000)
npm run dev    # atau `npm run build && npm start` untuk mode produksi
```

---

### 5.3 Potensi Pengembangan Lanjutan (*Future Roadmap*)
Berdasarkan hasil audit mendalam atas kode aktual, berikut **6 rekomendasi pengembangan fase berikutnya** yang paling berdampak tinggi:

1. **Integrasi *Host-to-Host* (H2H) Webhook Bank Papua & QRIS Dinamis Real-Time:**
   Menghubungkan halaman prototipe `/admin/rekonsiliasi` dan `/rekonsiliasi` ke *callback/webhook* mutasi Virtual Account Bank Papua sehingga pelunasan e-SKRD dan penerbitan e-SSRD dapat tervalidasi otomatis detik itu juga (*Straight-Through Processing*).
2. **Penyambungan Antarmuka UI Parkir ke Backend Logistik Parkir (`/api/parking`):**
   Di sisi backend, modul `parkingRoutes.js` dan `parkingService.js` sudah 100% matang (mencakup stok buku karcis, distribusi jukir, setor tunai, dan laporan risiko kebocoran BPK), serta penyelarasan nama role `'dinas'`/`'kepala dinas'` pada `parkingRoutes.js` dan penyambungan UI `/admin/parkir` ke API tersebut akan langsung mengaktifkan modul parkir darat secara penuh.
3. **Penguatan *Role Guard* pada Endpoint Master Aset, Pesawat Umum & Trigger Cron:**
   Menambahkan middleware `authorizeRoles('admin', 'superadmin')` secara eksplisit pada `POST/PUT/DELETE /api/assets`, `GET/POST /api/aircrafts` (publik), serta `POST /api/cron/trigger-billing` untuk memperketat prinsip *least privilege* di level API.
4. **Integrasi Tanda Tangan Elektronik Tersertifikasi BSrE / BSSN (TTE Passphrase):**
   Meningkatkan tanda tangan digital kanvas (`SignatureCanvas`) dan mekanisme unggah scan tanda tangan basah pada PKS serta e-SKRD menjadi PDF bertanda tangan kriptografi tersertifikasi BSrE.
5. **Migrasi Penyimpanan OTP Chat & Pool SSE ke Redis:**
   Memindahkan `otpStore` (`Map` in-memory di `chatController.js`) dan *client pool* SSE (`notificationController.js`) ke **Redis Pub/Sub** agar siap diskalakan secara horizontal (*multi-container load balancing*).
6. **Paket Kontainerisasi Produksi (`Docker Compose` + Konfigurasi `Nginx`):**
   Menambahkan `Dockerfile` multi-stage untuk `mars-fe` dan `mars-be` beserta `docker-compose.yml` untuk mempercepat *deployment* standar di lingkungan server Pemerintah Daerah / Data Center Nasional.

---

## BAGIAN 6: KERANGKA OUTLINE SLIDE PPT (14 SLIDE SIAP PAKAI)

Kerangka **14 slide presentasi** berikut disusun langsung dari fakta produk dan arsitektur teknis di atas, siap digunakan untuk paparan pimpinan daerah, uji kelayakan teknis, maupun serah terima sistem:

| No | Judul Slide | Poin Kunci Isi Slide (3–5 Poin Padat) | Saran Visual / Diagram Pendukung |
| :-: | :--- | :--- | :--- |
| **1** | **Cover: Sistem Informasi MARS** | • *Mimika Airport Revenue System* — Transformasi Digital Aset & Retribusi Kebandarudaraan.<br>• Cakupan: UPBU Kelas I Mozes Kilangin Timika & Jaringan Mini Airport Papua Tengah.<br>• Penyelenggara: Dinas Perhubungan Kabupaten Mimika. | Foto *blue-hour* Bandara Mozes Kilangin + Logo Pemkab Mimika, Dishub, dan MARS. |
| **2** | **Latar Belakang & Tantangan Pengelolaan Manual** | • Risiko selisih durasi menginap pesawat (*RON*) akibat jadwal terbang Papua yang dinamis.<br>• Proses pengajuan sewa & kontrak fisik yang memakan waktu panjang.<br>• Belum terintegrasinya pemantauan kapasitas `m²` hanggar & slot airstrip perintis.<br>• Tantangan rekonsiliasi bukti setor manual & keterlambatan penagihan piutang daerah. | Diagram perbandingan 2 kolom (*Before: Manual & Rawan Kebocoran* vs *After: Digital Terkunci di MARS*). |
| **3** | **Nilai Utama (*Value Proposition*) & Landasan Regulasi** | • **100% Patuh Regulasi:** Mengunci tarif Perda & SOP Perbup Mimika No. 25/2024 secara sistemik.<br>• **Zero Cash Policy:** Pembayaran langsung ke Rekening Kas Umum Daerah (Bank Papua).<br>• **Akurasi Pasca-Checkout:** Tagihan hanggar & mini airport berbasis pemakaian fisik riil (aturan 17:00 WIT).<br>• **Siap Audit BPK:** Jejak dokumen lengkap dari Surat Permohonan, PKS, e-SKRD, e-SSRD, hingga STRD. | 4 Kartu Pilar Utama dengan ikon keamanan regulasi, kas daerah, pesawat, dan dokumen QR. |
| **4** | **Ekosistem Multi-Bandara: Hub & Spoke Papua Tengah** | • Satu sistem terpusat untuk Bandara Utama (`TIM` Mozes Kilangin) dan Bandara Perintis (`ILA` Ilaga, `EWI` Enarotali, `UGU` Bilogai).<br>• Mozes Kilangin: Fokus sewa Hanggar (`2.700 m²`), Apron (`5.000 m²`), dan 8 kategori Ruang Komersial.<br>• Mini Airport: Fokus manajemen slot `STAND 01` & `STAND 02` serta 4 komponen *Tax* Pendaratan Perintis. | Peta konektivitas udara Timika ke Ilaga, Enarotali, dan Bilogai + cuplikan *WebGIS Command Center*. |
| **5** | **Tata Kelola 11 Role Pengguna (*Separation of Duties*)** | • **Regulator & Eksekutif:** `kepala dinas` (disposisi & pengesahan PKS) dan `dinas` (otoritas tunggal e-SKRD & Kasda).<br>• **Pengelola Teknis:** `superadmin`, `admin`, sub-divisi (`admin_hanggar`, `admin_apron`, `admin_ruangan`), dan `admin_mini_airport`.<br>• **Operasional & Mitra:** `petugas`, `petugas_mini_airport`, dan wajib retribusi `tenant`. | Matriks visual 4 klaster peran pengguna yang menunjukkan pemisahan wewenang izin, fisik lapangan, dan keuangan. |
| **6** | **Alur Kerja End-to-End (*Macro Business Flow*)** | • Tahap 1: Registrasi Mitra ber-OTP Email & Verifikasi Berkas Legalitas (NIB, NPWP, Akta, AOC).<br>• Tahap 2: Disposisi Surat Kadis & Pengesahan PKS Payung / PKS Sewa Ruangan.<br>• Tahap 3: *E-Gate Pass* QR, *Check-In/Out* Lapangan, dan Audit Foto **Laporan Tutup Hari**.<br>• Tahap 4: Penerbitan **e-SKRD**, Verifikasi Setoran Kasda ber-OCR, & Terbit Bukti Lunas **e-SSRD**. | Diagram alur 6 langkah horizontal (*Swimlane/Chevron Flowchart*) dari pengajuan hingga lunas/STRD. |
| **7** | **Sorotan Fitur Mitra (Tenant Portal) & Layanan Publik** | • Beranda publik dengan fitur **Cek e-SKRD Instan** dan **AI Helpdesk 24/7 "M Naufal"**.<br>• Wizard pengajuan sewa mandiri lengkap dengan generator draf surat resmi otomatis.<br>• Manajemen armada pesawat (`PK-...`), penjadwalan masuk hanggar, dan *guided spotlight tutorial*.<br>• Portal unduh mandiri dokumen A4: PKS, *Landing Clearance*, e-SKRD, dan e-SSRD. | Tangkapan layar berdampingan: Beranda Publik + *ChatWidget* AI dan Dashboard Mitra Terverifikasi. |
| **8** | **Pengendalian Fisik Udara, WebGIS & Pendaratan Darurat** | • **WebGIS Command Center (`/admin/dashboard`):** Pemantauan visual status aset berbasis koordinat spasial.<br>• **Proyeksi Kapasitas Hanggar (`m²`):** Cegah kelebihan muatan berdasarkan luas efektif tipe pesawat.<br>• **Laporan Tutup Hari Anti-Manipulasi:** Wajib unggah foto fisik terbaru tiap armada menginap setiap malam.<br>• **PKS Pendaratan Darurat:** TTD kanvas digital di tempat + tautan bayar publik ber-token (`/pembayaran-darurat/[token]`). | Tangkapan layar *WebGIS* Mozes Kilangin + UI Konsol Petugas Lapangan & *E-Gate Pass* QR. |
| **9** | **Mesin Penagihan e-SKRD, Pajak Mini Airport & AI Vision OCR** | • Mendukung 7 varian penomoran SKRD (Ruangan, Hanggar Satuan/Periodik, Mini Airport, Darurat, Overstay, Denda, Koreksi).<br>• Kalkulator otomatis 4 komponen pajak Mini Airport (*Landing, PJP2U/PAX, Airport, Parkir vs RON 17:00 WIT*).<br>• **OpenAI Vision (`gpt-4o-mini`):** Membaca struk transfer bank/STS, memisahkan biaya admin, & mencocokkan rekening Kasda Bank Papua.<br>• Mendukung verifikasi pembayaran bertahap (*installment*) dan penerbitan otomatis **e-SSRD**. | Tangkapan layar Meja Kerja Tagihan Dinas + pratinjau hasil ekstraksi JSON AI Vision OCR & dokumen A4 e-SKRD. |
| **10** | **Otomasi Pengawasan Piutang Daerah (SP, Teguran & STRD)** | • *Cron Worker* harian memantau tanggal jatuh tempo seluruh tagihan tanpa intervensi manual.<br>• Eskalasi bertingkat sesuai Perbup 25/2024: **H-7 Pemberitahuan** → **H+7 Teguran** → **H+14 STRD**.<br>• Perhitungan denda otomatis **1% per bulan** (maks. 24 bulan) + pembatasan status mitra (`Restricted`).<br>• Pengiriman naskah PDF A4 resmi langsung ke email mitra & ekspor Laporan Realisasi PAD per kode rekening. | Timeline visual eskalasi piutang H-7 s/d H+14 + pratinjau dokumen cetak A4 STRD & Laporan Realisasi. |
| **11** | **Arsitektur Teknis Modern & Tech Stack** | • **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zustand, Leaflet GIS, `html2pdf.js`.<br>• **Backend:** Node.js, Express 5, Prisma ORM, `node-cron`, Server-Sent Events (SSE) notifikasi real-time.<br>• **Database & Cloud:** PostgreSQL (23 tabel relasional) + Cloudinary Storage terstruktur per perusahaan.<br>• **Integrasi Cerdas:** OpenAI API (`gpt-4o-mini`) dan SMTP Nodemailer. | Diagram blok Arsitektur Sistem 4-Layer (Client ↔ Express API/SSE/Cron ↔ PostgreSQL/Cloudinary ↔ OpenAI/SMTP). |
| **12** | **Desain Database, Keamanan Berlapis & Guardrails AI** | • **23 Tabel Terintegrasi:** Menghubungkan aset, pesawat, kontrak, log udara, tutup hari, SKRD, pembayaran, hingga parkir.<br>• **RBAC + `adminScope.js`:** Isolasi ketat lintas bandara dan lintas divisi (`HANGGAR`, `APRON`, `RUANGAN`, `MINI`).<br>• **Keamanan API & AI:** JWT 24 jam, Bcrypt, Joi Validation, *Rate Limiter*, serta **4-Layer Anti-Jailbreak** pada chatbot AI.<br>• Jejak audit lengkap untuk relokasi aset, pembatalan tagihan, dan rekonsiliasi karcis parkir BPK. | Diagram ERD ringkas entitas inti + infografis perisai keamanan 4 lapis (Auth, Scope, Rate Limit, AI Filter). |
| **13** | **Kesiapan Operasional & Infrastruktur Deployment** | • Arsitektur *Two-Service* ringan yang siap dijalankan di server Pemda / Cloud menggunakan PM2 & Nginx.<br>• Konfigurasi lingkungan terstandar (13 variabel `.env` backend & 1 variabel `.env.local` frontend).<br>• Dilengkapi 7 skrip *automated database seeder* (bandara, mini airport, tarif Perda, master tax, aset, & akun). | Diagram topologi deployment produksi (Browser → Nginx Reverse Proxy SSL → Next.js + Express + PostgreSQL). |
| **14** | **Rencana Pengembangan Lanjutan (*Future Roadmap*) & Penutup** | • **Fase Berikutnya:** Integrasi *Webhook Host-to-Host* (H2H) Virtual Account Bank Papua & QRIS real-time.<br>• Aktivasi penuh UI dasbor logistik karcis parkir darat di atas `/api/parking` yang sudah siap.<br>• Sertifikasi Tanda Tangan Elektronik (TTE) BSrE/BSSN pada dokumen PKS, e-SKRD, dan STRD.<br>• Skalabilitas klaster menggunakan Redis Pub/Sub & paket kontainerisasi Docker Compose. | Roadmap bertahap 3 kuartal (*Quick Wins* → *H2H Banking & TTE BSrE* → *High-Availability Cloud*). |
