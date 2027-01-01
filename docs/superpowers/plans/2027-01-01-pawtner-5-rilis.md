# Rencana 5: Rilis

> **Untuk pelaksana:** kerjakan per tugas dengan superpowers:executing-plans. Tandai tiap langkah.

**Goal:** semua yang dibutuhkan Play Store dan App Store dari sisi kode siap di laptop, dan yang tersisa buat pemilik cuma yang memang harus dia sendiri (akun toko, data usaha, kunci).

**Architecture:** satu aplikasi Expo yang sama, dibangun di server Expo (EAS). Situs kecil statis untuk privasi, syarat, dan hapus akun. Notifikasi dikirim langsung dari Postgres lewat `pg_net` ke Expo Push Service, tanpa Edge Function baru.

**Tech Stack:** Expo SDK 58, `expo-notifications`, Supabase, HTML polos.

**Spec:** `docs/superpowers/specs/2027-01-01-pawtner-tahap-1.md`

## Keputusan

| Hal | Keputusan | Kalau salah |
|---|---|---|
| Nama paket | `id.pawtner.app` di Android dan iPhone | Bebas diganti **sampai** unggahan pertama ke toko, sesudah itu tidak bisa |
| Bangun aplikasi | EAS, tanpa Android Studio dan Mac | Paket gratis antre lebih lama |
| Ikon | Kalung merah dengan liontin kuning, bentuk yang sudah ada di Beranda | Ganti satu berkas SVG di `skrip/gambar.mjs` |
| Notifikasi | Expo Push Service, dari trigger database | Kirim ulang tidak ada: notifikasi yang gagal hilang, isinya tetap ada di aplikasi |
| Mode bayar | `DUITKU_MODE` wajib diisi `uji` atau `asli`. Kosong berarti fungsi bayar menolak jalan | Proyek uji perlu satu kunci baru |
| Data usaha | Satu berkas `situs/usaha.json`. Situs menolak dibangun selagi masih kosong | - |
| Janji ke pelanggan | Permintaan hapus data lewat email dijawab paling lama 3 x 24 jam | Ganti di `situs/usaha.json` |

Di luar rencana ini: bahasa Inggris, mode gelap, chat, pembaruan lewat udara (EAS Update), pemantau galat.

## Global Constraints

- Semua migrasi sampai `20270107000001` beku. Yang baru: `20270108000001_notifikasi.sql`.
- RLS di semua tabel, fungsi `security definer` dengan `search_path = ''`, `revoke` lalu `grant` satu-satu.
- Notifikasi tidak pernah menggagalkan pesanan, pembayaran, atau kabar.
- Isi notifikasi tanpa nomor rekening, alamat, dan nomor HP.
- Di Expo Go (HP pemilik sekarang) notifikasi dimatikan diam-diam, aplikasinya tetap jalan.
- Teks Indonesia santai. Tidak ada teks contoh yang lolos ke situs atau toko.
- Kunci rahasia tidak pernah masuk git.

## Review Focus

1. Mode bayar salah: server `asli` harus menolak `exp://` dan `localhost`, server tanpa mode harus menolak jalan.
2. `pg_net` mati atau tidak ada: pembayaran dan kabar tetap tersimpan.
3. HP dipakai dua akun bergantian: notifikasi akun lama tidak sampai ke akun baru.
4. Izin notifikasi ditolak: tidak ditanya terus, dan ada jalan ke pengaturan HP.
5. Ketuk notifikasi waktu aplikasi mati, atau isinya alamat luar: buka layar yang benar, alamat luar diabaikan.
6. Situs dan kebijakan privasi cocok dengan data yang benar-benar disimpan aplikasi.

---

### Task 1: Jati diri aplikasi

**Files:** Create `skrip/gambar.mjs`, `skrip/siap-rilis.mjs`, `aplikasi/eas.json`, `toko/`. Modify `aplikasi/app.json`, `aplikasi/assets/images/*`. Delete `aplikasi/assets/expo.icon`.

**Interfaces:** Produces `node skrip/siap-rilis.mjs` → satu baris per syarat, keluar 1 kalau ada yang kurang.

- [ ] `siap-rilis.mjs` ditulis dulu, dijalankan: gagal di ikon bawaan, nama paket, izin, `eas.json`.
- [ ] `gambar.mjs` menggambar satu SVG lewat Chrome: `icon` 1024, `android-icon-foreground/background` 1024, `android-icon-monochrome`, `splash-icon`, `favicon`, `notif` 96 putih, `toko/ikon-512`, `toko/sampul-1024x500`.
- [ ] `app.json`: `android.package` dan `ios.bundleIdentifier` `id.pawtner.app`; `android.blockedPermissions` `SYSTEM_ALERT_WINDOW`; `ios.config.usesNonExemptEncryption` `false`; `ios.icon` dihapus supaya memakai `icon`.
- [ ] `eas.json`: `appVersionSource` `remote`; profil `coba` (apk, `internal`) dan `production` (`app-bundle`, `autoIncrement`).
- [ ] Cek dengan `expo config --type introspect`: izin Android tinggal yang dipakai.

### Task 2: Pembayaran asli

**Files:** Modify `supabase/functions/_bersama/{alur,supabase}.ts`, `supabase/functions/duitku-kabar/index.ts`. Test `db-uji/duitku.test.ts`.

