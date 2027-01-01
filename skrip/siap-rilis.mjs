// Apa yang masih kurang sebelum aplikasi diunggah ke toko. Jalankan: node skrip/siap-rilis.mjs
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { kurangUsaha } from '../situs/bangun.mjs'

const akar = new URL('../', import.meta.url), ada = (p) => existsSync(new URL(p, akar)), baca = (p) => readFileSync(new URL(p, akar), 'utf8')
const json = (p) => (ada(p) ? JSON.parse(baca(p)) : {})
const { expo } = json('aplikasi/app.json'), eas = json('aplikasi/eas.json')
// .env menunjuk ke proyek uji. Yang dikirim ke toko isinya dari .env.asli.
const PROYEK_UJI = 'rbuxdqxivgljmmwdymqb'
const env = ada('aplikasi/.env.asli') ? Object.fromEntries(baca('aplikasi/.env.asli').split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()])) : {}
const sidik = (p) => (ada(p) ? createHash('sha256').update(readFileSync(new URL(p, akar))).digest('hex').slice(0, 16) : '')
const png = (p) => { if (!ada(p)) return ''; const b = readFileSync(new URL(p, akar)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` }
// Teks toko: tiap judul di toko.md menulis batasnya, misalnya "## Deskripsi pendek (80)".
const teks = ada('docs/toko.md') ? [...baca('docs/toko.md').matchAll(/^## (.+) \((\d+)\)\r?\n+```\r?\n([\s\S]*?)\r?\n```/gm)].map(([, nama, batas, isi]) => ({ nama, batas: +batas, panjang: [...isi].length })) : []

const IKON_BAWAAN = ['7a667804bb80a6a4']
const kode = [
  ['Ikon sudah ikon Pawtner', !IKON_BAWAAN.includes(sidik('aplikasi/assets/images/icon.png')) && png('aplikasi/assets/images/icon.png') === '1024x1024' && !expo.ios?.icon],
  ['Nama paket terisi', /^[a-z]\w*(\.[a-z]\w*)+$/.test(expo.android?.package ?? '') && expo.android.package === expo.ios?.bundleIdentifier],
  ['Izin yang tidak dipakai diblokir', expo.android?.blockedPermissions?.includes('android.permission.SYSTEM_ALERT_WINDOW') === true],
  ['Cara bangun buat toko ada', eas.build?.production?.android?.buildType === 'app-bundle' && eas.build.production.autoIncrement === true && eas.cli?.appVersionSource === 'remote'],
  ['Gambar toko ada', png('toko/ikon-512.png') === '512x512' && png('toko/sampul-1024x500.png') === '1024x500' && ada('toko/layar-1.png') && ada('toko/layar-2.png')],
  [`Teks toko muat${teks.filter((t) => t.panjang > t.batas).map((t) => `, kepanjangan: ${t.nama} ${t.panjang}/${t.batas}`).join('')}`, teks.length >= 5 && teks.every((t) => t.panjang > 0 && t.panjang <= t.batas)],
]
const kurang = kurangUsaha()
const pemilik = [
  [`Data usaha di situs/usaha.json${kurang.length ? `, kosong atau salah: ${kurang.join(', ')}` : ''}`, kurang.length === 0],
  ['Proyek Supabase asli di aplikasi/.env.asli, bukan proyek uji', /^https:\/\/\w+\.supabase\.co$/.test(env.EXPO_PUBLIC_SUPABASE_URL ?? '') && !env.EXPO_PUBLIC_SUPABASE_URL.includes(PROYEK_UJI) && /^sb_publishable_/.test(env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '')],
  ['Alamat situs di aplikasi/.env.asli (EXPO_PUBLIC_SITUS)', /^https:\/\/[\w-]+(\.[\w-]+)+/.test(env.EXPO_PUBLIC_SITUS ?? '')],
  ['Nomor WhatsApp di aplikasi/.env.asli (EXPO_PUBLIC_WHATSAPP)', /^62\d{8,13}$/.test(env.EXPO_PUBLIC_WHATSAPP ?? '')],
  ['Proyek Expo tersambung (eas init)', Boolean(expo.extra?.eas?.projectId)],
  ['Kunci Firebase buat notifikasi Android (google-services.json)', ada('aplikasi/google-services.json') && Boolean(expo.android?.googleServicesFile)],
  ['Teks kesehatan ditinjau dokter hewan (docs/teks-kesehatan.md)', ada('docs/teks-kesehatan.md') && /^Ditinjau oleh: \S/m.test(baca('docs/teks-kesehatan.md'))],
]
const tulis = (judul, daftar) => { console.log(`\n${judul}`); for (const [nama, beres] of daftar) console.log(`  ${beres ? 'beres ' : 'KURANG'}  ${nama}`) }
tulis('Kode', kode); tulis('Dari pemilik', pemilik)
const sisa = [...kode, ...pemilik].filter(([, beres]) => !beres).length
console.log(sisa ? `\nMasih kurang ${sisa}. Langkahnya di docs/rilis.md.` : '\nDi laptop sudah lengkap. Cek juga isi server Expo, langkah 5 di docs/rilis.md, baru bangun.')
process.exitCode = sisa ? 1 : 0
