// 번역 버튼: 짧게 누르면 이 페이지 번역, 꾹 누르면(0.6초) 서재, 끌면 자리만 옮김
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  const R = await L.open(ctx, 'http://localhost:8765/zh/c1.html#nvtr1'); await R.waitForTimeout(4000); await R.close(); // 서재에 작품 하나
  const P = await ctx.newPage(); P.on('pageerror', e => console.log('ERR', e.message));
  await P.goto('http://localhost:8765/zh/c2.html');
  await P.evaluate(c => { localStorage.setItem('__gm_cfg', JSON.stringify(c)); }, L.cfg);
  await P.evaluate(s => eval(s), L.shim + L.US); await P.waitForTimeout(2500);
  const box = await P.evaluate(() => { const d = [...document.body.children].filter(x => x.style && x.style.position === 'fixed' && x.style.zIndex === '2147483646')[0]; if (!d) return null; const r = d.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  console.log('launcher:', !!box);
  async function press(ms) {
    const pp = ctx.waitForEvent('page', { timeout: 3000 }).catch(() => null);
    await P.mouse.move(box.x, box.y); await P.mouse.down(); await P.waitForTimeout(ms); await P.mouse.up();
    return pp;
  }
  let np = await press(900);
  console.log('long press -> new tab:', np && np.url().replace(/^.*\//, ''));
  if (np) {
    await np.waitForLoadState(); await np.evaluate(c => { localStorage.setItem('__gm_cfg', JSON.stringify(c)); localStorage.setItem('__gm_nvtrPrefs', JSON.stringify({ auto: 0, pre: 0, v: 2, theme: 'green' })); }, L.cfg);
    await np.evaluate(s => eval(s), L.shim + L.US); await np.waitForTimeout(2000);
    console.log('  library shown:', await np.title(), '| cards', await np.locator('[data-act=open]').count(), '| chapter translated', await np.locator('p.tr').count());
    await np.close();
  }
  np = await press(100);
  console.log('short tap -> new tab:', np && np.url().replace(/^.*\//, '').replace(/\d+$/, 'N'));
  await b.close();
})();
