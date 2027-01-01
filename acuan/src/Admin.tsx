import { motion } from 'framer-motion'
import { CalendarDays, ClipboardList, PawPrint, Plus, Settings, Users, Wallet } from 'lucide-react'
import { Muka, type Nama } from './Foto'

const HARI = ['Kam 7', 'Jum 8', 'Sab 9', 'Min 10', 'Sen 11', 'Sel 12', 'Rab 13', 'Kam 14', 'Jum 15', 'Sab 16']
type Inap = { kamar: number; dari: number; malam: number; nama: string; foto: Nama; gaya: 'inap' | 'tunggu' | 'datang' }

// dari = indeks kolom hari
const INAP: Inap[] = [
  { kamar: 0, dari: 0, malam: 4, nama: 'Cimol', foto: 'cimol', gaya: 'inap' },
  { kamar: 0, dari: 6, malam: 3, nama: 'Tahu', foto: 'tahu', gaya: 'datang' },
  { kamar: 2, dari: 1, malam: 4, nama: 'Oyen', foto: 'oyen', gaya: 'inap' },
  { kamar: 2, dari: 6, malam: 3, nama: 'Kopi', foto: 'kopi', gaya: 'datang' },
  { kamar: 1, dari: 3, malam: 3, nama: 'Mochi', foto: 'mochi', gaya: 'tunggu' },
  { kamar: 1, dari: 7, malam: 2, nama: 'Jeruk', foto: 'jeruk', gaya: 'datang' },
  { kamar: 3, dari: 2, malam: 3, nama: 'Bubu', foto: 'bubu', gaya: 'inap' },
  { kamar: 4, dari: 0, malam: 6, nama: 'Bruno', foto: 'bruno', gaya: 'inap' },
  { kamar: 4, dari: 7, malam: 2, nama: 'Salju', foto: 'salju', gaya: 'datang' },
  { kamar: 5, dari: 4, malam: 5, nama: 'Gembul', foto: 'gembul', gaya: 'datang' },
]
const KAMAR = [['Jendela 1', 'Kucing'], ['Jendela 2', 'Kucing'], ['Jendela 3', 'Kucing'], ['Standar 1', 'Kucing'], ['Besar 1', 'Anjing'], ['Besar 2', 'Anjing']]
const GROOMING = [
  { petugas: 'Raka', isi: [['09.00', 1, 'Luna', 'Mandi', 1], ['13.30', 4, 'Milo', 'Mandi dan kuku', 0]] },
  { petugas: 'Tari', isi: [['10.00', 2, 'Boba', 'Potong bulu', 1], ['15.00', 5, 'Snowy', 'Mandi', 0]] },
] as const
const MENU = [['Hari ini', CalendarDays], ['Pesanan', ClipboardList], ['Anabul', PawPrint], ['Petugas', Users], ['Keuangan', Wallet], ['Pengaturan', Settings]] as const

export function Admin() {
  return (
    <div className="admin">
      <aside>
        <span className="logo">Pawtner</span>
        <nav>{MENU.map(([n, I], i) => <a key={n} href="#admin" aria-current={i === 0 ? 'page' : undefined}><I size={19} aria-hidden /> {n}</a>)}</nav>
        <p>Wulan<span>Admin</span></p>
      </aside>

      <main>
        <header><div><h1>Sabtu, 9 Januari</h1><p>4 anabul nginep, 4 mau dirapiin. Malam ini masih ada 2 kamar kosong.</p></div>
          <button className="tombol merah"><Plus size={20} aria-hidden /> Pesanan baru</button></header>

        <section>
          <div className="judul-baris"><h2>Kamar</h2><ul><li className="inap">Lagi nginep</li><li className="datang">Bakal datang</li><li className="tunggu">Belum bayar</li></ul></div>
          <div className="papan-kamar">
            <div className="kolom-hari"><span />{HARI.map((h, i) => <span key={h} className={i === 2 ? 'kini' : ''}>{h}</span>)}</div>
            {KAMAR.map(([n, j], r) => (
              <div className="baris-kamar" key={n}>
                <span className="nama-kamar"><strong>{n}</strong>{j}</span>
                <div className="lintasan">
                  {HARI.map((h, i) => <i key={h} className={i === 2 ? 'kini' : ''} />)}
                  {INAP.filter((x) => x.kamar === r).map((x, i) => (
                    <motion.button key={x.nama} className={'inap-bar ' + x.gaya} style={{ left: `${x.dari * 10 + 5}%`, width: `calc(${x.malam * 10}% - 4px)`, originX: 0 }}
                      initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ type: 'spring', stiffness: 210, damping: 26, delay: r * 0.04 + i * 0.08 }}>
                      <Muka nama={x.foto} />{x.nama}
                    </motion.button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2>Grooming</h2>
          <div className="papan-groom">
            <div className="kolom-jam"><span />{['09', '10', '11', '12', '13', '14', '15', '16', '17'].map((j) => <span key={j}>{j}.00</span>)}</div>
            {GROOMING.map((g, r) => (
              <div className="baris-groom" key={g.petugas}><strong>{g.petugas}</strong>
                <div>{g.isi.map(([jam, , nama, kerja, beres]) => {
                  const [a, b] = jam.split('.').map(Number)
                  const lebar = kerja === 'Potong bulu' ? 2 : kerja === 'Mandi' ? 1.25 : 1.5
                  return <button key={nama} className={beres ? 'usai' : ''} style={{ left: `${((a + b / 60 - 9) / 9) * 100}%`, width: `calc(${(lebar / 9) * 100}% - 6px)` }}><strong>{nama}</strong>{kerja}</button>
                })}{r === 0 && <i className="jarum" style={{ left: `${((13.4 - 9) / 9) * 100}%` }} />}</div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <aside className="tindak">
        <h2>Belum beres</h2>
        <ul>
          <li><strong>Mochi belum dibayar</strong><p>Jendela 2, 10–13 Jan. 11 menit lagi kamarnya lepas.</p><button>Ingetin pemiliknya</button></li>
          <li><strong>Foto vaksin Gembul buram</strong><p>Senin udah masuk, tanggal vaksinnya nggak kebaca.</p><button>Minta foto ulang</button></li>
          <li><strong>Kiko batal mandi</strong><p>Batalnya 30 jam sebelum jadwal, jadi uangnya balik penuh, Rp110.000.</p><button>Balikin uangnya</button></li>
          <li><strong>Kinta belum ada yang pegang</strong><p>Sabtu 16 Jan, jam 09.00. Mandi dan potong kuku.</p><button>Pilih petugas</button></li>
        </ul>
      </aside>
    </div>
  )
}
