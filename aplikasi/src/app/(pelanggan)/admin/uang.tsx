import { useState } from 'react'
import { Linking, StyleSheet, View } from 'react-native'
import { useRpc, useUbah, type Laporan, type Refund } from '@/fitur/admin/data'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { supabase } from '@/lib/supabase'
import { hariIni, namaBulan, tambahHari, tulisTanggal, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Lembar } from '@/ui/Lembar'
import { Pilihan } from '@/ui/Pilihan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function Uang() {
  const kueri = useRpc<Refund>('admin_refund')
  const belum = kueri.data?.filter((r) => r.status !== 'selesai') ?? [], beres = kueri.data?.filter((r) => r.status === 'selesai') ?? []
  return (
    <Halaman judul="Uang" balik>
      <Teks jenis="h2" style={{ marginBottom: 10 }}>Harus dibalikin</Teks>
      {!kueri.data ? <Keadaan kueri={kueri} /> : belum.length === 0 ? <Teks>Nggak ada. Semua udah balik.</Teks> : belum.map((r) => <Kartu key={r.pesanan_id} refund={r} />)}
      <Bulanan />
      {beres.length > 0 && <Teks jenis="h2" style={gaya.h2}>Udah dibalikin</Teks>}
      {beres.map((r) => <Teks key={r.pesanan_id} style={gaya.beres}>{rupiah(r.jumlah)} ke {r.nama_pemilik ?? 'pelanggan'}, {r.tujuan}{r.selesai_pada && `, ${tulisTanggal(hariIni(new Date(r.selesai_pada)))}`}</Teks>)}
    </Halaman>
  )
}

function Kartu({ refund: r }: { refund: Refund }) {
  const [ketik, setKetik] = useState('')
  const [salah, setSalah] = useState<string>()
  const [awal] = useState(r.tujuan) // yang pertama dilihat admin, mungkin sudah dipakai mentransfer
  const [pilih, setPilih] = useState('')
  // Disalin waktu lembarnya dibuka: kalau pelanggan mengganti tujuannya sesudah itu, database yang menolak.
  const [tanya, setTanya] = useState<{ tujuan: string; lihat: string | null }>()
  const ubah = useUbah()
  const lama = awal ?? ketik.trim(), berganti = r.tujuan !== null && lama !== '' && lama !== r.tujuan
  const buka = () => {
    const tujuan = berganti ? pilih : r.tujuan ?? ketik.trim()
    const s = berganti && !pilih ? 'Pilih dulu yang mana.' : tujuan.length < 8 ? pesanGalat({ message: 'TUJUAN_KURANG' }) : undefined
    setSalah(s)
    if (!s) { ubah.reset(); setTanya({ tujuan, lihat: r.tujuan }) }
  }
  return (
    <View style={gaya.kartu}>
      <Teks jenis="h1">{rupiah(r.jumlah)}</Teks>
      <Teks>{r.nama_pemilik ?? 'Akunnya udah dihapus'}, pesanan {r.nama_hewan}</Teks>
      <Teks jenis="kecil">{r.persen}%, {tulisTanggal(hariIni(new Date(r.dibuat_pada)))}. {r.alasan}</Teks>
      {berganti ? (
        <>
          <Teks role="alert" style={{ color: warna.merah, fontFamily: huruf.sedang }}>Pelanggan barusan ganti tujuannya. Kamu transfer ke yang mana?</Teks>
          <Pilihan label="Yang dipakai" nilai={pilih} daftar={[[lama, lama], [r.tujuan!, r.tujuan!]]} onPilih={setPilih} />
          <Galat teks={salah} />
        </>
      ) : r.tujuan ? <Teks selectable jenis="tebal">{r.tujuan}</Teks>
        : <Isian label="Ditransfer ke mana?" value={ketik} onChangeText={setKetik} maxLength={200} ket="Pelanggan belum ngisi. Tanya dulu, terus tulis di sini." salah={salah} />}
      <Tombol label="Udah ditransfer" onPress={buka} />
      {r.telepon && <Tombol label={`Telepon ${r.nama_pemilik ?? 'pelanggan'}`} jenis="garis" onPress={() => { void Linking.openURL(`tel:${r.telepon}`) }} />}
      <Lembar buka={tanya !== undefined} tutup={() => setTanya(undefined)} judul="Udah beneran ditransfer?">
        <Teks jenis="tebal">{rupiah(r.jumlah)} ke {tanya?.tujuan}.</Teks>
        <Teks>Pelanggan bakal lihat tulisan uangnya udah dikirim.</Teks>
        <Galat teks={ubah.isError ? pesanGalat(ubah.error) : undefined} />
        <Tombol label="Ya, udah kukirim" sibuk={ubah.isPending} onPress={() => ubah.mutate(() => supabase.rpc('admin_selesai_refund', { p_pesanan: r.pesanan_id, p_tujuan: tanya!.tujuan, p_lihat: tanya!.lihat }), { onSuccess: () => setTanya(undefined) })} />
        <Tombol label="Belum" jenis="garis" onPress={() => setTanya(undefined)} />
      </Lembar>
    </View>
  )
}

function Bulanan() {
  const kini = `${useHari().slice(0, 8)}01`
  const [bulan, setBulan] = useState(kini)
  const kueri = useRpc<Laporan>('admin_laporan', { p_bulan: bulan })
  const jumlah = (k: 'masuk' | 'balik') => (kueri.data ?? []).reduce((n, l) => n + l[k], 0)
  return (
    <>
      <Teks jenis="h2" style={gaya.h2}>{namaBulan(bulan)} {bulan.slice(0, 4)}</Teks>
      {!kueri.data ? <Keadaan kueri={kueri} /> : (
        <>
          <Teks jenis="h1">{rupiah(jumlah('masuk') - jumlah('balik'))}</Teks>
          <Teks jenis="redup">Masuk {rupiah(jumlah('masuk'))}, balik {rupiah(jumlah('balik'))}. Belum dipotong biaya Duitku.</Teks>
          {kueri.data.map((l) => <View key={l.jenis} style={gaya.baris}><Teks jenis="tebal">{l.jenis === 'grooming' ? 'Grooming' : 'Nginep'}</Teks><Teks>{l.pesanan} pesanan, {rupiah(l.masuk)}</Teks></View>)}
        </>
      )}
      <View style={gaya.dua}>
        <Tombol label="Bulan sebelumnya" jenis="garis" style={{ flex: 1 }} onPress={() => setBulan(`${tambahHari(bulan, -1).slice(0, 8)}01`)} />
        <Tombol label="Bulan berikutnya" jenis="garis" style={{ flex: 1 }} mati={bulan >= kini} onPress={() => setBulan(`${tambahHari(bulan, 32).slice(0, 8)}01`)} />
      </View>
    </>
  )
}

const gaya = StyleSheet.create({
  h2: { marginTop: 30, marginBottom: 8 },
  kartu: { backgroundColor: warna.kertas, borderRadius: 14, padding: 16, gap: 10, marginBottom: 12 },
  baris: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: warna.garis, marginTop: 8 },
  dua: { flexDirection: 'row', gap: 10, marginTop: 12 },
  beres: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: warna.garis, fontFamily: huruf.biasa },
})
