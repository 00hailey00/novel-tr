// 목차는 작품을 열 때 미리 받기 시작하고, 목차를 열면 하던 걸 이어서 기다림 (목차 페이지를 두 번 받지 않음)
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  let n = 0, t0 = 0;
  await ctx.route(/\/zh\/index\.html/, async r => { n++; if (!t0) t0 = Date.now(); await new Promise(z => setTimeout(z, 4000)); r.continue(); });
  const R = await L.open(ctx, 'http://localhost:8765/zh/c1.html#nvtr1');
  await R.waitForTimeout(1500);
  console.log('toc requested before opening toc:', n);
  const s = Date.now();
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap();
  await R.waitForSelector('[data-act=open]', { timeout: 20000 });
  console.log('toc rows:', await R.locator('[data-act=open]').count(), '| waited < 4s:', Date.now() - s < 3900, '| toc page fetches:', n);
  // 다른 작품을 보던 탭에서 서재로 이 작품을 열 때: 화 페이지를 받는 동안 목차도 같이 받기 시작
  await R.waitForTimeout(3000);
  const R2 = await L.open(ctx, 'http://localhost:8765/an/s0_1.html#nvtr2', null, false); await R2.waitForTimeout(4000);
  await ctx.route(/\/zh\/c1\.html/, async r => { await new Promise(z => setTimeout(z, 3000)); r.continue(); });
  n = 0;
  await R2.touchscreen.tap(195, 400); await R2.waitForTimeout(300); await R2.locator('.top [data-act=lib]').tap(); await R2.waitForTimeout(800);
  const card = R2.locator('[data-act=open]').filter({ hasNotText: /an|s0/ });
  await R2.waitForTimeout(1500); console.log('tiles:', await R2.locator('.tile').count(), await R2.evaluate(() => Object.keys(JSON.parse(localStorage.__gm_lib || '{}')).join(',')));
  console.log('lib cards:', (await R2.locator('[data-act=open]').evaluateAll(es => es.map(e => e.className + ' ' + e.dataset.u))).join(' ; '));
  await R2.locator('[data-act=open][data-u*="/zh/"]').first().tap();
  await R2.waitForTimeout(1500);
  console.log('toc started while chapter loading:', n >= 1);
  await b.close();
})();
