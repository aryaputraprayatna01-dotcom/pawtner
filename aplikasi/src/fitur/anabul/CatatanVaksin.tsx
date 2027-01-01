import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { pesanGalat } from '@/lib/galat'
import { tulisTanggal } from '@/lib/tanggal'
import { warna } from '@/tema'
import { Galat } from '@/ui/Isian'
import { Lembar } from '@/ui/Lembar'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'
import { useHapusVaksin, useVaksin } from './data'
import type { JenisVaksin } from './vaksin'

/** Catatan yang sudah ada, supaya yang salah ketik bisa dihapus lalu dicatat ulang. */
export function CatatanVaksin({ hewanId, jenis }: { hewanId: string; jenis: JenisVaksin }) {
  const daftar = useVaksin(hewanId).data?.filter((v) => v.jenis === jenis) ?? []
  const [dipilih, setDipilih] = useState<string>()
  const hapus = useHapusVaksin()
  if (daftar.length === 0) return null
  const tutup = () => setDipilih(undefined)
  return (
    <>
      <Teks jenis="h2" style={{ marginTop: 26, marginBottom: 6 }}>Yang udah dicatat</Teks>
      {daftar.map((v) => {
        const sampai = `${tulisTanggal(v.berlaku_sampai)} ${v.berlaku_sampai.slice(0, 4)}`
        return (
          <View key={v.id} style={gaya.baris}>
            <View style={{ flex: 1 }}><Teks>Sampai {sampai}</Teks>{v.status === 'ditolak' && <Teks jenis="kecil" style={{ color: warna.merah }}>Ditolak petugas</Teks>}</View>
            <Tombol label="Hapus" sebutan={`Hapus catatan sampai ${sampai}`} jenis="teks" onPress={() => { hapus.reset(); setDipilih(v.id) }} />
          </View>
        )
      })}
      <Lembar buka={dipilih !== undefined} tutup={tutup} judul="Hapus catatan ini?">
        <Teks>Habis itu kamu bisa catat ulang yang bener.</Teks>
        <Galat teks={hapus.isError ? pesanGalat(hapus.error) : undefined} />
        <Tombol label="Ya, hapus catatan" onPress={() => { if (dipilih) hapus.mutate(dipilih, { onSuccess: tutup }) }} sibuk={hapus.isPending} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={tutup} />
      </Lembar>
    </>
  )
}

const gaya = StyleSheet.create({ baris: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderTopWidth: 1, borderTopColor: warna.garis } })
