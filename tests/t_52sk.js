// 52shuku: 한 작품이 한 페이지씩 14061.html, 14061_2.html … 14061_N.html 로 이어짐. '目录'은 1쪽을 가리킴
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  const R = await L.open(ctx, 'http://localhost:8765/sk/yanqing/14061_2.html#nvtr1');
  await R.waitForTimeout(4000); await R.screenshot({ path: '/tmp/sk_read.png' });
  console.log('chapters shown:', await R.locator('.chap').count(), '| head:', (await R.locator('.chap h2, .chap .ttl').first().textContent().catch(() => '')).slice(0, 40));
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap();
  await R.waitForTimeout(5000); await R.screenshot({ path: '/tmp/sk_toc.png' });
  const rows = await R.locator('.row[data-act=open]').evaluateAll(es => es.map(e => e.dataset.u.replace(/.*\//, '') + '=' + e.textContent.replace(/\s+/g, ' ').trim().slice(0, 30)));
  console.log('rows:', rows.length, '| first:', rows[0], '| last:', rows[rows.length - 1], '| head:', await R.locator('.pgt, .pg .ttl, .ptitle').first().textContent().catch(() => ''));
  console.log('msg:', await R.locator('.tgap, .empty').allTextContents());
  console.log('book:', await R.evaluate(() => Object.values(JSON.parse(localStorage.__gm_lib || '{}')).map(w => w.book + ' / ' + w.bookKo).join(';')));
  await b.close();
})();
