import { router } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { AjakAkun } from '@/fitur/akun/AjakAkun'
import { hapusAkun, keluar, periksaTelepon } from '@/fitur/akun/aksi'
import { BarisHukum } from '@/fitur/akun/Hukum'
import { useProfil } from '@/fitur/akun/profil'
import { useSesi } from '@/fitur/akun/sesi'
import { Ajak } from '@/fitur/notif/Ajak'
import { pesanGalat } from '@/lib/galat'
import { supabase } from '@/lib/supabase'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Lembar } from '@/ui/Lembar'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const WA = process.env.EXPO_PUBLIC_WHATSAPP

export default function Akun() {
  const { sesi } = useSesi()
  const id = sesi?.user.id ?? '', tamu = sesi?.user.is_anonymous ?? false
  const kueri = useQueryClient()
  const profil = useProfil()
  const [telepon, setTelepon] = useState<string>()
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState<'telepon' | 'hapus'>()
  const [tanya, setTanya] = useState(false)
  const berubah = telepon !== undefined && telepon !== (profil.data?.telepon ?? '')
  const salah = berubah && telepon !== '' && !periksaTelepon(telepon) ? 'Nomor HP-nya belum bener.' : undefined

  const jalankan = async (apa: 'telepon' | 'hapus', kerja: () => Promise<unknown>) => {
    setGalat(undefined); setSibuk(apa)
    try { await kerja() } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(undefined); setTanya(false) }
  }
  const simpanTelepon = () => jalankan('telepon', async () => {
    const { error } = await supabase.from('profil').update({ telepon: telepon || null }).eq('id', id)
    if (error) throw error
    await kueri.invalidateQueries({ queryKey: ['profil'] })
    setTelepon(undefined)
  })

  return (
    <Halaman tab judul={profil.data?.nama ?? 'Akun'}>
      {!tamu && <Teks jenis="redup" style={{ marginTop: -10, marginBottom: 22 }}>{sesi?.user.email}</Teks>}
      <AjakAkun teks="Kamu lagi pakai mode tamu. Anabul dan pesananmu cuma kesimpen di sini. Bikin akun biar nggak hilang." />
      <Isian label="Nomor HP" ket="Buat dihubungi petugas kalau ada apa-apa." value={telepon ?? profil.data?.telepon ?? ''} onChangeText={setTelepon} salah={salah} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      {berubah && <Tombol label="Simpan nomor" jenis="tinta" onPress={() => { void simpanTelepon() }} sibuk={sibuk === 'telepon'} mati={salah !== undefined} />}
      <Galat teks={galat ?? (profil.isError ? pesanGalat(profil.error) : undefined)} />
      <View style={{ marginTop: 20 }}><Ajak lengkap teks="Mau dikabarin soal jadwal dan anabulmu?" /></View>
      <View style={{ gap: 12, marginTop: 12 }}>
        {profil.data?.peran === 'admin' && <Tombol label="Buka admin" jenis="tinta" onPress={() => router.push('/admin')} />}
        {WA && <Tombol label="Tanya lewat WhatsApp" jenis="garis" onPress={() => { void Linking.openURL(`https://wa.me/${WA}`) }} />}
        {/* Tamu yang keluar tidak bisa masuk lagi, jadi keluarnya selalu lewat hapus data. */}
        {tamu ? <Tombol label="Masuk ke akun lain" jenis="garis" onPress={() => setTanya(true)} />
          : <Tombol label="Keluar" jenis="garis" onPress={() => { void keluar().catch((e) => setGalat(pesanGalat(e))) }} />}
        <BarisHukum />
        {!tamu && <Tombol label="Hapus akun" jenis="teks" onPress={() => setTanya(true)} />}
      </View>
      <Lembar buka={tanya} tutup={() => setTanya(false)} judul={tamu ? 'Keluar dari mode tamu?' : 'Yakin mau hapus akun?'}>
        <Teks>Data anabul, foto, dan catatan vaksinnya ikut kehapus. Nggak bisa dibalikin lagi.</Teks>
        <Tombol label={tamu ? 'Ya, hapus dan keluar' : 'Ya, hapus semuanya'} onPress={() => { void jalankan('hapus', hapusAkun) }} sibuk={sibuk === 'hapus'} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={() => setTanya(false)} />
      </Lembar>
    </Halaman>
  )
}
