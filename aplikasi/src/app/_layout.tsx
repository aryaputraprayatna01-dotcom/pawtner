import { PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { warna } from '@/tema'

void SplashScreen.preventAutoHideAsync()
const kueri = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

export default function Akar() {
  const [siap, gagal] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold })
  const tampil = siap || gagal !== null // huruf gagal dimuat: pakai huruf bawaan HP
  useEffect(() => { if (tampil) void SplashScreen.hideAsync() }, [tampil])
  if (!tampil) return null
  return (
    <QueryClientProvider client={kueri}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: warna.putih } }} />
    </QueryClientProvider>
  )
}
