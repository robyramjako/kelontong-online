# Penyesuaian PRD Kelontong Online — Versi Rubrik Frontend Lab

Dokumen pendamping PRD Kelontong Online (`PRD_Kelontong_Online_1_21x3.md`).
PRD asli tetap jadi dokumen produk dan sumber kebenaran fitur (Bab 6).
Dokumen ini lapisan rubriknya: apa yang dinilai dosen, apa yang wajib jadi
sebelum tenggat, dan apa yang ditunda.

Disusun 19 Desember 2026 berdasarkan kontrak kuliah dan isi FrontendLab
(TI221 A, dosen Muhamad Yusuf).

## 1. Konteks dan tenggat

Kelontong Online adalah aplikasi **Tugas 3** yang dilanjutkan menjadi
proyek **UAS**. Satu aplikasi, dua penilaian.

| Tanggal | Tenggat |
| --- | --- |
| Pertemuan 12 (minggu ini) | Batas bentuk kelompok (1–3 orang, satu kelas) |
| Senin, 4 Januari 2027, 07.30 WIB | Tugas 3 (15%): aplikasi integrasi API |
| Pertemuan 14 / 15 | Presentasi UAS (urutan diumumkan pertemuan 13) |
| Sehari sebelum presentasi | Paparan (tautan) disimpan sebagai draf |
| Senin, 18 Januari 2027, 07.30 WIB | Laporan UAS (30%) |

Semua anggota kelompok berbicara saat presentasi dan menjawab soal kode.
Semua tautan harus bisa dibuka siapa saja pemegang tautan tanpa minta izin.

## 2. Pemetaan rubrik ke PRD

Rubrik UAS berjumlah 84, diskalakan ke 100.
Laporan ±60%, demo ±19%, perorangan ±21%.

### Laporan

| Komponen | Poin | Sumber di PRD / yang harus ditambah |
| --- | ---: | --- |
| Pemilihan teknologi | 12 | Bab 10 baru berisi keputusan. Tambah tabel kriteria berbobot + pembanding + risiko (lihat bagian 5) |
| Tampilan responsif | 10 | Bab 4 design system + WCAG. Bukti: screenshot 360, 768, 1280 px + penjelasan breakpoint |
| Dokumentasi | 8 | Panduan README Bab 10. Tambah tabel props komponen utama + ADR singkat |
| Hasil uji usability | 8 | Belum ada di PRD. Rencana uji + SUS (lihat bagian 6) |
| Implementasi React | 6 | Struktur komponen, aliran state, potongan kode penting dari hasil implementasi |
| Integrasi API | 6 | Lapisan API eksplisit + 4 keadaan UI (lihat bagian 4) |

### Demo

| Komponen | Poin | Yang ditunjukkan |
| --- | ---: | --- |
| Fitur interaktif | 4 | Keranjang desimal, pencarian, checkout berjalan |
| Ponsel & desktop | 6 | Layout adaptif di dua lebar layar |
| Data dari API | 6 | Katalog dari endpoint, tunjukkan keadaan memuat, kosong, galat |

### Perorangan

| Komponen | Poin | Catatan |
| --- | ---: | --- |
| Tanya jawab kode | 10 | Semua anggota harus paham kode yang dipresentasikan |
| Cara menyampaikan | 4 | Latihan presentasi sebelum pertemuan 14/15 |
| Refleksi Gibbs | 4 | 1 halaman per orang di laporan, jujur, berujung rencana aksi |

## 3. Scope: wajib jadi vs ditunda

### Wajib jadi sebelum 4 Januari (Tugas 3)

Alur demo lengkap, data dari API:

1. Scaffold Next.js + TypeScript + Tailwind, design system Bab 4.
2. Endpoint API katalog/produk (Route Handler, data seed).
3. Halaman katalog: ambil data dari API, 4 keadaan UI, pencarian.
4. Detail produk, satuan desimal untuk barang curah.
5. Keranjang: ubah jumlah desimal, hapus, ringkasan.
6. Checkout: antar (alamat + ongkir per zona) atau ambil di tempat,
   minimum antar Rp50.000.
7. Status pesanan untuk pembeli.
8. Admin sederhana: daftar pesanan, ubah status, estimasi jam sampai.
9. Responsif 360 / 768 / 1280 px, focus ring, `prefers-reduced-motion`.

### Disimulasikan dulu (di luar rubrik)

