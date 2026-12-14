const L=require('./lib.js');
(async()=>{const {b,ctx}=await L.setup();const R=await L.open(ctx,'http://localhost:8772/novel/imprisoned-duke/chapter-2/#nvtr1');await R.waitForTimeout(4000);
console.log('lib books:',await R.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__gm_lib'))).filter(x=>x&&x.book).map(x=>x.book).join(' | ')));await b.close();})();
