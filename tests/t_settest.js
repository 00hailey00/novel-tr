// 설정 페이지의 '연결 테스트': 요청은 한 번만 가야 함 (예전엔 준비 안 된 값 때문에 처음부터 다른 지역 서버 2곳에도 보냄)
const L = require('./lib.js');
(async () => {
  const { b, ctx, sent } = await L.setup();
  const urls = [];
  ctx.on('request', r => { if (/openrouter\.ai/.test(r.url())) urls.push(r.url().replace(/^https:\/\/([^/]+).*/, '$1')); });
  await ctx.route('https://00hailey00.github.io/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><meta name=viewport content="width=device-width"><div id=app></div>' }));
  const S = await ctx.newPage(); S.on('pageerror', e => console.log('ERR', e.message));
  await S.goto('https://00hailey00.github.io/novel-tr/settings.html');
  await S.evaluate(c => localStorage.setItem('__gm_cfg', JSON.stringify(c)), L.cfg);
  await S.evaluate(s => eval(s), L.shim + L.US); await S.waitForTimeout(500);
  await S.locator('#test').click(); await S.waitForTimeout(2500);
  console.log('api hosts:', urls.join(', '), '| msg:', await S.locator('#msg').textContent());
  await b.close();
})();
