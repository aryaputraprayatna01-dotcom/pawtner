import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { Bell, Check, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, House, MessageCircle, PawPrint, Plus, RotateCw, TriangleAlert, User } from 'lucide-react'
import { Muka, type Nama } from './Foto'
import { HEWAN, KAMAR, PAKET, rupiah } from './data'

export type Layar = 'beranda' | 'hewan' | 'grooming' | 'penitipan' | 'kabar' | 'tugas'
type Props = { buka: (l: Layar) => void }

const AYUN = { type: 'spring', stiffness: 130, damping: 5, mass: 0.7 } as const
const PEGAS = { type: 'spring', stiffness: 420, damping: 34 } as const

export function StatusBar({ terang }: { terang: boolean }) {
  return (
    <div className={'status' + (terang ? ' terang' : '')} aria-hidden="true">
      <span>13.24</span>
      <svg width="62" height="14" viewBox="0 0 62 14" fill="currentColor">
        <path d="M0 9h3v5H0zM5 6h3v8H5zM10 3h3v11h-3zM15 0h3v14h-3z" />
        <path d="M32 3.2c3 0 5.6 1.2 7.5 3l-1.7 1.8A8.5 8.5 0 0 0 32 5.7a8.5 8.5 0 0 0-5.8 2.3L24.5 6.2a10.8 10.8 0 0 1 7.5-3zm0 5a6 6 0 0 1 4 1.6l-4 4.2-4-4.2a6 6 0 0 1 4-1.6z" />
        <rect x="44.5" y="1.5" width="15" height="11" rx="3" fill="none" stroke="currentColor" />
        <rect x="46.5" y="3.5" width="9" height="7" rx="1.5" />
      </svg>
    </div>
  )
}

export function NavBawah({ layar, buka }: { layar: Layar } & Props) {
  const menu = [
    ['beranda', 'Beranda', House], ['hewan', 'Anabul', PawPrint], ['kabar', 'Pesanan', ClipboardList], [null, 'Akun', User],
  ] as const
  return (
    <nav className="nav">
      {menu.map(([id, nama, Ikon]) => (
        <button key={nama} disabled={!id} aria-current={id === layar ? 'page' : undefined} onClick={() => id && buka(id)}>
          <Ikon size={22} aria-hidden /> {nama}
        </button>
      ))}
    </nav>
  )
}

const Balik = ({ ke }: { ke: () => void }) => (
  <button className="bulat putih" onClick={ke} aria-label="Kembali"><ChevronLeft size={24} aria-hidden /></button>
)

