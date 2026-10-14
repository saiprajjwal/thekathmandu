import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 450 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').slice(0,300))); p.on('console', m => (m.type()==='error'||m.type()==='warning') && errs.push(m.text()));
await p.goto('http://localhost:4179/?skipintro&q=mobile');
await p.waitForTimeout(20000);
console.log(await p.evaluate(() => !!window.__ek), errs.filter(e=>!e.includes('TUNNEL')).slice(0,8));
await b.close();
