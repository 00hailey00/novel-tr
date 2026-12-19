// 실제 foxaholic 작품 페이지 소스로 목차: 목록이 페이지에 들어 있음, 잠긴 화(href="#")는 빼고 1화부터 30화까지 (18.1, 18.2 같은 나뉜 화 포함)
const L = require('./lib.js');
const { spawn } = require('child_process');
(async () => {
  const srv = spawn('python3', [__dirname + '/md/srv6.py']); await new Promise(z => setTimeout(z, 800));
  const { b, ctx } = await L.setup({});
  const R = await L.open(ctx, 'http://localhost:8776/novel/second-gen-immortal-tiger-parenting-his-dad-live/17/#nvtr1');
  await R.waitForTimeout(2500);
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap();
  await R.waitForSelector('.row[data-act=open]', { timeout: 30000 });
  const rows = await R.locator('.row[data-act=open]').evaluateAll(es => es.map(e => e.dataset.u.replace(/.*live\//, '')));
  console.log('rows:', rows.length, '| first:', rows[0], '| last:', rows[rows.length - 1], '| locked shown:', rows.some(u => u === '' || u.endsWith('#')));
  console.log('order:', rows.join(' '));
  console.log('labels:', (await R.locator('.row[data-act=open]').allTextContents()).slice(16, 24).map(t => t.replace(/\s+/g, ' ').trim()).join(' / '));
  await b.close(); srv.kill();
})();
