import { Stack } from 'expo-router'
import { useNotif } from '@/fitur/notif/data'
import { warna } from '@/tema'

export const unstable_settings = { anchor: '(tab)' }

export default function Pelanggan() {
  useNotif()
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: warna.putih } }} />
}
