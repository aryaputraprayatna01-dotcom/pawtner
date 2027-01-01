import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRpc, useUbah, type Petugas as P } from '@/fitur/admin/data'
import { useSesi } from '@/fitur/akun/sesi'
import { pesanGalat } from '@/lib/galat'
import { supabase } from '@/lib/supabase'
import { warna } from '@/tema'
import { Halaman } from '@/ui/Halaman'
import { Galat, Isian } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Lembar } from '@/ui/Lembar'
import { Pilihan } from '@/ui/Pilihan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const atur = (p_email: string, p_peran: string) => () => supabase.rpc('admin_atur_peran', { p_email, p_peran })

export default function Petugas() {
  const kueri = useRpc<P>('admin_petugas'), saya = useSesi().sesi?.user.email
  const tambah = useUbah(), copot = useUbah()
  const [email, setEmail] = useState('')
  const [peran, setPeran] = useState<'petugas' | 'admin'>('petugas')
  const [dicopot, setDicopot] = useState<P>()
  return (
    <Halaman judul="Petugas" balik>
      {!kueri.data ? <Keadaan kueri={kueri} /> : kueri.data.map((p) => (
        <View key={p.id} style={gaya.baris}>
          <View style={{ flex: 1 }}><Teks jenis="tebal">{p.nama}{p.peran === 'admin' && ', admin'}</Teks><Teks jenis="kecil">{p.email}</Teks></View>
          {p.email !== saya && <Tombol label="Copot" sebutan={`Copot ${p.nama}`} jenis="teks" onPress={() => { copot.reset(); setDicopot(p) }} />}
        </View>
      ))}
      <Teks jenis="h2" style={{ marginTop: 28, marginBottom: 10 }}>Tambah</Teks>
      <Isian label="Email akunnya" ket="Orangnya daftar dulu di aplikasi kayak pelanggan biasa." value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <Pilihan label="Jadi apa?" nilai={peran} daftar={[['petugas', 'Petugas'], ['admin', 'Admin']] as const} onPilih={setPeran} />
      {peran === 'admin' && <Teks jenis="kecil" style={{ marginBottom: 12 }}>Admin bisa ubah harga, lihat uang, dan batalin pesanan.</Teks>}
      <Galat teks={tambah.isError ? pesanGalat(tambah.error) : undefined} />
      <Tombol label="Simpan" mati={!email.includes('@')} sibuk={tambah.isPending} onPress={() => tambah.mutate(atur(email, peran), { onSuccess: () => setEmail('') })} />
      <Lembar buka={dicopot !== undefined} tutup={() => setDicopot(undefined)} judul={`Copot ${dicopot?.nama ?? ''}?`}>
        <Teks>Akunnya tetap ada, tapi jadi pelanggan biasa.</Teks>
        <Galat teks={copot.isError ? pesanGalat(copot.error) : undefined} />
        <Tombol label="Ya, copot" sibuk={copot.isPending} onPress={() => copot.mutate(atur(dicopot!.email, 'pelanggan'), { onSuccess: () => setDicopot(undefined) })} />
        <Tombol label="Nggak jadi" jenis="garis" onPress={() => setDicopot(undefined)} />
      </Lembar>
    </Halaman>
  )
}

const gaya = StyleSheet.create({ baris: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8, borderTopWidth: 1, borderTopColor: warna.garis } })
