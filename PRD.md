# Kelontong Online

---

## 1. Ringkasan & Tujuan Aplikasi
- **Nama Aplikasi**: Kelontong Online
- **Penjelasan Singkat**: Website belanja online untuk satu toko kelontong UMKM dengan radius layanan 2 sampai 5 km. Warga sekitar bisa belanja tanpa daftar, lalu memilih diantar kurir toko atau diambil sendiri di toko. Barang curah (gula, minyak, telur) bisa dibeli dalam satuan desimal seperti 0,5 kg atau 1,5 liter.
- **Masalah yang Diselesaikan**:
  - Warga harus datang atau chat manual ke warung untuk memesan, sehingga pesanan mudah terlewat dan tercatat berantakan.
  - Barang timbangan (gula, minyak, telur) sulit dipesan dengan jumlah pasti lewat chat.
  - Pemilik warung harus menghitung ongkir, mengecek stok, dan memverifikasi transfer secara manual.
  - Pembeli tidak tahu pesanannya sudah sampai tahap mana dan kapan tiba.
- **Pengguna Aplikasi**:
  - **Pembeli**: warga sekitar yang belanja tanpa wajib daftar. Kebutuhannya katalog yang jelas harga, satuan, dan stok, checkout cepat, dan kabar status pesanan.
  - **Admin (pemilik warung)**: mengelola pesanan, produk dan stok, voucher, paket, laporan, dan pengaturan toko lewat dashboard.
  - **Kurir toko**: mengantar pesanan. Kurir tidak memakai sistem di versi awal (lihat Bab 2 Pertanyaan Terbuka).
- **Target Keberhasilan**:
  - Pembeli baru menyelesaikan checkout (dari keranjang sampai pesanan dibuat) dalam rata-rata di bawah 3 menit (asumsi).
  - Nol pesanan yang membuat stok produk bernilai minus (asumsi).
  - Setiap perubahan status pesanan terkirim ke WhatsApp pembeli dalam waktu kurang dari 1 menit setelah admin menyimpan (asumsi).
  - Skor Lighthouse Accessibility minimal 90, nol temuan axe DevTools tingkat serius atau kritis, dan nol temuan heuristic evaluation berseverity 3 atau 4 yang masih terbuka saat rilis (asumsi).

---

## 2. Batasan Pembuatan Sistem (Versi Awal MVP)
### Yang Dikerjakan:
- Katalog produk tanpa wajib daftar (guest checkout), dengan pencarian produk.
- Keranjang: memasukkan produk, satuan desimal untuk produk curah (gula, minyak, telur), dan pembeli bebas mengubah keranjang.
- Checkout dengan isi alamat atau ambil di tempat; minimum pesanan antar Rp 50.000; pickup bebas selama jam buka; validasi stok dan minimum order sebelum pembayaran.
- Ongkir otomatis per zona (radius 2 sampai 5 km), gratis di atas nominal tertentu, biaya layanan sudah termasuk dalam tarif ongkir. Tarif per zona dan nominal gratis ongkir diatur admin lewat dashboard.
- Promo dan voucher.
- Bundling paket sembako.
- Pembayaran Midtrans (QRIS, VA, e-wallet), COD, atau transfer manual.
- Transfer manual diverifikasi admin.
- Ringkasan pesanan dan alamat tersimpan (alamat terisi otomatis dari nomor HP).
- Status pesanan untuk pembeli (stepper dan estimasi jam sampai) serta pembatalan sebelum diproses. Halaman ini mutlak diperlukan agar stepper, estimasi, pembatalan, unggah bukti transfer, dan Beli Lagi punya tempat.
- Tombol Beli Lagi untuk pembelian rutin.
- Autentikasi khusus admin. Mutlak diperlukan agar dashboard admin terlindungi.
- Dashboard admin untuk ubah status pesanan.
- Admin memberi estimasi jam sampai.
- Notifikasi WhatsApp otomatis ke pembeli (via gateway).
- Pesanan di luar jam buka tetap diterima dan diproses keesokan hari.
- Manajemen produk dan stok (50 sampai 200 SKU) dengan stok desimal untuk barang timbangan.
- Laporan penjualan sederhana.
- Pengaturan toko: jam buka, tarif zona, nominal gratis ongkir, dan rekening transfer manual. Mutlak diperlukan karena user memilih agar ongkir diatur admin lewat dashboard.
- FAQ dan panduan singkat untuk pembeli dan admin.
- Antarmuka mobile-first (responsif hingga 320 px), memenuhi WCAG 2.2 Level AA, dan dievaluasi dengan heuristic evaluation (5 evaluator, severity 0 sampai 4) di akhir pengembangan.

### Yang Tidak Dikerjakan di Versi Awal:
- Registrasi atau login pembeli (batasan user: guest checkout, autentikasi hanya untuk admin).
- Akun atau login untuk kurir toko.

### Asumsi & Pertanyaan Terbuka:
- **Asumsi**:
  - Jam buka toko 07.00 sampai 21.00 WIB setiap hari; admin dapat mengubahnya di pengaturan.
  - Tiga zona contoh: Zona 1 (sampai 2 km) Rp 5.000, Zona 2 (di atas 2 sampai 3,5 km) Rp 8.000, Zona 3 (di atas 3,5 sampai 5 km) Rp 12.000. Gratis ongkir untuk subtotal di atas Rp 150.000. Semua angka bisa diubah admin.
  - Zona ditentukan dari wilayah (nama kelurahan, perumahan, atau gang) yang dipilih pembeli dari daftar yang diisi admin, tanpa peta atau GPS.
  - "Subtotal belanja" adalah jumlah harga barang (memakai harga promo bila ada) sebelum voucher. Subtotal ini dipakai untuk minimum order Rp 50.000 dan untuk syarat gratis ongkir.
  - Promo adalah harga promo pada satu produk dengan periode tertentu, berlaku otomatis. Voucher adalah kode potongan (persen atau nominal) yang diisi pembeli di checkout; satu voucher per pesanan dan tidak memotong ongkir.
  - Satuan produk: kg, liter, butir, bungkus, pcs. Kelipatan jumlah bawaan: 0,5 untuk kg dan liter, 1 untuk butir, bungkus, dan pcs. Admin bisa mengubah per produk.
  - Kurir toko tidak punya akun; pembeli memantau pesanan lewat tautan status. Kode pesanan berformat `KLP-` diikuti 6 karakter, contoh `KLP-7K2M9Q`.
- **Pertanyaan Terbuka**:
  - Apakah kurir toko perlu akses sendiri ke sistem (misalnya melihat daftar antaran)? Versi ini mengasumsikan kurir tanpa akun.
  - Gateway WhatsApp mana yang akan dipakai (nama layanan dan paket biayanya)? Dokumen ini memakai adaptor umum agar bisa diganti.
  - Bagaimana pengembalian dana untuk pesanan Midtrans yang sudah dibayar lalu dibatalkan? Versi ini mengasumsikan pengembalian dana dilakukan admin di luar sistem.
  - Data nyata toko: daftar wilayah per zona, tarif per zona, nominal gratis ongkir, jam buka, dan rekening bank untuk transfer manual.
  - Terisinya alamat otomatis dari nomor HP tanpa login berarti siapa pun yang tahu nomor HP orang lain bisa melihat alamat terakhirnya. Apakah risiko ini diterima? Perlindungan minimum ada di Bab 8.

---

## 3. Daftar Halaman & Struktur Menu
### A. Area Pembeli (Tanpa Login)
- `/` (Katalog): bagian Paket Sembako (bila ada paket aktif), kolom cari produk, daftar produk dengan harga per satuan, stok, dan tombol tambah ke keranjang.
- `/keranjang` (Keranjang): daftar item, ubah jumlah, hapus item, subtotal, tombol ke checkout.
- `/checkout` (Checkout): pilih Antar atau Ambil di toko, data pembeli, wilayah dan alamat, kode voucher, metode pembayaran, ringkasan, tombol Buat Pesanan.
- `/pesanan` (Pesanan Saya): daftar pesanan yang dibuat dari perangkat ini, dengan tombol Beli Lagi.
- `/pesanan/[token]` (Status Pesanan): stepper status, estimasi jam sampai, ringkasan pesanan, tombol Bayar Sekarang (Midtrans), rekening dan unggah bukti (transfer manual), Batalkan Pesanan, Beli Lagi.
- `/faq` (FAQ dan Panduan Pembeli): pertanyaan umum dan panduan singkat memesan.

