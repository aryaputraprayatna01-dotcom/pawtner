import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { AppState, Platform } from 'react-native'
import { supabase } from '@/lib/supabase'

type Nilai = { sesi: Session | null; memuat: boolean }
const Konteks = createContext<Nilai>({ sesi: null, memuat: true })
export const useSesi = () => use(Konteks)

export function PenyediaSesi({ children }: { children: ReactNode }) {
  const [nilai, setNilai] = useState<Nilai>({ sesi: null, memuat: true })
  const kueri = useQueryClient()

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((peristiwa, sesi) => {
      // Data pemilik akun sebelumnya tidak boleh terlihat oleh yang masuk berikutnya.
      if (peristiwa === 'SIGNED_OUT') kueri.clear()
      setNilai({ sesi, memuat: false })
    })
    return () => data.subscription.unsubscribe()
  }, [kueri])

  // Di HP, token cuma diperbarui selama aplikasinya terbuka (anjuran Supabase).
  useEffect(() => {
    if (Platform.OS === 'web') return
    const langganan = AppState.addEventListener('change', (s) => { void (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()) })
    return () => langganan.remove()
  }, [])

  return <Konteks value={nilai}>{children}</Konteks>
}
