// Duitku tiruan buat uji dan buat server.ts. Bentuknya mengikuti dokumen Duitku POP.
import { createHash, createHmac } from 'node:crypto'
import type { Kabar } from '../supabase/functions/_bersama/duitku.ts'

type Transaksi = { jumlah: number; kode: '00' | '01' | '02'; kembali: string; kabar: string; menit: number }
export class DuitkuPalsu {
  merchant = 'DUJI'; kunci = 'kunci-uji'; dasar: string
  transaksi = new Map<string, Transaksi>()
  panggilan: string[] = []
  mati = false
  constructor(dasar = 'http://localhost:54321/bayar-palsu') { this.dasar = dasar }

  tanda(isi: string) { return createHmac('sha256', this.kunci).update(isi).digest('hex') }
  ubah(order: string, kode: '00' | '01' | '02') { this.transaksi.get(order)!.kode = kode }
  kabar(order: string, beda: Partial<Kabar> = {}): Kabar {
    const t = this.transaksi.get(order)
    const k = { merchantCode: this.merchant, amount: String(t?.jumlah ?? 0), merchantOrderId: order, reference: `ref-${order}`, paymentCode: 'SP', resultCode: t?.kode ?? '01', publisherOrderId: 'pub1', ...beda }
    return { ...k, signature: this.tanda(k.merchantCode + k.amount + k.merchantOrderId + k.reference + k.paymentCode + k.resultCode + k.publisherOrderId) }
  }

  ambil = (async (url: string, isi: RequestInit = {}) => {
    const jawab = (status: number, j: object) => new Response(JSON.stringify(j), { status })
    this.panggilan.push(url)
    if (this.mati) throw new TypeError('fetch failed')
    const teks = String(isi.body), b = JSON.parse(teks), h = new Headers(isi.headers)
    if (url === 'https://api-sandbox.duitku.com/api/merchant/createInvoice') {
      const waktu = h.get('x-duitku-timestamp')!
      const benar = this.tanda(this.merchant + waktu + createHash('sha256').update(teks).digest('hex'))
      if (h.get('x-duitku-signature') !== benar || h.get('x-duitku-signature-version') !== '2' || h.get('x-duitku-merchantcode') !== this.merchant) return jawab(401, { Message: 'Unauthorized' })
      this.transaksi.set(b.merchantOrderId, { jumlah: b.paymentAmount, kode: '01', kembali: b.returnUrl, kabar: b.callbackUrl, menit: b.expiryPeriod })
      return jawab(200, { merchantCode: this.merchant, reference: 'ref', paymentUrl: `${this.dasar}/${b.merchantOrderId}`, statusCode: '00', statusMessage: 'SUCCESS' })
    }
    if (url !== 'https://sandbox.duitku.com/webapi/api/merchant/transactionStatus') throw new Error(`alamat asing ${url}`)
    if (b.signature !== this.tanda(b.merchantCode + b.merchantOrderId)) return jawab(401, { Message: 'Wrong signature' })
    const t = this.transaksi.get(b.merchantOrderId)
    return t ? jawab(200, { merchantOrderId: b.merchantOrderId, reference: 'ref', amount: String(t.jumlah), fee: '0.00', statusCode: t.kode }) : jawab(404, { Message: 'Transaction not found' })
  }) as typeof fetch
}
