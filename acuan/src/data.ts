import type { Nama } from './Foto'

// Nama, harga, dan jadwal di sini contoh. Aturan vaksin dan perawatan mengikuti SUMBER.md.
export type Hewan = {
  id: Nama; nama: string; nomor: string; potret: string
  baris: [string, string][]; vaksin: [string, string][]; darurat: [string, string][]
  kenapa: { tanya: string; jawab: string; sumber: string; url: string }; pesan: string
}

const WSAVA = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7166872/'

export const HEWAN: Hewan[] = [
  {
    id: 'oyen', nama: 'Oyen', nomor: 'PWT 0031', potret: '42% 30%',
    baris: [['Nama', 'Oyen'], ['Jenis', 'Kucing, jantan'], ['Ras', 'Kampung oren'], ['Lahir', 'Maret 2023'], ['Berat', '4,8 kg'], ['Alergi', 'Daging sapi']],
    vaksin: [['Flu kucing', 'Agu 2027'], ['Rabies', 'Agu 2027'], ['Panleu', 'Agu 2029']],
    darurat: [['Hubungi', 'Naya, lalu Dimas'], ['Dokter', 'drh. Sekar'], ['Kalau gawat', 'Langsung ke klinik'], ['Obat kutu', 'Khusus kucing saja']],
    kenapa: {
      tanya: 'Kok jaraknya beda-beda?',
      jawab: 'Oyen sering nginep bareng kucing lain, jadi vaksin flunya tiap tahun. Panleu cukup tiap 3 tahun. Jadwal pastinya tetap ikut dokter, ya.',
      sumber: 'Pedoman vaksin WSAVA', url: WSAVA,
    },
    pesan: 'Pintunya jangan dibuka lebar-lebar, dia jago kabur. Pagi makan basah, malam kering.',
  },
  {
    id: 'kinta', nama: 'Kinta', nomor: 'PWT 0032', potret: '58% 20%',
    baris: [['Nama', 'Kinta'], ['Jenis', 'Anjing, betina'], ['Ras', 'Kintamani Bali'], ['Lahir', 'Maret 2026'], ['Berat', '11 kg'], ['Alergi', 'Belum ada']],
    vaksin: [['Distemper dan parvo', 'Mar 2027'], ['Lepto', 'Jul 2027'], ['Rabies', 'Jul 2027']],
    darurat: [['Hubungi', 'Naya, lalu Dimas'], ['Dokter', 'drh. Sekar'], ['Kalau gawat', 'Telepon dulu'], ['Obat kutu', 'Jauhkan dari Oyen']],
    kenapa: {
      tanya: 'Kok jaraknya beda-beda?',
      jawab: 'Maret itu booster pas Kinta setahun, habis itu cukup tiap 3 tahun. Lepto tetap tiap tahun karena perlindungannya lebih pendek. Jadwal pastinya ikut dokter, ya.',
      sumber: 'Pedoman vaksin WSAVA', url: WSAVA,
    },
    pesan: 'Takut suara hair dryer. Kalau diajak ngobrol sambil dikeringin, dia tenang.',
  },
]

export const PAKET = [
  { id: 'mandi', nama: 'Mandi', isi: 'Sampo, keringin, sisir', harga: 110_000 },
  { id: 'kuku', nama: 'Mandi dan potong kuku', isi: 'Telinganya sekalian dibersihin', harga: 145_000 },
  { id: 'rontok', nama: 'Paket bulu rontok', isi: 'Mandi, bulu matinya diangkat', harga: 185_000 },
]

export const KAMAR = [
  { id: 'jendela', foto: 'oyen-jendela', posisi: '50% 52%', nama: 'Dekat jendela', isi: 'Rak panjat, tempat ngumpet', harga: 95_000, sisa: 2 },
  { id: 'standar', foto: 'nginep', posisi: '50% 60%', nama: 'Standar', isi: 'Kasur empuk, tempat ngumpet', harga: 75_000, sisa: 5 },
]

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID')
