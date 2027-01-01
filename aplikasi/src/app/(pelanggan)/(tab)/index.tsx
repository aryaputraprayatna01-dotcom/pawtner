import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { useProfil } from '@/fitur/akun/profil'
import { useAnabul } from '@/fitur/anabul/data'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { useKabar } from '@/fitur/kabar/data'
import { useHargaMulai } from '@/fitur/pesan/data'
import { BarisPesanan, bukaPesanan } from '@/fitur/pesanan/BarisPesanan'
import { jadwalNanti, jamPesanan, judulPesanan, pilihSorotan, sedangNginep, usePesananSaya, type Pesanan } from '@/fitur/pesanan/data'
import { HitungMundur } from '@/fitur/pesanan/HitungMundur'
import { Kalung } from '@/fitur/pesanan/Kalung'
import { rupiah } from '@/lib/format'
import { namaHari, selisihHari, tambahHari, tulisKapan, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Keadaan } from '@/ui/Keadaan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const FOTO_MANDI: number = require('@/assets/foto/mandi.jpg')
const FOTO_NGINEP: number = require('@/assets/foto/nginep.jpg')
const FOTO_AWAL: number = require('@/assets/foto/oyen-jendela.jpg')

export default function Beranda() {
  const pesanan = usePesananSaya()
  const anabul = useAnabul()
  const harga = useHargaMulai().data
  const hari = useHari()
  const sorotan = pesanan.data ? pilihSorotan(pesanan.data, hari) : null
  // Yang belum dibayar didahulukan: waktunya cuma 15 menit.
  const nanti = pesanan.data && [...pesanan.data.filter((p) => p.status_tampil === 'menunggu_bayar'), ...jadwalNanti(pesanan.data, hari)].find((p) => p !== sorotan)
  const fotoAnabul = useUrlFoto(anabul.data?.find((a) => a.id === sorotan?.hewan_id)?.foto_path ?? null)
  const kabar = useKabar(sorotan && sedangNginep(sorotan, hari) ? sorotan.id : undefined, true).data
  const foto = useUrlFoto(kabar?.find((k) => k.foto_path)?.foto_path ?? null, 'kabar') ?? fotoAnabul

  return (
    <Halaman tab>
      <Teks style={gaya.logo}>Pawtner</Teks>
      <Image source={foto ?? FOTO_AWAL} style={gaya.foto} contentFit="cover" contentPosition={{ left: '50%', top: foto ? '25%' : '50%' }} transition={200} alt={foto && sorotan ? `Foto ${sorotan.nama_hewan}` : ''} />
      {pesanan.data ? <Sapaan sorotan={sorotan} kabar={kabar?.[0]?.isi} hari={hari} muatUlang={() => { void pesanan.refetch() }} sisaPada={pesanan.dataUpdatedAt} /> : <Keadaan kueri={pesanan} />}
      {anabul.data?.length === 0 && <Tombol label="Tambah anabul" onPress={() => router.push('/anabul/form')} style={{ marginTop: 14 }} />}

      <View style={gaya.layanan}>
        <Layanan nama="Grooming" foto={FOTO_MANDI} harga={harga?.grooming && `Mulai ${rupiah(harga.grooming)}`} onPress={() => router.push('/grooming')} />
        <Layanan nama="Titip nginep" foto={FOTO_NGINEP} harga={harga?.nginep && `Mulai ${rupiah(harga.nginep)}/malam`} onPress={() => router.push('/nginep')} />
      </View>
      {nanti && <BarisPesanan pesanan={nanti} denganStatus={nanti.status_tampil === 'menunggu_bayar'} />}
    </Halaman>
  )
}

function Sapaan({ sorotan: p, kabar, hari, muatUlang, sisaPada }: { sorotan: Pesanan | null; kabar?: string; hari: string; muatUlang(): void; sisaPada: number }) {
  const nama = useProfil().data?.nama.split(' ')[0]
  if (!p) return <Atas judul={nama ? `Halo, ${nama}.` : 'Halo.'} ket="Anabulmu mau diapain hari ini?" />
  const buka = () => bukaPesanan(p.id)
  if (sedangNginep(p, hari)) {
    const masuk = p.masuk!, total = selisihHari(masuk, p.pulang!)
    return (
      <>
        <Kalung ke={selisihHari(masuk, hari) + 1} total={total} hari={Array.from({ length: total }, (_, i) => namaHari(tambahHari(masuk, i)))} />
        <Atas judul={`${p.nama_hewan} lagi nginep.`} ket={`Jemput ${tulisKapan(p.pulang!, hari)}, ya.`} buka={buka} />
        {kabar && <Teks numberOfLines={3} style={gaya.kabar}>{kabar}</Teks>}
      </>
    )
  }
  if (p.status_tampil === 'menunggu_bayar') return (
    <>
      <Atas judul={`Tempat ${p.nama_hewan} kami simpenin.`} ket="Bayar sebelum waktunya habis, ya." buka={buka} />
      <HitungMundur key={sisaPada} detik={p.sisa_detik} onHabis={muatUlang} />
    </>
  )
  return <Atas judul={`${judulPesanan(p, hari)}.`} ket={p.nama_item + jamPesanan(p)} buka={buka} />
}

const Atas = ({ judul, ket, buka }: { judul: string; ket: string; buka?(): void }) => (
  <View style={gaya.atas}>
    <View style={{ flex: 1 }}><Teks jenis="h1" style={gaya.judul}>{judul}</Teks><Teks jenis="redup">{ket}</Teks></View>
    {buka && <Tombol label="Lihat" jenis="tinta" onPress={buka} />}
  </View>
)

const Layanan = ({ nama, foto, harga, onPress }: { nama: string; foto: number; harga?: string | 0; onPress(): void }) => (
  <Pressable role="button" aria-label={nama} onPress={onPress} style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.8 }]}>
    <Image source={foto} style={gaya.fotoLayanan} contentFit="cover" alt="" />
    <Teks jenis="tebal" style={{ fontSize: 17 }}>{nama}</Teks>
    {harga ? <Teks jenis="kecil">{harga}</Teks> : null}
  </Pressable>
)

const gaya = StyleSheet.create({
  logo: { fontFamily: huruf.berat, fontSize: 21, lineHeight: 28, letterSpacing: -1, marginTop: 8, marginBottom: 10 },
  foto: { height: 226, marginHorizontal: -20, backgroundColor: warna.garis },
  atas: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  judul: { fontSize: 25, lineHeight: 31 },
  kabar: { backgroundColor: warna.kertas, borderRadius: 12, padding: 14, marginTop: 12 },
  layanan: { flexDirection: 'row', gap: 14, marginTop: 20, marginBottom: 14 },
  fotoLayanan: { height: 112, borderRadius: 12, marginBottom: 8 },
})
