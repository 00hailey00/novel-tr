// 본문을 못 읽어 '찾은 원문 1줄'이 되던 경우들: (1) 부모 글자 크기 0 + 문단마다 크기 다시 줌 (화면/뒤에서 받아 옴)
// (2) 문단 구분 없이 한 줄로 붙은 본문 (3) 숨긴 가짜 글자는 계속 빠져야 함 (4) 본문 상자 안쪽 상자가 크기 0이고 문단이 크기를 다시 줌
const L = require('./lib.js');
const S = (n, i) => '王浩看著測試器說了' + n + '和' + i + '兩個數字，心裡很緊張。';
function page(n) {
  const body = n === 3
    ? '<div id="content">' + Array.from({ length: 30 }, (_, i) => S(n, i)).join('') + '</div>'
    : '<style>.w{font-size:0}.w p{font-size:16px}.j{font-size:0}</style><div id="content"><div class="w"' + (n === 2 ? ' style="font-size:0"' : '') + '>' +
      Array.from({ length: 12 }, (_, i) => '<p' + (n === 2 ? ' style="font-size:16px"' : '') + '>' + S(n, i).replace('，', '<span class="j" style="font-size:0">偷</span>，') + '</p>').join('') + '</div></div>';
  return '<html><head><meta charset="utf-8"><title>第' + n + '章</title></head><body><h1>第' + n + '章</h1>' + body + '<a href="/fz/c' + (n + 1) + '.html">下一章</a></body></html>';
}
(async () => {
  const { b, ctx } = await L.setup({});
  await ctx.route(/\/fz\/c(\d)\.html/, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: page(+r.request().url().match(/c(\d)/)[1]) }));
  const sent = [];
  await ctx.route(/openrouter\.ai\/api\/v1\/chat\/completions/, r => {
    const j = JSON.parse(r.request().postData()), ls = j.messages[1].content.split('\n'), t = /의 제목을 자연스러운/.test(j.messages[0].content);
    if (!t) sent.push(...ls);
    r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: 'data: ' + JSON.stringify({ choices: [{ delta: { content: t ? '제1화' : ls.map((l, i) => '번역 ' + i).join('\n') }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n' });
  });
  const R = await L.open(ctx, 'http://localhost:8765/fz/c1.html#nvtr1'); await R.waitForTimeout(4000);
  const of = n => sent.filter(l => l.includes('說了' + n + '和'));
  console.log('fs0 parent, page: lines', of(1).length, '| junk', of(1).some(l => /偷/.test(l)));
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300);
  await R.locator('.bot [data-act=next]').tap(); await R.waitForTimeout(4000);
  console.log('fs0 parent, fetched: lines', of(2).length, '| junk', of(2).some(l => /偷/.test(l)));
  await R.close(); const R3 = await L.open(ctx, 'http://localhost:8765/fz/c3.html#nvtr3', null, false); await R3.waitForTimeout(4000);
  console.log('one long line: lines', of(3).length, '| all text kept', of(3).join('').length === Array.from({ length: 30 }, (_, i) => S(3, i)).join('').length, '| errors', await R3.locator('.er').count());
  await b.close();
})();
