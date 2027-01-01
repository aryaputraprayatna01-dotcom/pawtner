import { router } from 'expo-router'
import { BarisPesanan } from '@/fitur/pesanan/BarisPesanan'
import { masihJalan, usePesananSaya } from '@/fitur/pesanan/data'
import { Halaman } from '@/ui/Halaman'
import { Keadaan } from '@/ui/Keadaan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

export default function DaftarPesanan() {
  const kueri = usePesananSaya()
  const jalan = kueri.data?.filter(masihJalan) ?? [], riwayat = kueri.data?.filter((p) => !masihJalan(p)) ?? []
  return (
    <Halaman tab judul="Pesanan">
      {!kueri.data ? <Keadaan kueri={kueri} /> : kueri.data.length === 0 ? (
        <>
          <Teks jenis="h2">Belum ada pesanan.</Teks>
          <Teks jenis="redup" style={{ marginTop: 4, marginBottom: 20 }}>Mulai dari mandi dulu juga boleh.</Teks>
          <Tombol label="Pesan grooming" onPress={() => router.push('/grooming')} />
        </>
      ) : (
        <>
          {jalan.map((p) => <BarisPesanan key={p.id} pesanan={p} denganStatus />)}
          {riwayat.length > 0 && <Teks jenis="h2" style={{ marginTop: 22, marginBottom: 8 }}>Riwayat</Teks>}
          {riwayat.map((p) => <BarisPesanan key={p.id} pesanan={p} denganStatus />)}
        </>
      )}
    </Halaman>
  )
}
