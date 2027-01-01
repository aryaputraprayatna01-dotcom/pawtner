import 'expo-sqlite/localStorage/install'
import { createClient } from '@supabase/supabase-js'

// Cuma alamat dan publishable key. Kunci rahasia tidak pernah masuk ke aplikasi.
const alamat = process.env.EXPO_PUBLIC_SUPABASE_URL
const kunci = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if (!alamat || !kunci) throw new Error('Isi aplikasi/.env dulu. Contohnya ada di .env.example.')

export const supabase = createClient(alamat, kunci, {
  auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
})
