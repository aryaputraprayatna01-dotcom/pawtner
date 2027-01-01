import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { warna } from '@/tema'
import { Teks } from './Teks'

type Props = {
  /** sebutan: nama buat pembaca layar, kalau labelnya sendiri kurang jelas. */
  label: string; sebutan?: string; onPress(): void; jenis?: 'merah' | 'tinta' | 'garis' | 'teks'
  sibuk?: boolean; mati?: boolean; style?: StyleProp<ViewStyle>
}

export function Tombol({ label, sebutan, onPress, jenis = 'merah', sibuk = false, mati = false, style }: Props) {
  const diam = mati || sibuk
  const warnaTeks = mati ? '#556172' : jenis === 'garis' ? warna.tinta : jenis === 'teks' ? warna.merah : warna.putih
  return (
    <Pressable role="button" aria-label={sebutan ?? label} aria-busy={sibuk} aria-disabled={diam} disabled={diam} onPress={onPress}
      style={({ pressed }) => [gaya.tombol, gaya[jenis], mati && gaya.mati, pressed && gaya.tekan, style]}>
      {sibuk && <ActivityIndicator color={warnaTeks} />}
      <Teks jenis="tebal" style={{ color: warnaTeks }}>{label}</Teks>
    </Pressable>
  )
}

const gaya = StyleSheet.create({
  tombol: { minHeight: 50, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  merah: { backgroundColor: warna.merah },
  tinta: { backgroundColor: warna.tinta },
  garis: { borderWidth: 2, borderColor: warna.tinta },
  teks: {},
  mati: { backgroundColor: '#d9e0e7', borderWidth: 0 },
  tekan: { opacity: 0.82 },
})
