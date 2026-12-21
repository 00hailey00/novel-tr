// 사이트가 주소 뒤 #nvtr를 지우는 경우(구글 등): '이 페이지 번역하기'를 막 누른 탭이면 번역 화면(본문이 없으면 서재)이 떠야 함
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  for (const [name, flag] of [['방금 누름', true], ['표시 없음', false]]) {
    const P = await ctx.newPage(); P.on('pageerror', e => console.log('ERR', e.message));
    await P.goto('http://localhost:8765/empty.html');
    await P.evaluate(([c, f]) => {
      window.name = 'nvtrReader';
      localStorage.setItem('__gm_cfg', JSON.stringify(c)); localStorage.setItem('__gm_nvtrPrefs', JSON.stringify({ auto: 0, pre: 0, v: 2, theme: 'green' }));
      if (f) localStorage.setItem('__gm_launch', JSON.stringify({ h: location.hostname, t: Date.now() })); else localStorage.removeItem('__gm_launch');
    }, [L.cfg, flag]);
    await P.evaluate(s => eval(s), L.shim + L.US); await P.waitForTimeout(2500);
    console.log(name + ': reader', await P.locator('.bot').count() > 0, '| title', await P.title(), '| flag left', await P.evaluate(() => localStorage.getItem('__gm_launch') !== null));
    await P.close();
  }
  await b.close();
})();
