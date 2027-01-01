// Bahasa Duitku diubah jadi bahasa Pawtner. Tanpa API Deno, supaya bisa diuji di Node.
export type Kabar = {
  merchantCode: string; amount: string; merchantOrderId: string; reference: string
  paymentCode: string; resultCode: string; publisherOrderId: string; signature: string
}
const teks = new TextEncoder()
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
export const sha256 = async (isi: string) => hex(await crypto.subtle.digest('SHA-256', teks.encode(isi)))
/** HMAC-SHA256 dengan API Key, huruf kecil. */
export async function tanda(isi: string, kunci: string) {
  const k = await crypto.subtle.importKey('raw', teks.encode(kunci), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', k, teks.encode(isi)))
}

/** Rumus V2: menutup jumlah dan hasilnya juga, jadi kabar yang lolos bisa dipercaya isinya. */
export async function tandaSah(k: Kabar, merchant: string, kunci: string): Promise<boolean> {
  if (k.merchantCode !== merchant) return false
  const benar = await tanda([k.merchantCode, k.amount, k.merchantOrderId, k.reference, k.paymentCode, k.resultCode, k.publisherOrderId].map((x) => x ?? '').join(''), kunci)
  const dapat = String(k.signature)
  let beda = benar.length ^ dapat.length // semua huruf dibandingkan, jadi lamanya tidak membocorkan isinya
  for (let i = 0; i < benar.length; i++) beda |= benar.charCodeAt(i) ^ dapat.charCodeAt(i)
  return beda === 0
}

export const bacaHasil = (kode: string): 'lunas' | 'gagal' | 'tunggu' => (kode === '00' ? 'lunas' : kode === '02' ? 'gagal' : 'tunggu')
/** '380000' atau '380000.00' -> 380000. Null kalau bukan rupiah bulat. */
export const bacaJumlah = (t: string): number | null => (/^\d+(\.0+)?$/.test(t) ? Number(t) : null)
