/** fetch dengan batas waktu. Tanpa ini, sinyal yang hilang pelan-pelan membuat tombol berputar terus. */
export const ambilBerbatas: typeof fetch = async (url, isi) => {
  const alamat = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
  const batas = new AbortController()
  const jam = setTimeout(() => batas.abort(), alamat.includes('/storage/') ? 60_000 : 20_000)
  try { return await fetch(url, { ...isi, signal: batas.signal }) } finally { clearTimeout(jam) }
}
