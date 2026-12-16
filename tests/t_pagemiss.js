// 다음 페이지 주소를 못 찾을 때: 마지막 페이지로 치거나 다음 화로 건너뛰지 말고 알려야 함
// (아래는 t_real360과 같은 가짜 360xs. 4장 2페이지에서 스크립트를 뺐음)
// 360xs 실제 페이지(사용자가 보낸 소스) 그대로: '下一页' 버튼은 href="javascript:void(0)"이고 진짜 주소는 압축된 스크립트 안(___XSXSXS).
// 그림 링크(book_pre)는 이전 화로 가는 미끼. 2페이지는 '本章节完结'과 '下一章' 링크
const L = require('./lib.js'), fs = require('fs');
const B = 'https://m.360xs.com/book/427655/';
const p1 = fs.readFileSync(__dirname + '/site360/ch3p1.html', 'utf8');
const pack = tok => `<script>eval(function(p,a,c,k,e,d){e=function(c){return(c<a?'':e(parseInt(c/a)))+((c=c%a)>35?String.fromCharCode(c+29):c.toString(36))};if(!''.replace(/^/,String)){while(c--)d[e(c)]=k[c]||e(c);k=[function(e){return d[e]}];e=function(){return'\\\\w+'};c=1};while(c--)if(k[c])p=p.replace(new RegExp('\\\\b'+e(c)+'\\\\b','g'),k[c]);return p}('8 2=\\'6://7.9.4/3/0/1.5\\';',62,10,'427655|${tok}|___XSXSXS|book|com|html|https|m|var|360xs'.split('|'),0,{}));</script>`;
const packCu = tok => `<script>eval(function(p,a,c,k,e,d){e=function(c){return(c<a?'':e(parseInt(c/a)))+((c=c%a)>35?String.fromCharCode(c+29):c.toString(36))};if(!''.replace(/^/,String)){while(c--)d[e(c)]=k[c]||e(c);k=[function(e){return d[e]}];e=function(){return'\\w+'};c=1};while(c--)if(k[c])p=p.replace(new RegExp('\\b'+e(c)+'\\b','g'),k[c]);return p}('g 5=h.c.8;g 6=\'a://d.0.4/2/1/3\';b(5 !=\'d.0.4\'){f.c.9=6}7 b(e !== h){e.c.9=6};',62,18,'360xs|427655|book|${tok}|com|cr|cu|else|host|href|https|if|location|m|parent|top|var|window'.split('|'),0,{}))</script>`;
const page = (h, paras, nav, extra) => `<!DOCTYPE html><html><head><meta charset=utf-8><title>重生妖妃,${h},360小说网</title></head><body><div id="readercontainer"><div class="chapter"><h1>${h}</h1><div>${paras.map(p => '<p>    ' + p + '</p>').join('\n')}</div></div></div>${nav}<div class="tool_btm01"><a class="book_pre" id="funprev" href="/book/427655/s56bWz2VUMAUCHbEUPthkms.html"><font><img src="/images/abcdPP2.jpg"/></font></a><a class="book_ml" href="/book/427655/0/1.html"><font>目录</font></a></div>${extra || ''}</body></html>`;
const txt = (tag, n) => Array.from({ length: n }, (_, i) => `${'春夏秋冬风花雪月山水云雨日星江湖'.split('').sort(() => Math.random() - .5).join('')}，她轻声说道。标记${tag}段${i}`);
const pages = {
  '168543809.html': p1,
  '4MnKDjTAAM8UCHbEUPthkmXdFw.html': page('第三章 逃过一劫。（第2页）', txt('3-2', 15).concat(['（本章节完结）']), '<div class="book_switch"><a href="/book/427655/sMvIDTmXBMcUCHbEUPthk20.html">下一章</a></div>'),
  'sMvIDTmXBMcUCHbEUPthk20.html': page('第四章 该她来享这后福！（第1页）', txt('4-1', 15).concat(['（本章节未完结，点击下一页翻页继续阅读）']), '<div class="book_switch"><a id="btnMenu" href="javascript:void(0);">菜单</a><a class="abcdYe" href="javascript:void(0);"><img src="/images/abcdP1.jpg"/></a></div>', pack('Q4pAge2TokenXYZ')),
  // 4장 2페이지: 스크립트 안에 주소가 둘 (창 가두기 방지용 cu는 다른 주소, 버튼은 ___XSXSXS) → location.href가 쓰는 쪽을 골라야 함
  'Q4pAge2TokenXYZ.html': page('第四章 该她来享这后福！（第2页）', txt('4-2', 15).concat(['（本章节未完结，点击下一页翻页继续阅读）']), '<div class="book_switch"><a id="btnMenu" href="javascript:void(0);">菜单</a><a class="abcdYe" href="javascript:void(0);"><img src="/images/abcdP1.jpg"/></a></div>', ''),
  'Q4pAge3Token.html': page('第四章 该她来享这后福！（第3页）', txt('4-3', 15).concat(['（本章节完结）']), '<div class="book_switch"><a href="/book/427655/zzEnd.html">下一章</a></div>'),
  's56bWz2VUMAUCHbEUPthkms.html': page('第二章 避开，不再入宫。（第1页）', txt('2-1', 15).concat(['（本章节未完结，点击下一页翻页继续阅读）']), ''),
  '0/1.html': `<html><head><meta charset=utf-8><title>目录</title></head><body><ul>${[['第一章 妖妃重生！', 'c1.html'], ['第二章 避开，不再入宫。', 's56bWz2VUMAUCHbEUPthkms.html'], ['第三章 逃过一劫。', '168543809.html'], ['第四章 该她来享这后福！', 'sMvIDTmXBMcUCHbEUPthk20.html'], ['第五章 后来', 'zzEnd.html']].map(([t, u]) => `<li><a href="/book/427655/${u}">${t}</a></li>`).join('')}</ul></body></html>`,
};
(async () => {
  const { b, ctx, sent } = await L.setup();
  await ctx.route(/m\.360xs\.com/, r => {
    const u = r.request().url(); const k = u.startsWith(B) ? u.slice(B.length) : null;
    if (k && pages[k]) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: pages[k] });
    return r.fulfill({ status: 404, body: '' });
  });
  const R = await L.open(ctx, B + '168543809.html#nvtr1', { auto: 1, pre: 0, v: 2, theme: 'green' });
  await R.waitForTimeout(3000);
  for (let i = 0; i < 14; i++) { await R.mouse.wheel(0, 20000); await R.waitForTimeout(2500); }
  const order = []; sent.forEach(x => { const m = x.t.match(/标记(\d-\d)|(她说道)/); const k = m ? (m[1] || '3-1') : null; if (k && order[order.length - 1] !== k) order.push(k); });
  console.log('translated order:', order.join(' '));
  console.log('labels:', (await R.locator('.chl').allTextContents()).join(' | '));
  console.log('tail:', (await R.locator('.tail').textContent()).slice(0, 60));
  await b.close();
})();
