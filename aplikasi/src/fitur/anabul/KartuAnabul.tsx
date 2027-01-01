import { Image } from 'expo-image'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'
import { bulanPendek } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Teks } from '@/ui/Teks'
import { useUrlFoto } from './foto'
import type { Anabul } from './data'
import { tulisBerat } from './vaksin'

/** Kartu anabul ala KTP. Dibalik: siapa yang dihubungi kalau ada apa-apa. */
export function KartuAnabul({ anabul: a, balik }: { anabul: Anabul; balik: boolean }) {
  const foto = useUrlFoto(a.foto_path)
  const putar = useSharedValue(0)
  useEffect(() => { putar.set(withSpring(balik ? 180 : 0, { stiffness: 170, damping: 20 })) }, [balik, putar])
  const depan = useAnimatedStyle(() => ({ transform: [{ perspective: 1100 }, { rotateY: `${putar.get()}deg` }] }))
  const belakang = useAnimatedStyle(() => ({ transform: [{ perspective: 1100 }, { rotateY: `${putar.get() + 180}deg` }] }))

  return (
    <View style={gaya.wadah}>
      <Animated.View style={[gaya.sisi, depan]} aria-hidden={balik} importantForAccessibility={balik ? 'no-hide-descendants' : 'auto'}>
        <Pola />
        <Atas kiri="Kartu anabul" kanan={a.jenis === 'kucing' ? 'Kucing' : 'Anjing'} />
        <View style={gaya.isi}>
          <View style={gaya.daftar}>
            <Baris k="Nama" v={a.nama} /><Baris k="Ras" v={a.ras} /><Baris k="Kelamin" v={a.kelamin === 'jantan' ? 'Jantan' : 'Betina'} />
            <Baris k="Lahir" v={bulanPendek(a.lahir)} /><Baris k="Berat" v={tulisBerat(a.berat_kg)} /><Baris k="Alergi" v={a.alergi ?? 'Belum ada'} />
          </View>
          {foto !== undefined && <Image source={foto} style={gaya.foto} contentFit="cover" contentPosition="top" transition={150} alt={`Foto ${a.nama}`} />}
        </View>
      </Animated.View>
      <Animated.View style={[gaya.sisi, belakang]} aria-hidden={!balik} importantForAccessibility={balik ? 'auto' : 'no-hide-descendants'}>
        <Pola />
        <Atas kiri="Kalau ada apa-apa" kanan={a.nama} />
        <View style={gaya.daftar}>
          <Baris k="Hubungi" v={a.kontak_darurat ?? 'Belum diisi'} lebar /><Baris k="Dokter" v={a.dokter ?? 'Belum diisi'} lebar /><Baris k="Kalau gawat" v={a.izin_darurat ?? 'Telepon dulu'} lebar />
        </View>
      </Animated.View>
    </View>
  )
}

const Atas = ({ kiri, kanan }: { kiri: string; kanan: string }) => (
  <View style={gaya.atas}><Teks maxFontSizeMultiplier={1.2} style={gaya.judul}>{kiri}</Teks><Teks maxFontSizeMultiplier={1.2} jenis="kecil" style={gaya.nilai}>{kanan}</Teks></View>
)
const Baris = ({ k, v, lebar = false }: { k: string; v: string; lebar?: boolean }) => (
  <View style={gaya.baris}>
    <Teks maxFontSizeMultiplier={1.2} jenis="kecil" style={{ width: lebar ? 96 : 62, color: warna.tinta }}>{k}</Teks>
    <Teks maxFontSizeMultiplier={1.2} jenis="kecil" numberOfLines={lebar ? 2 : 1} style={gaya.nilai}>{v}</Teks>
  </View>
)
/** Garis halus seperti di kartu identitas. */
const Pola = () => (
  <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} aria-hidden>
    {Array.from({ length: 22 }, (_, i) => <Circle key={i} cx="12%" cy="130%" r={i * 11 + 8} stroke="#7fabcf" strokeOpacity={0.24} fill="none" />)}
    {Array.from({ length: 18 }, (_, i) => <Circle key={i} cx="105%" cy="-20%" r={i * 12 + 8} stroke="#7fabcf" strokeOpacity={0.24} fill="none" />)}
  </Svg>
)

const gaya = StyleSheet.create({
  wadah: { height: 236, marginTop: 16 },
  sisi: { ...StyleSheet.absoluteFill, borderRadius: 14, borderWidth: 1.5, borderColor: warna.langitTua, backgroundColor: warna.langit, paddingHorizontal: 16, paddingVertical: 13, overflow: 'hidden', backfaceVisibility: 'hidden' },
  atas: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 7, marginBottom: 9, borderBottomWidth: 2, borderBottomColor: warna.tinta },
  judul: { fontFamily: huruf.berat, fontSize: 17, lineHeight: 22, letterSpacing: -0.4 },
  isi: { flexDirection: 'row', flex: 1, gap: 10 },
  daftar: { flex: 1, gap: 5 },
  baris: { flexDirection: 'row' },
  nilai: { flexShrink: 1, color: warna.tinta, fontFamily: huruf.tebal },
  foto: { width: 112, height: 150, borderRadius: 5 },
})
