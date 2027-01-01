// Sekali sebelum semua uji: jalankan migrasi, simpan hasilnya, lalu tiap berkas uji tinggal menyalin.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buatInduk } from './siapkan.ts'

export default async function () {
  delete process.env.INDUK_UJI
  const db = await buatInduk(), isi = await db.dumpDataDir('none')
  await db.close()
  const berkas = fileURLToPath(new URL('./node_modules/.cache/induk.tar', import.meta.url))
  mkdirSync(new URL('./node_modules/.cache/', import.meta.url), { recursive: true })
  writeFileSync(berkas, Buffer.from(await isi.arrayBuffer()))
  process.env.INDUK_UJI = berkas
}
