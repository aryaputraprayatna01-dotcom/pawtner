import { focusManager, QueryClient } from '@tanstack/react-query'
import { AppState } from 'react-native'

export const kueri = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

/** Aplikasi dibuka lagi dari latar belakang: data yang tampil dimuat ulang. */
export const aturFokus = () => focusManager.setEventListener((ubah) => {
  const langganan = AppState.addEventListener('change', (s) => ubah(s === 'active'))
  return () => langganan.remove()
})
