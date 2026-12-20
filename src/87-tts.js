
  // ===================== 듣기 (TTS) =====================
  // 브라우저 내장 speechSynthesis만 씀 (휴대폰의 삼성/구글 TTS 음성). 키나 유료 서비스 없음.
  // 재생을 누르면 그 자리에서 문단들을 한꺼번에 대기열에 넣음 (onend로 하나씩 잇지 않음: 화면이 꺼지면 끊길 수 있어서).
  // 번역이 더 나오거나 다음 화가 붙으면 뒤에 더 넣음(tts.fill). 일시정지는 '멈추고 그 문단 기억', 다시 재생은 '그 문단 처음부터'
  // (안드로이드 TTS는 pause()/resume()이 안 먹는 경우가 많아서).
  var SS = window.speechSynthesis || null;
  var tts = { on: false, playing: false, gen: 0, queued: [], cur: null, wake: null, voices: [], more: false, timer: 0 };
  function ttsLog(msg, e) { console.error('[novel-tr] 듣기: ' + msg, e || ''); }
  function ttsVoices() {
    if (!SS) return [];
    try { tts.voices = SS.getVoices() || []; } catch (e) { tts.voices = []; }
    return tts.voices;
  }
  function ttsVoice() { // 고른 음성, 없으면 한국어 음성 (ko-KR 먼저)
    var vs = ttsVoices(), v = null;
    if (prefs.ttsVoice) v = vs.filter(function (x) { return x.voiceURI === prefs.ttsVoice; })[0];
    if (!v) v = vs.filter(function (x) { return /^ko[-_]KR/i.test(x.lang); })[0] || vs.filter(function (x) { return /^ko/i.test(x.lang); })[0];
    return v || null;
  }
  if (SS) {
    ttsVoices();
    try { SS.addEventListener('voiceschanged', function () { ttsVoices(); if (tts.on) ttsBarSync(); }); } catch (e) { SS.onvoiceschanged = function () { ttsVoices(); if (tts.on) ttsBarSync(); }; }
  }
  // 읽을 글: 번역된 문단과 각 화의 제목만 (버튼, 원문 대기 문단, 메뉴는 빼고), 화면 순서대로
  function ttsNodes() {
    return [].filter.call(wrap.querySelectorAll('h2.cht, p.tr'), function (n) {
      if (n.tagName === 'H2') return n.style.display !== 'none' && (n.textContent || '').trim();
      return (n.textContent || '').trim() && !n.classList.contains('live');
    });
  }
  function ttsTextOf(n) {
    if (n.tagName === 'H2') { var s = n.closest('section'), l = s && s.querySelector('.chl'); return ((l && l.style.display !== 'none' ? l.textContent + '. ' : '') + n.textContent).trim(); }
    return n.textContent.replace(/\s+/g, ' ').trim();
  }
  function ttsFirstVisible() { // 지금 화면 맨 위쯤의 문단
    var ns = ttsNodes(), top = sc.getBoundingClientRect().top + 60;
    for (var i = 0; i < ns.length; i++) if (ns[i].getBoundingClientRect().bottom > top) return ns[i];
    return ns[0] || null;
  }
  function ttsMark(n) {
    [].forEach.call(wrap.querySelectorAll('.ttsnow'), function (x) { if (x !== n) x.classList.remove('ttsnow'); });
    if (!n) return;
    n.classList.add('ttsnow');
    var r = n.getBoundingClientRect(), vh = sc.clientHeight;
    if (Date.now() - (tts.userScroll || 0) > 4000 && (r.top < 70 || r.bottom > vh - 160)) { progScroll = Date.now(); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  function ttsUtter(n, gen) {
    var u = new SpeechSynthesisUtterance(ttsTextOf(n)), v = ttsVoice();
    if (v && !tts.noVoice) { u.voice = v; u.lang = v.lang; } else u.lang = 'ko-KR';
    u.rate = prefs.ttsRate || 1;
    u.onstart = function () {
      if (gen !== tts.gen) return;
      if (!tts.started) { tts.started = true; clearTimeout(tts.startT); if (tts.fixNote) { toast(tts.fixNote); tts.fixNote = ''; } }
      tts.cur = n; ttsMark(n); ttsMedia();
      var k = tts.queued.indexOf(n);
      if (k >= 0 && tts.queued.length - k <= 3) ttsFill(); // 끝이 가까우면 뒤에 더 넣기 (번역이 더 나왔거나 다음 화)
      ttsAhead(n);
    };
    u.onend = function () {
      if (gen !== tts.gen) return;
      if (tts.queued[tts.queued.length - 1] === n) { // 대기열 끝까지 읽음: 더 넣을 게 없으면 멈춤 (자동 넘김이면 다음 화를 기다림)
        if (!ttsFill()) { if (!(prefs.ttsAuto && ttsWaitNext())) ttsStop(true); }
      }
    };
    u.onerror = function (e) {
      if (gen !== tts.gen || /interrupted|canceled/i.test(e && e.error || '')) return;
      ttsLog('읽기 오류 ' + (e && e.error), e);
      if (/not-allowed/i.test(e && e.error || '')) { ttsStop(true); toast('재생 버튼을 한 번 눌러 주세요'); }
    };
    return u;
  }
  // 대기열 뒤에 새로 생긴 문단을 넣음. 넣은 게 있으면 true
  function ttsFill() {
    if (!tts.playing) return false;
    var ns = ttsNodes(), last = tts.queued[tts.queued.length - 1], i = last ? ns.indexOf(last) : -1, add = ns.slice(i + 1);
    if (!add.length) {
      if (prefs.ttsAuto) ttsWaitNext();
      return false;
    }
    add.forEach(function (n) { tts.queued.push(n); SS.speak(ttsUtter(n, tts.gen)); });
    return true;
  }
  // 자동 넘김을 미리: 마지막으로 불러온 화를 읽기 시작하면 바로 다음 화를 불러와 번역해 둠.
  // 번역이 끝나면(show의 완료) 대기열 뒤에 들어가서, 화면이 꺼진 동안에도 다음 화까지 이어 읽음
  function ttsAhead(n) {
    if (!prefs.ttsAuto) return;
    var L = lastItem(); if (!L || L.isLast || !L.done || appending || !L.sec.contains(n)) return;
    appendNext();
  }
  // 자동 넘김: 마지막 화를 거의 다 읽었으면 다음 화를 불러오고, 번역이 나오는 대로 넣음
  function ttsWaitNext() {
    var L = lastItem(); if (!L || L.isLast) return false;
    if (tts.queued.length && L.sec.contains(tts.queued[tts.queued.length - 1]) && L.done) appendNext();
    clearInterval(tts.timer);
    tts.timer = setInterval(function () { // 번역이 다 나오기를 기다렸다가 이어 넣음
      if (!tts.playing) return clearInterval(tts.timer);
      if (SS.speaking && SS.pending) return; // 아직 읽을 게 남음
      if (ttsFill()) clearInterval(tts.timer);
      else { var L2 = lastItem(); if (L2 && L2.isLast) { clearInterval(tts.timer); if (!SS.speaking) ttsStop(true); } }
    }, 1500);
    return true;
  }
  // n부터 읽기 (반드시 탭한 핸들러 안에서 바로 불림)
  function ttsFrom(n) {
    if (!SS || !window.SpeechSynthesisUtterance) { ttsLog('이 브라우저는 speechSynthesis를 지원하지 않아요'); toast('이 브라우저는 소리 내어 읽기를 지원하지 않아요'); return; }
    if (!ttsVoice()) { // 한국어 음성이 없거나 목록이 아직 비어 있음: 알리고, 기본 음성(ko-KR 요청)으로 일단 읽어 봄
      ttsLog('한국어 음성을 찾지 못했어요. 음성 목록: ' + (ttsVoices().map(function (v) { return v.lang + ' ' + v.name; }).join(', ') || '(비어 있음)'));
      if (ttsVoices().length) toast('한국어 음성이 없어요. 휴대폰 설정에서 한국어 TTS 음성을 설치해 주세요');
    }
    var ns = ttsNodes(); if (!n) n = ttsFirstVisible(); var i = ns.indexOf(n);
    if (i < 0) { toast('읽을 문단이 없어요'); return; }
    tts.gen++; SS.cancel();
    tts.playing = true; tts.queued = ns.slice(i);
    tts.queued.forEach(function (x) { SS.speak(ttsUtter(x, tts.gen)); });
    try { SS.resume(); } catch (e) { } // 예전에 pause()가 걸려 있던 엔진 깨우기
    tts.cur = n; ttsMark(n); ttsWake(true); keepAlive(true); ttsMedia(); ttsBarSync();
    ttsAhead(n);
    tts.started = false; clearTimeout(tts.startT);
    var g0 = tts.gen; tts.startT = setTimeout(function () { ttsUnstick(n, g0, 1); }, 2500);
  }
  // 재생을 눌렀는데 첫 문단이 시작되지 않고 멈춰 있을 때 (재생 버튼만 바뀌고 소리가 안 남):
  // 1) 백그라운드 유지용 소리가 TTS 엔진의 소리 차례를 뺏었을 수 있어서 그 소리를 끄고 다시,
  // 2) 고른 음성이 실제로는 소리를 못 내는 것일 수 있어서 기본 한국어 음성으로 다시, 3) 그래도 안 되면 멈추고 알림
  function ttsUnstick(n, g, step) {
    if (g !== tts.gen || !tts.playing || tts.started) return;
    if (SS.speaking) { ttsLog('시작 알림 없이 읽고 있음'); tts.started = true; return; } // 시작 알림(onstart)을 안 주는 엔진: 실제로 읽고 있으면 건드리지 않음
    if (step >= 3) { ttsLog('재생을 눌렀는데 읽기가 시작되지 않아요 (음성 엔진 응답 없음)'); ttsStop(true); toast('음성이 나오지 않아요. 미디어 소리 크기와 휴대폰 설정의 텍스트 읽어주기(TTS)를 확인해 주세요'); return; }
    if (step === 1) { ttsLog('읽기가 시작되지 않아서 백그라운드 유지용 소리를 끄고 다시 시작'); tts.noKeep = true; keepAlive(false); }
    else { ttsLog('읽기가 시작되지 않아서 기본 한국어 음성으로 다시 시작'); tts.noVoice = true; tts.fixNote = '고른 음성이 소리를 내지 않아서 기본 음성으로 읽어요'; }
    var ns = ttsNodes(), i = ns.indexOf(n); if (i < 0) i = 0;
    tts.gen++; try { SS.cancel(); } catch (e) { }
    tts.queued = ns.slice(i);
    tts.queued.forEach(function (x) { SS.speak(ttsUtter(x, tts.gen)); });
    try { SS.resume(); } catch (e) { }
    var g1 = tts.gen; tts.startT = setTimeout(function () { ttsUnstick(n, g1, step + 1); }, 3000);
  }
  function ttsPause() { // 멈추고 지금 문단을 기억 (다시 재생하면 그 문단 처음부터)
    tts.gen++; tts.playing = false; clearInterval(tts.timer);
    try { SS.cancel(); } catch (e) { }
    ttsWake(false); keepAlive(false); ttsMedia(); ttsBarSync();
  }
  function ttsStop(keepBar) {
    tts.gen++; tts.playing = false; clearInterval(tts.timer);
    try { SS && SS.cancel(); } catch (e) { }
    tts.cur = null; tts.queued = []; ttsMark(null); ttsWake(false); keepAlive(false); ttsMedia();
    if (!keepBar) { tts.on = false; app.classList.remove('tts'); }
    ttsBarSync();
  }
  // 화면을 끄거나 다른 앱을 쓰는 동안에도 이 탭이 잠들지 않게: 사람 귀에는 안 들리는 아주 작은 소리를 반복 재생 (소리를 내는 탭은 Firefox가 재우지 않음)
  // 그래야 다음 화를 불러와 번역하고 대기열에 넣는 일이 화면이 꺼진 동안에도 계속됨. 알림 막대에 재생 컨트롤도 생김(Media Session)
  var keepAudio = null;
  function keepAlive(on) {
    try {
      if (on) {
        if (tts.noKeep) return; // 이 탭에서 TTS와 부딪혔던 적이 있으면 다시 틀지 않음
        if (!keepAudio) {
          var sr = 8000, n = sr * 2, buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf), w = function (o, s) { for (var i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
          w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
          dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true);
          for (var i = 0; i < n; i++) dv.setInt16(44 + i * 2, (i % 2 ? 3 : -3), true); // 들리지 않을 만큼 작은 값 (완전한 0이면 '소리 없음'으로 보고 탭을 재울 수 있음)
          keepAudio = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
          keepAudio.loop = true; keepAudio.setAttribute('playsinline', '');
        }
        var pr = keepAudio.play(); if (pr && pr.catch) pr.catch(function (e) { ttsLog('백그라운드 유지용 소리를 틀지 못했어요', e); });
      } else if (keepAudio) keepAudio.pause();
    } catch (e) { ttsLog('백그라운드 유지 실패', e); }
  }
  function ttsMedia() {
    var ms = navigator.mediaSession; if (!ms) return;
    try {
      var it = itemOf(tts.cur) || lastItem(), tp = it ? titleParts(it.title || '') : null;
      ms.metadata = new MediaMetadata({ title: tp ? (tp.label ? tp.label + ' ' : '') + (tp.name || '') : '듣기', artist: (it && (libAll()[it.ch.id] || {}).bookKo) || (it && it.ch.book) || '' });
      ms.playbackState = tts.playing ? 'playing' : 'paused';
      if (!ms._nv) {
        ms._nv = 1;
        ms.setActionHandler('play', function () { if (!tts.playing) ttsFrom(tts.cur && wrap.contains(tts.cur) ? tts.cur : null); });
        ms.setActionHandler('pause', function () { if (tts.playing) ttsPause(); });
        try { ms.setActionHandler('stop', function () { ttsStop(true); }); } catch (e) { }
      }
    } catch (e) { }
  }
  // 읽는 동안 화면 켜 두기 (Screen Wake Lock)
  function ttsWake(on) {
    if (on && prefs.ttsWake && tts.playing && navigator.wakeLock && !tts.wake) {
      navigator.wakeLock.request('screen').then(function (w) { tts.wake = w; w.addEventListener('release', function () { if (tts.wake === w) tts.wake = null; }); })
        .catch(function (e) { ttsLog('화면 켜 두기 실패', e); });
    } else if (!on && tts.wake) { try { tts.wake.release(); } catch (e) { } tts.wake = null; }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && tts.playing) ttsWake(true); });
  // 재생 막대
  var ttsBar = el('div', 'ttsbar');
  root.querySelector('.app').appendChild(ttsBar);
  function ttsBarSync() {
    var rate = (prefs.ttsRate || 1).toFixed(1), vs = ttsVoices(), cv = ttsVoice();
    var ko = vs.filter(function (v) { return /^ko/i.test(v.lang); }), other = vs.filter(function (v) { return !/^ko/i.test(v.lang); });
    var opt = function (v) { return '<option value="' + esc(v.voiceURI) + '"' + (cv && cv.voiceURI === v.voiceURI ? ' selected' : '') + '>' + esc(v.name + ' (' + v.lang + ')') + '</option>'; };
    ttsBar.innerHTML = '<div class="tr1">' +
      '<button class="tb pri" data-act="ttsPlay" aria-label="' + (tts.playing ? '일시정지' : '재생') + '">' + (tts.playing ? I.pause : I.play) + '</button>' +
      '<button class="tb" data-act="ttsStop" aria-label="정지">' + I.stop + '</button>' +
      '<span class="tsp"><button class="tb" data-act="ttsRate" data-v="-1" aria-label="느리게">−</button><b>' + rate + '×</b><button class="tb" data-act="ttsRate" data-v="1" aria-label="빠르게">+</button></span>' +
      '<button class="tb' + (tts.more ? ' on' : '') + '" data-act="ttsMore" aria-label="듣기 설정">' + I.gear + '</button>' +
      '<button class="tb" data-act="ttsClose" aria-label="닫기">' + I.x + '</button></div>' +
      (tts.more ? '<div class="tr2"><label>음성<select class="ttsv">' + (vs.length ? '' : '<option>음성 목록을 기다리는 중…</option>') +
        (ko.length ? '<optgroup label="한국어">' + ko.map(opt).join('') + '</optgroup>' : '') + (other.length ? '<optgroup label="다른 언어">' + other.map(opt).join('') + '</optgroup>' : '') + '</select></label>' +
        '<button class="tt" data-act="ttsOpt" data-k="ttsAuto"><span>다 읽으면 다음 화로</span><i class="gtg' + (prefs.ttsAuto ? ' on' : '') + '"></i></button>' +
        '<button class="tt" data-act="ttsOpt" data-k="ttsWake"><span>읽는 동안 화면 켜 두기</span><i class="gtg' + (prefs.ttsWake ? ' on' : '') + '"></i></button></div>' : '');
    var sel = ttsBar.querySelector('.ttsv');
    if (sel) sel.onchange = function () { prefs.ttsVoice = sel.value; tts.noVoice = false; savePrefs(); if (tts.playing) ttsFrom(tts.cur); };
    var tb = root.querySelector('.ttsb'); if (tb) tb.classList.toggle('on', tts.on);
  }
  function ttsRate(d) { // 0.5~2배, 0.1씩. 읽는 중이면 잠깐 뒤 지금 문단부터 새 속도로
    prefs.ttsRate = Math.max(0.5, Math.min(2, Math.round(((prefs.ttsRate || 1) + d * 0.1) * 10) / 10)); savePrefs(); ttsBarSync();
    if (tts.playing && tts.cur) ttsFrom(tts.cur); // 탭 안에서 바로 (자동 재생 막힘 방지)
  }
  sc.addEventListener('touchmove', function () { tts.userScroll = Date.now(); }, { passive: true });
  sc.addEventListener('wheel', function () { tts.userScroll = Date.now(); }, { passive: true });
