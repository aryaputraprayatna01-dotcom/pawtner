import { ActivityIndicator, View } from 'react-native'
import { pesanGalat } from '@/lib/galat'
import { warna } from '@/tema'
import { Teks } from './Teks'
import { Tombol } from './Tombol'

/** Sedang memuat, atau gagal memuat dengan tombol coba lagi. */
export function Keadaan({ kueri }: { kueri: { isError: boolean; error: unknown; refetch(): unknown } }) {
  return (
    <View style={{ paddingVertical: 48, gap: 16 }}>
      {kueri.isError
        ? <><Teks role="alert" style={{ textAlign: 'center' }}>{pesanGalat(kueri.error)}</Teks><Tombol label="Coba lagi" jenis="garis" onPress={() => { void kueri.refetch() }} /></>
        : <ActivityIndicator color={warna.laut} aria-label="Lagi dimuat" />}
    </View>
  )
}
