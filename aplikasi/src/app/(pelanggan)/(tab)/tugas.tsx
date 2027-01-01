import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { useProfil } from '@/fitur/akun/profil'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { Ajak } from '@/fitur/notif/Ajak'
import { kerjaan, sudahBeres, useTugas, type Tugas } from '@/fitur/tugas/data'
import { tulisJam, useHari } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Check, ChevronRight, TriangleAlert } from '@/ui/ikon'
import { Keadaan } from '@/ui/Keadaan'
import { Muka } from '@/ui/Muka'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const buka = (t: Tugas) => router.push({ pathname: '/tugas/[id]', params: { id: t.pesanan_id } })

export default function DaftarTugas() {
  const kueri = useTugas(), hari = useHari()
  const nama = useProfil().data?.nama.split(' ')[0]
  const semua = kueri.data ?? []
  const sisa = semua.filter((t) => !sudahBeres(t, hari)), beres = semua.filter((t) => sudahBeres(t, hari))
  const judul = semua.length === 0 ? 'Hari ini kosong' : sisa.length === 0 ? 'Beres semua' : `Tinggal ${sisa.length} lagi`
  if (!kueri.data) return <Halaman tab judul="Tugas"><Keadaan kueri={kueri} /></Halaman>
  return (
    <Halaman tab>
      <View style={gaya.kepala}>
        <Teks jenis="h1" style={{ color: warna.putih }}>{nama ? `${judul}, ${nama}.` : `${judul}.`}</Teks>
        {semua.length > 0 && (
          <View role="img" aria-label={`${beres.length} dari ${semua.length} tugas beres`} style={gaya.ruas}>
            {semua.map((t, i) => <View key={t.pesanan_id} style={[gaya.satuRuas, i < beres.length && { backgroundColor: warna.kuning }]} />)}
          </View>
        )}
      </View>
      <Ajak teks="Mau dikabarin kalau ada tugas baru?" />
      {sisa[0] && <Utama tugas={sisa[0]} hari={hari} />}
      {[...sisa.slice(1), ...beres].map((t) => <Baris key={t.pesanan_id} tugas={t} hari={hari} beres={sudahBeres(t, hari)} />)}
    </Halaman>
  )
}

function Utama({ tugas: t, hari }: { tugas: Tugas; hari: string }) {
  const foto = useUrlFoto(t.foto_path)
  return (
    <View style={gaya.utama}>
      {foto && <Image source={foto} style={gaya.foto} contentFit="cover" contentPosition="top" alt={`Foto ${t.nama_hewan}`} />}
      <View style={gaya.dalam}>
        <View style={gaya.atas}><Teks jenis="h1" style={{ flexShrink: 1 }}>{t.nama_hewan}</Teks>{t.mulai && <Teks jenis="h2">{tulisJam(t.mulai)}</Teks>}</View>
        <Teks jenis="redup">{kerjaan(t, hari)}</Teks>
        {t.alergi && <View style={gaya.awas}><TriangleAlert size={20} color={warna.merah} /><Teks style={{ flex: 1, fontFamily: huruf.sedang }}>Alergi: {t.alergi}</Teks></View>}
        <Tombol label={`Buka tugas ${t.nama_hewan}`} jenis="tinta" onPress={() => buka(t)} />
      </View>
    </View>
  )
}

function Baris({ tugas: t, hari, beres }: { tugas: Tugas; hari: string; beres: boolean }) {
  const foto = useUrlFoto(t.foto_path), ket = kerjaan(t, hari) + (t.mulai ? `, jam ${tulisJam(t.mulai)}` : '')
  return (
    <Pressable role="button" aria-label={`${t.nama_hewan}, ${ket}${beres ? ', beres' : ''}`} onPress={() => buka(t)} style={gaya.baris}>
      <Muka nama={t.nama_hewan} foto={foto} />
      <View style={{ flex: 1 }}><Teks jenis="tebal">{t.nama_hewan}</Teks><Teks jenis="kecil">{ket}</Teks></View>
      {beres ? <Check size={20} color={warna.hijau} /> : <ChevronRight size={20} color={warna.redup} />}
    </Pressable>
  )
}

const gaya = StyleSheet.create({
  kepala: { backgroundColor: warna.tinta, marginHorizontal: -20, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 24, marginBottom: 16 },
  ruas: { flexDirection: 'row', gap: 6, marginTop: 16 },
  satuRuas: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#434f61' },
  utama: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: warna.garis, marginBottom: 12 },
  foto: { height: 196, backgroundColor: warna.garis },
  dalam: { padding: 16, gap: 10 },
  atas: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  awas: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 76, paddingVertical: 10, borderTopWidth: 1, borderTopColor: warna.garis },
})
