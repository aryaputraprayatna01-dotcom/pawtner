import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useAnabul, useVaksinKurang, type Anabul } from '@/fitur/anabul/data'
import { NAMA_VAKSIN } from '@/fitur/anabul/vaksin'
import { BarBooking } from '@/fitur/pesan/BarBooking'
import { useBuatPesanan, useKamar, useKetersediaanKamar } from '@/fitur/pesan/data'
import { Kalender } from '@/fitur/pesan/Kalender'
import { BelumAdaAnabul, PilihAnabul } from '@/fitur/pesan/PilihAnabul'
import { adaPenuh, KOSONG } from '@/fitur/pesan/rentang'
import { MasihDitahan } from '@/fitur/pesanan/MasihDitahan'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { selisihHari, tambahHari, tulisRentang, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Check, TriangleAlert } from '@/ui/ikon'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Kenapa } from '@/ui/Kenapa'
import { Opsi } from '@/ui/Opsi'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const FOTO: Record<string, number> = {
  'oyen-jendela': require('@/assets/foto/oyen-jendela.jpg'), nginep: require('@/assets/foto/nginep.jpg'), bruno: require('@/assets/foto/bruno.jpg'),
}
const PALING_JAUH = 90
const PALING_LAMA = 30

export default function Nginep() {
  const { hewan } = useLocalSearchParams<{ hewan?: string }>()
  const kueri = useAnabul()
  const [id, setId] = useState(hewan)
  if (!kueri.data) return <Halaman judul="Titip nginep" balik><Keadaan kueri={kueri} /></Halaman>
  if (kueri.data.length === 0) return <Halaman judul="Titip nginep" balik><BelumAdaAnabul /></Halaman>
  const a = kueri.data.find((x) => x.id === id) ?? kueri.data[0]
  return <Pesan key={a.id} anabul={a} onGanti={setId} />
}

function Pesan({ anabul: a, onGanti }: { anabul: Anabul; onGanti(id: string): void }) {
  const hari = useHari(), batas = tambahHari(hari, PALING_JAUH)
  const daftarKamar = useKamar(a.jenis)
  const [idKamar, setIdKamar] = useState<string>()
  const kamar = daftarKamar.data?.find((k) => k.id === idKamar) ?? daftarKamar.data?.[0]
  const sisa = useKetersediaanKamar(kamar?.id, hari, tambahHari(batas, 1))
  const penuh = new Set(sisa.data?.filter((s) => s.sisa < 1).map((s) => s.tanggal))
  const [pilihan, setPilihan] = useState(KOSONG)
  const [catatan, setCatatan] = useState('')
  const buat = useBuatPesanan()

  // Ganti kamar atau keduluan orang bisa membuat rentang yang tadi dipilih jadi penuh.
  const rentang = pilihan.masuk && adaPenuh(pilihan.masuk, pilihan.pulang ?? tambahHari(pilihan.masuk, 1), penuh) ? KOSONG : pilihan
  const { masuk, pulang } = rentang
  const malam = masuk && pulang ? selisihHari(masuk, pulang) : 0
  const kurang = useVaksinKurang(a.id, pulang)
  const terlaluLama = malam > PALING_LAMA
  const ket = !masuk ? 'Masuknya tanggal berapa?' : !pulang ? 'Pulangnya tanggal berapa?' : terlaluLama ? `Paling lama ${PALING_LAMA} malam, ya.`
    : `${malam} malam, ${tulisRentang(masuk, pulang)}`

  const booking = () => {
    if (!kamar || !masuk || !pulang) return
    buat.mutate({ jenis: 'penitipan', hewan: a.id, tipe: kamar.id, masuk, pulang, catatan }, { onSuccess: ({ id }) => router.replace({ pathname: '/pesanan/[id]', params: { id } }) })
  }

  return (
    <Halaman judul={`${a.nama} nginep kapan?`} balik
      bawah={<BarBooking total={malam * (kamar?.harga_malam ?? 0)} ket={ket} mati={!malam || terlaluLama || kurang.data?.length !== 0} sibuk={buat.isPending} onBooking={booking} />}>
      <PilihAnabul dipilih={a.id} onPilih={onGanti} />
      <Galat teks={buat.isError ? pesanGalat(buat.error) : undefined} />
      <MasihDitahan anabul={a} jenis="penitipan" />
      {!sisa.data ? <Keadaan kueri={daftarKamar.isError ? daftarKamar : sisa} /> : (
        <Kalender rentang={rentang} penuh={penuh} dari={hari} sampai={batas} onPilih={(r) => { buat.reset(); setPilihan(r) }} />
      )}

      <Teks jenis="h2" style={gaya.h2}>Mau kamar yang mana?</Teks>
      <View role="radiogroup" aria-label="Kamar" style={{ gap: 8 }}>
        {daftarKamar.data?.map((k) => (
          <Opsi key={k.id} judul={k.nama} isi={`${k.isi}\n${rupiah(k.harga_malam)} semalam`} foto={k.foto ? FOTO[k.foto] : undefined} dipilih={k.id === kamar?.id} onPress={() => { buat.reset(); setIdKamar(k.id) }} />
        ))}
      </View>

      {pulang !== null && kurang.data && (kurang.data.length === 0
        ? <View style={gaya.beres}><Check size={18} strokeWidth={3} color={warna.hijau} /><Teks style={gaya.hijau}>Vaksin {a.nama} lengkap, boleh nginep.</Teks></View>
        : (
          <View style={gaya.awas}>
            <View style={gaya.baris}><TriangleAlert size={20} color={warna.tinta} /><Teks style={gaya.teksAwas}>{gabung(kurang.data.map((v) => NAMA_VAKSIN[v]))} {a.nama} belum ada, atau habis sebelum pulang.</Teks></View>
            <Tombol label="Lengkapi vaksin" jenis="tinta" onPress={() => router.push({ pathname: '/anabul/vaksin', params: { hewan: a.id, jenis: kurang.data[0] } })} />
          </View>
        ))}
      {kurang.isError && <Keadaan kueri={kurang} />}
      {a.jenis === 'kucing' && (
        <Kenapa tanya="Tempat ngumpet buat apa?" sumber="jurnal PLoS ONE" url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6791553/"
          jawab={`Biar ${a.nama} cepat tenang di tempat baru. Di penelitian pada 23 kucing shelter di Belanda, yang punya kotak ngumpet stresnya reda sekitar seminggu lebih cepat.`} />
      )}
      <View style={{ marginTop: 14 }}><Isian label="Titip pesan" value={catatan} onChangeText={setCatatan} ket="Boleh dikosongin." multiline maxLength={500} /></View>
    </Halaman>
  )
}

/** ['Flu kucing', 'Rabies'] -> 'Flu kucing dan rabies' */
function gabung([awal, ...sisa]: string[]) {
  const kecil = sisa.map((s) => s.toLowerCase()), akhir = kecil.pop()
  return akhir === undefined ? awal : `${[awal, ...kecil].join(', ')} dan ${akhir}`
}

const gaya = StyleSheet.create({
  h2: { marginTop: 20, marginBottom: 10 },
  beres: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  hijau: { color: warna.hijau, fontFamily: huruf.sedang, fontSize: 15, flexShrink: 1 },
  awas: { backgroundColor: '#fff1c7', borderRadius: 12, padding: 14, marginTop: 14, gap: 12 },
  baris: { flexDirection: 'row', gap: 10 },
  teksAwas: { flex: 1, fontSize: 15, lineHeight: 21 },
})
