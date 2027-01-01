# Buka VS Code di kiri dan HP Pawtner di kanan. HP ikut berubah tiap file disimpan.
$proyek = $PSScriptRoot
$alamat = 'http://localhost:8081/hp.html'

function Test-Server { try { (Invoke-WebRequest $alamat -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch { $false } }
if (-not (Test-Server)) {
    # Belum ada proyek Supabase: pakai tiruannya di laptop ini. Akun contohnya ada di db-uji\contoh.json.
    if (-not (Test-Path (Join-Path $proyek 'aplikasi\.env'))) {
        $env:EXPO_PUBLIC_SUPABASE_URL = 'http://localhost:54321'
        $env:EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'uji-lokal'
        if (-not (Get-NetTCPConnection -LocalPort 54321 -State Listen -ErrorAction SilentlyContinue)) {
            Start-Process cmd.exe -ArgumentList '/c node server.ts' -WorkingDirectory (Join-Path $proyek 'db-uji') -WindowStyle Minimized
        }
    }
    Start-Process cmd.exe -ArgumentList '/c npx expo start --port 8081' -WorkingDirectory (Join-Path $proyek 'aplikasi') -WindowStyle Minimized
    for ($i = 0; $i -lt 120 -and -not (Test-Server); $i++) { Start-Sleep -Milliseconds 500 }
    if (-not (Test-Server)) { Write-Error 'Server tidak nyala. Jalankan "npm install" dulu di folder aplikasi.'; exit 1 }
}

$browser = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { Write-Error 'Chrome atau Edge tidak ketemu.'; exit 1 }

Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Jendela {
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr atas, int x, int y, int w, int t, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
}
'@
$layar = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$lebarHp = [int]($layar.Height * 0.47) + 24
$kiriHp = $layar.Right - $lebarHp

function Wait-Jendela($proses, $judul, $coba = 40) {
    for ($i = 0; $i -lt $coba; $i++) {
        $p = Get-Process $proses -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like $judul } | Select-Object -First 1
        if ($p) { return $p.MainWindowHandle }
        Start-Sleep -Milliseconds 400
    }
}

# Profil terpisah, supaya Chrome yang biasa dipakai tidak ikut tersentuh.
$profil = Join-Path $env:TEMP 'pawtner-aplikasi'
$namaBrowser = [IO.Path]::GetFileNameWithoutExtension($browser)
$hp = Wait-Jendela $namaBrowser 'Pawtner Aplikasi' 1
if (-not $hp) { Start-Process $browser -ArgumentList "--app=$alamat", "--user-data-dir=`"$profil`"", '--no-first-run', '--no-default-browser-check' }
if (Get-Command code -ErrorAction SilentlyContinue) {
    & code -n $proyek (Join-Path $proyek 'aplikasi\src\app\_layout.tsx')
    $vs = Wait-Jendela 'Code' '*pawtner*'
    if ($vs) { [void][Jendela]::ShowWindow($vs, 9); [void][Jendela]::SetWindowPos($vs, [IntPtr]::Zero, $layar.Left, $layar.Top, $layar.Width - $lebarHp, $layar.Height, 0x40) }
}
if (-not $hp) { $hp = Wait-Jendela $namaBrowser 'Pawtner Aplikasi' }
if (-not $hp) { Write-Error 'Jendela HP tidak ketemu.'; exit 1 }
[void][Jendela]::ShowWindow($hp, 9)
[void][Jendela]::SetWindowPos($hp, [IntPtr]::Zero, $kiriHp, $layar.Top, $lebarHp, $layar.Height, 0x40)
# -1 = selalu di atas jendela lain. 0x13 = posisi dan ukuran tidak diubah.
$diAtas = New-Object IntPtr -ArgumentList (-1)
[void][Jendela]::SetWindowPos($hp, $diAtas, 0, 0, 0, 0, 0x13)
'HP Pawtner terbuka di kanan layar.'
