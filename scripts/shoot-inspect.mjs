import { chromium } from 'playwright';
const [base, out, ...views] = process.argv.slice(2);
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport:{width:1600,height:1000} });
p.on('console', m => m.type()==='error' && console.log('ERR', m.text()));
for (const v of views) { await p.goto(`${base}&v=${v}`); await p.waitForFunction(()=>document.title==='ready',null,{timeout:60000}); await p.screenshot({ path:`${out}-${v}.png` }); console.log('shot', v); }
await b.close();
