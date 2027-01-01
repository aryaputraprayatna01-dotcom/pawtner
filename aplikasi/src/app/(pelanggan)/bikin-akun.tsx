import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { bikinAkun, type Pendaftar } from '@/fitur/akun/aksi'
import { FormDaftar } from '@/fitur/akun/FormDaftar'
import { Halaman } from '@/ui/Halaman'
import { Teks } from '@/ui/Teks'

export default function BikinAkun() {
  const kueri = useQueryClient()
  const kirim = async (isi: Pendaftar) => {
    await bikinAkun(isi)
    void kueri.invalidateQueries({ queryKey: ['profil'] })
    if (router.canGoBack()) router.back(); else router.replace('/akun')
  }
  return (
    <Halaman judul="Bikin akun" balik>
      <Teks jenis="redup" style={{ marginBottom: 22 }}>Anabul dan pesananmu yang sekarang ikut kesimpen.</Teks>
      <FormDaftar label="Bikin akun" kirim={kirim} />
    </Halaman>
  )
}
