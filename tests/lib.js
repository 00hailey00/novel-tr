// 시험 도구: 진짜 브라우저(Playwright Chromium)에 가짜 사이트를 열고 유저스크립트를 넣어 돌린다.
// Vertex(번역)와 구글 로그인은 가짜 응답으로 막아 두고, 보낸 요청은 sent에 모은다.
//   setup({mock}) → {b, ctx, sent}   mock(줄, 번호)로 번역 결과를 바꿀 수 있음
//   open(ctx, url, prefs, clear)     페이지를 열고 저장소(GM_*)를 채운 뒤 스크립트 실행
// 시험할 파일은 NVTR_US로 바꿀 수 있음 (기본: 저장소의 novel-tr.user.js)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const US = fs.readFileSync(process.env.NVTR_US || path.join(__dirname, '..', 'novel-tr.user.js'), 'utf8');
const shim = fs.readFileSync(path.join(__dirname, 'shim.js'), 'utf8');

// 가짜 서비스 계정 (시험용으로 그 자리에서 만든 키. 진짜 키가 아님)
const cfgPath = path.join(__dirname, 'out', 'cfg.json');
if (!fs.existsSync(cfgPath)) {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
  fs.writeFileSync(cfgPath, JSON.stringify({ sa: { project_id: 'p', client_email: 'a@p.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }, m: 'gemini-3.8-flash', loc: 'global' }));
}
const cfg = Object.assign(JSON.parse(fs.readFileSync(cfgPath, 'utf8')), { key: 'sk-or-test-not-real-key', m: 'test/model', url: 'https://openrouter.ai/api/v1/chat/completions' });
delete cfg.sa;

// 예전 시험들은 Vertex 모양으로 가짜 응답을 만듦: 그런 경로를 등록하면 OpenRouter 요청도 같은 처리기로 받아
// 요청은 Vertex 모양으로, 응답은 OpenRouter 모양(SSE)으로 바꿔 줌. 처리기가 fallback()하면 그 앞에 등록한 처리기로
// (시험마다 따로 만든 브라우저에도 적용되게 chromium.launch를 감쌈)
function patchCtx(ctx) {
  if (ctx._orp) return; ctx._orp = 1;
  const route0 = ctx.route.bind(ctx), vh = [], orSent = ctx.orSent = [];
  let installed = false;
  ctx.route = async function (pat, h) {
    await route0(pat, h);
    if (!(pat instanceof RegExp) || !/googleapis|aiplatform/.test(pat.source) || /oauth/.test(pat.source)) return;
    vh.push(h);
    if (installed) return; installed = true;
    await route0(/openrouter\.ai\/api\/v1\/chat\/completions/, r => {
      const j = JSON.parse(r.request().postData()); orSent.push(j);
      const vj = { systemInstruction: { parts: [{ text: j.messages[0].content }] }, contents: [{ role: 'user', parts: [{ text: (/의 제목을 자연스러운/.test(j.messages[0].content) && !/^\[제목\]/.test(j.messages[1].content) ? '[제목] ' : '') + j.messages[1].content }] }] }; // 제목만 따로 보내는 요청은 예전 모의 서버가 알아보게 [제목]을 붙임
      const dispatch = k => {
        if (k < 0) return r.abort();
        const fake = {
          request: () => ({ postData: () => JSON.stringify(vj), url: () => 'https://aiplatform.googleapis.com/v1/projects/p/x:streamGenerateContent?alt=sse', method: () => 'POST', headers: () => ({}) }),
          fulfill: o => {
            if ((o.status || 200) >= 300) return r.fulfill({ status: o.status, contentType: 'application/json', headers: CORS, body: JSON.stringify({ error: { code: o.status, message: 'fake error' } }) });
            let b = String(o.body || ''); const m = b.match(/^data:\s*(.*)$/m); if (m) b = m[1];
            let v; try { v = JSON.parse(b); } catch (e) { v = {}; } if (Array.isArray(v)) v = v[0] || {};
            const c = v.candidates && v.candidates[0], txt = c && c.content && c.content.parts ? c.content.parts.filter(p => !p.thought).map(p => p.text || '').join('') : '';
            const fr = !c ? 'content_filter' : /SAFETY|PROHIBITED|BLOCKLIST|OTHER|RECITATION/.test(c.finishReason || '') ? 'content_filter' : c.finishReason === 'MAX_TOKENS' ? 'length' : 'stop';
            const ev = 'data: ' + JSON.stringify({ choices: [{ delta: { content: txt }, finish_reason: null }] }) + '\n\ndata: ' + JSON.stringify({ choices: [{ delta: { content: '' }, finish_reason: fr }] }) + '\n\ndata: [DONE]\n\n';
            return r.fulfill({ status: 200, contentType: 'text/event-stream', headers: CORS, body: ev });
          },
          fallback: () => dispatch(k - 1), continue: () => dispatch(k - 1), abort: () => r.abort()
        };
        return vh[k](fake);
      };
      return dispatch(vh.length - 1);
    });
  };
}
{
  const ol = chromium.launch.bind(chromium);
  chromium.launch = async (...a) => { const b = await ol(...a); const nc = b.newContext.bind(b); b.newContext = async (...x) => { const c = await nc(...x); patchCtx(c); return c; }; return b; };
}

const defMock = (l, i) => l.startsWith('[제목]') ? '[제목] 제' + ((l.match(/\d+/) || [0])[0] | 0) + '화 번역 제목' : '번역된 문단입니다 ' + i;
const CORS = { 'access-control-allow-origin': '*' };

async function setup(opts) {
  opts = opts || {};
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  const sent = [];
  await ctx.route(/oauth2\.googleapis\.com/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ access_token: 't', expires_in: 3600 }) }));
  await ctx.route(/googleapis\.com\/v1\/projects/, r => {
    const j = JSON.parse(r.request().postData());
    const t = j.contents[0].parts[0].text, sys = (j.systemInstruction && j.systemInstruction.parts[0].text) || '';
    sent.push({ t, sys });
    const out = t.split('\n').map(opts.mock || defMock).join('\n');
    const body = JSON.stringify({ candidates: [{ content: { parts: [{ text: out }] }, finishReason: 'STOP' }] });
    if (/alt=sse/.test(r.request().url())) r.fulfill({ status: 200, contentType: 'text/event-stream', headers: CORS, body: 'data: ' + body + '\n\n' });
    else r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body });
  });
  return { b, ctx, sent };
}

async function open(ctx, url, prefs, clear) {
  const R = await ctx.newPage();
  R.on('pageerror', e => console.log('ERR', e.message));
  await R.goto(url);
  await R.evaluate(([c, p, clr]) => {
    if (clr) localStorage.clear();
    localStorage.setItem('__gm_cfg', JSON.stringify(c));
    localStorage.setItem('__gm_nvtrPrefs', JSON.stringify(p || { auto: 0, pre: 0, v: 2, theme: 'green' }));
  }, [cfg, prefs, clear !== false]);
  await R.evaluate(s => eval(s), shim + US);
  return R;
}

module.exports = { setup, open, US, shim, cfg };
