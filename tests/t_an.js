const L=require('./lib.js');
(async()=>{const {b,ctx,sent}=await L.setup();
const R=await L.open(ctx,'http://localhost:8765/an/s0_2.html#nvtr1');await R.waitForTimeout(3500);
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=toc]').tap();await R.waitForTimeout(2500);
const rows=await R.locator('.row').allTextContents();console.log(rows.slice(0,6).join(' | '));
console.log('cur:',await R.locator('.row.cur').textContent());
await R.screenshot({path:'./out/an.png'});
await R.close();const R2=await L.open(ctx,'http://localhost:8765/an/s0_2.html#nvtr1',null,false);await R2.waitForTimeout(3000);
for(let k=0;k<2;k++){await R2.touchscreen.tap(195,400);await R2.waitForTimeout(300);await R2.locator('.bot [data-act=next]').tap();await R2.waitForTimeout(3000);}
console.log('urls:',await R2.evaluate(()=>location.href));
console.log('srcs:',sent.map(x=>(x.t.match(/(仙君师父|国公姐夫|皇帝姑父)第\d/)||[''])[0]).join(','));
await b.close();})();
