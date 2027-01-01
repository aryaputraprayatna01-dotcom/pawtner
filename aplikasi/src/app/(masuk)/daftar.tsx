import { useState } from 'react'
import { daftar, periksaDaftar } from '@/fitur/akun/aksi'
import { SetujuHukum } from '@/fitur/akun/Hukum'
import { pesanGalat } from '@/lib/galat'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Tombol } from '@/ui/Tombol'

export default function Daftar() {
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
    try { await daftar(isi) } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <Halaman judul="Kenalan dulu, yuk" balik>
      <Isian label="Nama kamu" value={isi.nama} onChangeText={ubah('nama')} salah={salah.nama} autoComplete="name" textContentType="name" />
      <Isian label="Email" value={isi.email} onChangeText={ubah('email')} salah={salah.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <Isian label="Kata sandi" value={isi.sandi} onChangeText={ubah('sandi')} salah={salah.sandi} ket="Minimal 8 huruf." secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
      <Galat teks={galat} />
      <Tombol label="Daftar" onPress={() => { void kirim() }} sibuk={sibuk} />
      <SetujuHukum />
    </Halaman>
  )
}
