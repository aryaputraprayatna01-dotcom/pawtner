// Mengisi data usaha ke semua halaman. Hasilnya di situs/jadi/, tinggal diunggah ke tempat hosting mana saja.
// node situs/bangun.mjs            menolak jalan selagi usaha.json belum lengkap
// node situs/bangun.mjs --contoh   memakai data contoh, cuma buat dilihat
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const sini = new URL('./', import.meta.url), jadi = new URL('jadi/', sini), aset = new URL('../aplikasi/', sini)
const CONTOH = { nama: 'CONTOH', alamat: 'CONTOH ALAMAT', email: 'contoh@contoh.id', whatsapp: '620000000000', server: 'CONTOH NEGARA', mulaiGrooming: 'Rp0', mulaiNginep: 'Rp0', berlaku: 'CONTOH TANGGAL' }
const usaha = () => JSON.parse(readFileSync(new URL('usaha.json', sini), 'utf8'))
const BENTUK = { whatsapp: /^62\d{8,13}$/, email: /^\S+@\S+\.\S+$/ }
/** Isian yang masih kosong, atau bentuknya salah. */
export const kurangUsaha = () => { const u = usaha(); return Object.keys(CONTOH).filter((k) => !(BENTUK[k] ?? /\S/).test(String(u[k] ?? ''))) }
const aman = (s) => String(s).replace(/[&<>"]/g, (h) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[h])

const ATAS = (judul) => `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${judul}</title>
<link rel="icon" href="ikon.png">
<link rel="stylesheet" href="gaya.css">
</head>
<body>
<header><a class="logo" href="index.html">Pawtner</a></header>
<main>`
const BAWAH = `</main>
<footer>
<p>{{nama}}<br>{{alamat}}</p>
<p><a href="mailto:{{email}}">{{email}}</a><br><a href="https://wa.me/{{whatsapp}}">WhatsApp</a></p>
<p><a href="privasi.html">Kebijakan privasi</a><br><a href="syarat.html">Syarat pemakaian</a><br><a href="hapus-akun.html">Hapus akun</a></p>
</footer>
</body>
</html>
`

export function bangun(contoh = false) {
  const kurang = kurangUsaha()
  if (kurang.length && !contoh) throw new Error(`Isi atau betulkan dulu di situs/usaha.json: ${kurang.join(', ')}`)
  const data = contoh ? CONTOH : usaha()
  rmSync(jadi, { recursive: true, force: true }); mkdirSync(jadi)
  for (const f of readdirSync(new URL('halaman/', sini))) {
    const isi = readFileSync(new URL(`halaman/${f}`, sini), 'utf8'), judul = isi.match(/<!-- judul: (.+) -->/)[1]
    const html = (ATAS(judul) + isi.replace(/<!-- judul: .+ -->\r?\n/, '') + BAWAH).replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in data)) throw new Error(`${f}: {{${k}}} nggak dikenal`); return aman(data[k]) })
    writeFileSync(new URL(f, jadi), html)
  }
  cpSync(new URL('gaya.css', sini), new URL('gaya.css', jadi))
  cpSync(new URL('assets/images/favicon.png', aset), new URL('ikon.png', jadi))
  for (const f of ['oyen-jendela', 'mandi', 'nginep']) cpSync(new URL(`assets/foto/${f}.jpg`, aset), new URL(`${f}.jpg`, jadi))
  for (const n of ['500Medium', '700Bold', '800ExtraBold']) cpSync(new URL(`node_modules/@expo-google-fonts/plus-jakarta-sans/${n}/PlusJakartaSans_${n}.ttf`, aset), new URL(`${n}.ttf`, jadi))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { bangun(process.argv.includes('--contoh')); console.log('Jadi, di situs/jadi/') } catch (e) { console.error(e.message); process.exitCode = 1 }
}
