import { useState } from 'react'
import { useTabel, useUbah, type Kamar, type Paket } from '@/fitur/admin/data'
import { BarisBuka, Formulir, type Bidang } from '@/fitur/admin/Ubah'
import type { JenisHewan } from '@/fitur/anabul/vaksin'
import { rupiah } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { Halaman } from '@/ui/Halaman'
import { Keadaan } from '@/ui/Keadaan'
import { Pilihan } from '@/ui/Pilihan'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const NAMA: Bidang[] = [{ kunci: 'nama', label: 'Nama' }, { kunci: 'isi', label: 'Isinya' }]
const PAKET: Bidang[] = [...NAMA, { kunci: 'harga', label: 'Harga', angka: true, min: 1 }, { kunci: 'durasi_menit', label: 'Lama (menit)', angka: true, min: 1 }]
const KAMAR: Bidang[] = [...NAMA, { kunci: 'harga_malam', label: 'Harga per malam', angka: true, min: 1 }, { kunci: 'jumlah', label: 'Jumlah kamar', angka: true }]
const BERAT: Bidang[] = [{ kunci: 'berat_min', label: 'Berat dari (kg)', angka: true, maks: 99 }, { kunci: 'berat_max', label: 'Sampai sebelum (kg)', angka: true, min: 1, maks: 999 }]
const HEWAN = [['kucing', 'Kucing'], ['anjing', 'Anjing']] as const

export default function Katalog() {
  const [bagian, setBagian] = useState<'paket' | 'kamar' | 'batal' | 'lokasi'>('paket')
  return (
    <Halaman judul="Harga dan kamar" balik>
      <Pilihan label="Yang mau diatur" nilai={bagian} daftar={[['paket', 'Grooming'], ['kamar', 'Kamar'], ['batal', 'Batal'], ['lokasi', 'Alamat']] as const} onPilih={setBagian} />
      {bagian !== 'lokasi' && <Teks jenis="kecil" style={{ marginBottom: 10 }}>{bagian === 'batal' ? 'Uang yang balik kalau pelanggan batal. Langsung berlaku, termasuk buat pesanan yang udah ada.' : 'Harga baru cuma buat pesanan baru.'}</Teks>}
      {bagian === 'paket' ? <DaftarPaket /> : bagian === 'kamar' ? <DaftarKamar /> : bagian === 'batal' ? <AturanBatal /> : <Lokasi />}
    </Halaman>
  )
}

const useLokasi = () => useTabel<{ id: string; nama: string; alamat: string }>('lokasi', 'id, nama, alamat', 'nama')

function DaftarPaket() {
  const kueri = useTabel<Paket>('paket_grooming', 'id, lokasi_id, nama, isi, jenis, berat_min, berat_max, cukur, harga, durasi_menit, aktif', 'harga')
  if (!kueri.data) return <Keadaan kueri={kueri} />
  return (
    <>
      {kueri.data.map((p) => (
        <BarisBuka key={p.id} judul={p.nama} ket={`${p.jenis}, ${p.berat_min}–${p.berat_max} kg, ${rupiah(p.harga)}${p.aktif ? '' : ', disembunyiin'}`}>
          <Formulir bidang={PAKET} awal={{ ...p, cukur: '', aktif: '' }} simpan={(n) => supabase.from('paket_grooming').update(n).eq('id', p.id)} />
          <Aktif tabel="paket_grooming" id={p.id} aktif={p.aktif} />
        </BarisBuka>
      ))}
      <Tambah label="Tambah paket" tabel="paket_grooming" bidang={[...PAKET, ...BERAT]} cukur />
    </>
  )
}

