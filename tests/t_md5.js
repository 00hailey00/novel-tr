const L=require('./lib.js');
(async()=>{const {b,ctx}=await L.setup();
const R=await L.open(ctx,'http://localhost:8774/novel/imprisoned-duke/chapter-5/#nvtr1');await R.waitForTimeout(4000);
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=next]').tap();await R.waitForTimeout(6000);
console.log('chapters:',(await R.locator('.cht').allTextContents()).length,'| toast:',await R.locator('.toast').textContent().catch(()=>''),'| picker open:',await R.locator('[data-act=pickLink]').count());
console.log('url now:',await R.evaluate(()=>location.href));
await b.close();})();
