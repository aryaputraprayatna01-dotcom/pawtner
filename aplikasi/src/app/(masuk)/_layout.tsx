import { Stack } from 'expo-router'
import { warna } from '@/tema'

export const unstable_settings = { anchor: 'masuk' }

export default function Masuk() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: warna.putih } }}><Stack.Screen name="masuk" /></Stack>
}
