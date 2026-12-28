// the real loop: click to enter, walk and turn, check errors and take motion frames
import { open } from './shot.mjs'; const out = process.argv[2];
const { b, g, errs } = await open('', ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--autoplay-policy=no-user-gesture-required']); const w = ms => new Promise(r => setTimeout(r, ms));
await g.screenshot({ path: out + '/menu.png' }); await g.mouse.click(960, 800); await w(500); const menu = await g.evaluate(() => getComputedStyle(document.querySelector('#menu')).display); const p0 = await g.evaluate(() => [G.pl.x, G.pl.z]);
await g.keyboard.press('KeyV'); await g.keyboard.press('KeyF'); await g.keyboard.down('KeyW'); await w(1500); await g.evaluate(() => { G.pl.pitch = -.35; }); await g.keyboard.down('ShiftLeft'); await w(700); await g.screenshot({ path: out + '/run.png' });
await g.evaluate(() => { G.pl.pitch = 0; window.spin = setInterval(() => { G.pl.yaw += .02; }, 8); }); await w(400); await g.screenshot({ path: out + '/spin.png' }); await g.evaluate(() => clearInterval(spin)); await w(900);
console.log('menu', menu, 'from', p0, 'to', await g.evaluate(() => [G.pl.x, G.pl.z]), 'fps', JSON.stringify(await g.evaluate(() => document.querySelector('#fps').textContent)), errs.filter(e => /ERROR|PE |NOT/.test(e))); await b.close();
