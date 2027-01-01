import { supabase } from '@/lib/supabase'

type Pendaftar = { nama: string; email: string; sandi: string }
const rapikan = (email: string) => email.trim().toLowerCase()
/** Lempar galat dari Supabase, supaya pemanggil cukup pakai try/catch dan pesanGalat(). */
const cek = ({ error }: { error: unknown }) => { if (error) throw error }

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

// scope local: tetap bisa keluar walau internet putus.
export async function keluar() { cek(await supabase.auth.signOut({ scope: 'local' })) }

export async function kirimLupaSandi(email: string) { cek(await supabase.auth.resetPasswordForEmail(rapikan(email))) }

export async function gantiSandi({ email, kode, sandi }: { email: string; kode: string; sandi: string }) {
  // Kode cuma bisa dipakai sekali. Kalau sesinya sudah ada, berarti kodenya sudah diterima.
  const { data } = await supabase.auth.getSession()
  if (!data.session) cek(await supabase.auth.verifyOtp({ email: rapikan(email), token: kode.trim(), type: 'recovery' }))
  cek(await supabase.auth.updateUser({ password: sandi }))
}

export async function hapusAkun() {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return
  cek(await supabase.rpc('cek_hapus_akun')) // sebelum foto, supaya yang ditolak tidak kehilangan fotonya
  for (const nama of ['hewan', 'vaksin']) {
    const bucket = supabase.storage.from(nama)
    const { data: isi, error: galat } = await bucket.list(session.user.id, { limit: 1000 })
    cek({ error: galat })
    if (isi?.length) cek(await bucket.remove(isi.map((b) => `${session.user.id}/${b.name}`)))
  }
  const { data: pesanan, error } = await supabase.from('pesanan_saya').select('id')
  cek({ error })
  const { data: kabar, error: galatKabar } = await supabase.from('kabar').select('foto_path').in('pesanan_id', (pesanan ?? []).map((p) => p.id))
  cek({ error: galatKabar })
  const foto = (kabar ?? []).flatMap((k) => (k.foto_path ? [k.foto_path as string] : []))
  if (foto.length) cek(await supabase.storage.from('kabar').remove(foto))
  cek(await supabase.rpc('hapus_akun'))
  await keluar()
}
