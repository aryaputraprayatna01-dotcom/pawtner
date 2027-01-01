import { daftar } from '@/fitur/akun/aksi'
import { FormDaftar } from '@/fitur/akun/FormDaftar'
import { Halaman } from '@/ui/Halaman'

export default function Daftar() {
  return <Halaman judul="Kenalan dulu, yuk" balik><FormDaftar label="Daftar" kirim={daftar} /></Halaman>
}
