# Mixdown audio: narasi + musik latar dengan DUCKING otomatis (musik mengecil saat narator bicara).
# Pemakaian:  .\mixdown.ps1 -Musik "D:\YOUTUBE\RATIH ANIMATION\cinematic_soundtrack\musik.wav"
param([Parameter(Mandatory=$true)][string]$Musik, [string]$Narasi = "$PSScriptRoot\Narasi.wav", [string]$Out = "$PSScriptRoot\mix_final.wav",
      [double]$Intro = 3, [double]$Outro = 3, [double]$MusikDb = -14, [double]$Rasio = 8)
$dur = [double](& ffprobe -v error -show_entries format=duration -of csv=p=0 $Narasi)
$total = $Intro + $dur + $Outro; $ms = [int]($Intro * 1000)
$f = "[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[nar][key];" +
     "[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${MusikDb}dB[mus];" +
     "[mus][key]sidechaincompress=threshold=0.02:ratio=${Rasio}:attack=25:release=600:makeup=1[duck];" +
     "[nar]adelay=${ms}|${ms}[narD];" +
     "[duck][narD]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95,afade=t=in:d=1.5,afade=t=out:st=$($total-3):d=3[a]"
& ffmpeg -y -i $Narasi -stream_loop -1 -i $Musik -filter_complex $f -map "[a]" -t $total -ar 48000 -c:a pcm_s16le $Out
Write-Host "Selesai: $Out"
