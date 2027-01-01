# Pawtner 3 dan 4: Petugas, Kabar, dan Admin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Petugas mengerjakan tugas hari ini dan mengirim kabar, pelanggan membacanya, dan pemilik mengatur semuanya sendiri tanpa SQL Editor.

**Architecture:** Tetap satu aplikasi Expo. Petugas dapat tab Tugas, admin dapat halaman Admin dari layar Akun, dan halaman yang sama bisa dibuka di web. Siapa boleh apa diputuskan database lewat `profil.peran`, bukan oleh tampilan.

**Tech Stack:** Sama dengan Rencana 1 dan 2. Tanpa paket baru.

**Spec:** `docs/superpowers/specs/2027-01-01-pawtner-tahap-1.md`

## Keputusan

| Hal | Keputusan | Alasan | Kalau salah |
|---|---|---|---|
| Admin web | Halaman di aplikasi Expo yang sama, bisa di HP dan web | Pemilik memakai Infinix. Satu kode, satu set uji, tanpa paket baru | Dipindah ke aplikasi web terpisah, databasenya tetap |
| Petugas | Tab tambahan, bukan aplikasi atau alur masuk sendiri | Petugas juga bisa jadi pelanggan | Tambah satu pengalihan |
| Mulai tugas | Tombol, bukan geseran seperti di desain | Geseran tidak bisa dipakai pembaca layar dan keyboard tanpa jalan kedua | Ganti satu komponen |
| Tugas yang tampil | Hari ini, ditambah yang tertinggal | Satu lokasi, sedikit petugas | Tambah pilihan tanggal |
| Tidak datang | Petugas menutupnya. Uang tidak balik, sesuai spec | Tanpa ini pesanannya menggantung, dan akunnya tidak bisa dihapus | Admin bisa batalkan 100% |
| Jam grooming | Pola per hari, slot dibuat otomatis 90 hari ke depan | Slot contoh habis awal April 2027 | - |

Di luar rencana ini: notifikasi HP (Rencana 5), chat, jadwal kerja petugas, kamar per nomor, tutup penitipan di hari libur, hosting web admin.

## Global Constraints

- Semua Global Constraints Rencana 1 dan 2 tetap berlaku. Migrasi lama tidak diubah.
- Fungsi petugas dan admin memeriksa peran di baris pertama: `BUKAN_PETUGAS`, `BUKAN_ADMIN`. Kebijakan RLS memakai `(select public.peran_saya())`.
- Petugas hanya melihat data pelanggan lewat `tugas()`, dan hanya untuk pesanan yang sedang diurus.
- Kode jalan di Supabase asli setelah pemilik setuju mengirim. Sampai itu, semuanya diuji di laptop.

## Review Focus

1. Pelanggan biasa memanggil fungsi petugas atau admin, atau menaikkan perannya sendiri: ditolak. (Task 1, 4)
2. Kabar dan fotonya cuma terlihat oleh pemilik pesanan dan petugas. (Task 1)
3. Dua petugas memulai tugas yang sama, atau pelanggan membatalkan di detik yang sama: satu hasil yang jelas. (Task 1)
4. Kabar dikirim ulang setelah sinyal putus: tidak dobel. (Task 1, 2)
5. Pemilik mentransfer lalu pelanggan mengganti tujuan: tidak bisa ditandai selesai diam-diam. (Task 4)
6. Kapasitas diturunkan di bawah jumlah pesanan: pesanan lama aman, yang baru ditolak. (Task 4)

---

### Task 1: Petugas dan kabar di database

**Files:** Create `supabase/migrations/20270106000001_petugas.sql`, `db-uji/petugas.test.ts`.

