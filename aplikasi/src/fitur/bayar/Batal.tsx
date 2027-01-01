import type { Pesanan } from '@/fitur/pesanan/data'
import { rupiah } from '@/lib/format'
import { pesanGalat } from '@/lib/galat'
import { Galat } from '@/ui/Isian'
import { Keadaan } from '@/ui/Keadaan'
import { Lembar } from '@/ui/Lembar'
import { Teks } from '@/ui/Teks'
import { Tombol } from '@/ui/Tombol'
import { useBatalkanLunas, useHitungRefund } from './data'

/** Batal setelah lunas. Uang yang balik ditulis dulu, dan angka itu juga yang dikirim sebagai tanda setuju. */
export function Batal({ pesanan: p, buka, tutup }: { pesanan: Pesanan; buka: boolean; tutup(): void }) {
  const refund = useHitungRefund(p.id, buka), batalkan = useBatalkanLunas()
  const r = refund.isError ? undefined : refund.data
  const selesai = () => { batalkan.reset(); tutup() }
  return (
    <Lembar buka={buka} tutup={selesai} judul="Batalin pesanan ini?">
      <Teks>Tempat {p.nama_hewan} dilepas, dan bisa diambil orang lain.</Teks>
      {!r ? <Keadaan kueri={refund} /> : <Teks jenis="tebal" aria-live="polite">{r.jumlah > 0 ? `Balik ${rupiah(r.jumlah)} (${r.persen}%)` : 'Uangnya nggak balik, soalnya jadwalnya udah mepet.'}</Teks>}
      <Galat teks={batalkan.isError ? pesanGalat(batalkan.error) : undefined} />
      <Tombol label="Ya, batalin" mati={!r || refund.isFetching} sibuk={batalkan.isPending} onPress={() => r && batalkan.mutate({ id: p.id, persen: r.persen }, { onSuccess: selesai })} />
      <Tombol label="Nggak jadi" jenis="garis" onPress={selesai} />
    </Lembar>
  )
}
