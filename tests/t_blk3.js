const {chromium}=require('playwright');const L=require('./lib.js');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:800},hasTouch:true});let inflight=0,n429=0,sent=0;
await ctx.route(/oauth2\.googleapis\.com/,r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({access_token:'t',expires_in:3600})}));
await ctx.route(/googleapis\.com\/v1\/projects/,async r=>{const j=JSON.parse(r.request().postData());const t=j.contents[0].parts[0].text;sent++;inflight++;
 if(inflight>1){inflight--;n429++;return r.fulfill({status:429,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({error:{message:'Resource exhausted'}})});}
 await new Promise(o=>setTimeout(o,300));
 let body;
 if(/屠/.test(t)||(/殺/.test(t)&&t.length>12)) body=JSON.stringify({candidates:[{finishReason:'SAFETY'}]});
 else body=JSON.stringify({candidates:[{content:{parts:[{text:t.split('\n').map(l=>l.startsWith('[제목]')?'[제목] 제9화':(/殺/.test(l)?'그가 칼을 들어 그 사람을 죽였고':'번역'+l.length)).join('\n')}]},finishReason:'STOP'}]});
 inflight--;
 r.fulfill({status:200,contentType:/alt=sse/.test(r.request().url())?'text/event-stream':'application/json',headers:{'access-control-allow-origin':'*'},body:/alt=sse/.test(r.request().url())?'data: '+body+'\n\n':body});});
const R=await L.open(ctx,'http://localhost:8765/zh/blk2.html#nvtr1');await R.waitForTimeout(30000);
const ps=await R.locator('p.tr').allTextContents();
console.log('paras:',ps.length,'| hard:',ps.find(x=>/죽였|屠/.test(x)),'| err:',await R.locator('.er').count(),'| sent',sent,'429s',n429);
await b.close();})();
