# Catatan Rencana 3 dan 4: petugas, kabar, admin

Dikerjakan 1 Januari 2027 di cabang `rencana-3-petugas`. Rencananya di `docs/superpowers/plans/2027-01-01-pawtner-3-petugas-admin.md`.

## Cara pakai

- **Petugas** daftar seperti pelanggan, lalu admin menambahkannya lewat emailnya. Tab Tugas muncul sendiri.
- **Admin** membuka Akun, lalu Buka admin. Bisa di HP, bisa di web.
- **Admin pertama** harus ditunjuk sekali lewat SQL Editor: `update public.profil set peran = 'admin' where id = (select id from auth.users where email = 'EMAIL');`

## Sebelum dipakai di Supabase asli

1. Kirim `20270106000001_petugas.sql` dan `20270107000001_admin.sql`.
2. Jalankan baris `perbarui-slot` di `supabase/jadwal.sql`. Tanpa ini jam grooming habis 90 hari setelah perubahan terakhir.
3. Tunjuk admin pertama.
4. Baru pindahkan `C:\dev\pawtner` (yang dibaca HP) ke cabang ini.

## Ditunda

- Notifikasi HP: pelanggan dan petugas melihat perubahan setelah membuka aplikasi (Rencana 5).
- Kamar belum bernomor. Yang dihitung cuma jumlah per tipe.
- Dijemput lebih awal atau telat tidak mengubah hitungan kamar.
- Libur hanya menutup grooming, bukan penitipan.
- Mengubah berat minimal dan maksimal paket: sembunyikan yang lama, tambah yang baru.
- Tujuan refund yang pertama dilihat admin cuma diingat selama layar Uang terbuka. Kalau aplikasinya tertutup, yang tampil tujuan terbaru.

## Tinjauan akhir

Tidak ada yang Critical. Sembilan temuan, semuanya diperbaiki dengan uji yang gagal dulu. Yang paling penting: titipan yang lupa dicatat masuk sekarang masih bisa diselesaikan, salah tanda "nggak datang" bisa dibalikkan admin, dan petugas cuma bisa melihat foto serta kabar dari pesanan yang sedang diurus.
Diuji: 132 uji database, 151 uji layar, 60 putaran rebutan di Postgres asli, satu alur penuh di browser. Belum: HP asli, dan Supabase asli.
