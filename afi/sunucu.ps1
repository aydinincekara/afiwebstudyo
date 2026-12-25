# Klasördeki siteyi yalnızca bu bilgisayara açan küçük sunucu. Dışarıdan bağlanılamaz.
param([switch]$TarayiciAcma, [int]$Kapi = 8140)
$ErrorActionPreference = 'Stop'
$kok = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\', '/')
$tur = @{
  '.html' = 'text/html; charset=utf-8'; '.htm' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
  '.txt' = 'text/plain; charset=utf-8'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'
  '.gif' = 'image/gif'; '.webp' = 'image/webp'; '.ico' = 'image/x-icon'; '.cur' = 'image/x-icon'; '.woff2' = 'font/woff2'; '.wasm' = 'application/wasm'
  '.mp3' = 'audio/mpeg'; '.wav' = 'audio/wav'; '.ogg' = 'audio/ogg'; '.mp4' = 'video/mp4'; '.webm' = 'video/webm'
}

# Boş bir kapı bul: ikinci bir site aynı anda açılabilsin.
$dinleyici = $null
for ($k = $Kapi; $k -lt $Kapi + 20; $k++) {
  $d = New-Object System.Net.HttpListener
  $d.Prefixes.Add("http://localhost:$k/")
  try { $d.Start(); $dinleyici = $d; break } catch { $d.Close() }
}
if ($null -eq $dinleyici) { Write-Host 'Boş kapı bulunamadı. Açık kalan siyah pencereleri kapatıp yeniden dene.'; Read-Host 'Kapatmak için Enter'; exit 0 }
$adres = "http://localhost:$k/"
Write-Host ''
Write-Host "  Site açık: $adres"
Write-Host '  Çalışırken bu pencereyi kapatma. Bitirince kapatabilirsin.'
Write-Host ''

if (-not $TarayiciAcma) {
  # Karta bağlanmak için Chrome ya da Edge gerekir; ikisi de yoksa varsayılan tarayıcı açılır.
  $acildi = $false
  foreach ($t in 'chrome', 'msedge') { if (-not $acildi) { try { Start-Process $t $adres; $acildi = $true } catch { } } }
  if (-not $acildi) { Start-Process $adres }
}

while ($dinleyici.IsListening) {
  $b = $dinleyici.GetContext()
  $y = $b.Response
  try {
    $yol = [Uri]::UnescapeDataString($b.Request.Url.AbsolutePath).TrimStart('/')
    $dosya = [IO.Path]::GetFullPath((Join-Path $kok $yol))
    if (Test-Path -LiteralPath $dosya -PathType Container) { $dosya = Join-Path $dosya 'index.html' }
    $icinde = $dosya.StartsWith($kok + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)
    if ($b.Request.HttpMethod -notin 'GET', 'HEAD') { $y.StatusCode = 405 }
    elseif (-not $icinde -or -not (Test-Path -LiteralPath $dosya -PathType Leaf)) { $y.StatusCode = 404 }
    else {
      $uzanti = [IO.Path]::GetExtension($dosya).ToLowerInvariant()
      $y.ContentType = if ($tur.ContainsKey($uzanti)) { $tur[$uzanti] } else { 'application/octet-stream' }
      $y.Headers.Add('Cache-Control', 'no-cache')
      $y.Headers.Add('X-Content-Type-Options', 'nosniff')
      $akis = [IO.File]::OpenRead($dosya)
      try { $y.ContentLength64 = $akis.Length; if ($b.Request.HttpMethod -eq 'GET') { $akis.CopyTo($y.OutputStream, 262144) } } finally { $akis.Dispose() }
    }
  } catch { try { $y.StatusCode = 500 } catch { } } # tarayıcı yarıda vazgeçti ya da adres bozuk: sıradaki isteğe geç
  finally { try { $y.Close() } catch { } }
}
