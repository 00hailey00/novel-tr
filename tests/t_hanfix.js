// 번역에 한자가 남은 줄: 용어집에 있는 말은 요청 없이 바꾸고, 남은 줄만 짧게 한 번 더 받아 고침
const L = require('./lib.js');
(async () => {
  const { b, ctx } = await L.setup({});
  const reqs = [];
  await ctx.route(/openrouter\.ai\/api\/v1\/chat\/completions/, r => {
    const j = JSON.parse(r.request().postData()), sys = j.messages[0].content, t = j.messages[1].content; reqs.push({ fix: /덜 번역된 채/.test(sys), lines: t.split('\n').length, t });
    let out;
    if (/덜 번역된 채/.test(sys)) out = t.split('\n').map(l => l.replace('王爺', '왕야')).join('\n');
    else out = t.split('\n').map((l, i) => l.startsWith('[제목]') ? '[제목] 제1화 시작' : i === 1 ? '王爺가 측비를 위해 시녀를 장살했다.' : i === 2 ? '小姐는 웃었다.' : '번역된 문단 ' + i).join('\n');
    r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: 'data: ' + JSON.stringify({ choices: [{ delta: { content: out }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n' });
  });
  L.cfg.gs = [{ n: '기본', on: 1, t: '小姐=아가씨' }];
  const R = await L.open(ctx, 'http://localhost:8765/zh/c1.html#nvtr1', null, false); await R.waitForTimeout(6000);
  const ps = await R.locator('p.tr').allTextContents();
  console.log('para1:', ps[0], '| para2:', ps[1], '| han left in chapter:', ps.some(p => /[\u3400-\u9fff]/.test(p)));
  console.log('requests:', reqs.length, '| fix requests:', reqs.filter(q => q.fix).length, '| lines sent in fix:', reqs.filter(q => q.fix).map(q => q.lines).join(','), '| glossary term sent to fix:', reqs.some(q => q.fix && q.t.indexOf('小姐') >= 0));
  await b.close();
})();
