import { openBrowserAsync } from 'expo-web-browser'
import { huruf, warna } from '@/tema'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'

const DAFTAR = [['Syarat pemakaian', 'syarat'], ['Kebijakan privasi', 'privasi']] as const
/** Undefined selagi situsnya belum ada, supaya tidak ada tautan mati. */
const situs = () => process.env.EXPO_PUBLIC_SITUS?.replace(/\/$/, '')
const buka = (halaman: string) => { void openBrowserAsync(`${situs()}/${halaman}.html`) }

/** Kalimat di bawah tombol yang membuka akun baru. */
export function SetujuHukum({ dengan = 'daftar' }: { dengan?: string }) {
  if (!situs()) return null
  const tautan = ([nama, halaman]: (typeof DAFTAR)[number]) => <Teks role="link" suppressHighlighting={false} style={{ fontFamily: huruf.tebal, fontSize: 14, lineHeight: 20, color: warna.laut }} onPress={() => buka(halaman)}>{nama.toLowerCase()}</Teks>
  return <Teks jenis="kecil" style={{ marginTop: 14, textAlign: 'center' }}>Dengan {dengan}, kamu setuju sama {tautan(DAFTAR[0])} dan {tautan(DAFTAR[1])}.</Teks>
}

/** Dua baris di layar Akun. */
export function BarisHukum() {
  return situs() ? DAFTAR.map(([nama, halaman]) => <Tombol key={halaman} label={nama} jenis="teks" onPress={() => buka(halaman)} />) : null
}
