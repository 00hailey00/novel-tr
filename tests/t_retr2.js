// 문단 다시 번역: 그 문단의 원문만 보내고, 옆 문단과 같은 번역이 나오면 바꾸지 않음 (똑같은 문단이 두 개 생기던 문제)
const L = require('./lib.js');
const W = ['하늘', '바다', '산길', '들판', '강물', '숲속', '골목', '시장', '궁궐', '사막', '호수'];
const T = ['하늘이 맑게 갠 아침 왕호는 길을 나섰다', '바닷바람이 거세게 불어와 돛이 찢어졌다', '산길 끝에 낡은 오두막 한 채가 서 있었다', '들판의 보리가 누렇게 익어 고개를 숙였다', '강물 소리에 잠이 깬 소녀가 창을 열었다', '숲속에서 늑대 울음이 길게 메아리쳤다', '좁은 골목 안쪽에 국숫집 등불이 켜졌다', '시장 상인들이 앞다투어 값을 외쳤다', '궁궐 담장 너머로 북소리가 울려 퍼졌다', '사막의 모래 언덕이 붉은 노을에 물들었다', '호숫가 버드나무 아래 노인이 낚싯대를 드리웠다'];
const K = n => T[n];
const S = i => '王浩看著測試器說了第' + i + '個數字，心裡很緊張，不知道該怎麼辦。';
(async () => {
  const { b, ctx } = await L.setup({});
  await ctx.route(/\/rt\/c1\.html/, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<html><head><meta charset="utf-8"><title>第1章</title></head><body><h1>第1章</h1><div id="content">' + Array.from({ length: 10 }, (_, i) => '<p>' + S(i) + '</p>').join('') + '</div></body></html>' }));
  let mode = 'ok', retrPrompt = '', retrN = 0;
  await ctx.route(/openrouter\.ai\/api\/v1\/chat\/completions/, r => {
    const j = JSON.parse(r.request().postData()), sys = j.messages[0].content, u = j.messages[1].content;
    let out;
    if (/의 제목을 자연스러운/.test(sys)) out = '제1화';
    else if (/\[이 문단 원문\]만/.test(sys)) { retrPrompt = u; const n = +u.match(/\[이 문단 원문\]\n[^\n]*?第(\d+)個/)[1]; out = mode === 'same' ? (j.temperature < 1 ? (u.match(/\[지금 번역\]\n([^\n]*)/) || [])[1] : '처음부터 다르게 고쳐 쓴 ' + K(n)) : mode === 'stuck' ? (u.match(/\[지금 번역\]\n([^\n]*)/) || [])[1] : K(mode === 'dup' ? n + 1 : n) + (mode === 'dup' ? '' : ' 다시'); retrN++; }
    else out = u.split('\n').map(l => { const n = +(l.match(/第(\d+)個/) || [0, 0])[1]; return n === 4 ? '이상한 번역 문단' : K(n); }).join('\n');
    r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: 'data: ' + JSON.stringify({ choices: [{ delta: { content: out }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n' });
  });
  const R = await L.open(ctx, 'http://localhost:8765/rt/c1.html#nvtr1'); await R.waitForTimeout(4000);
  async function retr() {
    const p = R.locator('p.tr').nth(4), bb = await p.boundingBox();
    await R.mouse.move(bb.x + 40, bb.y + 8); await R.mouse.down(); await R.waitForTimeout(800); await R.mouse.up(); await R.waitForTimeout(500);
    await R.locator('[data-act=paraRetr]').tap(); await R.waitForTimeout(2500);
    return (await R.locator('p.tr').allTextContents());
  }
  mode = 'dup'; let ps = await retr();
  console.log('model gives next paragraph: kept', ps[4], '| toast', await R.locator('.toast').textContent());
  mode = 'ok'; ps = await retr();
  console.log('sends only this source:', /\[이 문단 원문\]\n[^\n]*第4個/.test(retrPrompt), '| prev/next given', /\[앞 원문\]\n[^\n]*第3個/.test(retrPrompt) && /\[뒤 원문\]\n[^\n]*第5個/.test(retrPrompt), '| whole chunk sent', /第8個/.test(retrPrompt));
  console.log('after:', ps[4], '| duplicates', ps.length - new Set(ps).size, '| toast', await R.locator('.toast').textContent());
  mode = 'same'; retrN = 0; ps = await retr();
  console.log('model repeats once: requests', retrN, '| after', ps[4]);
  mode = 'stuck'; retrN = 0; ps = await retr();
  console.log('model always repeats: requests', retrN, '| toast', await R.locator('.toast').textContent());
  await b.close();
})();
