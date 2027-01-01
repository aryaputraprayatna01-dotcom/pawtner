import { Tabs } from 'expo-router'
import { House, User } from '@/ui/ikon'
import { huruf, warna } from '@/tema'

export default function Tab() {
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: warna.merah, tabBarInactiveTintColor: warna.redup,
      tabBarLabelStyle: { fontFamily: huruf.sedang, fontSize: 12 }, tabBarStyle: { borderTopColor: warna.garis, backgroundColor: warna.putih },
      sceneStyle: { backgroundColor: warna.putih },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: ({ color }) => <House size={22} color={color} /> }} />
      <Tabs.Screen name="akun" options={{ title: 'Akun', tabBarIcon: ({ color }) => <User size={22} color={color} /> }} />
    </Tabs>
  )
}
