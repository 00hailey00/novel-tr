const {setup,open}=require('./lib.js');
(async()=>{const {b,ctx,sent}=await setup();
const R=await open(ctx,'http://localhost:8765/zh/c1.html#nvtr1');await R.waitForTimeout(4000);
console.log('requests:',sent.length,'| prompt ZH:',/중국어 웹소설/.test(sent[0].sys),'| chunk chars:',sent.map(x=>x.t.length).join(','));
console.log('heading:',await R.locator('.cht').first().textContent(),'| paras:',await R.locator('p.tr').count());
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=toc]').tap();await R.waitForTimeout(2000);
console.log('toc:',(await R.locator('.row .rt').allTextContents()).join(' | '));
await b.close();})();
