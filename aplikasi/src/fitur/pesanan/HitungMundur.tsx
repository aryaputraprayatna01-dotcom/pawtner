import { useEffect, useRef, useState } from 'react'
import { StyleSheet } from 'react-native'
import { huruf, warna } from '@/tema'
import { Teks } from '@/ui/Teks'

/** Sisa waktu dari server, dihitung pakai jam mesin. Jam HP yang salah tidak berpengaruh. */
export function HitungMundur({ detik, onHabis }: { detik: number; onHabis(): void }) {
  const [sisa, setSisa] = useState(detik)
  const habis = useRef(onHabis)
  useEffect(() => { habis.current = onHabis })
  useEffect(() => {
    const mulai = performance.now()
    const jam = setInterval(() => {
      const s = Math.max(0, Math.ceil(detik - (performance.now() - mulai) / 1000))
      setSisa(s)
      if (s === 0) { clearInterval(jam); habis.current() }
    }, 1000)
    return () => clearInterval(jam)
  }, [detik])
  const menit = Math.floor(sisa / 60)
  return <Teks role="timer" aria-label={`Sisa ${menit} menit`} style={gaya.angka}>{menit}.{String(sisa % 60).padStart(2, '0')}</Teks>
}

const gaya = StyleSheet.create({ angka: { fontFamily: huruf.berat, fontSize: 34, lineHeight: 42, letterSpacing: -1, color: warna.merah, fontVariant: ['tabular-nums'] } })
