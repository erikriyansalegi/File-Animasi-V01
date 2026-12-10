# Panduan render 4K + musik latar (Ratih Animation Video 01)

Folder kerja: `D:\YOUTUBE\RATIH ANIMATION\Video 01\File Animasi`
Salin SEMUA isi folder ini ke sana dan timpa `index.html` lama (ada perbaikan agar resolusi 4K tidak dipotong).

## A. Persiapan (sekali saja)
1. Pasang Node.js LTS (nodejs.org) dan ffmpeg. Di PowerShell: `winget install Gyan.FFmpeg` lalu tutup dan buka lagi VS Code.
2. Pastikan Google Chrome atau Edge terpasang (dipakai untuk menggambar 3D dengan GPU).
3. Di VS Code: File > Open Folder > pilih `File Animasi`. Buka terminal: menu Terminal > New Terminal (PowerShell).
4. Cek: `node -v` dan `ffmpeg -version` harus keluar versinya.
5. Sekali saja, izinkan skrip: `Set-ExecutionPolicy -Scope Process Bypass`

## B. Render video (tanpa suara dulu)
```
.\render.ps1 -Dari 0 -Sampai 20 -Out tes_4k.mp4
```
Ini tes 20 detik. Lihat `tes_4k.mp4`, dan lihat baris `GPU:` di terminal. Kalau tertulis SwiftShader atau Microsoft Basic Render, GPU tidak terpakai dan render akan sangat lambat. Coba tambah `--show` pada `node render.mjs` (lihat opsi `node render.mjs --help`).

Render penuh (intro 3 dtk sampai outro, 561,7 dtk, sekitar 16.850 frame):
```
.\render.ps1 -Out Video01_4K.mp4
```
Disarankan per act supaya aman bila terputus (detik SRT):
- Act 1: `-Dari -3 -Sampai 150.5`
- Act 2: `-Dari 150.5 -Sampai 222.5`
- Act 3: `-Dari 222.5 -Sampai 341`
- Act 4: `-Dari 341 -Sampai 458`
- Act 5: `-Dari 458 -Sampai 558.68`
Contoh: `.\render.ps1 -Dari 458 -Sampai 558.68 -Out act5.mp4`. Gabungkan dengan ffmpeg concat atau di CapCut.

Perkiraan waktu: tergantung GPU, kira-kira 1 sampai 3 detik per frame di 4K, jadi 5 sampai 14 jam untuk seluruhnya. Ukur dulu dari tes 20 detik (terminal menampilkan sisa waktu).

### Supaya YouTube mendeteksi 4K
YouTube melabeli 4K bila file yang diupload berukuran 3840x2160 atau lebih. Ada dua jalan:
1. **4K asli** (default skrip): `.\render.ps1` (3840x2160, H.264, 30 fps). Paling tajam, paling lama.
2. **Lebih cepat:** render 1920x1080 lalu naikkan ke 4K:
   `.\render.ps1 -W 1920 -H 1080 -Out hd.mp4` lalu
   `ffmpeg -i hd.mp4 -vf scale=3840:2160:flags=lanczos -c:v libx264 -crf 15 -preset medium -pix_fmt yuv420p -c:a copy Video01_4K.mp4`
   YouTube tetap memberi opsi 4K, tapi detailnya hanya setara 1080p.
Setelah upload, opsi 4K baru muncul setelah YouTube selesai memproses (bisa berjam-jam). Pakai MP4 H.264 + audio AAC, jangan diubah lagi.

Subtitle tidak ikut di video (yang digambar hanya canvas 3D), sesuai peraturan: subtitle Anda pasang di CapCut.

## C. Musik latar dengan volume mengecil saat narator bicara
1. Buat musik di folder `cinematic_soundtrack` (lihat `PROMPT_COPILOT_MUSIK.md`), hasilnya WAV, misal `musik.wav`.
2. Mixdown otomatis (musik mengecil saat narasi, lalu naik lagi di jeda, plus intro dan outro 3 dtk):
```
.\mixdown.ps1 -Musik "D:\YOUTUBE\RATIH ANIMATION\cinematic_soundtrack\musik.wav"
```
Hasilnya `mix_final.wav`. Atur bila perlu: `-MusikDb -16` (lebih pelan), `-Rasio 10` (ducking lebih kuat).
3. Render video dengan suara: setelah `mix_final.wav` ada di folder, `render.ps1` otomatis memakainya. Atau gabung belakangan:
`ffmpeg -i Video01_4K.mp4 -i mix_final.wav -c:v copy -c:a aac -b:a 320k -map 0:v -map 1:a -shortest final.mp4`
Catatan: kalau render per act, audio otomatis dipotong sesuai rentang -Dari/-Sampai.

## D. Menurunkan beban bila lambat
`node render.mjs --q med` (kualitas Sedang) atau `--q low`. Untuk uji cepat pakai resolusi kecil: `-W 1280 -H 720`.
