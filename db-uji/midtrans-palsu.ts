// Midtrans tiruan buat uji dan buat server.ts. Bentuk jawabannya mengikuti dokumen Midtrans.
import { createHash } from 'node:crypto'
import type { Kabar } from '../supabase/functions/_bersama/midtrans.ts'

type Transaksi = { jumlah: number; status: string | null; kembali?: string }
export class MidtransPalsu {
  kunci: string; dasar: string
  kunciTanda = 'kunci-tanda-uji' // Midtrans menandatangani kabar dengan kunci yang beda dari Server Key
  transaksi = new Map<string, Transaksi>()
  panggilan: string[] = []
  alamatKabar: string | null = null
  refund: { order: string; jumlah: number; kunci: string }[] = []
  mati = false; tolakRefund = 0; putusSetelahRefund = false
  constructor(kunci: string, dasar = 'http://localhost:54321/bayar-palsu') { this.kunci = kunci; this.dasar = dasar }

  daftar(order: string, jumlah: number, kembali?: string) { this.transaksi.set(order, { jumlah, status: null, kembali }) }
  ubah(order: string, status: string) { this.transaksi.get(order)!.status = status }
  kabar(order: string, status = this.transaksi.get(order)?.status ?? 'pending'): Kabar {
    const k = { order_id: order, status_code: '200', gross_amount: `${this.transaksi.get(order)!.jumlah}.00`, transaction_status: status, payment_type: 'qris', transaction_id: `trx-${order}` }
    return { ...k, signature_key: createHash('sha512').update(k.order_id + k.status_code + k.gross_amount + this.kunciTanda).digest('hex') }
  }

  ambil = (async (url: string, isi: RequestInit = {}) => {
    const jawab = (kode: number, j: object) => new Response(JSON.stringify({ ...j, ...(url.includes('/v2/') && { status_code: String(kode) }) }), { status: url.includes('/v2/') ? 200 : kode })
    this.panggilan.push(url)
    if (this.mati) throw new TypeError('fetch failed')
    if (new Headers(isi.headers).get('authorization') !== `Basic ${btoa(`${this.kunci}:`)}`) return jawab(401, {})
    const badan = isi.body ? JSON.parse(String(isi.body)) : null
    if (url.endsWith('/snap/v1/transactions')) {
      const { order_id, gross_amount } = badan.transaction_details
      if (this.transaksi.has(order_id)) return jawab(400, { error_messages: ['order_id sudah dipakai'] })
      this.alamatKabar = new Headers(isi.headers).get('x-override-notification')
      this.daftar(order_id, gross_amount, badan.callbacks?.finish)
      return jawab(201, { token: 'uji', redirect_url: `${this.dasar}/${order_id}` })
    }
    const [, order, aksi] = /\/v2\/([^/]+)\/(status|refund)$/.exec(url)!, t = this.transaksi.get(order)
    if (!t?.status) return jawab(404, {})
    if (aksi === 'status') return jawab(200, this.kabar(order))
    if (this.tolakRefund) return jawab(this.tolakRefund, {})
    if (!this.refund.some((r) => r.kunci === badan.refund_key)) this.refund.push({ order, jumlah: badan.amount, kunci: badan.refund_key })
    t.status = badan.amount < t.jumlah ? 'partial_refund' : 'refund'
    if (this.putusSetelahRefund) { this.putusSetelahRefund = false; throw new TypeError('fetch failed') }
    return jawab(200, {})
  }) as typeof fetch
}
