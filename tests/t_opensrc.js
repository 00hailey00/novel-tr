// 화 끝의 '원본 페이지 열기': 이 화 다시 번역, 인물 이름 교정 옆에 있고, 누르면 원본 주소를 새 탭으로 (번역 화면은 그대로)
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  const R = await L.open(ctx, 'http://localhost:8765/zh/c1.html#nvtr1');
  await R.waitForSelector('.endrow', { timeout: 30000 });
  const labels = await R.locator('.endrow').first().locator('button').allTextContents();
  console.log('row:', labels.join(' | '));
  const [np] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), R.locator('.endrow [data-act=openSrc]').first().tap()]);
  console.log('reader still open:', await R.locator('.endrow').count() > 0);
  console.log('new tab:', np ? np.url() : null, '| reader url:', R.url().replace(/\d+$/, 'N'));
  await b.close();
})();
