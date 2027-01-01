import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, StyleSheet, View } from 'react-native'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { NAMA_VAKSIN, tulisBerat } from '@/fitur/anabul/vaksin'
import { DaftarKabar } from '@/fitur/kabar/DaftarKabar'
import { kerjaan, lewatWaktunya, useLangkah, useTugas, type Tugas } from '@/fitur/tugas/data'
import { pesanGalat } from '@/lib/galat'
import { tulisJam, tulisTanggal, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Lembar } from '@/ui/Lembar'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function RincianTugas() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const kueri = useTugas()
  const t = kueri.data?.find((x) => x.pesanan_id === id)
  if (!kueri.data) return <Halaman judul="Tugas" balik><Keadaan kueri={kueri} /></Halaman>
  return t ? <Rincian tugas={t} /> : <Halaman judul="Tugas" balik><Teks>Tugas ini udah nggak ada di daftar hari ini.</Teks></Halaman>
}

function Rincian({ tugas: t }: { tugas: Tugas }) {
  const hari = useHari(), foto = useUrlFoto(t.foto_path), langkah = useLangkah()
  const [tanya, setTanya] = useState<'selesaikan_tugas' | 'tidak_datang'>()
  const jalan = (l: Parameters<typeof langkah.mutate>[0]['langkah']) => langkah.mutate({ langkah: l, id: t.pesanan_id }, { onSettled: () => setTanya(undefined) })
  const baris: [string, string | null][] = [
    ['Alergi', t.alergi], ['Soal dia', t.catatan_hewan], ['Pesan pemilik', t.catatan], ['Ras', t.ras], ['Berat', t.berat_kg === null ? null : tulisBerat(t.berat_terakhir ?? t.berat_kg)],
    ['Pemilik', t.nama_pemilik], ['Kontak darurat', t.kontak_darurat], ['Dokter', t.dokter], ['Kalau darurat', t.izin_darurat], ['Dipegang', t.nama_petugas],
  ]
  return (
    <Halaman judul={t.nama_hewan} balik>
      {foto && <Image source={foto} style={gaya.foto} contentFit="cover" contentPosition="top" alt={`Foto ${t.nama_hewan}`} />}
      <Teks jenis="h2">{kerjaan(t, hari)}{t.mulai && `, jam ${tulisJam(t.mulai)}`}</Teks>
      {t.vaksin_kurang.length > 0 && <Teks role="alert" style={gaya.awas}>Vaksin belum beres: {t.vaksin_kurang.map((v) => NAMA_VAKSIN[v]).join(', ')}. Jangan digabung sama yang lain, hubungi pemiliknya dulu.</Teks>}
      <View style={{ marginVertical: 12 }}>
        {baris.filter(([, isi]) => isi).map(([label, isi]) => <View key={label} style={gaya.baris}><Teks jenis="redup" style={gaya.label}>{label}</Teks><Teks jenis="tebal" style={gaya.isi}>{isi}</Teks></View>)}
      </View>
      <Galat teks={langkah.isError ? pesanGalat(langkah.error) : undefined} />
      <View style={{ gap: 10, marginBottom: 24 }}>
        {t.status === 'dikonfirmasi' && <Tombol label={`${t.nama_hewan} udah datang`} onPress={() => jalan('mulai_tugas')} sibuk={langkah.isPending && !tanya} />}
        {t.status !== 'dikonfirmasi' && <Tombol label="Kirim kabar" onPress={() => router.push({ pathname: '/tugas/kabar', params: { id: t.pesanan_id } })} />}
        {t.status === 'berjalan' && <Tombol label="Selesai" jenis="tinta" onPress={() => { langkah.reset(); setTanya('selesaikan_tugas') }} />}
        {t.telepon && <Tombol label="Telepon pemilik" jenis="garis" onPress={() => { void Linking.openURL(`tel:${t.telepon}`) }} />}
        {lewatWaktunya(t, hari) && <Tombol label="Nggak datang" jenis="teks" onPress={() => { langkah.reset(); setTanya('tidak_datang') }} />}
      </View>
      <DaftarKabar pesananId={t.pesanan_id} namaHewan={t.nama_hewan} />
      <Lembar buka={tanya === 'selesaikan_tugas'} tutup={() => setTanya(undefined)} judul={`${t.nama_hewan} udah beres?`}>
        <Teks>{t.pulang === null ? 'Pemiliknya langsung lihat kalau udah selesai.' : t.pulang > hari ? `Jadwal jemputnya masih ${tulisTanggal(t.pulang)}. Yakin ${t.nama_hewan} udah dijemput?` : `Pastiin ${t.nama_hewan} udah dijemput pemiliknya.`}</Teks>
        <Tombol label="Ya, selesai" onPress={() => jalan('selesaikan_tugas')} sibuk={langkah.isPending} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={() => setTanya(undefined)} />
      </Lembar>
      <Lembar buka={tanya === 'tidak_datang'} tutup={() => setTanya(undefined)} judul={`${t.nama_hewan} nggak datang?`}>
        <Teks>Pesanannya ditutup dan uangnya nggak balik. Coba telepon pemiliknya dulu, ya.</Teks>
        <Tombol label="Ya, tutup pesanannya" onPress={() => jalan('tidak_datang')} sibuk={langkah.isPending} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={() => setTanya(undefined)} />
      </Lembar>
    </Halaman>
  )
}

const gaya = StyleSheet.create({
  foto: { height: 200, borderRadius: 14, backgroundColor: warna.garis, marginBottom: 14 },
  awas: { color: warna.merah, fontFamily: huruf.sedang, marginTop: 10 },
  baris: { flexDirection: 'row', gap: 16, paddingVertical: 11, borderTopWidth: 1, borderTopColor: warna.garis },
  label: { width: 120 },
  isi: { flex: 1 },
})
