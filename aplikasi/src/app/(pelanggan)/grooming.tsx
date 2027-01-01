import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useAnabul, type Anabul } from '@/fitur/anabul/data'
import { tulisBerat } from '@/fitur/anabul/vaksin'
import { BarBooking } from '@/fitur/pesan/BarBooking'
import { useBuatPesanan, usePaket, useSlot } from '@/fitur/pesan/data'
import { BelumAdaAnabul, PilihAnabul } from '@/fitur/pesan/PilihAnabul'
import { MasihDitahan } from '@/fitur/pesanan/MasihDitahan'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { namaHari, tambahHari, tulisJam, tulisTanggal, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Kenapa } from '@/ui/Kenapa'
import { Opsi } from '@/ui/Opsi'
import { Teks } from '@/ui/Teks'

const SAMPUL: number = require('@/assets/foto/mandi.jpg')
const BERAPA_HARI = 14

export default function Grooming() {
  const { hewan } = useLocalSearchParams<{ hewan?: string }>()
  const kueri = useAnabul()
  const [id, setId] = useState(hewan)
  if (!kueri.data) return <Halaman judul="Grooming" sampul={SAMPUL} balik><Keadaan kueri={kueri} /></Halaman>
  if (kueri.data.length === 0) return <Halaman judul="Grooming" sampul={SAMPUL} balik><BelumAdaAnabul /></Halaman>
  const a = kueri.data.find((x) => x.id === id) ?? kueri.data[0]
  return <Pesan key={a.id} anabul={a} onGanti={setId} />
}

function Pesan({ anabul: a, onGanti }: { anabul: Anabul; onGanti(id: string): void }) {
  const awal = useHari()
  const [tgl, setTgl] = useState(awal)
  const [idPaket, setIdPaket] = useState<string>()
  const [idSlot, setIdSlot] = useState<string>()
  const [catatan, setCatatan] = useState('')
  const daftarPaket = usePaket(a.id)
  const daftarSlot = useSlot(daftarPaket.data?.[0]?.lokasi_id, tgl)
  const buat = useBuatPesanan()
  const paket = daftarPaket.data?.find((p) => p.id === idPaket)
  const jam = daftarSlot.data
  const slot = jam?.find((s) => s.slot_id === idSlot && s.sisa > 0) // keduluan orang: pilihannya lepas sendiri
  const ket = !paket ? 'Mau perawatan yang mana?' : !slot ? 'Jamnya belum dipilih' : `${tulisTanggal(tgl)}, jam ${tulisJam(slot.mulai)}`

  const booking = () => {
    if (!paket || !slot) return
    buat.mutate({ jenis: 'grooming', hewan: a.id, paket: paket.id, slot: slot.slot_id, catatan }, { onSuccess: ({ id }) => router.replace({ pathname: '/pesanan/[id]', params: { id } }) })
  }

  return (
    <Halaman judul={`${a.nama} mau diapain?`} sampul={SAMPUL} balik
      bawah={<BarBooking total={paket?.harga ?? 0} ket={ket} mati={!paket || !slot} sibuk={buat.isPending} onBooking={booking} />}>
      <Teks jenis="redup" style={{ marginTop: -10, marginBottom: 10 }}>{tulisBerat(a.berat_kg)}{a.bulu_tebal ? ', bulu dobel.' : '.'}</Teks>
      <PilihAnabul dipilih={a.id} onPilih={onGanti} />
      <Galat teks={buat.isError ? pesanGalat(buat.error) : undefined} />
      <MasihDitahan anabul={a} jenis="grooming" />
      {!daftarPaket.data ? <Keadaan kueri={daftarPaket} /> : daftarPaket.data.length === 0 ? <Teks>Belum ada paket buat ukuran {a.nama}. Maaf, ya.</Teks> : (
        <View role="radiogroup" aria-label="Perawatan" style={{ gap: 8 }}>
          {daftarPaket.data.map((p) => <Opsi key={p.id} judul={p.nama} isi={p.isi} kanan={rupiah(p.harga)} dipilih={p.id === idPaket} onPress={() => { buat.reset(); setIdPaket(p.id) }} />)}
        </View>
      )}
      {a.bulu_tebal && a.jenis === 'anjing' && (
        <Kenapa tanya="Kok nggak ada cukur?" sumber="buku dermatologi Univ. Minnesota" url="https://open.lib.umn.edu/animaldermatology2/chapter/canine-post-clipping-alopecia/"
          jawab={`Bulu ${a.nama} tebal dan dua lapis. Anjing berbulu tebal kadang lama numbuhnya habis dicukur, ada yang sampai 1–2 tahun. Jadi kami angkat bulu rontoknya aja.`} />
      )}

      <Teks jenis="h2" style={{ marginTop: 16, marginBottom: 6 }}>Kapan?</Teks>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} role="radiogroup" aria-label="Tanggal" style={gaya.jejer} contentContainerStyle={gaya.isiJejer}>
        {Array.from({ length: BERAPA_HARI }, (_, i) => tambahHari(awal, i)).map((t) => (
          <Pressable key={t} role="radio" aria-label={`${namaHari(t)}, ${tulisTanggal(t)}`} aria-checked={t === tgl} onPress={() => { buat.reset(); setTgl(t); setIdSlot(undefined) }} style={gaya.hari}>
            <Teks jenis="kecil" style={{ fontFamily: huruf.sedang }}>{namaHari(t)}</Teks>
            <View style={[gaya.tanggal, t === tgl && gaya.liontin]}><Teks maxFontSizeMultiplier={1.3} style={{ fontFamily: huruf.tebal, fontSize: 17 }}>{Number(t.slice(8))}</Teks></View>
          </Pressable>
        ))}
      </ScrollView>
      {!jam ? (daftarPaket.data && daftarPaket.data.length > 0 && <Keadaan kueri={daftarSlot} />) : jam.length === 0 ? <Teks style={{ marginTop: 14 }}>Jamnya udah habis. Coba hari lain, ya.</Teks> : (
        <View role="radiogroup" aria-label="Jam" style={gaya.daftarJam}>
          {jam.map((s) => {
            const penuh = s.sisa < 1, dipilih = s === slot
            return (
              <Pressable key={s.slot_id} role="radio" aria-label={tulisJam(s.mulai) + (penuh ? ', penuh' : '')} aria-checked={dipilih} aria-disabled={penuh} disabled={penuh} onPress={() => { buat.reset(); setIdSlot(s.slot_id) }}
                style={[gaya.jam, penuh && gaya.penuh, dipilih && gaya.dipilih]}>
                <Teks style={[{ fontFamily: huruf.tebal }, penuh && { color: '#66748b', fontFamily: huruf.biasa }, dipilih && { color: warna.putih }]}>{tulisJam(s.mulai)}</Teks>
                {penuh && <Teks jenis="kecil">penuh</Teks>}
              </Pressable>
            )
          })}
        </View>
      )}
      <View style={{ marginTop: 20 }}><Isian label="Titip pesan" value={catatan} onChangeText={setCatatan} ket="Boleh dikosongin." multiline maxLength={500} /></View>
    </Halaman>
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
