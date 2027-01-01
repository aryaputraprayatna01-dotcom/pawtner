import type { ReactNode } from 'react'
import { Modal, Pressable, StyleSheet } from 'react-native'
import Animated, { SlideInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { warna } from '@/tema'
import { Teks } from './Teks'

/** Lembar dari bawah. Ketuk di luar atau tombol kembali HP menutupnya. */
export function Lembar({ buka, tutup, judul, children }: { buka: boolean; tutup(): void; judul: string; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets()
  return (
    <Modal visible={buka} transparent animationType="fade" onRequestClose={tutup} statusBarTranslucent navigationBarTranslucent>
      <Pressable aria-label="Tutup" role="button" style={gaya.tirai} onPress={tutup} />
      <Animated.View entering={SlideInDown.duration(220)} style={[gaya.lembar, { paddingBottom: bottom + 24 }]}>
        <Teks jenis="h1" style={gaya.judul}>{judul}</Teks>
        {children}
      </Animated.View>
    </Modal>
  )
}

const gaya = StyleSheet.create({
  tirai: { flex: 1, backgroundColor: '#15233d99' },
  lembar: { backgroundColor: warna.putih, borderTopLeftRadius: 20, borderTopRightRadius: 20, marginTop: -20, padding: 20, paddingTop: 26, gap: 12 },
  judul: { fontSize: 24, lineHeight: 29 },
})
