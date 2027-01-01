// Langkah bayar dan refund. Keputusan soal uang dan tempat ada di database, di sini cuma menyambungkan.
import { bacaHasil, bacaJumlah, isiSnap, tandaSah, type Kabar } from './midtrans.ts'

const SNAP = 'https://app.sandbox.midtrans.com/snap/v1/transactions'
const API = 'https://api.sandbox.midtrans.com/v2'

type Args = Record<string, unknown>
export type Alat = {
  /** Server Key: buat memanggil Midtrans. */
  kunci: string
  /** Signature Secret Key: buat memeriksa kabar dari Midtrans. */
  kunciTanda: string
  /** Dikirim di tiap pembayaran, jadi setelan akun Midtrans-nya tidak ikut berubah. */
  alamatKabar: string
  ambil: typeof fetch
  /** Panggil fungsi database sebagai server. */
  server(fungsi: string, args: Args): Promise<any>
  /** Panggil fungsi database sebagai pelanggan yang meminta. */
  pelanggan(fungsi: string, args: Args): Promise<any>
}
type Jawaban = { galat?: string; halaman?: string; status?: string }

async function tanya(alat: Alat, url: string, isi?: unknown): Promise<{ kode: number; isi: any }> {
  const r = await alat.ambil(url, {
    method: isi ? 'POST' : 'GET', body: isi ? JSON.stringify(isi) : undefined, signal: AbortSignal.timeout(10_000),
    headers: { accept: 'application/json', 'content-type': 'application/json', authorization: `Basic ${btoa(`${alat.kunci}:`)}`, 'x-override-notification': alat.alamatKabar },
  })
  const j = await r.json().catch(() => ({}))
  return { kode: Number(j.status_code ?? r.status), isi: j } // Midtrans kadang menjawab HTTP 200 dengan status_code 4xx di dalamnya
}
const alamat = (order: string) => `${API}/${encodeURIComponent(order)}`

/** Tanya Midtrans, lalu terapkan jawabannya. */
async function periksa(alat: Alat, order: string): Promise<string> {
  const { kode, isi } = await tanya(alat, `${alamat(order)}/status`)
  if (kode === 404) return 'tunggu' // halamannya sudah dibuat, tapi cara bayarnya belum dipilih
  if (!isi.transaction_status) throw new Error(`status Midtrans ${kode}`)
  if (['refund', 'partial_refund'].includes(isi.transaction_status)) { // uangnya sudah balik: jangan sampai ditransfer manual juga
    const [r] = await alat.server('data_refund', { p_pesanan: null, p_order: order })
    if (r) await alat.server('selesaikan_refund', { p_pesanan: r.pesanan_id, p_status: 'selesai' })
  }
  const hasil = bacaHasil(isi)
  if (hasil === 'tunggu') return hasil
  const jadi = await alat.server('terapkan_pembayaran', { p_order: order, p_hasil: hasil, p_jumlah: bacaJumlah(isi.gross_amount), p_metode: isi.payment_type, p_transaksi: isi.transaction_id })
  return hasil === 'gagal' ? 'gagal' : jadi
}

/** Kirim refund yang masih menunggu. Aman diulang. Null kalau tidak ada refund. */
export async function kirimRefund(alat: Alat, pesanan: string | null, order: string | null = null): Promise<string | null> {
  const [r] = await alat.server('data_refund', { p_pesanan: pesanan, p_order: order })
  if (!r || r.status !== 'menunggu') return r?.status ?? null
  const tutup = async (status: string) => { await alat.server('selesaikan_refund', { p_pesanan: r.pesanan_id, p_status: status }); return status }
  if (!r.order_id) return tutup('manual')
  try {
    const { kode } = await tanya(alat, `${alamat(r.order_id)}/refund`, { refund_key: r.id, amount: r.jumlah, reason: r.alasan })
    if (kode >= 200 && kode < 300) return await tutup('selesai')
    if (kode < 400 || kode >= 500 || [401, 403, 408, 429].includes(kode)) { console.error('refund tertunda', r.order_id, kode); return 'menunggu' }
    // Ditolak bisa juga karena permintaan sebelumnya sudah jadi tapi jawabannya hilang. Jangan sampai uangnya balik dua kali.
    const { isi } = await tanya(alat, `${alamat(r.order_id)}/status`)
    if (!isi.transaction_status) return 'menunggu'
    return await tutup(['refund', 'partial_refund'].includes(isi.transaction_status) ? 'selesai' : 'manual')
  } catch (e) { console.error('refund tertunda', r.order_id, e); return 'menunggu' }
}

