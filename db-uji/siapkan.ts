// Postgres di dalam Node, ditambah tiruan kecil bagian Supabase yang dipakai migrasi.
import { PGlite, type Transaction } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'

const MIGRASI = new URL('../supabase/migrations/', import.meta.url)

const TIRUAN = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb not null default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean default false);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;
create schema net; create table net.kiriman (id bigserial primary key, url text, body jsonb);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.kiriman (url, body) values (url, body) returning id $$;
grant usage on schema auth, storage, public to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated;
`

export type Uji = {
  db: PGlite
  buatAkun(email: string, nama?: string): Promise<string>
  /** Jalankan sebagai pelanggan yang sudah masuk: role authenticated dan auth.uid() terisi. */
  sebagai<T>(uid: string, f: (tx: Transaction) => Promise<T>): Promise<T>
  /** Jalankan sebagai Edge Function: role service_role, tanpa auth.uid(). */
  sebagaiServer<T>(f: (tx: Transaction) => Promise<T>): Promise<T>
  /** Pesan galat, atau 'LOLOS' kalau berhasil. */
  galat(p: Promise<unknown>): Promise<string>
}

let induk: Promise<PGlite> | undefined
let terakhir: PGlite | undefined

/** Database kosong dengan semua migrasi. Waktu uji, salinannya sudah dibuat sekali oleh induk.ts. */
export async function buatInduk() {
  if (process.env.INDUK_UJI) return PGlite.create({ loadDataDir: new Blob([readFileSync(process.env.INDUK_UJI)]) })
  const db = new PGlite()
  await db.exec(TIRUAN)
  for (const nama of readdirSync(MIGRASI).filter((n) => n.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(new URL(nama, MIGRASI), 'utf8'))
  }
  return db
}

/** Database baru yang bersih untuk tiap uji. Migrasi cuma dijalankan sekali. */
export async function siapkan(): Promise<Uji> {
  induk ??= buatInduk()
  await terakhir?.close() // tiap salinan makan puluhan MB, jadi yang lama ditutup
  const db = (terakhir = (await (await induk).clone()) as PGlite)
  return {
    db,
    async buatAkun(email, nama = 'Uji') {
      const r = await db.query<{ id: string }>('insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id', [email, { nama }])
      return r.rows[0].id
    },
    sebagai: (uid, f) =>
      db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid])
        await tx.exec('set local role authenticated')
        return f(tx)
      }),
    sebagaiServer: (f) => db.transaction(async (tx) => { await tx.exec('set local role service_role'); return f(tx) }),
    galat: (p) => p.then(() => 'LOLOS', (e: Error) => e.message),
  }
}
