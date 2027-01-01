import { Tabs } from 'expo-router'
import { useProfil } from '@/fitur/akun/profil'
import { ClipboardList, House, ListChecks, PawPrint, User } from '@/ui/ikon'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { huruf, warna } from '@/tema'

export default function Tab() {
  const { bottom } = useSafeAreaInsets()
  const peran = useProfil().data?.peran
  const petugas = peran === 'petugas' || peran === 'admin' // cuma tampilan, yang menolak tetap database
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: warna.merah, tabBarInactiveTintColor: warna.redup,
      tabBarLabelStyle: { fontFamily: huruf.sedang, fontSize: 12 }, tabBarStyle: { height: 62 + bottom, paddingTop: 5, borderTopColor: warna.garis, backgroundColor: warna.putih },
      sceneStyle: { backgroundColor: warna.putih },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: ({ color }) => <House size={22} color={color} /> }} />
      <Tabs.Screen name="anabul" options={{ title: 'Anabul', tabBarIcon: ({ color }) => <PawPrint size={22} color={color} /> }} />
      <Tabs.Screen name="pesanan" options={{ title: 'Pesanan', tabBarIcon: ({ color }) => <ClipboardList size={22} color={color} /> }} />
      <Tabs.Screen name="tugas" options={{ title: 'Tugas', href: petugas ? undefined : null, tabBarIcon: ({ color }) => <ListChecks size={22} color={color} /> }} />
      <Tabs.Screen name="akun" options={{ title: 'Akun', tabBarIcon: ({ color }) => <User size={22} color={color} /> }} />
    </Tabs>
  )
}
