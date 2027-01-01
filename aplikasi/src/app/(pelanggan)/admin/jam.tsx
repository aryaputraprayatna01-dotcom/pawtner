import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTabel, useUbah, type Jam as J, type Libur } from '@/fitur/admin/data'
import { pesanGalat } from '@/lib/galat'
import { supabase } from '@/lib/supabase'
import { bacaTanggal, ketikTanggal, tulisTanggal } from '@/lib/tanggal'
import { warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Pilihan } from '@/ui/Pilihan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const HARI = [['1', 'Senin'], ['2', 'Selasa'], ['3', 'Rabu'], ['4', 'Kamis'], ['5', 'Jumat'], ['6', 'Sabtu'], ['0', 'Minggu']] as const
type Hari = (typeof HARI)[number][0]
const tulis = (jam: string) => jam.slice(0, 5).replace(':', '.')
/** '9.00' atau '09:30' -> '09:00:00'. */
const baca = (t: string) => { const m = /^([01]?\d|2[0-3])[.:]([0-5]\d)$/.exec(t.trim()); return m ? `${m[1].padStart(2, '0')}:${m[2]}:00` : null }

export default function Jam() {
  const lokasi = useTabel<{ id: string }>('lokasi', 'id, nama, alamat', 'nama').data?.[0]?.id // shortcut: satu lokasi
  const kueri = useTabel<J>('jam_grooming', 'hari, jam, kapasitas', 'jam')
  const [hari, setHari] = useState<Hari>('1')
  const [baru, setBaru] = useState('')
  const [untuk, setUntuk] = useState<'satu' | 'semua'>('satu')
  const [salah, setSalah] = useState(false)
  const ubah = useUbah()
  const namaHari = HARI.find(([h]) => h === hari)![1]
  if (!kueri.data || !lokasi) return <Halaman judul="Jam grooming" balik><Keadaan kueri={kueri} /></Halaman>
  const daftar = kueri.data.filter((j) => String(j.hari) === hari)
  const baris = (j: J) => ({ ganti: (kapasitas: number) => () => supabase.from('jam_grooming').update({ kapasitas }).eq('lokasi_id', lokasi).eq('hari', j.hari).eq('jam', j.jam), hapus: () => supabase.from('jam_grooming').delete().eq('lokasi_id', lokasi).eq('hari', j.hari).eq('jam', j.jam) })
  const tambah = () => {
    const jam = baca(baru)
    setSalah(jam === null)
    if (!jam) return
    const isi = (untuk === 'semua' ? [0, 1, 2, 3, 4, 5, 6] : [Number(hari)]).filter((h) => !kueri.data.some((j) => j.hari === h && j.jam === jam)).map((h) => ({ lokasi_id: lokasi, hari: h, jam, kapasitas: 1 }))
    if (isi.length) ubah.mutate(() => supabase.from('jam_grooming').insert(isi), { onSuccess: () => setBaru('') })
    else setBaru('')
  }
  return (
    <Halaman judul="Jam grooming" balik>
      <Teks jenis="kecil" style={{ marginBottom: 12 }}>Berlaku tiap minggu, sampai 90 hari ke depan. Yang udah dipesan tetap jalan.</Teks>
      <Pilihan label="Hari" nilai={hari} daftar={HARI} onPilih={setHari} />
      <Galat teks={ubah.isError ? pesanGalat(ubah.error) : undefined} />
      {daftar.length === 0 && <Teks>{namaHari} tutup.</Teks>}
      {daftar.map((j) => {
        const jam = tulis(j.jam), aksi = baris(j)
        return (
          <View key={j.jam} role="group" aria-label={`${namaHari} jam ${jam}`} style={gaya.baris}>
            <View style={{ flex: 1 }}><Teks jenis="tebal">{jam}</Teks><Teks jenis="kecil">{j.kapasitas} anabul</Teks></View>
            <Tombol label="−" sebutan={`Kurangi kapasitas jam ${jam}`} jenis="garis" mati={j.kapasitas <= 1} onPress={() => ubah.mutate(aksi.ganti(j.kapasitas - 1))} />
            <Tombol label="+" sebutan={`Tambah kapasitas jam ${jam}`} jenis="garis" mati={j.kapasitas >= 50} onPress={() => ubah.mutate(aksi.ganti(j.kapasitas + 1))} />
            <Tombol label="Hapus" sebutan={`Hapus jam ${jam}`} jenis="teks" onPress={() => ubah.mutate(aksi.hapus)} />
          </View>
        )
      })}
      <View style={{ marginTop: 22 }}>
        <Isian label="Jam baru" value={baru} onChangeText={setBaru} placeholder="Contoh: 09.00" salah={salah ? 'Contohnya 09.00.' : undefined} keyboardType="numbers-and-punctuation" />
        <Pilihan label="Buat" nilai={untuk} daftar={[['satu', `${namaHari} aja`], ['semua', 'Semua hari']] as const} onPilih={setUntuk} />
        <Tombol label="Tambah jam" jenis="tinta" onPress={tambah} sibuk={ubah.isPending} />
      </View>
      <DaftarLibur />
    </Halaman>
  )
}

function DaftarLibur() {
  const kueri = useTabel<Libur>('libur', 'tanggal, ket', 'tanggal')
  const [tgl, setTgl] = useState('')
  const [salah, setSalah] = useState(false)
  const ubah = useUbah()
  const tambah = () => {
    const tanggal = bacaTanggal(tgl)
    setSalah(tanggal === null)
    if (tanggal) ubah.mutate(() => supabase.from('libur').insert({ tanggal, ket: null }), { onSuccess: () => setTgl('') })
  }
  return (
    <>
      <Teks jenis="h2" style={{ marginTop: 32, marginBottom: 6 }}>Libur</Teks>
      <Teks jenis="kecil" style={{ marginBottom: 10 }}>Grooming tutup di tanggal ini. Pesanan yang udah masuk harus dibatalin sendiri dari menu Pesanan.</Teks>
      {(kueri.data ?? []).map((l) => (
        <View key={l.tanggal} style={gaya.baris}>
          <Teks style={{ flex: 1 }}>{tulisTanggal(l.tanggal)} {l.tanggal.slice(0, 4)}{l.ket && `, ${l.ket}`}</Teks>
          <Tombol label="Buka lagi" sebutan={`Buka lagi ${tulisTanggal(l.tanggal)}`} jenis="teks" onPress={() => ubah.mutate(() => supabase.from('libur').delete().eq('tanggal', l.tanggal))} />
        </View>
      ))}
      <Isian label="Tanggal libur" value={tgl} onChangeText={(t) => setTgl(ketikTanggal(t))} placeholder="Contoh: 20/03/2027" salah={salah ? 'Tanggalnya belum bener.' : undefined} keyboardType="number-pad" />
      <Galat teks={ubah.isError ? pesanGalat(ubah.error) : undefined} />
      <Tombol label="Tambah libur" jenis="tinta" onPress={tambah} sibuk={ubah.isPending} />
    </>
  )
}

const gaya = StyleSheet.create({ baris: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64, paddingVertical: 6, borderTopWidth: 1, borderTopColor: warna.garis } })
