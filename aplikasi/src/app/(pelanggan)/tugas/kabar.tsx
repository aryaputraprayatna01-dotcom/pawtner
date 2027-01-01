import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { unggahFoto } from '@/fitur/anabul/foto'
import { bacaBerat, tulisBerat } from '@/fitur/anabul/vaksin'
import { NAMA_BUANG_AIR, NAMA_MAKAN, type BuangAir, type Makan } from '@/fitur/kabar/data'
import { useKirimKabar, useTugas, type Tugas } from '@/fitur/tugas/data'
import { pesanGalat } from '@/lib/galat'
import { warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Pilihan } from '@/ui/Pilihan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function FormKabar() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const kueri = useTugas()
  const t = kueri.data?.find((x) => x.pesanan_id === id)
  if (!kueri.data) return <Halaman judul="Kirim kabar" balik><Keadaan kueri={kueri} /></Halaman>
  return t ? <Form tugas={t} /> : <Halaman judul="Kirim kabar" balik><Teks>Tugas ini udah nggak ada di daftar hari ini.</Teks></Halaman>
}

type Foto = { uri: string; width: number }
function Form({ tugas: t }: { tugas: Tugas }) {
  const [isi, setIsi] = useState('')
  const [makan, setMakan] = useState<Makan | ''>('')
  const [buangAir, setBuangAir] = useState<BuangAir | ''>('')
  const [berat, setBerat] = useState('')
  const [foto, setFoto] = useState<Foto>()
  const terunggah = useRef<{ foto: Foto; path: string }>(null) // gagal kirim lalu diulang: fotonya tidak diunggah dua kali
  const [salah, setSalah] = useState<{ isi?: string; berat?: string }>({})
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState(false)
  const kirim = useKirimKabar()
  const nginep = t.jenis === 'penitipan', dulu = t.berat_terakhir ?? t.berat_kg, kini = bacaBerat(berat)
  const turun = dulu !== null && kini !== null && kini <= dulu * 0.9

  const ambil = async (dari: 'kamera' | 'galeri') => {
    setGalat(undefined)
    if (dari === 'kamera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setGalat('Kameranya belum diizinin. Buka setelan HP, atau pilih dari galeri.')
    const r = dari === 'kamera' ? await ImagePicker.launchCameraAsync({ quality: 1 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
    if (!r.canceled) setFoto(r.assets[0])
  }
  const jalan = async () => {
    const s: typeof salah = {}
    if (!isi.trim()) s.isi = pesanGalat({ message: 'KABAR_KOSONG' })
    if (berat.trim() && kini === null) s.berat = 'Tulis angkanya aja, misalnya 4,8.'
    setSalah(s); setGalat(undefined)
    if (Object.keys(s).length) return
    setSibuk(true)
    try {
      if (foto && terunggah.current?.foto !== foto) terunggah.current = { foto, path: await unggahFoto('kabar', foto, 'kabar', t.pesanan_id) }
      await kirim.mutateAsync({ id: t.pesanan_id, isi: isi.trim(), foto: foto ? terunggah.current!.path : null, berat: kini, makan: makan || null, buangAir: buangAir || null })
      router.back()
    } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <Halaman judul={`Kabar ${t.nama_hewan}`} balik>
      {foto && <Image source={foto.uri} style={gaya.foto} contentFit="cover" alt={`Foto ${t.nama_hewan}`} />}
      <View style={gaya.tombol}>
        <Tombol label={foto ? 'Ulang foto' : 'Ambil foto'} jenis="tinta" onPress={() => { void ambil('kamera') }} style={{ flex: 1 }} />
        <Tombol label="Dari galeri" jenis="garis" onPress={() => { void ambil('galeri') }} style={{ flex: 1 }} />
      </View>
      <Isian label="Kabarnya" value={isi} onChangeText={setIsi} salah={salah.isi} multiline maxLength={500} placeholder={nginep ? 'Contoh: habis main tali, langsung tidur.' : 'Contoh: udah wangi, tinggal dijemput.'} />
      {nginep && (
        <>
          <Pilihan<Makan | ''> label="Makannya" nilai={makan} daftar={Object.entries(NAMA_MAKAN) as [Makan, string][]} onPilih={setMakan} />
          <Pilihan<BuangAir | ''> label="Pup sama pipis" nilai={buangAir} daftar={Object.entries(NAMA_BUANG_AIR) as [BuangAir, string][]} onPilih={setBuangAir} />
          <Isian label="Berat (kg)" value={berat} onChangeText={setBerat} keyboardType="decimal-pad" placeholder="Contoh: 4,8"
            salah={salah.berat ?? (turun ? `Turun banyak dari ${tulisBerat(dulu!)}. Timbang ulang, terus lapor ke admin.` : undefined)} ket={dulu === null ? undefined : `Terakhir ${tulisBerat(dulu)}.`} />
        </>
      )}
      <Galat teks={galat} />
      <Tombol label="Kirim" onPress={() => { void jalan() }} sibuk={sibuk} />
    </Halaman>
  )
}

const gaya = StyleSheet.create({
  foto: { height: 240, borderRadius: 14, backgroundColor: warna.garis, marginBottom: 12 },
  tombol: { flexDirection: 'row', gap: 10, marginBottom: 18 },
})
