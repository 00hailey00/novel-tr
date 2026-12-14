const L=require('./lib.js');
(async()=>{const {b,ctx,sent}=await L.setup();
let block=false;
await ctx.route(/localhost:8765\/zz\//,r=>{const u=r.request().url();if(block&&!/c3\.html/.test(u))return r.fulfill({status:403,body:'blocked'});return r.continue();});
let R=await L.open(ctx,'http://localhost:8765/zz/c2.html#nvtr1');await R.waitForTimeout(3000);
for(let k=0;k<2;k++){await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=next]').tap();await R.waitForTimeout(3000);}
console.log('first run:',(await R.locator('.chl').allTextContents()).join(' | '),await R.evaluate(()=>location.pathname));await R.close();
block=true;
R=await L.open(ctx,'http://localhost:8765/zz/c3.html#nvtr1',null,false);await R.waitForTimeout(3000);
const n0=sent.length;
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);const N0=Date.now();await R.locator('.bot [data-act=next]').tap();for(let w=0;w<12;w++){await R.waitForTimeout(3000);const c=await R.locator('.chl').count();if(c>1)break;}
await R.screenshot({path:'./out/off.png'});console.log('next secs:',(Date.now()-N0)/1000|0);console.log('tail text:',(await R.locator('.tail, .endbox, .nextbox').allTextContents()).join('/').slice(0,150));
console.log('next while blocked:',(await R.locator('.chl').allTextContents()).join(' | '),'| new api calls:',sent.length-n0,'| toast:',await R.locator('.toast').textContent().catch(()=>''));
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=toc]').tap();const T0=Date.now();for(let w=0;w<20;w++){await R.waitForTimeout(1000);if(!(await R.locator('.spin').count()))break;}console.log('toc secs:',(Date.now()-T0)/1000|0);await R.screenshot({path:'./out/off2.png'});
console.log('toc:',(await R.locator('.tgap').allTextContents()).join(' / '),'| rows:',(await R.locator('.row').allTextContents()).join(' | ').slice(0,200));
await b.close();})();
