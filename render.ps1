# Render 4K. Contoh:  .\render.ps1            (seluruh video)   |   .\render.ps1 -Dari 0 -Sampai 150 -Out act1.mp4
param([double]$Dari = -3, [double]$Sampai = 558.68, [string]$Out = "Video01_4K.mp4", [string]$W = "3840", [string]$H = "2160", [string]$Audio = "$PSScriptRoot\mix_final.wav")
Set-Location $PSScriptRoot
if (-not (Test-Path node_modules)) { npm install }
$ar = @("render.mjs","--w",$W,"--h",$H,"--from",$Dari,"--to",$Sampai,"--out",$Out)
if (Test-Path $Audio) { $ar += @("--audio",$Audio) } else { Write-Host "mix_final.wav belum ada: video dirender tanpa suara." }
node @ar
