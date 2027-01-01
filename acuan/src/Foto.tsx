// Foto asli, semuanya CC0 atau domain publik. Asalnya ada di SUMBER.md.
// fokus: [posisi x muka, posisi y muka, perbesaran], rasio: lebar / tinggi file.
const FOTO = {
  oyen: { fokus: [0.44, 0.34, 1.15], rasio: 0.75 },
  kinta: { fokus: [0.54, 0.34, 2.1], rasio: 4 / 3 },
  milo: { fokus: [0.47, 0.37, 1.35], rasio: 853 / 1024 },
  bubu: { fokus: [0.74, 0.42, 1.05], rasio: 16 / 9 },
  cimol: { fokus: [0.48, 0.31, 1.7], rasio: 1.5 },
  mochi: { fokus: [0.46, 0.38, 1.6], rasio: 1.5 },
  kopi: { fokus: [0.51, 0.5, 1.2], rasio: 1.5 },
  jeruk: { fokus: [0.55, 0.45, 1], rasio: 960 / 647 },
  tahu: { fokus: [0.33, 0.42, 1.6], rasio: 768 / 921 },
  bruno: { fokus: [0.55, 0.47, 1.35], rasio: 2 / 3 },
  salju: { fokus: [0.53, 0.62, 1.7], rasio: 0.75 },
  gembul: { fokus: [0.47, 0.5, 1.7], rasio: 0.75 },
} as const

export type Nama = keyof typeof FOTO

/** Muka bulat, foto digeser supaya mukanya pas di tengah. */
export function Muka({ nama }: { nama: Nama }) {
  const { fokus: [x, y, z], rasio } = FOTO[nama]
  const w = Math.max(rasio, 1) * z
  const h = Math.max(1 / rasio, 1) * z
  const geser = (titik: number, sisi: number) => `${Math.min(0, Math.max(1 - sisi, 0.5 - titik * sisi)) * 100}%`
  return (
    <span className="muka">
      <img src={`/hewan/${nama}.jpg`} alt="" style={{ width: `${w * 100}%`, height: `${h * 100}%`, left: geser(x, w), top: geser(y, h) }} />
    </span>
  )
}
