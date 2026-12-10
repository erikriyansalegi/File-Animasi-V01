# RATIH ANIMATION - Video 01, Act 1-5 (preview real-time Three.js)

Jalankan: dobel-klik `jalankan.bat` (atau buka `index.html` di Chrome/Edge). Tidak perlu internet.
Subtitle tampil di bawah layar (tombol **Sub** atau tombol S untuk mematikan; `?sub=0` untuk mati dari awal). Subtitle ini lapisan HTML, bukan bagian canvas.
Kualitas bawaan: **Tertinggi** (tekstur 2x + normal map, shadow 4096, anisotropy 16, geometri lebih halus, FXAA, ray-march lubang hitam 170 langkah). Jika berat pilih Sedang/Rendah.
Kontrol: ▶ putar, slider geser, tombol Intro/Act 1-5/Outro, pilih kualitas Rendah/Sedang/Tinggi, tombol **G** = debug collider & raycast kamera, Spasi = putar/jeda, panah kiri/kanan = +/-5 dtk.
Render ke MP4 dilakukan sendiri (tidak dibuat di sini). Untuk ukuran tetap: `index.html?q=high&w=1920&h=1080`. Fungsi deterministik: `app.still(detikSRT)` menggambar frame pada detik SRT tertentu (await).

## Isi
- Intro 3 dtk (suasana jalan) + narasi 9:15.68 + outro 3 dtk (tokoh utama berjalan kecapekan). Ubah di `sumber/src/story.js` (INTRO, OUTRO).
- Pembagian act (asumsi dari nomor cue SRT): Act 1 cue 1-59 (jalan, surga, kembali) | Act 2 cue 60-86 (terbang ke Cygnus X-1) | Act 3 cue 87-138 (menyelam, di dalam lubang hitam) | Act 4 cue 139-187 (inti singularitas) | Act 5 cue 188-229 (keluar, gang). Ubah di `ACTS` pada story.js.
- Karakter dari zip dipakai apa adanya: Tokoh_Utama (rambut orange v3, lip-sync dari Narasi.wav), NPC stickman putih (kerumunan: jalan siang 26, surga 85, jalan malam 14, outro 16, gang 3 jauh), gadis cilik (anak hampir ketabrak). Putaran badan hanya lewat parameter rig by/hy.
- Kekuatan tokoh utama dipakai: aura (kembali ke Bumi), terbang (lepas landas) dan aura emas 3D di dalam lubang hitam.
- Lubang hitam gaya Gargantua (ray-marching geodesik, disk akresi, lensa gravitasi). Interior: kompresi cahaya alam semesta jadi cincin, benang cahaya ilahi.

## Catatan jujur
- Dibuat dan dicek lewat still di Chromium software-rendering; belum diuji berjalan 30 fps penuh di GPU laptop Anda. Tanpa MSAA (diganti FXAA) agar tidak ada glitch blok hitam.
- NPC putih memakai zip apa adanya (tanpa baju/rambut), bukan "baju abu-abu" seperti di dokumen peraturan.
- SSAO dan DoF memakai pass sendiri berbasis depth-texture (BokehShader asli three.js), bukan SAOPass, karena billboard ber-alpha.
- Fisika: capsule collider vs kotak environment (modul sendiri, `phys.js`), bukan cannon-es/Rapier. Pose duduk/merosot di gang hanya didekati dengan parameter squash karena puppet tidak punya pose duduk.
- Gang diberi 3 NPC jauh (narasi menyebut sepi).
