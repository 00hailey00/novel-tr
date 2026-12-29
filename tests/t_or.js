// OpenRouter 연결: 요청 모양(데이터 정책, 추론 끔, 키), 데이터 정책에 맞는 업체가 없으면 멈춤, 추론을 끌 수 없는 모델,
// 번역해 둔 화는 다시 안 부름, 실패하면 그 덩어리만 다시, 막히는 화는 요청 수 상한, 오류 문구와 화면에 키나 본문이 없음
const L = require('./lib.js');
const P = '那天夜里，他独自走在城外的小路上，风吹得树叶沙沙作响，远处传来几声狗叫，他停下脚步回头看了一眼，什么也没有看见。';
function page(n, k) { return '<html><head><meta charset="utf-8"><title>第' + n + '章 夜路</title></head><body><h1>第' + n + '章 夜路</h1><div id="content">' + Array.from({ length: k }, (_, i) => '<p>' + P + i + '</p>').join('') + '</div></body></html>'; }
function sse(txt, fr) { return 'data: ' + JSON.stringify({ choices: [{ delta: { content: txt }, finish_reason: null }] }) + '\n\ndata: ' + JSON.stringify({ choices: [{ delta: { content: '' }, finish_reason: fr || 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) + '\n\ndata: [DONE]\n\n'; }
const ok = j => sse(j.messages[1].content.split('\n').map((l, i) => l.startsWith('[제목]') ? '[제목] 제1화 밤길' : '그날 밤 그는 홀로 길을 걸었다 ' + i).join('\n'));
(async () => {
  const { b, ctx } = await L.setup({});
  let mode = 'ok', reqs = [], heads = [];
  await ctx.route(/\/ortest\/c(\d+)\.html/, r => { const n = +r.request().url().match(/c(\d+)\.html/)[1]; r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: page(n, n === 9 ? 6 : 60) }); });
  await ctx.route(/openrouter\.ai\/api\/v1\/chat\/completions/, r => {
    const j = JSON.parse(r.request().postData()); reqs.push(j); heads.push(r.request().headers().authorization);
    const C = { 'access-control-allow-origin': '*' };
    if (mode === 'policy') return r.fulfill({ status: 404, contentType: 'application/json', headers: C, body: JSON.stringify({ error: { code: 404, message: 'No endpoints found matching your data policy (Zero data retention). Configure: https://openrouter.ai/settings/privacy' } }) });
    if (mode === 'mandatory' && j.reasoning.effort === 'none') return r.fulfill({ status: 400, contentType: 'application/json', headers: C, body: JSON.stringify({ error: { code: 400, message: 'Reasoning is mandatory for this endpoint and cannot be disabled.' } }) });
    if (mode === 'fail2' && /0 *$|^[^\n]*\n/.test('') ) { }
    if (mode === 'fail2' && j.messages[1].content.indexOf(P + '30') >= 0 && !global.fixed) return r.fulfill({ status: 500, contentType: 'application/json', headers: C, body: JSON.stringify({ error: { code: 500, message: 'Internal error ' + j.messages[1].content.slice(0, 50) } }) });
    if (mode === 'block') return r.fulfill({ status: 200, contentType: 'text/event-stream', headers: C, body: sse('', 'content_filter') });
    r.fulfill({ status: 200, contentType: 'text/event-stream', headers: C, body: ok(j) });
  });
  const go = async (n, clear) => { const R = await L.open(ctx, 'http://localhost:8765/ortest/c' + n + '.html#nvtr' + Date.now(), null, clear); await R.waitForTimeout(6000); return R; };
  // 1) 요청 모양, 덩어리 수
  let R = await go(1, true);
  const j0 = reqs[0];
  console.log('requests for 60-paragraph chapter:', reqs.length, '| model', j0.model, '| provider', JSON.stringify(j0.provider), '| reasoning', JSON.stringify(j0.reasoning), '| stream', j0.stream, '| auth ok', heads[0] === 'Bearer sk-or-test-not-real-key');
  const sysLen = j0.messages[0].content.length, inLen = reqs.reduce((a, q) => a + q.messages[1].content.length, 0);
  console.log('system prompt share of input:', Math.round(100 * sysLen * reqs.length / (sysLen * reqs.length + inLen)) + '%');
  console.log('key in page html:', (await R.content()).indexOf('sk-or-test') >= 0);
  await R.close();
  // 2) 번역해 둔 화는 다시 안 부름
  reqs = []; R = await go(1, false); console.log('reopen translated chapter: requests', reqs.length, '| paras', await R.locator('p.tr').count()); await R.close();
  // 3) 데이터 정책에 맞는 업체 없음: 한 번만 묻고 멈춤, 조건을 풀어 다시 보내지 않음
  mode = 'policy'; reqs = []; R = await go(2, false);
  console.log('policy: requests', reqs.length, '| all with zdr', reqs.every(q => q.provider.zdr === true && q.provider.data_collection === 'deny'), '| msg', (await R.locator('.er').first().textContent({ timeout: 2000 }).catch(() => '')).slice(0, 80), '| settings btn', await R.locator('[data-act=api]').count());
  await R.close();
  // 4) 추론을 끌 수 없는 모델: none → minimal, 다음부터는 바로 minimal
  mode = 'mandatory'; reqs = []; R = await go(3, false);
  console.log('mandatory: efforts', reqs.slice(0, 3).map(q => q.reasoning.effort).join(','), '| translated', await R.locator('p.tr').count() > 0, '| remembered', await R.evaluate(() => JSON.stringify(JSON.parse(localStorage.__gm_cfg).rlv)));
  await R.close();
  // 5) 한 덩어리만 실패: 끝난 덩어리는 저장, 다시 하면 실패한 덩어리만
  mode = 'fail2'; reqs = []; R = await go(4, false); await R.waitForTimeout(12000);
  const firstN = reqs.length, errTxt = await R.locator('.er').first().textContent({ timeout: 2000 }).catch(() => '');
  console.log('one chunk fails: requests', firstN, '| error shows source text', errTxt.indexOf('那天') >= 0 || errTxt.indexOf('그날') >= 0, '| msg', errTxt.slice(0, 60));
  global.fixed = true; await R.close(); reqs = [];
  R = await go(4, false); await R.waitForTimeout(3000);
  console.log('  reopen after failure: requests', reqs.length, '(only the failed chunk)', '| paras', await R.locator('p.tr').count());
  await R.close();
  // 6) 끝까지 막히는 화: 요청 수 상한
  mode = 'block'; reqs = []; R = await go(9, false); await R.waitForTimeout(25000);
  console.log('always blocked (6 paragraphs): requests', reqs.length, '| state', (await R.locator('.er').first().textContent({ timeout: 2000 }).catch(() => 'no error')).slice(0, 60), '| paras', await R.locator('p.tr').count());
  await b.close();
})();
