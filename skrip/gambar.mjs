// Menggambar semua ikon dan sampul toko dari satu bentuk: kalung merah dengan liontin kuning, sama seperti di Beranda.
// Jalankan: node skrip/gambar.mjs
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { bukaChrome } from './chrome.mjs'

const akar = new URL('../', import.meta.url), jalur = (p) => fileURLToPath(new URL(p, akar))
const b64 = (p) => readFileSync(new URL(p, akar)).toString('base64')
const C = { tinta: '#17202e', langit: '#c9e0f1', merah: '#c9301c', kuning: '#ffc42e' }
const TALI = 'M -700 -372 Q 512 972 1724 -372' // melengkung terus sampai lewat tepi, seberapa pun gambarnya dikecilkan

const tali = (warna = C.merah) => `<path d="${TALI}" fill="none" stroke="${warna}" stroke-width="132"/>`
const jahitan = `<path d="${TALI}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="13" stroke-dasharray="42 30" stroke-linecap="round"/>`
const huruf = (isi, warna) => `<text x="512" y="791" text-anchor="middle" font-family="Jakarta" font-weight="800" font-size="372" fill="${warna}">${isi}</text>`
const liontin = `<rect x="462" y="306" width="100" height="158" rx="50" fill="none" stroke="${C.tinta}" stroke-width="30"/><circle cx="512" cy="660" r="238" fill="${C.kuning}" stroke="${C.tinta}" stroke-width="30"/>${huruf('P', C.tinta)}`
// Satu warna: hurufnya dilubangi, supaya tetap terbaca waktu HP mewarnainya sendiri.
const polos = (pakaiTali) => `<mask id="m"><rect x="-2000" y="-2000" width="5000" height="5000" fill="#fff"/>${huruf('P', '#000')}</mask><g mask="url(#m)">${pakaiTali ? tali('#fff') : ''}<rect x="462" y="306" width="100" height="158" rx="50" fill="none" stroke="#fff" stroke-width="34"/><circle cx="512" cy="660" r="253" fill="#fff"/></g>`
const svg = (isi, { kotak = '0 0 1024 1024', latar = '' } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kotak}" width="100%" height="100%" style="display:block;background:${latar}">${isi}</svg>`
// Android memotong tepi ikon jadi lingkaran atau kotak. Yang penting ada di 66/108 bagian tengah.
const aman = (isi) => `<g transform="translate(512 512) scale(.64) translate(-512 -604)">${isi}</g>`
const LIONTIN_SAJA = '242 282 540 650'

const sampul = `<div style="position:relative;width:1024px;height:500px;background:${C.langit};overflow:hidden;font-family:Jakarta;color:${C.tinta}">
  <img src="data:image/jpeg;base64,${b64('aplikasi/assets/foto/oyen-jendela.jpg')}" style="position:absolute;right:0;top:0;width:470px;height:500px;object-fit:cover">
  <div style="position:absolute;left:0;top:0;width:100%;height:30px;background:${C.merah}"></div>
  <svg style="position:absolute;left:0;top:0" width="1024" height="30"><line x1="0" y1="15" x2="1024" y2="15" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-dasharray="13 9"/></svg>
  <svg style="position:absolute;left:52px;top:4px" width="100" height="120" viewBox="${LIONTIN_SAJA}">${liontin}</svg>
  <div style="position:absolute;left:56px;top:172px;font-size:84px;font-weight:800;letter-spacing:-4px;line-height:1">Pawtner</div>
  <div style="position:absolute;left:58px;top:284px;width:430px;font-size:31px;font-weight:600;line-height:1.35">Grooming dan titip nginep buat kucing dan anjing di Jabodetabek.</div>
</div>`

const IKON = 'aplikasi/assets/images/'
const DAFTAR = [
  [`${IKON}icon.png`, 1024, 1024, svg(tali() + jahitan + liontin, { latar: C.langit })],
  [`${IKON}android-icon-foreground.png`, 1024, 1024, svg(aman(tali() + jahitan + liontin)), true],
  [`${IKON}android-icon-monochrome.png`, 1024, 1024, svg(aman(polos(true))), true],
  [`${IKON}splash-icon.png`, 432, 520, svg(liontin, { kotak: LIONTIN_SAJA }), true],
  [`${IKON}notif.png`, 96, 96, svg(polos(false), { kotak: '182 276 660 660' }), true],
  [`${IKON}favicon.png`, 48, 48, svg(liontin, { kotak: '182 276 660 660' }), true],
  ['toko/ikon-512.png', 512, 512, svg(tali() + jahitan + liontin, { latar: C.langit })],
  ['toko/sampul-1024x500.png', 1024, 500, sampul],
]

mkdirSync(new URL('toko/', akar), { recursive: true })
const c = await bukaChrome()
const H = 'aplikasi/node_modules/@expo-google-fonts/plus-jakarta-sans/'
const muka = [['600SemiBold', 600], ['800ExtraBold', 800]].map(([n, w]) => `@font-face{font-family:Jakarta;font-weight:${w};src:url(data:font/ttf;base64,${b64(`${H}${n}/PlusJakartaSans_${n}.ttf`)})}`).join('')
await c.jalankan(`document.write(${JSON.stringify(`<!doctype html><style>${muka}html,body{margin:0;height:100%;background:transparent}</style><body></body>`)}); document.close(); Promise.all([600, 800].map((w) => document.fonts.load(w + ' 20px Jakarta'))).then(() => 1)`)
for (const [berkas, w, h, isi, tembus = false] of DAFTAR) {
  await c.ukuran(w, h)
  await c.jalankan(`document.body.innerHTML = ${JSON.stringify(isi)}; Promise.all([...document.images].map((g) => g.decode())).then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))).then(() => 1)`)
  await c.potret(jalur(berkas), { tembus })
  console.log(berkas, `${w}x${h}`)
}
await c.tutup()