### B. Area Admin (Wajib Login)
- `/admin/login` (Login Admin): email dan kata sandi.
- `/admin` (Dashboard Pesanan): daftar pesanan yang perlu ditangani dan pesanan selesai atau dibatalkan terbaru.
- `/admin/pesanan/[id]` (Detail Pesanan): isi pesanan, data pembeli, bukti transfer, tombol ubah status, isian estimasi jam sampai, tombol Batalkan.
- `/admin/produk` (Produk dan Stok): daftar produk, form tambah dan ubah (dialog), isian stok dan promo.
- `/admin/paket` (Paket Sembako): daftar paket, form tambah dan ubah (dialog).
- `/admin/voucher` (Voucher): daftar voucher, form tambah dan ubah (dialog).
- `/admin/laporan` (Laporan Penjualan): pilih rentang tanggal, ringkasan, tabel penjualan per produk.
- `/admin/pengaturan` (Pengaturan Toko): jam buka, nominal gratis ongkir, tiga zona (tarif dan wilayah), rekening transfer manual.
- `/admin/panduan` (Panduan Admin): panduan singkat penggunaan dashboard.

---

## 4. Pedoman UI/UX & Design System
- **Skema Warna**: User tidak menyebut warna, jadi dipakai satu warna brand hijau daun yang cocok dengan nuansa warung dan pangan. Brand utama `#2F7D4F` (kontras dengan teks putih sekitar 5:1). Skala: 50 `#F1F8F3`, 100 `#DCEFE2`, 200 `#BBDFC7`, 300 `#90C8A4`, 400 `#5FAA7B`, 500 `#3E9060`, 600 `#2F7D4F`, 700 `#25643F`, 800 `#1F5034`, 900 `#183F29`. Netral dengan sedikit tint hijau: latar `#F7F9F7`, permukaan `#FFFFFF`, garis `#D8DFDA`, teks utama `#1B2420`, teks sekunder `#4A5750`. Warna status hanya untuk status nyata: peringatan teks `#8A5A00` di latar `#FFF4D6`, error teks `#B3261E` di latar `#FDECEA`, sukses memakai brand 700 di latar brand 50. Status tidak pernah dibedakan hanya lewat warna: selalu ada ikon dan teks.
- **Tipografi**: Satu keluarga, Inter (via `next/font`), karena terbaca jelas di layar kecil. H1 24 px (mobile) dan 36 px (desktop), H2 20 px, body 16 px dengan line-height 1,6, harga 18 px semibold, maksimal sekitar 70 karakter per baris.
- **Aturan Komponen**: Radius tombol dan input 8 px, kartu 12 px, dialog 16 px. Bayangan kartu tipis dan konsisten (`0 1px 2px rgba(27,36,32,0.08)`), tombol tanpa bayangan. Hover hanya pada elemen yang bisa diklik. Cincin fokus 3 px berwarna brand 700 dengan jarak 2 px di semua elemen interaktif. Tinggi tombol utama 44 px; target sentuh tidak kurang dari 24x24 px. Setiap komponen interaktif punya state hover, focus, active, disabled, loading, empty, dan error.
- **Nuansa & Vibe**: Rak warung yang rapi: harga, satuan, dan sisa stok terbaca sekilas, dengan ruang putih lega dan tanpa hiasan.
- **Gambar & Aset**: Versi awal tanpa foto produk; setiap kartu memakai ikon produk netral dari Lucide (bersifat dekoratif, `aria-hidden`) agar fokus pada harga, satuan, dan stok. Logo berupa teks "Kelontong Online". Bila kelak ada foto, teks alt wajib berisi nama produk.
- **Larangan UI**:
  - Jangan memakai gradien, glow, atau efek kaca; isi warna solid dari skala brand.
  - Jangan menambah warna aksen kedua; warna selain hijau hanya untuk status.
  - Jangan menyajikan produk sebagai kartu hiasan tanpa data; setiap kartu wajib menampilkan nama, harga per satuan, dan stok.
  - Jangan membedakan status pesanan atau stok hanya lewat warna; wajib ikon dan teks.
  - Jangan memakai emoji sebagai ikon; pakai satu set ikon Lucide.
  - Jangan memasang animasi tanpa fallback `prefers-reduced-motion`.
  - Jangan menampilkan hanya kondisi ideal; keranjang kosong, hasil cari kosong, stok habis, dan error wajib punya tampilan.
  - Jangan membuat dashboard atau grafik palsu dari kotak kosong; laporan hanya menampilkan angka dari data.

---

## 5. Pembagian Hak Akses Pengguna
| Menu / Halaman | Pembeli (Tanpa Login) | Admin (Login) | Kurir Toko |
| :--- | :---: | :---: | :---: |
| Katalog dan cari (`/`) | Ya | Ya | Tidak |
| Keranjang dan Checkout | Ya | Ya | Tidak |
| Pesanan Saya dan Status Pesanan | Ya (lewat tautan atau perangkat sendiri) | Ya | Tidak |
| FAQ pembeli (`/faq`) | Ya | Ya | Tidak |
| Login admin | Tidak | Ya | Tidak |
| Dashboard pesanan, ubah status, estimasi | Tidak | Ya | Tidak |
| Verifikasi transfer manual | Tidak | Ya | Tidak |
| Produk dan stok, paket, voucher | Tidak | Ya | Tidak |
| Laporan, pengaturan, panduan admin | Tidak | Ya | Tidak |

Kurir toko tidak memakai sistem di versi awal; admin yang mengubah status pesanan.

---

## 6. Alur Kerja dan Fitur Utama

### A. Katalog Tanpa Daftar dan Cari Produk
1. **Cara Kerja**: Pembeli membuka `/` tanpa daftar, melihat paket sembako dan daftar produk, lalu mengetik nama barang di kolom cari untuk menyaring daftar.
2. **Aturan Sistem**:
   - Hanya produk dengan `is_active = true` yang tampil, urut nama A sampai Z.
   - Kartu menampilkan nama, harga per satuan (contoh "Rp 17.500 / kg"), dan stok dengan ikon dan teks ("Tersedia, sisa 12,5 kg" atau "Habis").
   - Saat promo produk berlaku, harga promo tampil dan harga normal dicoret.
   - Pencarian tidak peka huruf besar-kecil dan cocok dengan sebagian nama.
3. **Kriteria Penerimaan**:
   - Saat pembeli mengetik "gula", maka hanya produk yang namanya memuat "gula" yang tampil.
   - Saat tidak ada produk cocok, maka muncul pesan "Barang tidak ditemukan. Coba kata lain."
   - Saat stok produk 0, maka tombol tambah nonaktif dan tertulis "Habis" dengan ikon.

### B. Keranjang dan Satuan Desimal
1. **Cara Kerja**: Tombol Tambah memasukkan jumlah minimum (sebesar kelipatan produk) ke keranjang. Pembeli mengubah jumlah dengan tombol plus dan minus atau mengetik angka di `/keranjang`, menghapus item, dan melihat subtotal.
2. **Aturan Sistem**:
   - Jumlah harus kelipatan `qty_step` produk (0,5 untuk gula, minyak; 1 untuk telur per butir), minimum sama dengan `qty_step`, maksimum sama dengan stok, dan paling banyak 3 angka desimal. Tampilan memakai koma ("0,5 kg").
   - Keranjang disimpan di browser (`localStorage` kunci `kelontong_cart`); pembeli bebas mengubahnya sampai pesanan dibuat.
   - Jumlah melebihi stok ditolak dengan pesan spesifik, contoh "Stok gula pasir tinggal 3 kg. Kurangi jumlah atau hapus dari keranjang."
3. **Kriteria Penerimaan**:
   - Saat jumlah gula 0,5 kg ditambah satu langkah, maka menjadi 1 kg.
   - Saat pembeli mengetik 0,7 untuk gula, maka muncul pesan "Gula pasir dijual per 0,5 kg. Pilih 0,5 atau 1."
   - Saat pembeli menghapus item, maka subtotal langsung terhitung ulang.

### C. Checkout: Antar atau Ambil di Toko
1. **Cara Kerja**: Di `/checkout` pembeli memilih Antar ke rumah atau Ambil di toko, mengisi nama dan nomor HP, untuk Antar memilih wilayah dan mengisi alamat, mengisi voucher bila punya, memilih metode pembayaran, memeriksa ringkasan, lalu menekan Buat Pesanan.
2. **Aturan Sistem**:
   - Nomor HP berformat `08` diikuti 8 sampai 12 angka; nama 2 sampai 60 karakter; alamat 10 sampai 200 karakter (hanya untuk Antar).
   - Pesanan Antar wajib subtotal belanja minimal Rp 50.000 (konstanta `MIN_ORDER_ANTAR` di `src/lib/config.ts`). Pesanan Ambil di toko tidak punya minimum.
   - Pickup bebas dilakukan selama jam buka toko; pembeli tidak memilih jam.
   - Sebelum pembayaran, server memeriksa stok semua item dan minimum order. Bila gagal, pesanan tidak dibuat dan pesan menyebut item atau selisihnya, contoh "Belanja antar minimal Rp 50.000. Tambah Rp 12.500 lagi atau pilih Ambil di toko."
