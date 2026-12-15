// 1페이지만 번역되고 다음 화가 이어 붙은 상태에서 '이 화 다시 번역'을 누르면: 원본을 다시 읽어 빠진 2, 3페이지를 그 사이에 채움
const L = require('./lib.js'), fs = require('fs');
(async () => {
  const { b, ctx, sent } = await L.setup();
  let old = true; // 처음엔 예전 버전처럼 '下一页' 정보 없이 읽히게
  const src = fs.readFileSync(__dirname + '/site/pg/r1007.html', 'utf8');
  await ctx.route(/pg\/r1007\.html/, r => old ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: src.replace(/\(第1页\)/g, '').replace(/<a href="r1014.html">下一页<\/a>/, '') }) : r.fallback());
  const R = await L.open(ctx, 'http://localhost:8765/pg/r1007.html#nvtr1', { auto: 0, pre: 0, v: 2, theme: 'green' });
  await R.waitForTimeout(3000);
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=next]').tap(); await R.waitForTimeout(3000);
  console.log('before:', (await R.locator('.chl').allTextContents()).join(' | '));
  old = false;
  await R.locator('[data-act=retrans]').first().scrollIntoViewIfNeeded(); await R.locator('[data-act=retrans]').first().tap();
  await R.waitForTimeout(9000);
  console.log('after:', (await R.locator('.chl').allTextContents()).join(' | '));
  await b.close();
})();
