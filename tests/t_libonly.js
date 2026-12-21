// 번역할 페이지 없이 번역해 둔 글 보기: (1) 소설이 아닌 페이지에서 열면 서재가 뜸, 거기서 작품을 열면 번역해 둔 화
// (2) 설정 페이지의 '번역해 둔 글 보기' 버튼으로 서재만 열기
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  const R = await L.open(ctx, 'http://localhost:8765/zh/c1.html#nvtr1');
  await R.waitForTimeout(5000); await R.close();
  const E = await L.open(ctx, 'http://localhost:8765/empty.html#nvtr2', null, false);
  await E.waitForTimeout(2500);
  console.log('no-novel page: lib cards', await E.locator('[data-act=open]').count(), '| toast', JSON.stringify(await E.locator('.toast').allTextContents().catch(() => [])));
  await E.locator('[data-act=open]').first().tap(); await E.waitForTimeout(4000);
  console.log('opened from lib: translated paras', await E.locator('p.tr').count(), '| title', await E.title());
  // 설정 페이지 버튼
  await ctx.route('https://00hailey00.github.io/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><meta name=viewport content="width=device-width"><div id=app></div>' }));
  const S = await ctx.newPage(); S.on('pageerror', e => console.log('ERR', e.message));
  await S.goto('https://00hailey00.github.io/novel-tr/settings.html');
  await S.evaluate(c => localStorage.setItem('__gm_cfg', JSON.stringify(c)), L.cfg);
  await S.evaluate(s => eval(s), L.shim + L.US); await S.waitForTimeout(500);
  const [P] = await Promise.all([ctx.waitForEvent('page'), S.locator('#lib').click()]);
  await P.waitForLoadState(); P.on('pageerror', e => console.log('ERR', e.message));
  console.log('popup url:', P.url());
  await P.evaluate(c => { localStorage.setItem('__gm_cfg', JSON.stringify(c)); localStorage.setItem('__gm_nvtrPrefs', JSON.stringify({ auto: 0, pre: 0, v: 2, theme: 'green' })); }, L.cfg);
  await P.evaluate(s => eval(s), L.shim + L.US); await P.waitForTimeout(2000);
  console.log('settings button: lib shown', await P.locator('.lib, [data-act=open], .empty').count() > 0, '| title', await P.title(), '| settings form gone', !(await P.locator('#sa').count()));
  await b.close();
})();