3. **Kriteria Penerimaan**:
   - Saat subtotal Antar Rp 37.500, maka tombol Buat Pesanan menolak dan menampilkan selisih Rp 12.500.
   - Saat subtotal Ambil di toko Rp 10.000, maka pesanan diterima.
   - Saat stok berubah menjadi kurang dari jumlah di keranjang sebelum Buat Pesanan ditekan, maka muncul pesan stok spesifik dan tidak ada pembayaran yang dimulai.

### D. Ongkir per Zona dan Gratis Ongkir
1. **Cara Kerja**: Setelah pembeli memilih wilayah (Antar), sistem mencari zonanya dan menampilkan ongkir. Bila subtotal belanja di atas nominal gratis ongkir, ongkir menjadi Rp 0.
2. **Aturan Sistem**:
   - Tarif dari `delivery_zones.fee`; nominal gratis ongkir dari `store_settings.free_shipping_threshold`; keduanya diatur admin di `/admin/pengaturan`.
   - Gratis ongkir berlaku bila subtotal belanja lebih besar dari nominal tersebut. Ongkir Ambil di toko selalu Rp 0.
   - Biaya layanan tidak ditampilkan terpisah; label di ringkasan: "Ongkir (sudah termasuk biaya layanan)".
   - Wilayah yang tidak ada di daftar zona dianggap di luar jangkauan: "Alamat di luar jangkauan 5 km. Pilih Ambil di toko."
3. **Kriteria Penerimaan**:
   - Saat wilayah Zona 2 dipilih dan subtotal Rp 80.000, maka ongkir Rp 8.000.
   - Saat subtotal Rp 160.000 (nominal gratis Rp 150.000), maka ongkir Rp 0 dan label tetap tampil.
   - Saat admin mengubah tarif Zona 2, maka pesanan baru memakai tarif baru dan pesanan lama tidak berubah.

### E. Promo dan Voucher
1. **Cara Kerja**: Promo: admin mengisi harga promo dan periode pada produk, lalu harga promo berlaku otomatis. Voucher: admin membuat voucher di `/admin/voucher`; pembeli mengetik kode di checkout dan menekan Pakai.
2. **Aturan Sistem**:
   - Voucher memiliki: kode (unik, tidak peka huruf besar-kecil), jenis (`persen` atau `nominal`), nilai, minimum belanja, kuota, masa berlaku, dan status aktif.
   - Voucher valid bila aktif, dalam masa berlaku, `used_count` kurang dari kuota, dan subtotal belanja minimal sama dengan minimum belanja. Satu voucher per pesanan; potongan tidak melebihi subtotal dan tidak mengurangi ongkir; potongan persen dibulatkan ke bawah ke rupiah.
   - `used_count` bertambah saat pesanan dibuat dan berkurang saat pesanan dibatalkan.
   - Pesan error spesifik, contoh "Voucher HEMAT10 butuh belanja minimal Rp 75.000. Tambah Rp 20.000 lagi."
3. **Kriteria Penerimaan**:
   - Saat voucher persen 10 dipakai pada subtotal Rp 100.000, maka potongan Rp 10.000.
   - Saat kuota voucher habis, maka muncul pesan "Kuota voucher HEMAT10 sudah habis."
   - Saat periode promo produk berakhir, maka harga kembali normal tanpa tindakan admin.

### F. Bundling Paket Sembako
1. **Cara Kerja**: Admin membuat paket di `/admin/paket` (nama, harga paket, isi berupa produk dan jumlahnya, status aktif). Pembeli melihat paket di bagian atas `/` dan menambahkannya ke keranjang sebagai satu baris.
2. **Aturan Sistem**:
   - Harga paket tetap sesuai yang diisi admin, bukan penjumlahan harga isi.
   - Paket tersedia bila setiap produk isi punya stok cukup untuk jumlah paket yang dipesan; saat pesanan dibuat, stok dikurangi per produk isi.
   - Paket tidak tampil bila ada produk isinya nonaktif. Jumlah paket berupa bilangan bulat.
3. **Kriteria Penerimaan**:
   - Saat pembeli menambah 2 paket, maka keranjang menampilkan satu baris "Paket Sembako Hemat x2" dengan harga paket dikali 2.
   - Saat salah satu isi paket habis, maka paket tampil "Habis".

### G. Pembayaran: Midtrans, COD, Transfer Manual
1. **Cara Kerja**: Pembeli memilih satu metode di checkout. Midtrans: setelah pesanan dibuat, pembeli diarahkan ke `/pesanan/[token]` dan membayar lewat jendela Snap Midtrans (QRIS, VA, atau e-wallet). COD: pesanan langsung masuk dan dibayar saat barang diterima atau diambil. Transfer manual: lihat Modul H.
2. **Aturan Sistem**:
   - Midtrans: server meminta token Snap dengan `order_id` sama dengan kode pesanan dan `gross_amount` sama dengan total pesanan. Bila Midtrans gagal dihubungi, pesanan dibatalkan otomatis, stok dikembalikan, dan pembeli diminta mencoba lagi.
   - Webhook `/api/midtrans/notification` wajib memverifikasi `signature_key` (SHA-512 dari `order_id + status_code + gross_amount + server key`), mencocokkan `gross_amount` dengan `orders.total`, dan idempoten. `settlement` atau `capture` (fraud `accept`) mengubah `payment_status` menjadi `lunas` dan status menjadi `baru`; `expire` menjadi `kedaluwarsa` dan `deny` atau `cancel` menjadi `gagal`, keduanya membatalkan pesanan dan mengembalikan stok; `pending` tidak mengubah apa pun.
   - COD: status awal `baru`, `payment_status` `belum_dibayar`, menjadi `lunas` saat admin menandai pesanan `selesai`.
   - Status pembayaran: `belum_dibayar`, `menunggu_verifikasi`, `lunas`, `gagal`, `kedaluwarsa`.
3. **Kriteria Penerimaan**:
   - Saat notifikasi Midtrans datang dengan signature salah, maka ditolak (HTTP 403) dan pesanan tidak berubah.
   - Saat notifikasi `settlement` yang sama datang dua kali, maka pesanan hanya diproses sekali.
   - Saat pesanan COD dibuat, maka langsung muncul di dashboard admin berstatus `baru`.

### H. Transfer Manual Diverifikasi Admin
1. **Cara Kerja**: Setelah memilih transfer manual, pembeli melihat rekening dan nominal total di `/pesanan/[token]`, mengunggah foto bukti transfer, lalu status pembayaran menjadi `menunggu_verifikasi`. Admin membuka `/admin/pesanan/[id]`, melihat bukti, lalu menekan Terima atau Tolak.
2. **Aturan Sistem**:
   - Bukti berformat JPG atau PNG, maksimal 2 MB, hanya bisa diunggah saat status `menunggu_pembayaran`, dan hanya admin yang bisa melihatnya.
   - Terima: `payment_status` menjadi `lunas`, status menjadi `baru`.
   - Tolak: `payment_status` kembali `belum_dibayar`, bukti dihapus, pembeli menerima WhatsApp untuk mengunggah ulang. Pembatalan tetap lewat tombol Batalkan.
3. **Kriteria Penerimaan**:
   - Saat pembeli mengunggah berkas PDF, maka muncul pesan "Unggah foto JPG atau PNG, maksimal 2 MB."
   - Saat admin menekan Terima, maka pesanan pindah ke `baru` dan WhatsApp terkirim.
   - Saat pembeli lain membuka alamat bukti tanpa login admin, maka akses ditolak.

### I. Ringkasan Pesanan dan Alamat Tersimpan
1. **Cara Kerja**: Checkout menampilkan ringkasan (item, subtotal, potongan, ongkir, total). Saat nomor HP valid selesai diisi, nama dan alamat terakhir untuk nomor itu terisi otomatis dan bisa diubah.
2. **Aturan Sistem**:
   - Alamat tersimpan di tabel `customers` (kunci `phone`) dan diperbarui setiap pesanan dibuat; hanya satu alamat terakhir yang disimpan.
   - Pengisian otomatis dibatasi 10 permintaan per menit per alamat IP.
3. **Kriteria Penerimaan**:
   - Saat nomor HP yang pernah memesan diisi, maka nama, wilayah, dan alamat terisi otomatis.
   - Saat pembeli mengubah alamat lalu memesan, maka alamat tersimpan diganti dengan yang baru.

