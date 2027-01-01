import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { namaHari, tambahHari, tulisJam, tulisTanggal } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Keadaan } from '@/ui/Keadaan'
import { Teks } from '@/ui/Teks'
import type { useSlot } from './data'

const BERAPA_HARI = 14
/** kueri kosong: jamnya belum waktunya ditampilkan. */
type Props = { awal: string; tgl: string; onTanggal(t: string): void; kueri: ReturnType<typeof useSlot> | undefined; dipilih: string | undefined; onJam(id: string): void }

export function PilihJam({ awal, tgl, onTanggal, kueri, dipilih: idDipilih, onJam }: Props) {
  const jam = kueri?.data
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} role="radiogroup" aria-label="Tanggal" style={gaya.jejer} contentContainerStyle={gaya.isiJejer}>
        {Array.from({ length: BERAPA_HARI }, (_, i) => tambahHari(awal, i)).map((t) => (
          <Pressable key={t} role="radio" aria-label={`${namaHari(t)}, ${tulisTanggal(t)}`} aria-checked={t === tgl} onPress={() => onTanggal(t)} style={gaya.hari}>
            <Teks jenis="kecil" style={{ fontFamily: huruf.sedang }}>{namaHari(t)}</Teks>
            <View style={[gaya.tanggal, t === tgl && gaya.liontin]}><Teks maxFontSizeMultiplier={1.3} style={{ fontFamily: huruf.tebal, fontSize: 17 }}>{Number(t.slice(8))}</Teks></View>
          </Pressable>
        ))}
      </ScrollView>
      {!jam ? (kueri && <Keadaan kueri={kueri} />) : jam.length === 0 ? <Teks style={{ marginTop: 14 }}>Jamnya udah habis. Coba hari lain, ya.</Teks> : (
        <View role="radiogroup" aria-label="Jam" style={gaya.daftarJam}>
          {jam.map((s) => {
            const penuh = s.sisa < 1, dipilih = s.slot_id === idDipilih
            return (
              <Pressable key={s.slot_id} role="radio" aria-label={tulisJam(s.mulai) + (penuh ? ', penuh' : '')} aria-checked={dipilih} aria-disabled={penuh} disabled={penuh} onPress={() => onJam(s.slot_id)}
                style={[gaya.jam, penuh && gaya.penuh, dipilih && gaya.dipilih]}>
                <Teks style={[{ fontFamily: huruf.tebal }, penuh && { color: '#66748b', fontFamily: huruf.biasa }, dipilih && { color: warna.putih }]}>{tulisJam(s.mulai)}</Teks>
                {penuh && <Teks jenis="kecil">penuh</Teks>}
              </Pressable>
            )
          })}
        </View>
      )}
    </>
  )
}

const gaya = StyleSheet.create({
  jejer: { flexGrow: 0, marginHorizontal: -20 },
  isiJejer: { paddingHorizontal: 14, gap: 4 },
  hari: { alignItems: 'center', gap: 3, width: 54 },
  tanggal: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: 'transparent' },
  liontin: { backgroundColor: warna.kuning, borderColor: warna.tinta },
  daftarJam: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  jam: { minHeight: 48, minWidth: '31%', flexGrow: 1, borderRadius: 10, borderWidth: 1.5, borderColor: '#a9b8c8', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  penuh: { backgroundColor: warna.kertas, borderColor: warna.kertas },
  dipilih: { backgroundColor: warna.tinta, borderColor: warna.tinta },
})