- Pembayaran Midtrans, COD, transfer manual: pilihan metode + status
  pembayaran simulasi, tanpa webhook sungguhan.
- Notifikasi WhatsApp: tampilkan pratinjau pesan / catat ke log, tanpa
  gateway berbayar.
- Login admin: cukup gerbang sederhana untuk demo, tanpa Auth.js penuh.
- Promo/voucher, bundling, tombol Beli Lagi, laporan penjualan:
  kerjakan hanya jika alur wajib sudah beres dan waktu sisa.

### Ditunda sampai setelah UAS (pengembangan lanjutan)

- PostgreSQL Neon + Drizzle ORM (diganti data seed di API route).
- Webhook Midtrans dengan verifikasi signature.
- Gateway WhatsApp sungguhan.
- Bukti transfer manual sebagai `bytea`, stok atomik transaksional.

Catatan: aturan bisnis Bab 6 tetap berlaku untuk yang disimulasikan
(harga dan ongkir dihitung ulang di server, uang integer rupiah,
kuantitas desimal). Simulasi bukan berarti asal-asalan.

## 4. Lapisan API (tambahan eksplisit di atas PRD)

Endpoint minimum (Route Handler Next.js, data seed JSON di server):

- `GET /api/produk` — daftar produk, dukung `?q=` untuk pencarian dan
  `?kategori=` untuk filter.
- `GET /api/produk/[id]` — detail produk.
- `POST /api/pesanan` — buat pesanan, server menghitung ulang total,
  ongkir, dan validasi minimum antar.
- `GET /api/pesanan/[kode]` — status pesanan.
- `PATCH /api/pesanan/[kode]` — admin mengubah status dan estimasi.

Empat keadaan UI wajib di halaman yang mengambil data:

1. **Memuat**: skeleton kartu produk, bukan spinner kosong.
2. **Berhasil**: data tampil.
3. **Kosong**: pencarian tanpa hasil / kategori kosong, ada pesan dan
   tombol reset filter.
4. **Galat**: pesan galat yang jelas + tombol coba lagi yang benar-benar
   mengulang fetch.

Untuk demo keadaan galat dan kosong, siapkan cara memicunya dengan
sengaja (misalnya kata kunci pencarian yang pasti kosong, dan parameter
uji untuk galat), supaya saat presentasi tidak perlu mematikan server.

## 5. Kerangka bab pemilihan teknologi (12 poin)

Yang dinilai: kriteria berbobot, pembanding, keputusan, risiko beralasan.
Isi bobot dan skor adalah keputusan kelompok, tabel ini kerangkanya.

Pembanding: **Next.js** (dipilih) vs **React + Vite SPA** (materi M9)
vs **Vue + Vite**.

| Kriteria | Bobot | Next.js | React+Vite | Vue+Vite |
| --- | ---: | --- | --- | --- |
| Integrasi API tanpa backend terpisah | 25% | API route bawaan | Perlu mock/API terpisah | Perlu mock/API terpisah |
| Kesesuaian materi kuliah | 20% | Tujuan akhir buku ajar | Persis materi M9 | Di luar materi |
| Routing & struktur halaman | 15% | File-based | Perlu react-router | Perlu vue-router |
| Kurva belajar kelompok | 15% | App Router baru | Paling ringan | Sedang |
| Ekosistem & dokumentasi | 15% | Besar | Besar | Besar |
| Deploy | 10% | Vercel langsung | Vercel langsung | Vercel langsung |

Keputusan: Next.js, karena integrasi API Tugas 3 terpenuhi tanpa backend
terpisah dan komponen React-nya sama dengan materi M9.
Risiko: konsep server component dan App Router belum tentu diajarkan di
kelas. Mitigasi: komponen interaktif memakai pola React biasa
(`useState`, props) dari M9, server hanya untuk API route dan halaman
statis.

Tailwind, TypeScript, Radix, dan Lucide dari Bab 10 dipertahankan;
justifikasi singkatnya masuk bab yang sama.

## 6. Rencana bukti laporan

- **Screenshot responsif**: katalog, detail, keranjang, checkout pada
  360, 768, 1280 px. Ambil setelah UI stabil, sebelum presentasi.
- **Tabel props**: komponen utama (KartuProduk, StepperJumlah,
  LencanaStatus, DialogKonfirmasi) — nama props, tipe, wajib/tidak,
  keterangan.
