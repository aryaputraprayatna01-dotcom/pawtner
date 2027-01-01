import { lepasNotif } from '@/fitur/notif/data'
import { supabase } from '@/lib/supabase'

export type Pendaftar = { nama: string; email: string; sandi: string }
const rapikan = (email: string) => email.trim().toLowerCase()
/** Lempar galat dari Supabase, supaya pemanggil cukup pakai try/catch dan pesanGalat(). */
const cek = ({ error }: { error: unknown }) => { if (error) throw error }

/** Sesi yang gagal diperbarui bukan berarti selesai: lempar, jangan diam-diam berhenti. */
async function sesiSekarang() {
  const { data: { session }, error } = await supabase.auth.getSession()
  cek({ error })
  if (!session) throw new Error('belum masuk')
  return session
}

export const periksaEmail = (email: string) => (/^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Emailnya belum bener.')
export const periksaSandi = (sandi: string) => (sandi.length >= 8 ? undefined : 'Minimal 8 huruf, ya.')
export const periksaTelepon = (telepon: string) => /^(\+?62|0)8\d{7,11}$/.test(telepon.replace(/[\s-]/g, ''))

export function periksaDaftar({ nama, email, sandi }: Pendaftar) {
  const salah: Partial<Record<keyof Pendaftar, string>> = {}
  if (!nama.trim()) salah.nama = 'Namanya diisi dulu, ya.'
  const e = periksaEmail(email), s = periksaSandi(sandi)
  if (e) salah.email = e
  if (s) salah.sandi = s
  return salah
}

export async function daftar({ nama, email, sandi }: Pendaftar) {
  const { data, error } = await supabase.auth.signUp({ email: rapikan(email), password: sandi, options: { data: { nama: nama.trim() } } })
  cek({ error })
  if (!data.session) throw { code: 'email_not_confirmed' }
}

export async function masuk(email: string, sandi: string) {
  cek(await supabase.auth.signInWithPassword({ email: rapikan(email), password: sandi }))
}

/** Pengguna tanpa email. Datanya cuma bisa dibuka dari HP atau browser ini, sampai dia bikin akun. */
export async function masukTamu() { cek(await supabase.auth.signInAnonymously({ options: { data: { nama: 'Tamu' } } })) }

/** Tamu jadi akun biasa. Penggunanya tetap sama, jadi anabul dan pesanannya ikut. */
export async function bikinAkun({ nama, email, sandi }: Pendaftar) {
  const session = await sesiSekarang()
  if (!session.user.is_anonymous) return // sudah jadi akun, jangan sampai sandinya ikut terganti
  // Nama dulu: begitu emailnya terpasang, mengulang langkah itu ditolak server.
  cek(await supabase.from('profil').update({ nama: nama.trim() }).eq('id', session.user.id))
  const { data, error } = await supabase.auth.updateUser({ email: rapikan(email), password: sandi, data: { nama: nama.trim() } })
  cek({ error })
  if (data.user?.is_anonymous) throw { code: 'email_not_confirmed' }
  await supabase.auth.refreshSession() // email dan nama di halaman bayar dibaca dari token
}

// scope local: tetap bisa keluar walau internet putus.
export async function keluar() {
  await lepasNotif()
  cek(await supabase.auth.signOut({ scope: 'local' }))
}

export async function kirimLupaSandi(email: string) { cek(await supabase.auth.resetPasswordForEmail(rapikan(email))) }

export async function gantiSandi({ email, kode, sandi }: { email: string; kode: string; sandi: string }) {
  // Kode cuma bisa dipakai sekali. Kalau sesinya sudah ada, berarti kodenya sudah diterima.
  const { data } = await supabase.auth.getSession()
  if (!data.session) cek(await supabase.auth.verifyOtp({ email: rapikan(email), token: kode.trim(), type: 'recovery' }))
  cek(await supabase.auth.updateUser({ password: sandi }))
}

export async function hapusAkun() {
  const session = await sesiSekarang()
  cek(await supabase.rpc('cek_hapus_akun')) // sebelum foto, supaya yang ditolak tidak kehilangan fotonya
  const { data: pesanan, error } = await supabase.from('pesanan_saya').select('id, status_tampil')
  cek({ error })
  // Foto kabar ada di folder pesanannya. Yang belum pernah jalan tidak punya foto.
  const kabar = (pesanan ?? []).filter((p) => ['selesai', 'batal'].includes(p.status_tampil)).map((p) => ['kabar', p.id as string])
  for (const [nama, folder] of [['hewan', session.user.id], ['vaksin', session.user.id], ...kabar]) {
    const bucket = supabase.storage.from(nama)
    const { data: isi, error: galat } = await bucket.list(folder, { limit: 1000 })
    cek({ error: galat })
    if (isi?.length) cek(await bucket.remove(isi.map((b) => `${folder}/${b.name}`)))
  }
  cek(await supabase.rpc('hapus_akun'))
  await keluar()
}
