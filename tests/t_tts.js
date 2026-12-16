// 듣기(TTS): 가짜 speechSynthesis로 동작 순서 확인 (시험 환경엔 음성 엔진이 없음)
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
  R.on('console', m => { if (/novel-tr/.test(m.text())) console.log('console:', m.text().slice(0, 120)); });
  await R.waitForTimeout(3000); await R.evaluate(() => __fireVoices()); // 음성 목록이 늦게 채워지는 상황
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(400);
  console.log('buttons:', (await R.locator('.bot .nb').allTextContents()).join(' | '));
  const box = async s => { const bb = await R.locator(s).boundingBox(); return Math.round(bb.width) + 'x' + Math.round(bb.height); };
  console.log('sizes:', await box('.bot [data-act=aa]'), await box('.bot [data-act=fs]'), await box('.bot [data-act=tts]'));
  await R.locator('.bot [data-act=tts]').tap(); await R.waitForTimeout(300);
  console.log('bar shown:', await R.locator('.ttsbar').isVisible());
  // 재생: 탭 안에서 한꺼번에 대기열
  const before = await R.evaluate(() => __tts.speakCalls);
  await R.locator('[data-act=ttsPlay]').tap();
  const queuedNow = await R.evaluate(() => __tts.speakCalls) - before;
  console.log('queued at once:', queuedNow, '| voice:', await R.evaluate(() => __tts.lastVoice));
  await R.waitForTimeout(700);
  const spoken = await R.evaluate(() => __tts.spoken.slice());
  console.log('first spoken:', spoken.slice(0, 3).join(' / '), '| has button text:', spoken.some(s => /다시 번역|이름 교정/.test(s)));
  console.log('highlighted:', await R.locator('.ttsnow').count(), (await R.locator('.ttsnow').textContent()).slice(0, 20));
  // 문단 탭 → 거기부터
  const p7 = R.locator('section').first().locator('p.tr').nth(7);
  await R.touchscreen.tap(195, 400); await R.waitForTimeout(300); // UI 숨기기
  await p7.scrollIntoViewIfNeeded(); const bb = await p7.boundingBox(); await R.touchscreen.tap(bb.x + 30, bb.y + 5); await R.waitForTimeout(250);
  console.log('after tap p7: now', (await R.locator('.ttsnow').textContent()).slice(0, 20), '| expected', (await p7.textContent()).slice(0, 20));
  // 속도 +
  await R.touchscreen.tap(195, 300); await R.waitForTimeout(300);
  await R.locator('[data-act=ttsRate][data-v="1"]').tap(); await R.waitForTimeout(200);
  console.log('rate label:', await R.locator('.ttsbar .tsp b').textContent(), '| saved:', await R.evaluate(() => JSON.parse(localStorage.getItem('__gm_nvtrPrefs')).ttsRate), '| new utter rate:', await R.evaluate(() => __tts.rates[__tts.rates.length - 1]));
  // 음성 목록 (늦게 채워짐)
  await R.locator('[data-act=ttsMore]').tap(); await R.waitForTimeout(200);
  console.log('voice options:', (await R.locator('.ttsv option').allTextContents()).join(', '), '| selected:', await R.locator('.ttsv').inputValue());
  await R.locator('.ttsv').selectOption('ko2'); await R.waitForTimeout(300);
  console.log('voice saved:', await R.evaluate(() => JSON.parse(localStorage.getItem('__gm_nvtrPrefs')).ttsVoice), '| speaking with:', await R.evaluate(() => __tts.lastVoice));
  // 일시정지 → 재생은 같은 문단부터
  const nowTxt = (await R.locator('.ttsnow').textContent()).slice(0, 20);
  await R.locator('[data-act=ttsPlay]').tap(); await R.waitForTimeout(400);
  const cnt = await R.evaluate(() => __tts.spoken.length); await R.waitForTimeout(500);
  console.log('paused (no new speech):', cnt === await R.evaluate(() => __tts.spoken.length));
  await R.locator('[data-act=ttsPlay]').tap(); await R.waitForTimeout(100);
  console.log('resume from same para:', (await R.evaluate(() => __tts.spoken[__tts.spoken.length - 1])).slice(0, 12) === nowTxt.slice(0, 12) ? 'yes' : 'no');
  // 자동 넘김: 끝까지 읽으면 다음 화로
  await R.waitForTimeout(20000);
  console.log('chapters loaded:', await R.locator('section').count(), '| spoke ch2 title:', await R.evaluate(() => __tts.spoken.filter(s => /제\\d+화|번역 제목/.test(s)).length));
  // 전체화면에서도 보이는지
  if (!(await R.locator('.app.ui').count())) { await R.touchscreen.tap(195, 300); await R.waitForTimeout(500); }
  await R.locator('.bot [data-act=fs]').tap(); await R.waitForTimeout(500);
  console.log('fullscreen:', await R.evaluate(() => !!document.fullscreenElement), '| bar visible:', await R.locator('.ttsbar').isVisible());
  await R.screenshot({ path: './out/tts.png' });
  await b.close();
  // 지원하지 않는 브라우저
  const s2 = await L.setup(); await s2.ctx.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); });
  const R2 = await L.open(s2.ctx, 'http://localhost:8765/zz/c2.html#nvtr1');
  R2.on('console', m => { if (/novel-tr/.test(m.text())) console.log('console:', m.text().slice(0, 80)); });
  await R2.waitForTimeout(2500); await R2.touchscreen.tap(195, 400); await R2.waitForTimeout(300);
  await R2.locator('.bot [data-act=tts]').tap(); await R2.locator('[data-act=ttsPlay]').tap(); await R2.waitForTimeout(300);
  console.log('unsupported toast:', await R2.locator('.toast').textContent());
  await s2.b.close();
})();
