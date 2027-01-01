import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { useAnabul, type Anabul } from '@/fitur/anabul/data'
import { tulisBerat } from '@/fitur/anabul/vaksin'
import { BarBooking } from '@/fitur/pesan/BarBooking'
import { useBuatPesanan, usePaket, useSlot } from '@/fitur/pesan/data'
import { BelumAdaAnabul, PilihAnabul } from '@/fitur/pesan/PilihAnabul'
import { PilihJam } from '@/fitur/pesan/PilihJam'
import { MasihDitahan } from '@/fitur/pesanan/MasihDitahan'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { tulisJam, tulisTanggal, useHari } from '@/lib/tanggal'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Kenapa } from '@/ui/Kenapa'
import { Opsi } from '@/ui/Opsi'
import { Teks } from '@/ui/Teks'

const SAMPUL: number = require('@/assets/foto/mandi.jpg')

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
      <PilihJam awal={awal} tgl={tgl} onTanggal={(t) => { buat.reset(); setTgl(t); setIdSlot(undefined) }} kueri={daftarPaket.data?.length ? daftarSlot : undefined} dipilih={slot?.slot_id} onJam={(id) => { buat.reset(); setIdSlot(id) }} />
      <View style={{ marginTop: 20 }}><Isian label="Titip pesan" value={catatan} onChangeText={setCatatan} ket="Boleh dikosongin." multiline maxLength={500} /></View>
    </Halaman>
  )
}
