import { router } from 'expo-router'
import { useState } from 'react'
import { kirimLupaSandi, periksaEmail } from '@/fitur/akun/aksi'
import { pesanGalat } from '@/lib/galat'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function LupaSandi() {
  const [email, setEmail] = useState('')
  const [salah, setSalah] = useState<string>()
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState(false)

  const kirim = async () => {
    const s = periksaEmail(email)
    setSalah(s); setGalat(undefined)
    if (s) return
    setSibuk(true)
    try {
      await kirimLupaSandi(email)
      router.push({ pathname: '/sandi-baru', params: { email: email.trim() } })
    } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <Halaman judul="Lupa kata sandi?" balik>
      <Teks jenis="redup" style={{ marginBottom: 20 }}>Tenang. Kami kirim kode ke emailmu.</Teks>
      <Isian label="Email" value={email} onChangeText={setEmail} salah={salah} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <Galat teks={galat} />
      <Tombol label="Kirim kode" onPress={() => { void kirim() }} sibuk={sibuk} mati={!email} />
    </Halaman>
  )
}
