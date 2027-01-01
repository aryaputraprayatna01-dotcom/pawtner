import { View } from 'react-native'
import { Teks } from '@/ui/Teks'

// Diganti layar Masuk dan Beranda di tugas berikutnya.
export default function Awal() {
  return <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}><Teks jenis="h1">Pawtner</Teks></View>
}
