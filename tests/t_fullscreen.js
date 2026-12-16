// 전체화면 버튼: 보기, 목차 오른쪽에 같은 모양으로. 누르면 전체화면, 다시 누르면 해제. 전체화면에서도 번역 화면이 보이고, 다음 화를 불러와도 유지
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup();
  const R = await L.open(ctx, 'http://localhost:8765/zz/c2.html#nvtr1', { auto: 0, pre: 0, v: 2, theme: 'green' });
  R.on('console', m => { if (/novel-tr/.test(m.text())) console.log('console:', m.text()); });
  await R.waitForTimeout(3000);
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(400);
  const names = await R.locator('.bot .nb').allTextContents();
  console.log('buttons:', names.join(' | '));
  const box = async s => { const bb = await R.locator(s).boundingBox(); return [Math.round(bb.width), Math.round(bb.height)].join('x'); };
  console.log('size 보기/목차/전체화면:', await box('.bot [data-act=aa]'), await box('.bot [data-act=toc]'), await box('.bot [data-act=fs]'));
  await R.locator('.bot [data-act=fs]').tap(); await R.waitForTimeout(800);
  console.log('after tap: fullscreen', await R.evaluate(() => !!document.fullscreenElement), '| label', await R.locator('.bot [data-act=fs]').textContent());
  // 전체화면에서 번역 화면이 맨 위에 보이는지 (화면 가운데의 요소가 번역 레이어인지)
  console.log('reader layer on top in fullscreen:', await R.evaluate(() => { const e = document.elementFromPoint(195, 300); return !!(e && e.shadowRoot && e.shadowRoot.querySelector('.app')); }));
  await R.screenshot({ path: './out/fullscreen.png' });
  await R.locator('.bot [data-act=next]').tap(); await R.waitForTimeout(3000);
  console.log('after next: chapters', await R.locator('.chl').count(), '| fullscreen still', await R.evaluate(() => !!document.fullscreenElement));
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(400);
  await R.locator('.bot [data-act=fs]').tap(); await R.waitForTimeout(800);
  console.log('tap again: fullscreen', await R.evaluate(() => !!document.fullscreenElement), '| label', await R.locator('.bot [data-act=fs]').textContent());
  // 실패하면 콘솔에 남기는지 (브라우저가 거절한 경우를 흉내)
  await R.evaluate(() => { Element.prototype.requestFullscreen = function () { return Promise.reject(new TypeError('Fullscreen request denied')); }; });
  await R.locator('.bot [data-act=fs]').tap(); await R.waitForTimeout(500);
  console.log('toast on fail:', await R.locator('.toast').textContent());
  await b.close();
})();
