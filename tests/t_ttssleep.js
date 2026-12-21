// 듣기 예약 꺼짐: (0) 직접 정한 시간 (1) 1시간 뒤 멈춤 (시계를 앞당겨 확인), (2) 이 화 끝까지: 다음 화로 넘어가지 않고 멈춤, 다시 재생하면 다음 화부터
// 듣기 자동 넘김을 미리: 지금 화를 읽는 동안 다음 화를 불러와 번역해 대기열 뒤에 넣어 둠 (화면이 꺼져도 이어 읽게). 알림 막대 정보(Media Session)
const L = require('./lib.js');
const FAKE = `(() => {
  const log = window.__tts = { spoken: [], speakCalls: 0, cancels: 0, rates: [] };
  let q = [], cur = null, voices = [];
  function next() {
    if (cur || !q.length) return;
    cur = q.shift(); const u = cur;
    setTimeout(() => { if (cur !== u) return; log.spoken.push(u.text.slice(0, 30)); u.onstart && u.onstart({}); 
      setTimeout(() => { if (cur !== u) return; cur = null; u.onend && u.onend({}); next(); }, 450); }, 10);
  }
  window.SpeechSynthesisUtterance = function (t) { this.text = t; this.rate = 1; this.lang = ''; this.voice = null; };
  const ss = new EventTarget();
  const t0 = Date.now(); let told = false;
  ss.getVoices = () => (Date.now() - t0 > 400 ? (voices.length ? voices : (voices = [{ voiceURI: 'en1', name: 'English', lang: 'en-US' }, { voiceURI: 'ko1', name: 'Samsung 한국어', lang: 'ko-KR' }, { voiceURI: 'ko2', name: 'Google 한국어', lang: 'ko-KR' }])) : []);
  ss.speak = u => { log.speakCalls++; log.rates.push(u.rate); log.lastVoice = u.voice && u.voice.name; q.push(u); next(); };
  ss.cancel = () => { log.cancels++; const all = (cur ? [cur] : []).concat(q); q = []; cur = null; all.forEach(u => u.onerror && u.onerror({ error: 'interrupted' })); };
  ss.pause = () => {}; ss.resume = () => {};
  Object.defineProperty(ss, 'speaking', { get: () => !!cur }); Object.defineProperty(ss, 'pending', { get: () => q.length > 0 });
  Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true });
  window.__fireVoices = () => ss.dispatchEvent(new Event('voiceschanged'));
})();`;

async function start(ctx) {
  const R = await L.open(ctx, 'http://localhost:8765/zz/c2.html#nvtr1', { auto: 0, pre: 0, v: 2, theme: 'green', ttsAuto: 1 });
  await R.waitForTimeout(3000); await R.evaluate(() => __fireVoices());
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(400);
  await R.locator('.bot [data-act=tts]').tap(); await R.waitForTimeout(200);
  await R.locator('[data-act=ttsPlay]').tap(); await R.waitForTimeout(600);
  await R.locator('[data-act=ttsMore]').tap(); await R.waitForTimeout(200);
  return R;
}
(async () => {
  const { b, ctx } = await L.setup();
  await ctx.addInitScript(FAKE);
  let R = await start(ctx);
  await R.locator('[data-act=ttsSleep][data-v="60"]').tap(); await R.waitForTimeout(300); await R.locator('[data-act=ttsSleep][data-v="c"]').tap(); await R.waitForTimeout(200);
  console.log('직접: default', await R.locator('.tsh').inputValue(), '시간', await R.locator('.tsm').inputValue(), '분');
  await R.locator('.tsh').fill('2'); await R.locator('.tsm').fill('45'); await R.screenshot({ path: '/tmp/sleepc.png' });
  await R.locator('[data-act=ttsSleepGo]').tap(); await R.waitForTimeout(200);
  console.log('직접 2:45 chip:', await R.locator('.tsl').textContent(), '| on', await R.locator('[data-act=ttsSleep].on').textContent(), '| saved', await R.evaluate(() => JSON.parse(localStorage.__gm_nvtrPrefs).ttsSleepC)); await R.locator('[data-act=ttsSleep][data-v="60"]').tap(); await R.waitForTimeout(200);
  console.log('1시간: chip', await R.locator('.tsl').textContent(), '| on', await R.locator('[data-act=ttsSleep].on').textContent());
  const n0 = await R.evaluate(() => __tts.spoken.length);
  await R.evaluate(() => { const real = Date.now; const off = 61 * 60000; Date.now = () => real() + off; });
  await R.waitForTimeout(1500);
  const n1 = await R.evaluate(() => __tts.spoken.length); await R.waitForTimeout(1500); const n2 = await R.evaluate(() => __tts.spoken.length);
  console.log('after 61 min: stopped', n2 === n1, '| play button', await R.locator('[data-act=ttsPlay]').getAttribute('aria-label'), '| chip gone', !(await R.locator('.tsl').count()), '| toast', JSON.stringify(await R.locator('.toast').allTextContents().catch(() => [])));
  await R.close();
  R = await start(ctx);
  await R.locator('[data-act=ttsSleep][data-v="end"]').tap(); await R.waitForTimeout(300);
  console.log('이 화 끝: chip', await R.locator('.tsl').textContent());
  await R.waitForTimeout(12000);
  const secs = await R.locator('section').count(), ch1 = await R.locator('section').first().locator('p.tr, h2.cht').count(), sp = await R.evaluate(() => __tts.spoken.length);
  console.log('end: spoken', sp, '/ first chapter nodes', ch1, '| sections', secs, '| play button', await R.locator('[data-act=ttsPlay]').getAttribute('aria-label'), '| toast', JSON.stringify(await R.locator('.toast').allTextContents().catch(() => [])));
  await R.locator('[data-act=ttsPlay]').tap(); await R.waitForTimeout(700);
  console.log('resume starts at next chapter:', await R.evaluate(() => { const n = document.querySelector('.ttsnow') || [...document.querySelectorAll('*')].map(e => e.shadowRoot).filter(Boolean).map(r => r.querySelector('.ttsnow')).filter(Boolean)[0]; return !!n; }), await R.locator('section').nth(1).locator('.ttsnow').count() === 1);
  await R.locator('[data-act=ttsPlay]').tap(); await R.screenshot({ path: '/tmp/sleep_ui.png' });
  await b.close();
})();