- **ADR singkat** (3–5 keputusan): Next.js vs Vite, data seed vs
  database, pembayaran simulasi, satuan desimal sebagai string/ribuan.
- **Uji usability**: 3–5 responden di luar kelompok. Tugas uji:
  (1) cari dan masukkan gula 0,5 kg ke keranjang, (2) checkout antar
  sampai ringkasan, (3) cek status pesanan. Catat selesai/gagal, waktu,
  jumlah kesalahan. Tutup dengan kuesioner SUS 10 butir, hitung skor,
  tafsirkan, tulis temuan berbukti dan rekomendasi konkret.
- **Refleksi Gibbs**: 1 halaman per anggota (deskripsi, perasaan,
  evaluasi, analisis, kesimpulan, rencana aksi).

## 7. Urutan kerja 19 Desember – 18 Januari

| Minggu | Fokus |
| --- | --- |
| 19–21 Des | Bentuk kelompok. Install Superpowers. Scaffold + design system + data seed |
| 22–28 Des | Endpoint API + katalog 4 keadaan + detail + keranjang |
| 29 Des–4 Jan | Checkout + status + admin sederhana. Responsif. Kumpulkan Tugas 3 |
| 5–11 Jan | Screenshot 3 lebar, uji usability + SUS, susun laporan |
| 12–18 Jan | Paparan, latihan presentasi + tanya jawab kode, refleksi Gibbs, kumpulkan laporan |

Materi M13 (usability) terbuka 25 Desember, M14 (presentasi) 1 Januari,
M15 (refleksi) 8 Januari — baca begitu terbuka, sesuaikan laporan.

## 8. Prompt Codex yang disesuaikan

Pakai setelah Superpowers terinstall dan PRD ditaruh di folder project
sebagai `PRD.md`, dokumen ini sebagai `PENYESUAIAN.md`:

```text
Baca file PRD.md dan PENYESUAIAN.md di folder project ini sampai selesai
sebelum menulis kode apa pun. PRD.md adalah sumber kebenaran fitur
(Bab 6), PENYESUAIAN.md menentukan scope dan urutan kerja.

Kita kerjakan bertahap, satu task kecil per putaran.

Putaran pertama ini HANYA fondasi:
1. Scaffold Next.js + TypeScript + Tailwind sesuai Bab 10 PRD.
2. Terapkan design system Bab 4 (token warna hijau 50-900, font Inter,
   komponen dasar, focus ring, prefers-reduced-motion).
3. Buat data seed produk, paket, dan pesanan di server sesuai Bab 9.
4. Buat endpoint GET /api/produk dan GET /api/produk/[id] sesuai
   PENYESUAIAN.md bagian 4.

Aturan:
- Jangan kerjakan halaman katalog dulu sebelum saya bilang lanjut.
- Belum perlu database, Midtrans, WhatsApp, atau login. Jangan minta
  atau menulis kunci rahasia apa pun.
- Setelah selesai, jalankan lint dan build, lalu laporkan: file yang
  dibuat, cara menjalankan project-nya, dan hasil lint/build. Berhenti
  dan tunggu konfirmasi saya.

Mulai dengan ringkasan singkat pemahamanmu tentang kedua dokumen dan
rencana putaran pertama, jangan langsung ngoding.
```

## 9. Addendum revisi desain (19 Desember 2026)

Prototype v1 (20 frame, folder `prototype/`) dinilai pemilik produk
terlalu sepi dan generik, belum terasa seperti toko sungguhan.
Revisi mengacu pada **pola layout minimarket online** (referensi yang
dilihat: KlikIndomaret) — polanya saja, bukan identitas mereknya.
Dilarang meniru logo, kombinasi warna merek, dan nama promo khas
Indomaret.

Addendum ini mengalahkan Bab 3 dan Bab 4 PRD bila berbeda.
Bab 2 (fitur), Bab 6 (aturan bisnis), Bab 8 (keamanan), dan Bab 10
(stack) tidak berubah.

### Yang berubah

1. **Header sticky padat**: logo Kelontong Online, dropdown kategori,
   kotak pencarian panjang, info jam buka, keranjang dengan jumlah.
2. **Beranda kaya**: banner promo carousel (Paket Sembako Hemat,
   gratis ongkir di atas nominal tertentu), deretan ikon kategori,
   rak produk horizontal yang bisa digeser ("Promo minggu ini",
   "Produk terlaris"), lalu grid produk.
