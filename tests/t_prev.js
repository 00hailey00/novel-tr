const L=require('./lib.js');
(async()=>{const {b,ctx}=await L.setup();
const R=await L.open(ctx,'http://localhost:8765/zz/c4.html#nvtr1');await R.waitForTimeout(4500);
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=prev]').tap();await R.waitForTimeout(3500);
console.log('after prev url:',await R.evaluate(()=>location.pathname),'| labels:',(await R.locator('.chl').allTextContents()).join(' | '));
await b.close();})();
