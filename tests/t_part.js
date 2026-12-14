const L=require('./lib.js');
(async()=>{const {b,ctx}=await L.setup();
const R=await L.open(ctx,'http://localhost:8765/zp/c1.html#nvtr1');await R.waitForTimeout(3500);
for(let k=0;k<3;k++){await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=next]').tap();await R.waitForTimeout(3000);}
console.log('toast:',await R.locator('.toast').textContent().catch(()=>''),'tail:',(await R.locator('.tail').last().textContent().catch(()=>'')).slice(0,80));console.log('chapter labels:',(await R.locator('.chl').allTextContents()).join(' | '),'| url:',await R.evaluate(()=>location.pathname));
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);
await b.close();})();
