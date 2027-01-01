# Catatan Rencana 2

Tugas 1–4 selesai di cabang `rencana-2-bayar` (folder `C:\dev\pawtner-bayar`). Tugas 5 belum: Supabase dan Midtrans asli belum disentuh. Aplikasi di cabang ini baru jalan di Supabase asli setelah tiga migrasinya dikirim.

Diuji: 99 uji database dan Midtrans palsu, 104 uji layar, paket Android jadi, 40 putaran rebutan di Postgres 19 (0 kamar kelebihan, 0 uang janggal), dan satu alur penuh di browser. Belum diuji: Midtrans asli, Edge Function di Deno, jadwal `sapu`, dan HP asli.

## Keputusan

- Satu pesanan satu tagihan, jadi tidak bisa terbayar dua kali. Kalau salah: halaman bayar yang rusak berarti pelanggan harus pesan ulang.
- Uang telat juga dikembalikan kalau tanggalnya lewat, anabulnya dihapus, atau akunnya dihapus.
- Ganti jadwal mengunci persen refund saat itu (`persen_maks`). Tanpa ini, geser jauh lalu batal selalu dapat 100%.
- Akun tidak bisa dihapus selagi uangnya belum balik (`MASIH_ADA_REFUND`).
- Refund ditolak Midtrans: status dicek ulang dulu. Kalau ternyata sudah balik, jadi `selesai`, bukan `manual`.
- Galat 401, 408, 429, dan 5xx waktu refund: tetap `menunggu` dan diulang.
- `bayar` tetap `verify_jwt` bawaan. Dokumen Supabase menyebut token dengan kunci baru juga diterima.
- `sapu` ditambah setelah pemeriksaan akhir: tiap 5 menit mengurus refund dan tagihan yang tertinggal.

## Ditunda

- Lembar batal bisa berganti isi kalau pembayarannya masuk selagi terbuka.
- Jawaban Snap yang hilang bisa mengunci tagihan sampai waktunya habis. Coba di Sandbox.
- Pesanan yang dikonfirmasi manual, dibatalkan, lalu dibayar: kabarnya gagal terus. Baru mungkin setelah ada admin (Rencana 4).
- Pemilik belum diberi tahu kalau ada refund `manual`. Masuk Rencana 4. Sementara ini lihat tabel `refund`.
- Nomor HP pelanggan boleh kosong, padahal dipakai untuk refund `manual`.
- Tanda tangan kabar diperiksa dengan Signature Secret Key, bukan Server Key. Ketahuan waktu menyambung, dari dokumen Midtrans.

## Sambungan ke Supabase uji (1 Januari 2027)

Terkirim lewat dasbor: tiga migrasi (sidik sama dengan yang diuji), fungsi `bayar`, `midtrans-kabar`, `sapu` (bentuk kecil dari `rolldown --minify`), dan jadwal `sapu-bayar` tiap 5 menit. Migrasi 20270103* tidak boleh diubah lagi.
Terbukti di server: kabar palsu 403, `bayar` tanpa login 401, token pelanggan diterima. Belum: Snap menjawab 403, menunggu izin Server Key dibetulkan pemilik.
Akun Midtrans-nya dipakai bareng proyek lain ("coffe shop"): jangan Regenerate kunci dan jangan ubah Notification URL-nya.

## Pindah ke Duitku (1 Januari 2027)

Pemilik memilih Duitku. Kode Midtrans dihapus, ada di riwayat git sampai `76f5cc3`. Bagian Midtrans di rencana dan catatan di atas tidak berlaku lagi.

- Dokumen Duitku tidak menyebut refund, jadi semua refund langsung `manual`. Pelanggan mengisi tujuannya (`refund.tujuan`). Pemilik mentransfer, lalu menandai `selesai`: `select public.selesaikan_refund('ID_PESANAN', 'selesai');` di SQL Editor, sampai ada admin.
- Duitku memblokir yang sering menanyakan status. `boleh_cek` membatasi sekali per 15 detik per tagihan, `sapu` sekali per 15 menit. Aplikasi memantau database, bukan Duitku.
- Kabar memakai tanda tangan V2, yang menutup jumlah dan hasil. Karena itu tidak ditanyakan balik.
- Cara bayar mengikuti yang dinyalakan di proyek Duitku.
- Kunci di Supabase: `DUITKU_MERCHANT_CODE`, `DUITKU_API_KEY`. Setelah jalan, fungsi `midtrans-kabar` dan dua kunci `MIDTRANS_*` bisa dihapus.

### Terbukti di Sandbox asli (1 Januari 2027)

Lewat API, bukan dari HP: tagihan dibuat, BNI VA dibayar lewat simulator Duitku, kabarnya masuk sendiri dan pesanan jadi pasti (metode `I1`). Batal 100%, refund tercatat manual, tujuan tersimpan, akun tertahan sampai refund selesai. Kabar palsu 403. Jadwal `sapu` jalan.
Belum: bayar dari aplikasi di HP, balik otomatis ke aplikasi, QRIS dan e-wallet, kedaluwarsa nyata.
