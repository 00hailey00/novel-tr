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

(async () => {
  const { b, ctx } = await L.setup();
  await ctx.addInitScript(FAKE);
  const R = await L.open(ctx, 'http://localhost:8765/zz/c2.html#nvtr1', { auto: 0, pre: 0, v: 2, theme: 'green' });
  await R.waitForTimeout(3000); await R.evaluate(() => __fireVoices());
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(400);
  await R.locator('.bot [data-act=tts]').tap(); await R.waitForTimeout(200);
  await R.locator('[data-act=ttsPlay]').tap();
  const q0 = await R.evaluate(() => __tts.speakCalls);
  await R.waitForTimeout(2500);
  const st = await R.evaluate(() => ({ calls: __tts.speakCalls, spoken: __tts.spoken.length }));
  const ch1n = await R.locator('section').first().locator('p.tr, h2.cht').count();
  console.log('first chapter nodes:', ch1n, '| queued while reading it:', st.calls, '| next chapter queued ahead:', st.calls > ch1n && st.spoken < ch1n, '| sections:', await R.locator('section').count());
  console.log('media session:', await R.evaluate(() => navigator.mediaSession && navigator.mediaSession.metadata ? navigator.mediaSession.metadata.title + ' / ' + navigator.mediaSession.playbackState : 'none'));
  await b.close();
})();
