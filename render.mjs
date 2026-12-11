// Render frame-demi-frame dari index.html (Three.js) -> MP4 lewat ffmpeg.
import puppeteer from 'puppeteer-core';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv.slice(2).map((value, index, values) =>
    value.startsWith('--')
      ? [value.slice(2), values[index + 1] && !values[index + 1].startsWith('--') ? values[index + 1] : true]
      : null
  ).filter(Boolean)
);

if (args.help) {
  console.log(`Pemakaian: node render.mjs [opsi]
  --w 3840 --h 2160     resolusi (default 3840x2160)
  --fps 30              frame per detik
  --start 0 --end 561 rentang waktu render
  --from -3 --to 558.68 alias lama untuk rentang SRT
  --out hasil.mp4       nama file
  --audio mix.wav       pakai audio custom (default: Narasi.wav + Musik_Ratih_V01_DUCKING.mp3)
  --noaudio             render tanpa audio
  --crf 15 --preset medium
  --q high|med|low      kualitas 3D (default high)
  --soft                paksa render CPU
  --show                tampilkan jendela browser
  --chrome "/path/chrome"`);
  process.exit(0);
}

const W = +args.w || 3840;
const H = +args.h || 2160;
const FPS = +args.fps || 30;
const S0 = args.start !== undefined
  ? +args.start
  : args.from !== undefined ? +args.from : -3;
const S1 = args.end !== undefined
  ? +args.end
  : args.to !== undefined ? +args.to : 558.68;
const OUT = args.out || `Video01_${W}x${H}.mp4`;
const audioOffset = Math.max(0, S0 + 3);

if (!Number.isFinite(W) || !Number.isFinite(H) || W <= 0 || H <= 0) {
  throw new Error('Resolusi --w dan --h harus berupa angka positif.');
}
if (!Number.isFinite(FPS) || FPS <= 0) {
  throw new Error('--fps harus berupa angka positif.');
}
if (!Number.isFinite(S0) || !Number.isFinite(S1) || S1 <= S0) {
  throw new Error('Rentang --start/--end atau --from/--to tidak valid.');
}
if (args.audio === true) {
  throw new Error('--audio membutuhkan path file audio.');
}

const candidates = [
  args.chrome,
  process.env.CHROME_PATH,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
].filter(Boolean);
const executablePath = candidates.find(candidate => fs.existsSync(candidate));

if (!executablePath) {
  throw new Error('Chromium/Chrome tidak ditemukan. Set CHROME_PATH atau pakai --chrome "/path/chrome".');
}

const browserArgs = [
  '--ignore-gpu-blocklist',
  '--enable-gpu-rasterization',
  '--enable-webgl',
  '--allow-file-access-from-files',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  `--window-size=${W},${H}`
];

if (process.platform === 'win32' && !args.soft) {
  browserArgs.push('--use-angle=d3d11');
} else {
  browserArgs.push(
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader'
  );
}

let browser;
try {
  browser = await puppeteer.launch({
    executablePath,
    protocolTimeout: 3600000,
    headless: args.show ? false : 'new',
    defaultViewport: { width: W, height: H },
    args: browserArgs
  });

  const page = await browser.newPage();
  page.on('pageerror', error => console.error('PAGE ERROR', error.message));

  const url = pathToFileURL(path.join(here, 'index.html')).href
    + `?q=${args.q || 'high'}&w=${W}&h=${H}&sub=0`;
  await page.goto(url, { timeout: 0, waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.app && window.app.ready', { timeout: 600000 });

  console.log('Browser:', executablePath);
  const gpu = await page.evaluate(() => {
    const context = app.renderer.getContext();
    const debug = context.getExtension('WEBGL_debug_renderer_info');
    return debug ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'tidak diketahui';
  });
  console.log('GPU:', gpu);

  if (/swiftshader/i.test(gpu)) {
    await page.evaluate(() => {
      app.q.msaa = 0;
      app.q.ssao = false;
      app.q.dof = false;
      app.q.bloom = false;
      app.q.fxaa = false;
      app.q.shadow = 0;
      app.renderer.shadowMap.enabled = false;
      app.size();
    });
    console.log('SwiftShader terdeteksi: efek berat dan shadow dimatikan.');
  }

  const ffmpegArgs = [
    '-y',
    '-f', 'image2pipe',
    '-framerate', String(FPS),
    '-c:v', 'mjpeg',
    '-i', '-'
  ];

  const customAudio = args.audio ? path.resolve(String(args.audio)) : null;
  const defaultAudio = [
    path.join(here, 'Narasi.wav'),
    path.join(here, 'Musik_Ratih_V01_DUCKING.mp3')
  ];
  const audioFiles = args.noaudio ? [] : customAudio ? [customAudio] : defaultAudio;

  for (const audioFile of audioFiles) {
    if (!fs.existsSync(audioFile)) {
      throw new Error(`Audio tidak ditemukan: ${audioFile}`);
    }
    ffmpegArgs.push('-ss', String(audioOffset), '-i', audioFile);
  }

  ffmpegArgs.push(
    '-c:v', 'libx264',
    '-preset', args.preset || 'medium',
    '-crf', String(args.crf || 15),
    '-pix_fmt', 'yuv420p',
    '-profile:v', 'high',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-movflags', '+faststart',
    '-r', String(FPS)
  );

  if (audioFiles.length === 1) {
    ffmpegArgs.push('-map', '0:v:0', '-map', '1:a:0');
  } else if (audioFiles.length === 2) {
    ffmpegArgs.push(
      '-filter_complex',
      '[1:a:0]aformat=sample_rates=48000[narration];'
      + '[2:a:0]aformat=sample_rates=48000[music];'
      + '[narration][music]amix=inputs=2:duration=longest:'
      + 'dropout_transition=0:normalize=0[audio]',
      '-map', '0:v:0',
      '-map', '[audio]'
    );
  }

  if (audioFiles.length) {
    ffmpegArgs.push('-c:a', 'aac', '-b:a', '320k', '-shortest');
  } else {
    ffmpegArgs.push('-an');
  }
  ffmpegArgs.push(OUT);

  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffmpegClose = new Promise((resolve, reject) => {
    ffmpeg.once('error', reject);
    ffmpeg.once('close', resolve);
  });

  const frameCount = Math.round((S1 - S0) * FPS);
  const startTime = Date.now();

  for (let frame = 0; frame < frameCount; frame++) {
    const time = S0 + frame / FPS;
    const base64 = await page.evaluate(async currentTime => {
      await app.renderAt(currentTime, 1 / 30);
      return app.renderer.domElement.toDataURL('image/jpeg', 0.85).slice(23);
    }, time);

    const canContinue = ffmpeg.stdin.write(Buffer.from(base64, 'base64'));
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 30 === 0) {
      const elapsed = (Date.now() - startTime) / 1000;
      const remaining = elapsed / (frame + 1) * (frameCount - frame - 1);
      process.stdout.write(
        `\rframe ${frame + 1}/${frameCount}  detik SRT ${time.toFixed(2)}`
        + `  sisa ~${Math.round(remaining / 60)} menit   `
      );
    }
  }

  ffmpeg.stdin.end();
  const exitCode = await ffmpegClose;
  if (exitCode !== 0) {
    throw new Error(`FFmpeg gagal dengan kode ${exitCode}.`);
  }

  console.log(`\nSelesai: ${OUT}`);
} finally {
  await browser?.close();
}
