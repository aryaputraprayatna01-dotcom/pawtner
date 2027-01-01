// Memotret layar buat toko dari data contoh. Nyalakan dulu:
//   node db-uji/server.ts
//   di aplikasi/: EXPO_PUBLIC_SUPABASE_URL=http://localhost:54321 EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=uji npx expo start --web --port 8082
// Lalu: node skrip/potret.mjs
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { bukaChrome } from './chrome.mjs'

const WEB = 'http://localhost:8082', SERVER = 'http://localhost:54321'
const LAYAR = [['/', 'Oyen lagi nginep'], ['/pesanan/oyen', 'Kabar'], ['/nginep', 'Oyen', ['18 Januari', '22 Januari']], ['/grooming', 'Oyen', ['Mandi dan potong kuku', '4 Januari', '10.30']], ['/anabul', 'Oyen']]
const FOTO = readFileSync(new URL('../aplikasi/assets/foto/oyen-jendela.jpg', import.meta.url)).toString('base64')
const tidur = (ms) => new Promise((ok) => setTimeout(ok, ms))

const c = await bukaChrome()
const tunggu = async (teks) => { for (let i = 0; i < 40; i++) { if (await c.jalankan(`document.body?.innerText.includes(${JSON.stringify(teks)}) && [...document.images].every((g) => g.complete || !g.checkVisibility())`).catch(() => false)) return tidur(1800); await tidur(300) } throw new Error(`"${teks}" nggak muncul di ${await c.jalankan('location.pathname + "\\n" + document.body.innerText.slice(0, 300) + "\\n" + [...document.images].filter((g) => !g.complete).length')}`) }
try {
  await c.ukuran(360, 720, 3, true) // 1080 x 2160, batas 2:1 dari Play Store
  await c.buka(WEB); await tunggu('Masuk')
  await c.jalankan(`(async () => {
    const masuk = (siapa) => fetch('${SERVER}/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: 'uji:' + siapa + '@contoh.id' }) }).then((r) => r.json())
    const suruh = (s, jalur, body, tipe = 'application/json') => fetch('${SERVER}' + jalur, { method: 'POST', headers: { authorization: 'Bearer ' + s.access_token, 'content-type': tipe }, body })
    const raka = await masuk('raka'), naya = await masuk('naya')
    const [t] = await suruh(raka, '/rest/v1/rpc/tugas', '{}').then((r) => r.json())
    const foto = t.pesanan_id + '/contoh.jpg'
    await suruh(raka, '/storage/v1/object/kabar/' + foto, await fetch('data:image/jpeg;base64,${FOTO}').then((r) => r.blob()), 'image/jpeg')
    const kabar = (isi, foto, berat, makan, buang) => suruh(raka, '/rest/v1/rpc/kirim_kabar', JSON.stringify({ p_pesanan: t.pesanan_id, p_isi: isi, p_foto: foto, p_berat: berat, p_makan: makan, p_buang_air: buang }))
    await kabar('Sarapannya habis. Abis itu minta digaruk.', null, 4.8, 'habis', 'normal')
    await kabar('Siangnya rebahan di dekat jendela.', foto, null, null, null)
    localStorage.setItem('pawtner-sesi-localhost', JSON.stringify(naya)); localStorage.setItem('uji-pesanan', t.pesanan_id)
  })()`)
  const id = await c.jalankan(`localStorage.getItem('uji-pesanan')`)
  for (const [i, [alamat, teks, ketuk = []]] of LAYAR.entries()) {
    await c.buka(WEB + alamat.replace('/oyen', `/${id}`)); await tidur(1200); await tunggu(teks)
    for (const nama of ketuk) { await c.jalankan(`[...document.querySelectorAll('[role=button],[role=radio],button')].find((e) => e.checkVisibility() && (e.ariaLabel || e.innerText).includes(${JSON.stringify(nama)})).click()`); await tidur(900) }
    await c.potret(fileURLToPath(new URL(`../toko/layar-${i + 1}.png`, import.meta.url))); console.log(`layar-${i + 1}.png`, alamat)
  }
} finally { await c.tutup() }
