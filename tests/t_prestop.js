// '미리 번역 전체'로 다음 화를 번역하는 중에 미리 번역을 끄면, 아직 안 보낸 부분은 보내지 않아야 함
const L = require('./lib.js');
(async () => {
  const { b, ctx, sent } = await L.setup();
  const starts = [];
  await ctx.route(/googleapis\.com\/v1\/projects/, async r => { const t = r.request().postData() || ''; if (/第2章/.test(t)) starts.push(Date.now()); await new Promise(f => setTimeout(f, 1500)); r.fallback(); });
  const A = await L.open(ctx, 'http://localhost:8765/long/c1.html#nvtr1', { auto: 0, pre: 2, v: 2, theme: 'green' });
  for (let i = 0; i < 30 && !sent.some(x => /第2章/.test(x.t)); i++) await A.waitForTimeout(300);
  await A.waitForTimeout(500);
  await A.touchscreen.tap(195, 400); await A.waitForTimeout(300); await A.locator('.bot [data-act=aa]').tap(); await A.waitForTimeout(300);
  await A.locator('[data-act=pre][data-v="0"]').first().tap();
  const tOff = Date.now(), before = starts.length;
  await A.waitForTimeout(9000);
  console.log('ch2 started before off:', before > 0, '| new ch2 requests after off:', starts.filter(t => t > tOff + 100).length);
  await b.close();
})();
