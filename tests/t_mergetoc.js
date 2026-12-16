// 잘못 합친 작품: 다른 폴더(다른 작품)의 번역해 둔 화가 이 작품 목차에 끼어들지 않아야 함. 목차 새로고침은 지금 화 페이지의 목차 링크로
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup();
  const R = await L.open(ctx, 'http://localhost:8765/zz/c2.html#nvtr1', { auto: 0, pre: 0, v: 2, theme: 'green' });
  await R.waitForTimeout(3000);
  await R.evaluate(() => { // 다른 작품(an 폴더)의 번역 기록이 이 작품으로 합쳐진 상태 흉내
    const I = JSON.parse(localStorage.getItem('__gm_cidx')); const w = I['http://localhost:8765/zz/c2.html'].w;
    I['http://localhost:8765/an/s1_5.html'] = { t: '제7화 다른 작품의 화', ts: Date.now(), w, b: 0 };
    localStorage.setItem('__gm_cidx', JSON.stringify(I)); localStorage.setItem('__gm_cidxv', String(Date.now()));
  });
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap(); await R.waitForTimeout(3000);
  const rows = await R.locator('.row').allTextContents();
  console.log('rows:', rows.length, '| other work shown:', rows.some(r => /다른 작품/.test(r)));
  await R.locator('[data-act=tocRefresh]').tap(); await R.waitForTimeout(3500);
  console.log('after refresh rows:', await R.locator('.row').count(), '| other work shown:', (await R.locator('.row').allTextContents()).some(r => /다른 작품/.test(r)));
  await b.close();
})();
