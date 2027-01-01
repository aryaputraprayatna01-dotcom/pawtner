# Catatan Rencana 1

Selesai 1 Januari 2027, di cabang `rencana-1-pondasi`. Yang tersisa: Task 9 langkah 1, 2, 3, dan 5 ([sambung Supabase](sambung-supabase.md), lalu [uji HP](uji-hp.md)).

## Keputusan yang diambil saat mengerjakan

| Keputusan | Alasan | Kalau ternyata salah |
|---|---|---|
| Lupa sandi pakai kode 6 angka, bukan tautan | Jalan walau emailnya dibuka di perangkat lain | Templat email Supabase harus memuat `{{ .Token }}` |
| Tiruan Supabase di laptop (`db-uji/server.ts`) | Layar setelah login bisa dicoba sebelum proyek Supabase ada | Alat uji saja, tidak ikut ke aplikasi |
| Paling banyak 3 pesanan belum dibayar per akun | Tanpa batas, satu akun bisa mengunci semua kamar gratis | Ganti angka di `pastikan_kuota_tahan` |
| Semua permintaan diputus setelah 20 detik, unggah foto 60 detik | Android tidak punya batas waktu sendiri | Ganti angka di `lib/ambil.ts` |
| "Coba lagi" saat dibuka offline memuat ulang aplikasi | Pustaka Supabase menahan percobaan ulang 60 detik | Satu baris di `Putus.tsx` |
| Tanggal diketik `14/08/2026`, bukan pemilih tanggal | Tanpa paket baru, sama di semua perangkat | Ganti satu komponen isian |
| Beranda menulis "Oyen lagi nginep.", bukan "Oyen betah, kok." | Belum ada kabar petugas sampai Rencana 3 | Satu baris teks |
| Waktu WIB dihitung +7 jam tetap | Jakarta tanpa jam musim panas | Satu baris di `lib/tanggal.ts` |
| Mode gelap dimatikan | Belum didesain | Satu baris di `app.json` |
| Foto diunggah dari hasil pengecilan langsung | `fetch` Expo 58 belum tentu bisa membaca berkas lokal | Satu baris di `foto.ts` |
| Tautan WhatsApp hanya muncul kalau nomornya diisi di `.env` | Nomornya belum ada | Isi `EXPO_PUBLIC_WHATSAPP` |
| "Pesan lagi" membawa anabulnya, ikon diimpor satu-satu, berkas uji bernama `.test.tsx`, `react-native-url-polyfill` tidak dipasang, uji rebutan mengisi satu kamar dulu, jendela HP berjudul "Pawtner Aplikasi" | Teknis | Kecil |

## Kekurangan kecil yang sengaja belum dikerjakan

1. Foto hanya dari galeri, belum ada tombol kamera langsung.
2. "Pesan lagi" untuk anabul yang sudah dihapus membuka anabul lain.
3. Simpan anabul yang diulang setelah sinyal hilang bisa tercatat dobel.
4. Foto lama tidak ikut terhapus waktu diganti, dan tempat penyimpanan belum dibatasi ukurannya.
5. Hitung mundur diam di 0.00 kalau muat ulangnya gagal.
6. Layar grooming yang dibiarkan terbuka lewat tengah malam tidak pindah tanggal.
7. Jenis hewan tanpa kamar aktif memuat terus.
8. Daftar "Buat siapa?" tidak bisa digulir kalau anabulnya sangat banyak.
9. VoiceOver mungkin melewatkan "Malam ke-2 dari 4".
10. Sampai 60 detik setelah internet kembali, bisa muncul "Ada yang nggak beres".

## Yang harus diingat Rencana 2

Pembayaran yang masuk setelah 15 menit harus mengecek lagi apakah tempatnya masih ada.
