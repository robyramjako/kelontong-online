# Audit aksesibilitas dan usability Kelontong Online

Task 1.11, Tahap 1 PRD. Audit mencakup 16 halaman pembeli dan admin, termasuk detail produk yang ditautkan dari katalog. Pemeriksaan memakai Chrome, data uji terisolasi, axe-core, Lighthouse, keyboard, dan inspeksi kontras. Status pada tabel berlaku untuk halaman dan keadaan yang diperiksa. NVDA dan TalkBack belum diuji pada perangkat.

## Keadaan halaman

Keadaan memuat dan gagal pada navigasi server memakai skeleton dan tindakan **Coba lagi**. Halaman statis seperti FAQ dan panduan memakai keadaan buka-tutup. Keadaan kosong data dan tombol nonaktif diterapkan saat bermakna.

| Halaman | Bukti keadaan dan pemulihan |
|---|---|
| Katalog `/` | Skeleton, hasil, kosong dengan reset, galat jaringan dan pengambilan ulang, serta tombol mati saat stok habis. |
| Detail produk `/produk/[id]` | Harga dan satuan, stepper, konfirmasi penambahan, stok habis, serta pesan produk tidak ditemukan. |
| Keranjang `/keranjang` | Barang, keranjang kosong dengan tautan katalog, pesan stok, dan tindakan checkout nonaktif saat jumlah tidak valid. |
| Checkout `/checkout` | Ringkasan sedang dihitung, keranjang kosong, kirim sedang berjalan, dan ringkasan galat yang menaut ke kolom. |
| Pesanan Saya `/pesanan` | Daftar memuat, riwayat, daftar kosong, galat dengan pengambilan ulang, dan Beli Lagi. |
| Status pesanan `/pesanan/[token]` | Stepper, pembatalan terkonfirmasi, unggah bukti, galat unggah, dan pemulihan bila pembaruan status gagal. |
| FAQ `/faq` | Pertanyaan dapat dibuka dan ditutup dengan keyboard. |
| Login `/admin/login` | Kolom wajib, indikator proses, galat terkait kedua kolom, dan alamat email tetap terisi. |
| Dashboard `/admin` | Daftar perlu ditangani dan daftar selesai atau dibatalkan memiliki pesan kosong. |
| Detail pesanan admin `/admin/pesanan/[id]` | Status dan estimasi, verifikasi bukti, tombol nonaktif saat perubahan berlangsung, alasan pembatalan, dan data tidak ditemukan. |
| Produk `/admin/produk` | Daftar, filter tanpa hasil, reset filter, serta dialog dengan keadaan menyimpan dan galat terkait kolom. |
| Paket `/admin/paket` | Daftar atau pesan kosong, dialog, validasi isi, dan kontrol yang menyesuaikan jumlah baris. |
| Voucher `/admin/voucher` | Daftar atau pesan kosong, pemakaian kuota, dialog, dan validasi kode serta nilai. |
| Laporan `/admin/laporan` | Ringkasan dan tabel, rentang kosong, serta galat tanggal terbalik. |
| Pengaturan `/admin/pengaturan` | Formulir, keadaan menyimpan, galat terkait kolom, dan pengumuman hasil. |
| Panduan `/admin/panduan` | Pertanyaan buka-tutup dan tautan langsung ke tugas terkait. |

## 10 heuristik Nielsen

| Heuristik | Status | Bukti halaman | Perbaikan |
|---|---|---|---|
| Visibilitas status sistem | Terpenuhi pada alur uji | Katalog menandai proses memuat. Checkout menandai penghitungan. Status pesanan menampilkan tahapan. | Menambahkan konfirmasi di detail produk dan umpan balik saat penyegaran status gagal. |
| Kesesuaian dengan dunia nyata | Terpenuhi pada alur uji | Katalog dan keranjang memakai rupiah dan satuan sehari-hari. Checkout memakai istilah antar atau ambil. | Detail menampilkan harga per satuan, sisa stok, dan kelipatan jual dengan koma desimal. |
| Kendali dan kebebasan pengguna | Terpenuhi pada alur uji | Reset katalog, hapus isi keranjang, dan pembatalan memakai dialog konfirmasi. | Escape menutup menu dan mengembalikan fokus. Detail menyediakan tautan ke katalog dan keranjang. |
| Konsistensi dan standar | Terpenuhi pada alur uji | Tombol, input, dialog, dan lencana memakai komponen bersama di area pembeli dan admin. | Menyamakan batas kontrol, indikator fokus, dan pesan kolom. |
| Pencegahan galat | Terpenuhi pada alur uji | Detail dan keranjang membatasi jumlah. Checkout memvalidasi harga, stok, dan minimum belanja di server. | Menonaktifkan penambahan di detail saat stok tak cukup dan memperjelas pilihan aktif di checkout dengan ikon. |
| Pengenalan alih-alih mengingat | Terpenuhi pada alur uji | Kategori, cara menerima, wilayah, satuan, dan status terlihat saat dibutuhkan. | Login mempertahankan email saat percobaan gagal. Detail menampilkan kelipatan jual di dekat stepper. |
| Fleksibilitas dan efisiensi penggunaan | Terpenuhi pada alur uji | Pencarian, filter, Tambah dari katalog, Beli Lagi, dan menu kategori dengan tombol panah. | Menata menu kategori agar dapat digunakan tanpa menutupi tautan produk. |
| Desain estetis dan minimalis | Terpenuhi pada alur uji | Ringkasan checkout dan laporan mengutamakan informasi yang diperlukan untuk mengambil keputusan. | Membungkus teks panjang pada konten dan dialog serta menjaga ilustrasi produk bersifat dekoratif. |
| Mengenali, mendiagnosis, dan pulih dari galat | Terpenuhi pada alur uji | Checkout menaut ke kolom. Katalog memiliki Coba lagi. Login dan unggah menampilkan pesan spesifik. | Menautkan galat stok, paket, voucher, unggah, dan tindakan admin ke kolom. Menambahkan tindakan pemulihan halaman dan status. |
| Bantuan dan dokumentasi | Terpenuhi pada alur uji | FAQ dan panduan admin dapat dibuka dengan keyboard dan memiliki tautan ke tugas terkait. | Mempertahankan tautan kontekstual dan menggunakan kontrol buka-tutup native. |

