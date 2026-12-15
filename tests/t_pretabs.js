// 탭 두 개: B에서 '미리 번역'을 끈 뒤 A에서 다른 보기 설정을 바꿔도, 끈 설정이 다시 켜지지 않아야 함
const L = require('./lib.js');
(async () => {
  const { b, ctx, sent } = await L.setup();
  const A = await L.open(ctx, 'http://localhost:8765/zh/c1.html#nvtr1', { auto: 0, pre: 1, v: 2, theme: 'green' }); await A.waitForTimeout(3000);
  // 다른 탭(B)에서 미리 번역 끔 + 글자 크기 바꿈
  await A.evaluate(() => { const p = JSON.parse(localStorage.getItem('__gm_nvtrPrefs')); p.pre = 0; p.fs = 21; p.ts = Date.now(); localStorage.setItem('__gm_nvtrPrefs', JSON.stringify(p)); });
  // A에서 자동 이어 읽기 켜기 (저장이 일어남)
  await A.touchscreen.tap(195, 400); await A.waitForTimeout(300); await A.locator('.bot [data-act=aa]').tap(); await A.waitForTimeout(400);
  await A.locator('[data-act=autoNext]').first().tap(); await A.waitForTimeout(300);
  const p = await A.evaluate(() => JSON.parse(localStorage.getItem('__gm_nvtrPrefs')));
  console.log('after A saves: pre', p.pre, 'fs', p.fs, 'auto', p.auto);
  await b.close();
})();
