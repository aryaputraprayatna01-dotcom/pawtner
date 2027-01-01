import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import type { Pesanan } from '@/fitur/pesanan/data'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { warna } from '@/tema'
import { Galat, Isian } from '@/ui/Isian'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'
import { useIsiTujuan } from './data'

/** Uang yang harus balik. Ditransfer manual, jadi pelanggan memberi tahu tujuannya di sini. */
export function Refund({ pesanan: p }: { pesanan: Pesanan }) {
  const [ubah, setUbah] = useState(false)
  const [tujuan, setTujuan] = useState(p.refund_tujuan ?? '')
  const [kurang, setKurang] = useState(false)
  const simpan = useIsiTujuan()
  const jumlah = rupiah(p.refund_jumlah ?? 0)
  if (p.refund_status === 'selesai') return <View style={gaya.kotak}><Teks>{jumlah} udah kami kirim.</Teks></View>
  const kirim = () => {
    if (tujuan.trim().length < 8) return setKurang(true)
    setKurang(false); simpan.mutate({ id: p.id, tujuan: tujuan.trim() }, { onSuccess: () => setUbah(false) })
  }
  return (
    <View style={gaya.kotak}>
      <Teks>{jumlah} kami transfer ke kamu.</Teks>
      {p.refund_tujuan && !ubah ? (
        <>
          <Teks jenis="tebal">Dikirim ke: {p.refund_tujuan}</Teks>
          <Tombol label="Ubah" jenis="garis" onPress={() => { setTujuan(p.refund_tujuan ?? ''); setUbah(true) }} />
        </>
      ) : (
        <>
          <Isian label="Uangnya dikirim ke mana?" value={tujuan} onChangeText={setTujuan} ket="Contoh: BCA 1234567890 a.n. Naya. Jangan tulis PIN atau sandi." maxLength={200} />
          <Galat teks={kurang ? pesanGalat({ message: 'TUJUAN_KURANG' }) : simpan.isError ? pesanGalat(simpan.error) : undefined} />
          <Tombol label="Simpan" jenis="tinta" onPress={kirim} sibuk={simpan.isPending} />
        </>
      )}
    </View>
  )
}

const gaya = StyleSheet.create({ kotak: { backgroundColor: warna.kertas, borderRadius: 12, padding: 16, marginBottom: 14, gap: 10 } })
