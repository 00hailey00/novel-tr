// 목차가 클라우드플레어 '사람인지 확인'으로 막힐 때: 숨은 창으로 오래 기다리지 않고, '사이트에서 확인하기'로 새 탭을 열고, 돌아오면 목차를 다시 불러옴
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  let pass = false, n = 0;
  await ctx.route(/\/zh\/index\.html/, r => { n++; if (pass) return r.continue(); r.fulfill({ status: 403, headers: { 'content-type': 'text/html', 'cf-mitigated': 'challenge', server: 'cloudflare' }, body: '<html><head><title>Just a moment...</title></head><body><div id="challenge-platform"></div>Enable JavaScript and cookies to continue</body></html>' }); });
  const R = await L.open(ctx, 'http://localhost:8765/zh/c1.html#nvtr1');
  await R.waitForTimeout(1500);
  const s = Date.now();
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap();
  await R.waitForSelector('[data-act=cfPass]', { timeout: 30000 });
  console.log('cf message:', (await R.locator('.tgap, .empty').first().textContent()).slice(0, 60), '| secs:', Math.round((Date.now() - s) / 1000));
  const [np] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), R.locator('[data-act=cfPass]').first().tap()]);
  console.log('new tab:', np && np.url());
  pass = true; if (np) await np.close();
  await R.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await R.waitForTimeout(3000);
  console.log('toc rows after pass:', await R.locator('.row[data-act=open]').count(), '| cf msg gone:', !(await R.locator('[data-act=cfPass]').count()));
  await b.close();
})();
