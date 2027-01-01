import { Stack } from 'expo-router'
import { warna } from '@/tema'

export const unstable_settings = { anchor: '(tab)' }

export default function Pelanggan() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: warna.putih } }} />
}
