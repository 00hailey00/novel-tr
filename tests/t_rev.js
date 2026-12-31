// 글자와 문단 순서를 거꾸로 적어 둔 복사 방지(oop.tw): 바로 돌려서 보냄. 처음 연 화(화면)와 다음 화(뒤에서 받아 옴) 둘 다
const L = require('./lib.js');
let N = 1;
const S = i => '王浩看著測試器說了' + N + '和' + i + '兩個數字，心裡很緊張。';
const Q = i => '「你說的是' + N + '和' + i + '這兩個數嗎？」';
const rv = s => Array.from(s).reverse().join('');
function page(n) {
  N = n;
  const normal = Array.from({ length: 8 }, (_, i) => '<p>' + (i % 3 === 2 ? Q(i) : S(i)) + '</p>').join('');
  const tail = Array.from({ length: 6 }, (_, i) => i + 8).map(i => i % 3 === 2 ? Q(i) : S(i)).map(rv).reverse().map(s => '<p>' + s + '</p>').join('');
  return '<html><head><meta charset="utf-8"><title>第' + n + '章</title></head><body><h1>第' + n + '章</h1><div id="content">' + normal + '<div class="r">' + tail + '</div></div>' +
    '<a href="/rv/c' + (n + 1) + '.html">下一章</a></body></html>';
}
(async () => {
  const { b, ctx } = await L.setup({});
  await ctx.route(/\/rv\/c(\d)\.html/, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: page(+r.request().url().match(/c(\d)/)[1]) }));
  const sent = [];
  await ctx.route(/openrouter\.ai\/api\/v1\/chat\/completions/, r => {
    const j = JSON.parse(r.request().postData()), ls = j.messages[1].content.split('\n');
    if (!/의 제목을 자연스러운/.test(j.messages[0].content)) sent.push(ls);
    const out = /의 제목을 자연스러운/.test(j.messages[0].content) ? '제1화' : ls.map((l, i) => '번역 ' + i).join('\n');
    r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: 'data: ' + JSON.stringify({ choices: [{ delta: { content: out }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n' });
  });
  const wantOf = n => { N = n; return Array.from({ length: 14 }, (_, i) => i % 3 === 2 ? Q(i) : S(i)).join('\n'); };
  const want0 = Array.from({ length: 14 }, (_, i) => i % 3 === 2 ? Q(i) : S(i)).join('\n');
  const R = await L.open(ctx, 'http://localhost:8765/rv/c1.html#nvtr1'); await R.waitForTimeout(4000);
  console.log('first chapter sent in order:', sent.flat().slice(0, 14).join('\n') === wantOf(1));
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); await R.locator('.bot [data-act=next]').tap(); await R.waitForTimeout(4000);
  console.log('headings', (await R.locator('.cht').allTextContents()).join(' / '), '| er', (await R.locator('.er').allTextContents()).join(' '));
  console.log('next chapter sent in order:', sent.flat().slice(14, 28).join('\n') === wantOf(2), '| lines', sent.flat().length);
  await b.close();
})();
