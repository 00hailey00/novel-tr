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
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));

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
