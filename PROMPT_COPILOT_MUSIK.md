# Cara bicara ke Copilot untuk membuat musik

1. Buka folder musik sebagai workspace: File > Open Folder > `D:\YOUTUBE\RATIH ANIMATION\cinematic_soundtrack`.
2. Buka panel Chat (Ctrl+Alt+I). Ubah mode dari Ask ke **Agent** (menu di kiri kotak chat) supaya Copilot boleh membaca folder, membuat file, dan menjalankan perintah.
3. Tempel prompt di bawah. Beri izin saat ia minta menjalankan perintah, dan baca perintahnya dulu.
4. Kalau hasilnya kurang pas, revisi satu hal per pesan, misalnya: "tempo lebih cepat 6 BPM, bass lebih bouncy, kurangi marimba di bagian B".

## Prompt (tempel apa adanya)

Kamu produser musik di VS Code ini. Foldernya D:\YOUTUBE\RATIH ANIMATION\cinematic_soundtrack.

Langkah 1. Baca semua file di folder ini (termasuk README). Laporkan dalam 3 sampai 5 baris tool apa yang tersedia (misalnya Python, Node, Tone.js, FluidSynth, soundfont, ffmpeg). Jangan instal apa pun sebelum bertanya.

Langkah 2. Buat musik latar ORISINAL untuk video animasi YouTube remaja:
- Genre: comedy, lucu, ceria, playful pop yang cocok untuk remaja sekarang.
- Instrumen: ukulele petik, marimba, glockenspiel, handclap, bass yang membal (bouncy), drum ringan, sedikit siulan atau synth lucu. Tanpa vokal.
- Tempo 118 sampai 126 BPM, kunci mayor (C atau G).
- Durasi 9 menit 45 detik (585 detik), dengan struktur: intro 8 bar, bagian A dan B bergantian, break ringan, bridge, lalu outro. Dinamika dan aransemen bervariasi supaya tidak monoton.
- Jangan menyalin melodi lagu yang sudah ada.
- Sisakan ruang di frekuensi 1 sampai 4 kHz agar suara narator tetap jelas di atas musik.
- Mulai dan akhiri dengan bersih (fade tipis), dan jangan ada bunyi pecah (clipping).

Langkah 3. Ekspor WAV stereo 48 kHz 16-bit, puncak maksimal -3 dB, kekerasan sekitar -18 LUFS, nama file musik.wav di folder ini. Kalau mudah, simpan juga stem terpisah (drums, bass, melodi).

Langkah 4. JANGAN membuat ducking (volume turun saat narator bicara) di musiknya. Itu saya kerjakan terpisah dengan ffmpeg.

Langkah 5. Verifikasi file: durasi, tidak clipping, bisa diputar. Lalu tulis catatan singkat (BPM, kunci, tool yang dipakai) dan perintah untuk menjalankan ulang pembuatannya.
