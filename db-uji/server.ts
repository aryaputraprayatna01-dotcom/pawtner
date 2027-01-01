// Tiruan Supabase di laptop, buat mencoba aplikasi sebelum ada proyek Supabase.
// Databasenya asli (Postgres di dalam Node) dengan migrasi yang sama. Hanya login, REST, dan berkas yang ditiru.
// Data hilang tiap dimatikan. Token tidak diperiksa, jadi hanya mendengarkan di laptop ini sendiri.
// Jalankan: node db-uji/server.ts
import type { Transaction } from '@electric-sql/pglite'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { readFileSync } from 'node:fs'
import { layaniBayar, layaniKabar, type Alat } from '../supabase/functions/_bersama/alur.ts'
import { DuitkuPalsu } from './duitku-palsu.ts'
import { siapkan } from './siapkan.ts'

const PORT = 54321
const { db, sebagai, sebagaiServer } = await siapkan()
await db.exec(readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8'))

type Json = Record<string, unknown>
const sandi = new Map<string, string>() // email -> kata sandi uji
const berkas = new Map<string, { isi: Buffer; tipe: string }>()

class Galat extends Error { status: number; isi: Json; constructor(status: number, isi: Json) { super(JSON.stringify(isi)); this.status = status; this.isi = isi } }
const nama = (s: string) => { if (!/^\w+$/.test(s)) throw new Galat(400, { message: `nama tidak sah: ${s}` }); return `"${s}"` }

// ---------- Login ----------
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
/** kunci: email, atau id buat tamu yang belum punya email. */
async function sesi(kunci: string) {
  const { rows: [u] } = await db.query<Json>('select id, email, email is null as is_anonymous, raw_user_meta_data as user_metadata from auth.users where email = $1 or id::text = $1', [kunci])
  if (!u) throw new Galat(403, { code: 'user_not_found', message: 'User not found' })
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24
  const user = { ...u, aud: 'authenticated', role: 'authenticated', app_metadata: {}, created_at: new Date().toISOString() }
  return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, email: u.email, exp, role: 'authenticated' })}.uji`, token_type: 'bearer', expires_in: 3600 * 24, expires_at: exp, refresh_token: `uji:${u.id}`, user }
}
const dariToken = (q: IncomingMessage): { sub?: string; email?: string } => {
  try { return JSON.parse(Buffer.from((q.headers.authorization ?? '').split('.')[1], 'base64url').toString()) } catch { return {} }
}
const KODE = '123456' // kode lupa sandi, selalu sama

async function login(jalur: string, url: URL, isi: Json, q: IncomingMessage) {
  const email = String(isi.email ?? '')
  if (jalur === 'signup' && !email) { // tamu
    const { rows: [u] } = await db.query<{ id: string }>('insert into auth.users (raw_user_meta_data) values ($1) returning id', [isi.data ?? {}])
    return sesi(u.id)
  }
  if (jalur === 'signup') {
    if (sandi.has(email)) throw new Galat(422, { code: 'user_already_exists', message: 'User already registered' })
    await db.query('insert into auth.users (email, raw_user_meta_data) values ($1, $2)', [email, isi.data ?? {}])
    sandi.set(email, String(isi.password))
    return sesi(email)
  }
  if (jalur === 'token') {
    if (url.searchParams.get('grant_type') === 'refresh_token') {
      return sesi(String(isi.refresh_token).replace(/^uji:/, '')).catch(() => { throw new Galat(400, { code: 'refresh_token_not_found', message: 'Invalid Refresh Token' }) })
    }
    if (!sandi.has(email) || sandi.get(email) !== isi.password) throw new Galat(400, { code: 'invalid_credentials', message: 'Invalid login credentials' })
    return sesi(email)
  }
  if (jalur === 'verify') {
    if (isi.token !== KODE || !sandi.has(email)) throw new Galat(403, { code: 'otp_expired', message: 'Token has expired or is invalid' })
    return sesi(email)
  }
  if (jalur === 'user') {
    const id = dariToken(q).sub ?? '', lama = (await sesi(id)).user as { email?: string }
    if (email && sandi.has(email)) throw new Galat(422, { code: 'email_exists', message: 'A user with this email address has already been registered' })
    await db.query('update auth.users set email = coalesce($2, email), raw_user_meta_data = raw_user_meta_data || $3 where id = $1', [id, email || null, isi.data ?? {}])
    if (isi.password) sandi.set(email || lama.email!, String(isi.password))
    return (await sesi(id)).user
  }
  return {} // recover, logout
}

// ---------- REST ----------
const SAMA: Record<string, string> = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' }
function saring(url: URL, p: unknown[]) {
  const w = [...url.searchParams].filter(([k]) => !['select', 'order', 'limit', 'columns'].includes(k)).map(([k, v]) => {
    const [op, ...r] = v.split('.'), nilai = r.join('.')
    if (op === 'is') return `${nama(k)} is ${nilai === 'null' ? 'null' : nilai === 'true' ? 'true' : 'false'}`
    if (op === 'in') { p.push(nilai.slice(1, -1).split(',')); return `${nama(k)}::text = any($${p.length}::text[])` }
    if (!SAMA[op]) throw new Galat(400, { message: `saringan belum didukung: ${op}` })
    p.push(nilai); return `${nama(k)} ${SAMA[op]} $${p.length}`
  })
  return w.length ? ` where ${w.join(' and ')}` : ''
}
const kolom = (url: URL) => (url.searchParams.get('select') ?? '*').split(',').map((k) => (k.trim() === '*' ? '*' : nama(k.trim()))).join(', ')

async function tabel(t: Transaction, tab: string, url: URL, q: IncomingMessage, isi: unknown) {
  const p: unknown[] = [], dari = `public.${nama(tab)}`
  const balikan = String(q.headers.prefer ?? '').includes('return=representation') ? ` returning ${kolom(url)}` : ''
  if (q.method === 'GET') {
    const urut = url.searchParams.get('order')?.split(',').map((o) => { const [k, arah] = o.split('.'); return `${nama(k)} ${arah === 'desc' ? 'desc' : 'asc'}` })
    const batas = Number(url.searchParams.get('limit') ?? 0)
    const sql = `select ${kolom(url)} from ${dari}${saring(url, p)}${urut ? ` order by ${urut.join(', ')}` : ''}${batas ? ` limit ${batas}` : ''}`
    return (await t.query<{ j: Json[] }>(`select coalesce(json_agg(x), '[]') j from (${sql}) x`, p)).rows[0].j
  }
  if (q.method === 'DELETE') return (await t.query<Json>(`delete from ${dari}${saring(url, p)}${balikan}`, p)).rows
  const baris = Array.isArray(isi) ? isi : [isi], k = Object.keys(baris[0] as Json).map(nama)
  p.push(JSON.stringify(baris))
  const sumber = `json_populate_recordset(null::${dari}, $1::json) r`
  if (q.method === 'POST') return (await t.query<Json>(`insert into ${dari} (${k.join(', ')}) select ${k.map((x) => `r.${x}`).join(', ')} from ${sumber}${balikan}`, p)).rows
  return (await t.query<Json>(`update ${dari} set ${k.map((x) => `${x} = (select r.${x} from ${sumber})`).join(', ')}${saring(url, p)}${balikan}`, p)).rows
}

async function fungsi(t: Transaction, f: string, isi: Json) {
  const { rows: [info] } = await t.query<{ banyak: boolean; jenis: string; hasil: string }>(
    `select p.proretset banyak, ty.typtype jenis, ty.typname hasil from pg_proc p join pg_type ty on ty.oid = p.prorettype where p.pronamespace = 'public'::regnamespace and p.proname = $1`, [f])
  if (!info) throw new Galat(404, { code: 'PGRST202', message: `fungsi ${f} tidak ada` })
  const k = Object.keys(isi), panggil = `public.${nama(f)}(${k.map((x, i) => `${nama(x)} => $${i + 1}`).join(', ')})`, p = Object.values(isi)
  if (info.hasil === 'void') { await t.query(`select ${panggil}`, p); return null }
  if (info.banyak) return (await t.query<{ j: unknown }>(`select coalesce(json_agg(x), '[]') j from ${panggil} x`, p)).rows[0].j
  return (await t.query<{ j: unknown }>(info.jenis === 'c' ? `select row_to_json(x) j from ${panggil} x` : `select to_json(${panggil}) j`, p)).rows[0].j
}

// ---------- Berkas ----------
async function simpanan(jalur: string[], url: URL, q: IncomingMessage, mentah: Buffer, r: ServerResponse) {
  const uid = dariToken(q).sub ?? ''
  const isi = () => JSON.parse(mentah.toString() || '{}') as Json
  const [aksi, ...sisa] = jalur // setelah /storage/v1/object/
  if (q.method === 'GET' && aksi === 'sign') {
    const b = berkas.get(sisa.join('/'))
    if (!b) throw new Galat(404, { message: 'Object not found' })
    r.writeHead(200, { 'content-type': b.tipe, 'access-control-allow-origin': '*' }).end(b.isi)
    return undefined
  }
  if (aksi === 'sign') {
    const [bucket, ...p] = sisa
    const ada = await sebagai(uid, (t) => t.query('select 1 from storage.objects where bucket_id = $1 and name = $2', [bucket, p.join('/')]))
    if (!ada.rows.length) throw new Galat(400, { message: 'Object not found' })
    return { signedURL: `/object/sign/${sisa.join('/')}?token=uji` }
  }
  if (aksi === 'list') {
    const pre = `${String(isi().prefix).replace(/\/$/, '')}/`
    return (await sebagai(uid, (t) => t.query<{ name: string }>('select name from storage.objects where bucket_id = $1 and starts_with(name, $2)', [sisa[0], pre]))).rows.map((x) => ({ name: x.name.slice(pre.length) }))
  }
  if (q.method === 'DELETE') {
    const hapus = isi().prefixes as string[]
    await sebagai(uid, (t) => t.query('delete from storage.objects where bucket_id = $1 and name = any($2)', [aksi, hapus]))
    hapus.forEach((n) => berkas.delete(`${aksi}/${n}`))
    return []
  }
  const n = sisa.join('/')
  await sebagai(uid, (t) => t.query('insert into storage.objects (bucket_id, name) values ($1, $2)', [aksi, n]))
  berkas.set(`${aksi}/${n}`, { isi: mentah, tipe: q.headers['content-type'] ?? 'image/jpeg' })
  return { Key: `${aksi}/${n}`, Id: n, path: n }
}

// ---------- Data contoh ----------
const CONTOH = JSON.parse(readFileSync(new URL('./contoh.json', import.meta.url), 'utf8')) as { email: string; sandi: string; id: string }
await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{"nama": "Naya"}')`, [CONTOH.id, CONTOH.email])
sandi.set(CONTOH.email, CONTOH.sandi)
// Sandinya sama dengan akun contoh.
for (const [email, n, peran] of [['raka@contoh.id', 'Raka', 'petugas'], ['wulan@contoh.id', 'Wulan', 'admin']]) {
  await db.query('insert into auth.users (email, raw_user_meta_data) values ($1, $2)', [email, { nama: n }])
  await db.query('update profil set peran = $2 where id = (select id from auth.users where email = $1)', [email, peran])
  sandi.set(email, CONTOH.sandi)
}
await db.exec(readFileSync(new URL('./contoh.sql', import.meta.url), 'utf8').replaceAll(':naya', `'${CONTOH.id}'`))
for (const n of ['oyen', 'kinta']) {
  const jalur = `${CONTOH.id}/${n}.jpg`
  await db.query(`insert into storage.objects (bucket_id, name) values ('hewan', $1)`, [jalur])
  berkas.set(`hewan/${jalur}`, { isi: readFileSync(new URL(`../acuan/public/hewan/${n}.jpg`, import.meta.url)), tipe: 'image/jpeg' })
}

