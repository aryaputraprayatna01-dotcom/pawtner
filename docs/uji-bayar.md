# Uji bayar di Duitku Sandbox

1 Januari 2027. Uangnya pura-pura, lewat simulator resmi Duitku. "API" berarti dipanggil langsung ke server uji, tanpa layar aplikasi.

| Yang dicoba | Hasil | Lewat |
|---|---|---|
| BNI VA | lolos, pesanan jadi pasti dari kabar Duitku (`I1`) | API |
| BCA VA | lolos, balik sendiri ke aplikasi (`BC`) | Infinix |
| QRIS ShopeePay | lolos (`SP`) | API |
| Kabar dengan tanda palsu | ditolak, 403 | API |
| Batal 100% | lolos, Rp150.000 | API |
| Batal 50% | lolos, Rp47.500 dari Rp95.000 | Infinix |
| Isi dan ubah tujuan uang balik | lolos | browser dengan server tiruan, dan API. Belum di HP |
| Dibiarkan habis waktunya | lolos, jadi kedaluwarsa dan tidak bisa dibayar lagi | API |

Belum dicoba: e-wallet, kartu, tutup halaman di tengah jalan di HP, uang yang masuk setelah waktunya habis (baru di tiruan).

## Ditunda

- Pelanggan bisa mengubah tujuan refund setelah pemilik mentransfer tapi sebelum ditandai selesai. Baca ulang tujuannya tepat sebelum transfer. Dibereskan di layar admin.
- `balikKe` masih menerima `exp://` dan localhost untuk pengujian. Hapus sebelum rilis.
