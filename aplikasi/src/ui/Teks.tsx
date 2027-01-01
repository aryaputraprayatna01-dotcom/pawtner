import { StyleSheet, Text, type TextProps } from 'react-native'
import { huruf, warna } from '@/tema'

const gaya = StyleSheet.create({
  isi: { fontFamily: huruf.biasa, fontSize: 16, lineHeight: 23, color: warna.tinta },
  redup: { fontFamily: huruf.biasa, fontSize: 15, lineHeight: 21, color: warna.redup },
  kecil: { fontFamily: huruf.biasa, fontSize: 14, lineHeight: 20, color: warna.redup },
  tebal: { fontFamily: huruf.tebal, fontSize: 16, lineHeight: 22, color: warna.tinta },
  h1: { fontFamily: huruf.berat, fontSize: 28, lineHeight: 34, letterSpacing: -0.9, color: warna.tinta },
  h2: { fontFamily: huruf.tebal, fontSize: 18, lineHeight: 24, letterSpacing: -0.2, color: warna.tinta },
})

export function Teks({ jenis = 'isi', style, ...sisa }: TextProps & { jenis?: keyof typeof gaya }) {
  return <Text role={jenis === 'h1' || jenis === 'h2' ? 'heading' : undefined} style={[gaya[jenis], style]} {...sisa} />
}
