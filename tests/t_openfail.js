// 이미 번역했던 작품의 화를 못 열 때(사이트가 403): 이유, 다시 시도, 원본 페이지로 열기, 번역해 둔 화 보기
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup();
  let block = false;
  await ctx.route(/localhost:8765\/zz\/c4\.html/, r => block ? r.fulfill({ status: 403, body: 'no' }) : r.continue());
  const R = await L.open(ctx, 'http://localhost:8765/zz/c2.html#nvtr1', { auto: 0, pre: 0, v: 2, theme: 'green' });
  await R.waitForTimeout(3000);
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=next]').tap(); await R.waitForTimeout(3000); // 2, 3화 번역해 둠
  block = true;
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap(); await R.waitForTimeout(3000);
  const rows = R.locator('.row'); const n = await rows.count(); let hit = -1;
  for (let i = 0; i < n; i++) if (/c4|4화/.test((await rows.nth(i).getAttribute('data-u')) || await rows.nth(i).textContent())) hit = i;
  await rows.nth(hit >= 0 ? hit : n - 1).tap(); await R.waitForTimeout(6000);
  console.log('message:', await R.locator('.tail .er').textContent());
  console.log('buttons:', (await R.locator('.tail button').allTextContents()).join(' | '));
  await R.locator('.tail button', { hasText: '번역해 둔 화' }).tap(); await R.waitForTimeout(2500);
  console.log('opened cached:', (await R.locator('.chl').allTextContents()).join(' | '));
  await b.close();
})();
