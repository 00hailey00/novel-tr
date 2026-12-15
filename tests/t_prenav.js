// 이어 읽기 꺼짐 + 미리 번역 전체: 사이트의 다음 화 링크가 틀려서(c2→c4) 목차로 고친 경우에도 고친 다음 화(c3)를 미리 번역해야 함
const L = require('./lib.js');
(async () => {
  const { b, ctx, sent } = await L.setup();
  await ctx.route(/zz\/index\.html/, async r => { await new Promise(f => setTimeout(f, 4000)); r.fallback(); }); // 목차가 늦게 와서 화 번역이 먼저 끝나는 경우
  const A = await L.open(ctx, 'http://localhost:8765/zz/c2.html#nvtr1', { auto: 0, pre: 2, v: 2, theme: 'green' });
  await A.waitForTimeout(10000);
  const c3 = sent.some(x => /四四四/.test(x.t)), c4 = sent.some(x => /五五五/.test(x.t));
  console.log('pre-translated c3 (right next):', c3, '| c4 (wrong link):', c4);
  await b.close();
})();
