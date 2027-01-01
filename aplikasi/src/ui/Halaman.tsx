import { router } from 'expo-router'
import { ChevronLeft } from '@/ui/ikon'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { warna } from '@/tema'
import { Teks } from './Teks'

export function Balik() {
  return (
    <Pressable role="button" aria-label="Kembali" style={gaya.balik} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <ChevronLeft size={26} color={warna.tinta} />
    </Pressable>
  )
}

/** Kerangka layar: area aman, gulungan, ruang keyboard. `bawah` menempel di bawah layar. */
export function Halaman({ judul, balik = false, tab = false, bawah, children }: { judul?: string; balik?: boolean; tab?: boolean; bawah?: ReactNode; children: ReactNode }) {
  return (
    <SafeAreaView style={gaya.penuh} edges={tab || bawah ? ['top'] : ['top', 'bottom']}>
      <KeyboardAvoidingView behavior="padding" style={gaya.penuh}>
        <ScrollView contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
          {judul !== undefined && <View style={gaya.judul}>{balik && <Balik />}<Teks jenis="h1" style={gaya.penuh}>{judul}</Teks></View>}
          {children}
        </ScrollView>
        {bawah}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const gaya = StyleSheet.create({
  penuh: { flex: 1 },
  isi: { paddingHorizontal: 20, paddingBottom: 28, flexGrow: 1 },
  judul: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 14, marginBottom: 14 },
  balik: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
})
