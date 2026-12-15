// 한 화가 '(第1页)', '(第2页)'… 스크립트가 그림 버튼 주소를 넣는 360xs식 페이지로 나뉘고 페이지 주소가 제각각인 사이트: 다음 화로 건너뛰지 말고 페이지를 이어서
const L = require('./lib.js');
(async () => {
  const { b, ctx, sent } = await L.setup();
  const R = await L.open(ctx, 'http://localhost:8765/js360/u8jzPde0IgxLd6GncfBA.html#nvtr1', { auto: 1, pre: 0, v: 2, theme: 'green' });
  await R.waitForTimeout(3000);
  for (let i = 0; i < 8; i++) { await R.evaluate(() => { const s = document.querySelector('#nvtr-host') ? null : null; }); await R.mouse.wheel(0, 20000); await R.waitForTimeout(2500); }
  const order = []; sent.forEach(x => { const m = x.t.match(/标记(\d)页(\d)/); if (m && order[order.length - 1] !== m[1] + '-' + m[2]) order.push(m[1] + '-' + m[2]); });
  console.log('translated order:', order.join(' '));
  console.log('labels:', (await R.locator('.chl').allTextContents()).join(' | '));
  console.log('titles:', (await R.locator('.cht').allTextContents()).join(' | '));
  await b.close();
})();