export async function layaniBayar(alat: Alat, minta: Args, akun: { nama: string; email: string }): Promise<Jawaban> {
  const pesanan = String(minta.pesanan)
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(pesanan) || !['mulai', 'cek', 'refund'].includes(String(minta.aksi))) return { galat: 'PERMINTAAN_SALAH' }
  try {
    if (minta.aksi === 'mulai') return { halaman: await mulai(alat, pesanan, akun, minta.kembali) }
    const [tagihan] = await alat.pelanggan('tagihan_saya', { p_pesanan: pesanan }) // galat kalau bukan miliknya
    if (minta.aksi === 'refund') return { status: (await kirimRefund(alat, pesanan)) ?? 'tidak_ada' }
    if (!tagihan) return { status: 'tunggu' }
    const status = tagihan.status === 'lunas' ? 'lunas' : await periksa(alat, tagihan.order_id)
    if (status === 'direfund') await kirimRefund(alat, pesanan)
    return { status }
  } catch (e) {
    const pesan = e instanceof Error ? e.message : ''
    if (/^[A-Z_]+$/.test(pesan)) return { galat: pesan }
    console.error('bayar', minta.aksi, pesanan, e)
    return { galat: 'BAYAR_GANGGUAN' }
  }
}

async function mulai(alat: Alat, pesanan: string, akun: { nama: string; email: string }, kembali: unknown): Promise<string> {
  const [t] = await alat.pelanggan('mulai_bayar', { p_pesanan: pesanan })
  if (t.halaman) return t.halaman
  const { kode, isi } = await tanya(alat, SNAP, isiSnap({ ...t, ...akun, kembali: typeof kembali === 'string' ? kembali : undefined }))
  if (typeof isi.redirect_url === 'string') {
    await alat.server('simpan_halaman_bayar', { p_order: t.order_id, p_halaman: isi.redirect_url })
    return isi.redirect_url
  }
  // Ketukan lain bisa lebih dulu membuat halamannya.
  const [lagi] = await alat.pelanggan('mulai_bayar', { p_pesanan: pesanan })
  if (lagi.halaman) return lagi.halaman
  throw new Error(`Snap ${kode}: ${JSON.stringify(isi.error_messages)}`)
}

/** Kabar dari Midtrans. Mengembalikan kode HTTP: 500 berarti tolong kirim lagi. */
export async function layaniKabar(alat: Alat, kabar: Kabar | null): Promise<number> {
  if (!kabar || !(await tandaSah(kabar, alat.kunciTanda))) return 403
  try {
    const status = await periksa(alat, kabar.order_id)
    if (['tunggu', 'gagal'].includes(status)) return 200
    return (await kirimRefund(alat, null, kabar.order_id)) === 'menunggu' ? 500 : 200
  } catch (e) {
    console.error('kabar', kabar.order_id, e)
    return e instanceof Error && ['ORDER_TIDAK_ADA', 'JUMLAH_BEDA'].includes(e.message) ? 200 : 500 // diulang pun hasilnya sama
  }
}

/** Dipanggil terjadwal. Mengurus refund dan tagihan yang tertinggal karena aplikasinya ditutup atau kabarnya hilang. */
export async function sapu(alat: Alat, token: string): Promise<number> {
  try {
    for (const k of await alat.server('ambil_sapuan', { p_token: token })) {
      try {
        if (k.order_id) await periksa(alat, k.order_id)
        await kirimRefund(alat, k.pesanan_id)
      } catch (e) { console.error('sapu', k.pesanan_id, e) } // yang lain tetap diurus
    }
    return 200
  } catch (e) {
    if (e instanceof Error && e.message === 'TOKEN_SALAH') return 403
    console.error('sapu', e)
    return 500
  }
}
