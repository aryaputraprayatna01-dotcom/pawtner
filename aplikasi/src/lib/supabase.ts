import 'expo-sqlite/localStorage/install'
import { createClient } from '@supabase/supabase-js'
import { ambilBerbatas } from './ambil'

// Cuma alamat dan publishable key. Kunci rahasia tidak pernah masuk ke aplikasi.
const alamat = process.env.EXPO_PUBLIC_SUPABASE_URL
const kunci = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if (!alamat || !kunci) throw new Error('Isi aplikasi/.env dulu. Contohnya ada di .env.example.')

// Terikat ke proyeknya: sesi dari proyek lain bakal ditolak server dan bikin aplikasi macet.
const SESI = `pawtner-sesi-${new URL(alamat).hostname}`
/** Ada sesi di HP ini, walau tokennya sudah basi dan belum bisa diperbarui. */
export const adaSesiTersimpan = () => localStorage.getItem(SESI) !== null

export const supabase = createClient(alamat, kunci, {
  global: { fetch: ambilBerbatas },
  auth: { storage: localStorage, storageKey: SESI, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
})
