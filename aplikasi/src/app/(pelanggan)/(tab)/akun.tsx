import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { hapusAkun, keluar, periksaTelepon } from '@/fitur/akun/aksi'
import { useSesi } from '@/fitur/akun/sesi'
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
  const id = sesi?.user.id ?? ''
  const kueri = useQueryClient()
  const profil = useQuery({
    queryKey: ['profil'], enabled: id !== '',
    queryFn: async () => {
      const { data, error } = await supabase.from('profil').select('nama, telepon').eq('id', id).single()
      if (error) throw error
      return data as { nama: string; telepon: string | null }
    },
  })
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
      <Teks jenis="redup" style={{ marginTop: -10, marginBottom: 22 }}>{sesi?.user.email}</Teks>
      <Isian label="Nomor HP" ket="Buat dihubungi petugas kalau ada apa-apa." value={telepon ?? profil.data?.telepon ?? ''} onChangeText={setTelepon} salah={salah} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      {berubah && <Tombol label="Simpan nomor" jenis="tinta" onPress={() => { void simpanTelepon() }} sibuk={sibuk === 'telepon'} mati={salah !== undefined} />}
      <Galat teks={galat ?? (profil.isError ? pesanGalat(profil.error) : undefined)} />
      <View style={{ gap: 12, marginTop: 26 }}>
        {WA && <Tombol label="Tanya lewat WhatsApp" jenis="garis" onPress={() => { void Linking.openURL(`https://wa.me/${WA}`) }} />}
        <Tombol label="Keluar" jenis="garis" onPress={() => { void keluar().catch((e) => setGalat(pesanGalat(e))) }} />
        <Tombol label="Hapus akun" jenis="teks" onPress={() => setTanya(true)} />
      </View>
      <Lembar buka={tanya} tutup={() => setTanya(false)} judul="Yakin mau hapus akun?">
        <Teks>Data anabul, foto, dan catatan vaksinnya ikut kehapus. Nggak bisa dibalikin lagi.</Teks>
        <Tombol label="Ya, hapus semuanya" onPress={() => { void jalankan('hapus', hapusAkun) }} sibuk={sibuk === 'hapus'} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={() => setTanya(false)} />
      </Lembar>
    </Halaman>
  )
}
