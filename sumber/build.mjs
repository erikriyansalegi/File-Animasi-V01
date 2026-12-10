import * as esbuild from 'esbuild'; import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', outfile: 'out/app.js', loader: { '.json': 'json' }, minify: process.argv.includes('--min'), logLevel: 'warning', legalComments: 'none', define: { 'process.env.NODE_ENV': '"production"' } });
const js = fs.readFileSync('out/app.js', 'utf8');
const html = fs.readFileSync('src/index.html', 'utf8').replace('/*APP*/', () => js.replace(/<\/script/gi, '<\\/script'));
fs.writeFileSync('out/index.html', html); console.log('index.html', (html.length / 1e6).toFixed(2), 'MB');
