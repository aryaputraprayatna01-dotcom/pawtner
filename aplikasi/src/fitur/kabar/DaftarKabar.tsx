import { Image } from 'expo-image'
import { StyleSheet, View } from 'react-native'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { tulisBerat } from '@/fitur/anabul/vaksin'
import { hariIni, tulisJam, tulisTanggal, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Teks } from '@/ui/Teks'
import { NAMA_BUANG_AIR, NAMA_MAKAN, useKabar, type Kabar } from './data'

/** Kabar dari petugas. `kosong`: kalimat kalau belum ada. Tanpa itu, tidak menampilkan apa-apa. */
export function DaftarKabar({ pesananId, namaHewan, kosong, pantau = false }: { pesananId: string; namaHewan: string; kosong?: string; pantau?: boolean }) {
  const daftar = useKabar(pesananId, pantau).data
  if (!daftar || (daftar.length === 0 && !kosong)) return null
  return (
    <View style={gaya.wadah}>
      <Teks jenis="h2">Kabar</Teks>
      {daftar.length === 0 && <Teks jenis="redup">{kosong}</Teks>}
      {daftar.map((k, i) => <Satu key={k.id} kabar={k} namaHewan={namaHewan} utama={i === 0} />)}
    </View>
  )
}

function Satu({ kabar: k, namaHewan, utama }: { kabar: Kabar; namaHewan: string; utama: boolean }) {
  const foto = useUrlFoto(k.foto_path, 'kabar'), hari = useHari(), tgl = hariIni(new Date(k.dibuat_pada))
  const catatan = [[k.makan && NAMA_MAKAN[k.makan], 'Makan'], [k.buang_air && NAMA_BUANG_AIR[k.buang_air], 'Pup, pipis'], [k.berat_kg && tulisBerat(k.berat_kg), 'Berat']].filter(([isi]) => isi)
  return (
    <View style={[gaya.satu, !utama && gaya.lama]}>
      {k.foto_path && <Image source={foto} style={utama ? gaya.foto : gaya.fotoKecil} contentFit="cover" transition={200} alt={`Foto ${namaHewan}`} aria-label={`Foto ${namaHewan}`} />}
      <Teks style={utama && gaya.isiUtama}>{k.isi}</Teks>
      <Teks jenis="kecil">{k.nama_petugas}, {tgl === hari ? 'hari ini' : tulisTanggal(tgl)} jam {tulisJam(k.dibuat_pada)}</Teks>
      {catatan.length > 0 && (
        <View aria-label="Catatan petugas" style={gaya.catatan}>
          {catatan.map(([isi, label]) => <View key={label}><Teks jenis="tebal">{isi}</Teks><Teks jenis="kecil">{label}</Teks></View>)}
        </View>
      )}
    </View>
  )
}

const gaya = StyleSheet.create({
  wadah: { gap: 12, marginBottom: 20 },
  satu: { gap: 6 },
  lama: { borderTopWidth: 1, borderTopColor: warna.garis, paddingTop: 12 },
  foto: { height: 240, borderRadius: 14, backgroundColor: warna.garis, marginBottom: 6 },
  fotoKecil: { height: 140, borderRadius: 12, backgroundColor: warna.garis, marginBottom: 4 },
  isiUtama: { fontFamily: huruf.tebal, fontSize: 18, lineHeight: 25 },
  catatan: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 28, rowGap: 8, marginTop: 6 },
})