### J. Status Pesanan Pembeli dan Pembatalan
1. **Cara Kerja**: Setelah memesan, pembeli melihat `/pesanan/[token]`: stepper status, estimasi jam sampai (bila sudah diisi admin), ringkasan, dan tombol sesuai kondisi (Bayar Sekarang, unggah bukti, Batalkan Pesanan, Beli Lagi).
2. **Aturan Sistem**:
   - Status pesanan: `menunggu_pembayaran`, `baru`, `diproses`, `diantar` (khusus Antar), `siap_diambil` (khusus Ambil di toko), `selesai`, `dibatalkan`. Stepper: Pesanan diterima, Diproses, Diantar atau Siap diambil, Selesai; `menunggu_pembayaran` tampil sebagai langkah awal.
   - Pembeli hanya dapat membatalkan saat status `menunggu_pembayaran` atau `baru`, lewat dialog konfirmasi. Pembatalan mengembalikan stok dan `used_count` voucher.
   - Halaman memperbarui status otomatis dan mengumumkan perubahan lewat `aria-live`. Alamat tautan memakai `public_token` acak, bukan kode pesanan.
3. **Kriteria Penerimaan**:
   - Saat admin mengubah status ke `diproses`, maka stepper pembeli bergeser dan teks perubahan diumumkan.
   - Saat status sudah `diproses`, maka tombol Batalkan Pesanan tidak tampil dan ada keterangan "Pesanan sudah diproses, hubungi toko bila perlu mengubah."
   - Saat pembeli membatalkan, maka stok produk kembali dan status menjadi `dibatalkan`.

### K. Tombol Beli Lagi
1. **Cara Kerja**: Di `/pesanan` dan `/pesanan/[token]`, tombol Beli Lagi memasukkan isi pesanan lama ke keranjang lalu membuka `/keranjang`.
2. **Aturan Sistem**:
   - Harga dan stok memakai data saat ini, bukan data pesanan lama.
   - Item yang habis atau nonaktif dilewati; item yang stoknya kurang dikurangi sampai stok tersedia. Pesan menyebut penyesuaiannya, contoh "Telur ayam disesuaikan menjadi 10 butir sesuai stok."
   - `/pesanan` memuat daftar pesanan dari perangkat ini (maksimal 20 terbaru, disimpan di `localStorage` kunci `kelontong_orders`).
3. **Kriteria Penerimaan**:
   - Saat pesanan lama berisi gula 1 kg dan minyak 2 liter lalu Beli Lagi ditekan, maka keranjang berisi keduanya dengan harga terkini.
   - Saat salah satu item habis, maka item itu dilewati dan muncul pesan yang menyebut namanya.

### L. Login Admin
1. **Cara Kerja**: Admin membuka `/admin/login`, mengisi email dan kata sandi, lalu masuk ke `/admin`.
2. **Aturan Sistem**:
   - Hanya admin yang punya akun; tidak ada registrasi. Akun dibuat lewat skrip seed dari variabel lingkungan.
   - Semua halaman `/admin/*` dan semua aksi server admin memeriksa sesi di server.
   - Setelah 5 kali gagal berturut-turut, akun terkunci 15 menit. Pesan error selalu "Email atau kata sandi salah."
3. **Kriteria Penerimaan**:
   - Saat pengunjung tanpa sesi membuka `/admin`, maka diarahkan ke `/admin/login`.
   - Saat kata sandi salah 5 kali, maka login ditolak 15 menit walau kata sandi benar.

### M. Dashboard Admin: Ubah Status Pesanan
1. **Cara Kerja**: `/admin` menampilkan bagian "Perlu ditangani" (status selain `selesai` dan `dibatalkan`, terlama di atas) dan "Selesai dan dibatalkan" (50 terbaru). Admin membuka detail dan menekan tombol status berikutnya.
2. **Aturan Sistem**:
   - Alur maju: `menunggu_pembayaran` ke `baru` (otomatis lewat Midtrans atau verifikasi transfer), `baru` ke `diproses`, `diproses` ke `diantar` (Antar) atau `siap_diambil` (Ambil di toko), lalu ke `selesai`. Status tidak boleh mundur atau melompat.
   - Admin dapat membatalkan dari status mana pun sebelum `selesai` dengan alasan wajib (minimal 5 karakter); stok dan voucher dikembalikan.
   - Setiap perubahan tersimpan dengan `updated_at` dan memicu WhatsApp (Modul O). Saat `selesai`, `completed_at` diisi.
3. **Kriteria Penerimaan**:
   - Saat pesanan Ambil di toko berstatus `diproses`, maka tombol berikutnya berlabel "Tandai Siap Diambil", bukan "Antar".
   - Saat admin membatalkan tanpa alasan, maka muncul pesan "Isi alasan pembatalan, minimal 5 karakter."

### N. Estimasi Jam Sampai
1. **Cara Kerja**: Di detail pesanan, admin mengisi tanggal dan jam estimasi lalu menyimpan; pembeli melihatnya di stepper dan menerima WhatsApp.
2. **Aturan Sistem**:
   - Estimasi harus lebih dari waktu sekarang (WIB) dan dapat diisi atau diubah saat status `baru`, `diproses`, `diantar`, atau `siap_diambil`.
   - Label: "Estimasi tiba pukul 14.30" untuk Antar, "Estimasi siap diambil pukul 14.30" untuk Ambil di toko. Disimpan di `orders.estimated_at`.
3. **Kriteria Penerimaan**:
   - Saat admin mengisi 14.30, maka pembeli melihat estimasi itu dan WhatsApp terkirim.
   - Saat jam yang diisi sudah lewat, maka muncul pesan "Pilih jam setelah sekarang."

### O. Notifikasi WhatsApp Otomatis
1. **Cara Kerja**: Setelah perubahan tersimpan, server mengirim pesan WhatsApp ke nomor pembeli lewat gateway.
2. **Aturan Sistem**:
   - Pemicu: pesanan dibuat, pembayaran diterima (`lunas`), bukti transfer ditolak, status `diproses`, `diantar` atau `siap_diambil`, `selesai`, `dibatalkan` (memuat alasan), dan estimasi jam diisi atau diubah.
   - Isi pesan: nama pembeli, kode pesanan, status, estimasi (bila ada), dan tautan `/pesanan/[token]`. Nomor `08...` diubah ke `628...`.
   - Kegagalan kirim tidak membatalkan perubahan status; kegagalan dicatat di log server.
3. **Kriteria Penerimaan**:
   - Saat admin menandai `diantar`, maka pembeli menerima pesan berisi kode dan estimasi.
   - Saat gateway sedang gagal, maka perubahan status tetap tersimpan.

### P. Pesanan di Luar Jam Buka
1. **Cara Kerja**: Saat toko tutup, pembeli tetap bisa memesan (Antar maupun Ambil di toko). Halaman menampilkan keterangan kapan pesanan mulai diproses.
2. **Aturan Sistem**:
   - Jam buka dan tutup dari `store_settings.open_time` dan `close_time` (WIB). Pesanan yang masuk di luar jam itu diberi tanda `placed_outside_hours = true`.
   - Keterangan: setelah jam tutup, "Toko sedang tutup. Pesanan diproses besok pukul 07.00."; sebelum jam buka, "Toko buka pukul 07.00. Pesanan diproses mulai jam itu."
   - Pesanan bertanda ini tampil dengan lencana "Masuk di luar jam buka" di `/admin` dan disebut di WhatsApp pembuatan pesanan.
3. **Kriteria Penerimaan**:
   - Saat pesanan dibuat pukul 22.15, maka pesanan diterima dan pembeli melihat keterangan diproses besok.
   - Saat pesanan dibuat pukul 10.00, maka tidak ada keterangan tersebut.

### Q. Manajemen Produk dan Stok (Stok Desimal)
1. **Cara Kerja**: Di `/admin/produk`, admin menambah atau mengubah produk lewat dialog: nama, satuan, harga, kelipatan jumlah, stok, promo (opsional), dan status aktif. Daftar menampilkan 50 sampai 200 SKU.
2. **Aturan Sistem**:
   - Nama 2 sampai 80 karakter; satuan salah satu dari kg, liter, butir, bungkus, pcs; harga bilangan bulat rupiah lebih dari 0; kelipatan lebih dari 0 dengan maksimal 3 desimal; stok 0 atau lebih dengan maksimal 3 desimal (contoh 12,5 kg).
   - Produk tidak dihapus; admin menonaktifkannya. Stok berkurang saat pesanan dibuat dan kembali saat pesanan dibatalkan.
   - Promo: harga promo harus lebih kecil dari harga normal dan tanggal akhir setelah tanggal mulai.
