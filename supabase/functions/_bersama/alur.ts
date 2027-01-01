// Langkah bayar. Keputusan soal uang dan tempat ada di database, di sini cuma menyambungkan.
import { bacaHasil, bacaJumlah, sha256, tanda, tandaSah, type Kabar } from './duitku.ts'

const TAGIHAN = { uji: 'https://api-sandbox.duitku.com/api/merchant/createInvoice', asli: 'https://api-prod.duitku.com/api/merchant/createInvoice' }
const STATUS = { uji: 'https://sandbox.duitku.com/webapi/api/merchant/transactionStatus', asli: 'https://passport.duitku.com/webapi/api/merchant/transactionStatus' }

type Args = Record<string, unknown>
export type Alat = {
  /** true: uang sungguhan. */
  asli: boolean
  merchant: string
  kunci: string
  /** Alamat fungsi duitku-kabar: penerima kabar, dan tempat singgah sebelum balik ke aplikasi. */
  alamatKabar: string
  ambil: typeof fetch
  /** Panggil fungsi database sebagai server. */
  server(fungsi: string, args: Args): Promise<any>
  /** Panggil fungsi database sebagai pelanggan yang meminta. */
  pelanggan(fungsi: string, args: Args): Promise<any>
}
/** Sengaja tanpa bawaan: proyek asli yang lupa diisi jadi menolak jalan, bukan menerima uang pura-pura. */
export function bacaMode(v: string | undefined): boolean {
  const mode = v?.trim()
  if (mode !== 'uji' && mode !== 'asli') throw new Error('DUITKU_MODE harus uji atau asli')
  return mode === 'asli'
}
type Jawaban = { galat?: string; halaman?: string; status?: string }

async function kirim(alat: Alat, url: string, badan: string, kepala: Record<string, string> = {}): Promise<{ kode: number; isi: any }> {
  const r = await alat.ambil(url, { method: 'POST', body: badan, signal: AbortSignal.timeout(10_000), headers: { accept: 'application/json', 'content-type': 'application/json', ...kepala } })
  return { kode: r.status, isi: await r.json().catch(() => ({})) }
}

/** Tanya Duitku, lalu terapkan jawabannya. Duitku memblokir yang bertanya beruntun, jadi database yang menentukan boleh tidaknya. */
async function periksa(alat: Alat, order: string): Promise<string> {
  if (!(await alat.server('boleh_cek', { p_order: order }))) return 'tunggu'
  const { kode, isi } = await kirim(alat, alat.asli ? STATUS.asli : STATUS.uji, JSON.stringify({ merchantCode: alat.merchant, merchantOrderId: order, signature: await tanda(alat.merchant + order, alat.kunci) }))
  if (kode === 400 || kode === 404) return 'tunggu' // belum ada transaksinya di sana
  if (!isi.statusCode) throw new Error(`status Duitku ${kode}: ${isi.Message}`)
  return terapkan(alat, order, bacaHasil(isi.statusCode), isi.amount, null, isi.reference)
}

async function terapkan(alat: Alat, order: string, hasil: ReturnType<typeof bacaHasil>, jumlah: string, metode: string | null, transaksi: string) {
  if (hasil === 'tunggu') return hasil
  const jadi = await alat.server('terapkan_pembayaran', { p_order: order, p_hasil: hasil, p_jumlah: bacaJumlah(String(jumlah)), p_metode: metode, p_transaksi: transaksi })
  return hasil === 'gagal' ? 'gagal' : (jadi as string)
}

export async function layaniBayar(alat: Alat, minta: Args, akun: { nama: string; email: string }): Promise<Jawaban> {
  const pesanan = String(minta.pesanan)
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(pesanan) || !['mulai', 'cek'].includes(String(minta.aksi))) return { galat: 'PERMINTAAN_SALAH' }
  try {
    if (minta.aksi === 'mulai') return { halaman: await mulai(alat, pesanan, akun, String(minta.kembali ?? '')) }
    const [tagihan] = await alat.pelanggan('tagihan_saya', { p_pesanan: pesanan }) // galat kalau bukan miliknya
    return { status: !tagihan ? 'tunggu' : tagihan.status === 'lunas' ? 'lunas' : await periksa(alat, tagihan.order_id) }
  } catch (e) {
    const pesan = e instanceof Error ? e.message : ''
    if (/^[A-Z_]+$/.test(pesan)) return { galat: pesan }
    console.error('bayar', minta.aksi, pesanan, e)
    return { galat: 'BAYAR_GANGGUAN' }
  }
}

