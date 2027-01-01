# Masuk sebagai tamu: rencana

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** Aplikasi bisa dipakai penuh tanpa daftar atau login, lewat tombol "Masuk sebagai tamu".

**Architecture:** Tamu adalah pengguna anonim Supabase (`signInAnonymously`), jadi perannya `authenticated` dan semua aturan RLS yang ada tetap berlaku tanpa migrasi baru. Bikin akun belakangan memakai `updateUser` di pengguna yang sama, jadi anabul dan pesanannya ikut.

**Tech Stack:** Expo Router, supabase-js, Edge Function `bayar`.

**Spec:** permintaan pemilik 2 Januari 2027: "ga harus daftar akun dan login dulu baru masuk utk pake aplikasi, bisa masuk sebagai tamu, sesuain ui/ux nya". Lanjutan dari `docs/superpowers/specs/2027-01-01-pawtner-tahap-1.md`.

## Global Constraints

- Bahasa layar: santai, sama dengan layar lain. Pesan mentah dari server tidak pernah ditampilkan.
- Tidak ada migrasi baru, tidak ada kunci rahasia di aplikasi.
- Data tamu cuma terikat ke HP atau browser itu. Ini harus dibilang ke tamu sebelum datanya bisa hilang.

## Review Focus

1. Tamu keluar: datanya tidak bisa dibuka lagi, jadi harus ada peringatan, dan pesanan yang jalan tidak boleh jadi yatim.
2. Tamu bikin akun pakai email yang sudah terdaftar: dapat kalimat yang jelas, data tamunya utuh.
3. Mode tamu belum dinyalakan di Supabase: dapat kalimat yang jelas.
4. Tamu tidak punya email, sedangkan Duitku mewajibkannya.
5. Habis bikin akun, layar langsung berubah jadi akun biasa tanpa muat ulang.

### Task 1: Server menerima tamu

**Files:** Modify `supabase/functions/_bersama/alur.ts`, `db-uji/server.ts`, `supabase/config.jsonc`; Test `db-uji/duitku.test.ts`

- [ ] Uji: `layaniBayar` dengan `email: ''` mengirim `email: 'tamu@example.com'` ke Duitku. Expected: gagal dulu.
- [ ] `mulai` memakai `akun.email || 'tamu@example.com'` (domain yang dicadangkan, tidak ada kotak suratnya).
- [ ] Tiruan laptop: `signup` tanpa email membuat tamu, `PUT user` dengan email mengubahnya jadi akun, email terpakai ditolak `email_exists`.
- [ ] `enable_anonymous_sign_ins: true` di config. Uji: `npm run uji` di `db-uji/`. Expected: semua lulus.

### Task 2: Pintu masuk tamu

**Files:** Modify `aplikasi/src/fitur/akun/aksi.ts`, `Hukum.tsx`, `lib/galat.ts`, `app/(masuk)/masuk.tsx`, `uji/tiruan.tsx`; Test `fitur/akun/akun.test.tsx`

**Produces:** `masukTamu(): Promise<void>`, `bikinAkun(isi: Pendaftar): Promise<void>`

- [ ] Uji: pencet "Masuk sebagai tamu" membuka Beranda; kalau server menolak `anonymous_provider_disabled`, muncul "Mode tamunya lagi mati. Masuk atau daftar dulu, ya."; `bikinAkun` mengirim email rapi, sandi, dan nama, lalu menyimpan nama ke profil.
- [ ] Layar masuk: tombol tamu paling atas, form email di bawahnya dengan judul "Udah punya akun?".

### Task 3: Layar buat tamu

**Files:** Create `aplikasi/src/fitur/akun/FormDaftar.tsx`, `fitur/akun/AjakAkun.tsx`, `app/(pelanggan)/bikin-akun.tsx`; Modify `app/(masuk)/daftar.tsx`, `app/(pelanggan)/(tab)/akun.tsx`, `app/(pelanggan)/pesanan/[id].tsx`, `situs/halaman/privasi.html`, `situs/halaman/hapus-akun.html`

**Consumes:** `bikinAkun`, `hapusAkun`, `sesi.user.is_anonymous`

- [ ] Uji: tab Akun tamu menampilkan ajakan bikin akun, tidak ada "Keluar" dan "Hapus akun"; keluar dari mode tamu minta konfirmasi lalu menghapus data tamu di server; bikin akun mengubah layar jadi akun biasa; email terpakai dapat kalimat jelas; rincian pesanan lunas mengajak tamu bikin akun, pelanggan biasa tidak.

## Penutup

- [ ] `db-uji` dan `aplikasi`: uji, tipe, lint bersih. Dicoba di browser dengan tiruan laptop.
- [ ] Supabase uji: nyalakan anonymous sign-ins, kirim fungsi `bayar`. Perlu izin pemilik.
- [ ] Gabung ke `main`, unggah ke GitHub dan Vercel (sudah diminta pemilik).
