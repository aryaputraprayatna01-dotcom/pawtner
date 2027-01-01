import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { warna } from '@/tema'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'
import { useSesi } from './sesi'

/** Cuma muncul buat tamu. */
export function AjakAkun({ teks }: { teks: string }) {
  if (!useSesi().sesi?.user.is_anonymous) return null
  return (
    <View style={gaya.kotak}>
      <Teks>{teks}</Teks>
      <Tombol label="Bikin akun" onPress={() => router.push('/bikin-akun')} />
    </View>
  )
}

const gaya = StyleSheet.create({ kotak: { backgroundColor: warna.kertas, borderRadius: 12, padding: 16, gap: 12, marginBottom: 22 } })