**Interfaces — Produces:**
```
pesanan.petugas_id uuid null
kabar(id, pesanan_id, petugas_id, nama_petugas, isi, foto_path, berat_kg, makan 'habis'|'sisa'|'nggak_mau', buang_air 'normal'|'belum'|'nggak_normal', dibuat_pada)
peran_saya() text
tugas() setof record: pesanan_id, jenis, status, petugas_id, nama_petugas, nama_hewan, jenis_hewan, ras, foto_path, berat_kg, alergi, catatan_hewan, kontak_darurat, dokter, izin_darurat,
  catatan, nama_item, durasi_menit, mulai, masuk, pulang, nama_pemilik, telepon, vaksin_kurang text[], kabar_hari_ini int, berat_terakhir numeric
mulai_tugas(p_pesanan uuid) void            TUGAS_BELUM_BISA
selesaikan_tugas(p_pesanan uuid) void       TUGAS_BELUM_BISA
tidak_datang(p_pesanan uuid) void           BELUM_LEWAT
kirim_kabar(p_pesanan uuid, p_isi text, p_foto text, p_berat numeric, p_makan text, p_buang_air text) void   KABAR_KOSONG, TUGAS_BELUM_BISA
bucket privat 'kabar', berkasnya <pesanan_id>/<nama>.jpg
```

- [ ] **Step 1: Uji yang gagal.** `pelanggan ditolak di semua fungsi petugas`; `pelanggan tidak bisa menaikkan perannya`; `tugas hari ini: mandi hari ini, tamu datang, yang nginep, yang pulang, dan yang tertinggal`; `besok dan yang belum dibayar tidak ikut`; `mulai dua kali aman, petugas kedua tidak merebut`; `tidak bisa mulai sebelum harinya, atau setelah batal`; `pelanggan tidak bisa batal setelah dimulai`; `kabar terlihat pemilik dan petugas, tidak oleh pelanggan lain`; `kabar yang sama dalam 5 menit tidak dobel`; `foto harus dari folder pesanannya`; `tidak datang: ditutup tanpa refund, pelanggan dapat kabar, kamarnya kebuka`; `hapus akun ikut menghapus kabarnya`.
- [ ] **Step 2:** `npm --prefix db-uji run uji`. Expected: FAIL. **Step 3:** tulis migrasi. **Step 4:** Expected: PASS semua. **Step 5: Commit** `petugas dan kabar di database`.

### Task 2: Layar petugas

**Files:** Create `aplikasi/src/fitur/tugas/{data.ts,KartuTugas.tsx,tugas.test.tsx}`, `aplikasi/src/app/(pelanggan)/(tab)/tugas.tsx`, `aplikasi/src/app/(pelanggan)/tugas/[id].tsx`, `aplikasi/src/app/(pelanggan)/tugas/kabar.tsx`. Modify `fitur/akun/profil.ts` (`peran`), `(tab)/_layout.tsx`, `lib/galat.ts`, `fitur/anabul/foto.ts` (bucket `kabar`).

**Interfaces — Consumes:** semua fungsi Task 1. **Produces:** `useTugas()`, `sudahBeres(t)`, `kerjaan(t, hari)`.

- [ ] **Step 1: Uji yang gagal.** Tab Tugas hanya muncul buat petugas dan admin; judul `Tinggal 2 lagi, Raka.` dan `Beres semua, Raka.`; alergi dan catatan tampil sebelum tombol mulai; vaksin kurang tampil merah; mulai → tombol jadi Kirim kabar dan Selesai; kabar tanpa isi ditolak di layar; gagal kirim: isian tetap, foto tidak diunggah ulang; berat turun 10% atau lebih dari sebelumnya → peringatan.
- [ ] **Step 2–5:** FAIL, tulis, PASS, commit `layar petugas`.

### Task 3: Kabar buat pelanggan

**Files:** Create `aplikasi/src/fitur/kabar/{data.ts,Kabar.tsx,kabar.test.tsx}`. Modify `pesanan/[id].tsx`, `(tab)/index.tsx`, `fitur/akun/aksi.ts` (hapus foto kabar).

- [ ] **Step 1: Uji yang gagal.** Kabar terbaru paling atas, dengan foto, petugas, dan jam; `Habis`, `Normal`, `4,8 kg` tampil kalau diisi; belum ada kabar → `Kabar pertama muncul di sini.`; Beranda memakai kalimat kabar terbaru saat nginep.
- [ ] **Step 2–5:** FAIL, tulis, PASS, commit `kabar buat pelanggan`.

