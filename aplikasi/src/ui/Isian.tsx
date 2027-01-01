import { useState } from 'react'
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'
import { huruf, warna } from '@/tema'
import { Teks } from './Teks'

type Props = Omit<TextInputProps, 'style'> & { label: string; salah?: string; ket?: string }

export function Isian({ label, salah, ket, onFocus, onBlur, ...sisa }: Props) {
  const [fokus, setFokus] = useState(false)
  return (
    <View style={gaya.wadah}>
      <Teks jenis="kecil" style={gaya.label}>{label}</Teks>
      <TextInput aria-label={label} placeholderTextColor="#66748b" {...sisa}
        onFocus={(e) => { setFokus(true); onFocus?.(e) }} onBlur={(e) => { setFokus(false); onBlur?.(e) }}
        style={[gaya.isian, sisa.multiline && gaya.banyak, fokus && gaya.fokus, salah !== undefined && gaya.salah]} />
      {salah !== undefined ? <Teks jenis="kecil" role="alert" style={gaya.teksSalah}>{salah}</Teks> : ket !== undefined && <Teks jenis="kecil">{ket}</Teks>}
    </View>
  )
}

/** Galat yang bukan milik satu isian. */
export const Galat = ({ teks }: { teks?: string }) => (teks ? <Teks role="alert" style={gaya.galat}>{teks}</Teks> : null)

const gaya = StyleSheet.create({
  wadah: { gap: 5, marginBottom: 14 },
  label: { color: warna.tinta, fontFamily: huruf.sedang },
  isian: { minHeight: 52, borderRadius: 12, borderWidth: 1.5, borderColor: '#a9b8c8', paddingHorizontal: 14, paddingVertical: 12, fontFamily: huruf.biasa, fontSize: 16, color: warna.tinta, backgroundColor: warna.putih },
  banyak: { minHeight: 96, textAlignVertical: 'top' },
  fokus: { borderColor: warna.laut, outlineWidth: 0 },
  salah: { borderColor: warna.merah },
  teksSalah: { color: warna.merah, fontFamily: huruf.sedang },
  galat: { color: warna.merah, fontFamily: huruf.sedang, marginBottom: 12 },
})