Acuan [10 Usability Heuristics for User Interface Design, Nielsen Norman Group](https://www.nngroup.com/articles/ten-usability-heuristics/).

## WCAG 2.2 AA

| Kriteria | Status | Bukti halaman | Perbaikan |
|---|---|---|---|
| Kontras teks dan komponen, 1.4.3 dan 1.4.11 | Lulus pada sampel | Teks CTA putih pada hijau utama 5,04:1, teks sekunder pada putih 7,58:1, fokus hijau pada putih 7,06:1, serta fokus madu pada header hijau 8,21:1. | Mempertegas garis filter dan masukan stepper. Pemeriksaan otomatis yang memerlukan tinjauan manual mencakup pseudo-elemen dekoratif dan latar saat elemen saling menutupi. |
| Warna sebagai petunjuk, 1.4.1 | Lulus pada alur uji | Stok habis dan status pesanan memakai teks dan ikon. | Menambahkan ikon centang pada cara menerima yang aktif di checkout. |
| Reflow dan perbesaran, 1.4.4 dan 1.4.10 | Lulus pada cakupan uji | Semua jenis halaman pada viewport 320 CSS px dan zoom asli Chrome 200%. | Membungkus teks panjang, memperbaiki menu, dan melepas sticky header pada tinggi viewport terbatas. |
| Keyboard dan fokus, 2.1.1, 2.4.7 dan 2.4.11 | Lulus pada alur uji | Tab di katalog dan checkout, menu kategori dan admin, serta dialog pembatalan dan etalase. | Mengatur ruang untuk header dan navigasi tetap, mengembalikan fokus saat Escape, dan memindahkan menu kategori ke alur dokumen. |
| Ukuran target, 2.5.8 | Lulus pada cakupan uji | Tautan logo admin, checkbox Aktif, kartu produk, dan menu kategori yang terbuka. | Memperbesar logo dan checkbox serta menghilangkan tumpang tindih menu dengan tautan produk. |
| Struktur, label dan nama, 1.3.1, 2.4.6 dan 4.1.2 | Lulus pada cakupan uji | Heading, navigasi, tabel laporan, dialog, kontrol jumlah, dan kolom checkout. | Memberi nama pada keluaran stepper dan memakai heading serta pesan 404 pada detail produk. |
| Galat dan instruksi, 3.3.1–3.3.3 | Lulus pada alur uji | Checkout, login, unggah bukti, estimasi dan alasan pembatalan, serta dialog etalase. | Menghubungkan pesan dengan `aria-describedby` dan menandai kolom terkait dengan `aria-invalid`. |
| Pesan status, 4.1.3 | Lulus pada pemeriksaan browser | Ringkasan checkout, status toko, stepper pesanan, dan konfirmasi keranjang. | Menambahkan pengumuman untuk penambahan dari detail dan pembaruan status pesanan. |

Acuan [WCAG 2.2, W3C](https://www.w3.org/TR/WCAG22/) dan [panduan Reflow, W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow).

## Hasil pengujian

- `npm run lint` dan `npm run build` lulus dengan kode keluar 0.
- axe-core 4.14.1 menjalankan 38 pemeriksaan halaman atau keadaan pada viewport 320 CSS px. Hasilnya 0 pelanggaran, termasuk 0 serius dan 0 kritis. Pemeriksaan mencakup menu terbuka, validasi formulir, dialog, serta katalog dalam keadaan memuat, kosong, dan galat. Kontras yang tidak dapat diputuskan alat dan isolasi fokus modal ditinjau terpisah.
- Zoom asli Chrome 200% terkonfirmasi melalui rasio piksel perangkat 2. Sebanyak 21 keadaan diperiksa ulang. Pada pengujian 320 px dan 200%, percobaan menggulir mendatar menghasilkan perpindahan 0 px dan pemeriksaan elemen teks tidak menemukan pemotongan.
- Navigasi Tab di katalog dan checkout tidak menemukan fokus yang tersembunyi atau tanpa cincin fokus dalam urutan yang diperiksa. Escape menutup menu dan dialog. Fokus tetap di dalam dialog admin saat diuji dengan Tab dan Shift+Tab. Nama “Nama penerima” diperiksa di pohon aksesibilitas Chrome.
- Lighthouse 13.9.1 memberi skor aksesibilitas katalog 100/100. Uji aplikasi memakai penyimpanan pesanan sementara.

Acuan alat [axe-core API, Deque](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md).
