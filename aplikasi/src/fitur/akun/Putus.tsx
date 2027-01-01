import { reloadAppAsync } from 'expo'
import { Halaman } from '@/ui/Halaman'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

/** Dibuka tanpa internet padahal sudah pernah masuk. Begitu tersambung, PenyediaSesi membuka aplikasinya. */
export function Putus() {
  return (
    <Halaman judul="Internetnya putus">
      <Teks jenis="redup" style={{ marginBottom: 20 }}>Tenang, akunmu masih kesimpen. Cek koneksi, terus coba lagi.</Teks>
      {/* Dimuat ulang, bukan getSession(): pustaka Supabase menolak mencoba lagi selama 60 detik setelah gagal. */}
      <Tombol label="Coba lagi" onPress={() => { void reloadAppAsync() }} />
    </Halaman>
  )
}
