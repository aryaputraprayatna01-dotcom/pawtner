import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Beranda, Grooming, HewanSaya, Kabar, NavBawah, Penitipan, StatusBar, Tugas, type Layar } from './Layar'
import { Admin } from './Admin'

const ISI: Record<Layar, (p: { buka: (l: Layar) => void }) => ReactNode> = {
  beranda: Beranda, hewan: HewanSaya, grooming: Grooming, penitipan: Penitipan, kabar: Kabar, tugas: Tugas,
}
const PUNYA_NAV: Layar[] = ['beranda', 'hewan', 'kabar']
const PAPAN: Record<string, Layar[]> = {
  '#papan-1': ['beranda', 'hewan', 'kabar'],
  '#papan-2': ['grooming', 'penitipan', 'tugas'],
}

function Hp({ awal }: { awal: Layar }) {
  const [layar, setLayar] = useState(awal)
  const Isi = ISI[layar]
  return (
    <div className={layar === 'tugas' ? 'hp gelap' : 'hp'}>
      <StatusBar terang={layar === 'tugas' || layar === 'beranda' || layar === 'grooming' || layar === 'kabar'} />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.main
          key={layar}
          className="layar"
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -28, transition: { duration: 0.14 } }}
          transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        >
          <Isi buka={setLayar} />
        </motion.main>
      </AnimatePresence>
      {PUNYA_NAV.includes(layar) && <NavBawah layar={layar} buka={setLayar} />}
    </div>
  )
}

// Kecilkan HP supaya bingkainya selalu muat di jendela. 408 x 862 = ukuran HP plus bingkai.
const hitungSkala = () => (matchMedia('(pointer: coarse)').matches ? 1 : Math.min(1, (innerHeight - 20) / 862, (innerWidth - 16) / 408))

export default function App() {
  const [skala, setSkala] = useState(hitungSkala)
  useEffect(() => {
    const ukur = () => setSkala(hitungSkala())
    addEventListener('resize', ukur)
    return () => removeEventListener('resize', ukur)
  }, [])
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const ganti = () => setHash(location.hash)
    addEventListener('hashchange', ganti)
    return () => removeEventListener('hashchange', ganti)
  }, [])

  if (hash === '#admin') return <Admin />
  if (PAPAN[hash]) return <div className="papan">{PAPAN[hash].map((l) => <Hp key={l} awal={l} />)}</div>
  const awal = hash.slice(1) as Layar
  return <div className="panggung" style={{ zoom: skala }}><Hp key={hash} awal={awal in ISI ? awal : 'beranda'} /></div>
}
