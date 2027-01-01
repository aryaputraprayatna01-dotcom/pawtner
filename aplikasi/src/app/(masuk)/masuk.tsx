import { Link } from 'expo-router'
import { useState } from 'react'
import { StyleSheet } from 'react-native'
import { masuk, periksaEmail } from '@/fitur/akun/aksi'
import { pesanGalat } from '@/lib/galat'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function Masuk() {
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [salahEmail, setSalahEmail] = useState<string>()
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState(false)

  const kirim = async () => {
    const salah = periksaEmail(email)
    setSalahEmail(salah); setGalat(undefined)
    if (salah) return
    setSibuk(true)
    try { await masuk(email, sandi) } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <Halaman>
      <Teks style={gaya.logo}>Pawtner</Teks>
      <Teks jenis="h1">Masuk dulu, yuk</Teks>
      <Teks jenis="redup" style={gaya.sub}>Biar jadwal anabulmu kesimpen.</Teks>
      <Isian label="Email" value={email} onChangeText={setEmail} salah={salahEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <Isian label="Kata sandi" value={sandi} onChangeText={setSandi} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={() => { void kirim() }} />
      <Galat teks={galat} />
      <Tombol label="Masuk" onPress={() => { void kirim() }} sibuk={sibuk} mati={!email || !sandi} />
      <Link href="/lupa-sandi" style={gaya.tautan}>Lupa kata sandi?</Link>
      <Link href="/daftar" style={gaya.tautan}>Belum punya akun? Daftar</Link>
    </Halaman>
  )
}

const gaya = StyleSheet.create({
  logo: { fontFamily: huruf.berat, fontSize: 22, lineHeight: 28, letterSpacing: -1, marginTop: 28, marginBottom: 44 },
  sub: { marginTop: 3, marginBottom: 22 },
  tautan: { fontFamily: huruf.tebal, fontSize: 15, color: warna.laut, textAlign: 'center', paddingVertical: 14, marginTop: 6 },
})
