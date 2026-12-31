// 제목 줄을 안 보냈는데 모델이 첫 문단에 '[제목]'을 붙여 옴: 제목 자리에 본문이 뜨거나 첫 문단이 사라지면 안 됨
const L = require('./lib.js');
const P = '那天夜里，他独自走在城外的小路上，风吹得树叶沙沙作响，远处传来几声狗叫。';
(async () => {
  const { b, ctx } = await L.setup({});
  await ctx.route(/\/tp\/c(\d)\.html/, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<html><head><meta charset="utf-8"><title>第1章 夜路</title></head><body><h1>第1章 夜路</h1><div id="content">' + Array.from({ length: 20 }, (_, i) => '<p>' + P + i + '</p>').join('') + '</div></body></html>' }));
  let titleSlow = 0;
  await ctx.route(/openrouter\.ai\/api\/v1\/chat\/completions/, async r => {
    const j = JSON.parse(r.request().postData()), ls = j.messages[1].content.split('\n');
    const titleOnly = /의 제목을 자연스러운/.test(j.messages[0].content);
    if (titleOnly && titleSlow) await new Promise(o => setTimeout(o, titleSlow));
    const out = titleOnly ? '제1화 밤길' : ls.map((l, i) => (i === 0 ? '[제목] ' : '') + '그날 밤 그는 홀로 성 밖 오솔길을 걸었다 ' + i).join('\n');
    r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: 'data: ' + JSON.stringify({ choices: [{ delta: { content: out }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n' });
  });
  titleSlow = 4000;
  let R = await L.open(ctx, 'http://localhost:8765/tp/c1.html#nvtr1'); await R.waitForTimeout(2500);
  console.log('while title pending: heading', await R.locator('.cht').first().textContent());
  await R.waitForTimeout(5000);
  const ps = await R.locator('p.tr').allTextContents();
  console.log('heading:', await R.locator('.cht').first().textContent(), '| paras', ps.length, '| first', ps[0]);
  await b.close();
})();
