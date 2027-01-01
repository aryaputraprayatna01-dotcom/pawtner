// Bangun versi web dan unggah ke Vercel. Jalankan: node skrip/web.mjs
// Memakai server di aplikasi/.env. --saja-bangun: tidak diunggah.
import { execSync } from 'node:child_process'
import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = fileURLToPath(new URL('../aplikasi/', import.meta.url)), dist = join(app, 'dist')
const jalan = (perintah, cwd) => execSync(perintah, { cwd, stdio: 'inherit' })
if (!process.argv.includes('--saja-unggah')) {
  jalan('npx expo export --platform web --output-dir dist', app)
  rmSync(join(dist, 'hp.html'), { force: true }) // alat uji di laptop
  // Vercel membuang semua folder bernama node_modules, padahal hurufnya ada di sana.
  renameSync(join(dist, 'assets/node_modules'), join(dist, 'assets/paket'))
  for (const f of readdirSync(dist, { recursive: true }).filter((f) => /\.(js|html|css|json)$/.test(f))) {
    const p = join(dist, f), isi = readFileSync(p, 'utf8')
    if (isi.includes('assets/node_modules')) writeFileSync(p, isi.replaceAll('assets/node_modules', 'assets/paket'))
  }
}
// Semua alamat dijawab aplikasi yang sama, supaya muat ulang di halaman mana pun tetap jalan.
writeFileSync(join(dist, 'vercel.json'), JSON.stringify({ rewrites: [{ source: '/(.*)', destination: '/index.html' }] }))
if (!process.argv.includes('--saja-bangun')) jalan('npx -y vercel@latest deploy --prod --yes --name pawtner --scope arya-9a2a', dist)
