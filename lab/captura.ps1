# Captura de pantalla REAL de una ventana de consola de Windows (conhost) que ejecuta los comandos de una evidencia.
#  -Local  : comandos de PowerShell en el anfitrion (se muestra "PS ruta> comando" y su salida)
#  -Ports  : puertos SSH de las VM donde se ejecuta -Script como root (equivale a ssh -p PUERTO usuario@127.0.0.1 + su -)
# Uso: powershell -File lab\captura.ps1 -Titulo "..." -Out evidencias\capturas\x.png [-Ports 2222,2223] [-Script lab\cap\x.sh] [-Local 'cmd1','cmd2'] [-Cols 120] [-Lines 50]
param(
  [string]$Titulo, [string]$Out, [int[]]$Ports = @(), [string]$Script = "", [string[]]$Local = @(),
  [int]$Cols = 120, [int]$Lines = 50
)
$ErrorActionPreference = "Stop"
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Drawing;
public class Cap {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  // Captura la ventana y la recorta justo debajo de la ultima fila usada (rows = filas con texto, lines = filas de la ventana)
  public static Bitmap Grab(IntPtr h, int rows, int lines) {
    RECT r; GetWindowRect(h, out r);
    var full = new Bitmap(r.R - r.L, r.B - r.T);
    using (var g = Graphics.FromImage(full)) { var dc = g.GetHdc(); PrintWindow(h, dc, 2); g.ReleaseHdc(dc); }
    RECT c; GetClientRect(h, out c); POINT p = new POINT(); ClientToScreen(h, ref p);
    int top = p.Y - r.T; double cell = (double)c.B / lines;
    int hgt = Math.Min(full.Height, top + (int)Math.Ceiling((rows + 0.3) * cell) + 2);
    if (rows >= lines) return full;
    var crop = full.Clone(new Rectangle(0, 0, full.Width, hgt), full.PixelFormat); full.Dispose();
    return crop;
  }
}
"@ -ReferencedAssemblies System.Drawing
[Cap]::SetProcessDPIAware() | Out-Null

$root   = Split-Path $PSScriptRoot -Parent
$tmp    = Join-Path $env:TEMP ("kitcap_" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory $tmp | Out-Null
$marker = Join-Path $tmp "listo"
$key    = Join-Path $env:USERPROFILE ".ssh\kit_lab"
$titulo = "Windows PowerShell - $Titulo"

$pre = @'
export LC_ALL=C.UTF-8; run(){ printf 'root@%s:~# %s\n' "$(hostname)" "$*"; eval "$@" 2>&1; echo; }
'@
if ($Script) { [IO.File]::WriteAllText("$tmp\s.sh", ($pre + "`n" + [IO.File]::ReadAllText((Resolve-Path $Script))).Replace("`r`n", "`n")) }

$L = New-Object System.Collections.Generic.List[string]
$L.Add("`$Host.UI.RawUI.WindowTitle = '$($titulo.Replace("'","''"))'")
$L.Add(@'
Add-Type @"
using System; using System.Runtime.InteropServices;
public class F {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct CFI { public uint cb; public uint n; public short w; public short h; public int fam; public int wt; [MarshalAs(UnmanagedType.ByValTStr, SizeConst=32)] public string face; }
  [DllImport("kernel32.dll", SetLastError=true)] public static extern IntPtr GetStdHandle(int n);
  [DllImport("kernel32.dll", SetLastError=true, CharSet=CharSet.Unicode)] public static extern bool SetCurrentConsoleFontEx(IntPtr h, bool max, ref CFI f);
  public static void Set(short size) { var f = new CFI(); f.cb = (uint)Marshal.SizeOf(f); f.h = size; f.w = 0; f.fam = 54; f.wt = 400; f.face = "Consolas"; SetCurrentConsoleFontEx(GetStdHandle(-11), false, ref f); }
}
"@
[F]::Set(13)
'@)
$L.Add("mode con: cols=$Cols lines=$Lines | Out-Null")
$L.Add("Set-Location '$root'")
$L.Add("Clear-Host")
$L.Add("function P(`$c){ Write-Host ('PS ' + (Get-Location).Path + '> ') -NoNewline; Write-Host `$c -ForegroundColor Yellow }")
foreach ($c in $Local) {
  $esc = $c.Replace("'", "''")
  $L.Add("P '$esc'")
  $L.Add("Invoke-Expression '$esc' | Out-Host")
  $L.Add("Write-Host ''")
}
foreach ($port in $Ports) {
  $L.Add("P 'ssh -p $port danny@127.0.0.1    # luego: sudo -i'")
  $L.Add("cmd /c `"ssh -i $key -p $port -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL -o LogLevel=ERROR danny@127.0.0.1 sudo bash -s < $tmp\s.sh`"")
}
$L.Add("Write-Host ('PS ' + (Get-Location).Path + '> ') -NoNewline")
$L.Add("Set-Content -Path '$marker' -Value ('' + (`$Host.UI.RawUI.CursorPosition.Y - `$Host.UI.RawUI.WindowPosition.Y) + ' ' + `$Host.UI.RawUI.WindowSize.Height)")
$L.Add("Start-Sleep 300")
[IO.File]::WriteAllText("$tmp\r.ps1", ($L -join "`r`n"), (New-Object Text.UTF8Encoding $true))

$p = Start-Process conhost.exe -ArgumentList "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$tmp\r.ps1`"" -PassThru
try {
  for ($i = 0; $i -lt 360 -and -not ((Test-Path $marker) -and (Get-Content $marker -ErrorAction SilentlyContinue)); $i++) { Start-Sleep -Milliseconds 500 }
  if (-not (Test-Path $marker)) { throw "Tiempo agotado esperando la ejecucion" }
  Start-Sleep -Milliseconds 1200
  $h = [IntPtr]::Zero
  for ($i = 0; $i -lt 20 -and $h -eq [IntPtr]::Zero; $i++) {
    $w = Get-Process | Where-Object { $_.MainWindowTitle -eq $titulo } | Select-Object -First 1
    if ($w) { $h = $w.MainWindowHandle } else { Start-Sleep -Milliseconds 300 }
  }
  if ($h -eq [IntPtr]::Zero) { throw "No se encontro la ventana" }
  $m = (Get-Content $marker | Select-Object -First 1).Split(' ')
  $rows = [int]$m[0] + 1; $win = [int]$m[1]
  if ($win -lt $Lines) { Write-Warning "La ventana solo muestra $win de $Lines filas" }
  $bmp = [Cap]::Grab($h, $rows, $win)
  $dest = Join-Path $root $Out
  New-Item -ItemType Directory -Force (Split-Path $dest -Parent) | Out-Null
  $bmp.Save($dest, [Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  "OK $Out"
} finally {
  $leaf = Split-Path $tmp -Leaf
  Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*$leaf*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 300
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
