# Catatan Rencana 5: rilis

Dikerjakan 1 Januari 2027 di cabang `rencana-5-rilis` (folder `C:\dev\pawtner-bayar`). Langkah pemilik ada di [rilis.md](rilis.md), dan yang masih kurang bisa dilihat dengan `node skrip/siap-rilis.mjs`.

## Yang ada

- Ikon, layar pembuka, ikon notifikasi, dan sampul toko, semuanya dari `skrip/gambar.mjs`. Sebelumnya masih ikon bawaan Expo.
- Nama paket `id.pawtner.app`, izin Android tinggal yang dipakai, cara bangun di `aplikasi/eas.json`.
- `DUITKU_MODE` wajib `uji` atau `asli`. Versi asli menolak balik ke Expo Go dan localhost.
- Situs lima halaman. Tidak bisa dibangun selagi data usaha kosong.
- Notifikasi HP: delapan kejadian, dikirim dari database. Di Expo Go mati diam-diam.
- Teks toko, lima layar, dan daftar teks kesehatan buat dokter hewan.

## Keputusan

| Keputusan | Alasan | Kalau ternyata salah |
|---|---|---|
| `id.pawtner.app` | Pendek, dan bukan milik orang lain yang diketahui | Ganti di `app.json` sebelum unggahan pertama |
| Notifikasi dari trigger database lewat `pg_net` | Tanpa Edge Function baru | Ganti isi `kirim_notif` saja |
| Notifikasi gagal tidak diulang | Isinya tetap ada di aplikasi | Tambah pembaca tanda terima Expo |
| Janji 3 x 24 jam buat hapus data | Dipakai di situs dan ditulis di UU PDP buat beberapa hak | Ganti di `situs/halaman/` |

## Diuji

148 uji database, 170 uji layar, pemeriksaan Expo 20/20, 60 putaran rebutan di Postgres asli dengan notifikasi menyala, paket Android jadi. Peninjau baru menemukan 9 hal, tidak ada yang gawat, semuanya diperbaiki dengan uji yang gagal dulu kalau menyangkut kode.

## Terpasang di Supabase uji (1 Januari 2027)

`DUITKU_MODE` = `uji`, tiga fungsi bayar versi baru, migrasi `20270108000001`, dan jadwal `ingatkan-besok`. Migrasi itu sekarang beku.

Terbukti di sana: tagihan Sandbox dibuat, BNI VA dibayar lewat simulator, kabarnya masuk, pesanan jadi pasti, notifikasinya terkirim ke Expo lewat `pg_net`, dan Expo menjawab (token uji ditolak karena bukan HP sungguhan). Pelanggan biasa tidak bisa membaca `perangkat` atau mengirim notifikasi. Kabar palsu 403, `sapu` tanpa token 403.

## Belum diuji

- Notifikasi sungguhan. Butuh Firebase dan versi coba dari Expo.
- Bangunan EAS, karena butuh akun Expo pemilik.
- iPhone sama sekali.

## Ditunda

- HP yang keluar akun tanpa internet masih bisa menerima notifikasi akun lama, sampai ada yang masuk lagi di HP itu atau lewat 90 hari.
- Notifikasi "Tugas baru" buat tanggal depan membuka daftar tugas hari ini. Tanggalnya tertulis di notifikasinya.
- Layar toko dipotret dari versi web.
