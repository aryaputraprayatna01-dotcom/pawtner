# Sambung ke Supabase

**Status 1 Januari 2027:** proyek uji `rbuxdqxivgljmmwdymqb` (Irlandia) sudah tersambung. Database dikirim lewat SQL Editor, bukan alat di laptop, dan keempat migrasinya sudah tercatat. Uji rebutan LOLOS di sana. Belum: berkas tipe (butuh `supabase login`), dan lupa sandi (templat email terkunci sampai ada SMTP sendiri). **Confirm email** sedang mati, wajib dinyalakan lagi sebelum rilis. Proyek resmi nanti dibuat di Singapura memakai langkah di bawah.

**2 Januari 2027:** mode tamu nyala (Authentication > Sign In / Providers > Allow anonymous sign-ins), dan fungsi `bayar` dikirim ulang supaya tamu tanpa email bisa bayar. Dicoba di proyek uji: masuk tamu, pesan, buka halaman Duitku, jadi akun biasa. Proyek resmi nanti perlu dua hal yang sama.

Dikerjakan sekali. Kata sandi dan token selalu diketik pemilik sendiri, jangan ditaruh di chat atau di kode.

## 1. Di [supabase.com](https://supabase.com)

1. Buat proyek `pawtner-uji`. Wilayahnya pilih Singapura, paling dekat dengan Jabodetabek.
2. Authentication, Sign In / Providers, Email: matikan **Confirm email**. Hanya selama masa uji.
3. Di layar yang sama, panjang minimal sandi: **8**.
4. Authentication, Emails, templat **Reset Password**: pastikan isinya memuat `{{ .Token }}`. Aplikasi meminta kode itu, bukan tautan. Kalau templatnya terkunci, lewati dulu sampai email resmi dipasang di Rencana 5.
5. Project Settings, API Keys: salin **Project URL** dan **publishable key**.

## 2. Di laptop

Salin `aplikasi/.env.example` jadi `aplikasi/.env`, lalu isi dua baris itu. Jangan pernah isi *secret key* atau `service_role`.

Jalankan dari folder utama proyek, satu per satu:

| Perintah | Gunanya |
|---|---|
| `npx supabase@3 login` | Masuk ke akun Supabase |
| `npx supabase@3 link` | Pilih proyek `pawtner-uji` |
| `npx supabase@3 db push --dry-run --include-seed` | Lihat dulu apa yang akan dikirim. Harusnya 4 migrasi |
| `npx supabase@3 db push --include-seed` | Kirim tabel, aturan, dan data contoh |
| `node --env-file=aplikasi/.env skrip/berebut.mjs` | Uji rebutan. Harusnya tiga baris LOLOS |
| `npx supabase@3 gen types --lang typescript --remote > aplikasi/src/lib/tipe-database.ts` | Tipe dari database asli |

Setelah itu `lihat-hp.cmd` otomatis memakai Supabase, bukan tiruannya. Lanjut ke [uji di HP asli](uji-hp.md).
