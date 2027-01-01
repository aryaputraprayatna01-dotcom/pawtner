import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { AppState, Platform } from 'react-native'
import { adaSesiTersimpan, supabase } from '@/lib/supabase'

/** putus: sudah pernah masuk, tapi tokennya basi dan server belum terjangkau. Bukan berarti keluar. */
type Nilai = { sesi: Session | null; memuat: boolean; putus: boolean }
const AWAL: Nilai = { sesi: null, memuat: true, putus: false }
const Konteks = createContext<Nilai>(AWAL)
export const useSesi = () => use(Konteks)

export function PenyediaSesi({ children }: { children: ReactNode }) {
  const [nilai, setNilai] = useState(AWAL)
  const kueri = useQueryClient()

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((peristiwa, sesi) => {
      // Data pemilik akun sebelumnya tidak boleh terlihat oleh yang masuk berikutnya.
      if (peristiwa === 'SIGNED_OUT') kueri.clear()
      setNilai({ sesi, memuat: false, putus: sesi === null && adaSesiTersimpan() })
    })
    // Memperbarui token tanpa internet bisa 25 detik. Layar pembuka jangan ditahan selama itu.
    const jam = setTimeout(() => setNilai((n) => (n.memuat && adaSesiTersimpan() ? { sesi: null, memuat: false, putus: true } : n)), 5000)
    return () => { clearTimeout(jam); data.subscription.unsubscribe() }
  }, [kueri])

  // Di HP, token cuma diperbarui selama aplikasinya terbuka (anjuran Supabase).
  useEffect(() => {
    if (Platform.OS === 'web') return
    const langganan = AppState.addEventListener('change', (s) => { void (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()) })
    return () => langganan.remove()
  }, [])

  return <Konteks value={nilai}>{children}</Konteks>
}