3. **Kriteria Penerimaan**:
   - Saat admin mengisi stok gula 25,5 kg, maka katalog menampilkan "sisa 25,5 kg".
   - Saat pesanan 1,5 kg dibuat, maka stok berkurang tepat 1,5 kg.
   - Saat dua pesanan berebut stok terakhir, maka hanya satu yang berhasil dan satunya mendapat pesan stok habis.

### R. Laporan Penjualan Sederhana
1. **Cara Kerja**: Di `/admin/laporan`, admin memilih tanggal dari dan sampai (bawaan 7 hari terakhir) dan melihat hasilnya.
2. **Aturan Sistem**:
   - Hanya pesanan berstatus `selesai` yang dihitung, berdasarkan `completed_at` (WIB).
   - Menampilkan: Total penjualan (jumlah `total` pesanan, setelah potongan dan termasuk ongkir), Jumlah pesanan, dan tabel per produk atau paket (nama, jumlah terjual dengan satuan, nilai).
3. **Kriteria Penerimaan**:
   - Saat rentang berisi 3 pesanan selesai, maka jumlah pesanan 3 dan total sama dengan jumlah `total` ketiganya.
   - Saat tidak ada pesanan, maka muncul "Belum ada pesanan selesai pada rentang ini."

### S. Pengaturan Toko
1. **Cara Kerja**: Di `/admin/pengaturan`, admin mengubah jam buka dan tutup, nominal gratis ongkir, nama, tarif, dan daftar wilayah untuk tiga zona, serta rekening transfer manual (bank, nomor, atas nama).
2. **Aturan Sistem**:
   - Jam tutup harus setelah jam buka; tarif dan nominal gratis ongkir berupa bilangan bulat rupiah 0 atau lebih.
   - Daftar wilayah diisi satu nama per baris, dan satu wilayah tidak boleh ada di dua zona.
   - Perubahan hanya berlaku untuk pesanan baru.
3. **Kriteria Penerimaan**:
   - Saat admin menambah wilayah "Perumahan Griya Asri" ke Zona 1, maka pembeli bisa memilihnya di checkout dengan tarif Zona 1.
   - Saat wilayah yang sama dimasukkan ke dua zona, maka muncul pesan yang menyebut wilayah itu.

### T. FAQ dan Panduan Singkat
1. **Cara Kerja**: `/faq` memuat pertanyaan dan panduan untuk pembeli; `/admin/panduan` memuat panduan untuk admin. Isinya statis di kode dan mengikuti aturan di bab ini.
2. **Aturan Sistem**:
   - Tiap pertanyaan berupa elemen buka-tutup (`details` dan `summary`) yang bisa dioperasikan dengan keyboard.
   - Topik pembeli: cara memesan, satuan desimal, ongkir dan gratis ongkir, metode pembayaran, membatalkan pesanan, jam buka. Topik admin: ubah status dan estimasi, verifikasi transfer, stok, voucher dan paket, laporan, pengaturan.
3. **Kriteria Penerimaan**:
   - Saat pembeli menekan Enter pada pertanyaan yang fokus, maka jawaban terbuka.
   - Saat admin membuka `/admin/panduan` tanpa login, maka diarahkan ke login.

### U. Standar Antarmuka: Mobile-First, WCAG 2.2 AA, Heuristic Evaluation
1. **Cara Kerja**: Semua halaman dirancang dari lebar 320 px ke atas, mengikuti 10 Usability Heuristics Nielsen dan WCAG 2.2 Level AA. Di akhir pengembangan dilakukan pengujian aksesibilitas dan heuristic evaluation oleh 5 evaluator dengan severity 0 sampai 4.
2. **Aturan Sistem**:
   - Kontras teks minimal 4,5:1 dan komponen UI 3:1; semua fungsi (keranjang, stepper jumlah, checkout, dialog) bisa dipakai dengan keyboard dan punya indikator fokus.
   - Formulir memakai label permanen dan pesan error spesifik berisi solusi; `lang="id"`, HTML semantik, `aria-live` untuk perubahan status dan jumlah keranjang.
   - Tampilan tetap terbaca pada zoom 200% tanpa gulir horizontal.
3. **Kriteria Penerimaan**:
   - Saat halaman dibuka di lebar 320 px, maka tidak ada gulir horizontal.
   - Saat seluruh alur belanja dijalankan hanya dengan keyboard, maka alur selesai tanpa mouse.
   - Saat evaluasi selesai, maka temuan severity 3 dan 4 sudah diperbaiki atau dicatat alasannya.

---

## 7. Alur Navigasi & Arsitektur Layout

### Arsitektur Layout (Persisten)
- **Layout Publik**: Header dengan teks logo "Kelontong Online", status buka atau tutup toko beserta jam, ikon keranjang dengan jumlah item, dan tautan Pesanan Saya serta FAQ. Tautan lompat "Langsung ke konten" di paling atas. Footer berisi jam buka dan tautan FAQ.
- **Layout Admin**: Di desktop, bilah samping berisi Pesanan, Produk, Paket, Voucher, Laporan, Pengaturan, Panduan, dan Keluar. Di mobile, bilah samping menjadi menu buka-tutup di header. Halaman `/admin/login` tidak memakai layout ini.

### Bagan Alur (Flowchart)
```mermaid
flowchart TD
    A["Pembeli buka katalog"] --> B["Cari produk dan tambah ke keranjang"]
    B --> C["Keranjang: ubah jumlah atau hapus"]
    C --> D["Checkout: Antar atau Ambil di toko"]
    D --> E{"Stok cukup dan minimum Rp 50.000 terpenuhi untuk Antar?"}
    E -- "Tidak" --> D
    E -- "Ya" --> F{"Metode pembayaran"}
    F -- "Midtrans" --> G["Bayar lewat Snap, webhook menandai lunas"]
    F -- "COD" --> H["Pesanan masuk berstatus baru"]
    F -- "Transfer manual" --> I["Unggah bukti, admin verifikasi"]
    G --> H
    I --> H
    H --> J["Halaman status pesanan dan WhatsApp"]
    J --> K["Beli Lagi atau batalkan sebelum diproses"]
```
```mermaid
flowchart TD
    A["Admin login"] --> B["Dashboard pesanan"]
    B --> C["Buka detail pesanan"]
    C --> D["Isi estimasi jam sampai"]
    C --> E["Ubah status: diproses, diantar atau siap diambil, selesai"]
    E --> F["WhatsApp terkirim ke pembeli"]
    A --> G["Produk dan stok, paket, voucher"]
    A --> H["Laporan penjualan"]
    A --> I["Pengaturan toko"]
```

---

## 8. Kebutuhan Non-Fungsional (SEO, Keamanan, & Performa)
- **SEO**: Halaman publik yang diindeks hanya `/` dan `/faq`. `/` berjudul "Kelontong Online | Belanja Kebutuhan Harian, Diantar atau Ambil di Toko" dengan deskripsi "Pesan gula, minyak, telur, dan sembako dari warung sekitar. Pilih diantar kurir toko atau ambil sendiri." `/faq` berjudul "FAQ dan Panduan Belanja | Kelontong Online" dengan deskripsi yang menyebut cara pesan, ongkir, dan pembayaran. Open Graph (judul, deskripsi) untuk dua halaman itu. `/keranjang`, `/checkout`, `/pesanan/*`, dan `/admin/*` memakai `noindex`.
- **Keamanan**:
  - Semua harga, ongkir, voucher, stok, dan total dihitung ulang di server; angka dari browser tidak dipercaya.
  - Input divalidasi di server dengan Zod dan dibersihkan sebelum tampil.
  - Semua halaman dan aksi admin memeriksa sesi di server; kata sandi di-hash dengan bcrypt.
  - Pembatasan laju (rate limit) pada login admin, pengisian alamat dari nomor HP, unggah bukti, dan pembuatan pesanan.
  - Tautan pesanan memakai `public_token` acak panjang.
- **Larangan Keamanan Palsu**:
  - Jangan memeriksa harga, stok, minimum order, atau hak akses admin hanya di browser.
  - Jangan menaruh kunci server Midtrans atau token gateway WhatsApp di kode frontend atau repo.
  - Jangan menerima webhook Midtrans tanpa verifikasi signature, pencocokan nominal, dan pemrosesan idempoten.
  - Jangan menyimpan kata sandi admin dalam teks biasa atau hash cepat (MD5, SHA-1, SHA-256).
  - Jangan menyimpan bukti transfer di lokasi yang bisa dibuka publik.
  - Jangan menulis klaim mutlak seperti "100% aman" atau "tidak bisa dibobol".
