import { ChevronDown, ChevronUp } from 'lucide-react-native'
import { useState } from 'react'
import { Linking, Pressable, StyleSheet } from 'react-native'
import Animated, { FadeInUp } from 'react-native-reanimated'
import { huruf, warna } from '@/tema'
import { Teks } from './Teks'

/** Jawaban singkat yang bisa dibuka, lengkap dengan sumbernya. */
export function Kenapa({ tanya, jawab, sumber, url }: { tanya: string; jawab: string; sumber: string; url: string }) {
  const [buka, setBuka] = useState(false)
  const Panah = buka ? ChevronUp : ChevronDown
  return (
    <>
      <Pressable role="button" aria-label={tanya} aria-expanded={buka} onPress={() => setBuka(!buka)} style={gaya.tanya}>
        <Teks jenis="kecil" style={gaya.biru}>{tanya}</Teks>
        <Panah size={18} color={warna.laut} />
      </Pressable>
      {buka && (
        <Animated.View entering={FadeInUp.duration(200)}>
          <Teks jenis="kecil" style={gaya.jawab}>{jawab}</Teks>
          <Pressable role="link" aria-label={`Baca di ${sumber}`} onPress={() => { void Linking.openURL(url) }} style={gaya.tautan}>
            <Teks jenis="kecil" style={[gaya.biru, gaya.garis]}>Baca di {sumber}</Teks>
          </Pressable>
        </Animated.View>
      )}
    </>
  )
}

const gaya = StyleSheet.create({
  tanya: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, alignSelf: 'flex-start' },
  biru: { color: warna.laut, fontFamily: huruf.sedang },
  garis: { textDecorationLine: 'underline' },
  jawab: { color: '#3b4656' },
  tautan: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
})
