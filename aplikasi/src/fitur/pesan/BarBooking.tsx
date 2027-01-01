import { StyleSheet, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rupiah } from '@/lib/format'
import { huruf, warna } from '@/tema'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export function BarBooking({ label = 'Booking', total, ket, mati, sibuk, onBooking }: { label?: string; total: number; ket: string; mati: boolean; sibuk: boolean; onBooking(): void }) {
  const { bottom } = useSafeAreaInsets()
  return (
    <View style={[gaya.bar, { paddingBottom: bottom + 14 }]}>
      <View style={{ flex: 1 }} aria-live="polite">
        <Teks jenis="kecil">{ket}</Teks>
        {total > 0 && <Animated.View key={total} entering={FadeInDown.duration(160)}><Teks style={gaya.total}>{rupiah(total)}</Teks></Animated.View>}
      </View>
      <Tombol label={label} onPress={onBooking} mati={mati} sibuk={sibuk} />
    </View>
  )
}

const gaya = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, minHeight: 78, borderTopWidth: 1, borderTopColor: warna.garis, backgroundColor: warna.putih },
  total: { fontFamily: huruf.berat, fontSize: 23, lineHeight: 29, letterSpacing: -0.5 },
})
