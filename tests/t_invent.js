// 모델이 번역 대신 지어낸 글: (1) 첫 문단이 길어도 제목만 따로 보내지 않음 (2) 원문보다 지나치게 길면 다시 요청하고, 그래도 길면 실패로
const L = require('./lib.js');
const P = '那天夜里，他独自走在城外的小路上，风吹得树叶沙沙作响，远处传来几声狗叫。';
function page(first) { return '<html><head><meta charset="utf-8"><title>第1章 夜路</title></head><body><h1>第1章 夜路</h1><div id="content"><p>' + P.repeat(first) + '</p>' + Array.from({ length: 30 }, (_, i) => '<p>' + P + i + '</p>').join('') + '</div></body></html>'; }
(async () => {
  const { b, ctx } = await L.setup({});
  let mode = 'normal', reqs = [];
  await ctx.route(/\/inv\/c(\d)\.html/, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: page(40) }));
  await ctx.route(/openrouter\.ai\/api\/v1\/chat\/completions/, r => {
    const j = JSON.parse(r.request().postData()), t = j.messages[1].content, ls = t.split('\n'); reqs.push(ls);
    const titleOnly = ls.length === 1 && ls[0].startsWith('[제목]');
    let out;
    if (titleOnly || (mode === 'invent' && !/지어냈다/.test(j.messages[0].content)) || mode === 'always') out = '[제목] 제1화 밤길\n' + '그날 밤 그는 낯선 마을에 도착해 오래된 여관 문을 두드렸다. 주인은 그를 수상하게 여겼지만 방을 내주었다. '.repeat(120);
    else out = ls.map((l, i) => l.startsWith('[제목]') ? '[제목] 제1화 밤길' : '그날 밤 그는 홀로 성 밖 오솔길을 걸었다 ' + i + (l.length > 500 ? ' 바람이 불었다'.repeat(Math.round(l.length / 12)) : '')).join('\n');
    r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: 'data: ' + JSON.stringify({ choices: [{ delta: { content: out }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n' });
  });
  let R = await L.open(ctx, 'http://localhost:8765/inv/c1.html#nvtr1'); await R.waitForTimeout(6000);
  console.log('long first paragraph: title-only requests', reqs.filter(ls => ls.length === 1 && ls[0].startsWith('[제목]')).length, '| first request lines', reqs[0].length, '| invented text shown', (await R.locator('p.tr').allTextContents()).some(p => /여관/.test(p)));
  await R.close();
  mode = 'invent'; reqs = []; R = await L.open(ctx, 'http://localhost:8765/inv/c2.html#nvtr2', null, false); await R.waitForTimeout(6000);
  console.log('invents once: requests', reqs.length, '| invented text shown', (await R.locator('p.tr').allTextContents()).some(p => /여관/.test(p)), '| paras', await R.locator('p.tr').count());
  await R.close();
  mode = 'always'; reqs = []; R = await L.open(ctx, 'http://localhost:8765/inv/c3.html#nvtr3', null, false); await R.waitForTimeout(20000);
  console.log('always invents: requests', reqs.length, '| invented text shown', (await R.locator('p.tr').allTextContents()).some(p => /여관/.test(p)), '| error', (await R.locator('.er').first().textContent({ timeout: 2000 }).catch(() => 'none')).slice(0, 60));
  await b.close();
})();
