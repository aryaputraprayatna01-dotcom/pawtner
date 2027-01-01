import { StyleSheet, View } from 'react-native'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'
import { bukaPesanan } from './BarisPesanan'
import { usePesananSaya, type Pesanan } from './data'

/** Pengingat pesanan yang belum dibayar. Penting kalau jawaban server hilang: tempat yang tampak penuh itu miliknya sendiri. */
export function MasihDitahan({ anabul, jenis }: { anabul: { id: string; nama: string }; jenis: Pesanan['jenis'] }) {
  const p = usePesananSaya().data?.find((x) => x.hewan_id === anabul.id && x.jenis === jenis && x.status_tampil === 'menunggu_bayar')
  if (!p) return null
  return (
    <View style={gaya.kotak}>
      <Teks style={{ fontSize: 15, lineHeight: 21 }}>{anabul.nama} masih punya pesanan yang belum dibayar.</Teks>
      <Tombol label="Lihat pesanannya" jenis="tinta" onPress={() => bukaPesanan(p.id)} />
    </View>
  )
}

const gaya = StyleSheet.create({ kotak: { backgroundColor: '#fff1c7', borderRadius: 12, padding: 14, marginBottom: 14, gap: 12 } })
