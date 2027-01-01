import { Pressable, StyleSheet, View } from 'react-native'
import { huruf, warna } from '@/tema'
import { Teks } from './Teks'

/** Pilihan pendek berjejer, satu yang dipilih. */
export function Pilihan<T extends string>({ label, nilai, daftar, onPilih }: { label: string; nilai: T; daftar: readonly (readonly [T, string])[]; onPilih(n: NoInfer<T>): void }) {
  return (
    <View role="radiogroup" aria-label={label} style={gaya.wadah}>
      <Teks jenis="kecil" style={gaya.label}>{label}</Teks>
      <View style={gaya.jejer}>
        {daftar.map(([n, nama]) => (
          <Pressable key={n} role="radio" aria-label={nama} aria-checked={n === nilai} onPress={() => onPilih(n)} style={[gaya.satu, n === nilai && gaya.dipilih]}>
            <Teks style={[gaya.teks, n === nilai && { color: warna.putih }]}>{nama}</Teks>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const gaya = StyleSheet.create({
  wadah: { gap: 5, marginBottom: 14 },
  label: { color: warna.tinta, fontFamily: huruf.sedang },
  jejer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  satu: { minHeight: 48, paddingHorizontal: 18, borderRadius: 10, borderWidth: 1.5, borderColor: '#a9b8c8', alignItems: 'center', justifyContent: 'center' },
  dipilih: { backgroundColor: warna.tinta, borderColor: warna.tinta },
  teks: { fontFamily: huruf.tebal },
})
