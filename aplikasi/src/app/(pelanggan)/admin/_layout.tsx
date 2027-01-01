import { Redirect, Stack } from 'expo-router'
import { useProfil } from '@/fitur/akun/profil'
import { warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Keadaan } from '@/ui/Keadaan'

/** Cuma supaya pelanggan tidak nyasar. Yang menolak tetap database. */
export default function Admin() {
  const profil = useProfil()
  if (!profil.data) return <Halaman judul="Admin" balik><Keadaan kueri={profil} /></Halaman>
  if (profil.data.peran !== 'admin') return <Redirect href="/" />
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: warna.putih } }} />
}
