import { useQuery, useQueryClient } from '@tanstack/react-query'
import { isRunningInExpoGo } from 'expo'
import Constants from 'expo-constants'
import { router, type Href } from 'expo-router'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { useSesi } from '@/fitur/akun/sesi'
import { supabase } from '@/lib/supabase'

export type KeadaanNotif = 'nyala' | 'belum' | 'ditolak' | 'tidak_bisa'

const proyek = () => Constants.expoConfig?.extra?.eas?.projectId as string | undefined
// Expo Go di Android tidak punya notifikasi, dan memuat pustakanya saja sudah memunculkan galat. Jadi dimuat belakangan.
const bisa = () => Platform.OS !== 'web' && !isRunningInExpoGo() && proyek() !== undefined
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pustaka = () => require('expo-notifications') as typeof import('expo-notifications')

let token: string | undefined, daftar: Promise<unknown> | undefined

/** Mendaftarkan HP ini ke akun yang sedang masuk. Cuma bertanya ke pemilik HP kalau minta = true. */
export function siapkanNotif(minta = false): Promise<KeadaanNotif> {
  const kerja = siapkan(minta)
  daftar = kerja.catch(() => {})
  return kerja
}
async function siapkan(minta: boolean): Promise<KeadaanNotif> {
  if (!bisa()) return 'tidak_bisa'
  const N = pustaka()
  // Android 13 ke atas baru mau bertanya setelah salurannya ada.
  if (Platform.OS === 'android') await N.setNotificationChannelAsync('kabar', { name: 'Kabar dan jadwal', importance: N.AndroidImportance.HIGH })
  let izin = await N.getPermissionsAsync()
  if (!izin.granted && izin.canAskAgain && minta) izin = await N.requestPermissionsAsync()
  if (!izin.granted) return izin.canAskAgain ? 'belum' : 'ditolak'
  const { data } = await N.getExpoPushTokenAsync({ projectId: proyek() })
  const { error } = await supabase.rpc('daftar_perangkat', { p_token: data })
  if (error) throw error
  token = data
  return 'nyala'
}

/** Sebelum keluar, supaya kabar akun ini tidak muncul lagi di HP ini. Internet putus tidak menahan keluarnya. */
export async function lepasNotif() {
  const lepas = async () => {
    await daftar // yang masih jalan bisa mendarat setelah dilepas
    const p_token = token
    token = undefined
    if (p_token) await supabase.rpc('lepas_perangkat', { p_token })
  }
  let jam: ReturnType<typeof setTimeout> | undefined
  await Promise.race([lepas(), new Promise((ok) => { jam = setTimeout(ok, 3000) })])
  clearTimeout(jam)
}

export const useKeadaanNotif = () => {
  const id = useSesi().sesi?.user.id
  return useQuery({ queryKey: ['notif', id], queryFn: () => siapkanNotif() })
}

/** Dipasang sekali, di belakang gerbang masuk. */
export function useNotif() {
  const kueri = useQueryClient()
  useKeadaanNotif()
  useEffect(() => {
    if (!bisa()) return
    const N = pustaka()
    N.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) })
    const buka = (r: ReturnType<typeof N.getLastNotificationResponse>) => {
      const url = r?.notification.request.content.data?.url
      if (typeof url !== 'string' || !/^\/(?!\/)/.test(url)) return
      N.clearLastNotificationResponse()
      router.navigate(url as Href)
    }
    buka(N.getLastNotificationResponse())
    const ketuk = N.addNotificationResponseReceivedListener(buka), masuk = N.addNotificationReceivedListener(() => { void kueri.invalidateQueries() })
    return () => { ketuk.remove(); masuk.remove() }
  }, [kueri])
}
