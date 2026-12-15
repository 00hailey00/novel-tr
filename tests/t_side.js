// 본편 뒤에 외전(内情1, 番1…)이 붙은 목차: 번호로 줄 세우지 말고 사이트 순서 그대로. 'N화'는 처음 나온 번호에만
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup();
  const R = await L.open(ctx, 'http://localhost:8765/side/c3.html#nvtr1'); await R.waitForTimeout(3500);
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap(); await R.waitForTimeout(2500);
  const rows = await R.locator('.row .rt').allTextContents();
  console.log('rows:', rows.length, '|', rows.map(r => r.replace(/번역된 문단입니다 \d+/, '…')).join(' | '));
  console.log('labels:', (await R.locator('.row .rn').allTextContents()).join(','));
  console.log('cur:', await R.locator('.row.cur .rt').textContent());
  await b.close();
})();
