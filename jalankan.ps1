# Membuka preview Ratih Animation Video 01 (Act 1-5) di browser default. Tidak butuh internet / instalasi.
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Start-Process (Join-Path $dir 'index.html')
