import { useState } from 'react'
import { periksaDaftar, type Pendaftar } from './aksi'
import { SetujuHukum } from './Hukum'
import { pesanGalat } from '@/lib/galat'
import { Galat, Isian } from '@/ui/Isian'
import { Tombol } from '@/ui/Tombol'

/** Dipakai pendaftar baru dan tamu yang mau punya akun. */
export function FormDaftar({ label, kirim: simpan }: { label: string; kirim(isi: Pendaftar): Promise<void> }) {
  const [isi, setIsi] = useState({ nama: '', email: '', sandi: '' })
  const [salah, setSalah] = useState<ReturnType<typeof periksaDaftar>>({})
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState(false)
  const ubah = (k: keyof typeof isi) => (v: string) => setIsi((s) => ({ ...s, [k]: v }))

  const kirim = async () => {
    const s = periksaDaftar(isi)
    setSalah(s); setGalat(undefined)
    if (Object.keys(s).length) return
    setSibuk(true)
    try { await simpan(isi) } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <>
      <Isian label="Nama kamu" value={isi.nama} onChangeText={ubah('nama')} salah={salah.nama} autoComplete="name" textContentType="name" />
      <Isian label="Email" value={isi.email} onChangeText={ubah('email')} salah={salah.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <Isian label="Kata sandi" value={isi.sandi} onChangeText={ubah('sandi')} salah={salah.sandi} ket="Minimal 8 huruf." secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
      <Galat teks={galat} />
      <Tombol label={label} onPress={() => { void kirim() }} sibuk={sibuk} />
      <SetujuHukum dengan={label.toLowerCase()} />
    </>
  )
}
