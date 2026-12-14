const L=require('./lib.js');
(async()=>{const {b,ctx}=await L.setup();const R=await L.open(ctx,'http://localhost:8765/zh/c1.html#nvtr1');await R.waitForTimeout(3000);
await R.evaluate(()=>{const I=JSON.parse(localStorage.getItem('__gm_cidx'));const w=Object.values(I)[0].w;const k='http://localhost:8765/zh/c2.html';const t='해당 요청은 성적으로 노골적인 콘텐츠를 다루고 있어 번역이나 관련 텍스트 생성을 진행할 수 없습니다. 고대 중국, [제목] 2화';
 localStorage.setItem('__gm_c:'+k,JSON.stringify({title:t,lines:['본문 첫 문단.','둘째.','셋째.','넷째.']}));I[k]={t,ts:5,w};localStorage.setItem('__gm_cidx',JSON.stringify(I));localStorage.setItem('__gm_cidxv','"b'+Date.now()+'"');});
await R.touchscreen.tap(195,400);await R.waitForTimeout(300);await R.locator('.bot [data-act=toc]').tap();await R.waitForTimeout(2000);
console.log('toc:',(await R.locator('.row .rt').allTextContents()).join(' | '));
console.log('stored:',await R.evaluate(()=>JSON.parse(localStorage.getItem('__gm_cidx'))['http://localhost:8765/zh/c2.html'].t));
await b.close();})();
