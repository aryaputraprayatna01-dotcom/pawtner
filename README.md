# Pawtner

Aplikasi perawatan kucing dan anjing di Jabodetabek. Satu kode buat Android dan iPhone.

| Folder | Isi |
|---|---|
| `aplikasi/` | Aplikasi Expo |
| `supabase/` | Migrasi database dan data contoh |
| `db-uji/` | Uji aturan database, dan tiruan Supabase di laptop |
| `skrip/` | Uji rebutan tempat ke Supabase sungguhan |
| `acuan/` | Desain yang disetujui dan sumber ilmiahnya (`SUMBER.md`) |
| `docs/` | Spesifikasi, rencana, daftar uji HP |

**Lihat aplikasinya di layar komputer:** klik dua kali `lihat-hp.cmd`. Selama `aplikasi/.env` belum ada, yang dipakai tiruan Supabase di laptop, dan akun contohnya ada di `db-uji/contoh.json`. Datanya hilang tiap tiruan itu ditutup.

**Uji:** `npm run uji` di `db-uji/` dan `aplikasi/`. Di `aplikasi/` ada juga `npm run cek` (tipe) dan `npm run lint`.

**Pertama kali di komputer baru:** `npm install` di `db-uji/` dan `aplikasi/`.
