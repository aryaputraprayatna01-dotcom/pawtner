import { Image } from 'expo-image'
import { StyleSheet, View } from 'react-native'
import { huruf, warna } from '@/tema'
import { Teks } from './Teks'

/** Muka bulat. Belum ada foto: huruf depan namanya. */
export function Muka({ nama, foto, ukuran = 54 }: { nama: string; foto?: string; ukuran?: number }) {
  return (
    <View style={[gaya.muka, { width: ukuran, height: ukuran, borderRadius: ukuran / 2 }]}>
      {foto
        ? <Image source={foto} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={150} alt="" />
        : <Teks style={{ fontFamily: huruf.berat, fontSize: ukuran * 0.4, lineHeight: ukuran * 0.52 }}>{nama.trim()[0]?.toUpperCase()}</Teks>}
    </View>
  )
}

const gaya = StyleSheet.create({
  muka: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: warna.langit },
})
