const L=require('./lib.js');
(async()=>{const {b,ctx,sent}=await L.setup();
for (const u of ['s0_2.html','dup/s0_3.html']){
const R=await L.open(ctx,'http://localhost:8765/an3/'+u+'#nvtr1');await R.waitForTimeout(3500);
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=toc]').tap();await R.waitForTimeout(2500);
const rows=await R.locator('.row').allTextContents();console.log(u,'rows:',rows.length,'|',rows.map(r=>r.replace(/번역[^仙国皇]*/,'')).join(' | '));
console.log(' cur:',await R.locator('.row.cur').count()?await R.locator('.row.cur').textContent():'none');
await R.close();}
await b.close();})();
