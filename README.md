<div align="center">

# 🌿 Smart Desa Nusantara

### Layanan desa dalam satu ekosistem digital

Platform yang menghubungkan warga, pemerintah desa, dan pelaku UMKM melalui aplikasi yang mudah diakses dari ponsel maupun desktop.

<a href="https://github.com/Kader2637/smartdesanusantara.web-mobile">
  <img alt="Repository aplikasi warga" src="https://img.shields.io/badge/Aplikasi-Warga-147D64?style=for-the-badge">
</a>
<a href="https://github.com/Kader2637/smart-desa-nusantara">
  <img alt="Repository aplikasi admin" src="https://img.shields.io/badge/Dashboard-Admin%20%26%20UMKM-173B66?style=for-the-badge">
</a>

<br />

![Next.js](https://img.shields.io/badge/Next.js-16.5.1-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?logo=supabase&logoColor=white)

</div>

---

## Tentang proyek

**Smart Desa Nusantara** adalah ekosistem layanan digital desa yang terdiri dari dua aplikasi terpisah dan terhubung ke backend Supabase yang sama.

| Aplikasi | Untuk siapa | Repository |
| --- | --- | --- |
| **Smart Desa Warga** *(repository ini)* | Warga desa: mengakses layanan, menyampaikan aspirasi, mengurus surat, dan berbelanja produk lokal. | [Buka aplikasi warga](https://github.com/Kader2637/smartdesanusantara.web-mobile) |
| **Smart Desa Admin** | Admin desa dan penjual UMKM: mengelola layanan, informasi, warga, pengajuan, serta operasional toko. | [Buka dashboard admin](https://github.com/Kader2637/smart-desa-nusantara) |

```mermaid
flowchart LR
    W[📱 Smart Desa Warga] <-->|Data & layanan| S[(Supabase<br/>Database · Auth · Storage · Realtime)]
    A[🖥️ Smart Desa Admin] <-->|Pengelolaan| S
    W <-->|Informasi & transaksi| A
```

## Fitur aplikasi warga

- **Beranda** — ringkasan aktivitas dan akses cepat ke layanan desa.
- **Surat online** — ajukan surat dan pantau status pengajuan.
- **Aspirasi warga** — kirim laporan atau aspirasi beserta lampiran.
- **Pasar desa** — jelajahi produk UMKM, buat pesanan, dan lihat riwayat transaksi.
- **Kabar desa** — baca informasi dan berita terbaru.
- **Chat layanan** — komunikasi langsung untuk mendapatkan bantuan.
- **Profil warga** — kelola informasi akun dan data profil.
- **Pembaruan realtime** — data yang sedang dilihat diperbarui otomatis saat ada perubahan di Supabase.

Dashboard admin dan penjual memiliki fitur pengelolaan warga, surat, aspirasi, berita, banner, chat, marketplace, produk, pesanan, dan laporan. Lihat detailnya di [repository Smart Desa Admin](https://github.com/Kader2637/smart-desa-nusantara).

## Teknologi

| Area | Teknologi |
| --- | --- |
| Web | Next.js App Router, React, TypeScript |
| UI | Tailwind CSS, Lucide React |
| Backend | Supabase PostgreSQL, Auth, Storage, Realtime |
| State | Zustand |
| Form & validasi | React Hook Form, Zod |

## Menjalankan aplikasi warga

### Persiapan

- Node.js dan npm
- Project Supabase yang sudah dikonfigurasi untuk aplikasi

### Instalasi

```bash
git clone https://github.com/Kader2637/smartdesanusantara.web-mobile.git smart-desa-warga
cd smart-desa-warga
npm install
```

Buat file `.env.local` di root project:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Jalankan server pengembangan:

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

### Mengaktifkan pembaruan realtime

Jalankan [`supabase_realtime_setup.sql`](./supabase_realtime_setup.sql) di **Supabase SQL Editor** agar tabel publik dapat mengirim perubahan realtime. Jalankan kembali script tersebut setelah menambahkan tabel publik baru. Kebijakan Row Level Security Supabase tetap mengatur data yang dapat diterima setiap pengguna.

## Perintah yang tersedia

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Membuat build produksi |
| `npm run start` | Menjalankan build produksi |
| `npm run lint` | Menjalankan ESLint |

## Struktur aplikasi

```text
src/
├── app/          # Halaman dan route aplikasi
├── components/   # Komponen UI bersama
├── lib/supabase/ # Client dan middleware Supabase
└── store/        # State aplikasi dan keranjang
```

## Kontribusi

Kontribusi, laporan bug, dan ide pengembangan sangat terbuka. Silakan buat **Issue** atau **Pull Request** di repository ini. Untuk perubahan pada dashboard admin, gunakan [repository Smart Desa Admin](https://github.com/Kader2637/smart-desa-nusantara).

---

<div align="center">

Dibuat untuk mendukung layanan desa yang lebih dekat, cepat, dan terhubung.

</div>