- **Aksesibilitas**: WCAG 2.2 Level AA. Kontras teks minimal 4,5:1 dan komponen UI 3:1. Status pesanan dan stok memakai ikon dan teks, tidak hanya warna. Semua fungsi bisa dipakai dengan keyboard dan punya indikator fokus. Target sentuh minimal 24x24 px (tombol utama 44 px). Formulir berlabel permanen dengan pesan error spesifik. `lang="id"`, HTML semantik, `aria-live` untuk perubahan status. Layout responsif hingga 320 px dan terbaca pada zoom 200%. Pengujian dengan axe DevTools, Lighthouse, keyboard-only, dan screen reader (NVDA dan TalkBack).
- **Performa**: Katalog dirender di server dan di-cache singkat (revalidate 60 detik, dan segera diperbarui setelah admin mengubah produk). Komponen berat seperti jendela Snap Midtrans dimuat hanya di `/pesanan/[token]`. Layout responsif tanpa gambar produk menjaga halaman ringan.
- **Risiko & Perlindungan Data**: Aplikasi menyimpan nama, nomor HP, alamat, dan foto bukti transfer. Risiko: pengisian alamat otomatis dari nomor HP bisa dimanfaatkan orang lain yang tahu nomor tersebut; perlindungan minimum: rate limit, hanya alamat terakhir yang dikembalikan, dan hanya setelah nomor HP valid lengkap. Risiko lain: pembuatan pesanan palsu oleh pihak tak dikenal; perlindungan: rate limit dan validasi nomor HP. Bukti transfer hanya bisa dibuka admin. Cadangan data memakai fitur pemulihan (point-in-time restore) dari Neon sesuai paket yang dipakai.

---

## 9. Panduan Bahasa, Copywriting, & Data Dummy
- **Gaya Bahasa**: Ramah, lugas, dan membumi seperti bahasa warung; memakai kata "Anda"; satuan sehari-hari (kg, liter, butir, "Ambil di toko").
- **Larangan Copywriting**:
  - Jangan memakai kata pengisi seperti "revolusioner", "seamless", "solusi terbaik", atau "tingkatkan belanjamu".
  - Jangan memakai em-dash atau en-dash di teks UI; pakai tanda hubung biasa, koma, atau kalimat baru.
  - Jangan memakai istilah teknis di pesan error (contoh: "Error 500", "Invalid payload"); sebut masalah dan solusinya.
  - Jangan membuat testimoni, jumlah pembeli, atau klaim "paling murah" yang tidak berdasar data.
  - Jangan memakai Lorem Ipsum atau nama generik seperti John Doe.
- **Contoh Teks Kunci**:
  - Headline katalog: "Belanja dari warung sekitar, diantar atau ambil sendiri"
  - Tombol: "Tambah ke Keranjang", "Lanjut ke Pembayaran", "Buat Pesanan", "Beli Lagi", "Batalkan Pesanan"
  - Keranjang kosong: "Keranjang masih kosong. Pilih barang dari katalog."
  - Error minimum: "Belanja antar minimal Rp 50.000. Tambah Rp 12.500 lagi atau pilih Ambil di toko."
  - Error stok: "Stok gula pasir tinggal 3 kg. Kurangi jumlah atau hapus dari keranjang."
  - Sukses: "Pesanan KLP-7K2M9Q diterima. Kabar berikutnya kami kirim lewat WhatsApp."
  - Toko tutup: "Toko sedang tutup. Pesanan diproses besok pukul 07.00."
  - WhatsApp diantar: "Halo Bu Siti, pesanan KLP-7K2M9Q sedang diantar kurir toko. Estimasi tiba pukul 14.30. Pantau: [tautan]"
- **Instruksi Data Dummy**: JANGAN PERNAH MENGGUNAKAN "Lorem Ipsum". Gunakan data dummy berbahasa Indonesia yang relevan.
  - Produk: Gula Pasir (kg) Rp 17.500; Minyak Goreng Curah (liter) Rp 17.000; Telur Ayam (butir) Rp 2.400; Beras Pandan Wangi (kg) Rp 15.000; Mi Instan Goreng (bungkus) Rp 3.500; Teh Celup (pcs) Rp 6.000.
  - Paket: Paket Sembako Hemat Rp 85.000 (beras, gula, minyak, telur, mi instan).
  - Pembeli: Bu Siti Rahayu, nomor HP `081200000001`; Pak Agus Hartono, `081200000002`.
  - Wilayah: Perumahan Griya Asri, Kel. Sukamaju, Gang Melati.
  - Rekening dummy: Bank BCA `123XXXXXXX` a.n. Toko Kelontong Barokah.
  - Voucher: HEMAT10 (10 persen, minimum belanja Rp 75.000).

---

## 10. Fondasi Teknis (Untuk Tim Pengembang / Programmer & AI)
- **Bahasa & Framework**: Next.js (App Router, versi stabil terbaru), TypeScript, Tailwind CSS, hosting Vercel (sesuai ide user). Logika server memakai Route Handler dan Server Actions bawaan Next.js, tanpa backend terpisah.
- **Tampilan Antarmuka (UI)**: Tailwind CSS dengan komponen sendiri; Radix UI (Dialog dan AlertDialog) untuk dialog yang aksesibel; ikon Lucide.
- **Autentikasi**: Auth.js (NextAuth) dengan provider Credentials, hanya untuk admin; kata sandi di-hash dengan bcryptjs.
- **Database**: PostgreSQL di Neon dengan Drizzle ORM dan driver `@neondatabase/serverless`.
- **Larangan Kode**:
  - Jangan membuat lapisan atau file pembantu untuk satu pemakaian; pecah hanya bila dipakai di 2 tempat atau lebih.
  - Jangan menambah library di luar yang disebut di bab ini bila bisa dengan bawaan Next.js dan TypeScript.
  - Jangan meninggalkan TODO, kode mati, data mock di jalur produksi, atau `console.log` debug.
  - Jangan menelan error (try/catch kosong); tampilkan pesan jelas ke pengguna dan catat di log server.
  - Jangan memakai tipe `any` atau mematikan aturan lint dan typecheck.
  - Jangan menghitung harga, ongkir, voucher, atau total di browser sebagai sumber kebenaran; satu fungsi server `calculateOrder` dipakai semua tempat.
  - Jangan menyalin logika transisi status, pengembalian stok, atau format nomor HP ke banyak tempat; satu fungsi bersama.
- **Keputusan Teknis**:
  - Drizzle ORM dipilih karena ringan dan cocok dengan Neon serverless.
  - Midtrans dipanggil lewat `fetch` ke API Snap (tanpa SDK tambahan) agar dependensi minimal; memakai sandbox sampai siap rilis. Pembayaran Midtrans berlaku 24 jam (parameter `expiry`).
  - Hosting gratis Vercel tidak punya cron per menit, sehingga pesanan Midtrans kedaluwarsa ditangani lewat webhook `expire`, dan transfer manual tidak kedaluwarsa otomatis (admin yang membatalkan).
  - Pembatasan laju disimpan di tabel Postgres `rate_limits` karena memori serverless tidak bisa dipakai lintas permintaan.
  - Bukti transfer disimpan di kolom `bytea` tabel `payment_proofs` (maks 2 MB) dan hanya disajikan lewat route yang memeriksa sesi admin, agar tanpa layanan penyimpanan tambahan dan tidak publik.
  - Stok dikurangi atomik dalam satu transaksi (`UPDATE ... SET stock_qty = stock_qty - x WHERE stock_qty >= x`); gagal berarti transaksi dibatalkan.
  - Uang disimpan sebagai bilangan bulat rupiah. Jumlah barang disimpan `numeric(10,3)` dan dihitung sebagai bilangan bulat per seperseribu satuan agar tidak ada galat desimal; `line_total` dibulatkan ke rupiah terdekat.
  - Zona waktu semua perhitungan jam buka dan laporan: Asia/Jakarta (WIB).
  - Halaman `/pesanan/[token]` memuat ulang statusnya tiap 30 detik selama pesanan belum `selesai` atau `dibatalkan`.
  - Pengiriman WhatsApp lewat satu berkas adaptor `src/lib/whatsapp.ts` (HTTP) agar gateway bisa diganti.
  - Pencarian produk memakai `ILIKE` Postgres karena jumlah produk hanya 50 sampai 200.

