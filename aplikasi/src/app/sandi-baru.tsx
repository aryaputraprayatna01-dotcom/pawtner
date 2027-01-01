import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { gantiSandi, periksaSandi } from '@/fitur/akun/aksi'
import { pesanGalat } from '@/lib/galat'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function SandiBaru() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>()
  const [kode, setKode] = useState('')
  const [sandi, setSandi] = useState('')
  const [salah, setSalah] = useState<string>()
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState(false)

  const kirim = async () => {
    const s = periksaSandi(sandi)
    setSalah(s); setGalat(undefined)
    if (s) return
    setSibuk(true)
    try {
      await gantiSandi({ email, kode, sandi })
      router.replace('/')
    } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <Halaman judul="Bikin sandi baru" balik>
      <Teks jenis="redup" style={{ marginBottom: 20 }}>Kalau {email} terdaftar, kodenya udah kami kirim. Cek folder spam juga, ya.</Teks>
      <Isian label="Kode dari email" value={kode} onChangeText={setKode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" />
      <Isian label="Sandi baru" value={sandi} onChangeText={setSandi} salah={salah} ket="Minimal 8 huruf." secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
      <Galat teks={galat} />
      <Tombol label="Simpan sandi" onPress={() => { void kirim() }} sibuk={sibuk} mati={!kode || !sandi} />
    </Halaman>
  )
}
