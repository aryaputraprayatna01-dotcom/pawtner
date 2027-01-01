import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated'
import Svg, { Line } from 'react-native-svg'
import { huruf, warna } from '@/tema'
import { Check } from '@/ui/ikon'
import { Teks } from '@/ui/Teks'

const MUAT = 7
/** Nomor malam yang ditampilkan: paling banyak 7, malam ini di tengah. */
export function jendelaMalam(ke: number, total: number) {
  const awal = Math.max(1, Math.min(ke - 3, total - MUAT + 1))
  return Array.from({ length: Math.min(total, MUAT) }, (_, i) => awal + i)
}

/** Tali kalung dengan satu liontin per malam. hari[0] adalah nama hari malam pertama. */
export function Kalung({ ke, total, hari }: { ke: number; total: number; hari: string[] }) {
  return (
    <View role="img" aria-label={ke > total ? `Selesai ${total} malam` : `Malam ke-${ke} dari ${total}`} style={gaya.tali}>
      <Svg width="100%" height={16} style={gaya.jahitan}><Line x1="0" y1="8" x2="100%" y2="8" stroke="#ffffff8c" strokeWidth={2} strokeDasharray="6 5" /></Svg>
      {jendelaMalam(ke, total).map((m, i) => <Liontin key={m} urut={i} malam={m} ke={ke} hari={hari[m - 1]} />)}
    </View>
  )
}

function Liontin({ urut, malam, ke, hari }: { urut: number; malam: number; ke: number; hari: string }) {
  const putar = useSharedValue(urut % 2 ? 24 : -24)
  useEffect(() => { putar.set(withDelay(250 + urut * 70, withSpring(0, { stiffness: 130, damping: 5, mass: 0.7 }))) }, [putar, urut])
  const ayun = useAnimatedStyle(() => ({ transform: [{ rotate: `${putar.get()}deg` }] }))
  const lewat = malam < ke, kini = malam === ke
  return (
    <Animated.View style={[gaya.liontin, ayun]}>
      <View style={gaya.cincin} />
      <View style={[gaya.bulat, lewat && gaya.lewat, kini && gaya.kini]}>
        {lewat ? <Check size={17} strokeWidth={3.5} color={warna.tinta} /> : <Teks maxFontSizeMultiplier={1.1} style={[gaya.angka, kini && { color: warna.tinta }]}>{malam}</Teks>}
      </View>
      <Teks maxFontSizeMultiplier={1.2} jenis="kecil" style={[{ fontFamily: huruf.sedang, fontSize: 13 }, kini && { color: warna.tinta, fontFamily: huruf.berat }]}>{hari}</Teks>
    </Animated.View>
  )
}

const gaya = StyleSheet.create({
  tali: { flexDirection: 'row', justifyContent: 'space-evenly', height: 96, marginHorizontal: -20 },
  jahitan: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: warna.merah },
  liontin: { alignItems: 'center', paddingTop: 5, transformOrigin: 'top' },
  cincin: { width: 14, height: 19, borderWidth: 3, borderColor: warna.tinta, borderRadius: 8, marginBottom: -6, zIndex: 1 },
  bulat: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: warna.putih, borderWidth: 2, borderColor: '#b4bec9' },
  lewat: { backgroundColor: warna.kuning, borderColor: warna.kuning },
  kini: { backgroundColor: warna.kuning, borderColor: warna.tinta, borderWidth: 2.5 },
  angka: { fontFamily: huruf.berat, fontSize: 18, color: warna.redup },
})
