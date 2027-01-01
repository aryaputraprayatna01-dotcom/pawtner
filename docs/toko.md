# Teks buat Play Store dan App Store

Salin isi kotaknya. Angka di judul adalah batas hurufnya, dan dicek oleh `node skrip/siap-rilis.mjs`.

## Nama (30)
```
Pawtner: Grooming & Penitipan
```

## Deskripsi pendek (80)
```
Grooming dan titip nginep kucing & anjing. Kabar dan fotonya dari petugas.
```

## Subjudul iPhone (30)
```
Titip dan mandiin anabulmu
```

## Kata kunci iPhone (100)
```
kucing,anjing,penitipan,hewan,pet hotel,pet care,mandi,cukur,anabul,jabodetabek,vaksin,salon
```

## Deskripsi lengkap (4000)
```
Mau pergi beberapa hari, tapi kepikiran anabul di rumah? Atau bulunya udah waktunya dimandiin?

Pawtner ngurus grooming dan titip nginep buat kucing dan anjing di Jabodetabek.

TITIP NGINEP
Pilih tanggal dan kamarnya, totalnya langsung kelihatan. Selama nginep, petugas ngabarin kamu: fotonya, makannya habis atau nggak, pup-nya gimana, dan beratnya.

GROOMING
Mandi, potong kuku, sampai perawatan bulu rontok. Pilih jam yang masih kosong, terus datang.

CATATAN ANABUL
Simpan berat, alergi, kebiasaan, dan vaksinnya di satu tempat. Petugas baca itu dulu sebelum megang anabulmu.

ATURAN YANG JELAS
Bayar lewat transfer bank, QRIS, atau e-wallet. Kalau batal, jumlah uang yang balik ditulis dulu sebelum kamu pencet.

Anabul yang nginep wajib punya vaksin yang masih berlaku, biar semuanya aman.
```

## Gambar

| Apa | Berkas |
|---|---|
| Ikon 512 x 512 | `toko/ikon-512.png` |
| Sampul 1024 x 500 (Play Store) | `toko/sampul-1024x500.png` |
| Layar HP | `toko/layar-1.png` dan seterusnya, urut nomornya |

Layarnya dipotret dari versi web dengan data contoh. Setelah aplikasinya terpasang di HP, lebih baik diganti foto layar asli. App Store meminta ukuran iPhone 6,9 inci sendiri.

## Jawaban formulir Play Console

**Data safety.** Semua data dikirim terenkripsi. Pengguna bisa minta datanya dihapus: ya, alamatnya `hapus-akun.html` di situsmu. Tidak ada data yang dijual.

| Data | Dikumpulkan | Dibagikan | Wajib | Buat apa |
|---|---|---|---|---|
| Nama, email | ya | tidak* | ya | menjalankan aplikasi, akun |
| Nomor telepon | ya | tidak | tidak | menjalankan aplikasi |
| Info pembayaran: riwayat pembelian | ya | tidak* | ya | menjalankan aplikasi |
| Info keuangan lain: rekening tujuan uang balik | ya | tidak | tidak | menjalankan aplikasi |
| Foto | ya | tidak | tidak | menjalankan aplikasi |
| Konten lain buatan pengguna: data anabul, catatan | ya | tidak | ya | menjalankan aplikasi |
| ID perangkat: alamat notifikasi | ya | tidak* | tidak | notifikasi |

\* Duitku, Supabase, Expo, Google, dan Apple memprosesnya atas nama Pawtner. Menurut aturan Google, itu bukan "dibagikan". Baca lagi keterangan di formulirnya sebelum mengirim.

**Lainnya**
- Kategori: Gaya hidup. Bukan aplikasi kesehatan manusia.
- Iklan: tidak ada.
- Usia sasaran: 18 tahun ke atas.
- Akses aplikasi: perlu masuk. Buatkan satu akun pelanggan khusus buat peninjau Google dan Apple, lengkap dengan satu anabul yang vaksinnya masih berlaku.
- Pembayaran: jasa di dunia nyata, jadi tidak memakai pembayaran dalam aplikasi milik Google atau Apple.

**App Privacy (App Store).** Nama, email, telepon, foto, konten pengguna, riwayat pembelian, info keuangan lain, dan ID perangkat. Semuanya "terhubung ke identitas", tidak ada yang "dipakai untuk melacak".
