// 半夏小說(xbanxia): 목차는 div.book-list, 화 페이지 제목은 h1#nr_title, 목차 링크는 breadcrumb
const L = require('./lib.js');
const { spawn } = require('child_process');
(async () => {
  require('child_process').execFileSync('python3', [__dirname + '/xb_src/gen.py', '/tmp/xbsite']);
  const srv = spawn('python3', ['-m', 'http.server', '8777', '--directory', '/tmp/xbsite']); await new Promise(z => setTimeout(z, 800));
  const { b, ctx } = await L.setup({});
  const R = await L.open(ctx, 'http://localhost:8777/books/64656/14452855.html#nvtr1');
  await R.waitForTimeout(4000);
  console.log('head:', (await R.locator('.chap h2, h2.cht').first().textContent().catch(() => '')).trim(), '| top title:', await R.title());
  console.log('book:', await R.evaluate(() => Object.values(JSON.parse(localStorage.__gm_lib || '{}')).filter(w => w && w.book).map(w => w.book + ' | toc ' + w.toc.replace(/.*8777/, '')).join(';')));
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=toc]').tap();
  await R.waitForSelector('.row[data-act=open]', { timeout: 30000 }).catch(() => {});
  await R.waitForTimeout(1500);
  const rows = await R.locator('.row[data-act=open]').evaluateAll(es => es.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  console.log('rows:', rows.length); console.log(rows.slice(0, 6).join('\n')); console.log('...'); console.log(rows.slice(85, 95).join('\n')); console.log('...'); console.log(rows.slice(-3).join('\n'));
  console.log('msg:', await R.locator('.tgap, .empty').allTextContents());
  await b.close(); srv.kill();
})();
