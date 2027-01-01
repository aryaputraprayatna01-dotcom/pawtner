import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Batal } from '@/fitur/bayar/Batal'
import { useBayar, useCekBayar, useKirimRefund } from '@/fitur/bayar/data'
import { jamPesanan, mepet, NAMA_STATUS, tanggalPesanan, useBatalkan, usePesananSaya, type Pesanan, type Status } from '@/fitur/pesanan/data'
import { HitungMundur } from '@/fitur/pesanan/HitungMundur'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { namaHariLengkap, selisihHari, tulisRentang, tulisTanggal } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Lembar } from '@/ui/Lembar'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const JUDUL: Record<Status, string> = {
  menunggu_bayar: 'Udah kami simpenin', dikonfirmasi: 'Udah pasti', berjalan: 'Lagi jalan', selesai: 'Udah selesai', batal: 'Udah dibatalin', kedaluwarsa: 'Waktunya habis',
}

const TEKS_REFUND: Record<NonNullable<Pesanan['refund_status']>, string> = {
  menunggu: 'lagi kami balikin.', manual: 'kami transfer langsung. Nanti kami hubungi kamu.', selesai: 'udah kami balikin.',
}

export default function RincianPesanan() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const kueri = usePesananSaya()
  const p = kueri.data?.find((x) => x.id === id)
  // Pesanan yang baru dibuat bisa belum ada di daftar lama. Tunggu muat ulangnya dulu.
  if (!kueri.data || (!p && (kueri.isFetching || kueri.isError))) return <Halaman judul="Pesanan" balik><Keadaan kueri={kueri} /></Halaman>
  if (!p) return <Halaman judul="Pesanan" balik><Teks>Pesanannya nggak ketemu.</Teks></Halaman>
  return <Rincian pesanan={p} sisaPada={kueri.dataUpdatedAt} muatUlang={() => { void kueri.refetch() }} />
}

function Rincian({ pesanan: p, sisaPada, muatUlang }: { pesanan: Pesanan; sisaPada: number; muatUlang(): void }) {
  const [tanya, setTanya] = useState(false)
  const [terlambat, setTerlambat] = useState(false)
  const batalkan = useBatalkan(), bayar = useBayar()
  useCekBayar(p); useKirimRefund(p)
  const tgl = tanggalPesanan(p)
  const kapan = p.masuk && p.pulang ? `${selisihHari(p.masuk, p.pulang)} malam, ${tulisRentang(p.masuk, p.pulang)}` : `${namaHariLengkap(tgl)}, ${tulisTanggal(tgl)}${jamPesanan(p)}`
  const menunggu = p.status_tampil === 'menunggu_bayar', lunas = p.status_tampil === 'dikonfirmasi'
  const baris: [string, string][] = [['Anabul', p.nama_hewan], [p.jenis === 'grooming' ? 'Perawatan' : 'Kamar', p.nama_item], ['Kapan', kapan], ['Status', NAMA_STATUS[p.status_tampil]]]

  return (
    <Halaman judul={JUDUL[p.status_tampil]} balik>
      {menunggu && (
        <View style={gaya.tahan}>
          <HitungMundur key={sisaPada} detik={p.sisa_detik} onHabis={muatUlang} />
          <Teks jenis="redup">Lewat dari itu, tempatnya kebuka lagi buat yang lain.</Teks>
        </View>
      )}
      {p.status_tampil === 'kedaluwarsa' && <Teks jenis="redup" style={{ marginBottom: 14 }}>Tempatnya udah kami lepas. {p.bayar_status ? 'Telanjur bayar? Tenang, uangnya kami cek. Kalau tempatnya udah diambil, baliknya penuh.' : 'Nggak ada yang ditagih, kok.'}</Teks>}
      {p.refund_status && p.refund_jumlah !== null && <Teks style={[gaya.kutip, { marginTop: 0, marginBottom: 14 }]}>{rupiah(p.refund_jumlah)} {TEKS_REFUND[p.refund_status]}</Teks>}
      {baris.map(([k, v]) => <View key={k} style={gaya.baris}><Teks jenis="redup">{k}</Teks><Teks jenis="tebal" style={gaya.nilai}>{v}</Teks></View>)}
      <View style={gaya.baris}><Teks jenis="redup">Total</Teks><Teks style={gaya.total}>{rupiah(p.total)}</Teks></View>
      {p.catatan && <Teks style={gaya.kutip}>{p.catatan}</Teks>}

      <View style={{ gap: 8, marginTop: 24 }}>
        {menunggu && (
          <>
            <Galat teks={bayar.isError ? pesanGalat(bayar.error) : undefined} />
            {bayar.data === 'tunggu' && <Teks role="status">Pembayarannya belum masuk. Kalau udah bayar, tunggu sebentar, ya.</Teks>}
            {bayar.data === 'gagal' && <Teks role="status">Pembayarannya gagal. Coba lagi, ya.</Teks>}
            <Tombol label="Bayar" onPress={() => bayar.mutate(p.id)} sibuk={bayar.isPending} />
            <Teks jenis="kecil" style={{ textAlign: 'center' }}>Pakai GoPay, atau QRIS dari aplikasi apa aja.</Teks>
            <Tombol label="Batalin" jenis="teks" mati={bayar.isPending} onPress={() => { batalkan.reset(); setTanya(true) }} />
          </>
        )}
        {lunas && (
          <>
            <Galat teks={terlambat ? pesanGalat({ message: 'TERLALU_MEPET' }) : undefined} />
            {!p.sudah_ganti && <Tombol label="Ganti jadwal" jenis="garis" onPress={() => (mepet(p) ? setTerlambat(true) : router.push({ pathname: '/ganti-jadwal', params: { id: p.id } }))} />}
            <Tombol label="Batalin" jenis="teks" onPress={() => setTanya(true)} />
          </>
        )}
        {(p.status_tampil === 'kedaluwarsa' || p.status_tampil === 'batal' || p.status_tampil === 'selesai') && (
          <Tombol label="Pesan lagi" onPress={() => router.push({ pathname: p.jenis === 'grooming' ? '/grooming' : '/nginep', params: p.hewan_id ? { hewan: p.hewan_id } : {} })} />
        )}
      </View>
      {lunas && <Batal pesanan={p} buka={tanya} tutup={() => setTanya(false)} />}
      <Lembar buka={tanya && menunggu} tutup={() => setTanya(false)} judul="Batalin pesanan ini?">
        <Teks>Tempat {p.nama_hewan} dilepas, dan bisa diambil orang lain.</Teks>
        <Galat teks={batalkan.isError ? pesanGalat(batalkan.error) : undefined} />
        <Tombol label="Ya, batalin" onPress={() => batalkan.mutate(p.id, { onSuccess: () => setTanya(false) })} sibuk={batalkan.isPending} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={() => setTanya(false)} />
      </Lembar>
    </Halaman>
  )
}

const gaya = StyleSheet.create({
  tahan: { backgroundColor: warna.kertas, borderRadius: 12, padding: 16, marginBottom: 14 },
  baris: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, minHeight: 50, paddingVertical: 10, borderTopWidth: 1, borderTopColor: warna.garis },
  nilai: { flexShrink: 1, textAlign: 'right' },
  total: { fontFamily: huruf.berat, fontSize: 21, lineHeight: 27 },
  kutip: { backgroundColor: warna.kertas, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, lineHeight: 22, marginTop: 8 },
})
