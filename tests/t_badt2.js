const L=require('./lib.js');
(async()=>{const {b,ctx}=await L.setup();const R=await L.open(ctx,'http://localhost:8765/zh/c1.html#nvtr1');await R.waitForTimeout(3000);
await R.evaluate(()=>{const I=JSON.parse(localStorage.getItem('__gm_cidx'));const w=Object.values(I)[0].w;const k='http://localhost:8765/zh/c2.html';const t='번역할 내용이 제공되지 않았습니다. 번역할 중국어 소설 본문을 입력해 주시기 바랍니다';
 localStorage.setItem('__gm_c:'+k,JSON.stringify({title:t,lines:['본문 첫 문단.','둘째.','셋째.','넷째.']}));I[k]={t,ts:5,w};localStorage.setItem('__gm_cidx',JSON.stringify(I));localStorage.setItem('__gm_cidxv','"b'+Date.now()+'"');});
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=toc]').tap();await R.waitForTimeout(2000);
console.log('toc:',(await R.locator('.row .rt').allTextContents()).join(' | '));
console.log('stored:',await R.evaluate(()=>JSON.parse(localStorage.getItem('__gm_cidx'))['http://localhost:8765/zh/c2.html'].t));
await b.close();})();
