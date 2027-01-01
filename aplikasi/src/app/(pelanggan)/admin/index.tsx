import { router, type Href } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { useRpc, useTabel, type Kamar, type PesananAdmin, type Refund, type VaksinAdmin } from '@/fitur/admin/data'
import { Ajak } from '@/fitur/notif/Ajak'
import { rupiah } from '@/lib/format'
import { hariIni, namaHari, namaHariLengkap, tambahHari, tulisJam, tulisKapan, tulisTanggal, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { ChevronRight } from '@/ui/ikon'
import { Keadaan } from '@/ui/Keadaan'
import { Teks } from '@/ui/Teks'

const MENU: [string, string, Href][] = [
  ['Pesanan', 'Pilih petugas, telepon pemilik, batalin', '/admin/pesanan'], ['Uang', 'Yang harus dibalikin, laporan bulanan', '/admin/uang'], ['Vaksin', 'Cek foto buku vaksin', '/admin/vaksin'],
  ['Petugas', 'Tambah atau copot', '/admin/petugas'], ['Harga dan kamar', 'Paket, kamar, aturan batal', '/admin/katalog'], ['Jam grooming', 'Jam buka, kapasitas, libur', '/admin/jam'],
]

export default function HariIni() {
  const hari = useHari()
  const pesanan = useRpc<PesananAdmin>('admin_pesanan', { p_dari: hari, p_sampai: tambahHari(hari, 6) })
  const refund = useRpc<Refund>('admin_refund'), vaksin = useRpc<VaksinAdmin>('admin_vaksin')
  const belum = [pesanan, refund, vaksin].find((k) => !k.data)
  const judul = `${namaHariLengkap(hari)}, ${tulisTanggal(hari)}`
  if (!pesanan.data || !refund.data || !vaksin.data) return <Halaman judul={judul} balik><Keadaan kueri={belum!} /></Halaman>
  const nginep = pesanan.data.filter((p) => p.jenis === 'penitipan' && p.status === 'berjalan').length
  const mandi = pesanan.data.filter((p) => p.mulai && hariIni(new Date(p.mulai)) === hari && p.status !== 'batal').length
  const tugas: [string, Href][] = [
    ...refund.data.filter((r) => r.status !== 'selesai').map((r): [string, Href] => [`Balikin ${rupiah(r.jumlah)} ke ${r.nama_pemilik ?? 'pelanggan'}`, '/admin/uang']),
    ...(vaksin.data.length ? [[`${vaksin.data.length} catatan vaksin belum dicek`, '/admin/vaksin'] as [string, Href]] : []),
    ...pesanan.data.filter((p) => p.mulai && p.status === 'dikonfirmasi' && !p.petugas_id)
      .map((p): [string, Href] => [`${p.nama_hewan} belum ada yang pegang, ${tulisKapan(hariIni(new Date(p.mulai!)), hari)}, jam ${tulisJam(p.mulai!)}`, '/admin/pesanan']),
  ]
  return (
    <Halaman judul={judul} balik>
      <Teks jenis="redup" style={{ marginTop: -8 }}>{nginep} anabul nginep, {mandi} mandi hari ini.</Teks>
      <View style={{ marginTop: 14 }}><Ajak teks="Mau dikabarin kalau ada pesanan baru atau uang yang harus dibalikin?" /></View>
      <Teks jenis="h2" style={gaya.h2}>Belum beres</Teks>
      {tugas.length === 0 && <Teks>Semua beres.</Teks>}
      {tugas.map(([t, ke], i) => <Baris key={`${t}${i}`} judul={t} onPress={() => router.push(ke)} />)}
      <Terisi hari={hari} />
      <Teks jenis="h2" style={gaya.h2}>Atur</Teks>
      {MENU.map(([t, ket, ke]) => <Baris key={t} judul={t} ket={ket} onPress={() => router.push(ke)} />)}
    </Halaman>
  )
}

const Baris = ({ judul, ket, onPress }: { judul: string; ket?: string; onPress(): void }) => (
  <Pressable role="button" aria-label={judul} onPress={onPress} style={gaya.baris}>
    <View style={{ flex: 1 }}><Teks jenis="tebal">{judul}</Teks>{ket && <Teks jenis="kecil">{ket}</Teks>}</View>
    <ChevronRight size={20} color={warna.redup} />
  </Pressable>
)

/** Kamar terisi 7 malam ke depan. */
function Terisi({ hari }: { hari: string }) {
  const kamar = useTabel<Kamar>('tipe_kamar', 'id, lokasi_id, nama, isi, jenis, harga_malam, jumlah, aktif', 'nama').data
  if (!kamar?.length) return null
  return (
    <>
      <Teks jenis="h2" style={gaya.h2}>Kamar terisi</Teks>
      <View style={gaya.kotak}><View style={gaya.nama} />{Array.from({ length: 7 }, (_, i) => tambahHari(hari, i)).map((t) => <Teks key={t} jenis="kecil" style={gaya.sel}>{namaHari(t)}</Teks>)}</View>
      {kamar.map((k) => <SatuKamar key={k.id} kamar={k} hari={hari} />)}
    </>
  )
}
function SatuKamar({ kamar: k, hari }: { kamar: Kamar; hari: string }) {
  const sisa = useRpc<{ tanggal: string; sisa: number }>('ketersediaan_kamar', { p_tipe: k.id, p_dari: hari, p_sampai: tambahHari(hari, 7) }).data ?? []
  return (
    <View style={gaya.kotak}>
      <Teks jenis="kecil" style={gaya.nama}>{k.nama}</Teks>
      {sisa.map((s) => {
        const isi = k.jumlah - s.sisa, penuh = s.sisa < 1
        return <View key={s.tanggal} role="img" aria-label={`${k.nama}, ${tulisTanggal(s.tanggal)}, terisi ${isi} dari ${k.jumlah}`} style={[gaya.sel, gaya.isi, isi > 0 && gaya.ada, penuh && gaya.penuh]}><Teks jenis="kecil" style={[{ color: warna.tinta }, penuh && { color: warna.putih }]}>{isi}/{k.jumlah}</Teks></View>
      })}
    </View>
  )
}

const gaya = StyleSheet.create({
  h2: { marginTop: 26, marginBottom: 8 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, borderTopWidth: 1, borderTopColor: warna.garis },
  kotak: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  nama: { width: 84, color: warna.tinta, fontFamily: huruf.sedang },
  sel: { flex: 1, textAlign: 'center' },
  isi: { height: 38, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: warna.kertas },
  ada: { backgroundColor: warna.langit },
  penuh: { backgroundColor: warna.laut },
})
