# Pawtner

Aplikasi perawatan kucing dan anjing di Jabodetabek: pesan, bayar, petugas datang ke rumah. Satu kode buat Android, iPhone, dan web.

**Coba di browser:** https://pawtner-weld.vercel.app

Masih versi coba. Servernya server uji dan uangnya pura-pura.

<p>
  <img src="toko/layar-1.png" width="19%" alt="Tangkapan layar Pawtner 1">
  <img src="toko/layar-2.png" width="19%" alt="Tangkapan layar Pawtner 2">
  <img src="toko/layar-3.png" width="19%" alt="Tangkapan layar Pawtner 3">
  <img src="toko/layar-4.png" width="19%" alt="Tangkapan layar Pawtner 4">
  <img src="toko/layar-5.png" width="19%" alt="Tangkapan layar Pawtner 5">
</p>

## Isi

| Folder | Isi |
|---|---|
| `aplikasi/` | Aplikasi Expo: pelanggan, petugas, dan admin |
| `supabase/` | Migrasi database, fungsi server, jadwal otomatis, data contoh |
| `db-uji/` | Uji aturan database, dan tiruan Supabase di laptop |
| `situs/` | Halaman usaha, privasi, dan syarat |
| `skrip/` | Unggah web, cek siap rilis, gambar toko |
| `toko/` | Gambar buat halaman toko aplikasi |
| `acuan/` | Desain yang disetujui dan sumber ilmiahnya (`SUMBER.md`) |
| `docs/` | Spesifikasi, rencana, catatan, daftar uji HP |

## Menjalankan

Pertama kali di komputer baru: `npm install` di `db-uji/` dan `aplikasi/`.

**Di layar komputer:** klik dua kali `lihat-hp.cmd`. Selama `aplikasi/.env` belum ada, yang dipakai tiruan Supabase di laptop, dan akun contohnya ada di `db-uji/contoh.json`. Datanya hilang tiap tiruan itu ditutup.

**Pakai server Supabase:** salin `aplikasi/.env.example` jadi `aplikasi/.env`, lalu isi. Langkahnya di `docs/sambung-supabase.md`.

**Uji:** `npm run uji` di `db-uji/` dan `aplikasi/`. Di `aplikasi/` ada juga `npm run cek` (tipe) dan `npm run lint`.

**Unggah web:** `node skrip/web.mjs`.

**Rilis aplikasi:** `docs/rilis.md`.