### Struktur Skema Database Nyata
```typescript
import {
  pgTable, pgEnum, uuid, text, integer, numeric, boolean,
  timestamp, jsonb, primaryKey, customType,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const orderType = pgEnum("order_type", ["antar", "ambil"]);
export const orderStatus = pgEnum("order_status", [
  "menunggu_pembayaran", "baru", "diproses", "diantar",
  "siap_diambil", "selesai", "dibatalkan",
]);
export const paymentMethod = pgEnum("payment_method", ["midtrans", "cod", "transfer_manual"]);
export const paymentStatus = pgEnum("payment_status", [
  "belum_dibayar", "menunggu_verifikasi", "lunas", "gagal", "kedaluwarsa",
]);
export const voucherType = pgEnum("voucher_type", ["persen", "nominal"]);

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey().default(1),
  openTime: text("open_time").notNull().default("07:00"),
  closeTime: text("close_time").notNull().default("21:00"),
  freeShippingThreshold: integer("free_shipping_threshold").notNull().default(150000),
  bankName: text("bank_name"),
  bankAccountNumber: text("bank_account_number"),
  bankAccountName: text("bank_account_name"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const deliveryZones = pgTable("delivery_zones", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  maxKm: numeric("max_km", { precision: 3, scale: 1 }).notNull(),
  fee: integer("fee").notNull(),
  areas: text("areas").array().notNull().default(sql`'{}'::text[]`),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  unit: text("unit").notNull(), // kg | liter | butir | bungkus | pcs
  price: integer("price").notNull(),
  qtyStep: numeric("qty_step", { precision: 6, scale: 3 }).notNull().default("1"),
  stockQty: numeric("stock_qty", { precision: 10, scale: 3 }).notNull().default("0"),
  promoPrice: integer("promo_price"),
  promoStartsAt: timestamp("promo_starts_at", { withTimezone: true }),
  promoEndsAt: timestamp("promo_ends_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bundles = pgTable("bundles", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const bundleItems = pgTable("bundle_items", {
  bundleId: uuid("bundle_id").notNull().references(() => bundles.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  qty: numeric("qty", { precision: 10, scale: 3 }).notNull(),
}, (t) => [primaryKey({ columns: [t.bundleId, t.productId] })]);

export const vouchers = pgTable("vouchers", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(), // disimpan huruf besar
  type: voucherType("type").notNull(),
  value: integer("value").notNull(),
  minPurchase: integer("min_purchase").notNull().default(0),
  quota: integer("quota").notNull(),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: text("phone").notNull().unique(),
  name: text("name").notNull(),
  zoneId: uuid("zone_id").references(() => deliveryZones.id),
  areaName: text("area_name"),
  address: text("address"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderCode: text("order_code").notNull().unique(), // KLP-7K2M9Q
  publicToken: text("public_token").notNull().unique(),
  type: orderType("type").notNull(),
  status: orderStatus("status").notNull(),
  paymentMethod: paymentMethod("payment_method").notNull(),
  paymentStatus: paymentStatus("payment_status").notNull().default("belum_dibayar"),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  zoneId: uuid("zone_id").references(() => deliveryZones.id),
  zoneName: text("zone_name"),
  areaName: text("area_name"),
  address: text("address"),
  subtotal: integer("subtotal").notNull(),
  voucherId: uuid("voucher_id").references(() => vouchers.id),
  voucherCode: text("voucher_code"),
  discount: integer("discount").notNull().default(0),
  shippingFee: integer("shipping_fee").notNull().default(0),
  total: integer("total").notNull(),
  snapToken: text("snap_token"),
  estimatedAt: timestamp("estimated_at", { withTimezone: true }),
  placedOutsideHours: boolean("placed_outside_hours").notNull().default(false),
  cancelReason: text("cancel_reason"),
  cancelledBy: text("cancelled_by"), // pembeli | admin | sistem
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id),
  bundleId: uuid("bundle_id").references(() => bundles.id),
  name: text("name").notNull(),
  unit: text("unit").notNull(), // "paket" untuk bundling
  qty: numeric("qty", { precision: 10, scale: 3 }).notNull(),
  unitPrice: integer("unit_price").notNull(),
  lineTotal: integer("line_total").notNull(),
  stockDeductions: jsonb("stock_deductions")
    .$type<{ productId: string; qty: string }[]>()
    .notNull(),
});

export const paymentProofs = pgTable("payment_proofs", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  contentType: text("content_type").notNull(), // image/jpeg | image/png
  data: bytea("data").notNull(),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(), // contoh: "alamat:203.0.113.10"
  count: integer("count").notNull().default(0),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true }).notNull().defaultNow(),
});
```

### Variabel Lingkungan (`.env.example`)
```env
DATABASE_URL=
AUTH_SECRET=
ADMIN_EMAIL=
ADMIN_PASSWORD=
MIDTRANS_SERVER_KEY=
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false
WA_GATEWAY_URL=
WA_GATEWAY_TOKEN=
NEXT_PUBLIC_APP_URL=
```

### Panduan README
- Satu kalimat apa itu Kelontong Online, lalu screenshot asli halaman katalog, checkout, dan dashboard admin setelah tersedia.
- Daftar fitur utama yang sama dengan Bab 2 "Yang Dikerjakan".
- Cara menjalankan lokal dalam 3 sampai 5 langkah: instal dependensi, salin `.env.example` ke `.env`, jalankan migrasi dan seed Drizzle, jalankan server pengembangan.
- Daftar variabel lingkungan dari `.env.example` dengan penjelasan satu baris, termasuk cara mengatur URL webhook Midtrans.
- Cara deploy ke Vercel dengan database Neon. Larangan: tanpa emoji, deretan badge, klaim "production-ready", dan tanpa fitur atau screenshot yang belum ada.

---

## 11. Tahapan Pengerjaan & Daftar Tugas

### Tahap 1: Fondasi Proyek, UI/UX, & Semua Halaman (Dummy Data)
*Tujuan: Membangun seluruh antarmuka visual 100% lengkap dan responsif (mulai 320 px) dengan data dummy sebelum menyentuh database.*
- [ ] **Task 1.1 (Foundations & Design System)**: Setup proyek Next.js + TypeScript + Tailwind CSS, token warna hijau (skala 50 sampai 900) dan font Inter dari Bab 4, komponen dasar (tombol, input, kartu, dialog Radix, stepper jumlah, lencana status berikon), cincin fokus, dan fallback `prefers-reduced-motion`. Data dummy produk, paket, dan pesanan sesuai Bab 9.
- [ ] **Task 1.2 (Layout & Navigasi)**: Layout Publik (header, status buka atau tutup, ikon keranjang, tautan lompat, footer) dan Layout Admin (bilah samping desktop, menu mobile) sesuai Bab 7.
- [ ] **Task 1.3 (Katalog `/`)**: Bagian Paket Sembako, kolom cari, kartu produk (nama, harga per satuan, stok berikon dan teks, harga promo), tombol Tambah dan stepper jumlah desimal, state kosong dan habis.
- [ ] **Task 1.4 (Keranjang `/keranjang`)**: Daftar item, ubah jumlah dengan kelipatan, hapus item, subtotal, pesan error stok, keranjang kosong.
- [ ] **Task 1.5 (Checkout `/checkout`)**: Pilihan Antar atau Ambil di toko, formulir pembeli, pilihan wilayah, kolom voucher, pilihan metode pembayaran, ringkasan (subtotal, potongan, ongkir sudah termasuk biaya layanan, total), keterangan toko tutup, pesan error minimum Rp 50.000.
- [ ] **Task 1.6 (Pesanan `/pesanan` dan `/pesanan/[token]`)**: Daftar pesanan di perangkat, stepper status dengan `aria-live`, estimasi jam sampai, tombol Bayar Sekarang, rekening dan unggah bukti, Batalkan Pesanan (dialog konfirmasi), Beli Lagi.
- [ ] **Task 1.7 (FAQ `/faq`)**: Pertanyaan dan panduan pembeli (elemen buka-tutup yang bisa dipakai dengan keyboard).
- [ ] **Task 1.8 (Admin: `/admin/login`, `/admin`, `/admin/pesanan/[id]`)**: Form login, dua bagian daftar pesanan dengan lencana "Masuk di luar jam buka", detail pesanan dengan bukti transfer (dummy), tombol status, isian estimasi, Terima atau Tolak bukti, Batalkan dengan alasan.
- [ ] **Task 1.9 (Admin: `/admin/produk`, `/admin/paket`, `/admin/voucher`)**: Daftar dan dialog form tambah atau ubah, isian stok desimal, promo, isi paket, voucher.
- [ ] **Task 1.10 (Admin: `/admin/laporan`, `/admin/pengaturan`, `/admin/panduan`)**: Pemilih rentang tanggal dan tabel laporan (dummy), form pengaturan (jam, nominal gratis ongkir, tiga zona dengan wilayah, rekening), panduan admin.
- [ ] **Task 1.11 (Pemeriksaan Aksesibilitas Awal)**: Pastikan semua halaman Bab 3 punya state hover, fokus, disabled, loading, empty, dan error, terbaca pada 320 px dan zoom 200%, dan lolos axe DevTools tanpa temuan serius.