3. **Kartu produk padat**: gambar/ilustrasi besar, nama, harga tebal
   per satuan, sisa stok, dan tombol **+ Tambah** langsung di kartu.
   Barang desimal: tombol membuka stepper kelipatan (mis. 0,5 kg)
   atau masuk detail, supaya aturan satuan Bab 6 tetap aman.
4. **Warna lebih hidup**: palet hijau Bab 4 tetap warna dasar,
   ditambah aksen hangat (kuning/oranye) untuk pita bagian promo,
   lencana diskon, dan banner. Kontras teks tetap memenuhi WCAG AA.
5. **Navigasi bawah ponsel**: Beranda, Katalog, Pesanan, Keranjang.
   Admin ponsel mendapat menu ke Pesanan, Produk, dan Panduan.
6. **Seed produk diperbanyak** menjadi belasan produk lintas kategori
   (sembako, makanan, minuman, kebutuhan rumah) supaya katalog, rak
   promo, pencarian, dan filter terasa hidup saat demo. Harga dan
   satuan mengikuti pola Bab 9.

### Yang tetap

- Font Inter, token hijau 50–900 sebagai dasar, focus ring,
  `prefers-reduced-motion`, target sentuh besar, status tidak hanya
  mengandalkan warna.
- Empat keadaan katalog (memuat, berhasil, kosong, galat) dan alur
  Beranda → Katalog → Detail → Keranjang → Checkout → Status.
- Bahasa antarmuka bahasa warung sehari-hari.

### Prompt revisi prototype untuk Codex

```text
Prototype v1 diterima sebagai dasar, tapi tampilannya terlalu sepi dan
generik. Gambar ulang prototype-nya di FigCraft lewat MCP mengikuti
addendum revisi desain di PENYESUAIAN.md bagian 9. Pakai Superpowers
dan skill UI UX Pro Max.

Pola yang diambil dari minimarket online: header sticky padat dengan
pencarian panjang, banner promo carousel di beranda, ikon kategori,
rak produk horizontal, kartu produk padat dengan tombol + Tambah, pita
warna aksen per bagian promo, dan navigasi bawah di ponsel.
Identitas visual tetap Kelontong Online: palet hijau PRD plus aksen
hangat. Dilarang meniru logo, warna merek, dan nama promo Indomaret.

Layar dan alur sama seperti v1: beranda, katalog 4 keadaan, detail
produk, keranjang, checkout, status pesanan, dashboard admin, frame
360px dan 1280px, alur klik tersambung. Tambah seed produk menjadi
belasan lintas kategori supaya katalog terasa hidup.

Ekspor PNG ke folder prototype-v2/, laporkan file-nya, lalu berhenti
dan tunggu konfirmasi sebelum implementasi halaman katalog.
```

## 10. Keputusan arsitektur Tahap 2, Task 2.1

Task 2.1 memulai migrasi Neon PostgreSQL dan Drizzle yang ditunda di
bagian 3. Data produk, pesanan, dan pengaturan toko disimpan di Neon.
Autentikasi akun pembeli memakai **Firebase Authentication**. Ini
penyimpangan yang disengaja dari PRD. Tabel `customers` menyimpan
`firebase_uid` unik, email, nama, nomor HP, dan alamat tersimpan.
Kata sandi pembeli dikelola Firebase. Pesanan akun merujuk ke
`customers.firebase_uid`. Pesanan tamu membiarkan relasi itu kosong.

Autentikasi admin tetap mengikuti Bab 10 PRD, yaitu Auth.js Credentials
dengan hash bcrypt. Task 2.1 menyediakan tabel dan seed admin.
Integrasi login admin, login dan daftar pembeli, serta penggunaan Neon
oleh halaman dan API mengikuti task berikutnya.

Salin `.env.example` ke `.env.local`. Isi `DATABASE_URL` dengan URL
koneksi branch Neon tujuan, lalu isi `ADMIN_EMAIL` dan
`ADMIN_PASSWORD` untuk membuat admin awal. Kolom `NEXT_PUBLIC_FIREBASE_*`
diisi dari konfigurasi aplikasi web di Firebase Console untuk integrasi
pembeli. `.env.local` diabaikan Git.