### Task 4: Admin di database

**Files:** Create `supabase/migrations/20270107000001_admin.sql`, `db-uji/admin.test.ts`. Modify `supabase/seed.sql` (pola jam, bukan slot), `supabase/jadwal.sql`.

**Interfaces — Produces:**
```
admin_pesanan(p_dari date, p_sampai date): id, jenis, status, total, nama_hewan, nama_item, mulai, masuk, pulang, catatan, nama_pemilik, telepon, petugas_id, nama_petugas, bayar_status, refund_jumlah, refund_status
admin_batalkan(p_pesanan uuid, p_alasan text) void      ALASAN_KURANG, TIDAK_BISA_BATAL
admin_pilih_petugas(p_pesanan uuid, p_petugas uuid) void
admin_refund(): pesanan_id, jumlah, persen, alasan, status, tujuan, dibuat_pada, selesai_pada, nama_hewan, nama_pemilik, telepon
admin_selesai_refund(p_pesanan uuid, p_tujuan text) void TUJUAN_BERUBAH, TUJUAN_KURANG
admin_vaksin(): id, jenis, diberikan_pada, berlaku_sampai, bukti_path, nama_hewan, nama_pemilik, telepon, nginep_mulai
admin_nilai_vaksin(p_vaksin uuid, p_status text) void
admin_petugas(): id, nama, email, peran
admin_atur_peran(p_email text, p_peran text) void       AKUN_TIDAK_ADA, PERAN_SENDIRI
admin_laporan(p_bulan date): jenis, pesanan, masuk, balik
jam_grooming(lokasi_id, hari 0=Minggu, jam time, kapasitas), libur(tanggal, ket), perbarui_slot()
```
Katalog, `aturan_refund`, `jam_grooming`, `libur` diubah langsung lewat RLS admin.

- [ ] **Step 1: Uji yang gagal.** `pelanggan dan petugas ditolak di semua fungsi admin`; `petugas tidak bisa mengubah harga`; `batal oleh Pawtner balik 100% walau mepet, pelanggan dapat kabar alasannya`; `belum dibayar dibatalkan tanpa refund`; `refund ditandai selesai cuma kalau tujuannya masih sama`; `vaksin ditolak: dihitung kurang lagi`; `atur peran lewat email, tidak bisa menurunkan diri sendiri`; `pola jam membuat slot 90 hari, jam dicabut jadi tutup, yang sudah dipesan tetap`; `libur menutup jam hari itu saja`; `harga baru tidak mengubah pesanan lama`; `laporan sebulan WIB`.
- [ ] **Step 2–5:** FAIL, tulis, PASS, commit `admin di database`.

### Task 5: Layar admin

**Files:** Create `aplikasi/src/fitur/admin/{data.ts,admin.test.tsx}`, `aplikasi/src/app/(pelanggan)/admin/{_layout,index,uang,vaksin,pesanan,petugas,katalog,jam}.tsx`. Modify `(tab)/akun.tsx`, `ui/Halaman.tsx` (lebar maksimum di web), `lib/galat.ts`.

- [ ] **Step 1: Uji yang gagal.** Tombol Admin cuma buat admin; pelanggan yang membuka `/admin` dikembalikan; Hari ini menyebut yang belum beres dan membuka layarnya; menandai refund mengirim tujuan yang sedang tampil; refund tanpa tujuan meminta admin mengetiknya; tolak vaksin; batal minta alasan; ubah harga menolak angka kosong; atur jam.
- [ ] **Step 2–5:** FAIL, tulis, PASS, lalu coba di browser dengan tiruan, commit `layar admin`.

## Selesai kalau

- Semua uji, `cek`, dan `lint` bersih. Satu alur penuh di browser: pesan, bayar palsu, mulai, kabar, selesai, batal oleh admin, refund ditandai.
- Migrasi dicoba di Postgres asli di atas skema yang sudah terpasang.
- Tinjauan akhir tanpa temuan Critical atau Important yang terbuka.
