# Catatan Rencana 3 dan 4: petugas, kabar, admin

Dikerjakan 1 Januari 2027 di cabang `rencana-3-petugas`. Rencananya di `docs/superpowers/plans/2027-01-01-pawtner-3-petugas-admin.md`.

## Cara pakai

- **Petugas** daftar seperti pelanggan, lalu admin menambahkannya lewat emailnya. Tab Tugas muncul sendiri.
- **Admin** membuka Akun, lalu Buka admin. Bisa di HP, bisa di web.
- **Admin pertama** harus ditunjuk sekali lewat SQL Editor: `update public.profil set peran = 'admin' where id = (select id from auth.users where email = 'EMAIL');`

## Terpasang di Supabase uji (1 Januari 2027)

Kedua migrasi, jadwal `perbarui-slot`, dan admin pertama sudah terpasang di `rbuxdqxivgljmmwdymqb`. `C:\dev\pawtner` (yang dibaca HP) sudah di cabang ini. Mulai sekarang kedua migrasi itu beku: perubahan lewat berkas baru.

Dicek di sana: pelanggan biasa ditolak di 16 fungsi petugas dan admin, di tabel, dan waktu mengunggah foto kabar. Admin bisa membaca semua layarnya, mengubah paket, dan menutup satu hari libur (diuji lalu dibatalkan). Belum: petugas mengunggah foto sungguhan, dan `perbarui-slot` jalan pertama kali jam 00.05 WIB.

Untuk proyek asli nanti, urutannya sama: migrasi, baris `perbarui-slot` di `supabase/jadwal.sql`, tunjuk admin pertama, baru aplikasinya.

## Ditunda

- Notifikasi HP: pelanggan dan petugas melihat perubahan setelah membuka aplikasi (Rencana 5).
- Kamar belum bernomor. Yang dihitung cuma jumlah per tipe.
- Dijemput lebih awal atau telat tidak mengubah hitungan kamar.
- Libur hanya menutup grooming, bukan penitipan.
- Mengubah berat minimal dan maksimal paket: sembunyikan yang lama, tambah yang baru.
- Tujuan refund yang pertama dilihat admin cuma diingat selama layar Uang terbuka. Kalau aplikasinya tertutup, yang tampil tujuan terbaru.
- Pesanan yang batal sebelum dibayar ikut tampil di layar Pesanan admin.
- `skrip/berebut.mjs` meninggalkan pesanan batal tanpa pemilik di proyek uji (81 baris, anabul Satu, Dua, Tiga).

## Tinjauan akhir

Tidak ada yang Critical. Sembilan temuan, semuanya diperbaiki dengan uji yang gagal dulu. Yang paling penting: titipan yang lupa dicatat masuk sekarang masih bisa diselesaikan, salah tanda "nggak datang" bisa dibalikkan admin, dan petugas cuma bisa melihat foto serta kabar dari pesanan yang sedang diurus.
Diuji: 132 uji database, 151 uji layar, 60 putaran rebutan di Postgres asli, satu alur penuh di browser. Belum: HP asli.
