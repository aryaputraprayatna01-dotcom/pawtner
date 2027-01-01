import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { pesanGalat } from '@/lib/galat'
import { warna } from '@/tema'
import { ChevronDown, ChevronUp } from '@/ui/ikon'
import { Galat, Isian } from '@/ui/Isian'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'
import { bacaAngka, useUbah } from './data'

export type Bidang = { kunci: string; label: string; angka?: boolean; min?: number; maks?: number }
type Nilai = Record<string, string | number>

/** Formulir pendek buat satu baris katalog. Angka dan teksnya diperiksa, lalu diserahkan ke `simpan`. */
export function Formulir({ bidang, awal = {}, simpan, selesai }: { bidang: Bidang[]; awal?: Nilai; simpan(n: Nilai): PromiseLike<{ error: unknown }>; selesai?(): void }) {
  const [isi, setIsi] = useState<Record<string, string>>(() => Object.fromEntries(bidang.map((b) => [b.kunci, String(awal[b.kunci] ?? '')])))
  const [salah, setSalah] = useState<Record<string, string>>({})
  const ubah = useUbah()
  const kirim = () => {
    const s: typeof salah = {}, hasil: Nilai = {}
    for (const b of bidang) {
      const t = isi[b.kunci].trim(), n = bacaAngka(t)
      if (!b.angka) { if (t) hasil[b.kunci] = t; else s[b.kunci] = 'Jangan dikosongin, ya.' }
      else if (n === null) s[b.kunci] = 'Isi angkanya, ya.'
      else if (b.maks !== undefined && n > b.maks) s[b.kunci] = `Isi ${b.min ?? 0} sampai ${b.maks}.`
      else if (n < (b.min ?? 0)) s[b.kunci] = `Paling kecil ${b.min}.`
      else hasil[b.kunci] = n
    }
    setSalah(s)
    if (!Object.keys(s).length) ubah.mutate(() => simpan(hasil), { onSuccess: selesai })
  }
  return (
    <View>
      {bidang.map((b) => <Isian key={b.kunci} label={b.label} value={isi[b.kunci]} onChangeText={(t) => setIsi({ ...isi, [b.kunci]: t })} salah={salah[b.kunci]} keyboardType={b.angka ? 'number-pad' : 'default'} />)}
      <Galat teks={ubah.isError ? pesanGalat(ubah.error) : undefined} />
      <Tombol label="Simpan" onPress={kirim} sibuk={ubah.isPending} />
      {ubah.isSuccess && !selesai && <Teks role="status" jenis="kecil" style={{ marginTop: 8 }}>Tersimpan.</Teks>}
    </View>
  )
}

/** Baris yang bisa dibuka buat diubah. */
export function BarisBuka({ judul, ket, children }: { judul: string; ket: string; children: ReactNode }) {
  const [buka, setBuka] = useState(false)
  const Panah = buka ? ChevronUp : ChevronDown
  return (
    <View style={gaya.satu}>
      <Pressable role="button" aria-label={`${judul}, ${ket}`} aria-expanded={buka} onPress={() => setBuka(!buka)} style={gaya.baris}>
        <View style={{ flex: 1 }}><Teks jenis="tebal">{judul}</Teks><Teks jenis="kecil">{ket}</Teks></View>
        <Panah size={20} color={warna.redup} />
      </Pressable>
      {buka && <View style={gaya.isi}>{children}</View>}
    </View>
  )
}

const gaya = StyleSheet.create({
  satu: { borderTopWidth: 1, borderTopColor: warna.garis },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8 },
  isi: { gap: 10, paddingBottom: 18 },
})
