import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'
import { namaBulan, tulisTanggal } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { ChevronLeft, ChevronRight } from '@/ui/ikon'
import { Teks } from '@/ui/Teks'
import { bulanGeser, pilihTanggal, susunBulan, type Rentang } from './rentang'

type Props = { rentang: Rentang; penuh: ReadonlySet<string>; dari: string; sampai: string; onPilih(r: Rentang): void }

/** Tali merah menyambung malamnya, liontin kuning di hari masuk dan pulang. */
export function Kalender({ rentang, penuh, dari, sampai, onPilih }: Props) {
  const [bulan, setBulan] = useState((rentang.masuk ?? dari).slice(0, 7))
  const { masuk, pulang } = rentang
  return (
    <View>
      <View style={gaya.atas}>
        <Geser label="Bulan sebelumnya" mati={bulan <= dari.slice(0, 7)} onPress={() => setBulan(bulanGeser(bulan, -1))} Ikon={ChevronLeft} />
        <Teks jenis="tebal" aria-live="polite">{namaBulan(bulan)} {bulan.slice(0, 4)}</Teks>
        <Geser label="Bulan berikutnya" mati={bulan >= sampai.slice(0, 7)} onPress={() => setBulan(bulanGeser(bulan, 1))} Ikon={ChevronRight} />
      </View>
      <View style={gaya.grid} aria-hidden importantForAccessibility="no-hide-descendants">
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((n) => <Teks key={n} jenis="kecil" style={gaya.nama}>{n}</Teks>)}
      </View>
      <View style={gaya.grid}>
        {susunBulan(bulan).map((t, i) => {
          if (t === null) return <View key={i} style={gaya.sel} />
          const ujung = t === masuk ? 'masuk' : t === pulang ? 'pulang' : null
          const dalam = masuk !== null && pulang !== null && t >= masuk && t <= pulang
          const habis = penuh.has(t)
          const mati = t < dari || t > sampai || pilihTanggal(rentang, t, penuh) === rentang
          const ket = [habis && 'penuh', ujung, dalam && !ujung && 'nginep'].filter(Boolean)
          return (
            <Pressable key={t} role="button" aria-label={[tulisTanggal(t), ...ket].join(', ')} aria-disabled={mati} disabled={mati} onPress={() => onPilih(pilihTanggal(rentang, t, penuh))} style={gaya.sel}>
              {dalam && <Animated.View entering={FadeIn.duration(180)} style={[gaya.tali, ujung === 'masuk' && { left: '50%' }, ujung === 'pulang' && { right: '50%' }]} />}
              {ujung && <Animated.View entering={ZoomIn.springify().stiffness(500).damping(18)} style={gaya.liontin} />}
              <Teks maxFontSizeMultiplier={1.3} style={[gaya.angka, mati && !dalam && gaya.mati, habis && gaya.penuh, dalam && !ujung && { color: warna.putih }]}>{Number(t.slice(8))}</Teks>
            </Pressable>
          )
        })}
      </View>
      {penuh.size > 0 && <Teks jenis="kecil" style={{ marginTop: 4 }}>Yang dicoret udah penuh.</Teks>}
    </View>
  )
}

const Geser = ({ label, mati, onPress, Ikon }: { label: string; mati: boolean; onPress(): void; Ikon: typeof ChevronLeft }) => (
  <Pressable role="button" aria-label={label} aria-disabled={mati} disabled={mati} onPress={onPress} style={gaya.geser}><Ikon size={22} color={mati ? '#a9b8c8' : warna.tinta} /></Pressable>
)

const gaya = StyleSheet.create({
  atas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -6 },
  geser: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  nama: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: huruf.sedang, fontSize: 13 },
  sel: { width: `${100 / 7}%`, height: 48, alignItems: 'center', justifyContent: 'center' },
  angka: { fontFamily: huruf.tebal },
  mati: { color: '#6f7b8a', fontFamily: huruf.biasa },
  penuh: { textDecorationLine: 'line-through' },
  tali: { position: 'absolute', top: 9, bottom: 9, left: -0.5, right: -0.5, backgroundColor: warna.merah },
  liontin: { position: 'absolute', width: 43, height: 43, borderRadius: 22, backgroundColor: warna.kuning, borderWidth: 2.5, borderColor: warna.tinta },
})
