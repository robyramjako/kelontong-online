# Kelontong Online

Kelontong Online adalah aplikasi belanja kebutuhan harian untuk satu toko kelontong. Pembeli bisa memesan secara daring dan memilih diantar kurir toko atau diambil sendiri.

![Beranda Kelontong Online dengan promo, pencarian, dan kategori katalog](docs/images/beranda.png)

## Fitur pembeli

- Katalog dengan pencarian, filter kategori, promo, dan paket sembako.
- Keranjang dengan satuan desimal dan validasi stok serta harga dari server.
- Checkout sebagai tamu atau dengan akun. Pilih antar ke rumah atau ambil di toko, gunakan voucher, dan lihat ongkir serta total sebelum memesan.
- COD, transfer manual dengan unggah bukti, dan pembayaran online simulasi.
- Pelacakan status, pembatalan sebelum pesanan diproses, dan Beli Lagi.
- Akun opsional dengan email dan kata sandi, reset melalui email, alamat tersimpan, dan riwayat pesanan.

## Fitur admin

- Login admin, dasbor pesanan dengan pencarian dan filter, serta detail pesanan.
- Perubahan status dan estimasi, verifikasi bukti transfer, dan pembatalan dengan alasan.
- Pengelolaan produk, stok, promo, paket sembako, dan voucher.
- Laporan penjualan berdasarkan rentang tanggal, pengaturan jam buka dan zona pengantaran, serta panduan admin.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Aplikasi web | Next.js App Router, TypeScript, Tailwind CSS |
| Data toko dan pesanan | Neon PostgreSQL dan Drizzle ORM |
| Login admin | Auth.js Credentials |
| Login pembeli | Firebase Authentication |

## Menjalankan secara lokal

Siapkan Node.js 24, npm, satu branch Neon untuk pengembangan, dan proyek Firebase dengan penyedia Email/Password aktif. [Panduan Firebase Authentication](https://firebase.google.com/docs/auth/web/password-auth).

1. Pasang dependensi dari folder proyek.

   ~~~bash
   npm ci
   ~~~

2. Salin `.env.example` menjadi `.env.local` dan isi variabel yang diperlukan. Gunakan `cp .env.example .env.local` di Bash atau `Copy-Item .env.example .env.local` di PowerShell. Simpan nilai pribadi di `.env.local`.
3. Jalankan migrasi dan isi data awal pada branch Neon yang dipilih. Seed menyiapkan pengaturan toko, zona antar, produk, paket, voucher, dan akun admin awal.

   ~~~bash
   npm run db:migrate
   npm run db:seed
   ~~~

4. Jalankan server pengembangan.

   ~~~bash
   npm run dev
   ~~~

   Buka [beranda](http://localhost:3000) atau [login admin](http://localhost:3000/admin/login). Masuk sebagai admin dengan akun yang dibuat oleh seed.

## Variabel lingkungan

**Diperlukan**

| Nama | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Koneksi ke branch Neon. |
| `AUTH_SECRET` | Rahasia sesi Auth.js admin. |
| `ADMIN_EMAIL` | Email akun admin awal untuk seed. |
| `ADMIN_PASSWORD` | Kata sandi akun admin awal untuk seed. |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Web API Key Firebase untuk autentikasi pembeli. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Identitas proyek Firebase untuk verifikasi token pembeli. |

**Opsional dalam template**

| Nama | Kegunaan |
| --- | --- |
| `AUTH_URL` | Origin aplikasi jika Auth.js memerlukan pengaturan host eksplisit. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Domain autentikasi dari konfigurasi aplikasi web Firebase. |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Nama bucket dari konfigurasi aplikasi web Firebase. |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | ID pengirim dari konfigurasi aplikasi web Firebase. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | ID aplikasi web Firebase. |

## Struktur folder

| Jalur | Isi |
| --- | --- |
| `src/app/` | Halaman pembeli, panel admin, dan rute API. |
| `src/components/` | Komponen antarmuka pembeli dan admin. |
| `src/lib/` | Tipe data dan logika bersama. |
| `src/server/` | Logika server untuk autentikasi, katalog, keranjang, pesanan, dan laporan. |
| `src/db/` | Skema Drizzle serta perintah migrasi dan seed. |
| `drizzle/` | Migrasi SQL dan metadata Drizzle. |
| `docs/images/` | Tangkapan layar untuk dokumentasi. |

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan. |
| `npm run lint` | Memeriksa kode dengan ESLint. |
| `npm run build` | Membuat build produksi. |
| `npm run start` | Menjalankan build produksi. |
| `npm run db:generate` | Membuat migrasi SQL dari perubahan skema Drizzle. |
| `npm run db:migrate` | Menerapkan migrasi ke Neon. |
| `npm run db:seed` | Mengisi data awal dan membuat akun admin awal. |

## Simulasi dan deploy

Pembayaran Midtrans disimulasikan di aplikasi. Notifikasi WhatsApp otomatis juga berada dalam lingkup simulasi sesuai [PENYESUAIAN.md](PENYESUAIAN.md). [PRD.md](PRD.md) menjelaskan alur dan aturan bisnis proyek.

Untuk deploy, impor repo sebagai proyek Next.js di Vercel, atur variabel lingkungan pada proyek, dan jalankan migrasi serta seed ke branch Neon tujuan sebelum menggunakan aplikasi. Verifikasi mode simulasi saat menguji checkout dari deployment tersebut. [Panduan Next.js di Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Variabel lingkungan Vercel](https://vercel.com/docs/environment-variables).
