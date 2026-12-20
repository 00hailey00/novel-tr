// 듣기(TTS): 가짜 speechSynthesis로 동작 순서 확인 (시험 환경엔 음성 엔진이 없음)
const L = require('./lib.js');
const FAKE = `(() => {
  const log = window.__tts = { spoken: [], speakCalls: 0, cancels: 0, rates: [] };
  let q = [], cur = null, voices = [];
  function next() {
    if (cur || !q.length) return;
    if (log.cancels < (window.__stuckUntil || 0)) return;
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
(async () => {
  const { b, ctx } = await L.setup();
  await ctx.addInitScript(FAKE);
  for (const [name, until] of [['멈춤 없음', 0], ['한 번 다시 하면 됨', 2], ['두 번 다시 해야 됨', 3], ['끝내 안 됨', 99]]) {
    await ctx.addInitScript('window.__stuckUntil = ' + until);
    const R = await L.open(ctx, 'http://localhost:8765/zz/c2.html#nvtr1', { auto: 0, pre: 0, v: 2, theme: 'green' });
    await R.evaluate(u => { window.__stuckUntil = u; }, until);
    await R.waitForTimeout(3000); await R.evaluate(() => __fireVoices());
    await R.touchscreen.tap(195, 400); await R.waitForTimeout(400);
    await R.locator('.bot [data-act=tts]').tap(); await R.waitForTimeout(300);
    await R.locator('[data-act=ttsPlay]').tap(); await R.waitForTimeout(10500);
    const t = await R.evaluate(() => __tts);
    console.log(name + ': spoken', t.spoken.length, '| cancels', t.cancels, '| last voice', t.lastVoice, '| toast', JSON.stringify(await R.locator('.toast').allTextContents().catch(() => [])), '| playing btn', await R.locator('[data-act=ttsPlay]').getAttribute('aria-label'));
    await R.close();
  }
  await b.close();
})();
