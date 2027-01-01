import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { useAnabul } from '@/fitur/anabul/data'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { hariIni } from '@/lib/tanggal'
import { huruf, warna } from '@/tema'
import { ChevronRight } from '@/ui/ikon'
import { Muka } from '@/ui/Muka'
import { Teks } from '@/ui/Teks'
import { jamPesanan, judulPesanan, NAMA_STATUS, type Pesanan } from './data'

export const bukaPesanan = (id: string) => router.push({ pathname: '/pesanan/[id]', params: { id } })

export function BarisPesanan({ pesanan: p, denganStatus = false }: { pesanan: Pesanan; denganStatus?: boolean }) {
  const foto = useUrlFoto(useAnabul().data?.find((a) => a.id === p.hewan_id)?.foto_path ?? null)
  const judul = judulPesanan(p, hariIni()), ket = p.nama_item + jamPesanan(p), status = NAMA_STATUS[p.status_tampil]
  return (
    <Pressable role="button" aria-label={[judul, ket, denganStatus && status].filter(Boolean).join(', ')} onPress={() => bukaPesanan(p.id)} style={gaya.baris}>
      <Muka nama={p.nama_hewan} foto={foto} />
      <View style={{ flex: 1 }}>
        <Teks jenis="tebal">{judul}</Teks>
        <Teks jenis="kecil">{ket}</Teks>
        {denganStatus && <Teks jenis="kecil" style={{ fontFamily: huruf.tebal, color: p.status_tampil === 'menunggu_bayar' ? warna.merah : ['dikonfirmasi', 'berjalan'].includes(p.status_tampil) ? warna.hijau : warna.redup }}>{status}</Teks>}
      </View>
      <ChevronRight size={20} color={warna.redup} />
    </Pressable>
  )
}

const gaya = StyleSheet.create({ baris: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 76, paddingVertical: 10, borderTopWidth: 1, borderTopColor: warna.garis } })
