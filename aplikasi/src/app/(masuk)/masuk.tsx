import { Link } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { masuk, masukTamu, periksaEmail } from '@/fitur/akun/aksi'
import { SetujuHukum } from '@/fitur/akun/Hukum'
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
  const [galat, setGalat] = useState<{ di: 'tamu' | 'akun'; teks: string }>()
  const [sibuk, setSibuk] = useState<'tamu' | 'akun'>()

  const jalankan = async (di: 'tamu' | 'akun', kerja: () => Promise<void>) => {
    setGalat(undefined); setSibuk(di)
    try { await kerja() } catch (e) { setGalat({ di, teks: pesanGalat(e) }) } finally { setSibuk(undefined) }
  }
  const kirim = async () => {
    const salah = periksaEmail(email)
    setSalahEmail(salah); setGalat(undefined)
    if (salah) return
    await jalankan('akun', () => masuk(email, sandi))
  }

  return (
    <Halaman>
      <Teks style={gaya.logo}>Pawtner</Teks>
      <Teks jenis="h1">Mau mulai dari mana?</Teks>
      <Teks jenis="redup" style={gaya.sub}>Bisa langsung pakai, tapi datanya cuma kesimpen di sini. Akunnya dibikin nanti juga boleh.</Teks>
      <Galat teks={galat?.di === 'tamu' ? galat.teks : undefined} />
      <Tombol label="Masuk sebagai tamu" onPress={() => { void jalankan('tamu', masukTamu) }} sibuk={sibuk === 'tamu'} mati={sibuk === 'akun'} />
      <SetujuHukum dengan="masuk sebagai tamu" />
      <View style={gaya.garis} />
      <Teks jenis="h2" style={gaya.punya}>Udah punya akun?</Teks>
      <Isian label="Email" value={email} onChangeText={setEmail} salah={salahEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <Isian label="Kata sandi" value={sandi} onChangeText={setSandi} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={() => { void kirim() }} />
      <Galat teks={galat?.di === 'akun' ? galat.teks : undefined} />
      <Tombol label="Masuk" jenis="tinta" onPress={() => { void kirim() }} sibuk={sibuk === 'akun'} mati={!email || !sandi || sibuk === 'tamu'} />
      <Link href="/lupa-sandi" style={gaya.tautan}>Lupa kata sandi?</Link>
      <Link href="/daftar" style={gaya.tautan}>Belum punya akun? Daftar</Link>
    </Halaman>
  )
}

const gaya = StyleSheet.create({
  logo: { fontFamily: huruf.berat, fontSize: 22, lineHeight: 28, letterSpacing: -1, marginTop: 20, marginBottom: 28 },
  sub: { marginTop: 3, marginBottom: 18 },
  garis: { height: 1, backgroundColor: warna.garis, marginVertical: 24 },
  punya: { marginBottom: 14 },
  tautan: { fontFamily: huruf.tebal, fontSize: 15, color: warna.laut, textAlign: 'center', paddingVertical: 14, marginTop: 6 },
})