**Interfaces:** `Alat.asli: boolean`; `balikKe(url: URL, asli: boolean): string | null`; `bacaMode(v: string | undefined): boolean` melempar `DUITKU_MODE harus uji atau asli`.

- [ ] Uji gagal dulu: `asli` memakai `api-prod.duitku.com` dan `passport.duitku.com`; `uji` memakai sandbox; `balikKe` `asli` hanya menerima `pawtner://`; `bacaMode(undefined)` dan `bacaMode('produksi')` melempar.
- [ ] Implementasi, semua uji hijau.

### Task 3: Situs dan tautan hukum

**Files:** Create `situs/{usaha.json,bangun.mjs,gaya.css,index.html,privasi.html,syarat.html,hapus-akun.html,email-jadi.html}`, `aplikasi/src/lib/situs.ts`. Modify `daftar.tsx`, `(tab)/akun.tsx`, `.env.example`.

**Interfaces:** `node situs/bangun.mjs [--contoh]` → `situs/jadi/`; gagal kalau ada isian kosong atau `{{` tersisa. `SITUS: string | undefined` dari `EXPO_PUBLIC_SITUS`; `bukaSitus(halaman: 'privasi' | 'syarat')`.

- [ ] Uji aplikasi gagal dulu: Daftar menulis "Dengan daftar, kamu setuju sama Syarat dan Kebijakan privasi" dengan dua tautan; Akun punya dua baris itu; tanpa `EXPO_PUBLIC_SITUS` tidak ada tautan mati.
- [ ] Isi privasi diturunkan dari kolom tabel yang ada, bukan dari contoh umum.
- [ ] `bangun.mjs` tanpa `--contoh` gagal dan menyebut isian yang kosong.

### Task 4: Notifikasi, database

**Files:** Create `supabase/migrations/20270108000001_notifikasi.sql`, `db-uji/notifikasi.test.ts`. Modify `db-uji/siapkan.ts` (tiruan `net.http_post`), `supabase/jadwal.sql`.

**Interfaces:** `daftar_perangkat(p_token text)`, `lepas_perangkat(p_token text)`; internal `kirim_notif(p_ke uuid[], p_judul text, p_isi text, p_url text)`; jadwal `ingatkan_besok()` tiap 09.00 WIB.

| Kejadian | Ke | Alamat |
|---|---|---|
| Kabar baru | pemilik pesanan | `/pesanan/<id>` |
| Lunas | pemilik pesanan, semua admin | `/pesanan/<id>`, `/admin/pesanan` |
| Grooming selesai | pemilik pesanan | `/pesanan/<id>` |
| Refund dibuat | semua admin | `/admin/uang` |
| Refund terkirim | pemilik pesanan | `/pesanan/<id>` |
| Vaksin ditolak | pemilik anabul | `/anabul` |
| Ditunjuk admin | petugas itu | `/tugas` |
| Besok jadwalnya | pemilik pesanan | `/pesanan/<id>` |

- [ ] Uji gagal dulu untuk tiap baris tabel, ditambah: `net` rusak tidak menggagalkan kabar dan pembayaran; token pindah akun; token lama 90 hari dilewati; pelanggan tidak bisa membaca `perangkat` atau memanggil `kirim_notif`; hapus akun menghapus perangkat.
- [ ] Implementasi, semua uji hijau.

### Task 5: Notifikasi, aplikasi

**Files:** Create `aplikasi/src/fitur/notif/{data.ts,Ajak.tsx,notif.test.tsx}`. Modify `(pelanggan)/_layout.tsx`, `pesanan/[id].tsx`, `(tab)/tugas.tsx`, `admin/index.tsx`, `fitur/akun/aksi.ts`, `app.json`.

**Interfaces:** `siapkanNotif(minta: boolean): Promise<'nyala' | 'belum' | 'ditolak' | 'tidak_bisa'>`, `lepasNotif(): Promise<void>`, `useNotif()`, `<Ajak teks />`.

- [ ] Uji gagal dulu: di Expo Go pustakanya tidak pernah dimuat; `Ajak` minta izin lalu mendaftarkan token; ditolak menampilkan tombol ke pengaturan; `keluar` melepas token, dan tetap keluar walau internet putus; ketukan membuka alamat yang diawali `/` saja.
- [ ] Implementasi, semua uji hijau.

### Task 6: Bahan toko dan panduan pemilik

**Files:** Create `docs/rilis.md`, `docs/toko.md`, `docs/teks-kesehatan.md`, `toko/layar-*.png`.

- [ ] `toko.md`: nama maksimal 30 huruf, deskripsi pendek 80, lengkap 4000, subjudul iPhone 30, kata kunci 100, jawaban Data safety dan App Privacy. Panjangnya dicek `siap-rilis.mjs`.
- [ ] `teks-kesehatan.md`: semua teks kesehatan di aplikasi, lengkap dengan letaknya, kolom kosong buat dokter hewan.
- [ ] `rilis.md`: urutan langkah pemilik, dari daftar akun sampai uji tertutup 12 orang 14 hari.
- [ ] `toko/layar-*.png`: tangkapan layar ukuran HP dari data contoh.
