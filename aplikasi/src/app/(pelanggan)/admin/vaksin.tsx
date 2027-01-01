import { Image } from 'expo-image'
import { StyleSheet, View } from 'react-native'
import { useRpc, useUbah, type VaksinAdmin } from '@/fitur/admin/data'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { NAMA_VAKSIN } from '@/fitur/anabul/vaksin'
import { pesanGalat } from '@/lib/galat'
import { supabase } from '@/lib/supabase'
import { tulisTanggal } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const tgl = (t: string) => `${tulisTanggal(t)} ${t.slice(0, 4)}`

export default function Vaksin() {
  const kueri = useRpc<VaksinAdmin>('admin_vaksin')
  return (
    <Halaman judul="Cek vaksin" balik>
      {!kueri.data ? <Keadaan kueri={kueri} /> : kueri.data.length === 0 ? <Teks>Udah dicek semua.</Teks> : kueri.data.map((v) => <Satu key={v.id} vaksin={v} />)}
    </Halaman>
  )
}

function Satu({ vaksin: v }: { vaksin: VaksinAdmin }) {
  const foto = useUrlFoto(v.bukti_path, 'vaksin'), ubah = useUbah()
  const nilai = (p_status: 'terverifikasi' | 'ditolak') => ubah.mutate(() => supabase.rpc('admin_nilai_vaksin', { p_vaksin: v.id, p_status }))
  return (
    <View style={gaya.kartu}>
      <Teks jenis="h2">{v.nama_hewan}, {NAMA_VAKSIN[v.jenis]}</Teks>
      {v.nginep_mulai && <Teks style={{ color: warna.merah, fontFamily: huruf.sedang }}>Nginep mulai {tulisTanggal(v.nginep_mulai)}</Teks>}
      {v.bukti_path ? <Image source={foto} style={gaya.foto} contentFit="contain" alt={`Buku vaksin ${v.nama_hewan}`} aria-label={`Buku vaksin ${v.nama_hewan}`} /> : <Teks jenis="redup">Nggak ada fotonya.</Teks>}
      <Teks>Disuntik {tgl(v.diberikan_pada)}, berlaku sampai {tgl(v.berlaku_sampai)}</Teks>
      <Teks jenis="kecil">{v.nama_pemilik}{v.telepon && `, ${v.telepon}`}</Teks>
      <Galat teks={ubah.isError ? pesanGalat(ubah.error) : undefined} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Tombol label="Terima" sebutan={`Terima vaksin ${v.nama_hewan}`} jenis="tinta" style={{ flex: 1 }} sibuk={ubah.isPending} onPress={() => nilai('terverifikasi')} />
        <Tombol label="Tolak" sebutan={`Tolak vaksin ${v.nama_hewan}`} jenis="garis" style={{ flex: 1 }} mati={ubah.isPending} onPress={() => nilai('ditolak')} />
      </View>
    </View>
  )
}

const gaya = StyleSheet.create({
  kartu: { borderWidth: 1, borderColor: warna.garis, borderRadius: 14, padding: 16, gap: 8, marginBottom: 14 },
  foto: { height: 320, borderRadius: 10, backgroundColor: warna.kertas },
})
