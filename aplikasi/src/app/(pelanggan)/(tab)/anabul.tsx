import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useAnabul, useArsipkanAnabul, useVaksin, type Anabul as Hewan } from '@/fitur/anabul/data'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { KartuAnabul } from '@/fitur/anabul/KartuAnabul'
import { NAMA_VAKSIN, ringkasVaksin, tulisUmur } from '@/fitur/anabul/vaksin'
import { pesanGalat } from '@/lib/galat'
import { bulanPendek, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Plus, RotateCw } from '@/ui/ikon'
import { Galat } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Kenapa } from '@/ui/Kenapa'
import { Lembar } from '@/ui/Lembar'
import { Muka } from '@/ui/Muka'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const KENAPA = {
  kucing: 'Kucing yang sering nginep bareng kucing lain butuh vaksin flu tiap tahun. Panleu cukup tiap 3 tahun. Jadwal pastinya tetap ikut dokter, ya.',
  anjing: 'Anjing butuh booster pas umur setahun, habis itu distemper dan parvo cukup tiap 3 tahun. Lepto tetap tiap tahun karena perlindungannya lebih pendek. Jadwal pastinya ikut dokter, ya.',
}
const keForm = () => router.push('/anabul/form')

export default function Anabul() {
  const kueri = useAnabul()
  const [id, setId] = useState<string>()
  const daftar = kueri.data
  if (!daftar) return <Halaman tab judul="Anabul"><Keadaan kueri={kueri} /></Halaman>
  if (daftar.length === 0) return (
    <Halaman tab judul="Anabul">
      <Teks jenis="h2">Belum ada anabul di sini.</Teks>
      <Teks jenis="redup" style={{ marginTop: 4, marginBottom: 20 }}>Kenalin dulu, biar kami tahu makanannya, alerginya, sama takutnya apa.</Teks>
      <Tombol label="Tambah anabul" onPress={keForm} />
    </Halaman>
  )
  const dipilih = daftar.find((a) => a.id === id) ?? daftar[0]
  return (
    <Halaman tab>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} role="radiogroup" aria-label="Pilih anabul" style={gaya.jejer} contentContainerStyle={gaya.isiJejer}>
        {daftar.map((a) => <PilihMuka key={a.id} anabul={a} dipilih={a.id === dipilih.id} onPilih={() => setId(a.id)} />)}
        <Pressable role="button" aria-label="Tambah anabul" onPress={keForm} style={gaya.muka}>
          <View style={gaya.kosong}><Plus size={24} color={warna.redup} /></View>
          <Teks jenis="kecil" style={gaya.nama}>Tambah</Teks>
        </Pressable>
      </ScrollView>
      <Rincian key={dipilih.id} anabul={dipilih} />
    </Halaman>
  )
}

function PilihMuka({ anabul: a, dipilih, onPilih }: { anabul: Hewan; dipilih: boolean; onPilih(): void }) {
  const foto = useUrlFoto(a.foto_path)
  return (
    <Pressable role="radio" aria-label={a.nama} aria-checked={dipilih} onPress={onPilih} style={[gaya.muka, dipilih && gaya.dipilih]}>
      <Muka nama={a.nama} foto={foto} />
      <Teks jenis="kecil" style={[gaya.nama, dipilih && { color: warna.tinta, fontFamily: huruf.berat }]}>{a.nama}</Teks>
    </Pressable>
  )
}

