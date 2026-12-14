const L=require('./lib.js');
(async()=>{const {b,ctx,sent}=await L.setup();
const R=await L.open(ctx,'http://localhost:8772/novel/imprisoned-duke/chapter-2/#nvtr1');await R.waitForTimeout(4000);
console.log('book:',await R.locator('.top .tt, .top b, .top h1').first().textContent().catch(()=>'?'));console.log('heading:',await R.locator('.cht').first().textContent(),'| paras:',await R.locator('p.tr').count());
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=toc]').tap();await R.waitForTimeout(4000);
console.log('toc:',(await R.locator('.row .rt').allTextContents()).join(' | '),'| empty:',await R.locator('.empty').textContent().catch(()=>'-'));
await b.close();})();
