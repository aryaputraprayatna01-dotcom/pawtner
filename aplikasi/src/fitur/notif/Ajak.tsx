import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Linking, StyleSheet, View } from 'react-native'
import { pesanGalat } from '@/lib/galat'
import { warna } from '@/tema'
import { Galat } from '@/ui/Isian'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'
import { siapkanNotif, useKeadaanNotif } from './data'

/** Ajakan menyalakan notifikasi. lengkap: yang sudah pernah menolak tetap diberi jalan ke pengaturan HP. */
export function Ajak({ teks, lengkap = false }: { teks: string; lengkap?: boolean }) {
  const kueri = useQueryClient(), { data: keadaan } = useKeadaanNotif()
  const minta = useMutation({ mutationFn: () => siapkanNotif(true), onSuccess: (k) => { kueri.setQueriesData({ queryKey: ['notif'] }, k) } })
  if (keadaan !== 'belum' && !(lengkap && keadaan === 'ditolak')) return null
  return (
    <View style={gaya.kotak}>
      <Teks>{keadaan === 'belum' ? teks : 'Notifikasinya mati. Nyalainnya dari pengaturan HP, ya.'}</Teks>
      <Galat teks={minta.isError ? pesanGalat(minta.error) : undefined} />
      {keadaan === 'belum' ? <Tombol label="Nyalain notifikasi" jenis="tinta" onPress={() => minta.mutate()} sibuk={minta.isPending} />
        : <Tombol label="Buka pengaturan HP" jenis="garis" onPress={() => { void Linking.openSettings() }} />}
    </View>
  )
}

const gaya = StyleSheet.create({ kotak: { backgroundColor: warna.kertas, borderRadius: 12, padding: 16, gap: 12, marginBottom: 14 } })
