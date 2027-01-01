import { useQuery } from '@tanstack/react-query'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { supabase } from '@/lib/supabase'

const LEBAR = 1200

export type Bucket = 'hewan' | 'vaksin' | 'kabar'
/** Kecilkan, simpan ulang sebagai JPEG (lokasi GPS di foto ikut hilang), lalu unggah. Mengembalikan path-nya. Foldernya id akun, kecuali disebut. */
export async function unggahFoto(bucket: Bucket, foto: { uri: string; width: number }, nama: string, folder?: string) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('belum masuk')
  const konteks = ImageManipulator.manipulate(foto.uri)
  if (foto.width > LEBAR) konteks.resize({ width: LEBAR })
  const { base64 } = await (await konteks.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true })
  const isi = Uint8Array.from(atob(base64 ?? ''), (c) => c.charCodeAt(0))
  const path = `${folder ?? session.user.id}/${nama}-${Date.now()}.jpg`
  const { error } = await supabase.storage.from(bucket).upload(path, isi.buffer, { contentType: 'image/jpeg' })
  if (error) throw error
  return path
}

/** Tautan sementara ke foto, berlaku 1 jam. */
export function useUrlFoto(path: string | null, bucket: Bucket = 'hewan') {
  return useQuery({
    queryKey: ['foto', bucket, path], enabled: path !== null, staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path!, 3600)
      if (error) throw error
      return data.signedUrl
    },
  }).data
}
