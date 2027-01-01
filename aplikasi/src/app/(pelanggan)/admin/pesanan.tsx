import { useState } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { useRpc, useUbah, type Petugas, type PesananAdmin } from '@/fitur/admin/data'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { supabase } from '@/lib/supabase'
import { hariIni, tambahHari, tulisJam, tulisKapan, tulisRentang, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { ChevronDown, ChevronUp } from '@/ui/ikon'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Pilihan } from '@/ui/Pilihan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const RENTANG = [['minggu', '7 hari ke depan'], ['nanti', '90 hari ke depan'], ['lalu', '30 hari lalu']] as const
const NAMA_STATUS: Record<PesananAdmin['status'], string> = { menunggu_bayar: 'Belum dibayar', dikonfirmasi: 'Udah dibayar', berjalan: 'Lagi jalan', selesai: 'Selesai', batal: 'Batal' }

export default function Pesanan() {
  const hari = useHari()
  const [rentang, setRentang] = useState<(typeof RENTANG)[number][0]>('minggu')
  const kueri = useRpc<PesananAdmin>('admin_pesanan', rentang === 'lalu' ? { p_dari: tambahHari(hari, -30), p_sampai: tambahHari(hari, -1) } : { p_dari: hari, p_sampai: tambahHari(hari, rentang === 'minggu' ? 6 : 90) })
  const [buka, setBuka] = useState<string>()
  return (
    <Halaman judul="Pesanan" balik>
      <Pilihan label="Tanggal layanan" nilai={rentang} daftar={RENTANG} onPilih={setRentang} />
      {!kueri.data ? <Keadaan kueri={kueri} /> : kueri.data.length === 0 ? <Teks>Nggak ada pesanan di rentang ini.</Teks>
        : kueri.data.map((p) => <Satu key={p.id} pesanan={p} hari={hari} buka={buka === p.id} ketuk={() => setBuka(buka === p.id ? undefined : p.id)} />)}
    </Halaman>
  )
}

function Satu({ pesanan: p, hari, buka, ketuk }: { pesanan: PesananAdmin; hari: string; buka: boolean; ketuk(): void }) {
  const kapan = p.mulai ? `${tulisKapan(hariIni(new Date(p.mulai)), hari)}, jam ${tulisJam(p.mulai)}` : tulisRentang(p.masuk!, p.pulang!)
  const Panah = buka ? ChevronUp : ChevronDown
  return (
    <View style={gaya.satu}>
      <Pressable role="button" aria-label={`${p.nama_hewan}, ${p.nama_item}, ${kapan}, ${NAMA_STATUS[p.status]}`} aria-expanded={buka} onPress={ketuk} style={gaya.baris}>
        <View style={{ flex: 1 }}>
          <Teks jenis="tebal">{p.nama_hewan}, {p.nama_item}</Teks>
          <Teks jenis="kecil">{kapan}</Teks>
          <Teks jenis="kecil" style={{ fontFamily: huruf.tebal, color: p.status === 'batal' ? warna.redup : p.status === 'menunggu_bayar' ? warna.merah : warna.hijau }}>{NAMA_STATUS[p.status]}{p.nama_petugas && `, dipegang ${p.nama_petugas}`}</Teks>
        </View>
        <Panah size={20} color={warna.redup} />
      </Pressable>
      {buka && <Isi pesanan={p} />}
    </View>
  )
}

function Isi({ pesanan: p }: { pesanan: PesananAdmin }) {
  const petugas = useRpc<Petugas>('admin_petugas').data ?? []
  const pilih = useUbah(), batal = useUbah()
  const [alasan, setAlasan] = useState<string>() // undefined: belum mau membatalkan
  const [kurang, setKurang] = useState(false)
  const bisa = ['dikonfirmasi', 'berjalan'].includes(p.status)
  const susulan = p.status === 'batal' && p.bayar_status === 'lunas' && p.refund_jumlah === null // misalnya salah ditandai nggak datang
  const batalkan = () => {
    const isi = (alasan ?? '').trim()
    setKurang(isi.length < 5)
    if (isi.length >= 5) batal.mutate(() => supabase.rpc('admin_batalkan', { p_pesanan: p.id, p_alasan: isi }), { onSuccess: () => setAlasan(undefined) })
  }
  return (
    <View style={gaya.isi}>
      <Teks>{p.nama_pemilik ?? 'Akunnya udah dihapus'}, {rupiah(p.total)}</Teks>
      {p.catatan && <Teks jenis="redup">“{p.catatan}”</Teks>}
      {p.refund_jumlah !== null && <Teks>{rupiah(p.refund_jumlah)} {p.refund_status === 'selesai' ? 'udah dibalikin.' : 'belum dibalikin. Buka menu Uang.'}</Teks>}
      {p.telepon && <Tombol label={`Telepon ${p.nama_pemilik ?? 'pelanggan'}`} jenis="garis" onPress={() => { void Linking.openURL(`tel:${p.telepon}`) }} />}
      {bisa && petugas.length > 0 && <Pilihan label="Dipegang siapa?" nilai={p.petugas_id ?? ''} daftar={petugas.map((x) => [x.id, x.nama] as const)} onPilih={(id) => pilih.mutate(() => supabase.rpc('admin_pilih_petugas', { p_pesanan: p.id, p_petugas: id }))} />}
      <Galat teks={pilih.isError ? pesanGalat(pilih.error) : batal.isError ? pesanGalat(batal.error) : undefined} />
      {susulan && <Teks>Uangnya belum dibalikin sama sekali.</Teks>}
      {(bisa || susulan || p.status === 'menunggu_bayar') && (alasan === undefined ? <Tombol label={susulan ? 'Balikin uangnya penuh' : 'Batalin pesanan'} jenis="teks" onPress={() => setAlasan('')} /> : (
        <>
          <Teks>{p.bayar_status === 'lunas' ? `Uangnya balik penuh, ${rupiah(p.total)}. Pelanggan ikut baca alasannya.` : 'Belum dibayar, jadi nggak ada uang yang balik. Pelanggan ikut baca alasannya.'}</Teks>
          <Isian label="Alasannya" value={alasan} onChangeText={setAlasan} maxLength={300} placeholder="Contoh: AC ruang mandinya rusak." salah={kurang ? pesanGalat({ message: 'ALASAN_KURANG' }) : undefined} />
          <Tombol label={susulan ? 'Ya, balikin' : 'Ya, batalin'} onPress={batalkan} sibuk={batal.isPending} />
          <Tombol label="Nggak jadi" jenis="garis" onPress={() => setAlasan(undefined)} />
        </>
      ))}
    </View>
  )
}

const gaya = StyleSheet.create({
  satu: { borderTopWidth: 1, borderTopColor: warna.garis },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, paddingVertical: 10 },
  isi: { gap: 10, paddingBottom: 18 },
})