async function mulai(alat: Alat, pesanan: string, akun: { nama: string; email: string }, kembali: string): Promise<string> {
  const [t] = await alat.pelanggan('mulai_bayar', { p_pesanan: pesanan })
  if (t.halaman) return t.halaman
  // shortcut: email tamu dikosongkan ke example.com karena Duitku mewajibkannya, minta email aslinya sebelum menerima uang sungguhan.
  const badan = JSON.stringify({
    paymentAmount: t.jumlah, merchantOrderId: t.order_id, productDetails: 'Pesanan Pawtner', email: akun.email || 'tamu@example.com', customerVaName: akun.nama.slice(0, 20),
    callbackUrl: alat.alamatKabar, returnUrl: `${alat.alamatKabar}?ke=${encodeURIComponent(kembali)}`, expiryPeriod: Math.floor(t.detik / 60),
  })
  const waktu = String(Date.now())
  const { kode, isi } = await kirim(alat, alat.asli ? TAGIHAN.asli : TAGIHAN.uji, badan, {
    'x-duitku-merchantcode': alat.merchant, 'x-duitku-timestamp': waktu, 'x-duitku-signature-version': '2',
    'x-duitku-signature': await tanda(alat.merchant + waktu + (await sha256(badan)), alat.kunci),
  })
  if (typeof isi.paymentUrl !== 'string') throw new Error(`tagihan Duitku ${kode}: ${isi.Message ?? isi.statusMessage}`)
  await alat.server('simpan_halaman_bayar', { p_order: t.order_id, p_halaman: isi.paymentUrl })
  return isi.paymentUrl
}

/** Kabar dari Duitku. Mengembalikan kode HTTP: selain 200, Duitku mengirim lagi sampai 5 kali. */
export async function layaniKabar(alat: Alat, k: Kabar): Promise<number> {
  if (!(await tandaSah(k, alat.merchant, alat.kunci))) return 403
  try {
    // Di kabar, 01 artinya gagal. Di jawaban status, 01 artinya masih ditunggu.
    await terapkan(alat, k.merchantOrderId, k.resultCode === '00' ? 'lunas' : 'gagal', k.amount, k.paymentCode, k.reference)
    return 200
  } catch (e) {
    console.error('kabar', k.merchantOrderId, e)
    return e instanceof Error && ['ORDER_TIDAK_ADA', 'JUMLAH_BEDA'].includes(e.message) ? 200 : 500 // diulang pun hasilnya sama
  }
}

/** Duitku mengembalikan pelanggan ke alamat web, lalu dari sana ke aplikasi. Null kalau tujuannya bukan Pawtner. Expo Go dan localhost cuma buat uji. */
export function balikKe(url: URL, asli: boolean): string | null {
  const ke = url.searchParams.get('ke') ?? ''
  return (asli ? /^pawtner:\/\// : /^(pawtner|exp):\/\/|^http:\/\/localhost:\d+\//).test(ke) ? ke : null
}

/** Dipanggil terjadwal. Mencari uang yang masuk tapi kabarnya hilang. */
export async function sapu(alat: Alat, token: string): Promise<number> {
  try {
    for (const k of await alat.server('ambil_sapuan', { p_token: token })) {
      try { await periksa(alat, k.order_id) } catch (e) { console.error('sapu', k.order_id, e) } // yang lain tetap diurus
    }
    return 200
  } catch (e) {
    if (e instanceof Error && e.message === 'TOKEN_SALAH') return 403
    console.error('sapu', e)
    return 500
  }
}
