import { PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { Putus } from '@/fitur/akun/Putus'
import { PenyediaSesi, useSesi } from '@/fitur/akun/sesi'
import { aturFokus, kueri } from '@/lib/kueri'
import { warna } from '@/tema'

void SplashScreen.preventAutoHideAsync()
if (Platform.OS !== 'web') aturFokus()

export default function Akar() {
  return (
    <QueryClientProvider client={kueri}>
      <PenyediaSesi>
        <StatusBar style="dark" />
        <Gerbang />
      </PenyediaSesi>
    </QueryClientProvider>
  )
}

function Gerbang() {
  const [siap, gagal] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold })
  const { sesi, memuat, putus } = useSesi()
  const tampil = (siap || gagal !== null) && !memuat // huruf gagal dimuat: pakai huruf bawaan HP
  useEffect(() => { if (tampil) void SplashScreen.hideAsync() }, [tampil])
  if (!tampil) return null
  if (putus) return <Putus />
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: warna.putih } }}>
      <Stack.Protected guard={sesi !== null} redirectTo="(masuk)"><Stack.Screen name="(pelanggan)" /></Stack.Protected>
      <Stack.Protected guard={sesi === null} redirectTo="(pelanggan)"><Stack.Screen name="(masuk)" /></Stack.Protected>
      {/* Di luar gerbang: sesinya terbuka di tengah jalan, begitu kodenya diterima. */}
      <Stack.Screen name="sandi-baru" />
    </Stack>
  )
}