/** Jawaban singkat yang bisa dibuka, lengkap dengan sumbernya. */
function Kenapa({ tanya, children, sumber, url }: { tanya: string; children: ReactNode; sumber: string; url: string }) {
  const [buka, setBuka] = useState(false)
  return (
    <div className="kenapa">
      <button aria-expanded={buka} onClick={() => setBuka(!buka)}>
        {tanya}<motion.span animate={{ rotate: buka ? 180 : 0 }} transition={PEGAS}><ChevronDown size={18} aria-hidden /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {buka && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 34 }}>
            <p>{children} <a href={url} target="_blank" rel="noreferrer">Baca di {sumber}</a></p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---------- Beranda ----------
const MALAM = ['Jum', 'Sab', 'Min', 'Sen']

export function Beranda({ buka }: Props) {
  return (
    <div className="gulung">
      <section className="hero">
        <motion.img src="/hewan/oyen-jendela.jpg" alt="Oyen tiduran di rak panjat dekat jendela" initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }} />
        <div className="hero-atas">
          <span className="logo">Pawtner</span>
          <button className="bulat putih" aria-label="Notifikasi, 1 baru"><Bell size={21} aria-hidden /><i className="titik" /></button>
        </div>
      </section>

      <ol className="kalung" aria-label="Malam ke-2 dari 4">
        {MALAM.map((h, i) => (
          <motion.li key={h} className={i < 1 ? 'lewat' : i === 1 ? 'kini' : ''} initial={{ rotate: i % 2 ? 24 : -24 }} animate={{ rotate: 0 }} transition={{ ...AYUN, delay: 0.25 + i * 0.07 }}>
            <i aria-hidden="true" />
            <b>{i < 1 ? <Check size={19} strokeWidth={3.5} aria-label="Sudah lewat" /> : i + 1}</b>
            <span>{h}</span>
          </motion.li>
        ))}
      </ol>

      <section className="isi">
        <div className="sapa">
          <div><h1>Oyen betah, kok.</h1><p>Jemput Selasa jam 10 pagi, ya.</p></div>
          <button className="tombol tinta" onClick={() => buka('kabar')}>Intip Oyen</button>
        </div>

        <div className="layanan">
          {([['grooming', 'mandi', 'Grooming', `Mulai ${rupiah(65_000)}`, '50% 40%'], ['penitipan', 'nginep', 'Titip nginep', `Mulai ${rupiah(75_000)}/malam`, '50% 55%']] as const).map(([l, f, n, h, p]) => (
            <motion.button key={l} whileTap={{ scale: 0.97 }} transition={PEGAS} onClick={() => buka(l)}>
              <img src={`/hewan/${f}.jpg`} alt="" style={{ objectPosition: p }} /><strong>{n}</strong><span>{h}</span>
            </motion.button>
          ))}
        </div>

        <button className="baris atas" onClick={() => buka('hewan')}>
          <Muka nama="kinta" />
          <span className="teks"><strong>Kinta mandi Sabtu depan</strong><span>16 Januari, jam 9 pagi</span></span>
          <ChevronRight size={20} aria-hidden />
        </button>
      </section>
    </div>
  )
}

