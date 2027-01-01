import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useGantiJadwal } from '@/fitur/bayar/data'
import { BarBooking } from '@/fitur/pesan/BarBooking'
import { useKetersediaanKamar, useSlot } from '@/fitur/pesan/data'
import { Kalender } from '@/fitur/pesan/Kalender'
import { PilihJam } from '@/fitur/pesan/PilihJam'
import { adaPenuh, KOSONG } from '@/fitur/pesan/rentang'
import { usePesananSaya, type Pesanan } from '@/fitur/pesanan/data'
import { pesanGalat } from '@/lib/galat'
import { selisihHari, tambahHari, tulisJam, tulisRentang, tulisTanggal, useHari } from '@/lib/tanggal'
import { Halaman } from '@/ui/Halaman'
import { Galat } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Teks } from '@/ui/Teks'

const PALING_JAUH = 90

export default function GantiJadwal() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const kueri = usePesananSaya()
  const p = kueri.data?.find((x) => x.id === id)
  if (!p) return <Halaman judul="Ganti jadwal" balik>{kueri.data ? <Teks>Pesanannya nggak ketemu.</Teks> : <Keadaan kueri={kueri} />}</Halaman>
  return p.jenis === 'grooming' ? <GantiJam pesanan={p} /> : <GantiTanggal pesanan={p} />
}

const Aturan = () => <Teks jenis="redup" style={{ marginTop: -6, marginBottom: 14 }}>Cuma bisa sekali, dan harganya tetap. Kalau nanti batal, uang yang balik paling banyak sama kayak kalau batal sekarang.</Teks>

function GantiTanggal({ pesanan: p }: { pesanan: Pesanan }) {
  const hari = useHari(), batas = tambahHari(hari, PALING_JAUH), malam = selisihHari(p.masuk!, p.pulang!)
  const sisa = useKetersediaanKamar(p.tipe_kamar_id ?? undefined, hari, tambahHari(batas, 2))
  // Malam yang sekarang dipakai pesanan ini sendiri boleh dipakai lagi.
  const penuh = new Set(sisa.data?.filter((s) => s.sisa + (s.tanggal >= p.masuk! && s.tanggal < p.pulang! ? 1 : 0) < 1).map((s) => s.tanggal))
  const [masuk, setMasuk] = useState<string | null>(null)
  const ganti = useGantiJadwal()
  const pulang = masuk && tambahHari(masuk, malam)
  const kena = masuk !== null && pulang !== null && adaPenuh(masuk, pulang, penuh)
  const ket = !masuk || !pulang ? 'Masuknya jadi tanggal berapa?' : masuk === p.masuk ? 'Itu tanggal yang sekarang.' : kena ? 'Ada malam yang penuh di tanggal itu. Coba geser, ya.' : `${malam} malam, ${tulisRentang(masuk, pulang)}`
  return (
    <Halaman judul={`${p.nama_hewan} nginep kapan?`} balik
      bawah={<BarBooking label="Ganti" total={0} ket={ket} mati={!masuk || masuk === p.masuk || kena} sibuk={ganti.isPending} onBooking={() => ganti.mutate({ id: p.id, slot: null, masuk }, { onSuccess: () => router.back() })} />}>
      <Aturan />
      <Galat teks={ganti.isError ? pesanGalat(ganti.error) : undefined} />
      {!sisa.data ? <Keadaan kueri={sisa} /> : <Kalender rentang={masuk ? { masuk, pulang } : KOSONG} penuh={penuh} dari={hari} sampai={batas} onPilih={(r) => { ganti.reset(); setMasuk(r.masuk) }} />}
    </Halaman>
  )
}

function GantiJam({ pesanan: p }: { pesanan: Pesanan }) {
  const awal = useHari()
  const [tgl, setTgl] = useState(awal)
  const [idSlot, setIdSlot] = useState<string>()
  const daftar = useSlot(p.lokasi_id, tgl), ganti = useGantiJadwal()
  const slot = daftar.data?.find((s) => s.slot_id === idSlot && s.sisa > 0)
  return (
    <Halaman judul={`${p.nama_hewan} mandi kapan?`} balik
      bawah={<BarBooking label="Ganti" total={0} ket={slot ? `${tulisTanggal(tgl)}, jam ${tulisJam(slot.mulai)}` : 'Jamnya belum dipilih'} mati={!slot} sibuk={ganti.isPending} onBooking={() => slot && ganti.mutate({ id: p.id, slot: slot.slot_id, masuk: null }, { onSuccess: () => router.back() })} />}>
      <Aturan />
      <Galat teks={ganti.isError ? pesanGalat(ganti.error) : undefined} />
      <PilihJam awal={awal} tgl={tgl} onTanggal={(t) => { ganti.reset(); setTgl(t); setIdSlot(undefined) }} kueri={daftar} dipilih={slot?.slot_id} onJam={(id) => { ganti.reset(); setIdSlot(id) }} />
    </Halaman>
  )
}
