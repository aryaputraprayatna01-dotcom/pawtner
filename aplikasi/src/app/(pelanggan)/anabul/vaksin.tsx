import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { CatatanVaksin } from '@/fitur/anabul/CatatanVaksin'
import { useAnabul, useTambahVaksin, type Anabul } from '@/fitur/anabul/data'
import { unggahFoto } from '@/fitur/anabul/foto'
import { NAMA_VAKSIN, saranBerlaku, VAKSIN_BUAT, type JenisVaksin } from '@/fitur/anabul/vaksin'
import { pesanGalat } from '@/lib/galat'
import { bacaTanggal, hariIni, isianTanggal, ketikTanggal } from '@/lib/tanggal'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Pilihan } from '@/ui/Pilihan'
import { Tombol } from '@/ui/Tombol'

export default function FormVaksin() {
  const { hewan, jenis } = useLocalSearchParams<{ hewan: string; jenis?: JenisVaksin }>()
  const kueri = useAnabul()
  const a = kueri.data?.find((x) => x.id === hewan)
  return a ? <Form anabul={a} awal={jenis} /> : <Halaman judul="Catat vaksin" balik><Keadaan kueri={kueri} /></Halaman>
}

function Form({ anabul: a, awal }: { anabul: Anabul; awal?: JenisVaksin }) {
  const [jenis, setJenis] = useState(awal ?? VAKSIN_BUAT[a.jenis][0])
  const [suntik, setSuntik] = useState('')
  const [ubahan, setUbahan] = useState<string>() // undefined: ikut usulan
  const [bukti, setBukti] = useState<{ uri: string; width: number }>()
  const [salah, setSalah] = useState<{ suntik?: string; sampai?: string }>({})
  const [galat, setGalat] = useState<string>()
  const [sibuk, setSibuk] = useState(false)
  const tambah = useTambahVaksin()
  const tglSuntik = bacaTanggal(suntik)
  const sampai = ubahan ?? (tglSuntik ? isianTanggal(saranBerlaku(jenis, tglSuntik, a.lahir)) : '')

  const pilihBukti = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
    if (!r.canceled) setBukti(r.assets[0])
  }
  const kirim = async () => {
    const tglSampai = bacaTanggal(sampai)
    const s: typeof salah = {}
    if (!tglSuntik || tglSuntik > hariIni() || tglSuntik < a.lahir) s.suntik = 'Tanggalnya belum bener.'
    else if (!tglSampai || tglSampai <= tglSuntik) s.sampai = 'Harus setelah tanggal disuntik.'
    setSalah(s); setGalat(undefined)
    if (Object.keys(s).length || !tglSuntik || !tglSampai) return
    setSibuk(true)
    try {
      const bukti_path = bukti ? await unggahFoto('vaksin', bukti, a.id) : null
      await tambah.mutateAsync({ hewan_id: a.id, jenis, diberikan_pada: tglSuntik, berlaku_sampai: tglSampai, bukti_path })
      router.back()
    } catch (e) { setGalat(pesanGalat(e)) } finally { setSibuk(false) }
  }

  return (
    <Halaman judul={`Vaksin ${a.nama}`} balik>
      <Pilihan label="Vaksin apa?" nilai={jenis} daftar={VAKSIN_BUAT[a.jenis].map((j) => [j, NAMA_VAKSIN[j]] as const)} onPilih={(j) => { setJenis(j); setUbahan(undefined) }} />
      <Isian label="Tanggal disuntik" value={suntik} onChangeText={(t) => setSuntik(ketikTanggal(t))} salah={salah.suntik} keyboardType="number-pad" placeholder="Contoh: 14/08/2026" />
      <Isian label="Berlaku sampai" value={sampai} onChangeText={(t) => setUbahan(ketikTanggal(t))} salah={salah.sampai} ket="Cocokin sama buku vaksinnya, ya." keyboardType="number-pad" placeholder="Contoh: 14/08/2027" />
      <Tombol label={bukti ? 'Foto buku vaksin siap. Ganti?' : 'Pasang foto buku vaksin'} jenis="garis" onPress={() => { void pilihBukti() }} style={{ marginBottom: 18 }} />
      <Galat teks={galat} />
      <Tombol label="Simpan vaksin" onPress={() => { void kirim() }} sibuk={sibuk} />
      <CatatanVaksin hewanId={a.id} jenis={jenis} />
    </Halaman>
  )
}
