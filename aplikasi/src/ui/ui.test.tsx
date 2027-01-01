import { render, screen, userEvent } from '@testing-library/react-native'
import { Linking } from 'react-native'
import { Kenapa } from './Kenapa'
import { Opsi } from './Opsi'
import { Tombol } from './Tombol'

test('Tombol sibuk tidak bisa ditekan lagi', async () => {
  const tekan = jest.fn()
  await render(<Tombol label="Booking" onPress={tekan} sibuk />)
  await userEvent.setup().press(screen.getByRole('button', { name: 'Booking' }))
  expect(tekan).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Booking' })).toBeBusy()
})
test('Tombol biasa bisa ditekan', async () => {
  const tekan = jest.fn()
  await render(<Tombol label="Booking" onPress={tekan} />)
  await userEvent.setup().press(screen.getByRole('button', { name: 'Booking' }))
  expect(tekan).toHaveBeenCalledTimes(1)
})
test('Opsi adalah pilihan yang bisa dicentang', async () => {
  await render(<Opsi judul="Mandi" isi="Sampo" kanan="Rp110.000" dipilih onPress={jest.fn()} />)
  expect(screen.getByRole('radio', { name: /Mandi/ })).toBeChecked()
})
test('Kenapa menyembunyikan jawaban sampai dibuka, lalu membuka sumbernya', async () => {
  const buka = jest.spyOn(Linking, 'openURL').mockResolvedValue()
  const user = userEvent.setup()
  await render(<Kenapa tanya="Kok gitu?" jawab="Karena begini." sumber="WSAVA" url="https://contoh.id" />)
  expect(screen.queryByText(/Karena begini/)).toBeNull()
  await user.press(screen.getByRole('button', { name: 'Kok gitu?' }))
  expect(screen.getByRole('button', { name: 'Kok gitu?' })).toBeExpanded()
  expect(screen.getByText(/Karena begini/)).toBeOnTheScreen()
  await user.press(screen.getByRole('link', { name: 'Baca di WSAVA' }))
  expect(buka).toHaveBeenCalledWith('https://contoh.id')
})
