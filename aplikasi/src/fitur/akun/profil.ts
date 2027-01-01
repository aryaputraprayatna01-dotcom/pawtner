import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useSesi } from './sesi'

export function useProfil() {
  const id = useSesi().sesi?.user.id
  return useQuery({
    queryKey: ['profil'], enabled: id !== undefined,
    queryFn: async () => {
      const { data, error } = await supabase.from('profil').select('nama, telepon, peran').eq('id', id!).single()
      if (error) throw error
      return data as { nama: string; telepon: string | null; peran: 'pelanggan' | 'petugas' | 'admin' }
    },
  })
}