// ---------- Hewan ----------
export function HewanSaya() {
  const [id, setId] = useState<Nama>('oyen')
  const [balik, setBalik] = useState(false)
  const h = HEWAN.find((x) => x.id === id)!
  return (
    <div className="gulung">
      <div className="pilih-hewan" role="group" aria-label="Pilih anabul">
        {HEWAN.map((x) => (
          <button key={x.id} aria-pressed={x.id === id} onClick={() => { setId(x.id); setBalik(false) }}>
            <Muka nama={x.id} />{x.nama}
            {x.id === id && <motion.i layoutId="garis-hewan" transition={PEGAS} />}
          </button>
        ))}
        <button><span className="muka kosong"><Plus size={24} aria-hidden /></span>Tambah</button>
      </div>

      <div className="isi">
        <div className="kartu-wadah">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={h.id} initial={{ x: 320, rotate: 4 }} animate={{ x: 0, rotate: 0 }} exit={{ x: -320, rotate: -4 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
              <motion.div className="kartu" animate={{ rotateY: balik ? 180 : 0 }} transition={{ type: 'spring', stiffness: 170, damping: 20 }}>
                <div className="sisi" aria-hidden={balik}>
                  <div className="kartu-atas"><b>Kartu anabul</b><span>{h.nomor}</span></div>
                  <dl>{h.baris.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                  <img className="foto" src={`/hewan/${h.id}.jpg`} alt={`Foto ${h.nama}`} style={{ objectPosition: h.potret }} />
                </div>
                <div className="sisi belakang" aria-hidden={!balik}>
                  <div className="kartu-atas"><b>Kalau ada apa-apa</b><span>{h.nama}</span></div>
                  <dl>{h.darurat.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
        <button className="tautan" onClick={() => setBalik(!balik)}><RotateCw size={18} aria-hidden /> {balik ? 'Balik ke depan' : 'Balik kartunya'}</button>

        <h2>Vaksin berikutnya</h2>
        <ul className="daftar">
          {h.vaksin.map(([n, t]) => <li key={n}><strong>{n}</strong><b>{t}</b></li>)}
        </ul>
        <Kenapa key={h.id} tanya={h.kenapa.tanya} sumber={h.kenapa.sumber} url={h.kenapa.url}>{h.kenapa.jawab}</Kenapa>

        <h2>Titip pesan ke petugas</h2>
        <p className="kutip">{h.pesan}</p>
      </div>
    </div>
  )
}

// ---------- Bar bayar ----------
function BarBayar({ total, ket, label, mati }: { total: number; ket: string; label: string; mati?: boolean }) {
  const [tahan, setTahan] = useState(false)
  return (
    <>
      <footer className="bayar">
        <div><span>{ket}</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.b key={total} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={PEGAS}>{rupiah(total)}</motion.b>
          </AnimatePresence>
        </div>
        <button className="tombol merah" disabled={mati} onClick={() => setTahan(true)}>{label}</button>
      </footer>
      <AnimatePresence>
        {tahan && (
          <motion.div className="tirai" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setTahan(false)}>
            <motion.div className="lembar" role="dialog" aria-label="Bayar" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }} onClick={(e) => e.stopPropagation()}>
              <h2>Udah kami simpenin</h2>
              <p>Bayar {rupiah(total)} sebelum jam 13.39, ya. Lewat dari itu, tempatnya kebuka lagi buat yang lain.</p>
              <button className="tombol tinta" onClick={() => setTahan(false)}>Nanti dulu</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

// ---------- Grooming ----------
const HARI = [['Sen', 11], ['Sel', 12], ['Rab', 13], ['Kam', 14], ['Jum', 15], ['Sab', 16]] as const
const JAM = [['09.00', true], ['10.30', false], ['13.00', true], ['14.30', true], ['16.00', false], ['17.30', true]] as const

export function Grooming({ buka }: Props) {
  const [paket, setPaket] = useState('kuku')
  const [hari, setHari] = useState(16)
  const [jam, setJam] = useState('09.00')
  const p = PAKET.find((x) => x.id === paket)!
  return (
    <>
      <div className="gulung ada-bar">
        <div className="sampul">
          <img src="/hewan/mandi.jpg" alt="Anjing cokelat lagi dimandiin" />
          <Balik ke={() => buka('beranda')} />
        </div>
        <div className="isi">
          <div className="judul"><h1>Kinta mau diapain?</h1><p>11 kg, bulu dobel. <button>Ganti anabul</button></p></div>
          <div className="opsi" role="radiogroup" aria-label="Perawatan">
            {PAKET.map((x) => (
              <button key={x.id} role="radio" aria-checked={x.id === paket} onClick={() => setPaket(x.id)}>
                {x.id === paket && <motion.i className="bingkai" layoutId="bingkai-paket" transition={PEGAS} />}
                <span className="teks"><strong>{x.nama}</strong><span>{x.isi}</span></span><b>{rupiah(x.harga)}</b>
              </button>
            ))}
          </div>
          <Kenapa tanya="Kok nggak ada cukur?" sumber="buku dermatologi Univ. Minnesota" url="https://open.lib.umn.edu/animaldermatology2/chapter/canine-post-clipping-alopecia/">
            Bulu Kinta tebal dan dua lapis. Anjing berbulu tebal kadang lama numbuhnya habis dicukur, ada yang sampai 1–2 tahun. Jadi kami angkat bulu rontoknya aja.
          </Kenapa>
          <div className="hari" role="radiogroup" aria-label="Tanggal di bulan Januari">
            {HARI.map(([n, t]) => (
              <button key={t} role="radio" aria-checked={t === hari} onClick={() => setHari(t)}>
                {n}<b>{t === hari && <motion.i layoutId="tag-hari" transition={PEGAS} />}<span>{t}</span></b>
              </button>
            ))}
          </div>
          <div className="jam" role="radiogroup" aria-label="Jam">
            {JAM.map(([j, ada]) => (
              <button key={j} role="radio" aria-checked={j === jam} disabled={!ada} onClick={() => setJam(j)}>{j}{!ada && <small>penuh</small>}</button>
            ))}
          </div>
        </div>
      </div>
      <BarBayar total={p.harga} ket={`${hari} Januari, jam ${jam}`} label="Booking" />
    </>
  )
}

// ---------- Penitipan ----------
const PENUH = [14, 15]
const GESER = 4 // 1 Januari 2027 jatuh hari Jumat

export function Penitipan({ buka }: Props) {
  const [masuk, setMasuk] = useState(19)
  const [pulang, setPulang] = useState<number | null>(23)
  const [kamar, setKamar] = useState('jendela')
  const k = KAMAR.find((x) => x.id === kamar)!
  const malam = pulang ? pulang - masuk : 0

  const pilih = (t: number) => {
    // Hari pulang boleh jatuh di tanggal penuh, malamnya tidak.
    const lewatPenuh = PENUH.some((d) => d >= masuk && d < t)
    if (pulang || t <= masuk || lewatPenuh) { setMasuk(t); setPulang(null) } else setPulang(t)
  }

  return (
    <>
      <div className="gulung ada-bar">
        <div className="isi">
          <div className="judul sebaris"><Balik ke={() => buka('beranda')} /><h1>Oyen nginep kapan?</h1></div>
          <div className="kalender">
            <div className="grid-hari nama" aria-hidden="true">{['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((n) => <span key={n}>{n}</span>)}</div>
            <div className="grid-hari">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((t) => {
                const ujung = t === masuk ? 'masuk' : t === pulang ? 'pulang' : ''
                const dalam = pulang !== null && t >= masuk && t <= pulang
                const penuh = PENUH.includes(t)
                return (
                  <button key={t} style={t === 1 ? { gridColumnStart: GESER + 1 } : undefined} disabled={t <= 9 || penuh} onClick={() => pilih(t)}
                    className={[dalam && 'dalam', ujung, penuh && 'penuh'].filter(Boolean).join(' ')}
                    aria-label={`${t} Januari${penuh ? ', penuh' : ''}${ujung ? ', ' + ujung : ''}`}>
                    {dalam && <motion.i className="tali" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.16, delay: (t - masuk) * 0.05 }} />}
                    {ujung && <motion.i className="liontin" initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} />}
                    <span>{t}</span>
                  </button>
                )
              })}
            </div>
            <p className="legenda"><strong>Januari 2027.</strong> Yang dicoret udah penuh.</p>
          </div>

          <h2>Mau kamar yang mana?</h2>
          <div className="opsi berfoto" role="radiogroup" aria-label="Kamar">
            {KAMAR.map((x) => (
              <button key={x.id} role="radio" aria-checked={x.id === kamar} onClick={() => setKamar(x.id)}>
                {x.id === kamar && <motion.i className="bingkai" layoutId="bingkai-kamar" transition={PEGAS} />}
                <img src={`/hewan/${x.foto}.jpg`} alt="" style={{ objectPosition: x.posisi }} />
                <span className="teks"><strong>{x.nama}</strong><span>{x.isi}</span><span>{rupiah(x.harga)} semalam, sisa {x.sisa}</span></span>
              </button>
            ))}
          </div>
          <p className="beres"><Check size={18} strokeWidth={3} aria-hidden /> Vaksin Oyen lengkap, boleh nginep.</p>
          <Kenapa tanya="Tempat ngumpet buat apa?" sumber="jurnal PLoS ONE" url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6791553/">
            Biar Oyen cepat tenang di tempat baru. Di penelitian pada 23 kucing shelter di Belanda, yang punya kotak ngumpet stresnya reda sekitar seminggu lebih cepat.
          </Kenapa>
        </div>
      </div>
      <BarBayar total={malam * k.harga} ket={malam ? `${malam} malam, ${masuk}–${pulang} Januari` : 'Pulangnya tanggal berapa?'} label="Booking" mati={!malam} />
    </>
  )
}

// ---------- Kabar ----------
export function Kabar() {
  return (
    <div className="gulung">
      <div className="kabar-foto">
        <motion.img src="/hewan/oyen-tidur.jpg" alt="Oyen tidur di kursi abu-abu, sebelahan sama bantal kuning" initial={{ scale: 1.06 }} animate={{ scale: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }} />
      </div>
      <div className="isi kabar">
        <h1>Lagi tidur siang.</h1>
        <p className="dari">“Habis main tali langsung rebahan. Kursi ini udah jadi wilayah dia.” <span>Raka, jam 13.10</span></p>

        <ul className="cek" aria-label="Catatan hari ini">
          <li><b>Habis</b>Sarapan</li><li><b>Normal</b>Pup, pipis</li><li><b>4,8 kg</b>Sama kayak kemarin</li>
        </ul>

        <ol className="jejak">
          <li><time>10.15</time><div><strong>Main tali 20 menit</strong><span>Kejar-kejaran, terus minta digaruk.</span></div></li>
          <li><time>07.30</time><div><strong>Sarapan ikan, ludes</strong><span>Udah dicek, nggak ada daging sapinya.</span></div></li>
        </ol>
        <button className="tombol garis"><MessageCircle size={20} aria-hidden /> Chat Raka</button>
      </div>
    </div>
  )
}

// ---------- Petugas ----------
const GESERAN = 262

export function Tugas() {
  const [mulai, setMulai] = useState(false)
  const x = useMotionValue(0)
  const pudar = useTransform(x, [0, GESERAN * 0.6], [1, 0])
  const jalankan = () => { animate(x, GESERAN, { ...PEGAS, onComplete: () => setMulai(true) }) }
  return (
    <div className="gulung petugas">
      <header>
        <h1>Tinggal 3 lagi, Raka.</h1>
        <ol aria-label="2 dari 5 tugas selesai">{[1, 1, 0, 0, 0].map((s, i) => <li key={i} className={s ? 'sudah' : ''} />)}</ol>
      </header>

      <article className="tugas-kini">
        <img src="/hewan/milo.jpg" alt="Milo, anjing dachshund cokelat" />
        <div className="dalam-tugas">
          <div className="tugas-atas"><h2>Milo</h2><time>13.30</time></div>
          <p>Mandi dan potong kuku, sekitar 90 menit</p>
          <p className="awas"><TriangleAlert size={21} aria-hidden /><span><strong>Suka gigit kalau kakinya dipegang.</strong> Potong kukunya berdua, ya.</span></p>
          <dl><div><dt>Berat</dt><dd>6 kg</dd></div><div><dt>Kulit sensitif</dt><dd>Sampo tanpa pewangi</dd></div></dl>
          {mulai ? (
            <motion.p className="jalan" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><Check size={20} strokeWidth={3} aria-hidden /> Mulai 13.24. Foto dulu kondisinya, ya.</motion.p>
          ) : (
            <div className="geser">
              <motion.span style={{ opacity: pudar }}>Geser kalau Milo udah datang</motion.span>
              <motion.button aria-label="Mulai tugas Milo" style={{ x }} drag="x" dragConstraints={{ left: 0, right: GESERAN }} dragElastic={0.04} dragMomentum={false}
                onDragEnd={() => (x.get() > GESERAN * 0.7 ? jalankan() : animate(x, 0, PEGAS))}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jalankan() } }}>
                <ChevronRight size={28} strokeWidth={3} aria-hidden />
              </motion.button>
            </div>
          )}
        </div>
      </article>

      <section className="isi">
        {([['15.00', 'bubu', 'Bubu', 'Makan sore di Standar 1'], ['16.30', 'oyen', 'Oyen', 'Timbang sama foto']] as const).map(([j, f, n, t]) => (
          <button className="baris" key={n}>
            <time>{j}</time><Muka nama={f} />
            <span className="teks"><strong>{n}</strong><span>{t}</span></span><ChevronRight size={20} aria-hidden />
          </button>
        ))}
        <Kenapa tanya="Ada anjing yang baru dikasih obat kutu?" sumber="data 286 kasus di London" url="https://pmc.ncbi.nlm.nih.gov/articles/PMC10822630/">
          Jauhin dulu dari Bubu dan Oyen. Sebagian obat kutu anjing isinya permethrin, dan itu racun buat kucing. Jangan pernah dipakai ke kucing.
        </Kenapa>
      </section>
    </div>
  )
}
