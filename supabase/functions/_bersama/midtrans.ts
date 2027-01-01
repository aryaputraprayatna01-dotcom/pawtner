// Bahasa Midtrans diubah jadi bahasa Pawtner. Tanpa API Deno, supaya bisa diuji di Node.
export type Kabar = {
  order_id: string; status_code: string; gross_amount: string; signature_key: string
  transaction_status: string; fraud_status?: string; payment_type: string; transaction_id: string
}

/** SHA512(order_id + status_code + gross_amount + Signature Secret Key). */
export async function tandaSah(k: Kabar, kunci: string): Promise<boolean> {
  const isi = new TextEncoder().encode(`${k.order_id}${k.status_code}${k.gross_amount}${kunci}`)
  const benar = [...new Uint8Array(await crypto.subtle.digest('SHA-512', isi))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const tanda = String(k.signature_key)
  let beda = benar.length ^ tanda.length // semua huruf dibandingkan, jadi lamanya tidak membocorkan isinya
  for (let i = 0; i < benar.length; i++) beda |= benar.charCodeAt(i) ^ tanda.charCodeAt(i)
  return beda === 0
}

export function bacaHasil(k: Pick<Kabar, 'transaction_status' | 'fraud_status'>): 'lunas' | 'gagal' | 'tunggu' {
  if (k.transaction_status === 'settlement' || (k.transaction_status === 'capture' && k.fraud_status === 'accept')) return 'lunas'
  return ['deny', 'cancel', 'expire', 'failure'].includes(k.transaction_status) ? 'gagal' : 'tunggu'
}

/** '380000.00' -> 380000. Null kalau bukan rupiah bulat. */
export const bacaJumlah = (t: string): number | null => (/^\d+(\.0+)?$/.test(t) ? Number(t) : null)

const KEMBALI = /^(pawtner|exp):\/\/|^http:\/\/localhost:\d+\//
type Isi = { order_id: string; jumlah: number; detik: number; nama: string; email: string; kembali?: string; sekarang?: Date }
export function isiSnap({ order_id, jumlah, detik, nama, email, kembali, sekarang = new Date() }: Isi) {
  const batas = { unit: 'minutes', duration: Math.floor(detik / 60) }
  const wib = new Date(sekarang.getTime() + 7 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ')
  return {
    transaction_details: { order_id, gross_amount: jumlah },
    customer_details: { first_name: nama, email },
    enabled_payments: ['gopay', 'other_qris'], // cuma yang bisa direfund lewat API
    expiry: { start_time: `${wib} +0700`, ...batas },
    page_expiry: batas,
    callbacks: kembali && KEMBALI.test(kembali) ? { finish: kembali } : undefined,
  }
}