// ---------- Bayar ----------
// Alurnya kode yang sama dengan Edge Function. Yang palsu cuma Duitku-nya.
const duitku = new DuitkuPalsu(`http://localhost:${PORT}/bayar-palsu`)
const alat = (uid = ''): Alat => ({
  asli: false, merchant: duitku.merchant, kunci: duitku.kunci, alamatKabar: `http://localhost:${PORT}/balik`, ambil: duitku.ambil,
  server: (f, a) => sebagaiServer((t) => fungsi(t, f, a as Json)), pelanggan: (f, a) => sebagai(uid, (t) => fungsi(t, f, a as Json)),
})
const KODE_PALSU: Record<string, '00' | '02'> = { lunas: '00', gagal: '02' }
async function halamanPalsu([order, aksi]: string[], q: IncomingMessage) {
  const t = duitku.transaksi.get(order)
  if (!t) throw new Galat(404, { message: 'tagihan tidak ada' })
  if (q.method === 'POST' && KODE_PALSU[aksi]) { duitku.ubah(order, KODE_PALSU[aksi]); await layaniKabar(alat(), duitku.kabar(order)) }
  const tombol = (a: string, teks: string) => `<form method="post" action="/bayar-palsu/${order}/${a}"><button>${teks}</button></form>`
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Duitku palsu</title>
<style>body{font:18px system-ui;padding:24px;display:grid;gap:12px}button{font:inherit;padding:14px;width:100%}</style>
<b>Duitku palsu</b><span>Rp${t.jumlah.toLocaleString('id-ID')}, kode ${t.kode}</span>
${q.method === 'POST' ? 'Tercatat. Tutup halaman ini.' : tombol('lunas', 'Lunas') + tombol('gagal', 'Gagal')}`
}

createServer(async (q, r) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': String(q.headers['access-control-request-headers'] ?? '*'), 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': '*' }
  const kirim = (status: number, isi: unknown) => r.writeHead(status, { ...cors, 'content-type': 'application/json' }).end(isi === null ? 'null' : JSON.stringify(isi))
  if (q.method === 'OPTIONS') return void r.writeHead(204, cors).end()
  const url = new URL(q.url ?? '/', `http://localhost:${PORT}`), jalur = decodeURIComponent(url.pathname).split('/').slice(1)
  try {
    const potong: Buffer[] = []
    for await (const c of q) potong.push(c as Buffer)
    const mentah = Buffer.concat(potong)
    if (jalur[0] === 'storage') { const h = await simpanan(jalur.slice(3), url, q, mentah, r); return h === undefined ? undefined : void kirim(200, h) }
    if (jalur[0] === 'bayar-palsu') return void r.writeHead(200, { 'content-type': 'text/html' }).end(await halamanPalsu(jalur.slice(1), q))
    const isi = JSON.parse(mentah.toString() || '{}') as Json
    if (jalur[0] === 'functions') return void kirim(200, await layaniBayar(alat(dariToken(q).sub), isi, { nama: 'Uji', email: dariToken(q).email ?? '' }))
    if (jalur[0] === 'auth') return void kirim(200, await login(jalur[2], url, isi, q))
    const h = await sebagai(dariToken(q).sub ?? '', (t) => (jalur[2] === 'rpc' ? fungsi(t, jalur[3], isi) : tabel(t, jalur[2], url, q, isi)))
    const satu = String(q.headers.accept ?? '').includes('pgrst.object') && Array.isArray(h)
    if (satu && h.length !== 1) throw new Galat(406, { code: 'PGRST116', message: 'The result contains 0 rows' })
    kirim(200, satu ? h[0] : h)
  } catch (e) {
    if (e instanceof Galat) return void kirim(e.status, { ...e.isi, error_code: e.isi.code })
    const g = e as { code?: string; message?: string }
    kirim(400, { code: g.code, message: g.message, details: null, hint: null })
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Supabase tiruan siap di http://localhost:${PORT}. Akun contoh ada di db-uji/contoh.json.`))
