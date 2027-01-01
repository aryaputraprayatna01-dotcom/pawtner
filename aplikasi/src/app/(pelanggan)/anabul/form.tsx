import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, Switch, View } from 'react-native'
import { useSesi } from '@/fitur/akun/sesi'
import { useAnabul, useSimpanAnabul, type Anabul } from '@/fitur/anabul/data'
import { unggahFoto, useUrlFoto } from '@/fitur/anabul/foto'
import { bacaBerat, buluTebal } from '@/fitur/anabul/vaksin'
import { pesanGalat } from '@/lib/galat'
import { bacaTanggal, hariIni, isianTanggal, ketikTanggal } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Camera } from '@/ui/ikon'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Muka } from '@/ui/Muka'
import { Pilihan } from '@/ui/Pilihan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function FormAnabul() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const kueri = useAnabul()
  if (id === undefined) return <Form />
  const lama = kueri.data?.find((a) => a.id === id)
  return lama ? <Form lama={lama} /> : <Halaman judul="Anabul" balik><Keadaan kueri={kueri} /></Halaman>
}

function Form({ lama }: { lama?: Anabul }) {
  const { sesi } = useSesi()
  const simpan = useSimpanAnabul()
  const [isi, setIsi] = useState({
    nama: lama?.nama ?? '', jenis: lama?.jenis ?? 'kucing', ras: lama?.ras ?? '', kelamin: lama?.kelamin ?? 'jantan',
    lahir: lama ? isianTanggal(lama.lahir) : '', berat: lama ? String(lama.berat_kg).replace('.', ',') : '', alergi: lama?.alergi ?? '', catatan: lama?.catatan ?? '',
    kontak: lama?.kontak_darurat ?? '', dokter: lama?.dokter ?? '', izin: lama?.izin_darurat ?? '',
  })
  const [tebal, setTebal] = useState(lama?.bulu_tebal) // undefined: ikut tebakan dari rasnya
  const [foto, setFoto] = useState<{ uri: string; width: number }>()
  const [salah, setSalah] = useState<{ nama?: string; ras?: string; lahir?: string; berat?: string }>({})
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState(false)
  const fotoLama = useUrlFoto(lama?.foto_path ?? null)
  const ubah = <K extends keyof typeof isi>(k: K) => (v: (typeof isi)[K]) => setIsi((s) => ({ ...s, [k]: v }))
  const buluNya = tebal ?? buluTebal(isi.ras)

  const pilihFoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3, 4], quality: 1 })
    if (!r.canceled) setFoto(r.assets[0])
  }
  const kirim = async () => {
    const lahir = bacaTanggal(isi.lahir), berat = bacaBerat(isi.berat)
    const s: typeof salah = {}
    if (!isi.nama.trim()) s.nama = 'Namanya diisi dulu, ya.'
    if (!isi.ras.trim()) s.ras = 'Rasnya apa? Campuran juga nggak apa-apa.'
    if (!lahir || lahir > hariIni()) s.lahir = 'Tulis kayak gini, ya: 14/08/2023.'
    if (!berat) s.berat = 'Beratnya belum bener.'
    setSalah(s); setGalat(undefined)
    if (Object.keys(s).length || !lahir || !berat || !sesi) return
    const atauKosong = (t: string) => t.trim() || null
    setSibuk(true)
    try {
      const foto_path = foto ? await unggahFoto('hewan', foto, 'anabul') : lama?.foto_path ?? null
      await simpan.mutateAsync({ id: lama?.id, pemilik: sesi.user.id, isi: {
        nama: isi.nama.trim(), jenis: isi.jenis, ras: isi.ras.trim(), kelamin: isi.kelamin, lahir, berat_kg: berat, bulu_tebal: buluNya,
        alergi: atauKosong(isi.alergi), catatan: atauKosong(isi.catatan), foto_path, kontak_darurat: atauKosong(isi.kontak), dokter: atauKosong(isi.dokter), izin_darurat: atauKosong(isi.izin),
      } })
      router.back()
    } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <Halaman judul={lama ? `Ubah data ${lama.nama}` : 'Siapa namanya?'} balik>
      <Pressable role="button" aria-label="Pilih foto" onPress={() => { void pilihFoto() }} style={gaya.foto}>
        <Muka nama={isi.nama || '?'} foto={foto?.uri ?? fotoLama} ukuran={84} />
        <Camera size={20} color={warna.laut} /><Teks style={gaya.biru}>{foto || fotoLama ? 'Ganti foto' : 'Pasang foto'}</Teks>
      </Pressable>
      <Isian label="Nama" value={isi.nama} onChangeText={ubah('nama')} salah={salah.nama} maxLength={40} />
      {!lama && <Pilihan label="Kucing atau anjing?" nilai={isi.jenis} daftar={[['kucing', 'Kucing'], ['anjing', 'Anjing']]} onPilih={ubah('jenis')} />}
      <Isian label="Ras" value={isi.ras} onChangeText={ubah('ras')} salah={salah.ras} />
      <Pilihan label="Jantan atau betina?" nilai={isi.kelamin} daftar={[['jantan', 'Jantan'], ['betina', 'Betina']]} onPilih={ubah('kelamin')} />
      <Isian label="Tanggal lahir" value={isi.lahir} onChangeText={(t) => ubah('lahir')(ketikTanggal(t))} salah={salah.lahir} ket="Hari/bulan/tahun. Kira-kira juga boleh." keyboardType="number-pad" placeholder="Contoh: 14/08/2023" />
      <Isian label="Berat (kg)" value={isi.berat} onChangeText={ubah('berat')} salah={salah.berat} keyboardType="decimal-pad" placeholder="Contoh: 4,8" />
      <View style={gaya.baris}>
        <View style={{ flex: 1 }}><Teks jenis="tebal">Bulunya tebal, dua lapis</Teks><Teks jenis="kecil">Kami pakai buat milih perawatan yang aman.</Teks></View>
        <Switch aria-label="Bulunya tebal, dua lapis" value={buluNya} onValueChange={setTebal} trackColor={{ true: warna.laut, false: '#a9b8c8' }} thumbColor={warna.putih} />
      </View>
      <Isian label="Alergi" value={isi.alergi} onChangeText={ubah('alergi')} ket="Kosongin kalau nggak ada." />
      <Isian label="Pesan buat petugas" value={isi.catatan} onChangeText={ubah('catatan')} ket="Kebiasaan, makanan, takutnya apa." multiline maxLength={500} />

      <Teks jenis="h2" style={{ marginTop: 12, marginBottom: 12 }}>Kalau ada apa-apa</Teks>
      <Isian label="Siapa yang dihubungi?" value={isi.kontak} onChangeText={ubah('kontak')} placeholder="Nama dan nomor HP" />
      <Isian label="Dokter langganan" value={isi.dokter} onChangeText={ubah('dokter')} />
      <Pilihan label="Kalau gawat?" nilai={isi.izin} daftar={[['Telepon dulu', 'Telepon dulu'], ['Langsung ke klinik', 'Langsung ke klinik']]} onPilih={ubah('izin')} />
      <Galat teks={galat} />
      <Tombol label="Simpan" onPress={() => { void kirim() }} sibuk={sibuk} />
    </Halaman>
  )
}

const gaya = StyleSheet.create({
  foto: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18, alignSelf: 'flex-start' },
  biru: { color: warna.laut, fontFamily: huruf.tebal },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18, minHeight: 48 },
})