### Tahap 2: Database, Autentikasi Admin, & Logika Inti
*Tujuan: Menghidupkan semua fitur dengan PostgreSQL (Neon) dan Drizzle ORM, menggantikan seluruh data dummy.*
- [ ] **Task 2.1 (Skema & Seed)**: Terapkan skema Bab 10 (tabel `admin_users`, `store_settings`, `delivery_zones`, `products`, `bundles`, `bundle_items`, `vouchers`, `customers`, `orders`, `order_items`, `payment_proofs`, `rate_limits`) ke Neon lewat migrasi Drizzle. Seed: satu baris `store_settings`, tiga zona contoh, akun admin dari `ADMIN_EMAIL` dan `ADMIN_PASSWORD`, dan produk contoh.
- [ ] **Task 2.2 (Login Admin `/admin/login`)**: Auth.js Credentials dengan bcrypt, kunci 15 menit setelah 5 kali gagal, perlindungan semua `/admin/*` dan aksi server admin.
- [ ] **Task 2.3 (Katalog `/` dari Database)**: Daftar produk aktif dan paket aktif, pencarian `ILIKE` pada `products.name`, harga promo otomatis sesuai periode.
- [ ] **Task 2.4 (Keranjang & Validasi Server)**: Keranjang di `localStorage` (`kelontong_cart`), validasi kelipatan `qty_step` dan stok di server, perhitungan jumlah sebagai bilangan bulat per seperseribu.
- [ ] **Task 2.5 (Fungsi `calculateOrder`)**: Satu fungsi server untuk subtotal, harga promo, voucher (`vouchers`), zona dan ongkir (`delivery_zones`), gratis ongkir (`store_settings.free_shipping_threshold`), minimum Rp 50.000 (`MIN_ORDER_ANTAR`), dan total, dipakai di `/checkout` dan saat pesanan dibuat.
- [ ] **Task 2.6 (Buat Pesanan di `/checkout`)**: Transaksi tunggal: kurangi stok atomik, simpan `orders` dan `order_items` (termasuk `stock_deductions`), naikkan `vouchers.used_count`, upsert `customers`, tandai `placed_outside_hours`, buat `order_code` dan `public_token`. Pengisian otomatis alamat dari nomor HP (rate limit 10 per menit) dan penyimpanan token pesanan ke `kelontong_orders`.
- [ ] **Task 2.7 (Status & Pembatalan `/pesanan/[token]`)**: Halaman status dari database, muat ulang tiap 30 detik, pembatalan saat `menunggu_pembayaran` atau `baru` dengan pengembalian stok dan voucher lewat satu fungsi bersama, `/pesanan` dan Beli Lagi (penyesuaian stok, item habis dilewati).
- [ ] **Task 2.8 (Transfer Manual)**: Unggah bukti JPG atau PNG maks 2 MB ke `payment_proofs`, route pembaca bukti khusus admin, tombol Terima dan Tolak di `/admin/pesanan/[id]` sesuai Bab 6 Modul H.
- [ ] **Task 2.9 (Dashboard Pesanan `/admin` dan `/admin/pesanan/[id]`)**: Dua bagian daftar, transisi status sesuai Modul M (satu fungsi bersama), pembatalan dengan alasan, estimasi jam (`orders.estimated_at`), `completed_at`, pelunasan COD saat `selesai`.
- [ ] **Task 2.10 (Produk, Paket, Voucher)**: CRUD di `/admin/produk`, `/admin/paket`, `/admin/voucher` dengan validasi Modul Q, F, dan E; produk dan voucher dinonaktifkan, bukan dihapus.
- [ ] **Task 2.11 (Laporan `/admin/laporan`)**: Query pesanan `selesai` per `completed_at` (WIB), total penjualan, jumlah pesanan, dan tabel per produk atau paket.
- [ ] **Task 2.12 (Pengaturan `/admin/pengaturan`)**: Simpan `store_settings` dan `delivery_zones` (tarif, wilayah) dengan validasi wilayah unik antar zona.

### Tahap 3: Integrasi, Uji, & Deploy
*Tujuan: Menyambungkan Midtrans dan WhatsApp, menguji seluruh alur, aksesibilitas, dan heuristik, lalu rilis di Vercel.*
- [ ] **Task 3.1 (Integrasi Midtrans)**: Permintaan token Snap (`order_id` sama dengan `order_code`, `gross_amount` sama dengan `orders.total`, `expiry` 24 jam) tersimpan di `orders.snap_token`, tombol Bayar Sekarang di `/pesanan/[token]`, dan webhook `/api/midtrans/notification` dengan verifikasi `signature_key`, pencocokan nominal, idempoten, dan penanganan `settlement`, `capture`, `pending`, `expire`, `deny`, `cancel` sesuai Modul G. Uji di sandbox.
- [ ] **Task 3.2 (Integrasi WhatsApp)**: `src/lib/whatsapp.ts` dengan `WA_GATEWAY_URL` dan `WA_GATEWAY_TOKEN`, dipanggil dari fungsi transisi status, pembuatan pesanan, penolakan bukti, dan perubahan estimasi; kegagalan dicatat di log server tanpa membatalkan perubahan.
- [ ] **Task 3.3 (Uji Alur & Perbaikan)**: Uji setiap fitur di Bab 2 "Yang Dikerjakan" satu per satu (guest checkout Antar dan Ambil, desimal, ongkir dan gratis ongkir, minimum Rp 50.000, tiga metode bayar, voucher, paket, pesanan di luar jam buka, pembatalan, Beli Lagi, laporan), termasuk dua pembeli berebut stok terakhir, perbaiki error dan tampilan responsif.
- [ ] **Task 3.4 (Pengujian Aksesibilitas)**: Jalankan axe DevTools, Lighthouse (target Accessibility minimal 90), pengujian keyboard-only seluruh alur, dan screen reader NVDA dan TalkBack; perbaiki temuan WCAG 2.2 AA.
- [ ] **Task 3.5 (Heuristic Evaluation)**: Siapkan lembar evaluasi 10 heuristik Nielsen dengan severity 0 sampai 4, jalankan oleh 5 evaluator pada alur pembeli dan admin, perbaiki temuan severity 3 dan 4, dan catat sisanya beserta alasannya.
- [ ] **Task 3.6 (Bersih-bersih Kode)**: Hapus TODO, kode mati, `console.log` debug, dan data dummy yang tidak dipakai; pastikan tidak ada kunci rahasia di kode; jalankan lint dan typecheck.
- [ ] **Task 3.7 (README)**: Tulis `README.md` sesuai Panduan README di Bab 10.
- [ ] **Task 3.8 (Build & Deploy)**: Build production, deploy ke Vercel dengan semua variabel lingkungan, atur URL webhook Midtrans ke `/api/midtrans/notification`, dan uji satu pesanan penuh di lingkungan produksi.

---

## 12. Master Starter Prompt (Siap Coding untuk AI Agent)
*Salin prompt di bawah ini ke AI coding assistant seperti Claude Code atau Cursor untuk memulai pengerjaan:*
```markdown
Halo! Kamu berperan sebagai Senior Fullstack Architect dan Lead Developer.
Saya ingin membangun aplikasi "Kelontong Online" berdasarkan dokumen PRD ini.

Silakan baca file @PRD.md

ATURAN EKSEKUSI (WAJIB DIPATUHI):
1. Kerjakan per FASE (Tahap 1, Tahap 2, Tahap 3 di Bab 11). Selesaikan SATU fase penuh, semua task di dalamnya, dalam satu putaran kerja. Jangan melompat ke fase berikutnya sebelum saya mengizinkan.
2. Setelah satu fase selesai, BERHENTI. Laporkan apa yang sudah dikerjakan (daftar task, file penting, cara mengujinya) dan hal yang belum beres, lalu TUNGGU konfirmasi saya sebelum memulai fase berikutnya.
3. Pahami dokumen PRD secara menyeluruh, lalu mulai dari Tahap 1 (Task 1.1 sampai 1.11) setelah saya menyatakan siap.
4. Selalu patuhi Tech Stack, skema database, Pedoman UI/UX Design System (Bab 4), Keamanan (Bab 8), Panduan Copywriting (Bab 9), serta Larangan Kode dan Panduan README (Bab 10) yang tertulis di PRD. Aturan bisnis di Bab 6 adalah sumber kebenaran untuk status, validasi, angka, dan nama.
5. DILARANG membuat halaman placeholder atau "Sedang dalam pengembangan". Semua halaman di Bab 3 harus berisi UI penuh dengan data dummy pada Tahap 1.
6. Jangan menambah fitur di luar Bab 2 "Yang Dikerjakan".

Jika kamu sudah membaca dan memahami PRD, silakan berikan ringkasan singkat pemahamanmu dan tanyakan kesiapan saya untuk memulai Tahap 1!
```