Jalankan `npm run db:migrate` sebelum `npm run db:seed`. Seed mengambil
produk, paket, voucher, dan pengaturan dari berkas seed Tahap 1 serta
memakai radius zona 2, 3,5, dan 5 km dari PRD. Kolom `slug` menyimpan ID
seed yang stabil pada zona, produk, dan paket. Menjalankan seed lagi
melewati baris yang sudah ada, termasuk admin dengan email yang sama.

## 11. Autentikasi admin, Task 2.2

Formulir `/admin/login` memakai Auth.js Credentials dan memeriksa hash
bcrypt di `admin_users`. Kolom `failed_attempts` dan `locked_until`
menyimpan penguncian 15 menit setelah lima kegagalan berturut-turut.
Login yang berhasil menghapus hitungan kegagalan. Pemeriksaan sesi
diterapkan di halaman admin, aksi server, dan API khusus admin.

Simpan `AUTH_SECRET` yang acak di `.env.local` untuk pengembangan
dan di pengaturan lingkungan pada server yang dipakai. Untuk
`next start` di luar hosting yang dikenali otomatis oleh Auth.js,
isi `AUTH_URL` dengan origin aplikasi yang tetap. Atur
`AUTH_TRUST_HOST` hanya jika aplikasi berada di balik proxy tepercaya
yang mengelola header host.

## 12. Transaksi pesanan Neon, Task 2.6

Checkout menulis pesanan, rincian, pengurangan stok, dan penggunaan
voucher dalam satu transaksi Neon. Jalur status dan admin yang sudah
ada membaca pesanan dari database yang sama.

Sebelum integrasi Firebase, sesi akun pembeli yang sudah ada ditautkan
ke `customers.legacy_account_id` melalui `orders.customer_id`. UID
Firebase hanya diisi untuk identitas Firebase yang sudah diverifikasi.
Pesanan tamu memakai tautan status acak tanpa relasi pelanggan.

## 13. Bukti transfer manual, Task 2.8

Task 2.8 menerima JPG, PNG, dan PDF hingga 2 MB sesuai penyesuaian
produk. Penambahan PDF memperbarui aturan format di Bab 6, 10, dan 11
PRD. Server memeriksa isi berkas dan menyimpan unggahan di Neon.

Tabel `payment_proofs` mencatat setiap unggahan dan keputusan. Pesanan
dapat memiliki satu bukti aktif yang menunggu verifikasi. Penolakan
membuka unggah ulang sambil mempertahankan bukti sebelumnya untuk admin.
Berkas hanya dapat diunduh melalui API bersesi admin.


## 14. Pengaturan toko, Task 2.12

Minimum belanja antar dapat diubah di pengaturan toko Neon. Nilai awal
Rp 50.000 mengikuti Bab 6, dan checkout membaca nilai tersimpan. Pesanan
Ambil di toko tetap tanpa minimum. Nama awal toko adalah Kelontong
Online. Alamat dan WhatsApp dibiarkan kosong hingga admin mengisinya.

Pengaturan toko dan zona disimpan dalam satu transaksi. Pesanan yang
sudah dibuat memakai ongkir, total, dan rincian barang saat dipesan.


## Autentikasi pelanggan dengan Firebase

Aktifkan penyedia Email/Password dan perlindungan enumerasi email di
Firebase Authentication. Aplikasi menggunakan Web API Key dan Project ID
dari `NEXT_PUBLIC_FIREBASE_API_KEY` dan `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
di `.env.local`. Permintaan akun memakai Firebase Auth REST API dari server.
Email reset dan halaman tujuan tautan dikelola Firebase melalui template
Password reset. Login admin tetap memakai Auth.js.

Cookie pembeli berisi token Firebase, bersifat httpOnly dan berakhir sesuai
masa berlaku token (hingga satu jam). Aplikasi memverifikasi token ke
Firebase sebelum membaca profil atau pesanan. Alamat tersimpan berada di
Neon, terpisah dari alamat yang dicatat pada setiap pesanan.

Sesi demo lama berakhir ketika integrasi ini dipakai. Pelanggan yang
sebelumnya memakai akun demo bisa mempertahankan profil dan pesanan yang
sudah masuk Neon setelah akun Firebase diimpor dengan UID yang sama persis
dengan `customers.legacy_account_id`. Saat masuk, UID dan email yang cocok
menautkan baris lama dan pesanan dalam satu transaksi. Pendaftaran biasa
tidak mengambil alih baris lama berdasarkan email. Pesanan tamu tetap
dibuka dengan tautan statusnya.
