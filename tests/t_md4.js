const L=require('./lib.js');
(async()=>{const {b,ctx,sent}=await L.setup();
const R=await L.open(ctx,'http://localhost:8773/novel/imprisoned-duke/chapter-2/#nvtr1',{auto:1,pre:0,v:2,theme:'green'});await R.waitForTimeout(4000);
console.log('stolen sent:',sent.some(x=>/stolen|foxaholic/i.test(x.t)),'| kept rest:',sent.some(x=>/She smiled at him\. Then she left/.test(x.t)));
await R.evaluate(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.shadowRoot);const sc=h.shadowRoot.querySelector('.sc');sc.scrollTop=sc.scrollHeight;});await R.waitForTimeout(4000);
console.log('headings:',(await R.locator('.cht').allTextContents()).length,'| tail:',(await R.locator('.tail').textContent().catch(()=>'')).replace(/\s+/g,' ').slice(0,60));
await b.close();})();
