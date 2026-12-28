import fs from 'fs'; import { build } from 'esbuild';
{ const w = fs.readdirSync('assets/w'), n = e => w.filter(f => f.endsWith(e)).map(f => f.slice(0, f.lastIndexOf('.'))), t = n('.webp').filter(f => /_[dn]$/.test(f)), o = (l, e) => `{${l.map(f => `'${f}':'w/${f}.${e}'`)}}`;
  fs.writeFileSync('src/old/assets.gen.js', `export const EARTH='w/earth.webp',PANO='w/pano.webp',MODELS=${o(n('.glb'), 'glb')},TEX=${o(t, 'webp')};\n`); fs.mkdirSync('dist/w', { recursive: true }); for (const f of w) fs.copyFileSync('assets/w/' + f, 'dist/w/' + f); }
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', loader: { '.bin': 'dataurl', '.wav': 'dataurl', '.glb': 'dataurl' }, charset: 'utf8' });
fs.writeFileSync('Liminal.html', fs.readFileSync('src/index.html', 'utf8').replace('/*FONT*/', () => 'data:font/ttf;base64,' + fs.readFileSync('assets/menu.ttf', 'base64')).replace('<!--JS-->', () => '<script>' + r.outputFiles[0].text.replace(/<\/script/g, '<\\/script') + '</script>'));
fs.mkdirSync('dist', { recursive: true }); fs.copyFileSync('Liminal.html', 'dist/index.html');
const song = 'aurora.heaven - 3 AM.mp3'; if (fs.existsSync(song)) fs.copyFileSync(song, 'dist/music.mp3'); else console.warn('no music file, building without it');
console.log('Liminal.html', (fs.statSync('Liminal.html').size / 1e6).toFixed(2), 'MB');