function Rincian({ anabul: a }: { anabul: Hewan }) {
  const [balik, setBalik] = useState(false)
  const [tanya, setTanya] = useState(false)
  const vaksin = useVaksin(a.id)
  const arsipkan = useArsipkanAnabul()
  const hari = useHari()
  return (
    <>
      <KartuAnabul anabul={a} balik={balik} />
      <Pressable role="button" aria-label={balik ? 'Balik ke depan' : 'Balik kartunya'} onPress={() => setBalik(!balik)} style={gaya.tautan}>
        <RotateCw size={18} color={warna.laut} /><Teks style={gaya.biru}>{balik ? 'Balik ke depan' : 'Balik kartunya'}</Teks>
      </Pressable>

      <Teks jenis="h2" style={gaya.h2}>Vaksin</Teks>
      {!vaksin.data ? <Keadaan kueri={vaksin} /> : ringkasVaksin(a.jenis, vaksin.data, hari).map((v) => (
        <Pressable key={v.jenis} role="button" aria-label={`${NAMA_VAKSIN[v.jenis]}, catat vaksin`} style={gaya.baris}
          onPress={() => router.push({ pathname: '/anabul/vaksin', params: { hewan: a.id, jenis: v.jenis } })}>
          <Teks jenis="tebal">{NAMA_VAKSIN[v.jenis]}</Teks>
          <Teks style={[{ fontFamily: huruf.sedang }, v.status !== 'aman' && { color: v.jenis === 'lepto' ? warna.redup : warna.merah } /* lepto disarankan, tidak wajib */]}>
            {v.sampai === null ? 'Belum dicatat' : v.status === 'habis' ? `Habis ${bulanPendek(v.sampai)}` : `Sampai ${bulanPendek(v.sampai)}`}
          </Teks>
        </Pressable>
      ))}
      <Kenapa tanya="Kok jaraknya beda-beda?" jawab={KENAPA[a.jenis]} sumber="Pedoman vaksin WSAVA" url="https://pmc.ncbi.nlm.nih.gov/articles/PMC7166872/" />

      <Teks jenis="h2" style={gaya.h2}>Titip pesan ke petugas</Teks>
      <Teks style={gaya.kutip}>{a.catatan ?? `Belum ada. Tulis kebiasaan ${a.nama}, biar petugasnya siap.`}</Teks>

      <View style={{ gap: 4, marginTop: 20 }}>
        <Tombol label={`Ubah data ${a.nama}`} jenis="garis" onPress={() => router.push({ pathname: '/anabul/form', params: { id: a.id } })} />
        <Tombol label={`Hapus ${a.nama} dari daftar`} jenis="teks" onPress={() => { arsipkan.reset(); setTanya(true) }} />
      </View>
      <Lembar buka={tanya} tutup={() => setTanya(false)} judul={`Hapus ${a.nama}?`}>
        <Teks>{a.nama} ({tulisUmur(a.lahir, hari)}) nggak muncul lagi di daftarmu. Riwayat pesanannya tetap ada.</Teks>
        <Galat teks={arsipkan.isError ? pesanGalat(arsipkan.error) : undefined} />
        <Tombol label={`Ya, hapus ${a.nama}`} onPress={() => arsipkan.mutate(a.id, { onSuccess: () => setTanya(false) })} sibuk={arsipkan.isPending} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={() => setTanya(false)} />
      </Lembar>
    </>
  )
}

const gaya = StyleSheet.create({
  jejer: { flexGrow: 0, marginHorizontal: -20, borderBottomWidth: 1, borderBottomColor: warna.garis },
  isiJejer: { paddingHorizontal: 14, paddingTop: 10, gap: 8 },
  muka: { alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingBottom: 8, minWidth: 66, borderBottomWidth: 4, borderBottomColor: 'transparent' },
  dipilih: { borderBottomColor: warna.merah },
  kosong: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderStyle: 'dashed', borderColor: '#8697ab', alignItems: 'center', justifyContent: 'center' },
  nama: { fontFamily: huruf.sedang },
  tautan: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, alignSelf: 'flex-start' },
  biru: { color: warna.laut, fontFamily: huruf.tebal },
  h2: { marginTop: 10, marginBottom: 8 },
  baris: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, borderTopWidth: 1, borderTopColor: warna.garis },
  kutip: { backgroundColor: warna.kertas, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, lineHeight: 22 },
})
