// Chrome tanpa jendela, buat menggambar ikon dan memotret layar. Dipakai gambar.mjs dan potret.mjs.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CALON = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome']

export async function bukaChrome() {
  const jalur = CALON.find((c) => existsSync(c))
  if (!jalur) throw new Error('Chrome atau Edge nggak ketemu')
  const rumah = mkdtempSync(join(tmpdir(), 'pawtner-'))
  const proses = spawn(jalur, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${rumah}`, '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const port = await new Promise((ok, gagal) => {
    let t = ''
    proses.stderr.on('data', (d) => { t += d; const m = t.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]) })
    proses.on('exit', () => gagal(new Error(`Chrome mati: ${t.slice(-300)}`)))
  })
  const [tab] = (await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json())).filter((t) => t.type === 'page')
  const ws = new WebSocket(tab.webSocketDebuggerUrl), tunggu = new Map()
  await new Promise((ok) => { ws.onopen = ok })
  let n = 0
  ws.onmessage = ({ data }) => { const m = JSON.parse(data), t = tunggu.get(m.id); if (t) { tunggu.delete(m.id); if (m.error) t[1](new Error(m.error.message)); else t[0](m.result) } }
  const suruh = (method, params = {}) => new Promise((ok, gagal) => { tunggu.set(++n, [ok, gagal]); ws.send(JSON.stringify({ id: n, method, params })) })
  const jalankan = async (expression) => {
    const r = await suruh('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  await suruh('Page.enable')
  return {
    jalankan,
    ukuran: (width, height, skala = 1, mobile = false) => suruh('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: skala, mobile }),
    buka: (url) => suruh('Page.navigate', { url }),
    async potret(berkas, { tembus = false } = {}) {
      await suruh('Emulation.setDefaultBackgroundColorOverride', tembus ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {})
      writeFileSync(berkas, Buffer.from((await suruh('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
    },
    async tutup() {
      const mati = new Promise((ok) => proses.once('exit', ok))
      await suruh('Browser.close').catch(() => {})
      await mati
      rmSync(rumah, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    },
  }
}