function DaftarKamar() {
  const kueri = useTabel<Kamar>('tipe_kamar', 'id, lokasi_id, nama, isi, jenis, harga_malam, jumlah, aktif', 'nama')
  if (!kueri.data) return <Keadaan kueri={kueri} />
  return (
    <>
      {kueri.data.map((k) => (
        <BarisBuka key={k.id} judul={k.nama} ket={`${k.jenis}, ${k.jumlah} kamar, ${rupiah(k.harga_malam)}/malam${k.aktif ? '' : ', disembunyiin'}`}>
          <Formulir bidang={KAMAR} awal={{ ...k, aktif: '' }} simpan={(n) => supabase.from('tipe_kamar').update(n).eq('id', k.id)} />
          <Aktif tabel="tipe_kamar" id={k.id} aktif={k.aktif} />
        </BarisBuka>
      ))}
      <Tambah label="Tambah kamar" tabel="tipe_kamar" bidang={KAMAR} />
    </>
  )
}

function Aktif({ tabel, id, aktif }: { tabel: string; id: string; aktif: boolean }) {
  const ubah = useUbah()
  return <Tombol label={aktif ? 'Sembunyiin' : 'Tampilin lagi'} jenis="garis" sibuk={ubah.isPending} onPress={() => ubah.mutate(() => supabase.from(tabel).update({ aktif: !aktif }).eq('id', id))} />
}

function Tambah({ label, tabel, bidang, cukur: adaCukur = false }: { label: string; tabel: string; bidang: Bidang[]; cukur?: boolean }) {
  const lokasi = useLokasi().data?.[0]?.id // shortcut: satu lokasi, tambah pilihan kalau ada cabang
  const [buka, setBuka] = useState(false)
  const [jenis, setJenis] = useState<JenisHewan>('kucing')
  const [cukur, setCukur] = useState<'ya' | 'tidak'>('tidak')
  if (!buka) return <Tombol label={label} jenis="tinta" mati={!lokasi} onPress={() => setBuka(true)} style={{ marginTop: 16 }} />
  return (
    <>
      <Teks jenis="h2" style={{ marginTop: 24, marginBottom: 10 }}>{label}</Teks>
      <Pilihan label="Buat siapa?" nilai={jenis} daftar={HEWAN} onPilih={setJenis} />
      {adaCukur && <Pilihan label="Ada cukurnya?" nilai={cukur} daftar={[['tidak', 'Nggak'], ['ya', 'Ada']] as const} onPilih={setCukur} />}
      <Formulir bidang={bidang} simpan={(n) => supabase.from(tabel).insert({ lokasi_id: lokasi, jenis, ...(adaCukur && { cukur: cukur === 'ya' }), ...n })} selesai={() => setBuka(false)} />
    </>
  )
}

function AturanBatal() {
  const kueri = useTabel<{ jenis: 'grooming' | 'penitipan'; lebih_dari_jam: number; persen: number }>('aturan_refund', 'jenis, lebih_dari_jam, persen', 'lebih_dari_jam')
  if (!kueri.data) return <Keadaan kueri={kueri} />
  return (
    <>
      {[...kueri.data].sort((a, b) => a.jenis.localeCompare(b.jenis) || b.lebih_dari_jam - a.lebih_dari_jam).map((a) => (
        <Formulir key={`${a.jenis}${a.lebih_dari_jam}`} bidang={[{ kunci: 'persen', label: `${a.jenis === 'grooming' ? 'Grooming' : 'Nginep'}, lebih dari ${a.lebih_dari_jam} jam`, angka: true, maks: 100 }]} awal={{ persen: a.persen }}
          simpan={(n) => supabase.from('aturan_refund').update(n).eq('jenis', a.jenis).eq('lebih_dari_jam', a.lebih_dari_jam)} />
      ))}
    </>
  )
}

function Lokasi() {
  const kueri = useLokasi()
  if (!kueri.data) return <Keadaan kueri={kueri} />
  return <>{kueri.data.map((l) => <Formulir key={l.id} bidang={[{ kunci: 'nama', label: 'Nama tempat' }, { kunci: 'alamat', label: 'Alamat' }]} awal={{ nama: l.nama, alamat: l.alamat }} simpan={(n) => supabase.from('lokasi').update(n).eq('id', l.id)} />)}</>
}
