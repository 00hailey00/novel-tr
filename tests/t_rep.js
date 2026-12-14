const L=require('./lib.js');
(async()=>{const {b,ctx}=await L.setup();const R=await ctx.newPage();await R.goto('http://localhost:8765/zh/c1.html');
await R.evaluate(c=>{localStorage.clear();c.rep='번역된/바뀐, 문단/단락\n제목/타이틀';localStorage.setItem('__gm_cfg',JSON.stringify(c));localStorage.setItem('__gm_nvtrPrefs',JSON.stringify({auto:0,pre:0,v:2,theme:'green'}));},L.cfg);
await R.goto('http://localhost:8765/zh/c1.html#nvtr1');await R.evaluate(s=>eval(s),L.shim+L.US);await R.waitForTimeout(3500);
console.log('first para:',await R.locator('p.tr').first().textContent(),'| heading:',await R.locator('.cht').first().textContent());
console.log('stored still original:',await R.evaluate(()=>{const k=Object.keys(JSON.parse(localStorage.getItem('__gm_cidx')))[0];return localStorage.getItem('__gm_c:'+k).length>0}));
// settings page field
const S=await ctx.newPage();await S.goto('http://localhost:8765/zh/index.html');
await b.close();})();
