import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useAnabul, type Anabul } from '@/fitur/anabul/data'
import { useUrlFoto } from '@/fitur/anabul/foto'
import { huruf, warna } from '@/tema'
import { Lembar } from '@/ui/Lembar'
import { Muka } from '@/ui/Muka'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

/** Ganti anabul yang dipesankan. Tidak tampil kalau cuma punya satu. */
export function PilihAnabul({ dipilih, onPilih }: { dipilih: string; onPilih(id: string): void }) {
  const { data: daftar = [] } = useAnabul()
  const [buka, setBuka] = useState(false)
  if (daftar.length < 2) return null
  return (
    <>
      <Pressable role="button" aria-label="Ganti anabul" onPress={() => setBuka(true)} style={gaya.ganti}><Teks style={gaya.biru}>Ganti anabul</Teks></Pressable>
      <Lembar buka={buka} tutup={() => setBuka(false)} judul="Buat siapa?">
        <View role="radiogroup" aria-label="Pilih anabul">
          {daftar.map((a) => <Satu key={a.id} anabul={a} dipilih={a.id === dipilih} onPilih={() => { onPilih(a.id); setBuka(false) }} />)}
        </View>
      </Lembar>
    </>
  )
}

const Satu = ({ anabul: a, dipilih, onPilih }: { anabul: Anabul; dipilih: boolean; onPilih(): void }) => {
  const foto = useUrlFoto(a.foto_path)
  return (
    <Pressable role="radio" aria-label={a.nama} aria-checked={dipilih} onPress={onPilih} style={[gaya.satu, dipilih && gaya.dipilih]}>
      <Muka nama={a.nama} foto={foto} ukuran={48} />
      <View style={{ flex: 1 }}><Teks jenis="tebal">{a.nama}</Teks><Teks jenis="kecil">{a.ras}</Teks></View>
    </Pressable>
  )
}

/** Buat yang baru daftar dan belum mengisi data anabul. */
export const BelumAdaAnabul = () => (
  <>
    <Teks jenis="redup" style={{ marginBottom: 18 }}>Kenalin anabulmu dulu, yuk. Cuma sebentar.</Teks>
    <Tombol label="Tambah anabul" onPress={() => router.push('/anabul/form')} />
  </>
)

const gaya = StyleSheet.create({
  ganti: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', marginTop: -12 },
  biru: { color: warna.laut, fontFamily: huruf.tebal, fontSize: 15 },
  satu: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12, borderWidth: 2.5, borderColor: 'transparent' },
  dipilih: { borderColor: warna.tinta },
})
