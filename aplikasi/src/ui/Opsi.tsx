import { Image, type ImageSource } from 'expo-image'
import { Pressable, StyleSheet, View } from 'react-native'
import { huruf, warna } from '@/tema'
import { Teks } from './Teks'

type Props = { judul: string; isi: string; kanan?: string; foto?: ImageSource | number; dipilih: boolean; onPress(): void }

export function Opsi({ judul, isi, kanan, foto, dipilih, onPress }: Props) {
  return (
    <Pressable role="radio" aria-checked={dipilih} onPress={onPress} style={[gaya.opsi, foto !== undefined && gaya.berfoto, dipilih && gaya.dipilih]}>
      {foto !== undefined && <Image source={foto} style={gaya.foto} contentFit="cover" alt="" />}
      <View style={gaya.teks}>
        <Teks jenis="tebal">{judul}</Teks>
        <Teks jenis="kecil">{isi}</Teks>
      </View>
      {kanan && <Teks style={{ fontFamily: huruf.berat }}>{kanan}</Teks>}
    </Pressable>
  )
}

const gaya = StyleSheet.create({
  opsi: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, backgroundColor: warna.kertas, borderWidth: 2.5, borderColor: warna.kertas },
  berfoto: { minHeight: 86, paddingHorizontal: 7, paddingVertical: 6 },
  dipilih: { borderColor: warna.tinta },
  foto: { width: 74, height: 70, borderRadius: 8 },
  teks: { flex: 1 },
})
