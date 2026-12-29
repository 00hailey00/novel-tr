  // ===== 설정 페이지 (github.io) =====
  function renderSettings() {
    var C = gget('cfg', {}) || {};
    var app = document.getElementById('app') || document.body;
    var css = 'body{margin:0;background:#fbfaf7;color:#222;font:16px/1.6 -apple-system,"Noto Sans KR",sans-serif}' +
      '@media(prefers-color-scheme:dark){body{background:#16171a;color:#ddd}input,textarea{background:#232529!important;color:#ddd!important;border-color:#3a3c42!important}.state{background:#232529!important;border-color:#3a3c42!important}}' +
      'main{max-width:560px;margin:0 auto;padding:22px 18px 60px}h1{font-size:22px;margin:0 0 6px}.s{color:#888;font-size:14px;margin:0 0 14px}' +
      'label{display:block;font-size:14px;font-weight:600;margin:18px 0 6px}input,textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:12px;border:1px solid #ddd;border-radius:12px;background:#fff;color:#222}' +
      'textarea{min-height:90px}.ml{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ml span{display:inline-flex;align-items:center;border:1px solid #ccc;border-radius:999px;font-size:13px}.ml span.on{border-color:#2f6fdb;color:#2f6fdb;font-weight:600}.ml b{font-weight:inherit;padding:7px 4px 7px 12px;cursor:pointer}.ml i{font-style:normal;padding:7px 11px 7px 6px;cursor:pointer;color:#999}.h{font-size:13px;color:#888;margin-top:5px}' +
      'button{width:100%;min-height:52px;margin-top:16px;font:inherit;font-weight:600;border:0;border-radius:14px;background:#2f6fdb;color:#fff}' +
      'button.sec{background:transparent;color:inherit;border:1px solid #bbb}' +
      '.gs{border:1px solid #ddd;border-radius:14px;padding:12px;margin-top:10px;background:#fff}.gs.off{opacity:.6}.gsh{display:flex;gap:8px;align-items:center;margin-bottom:8px}.gsh .gn{flex:1;min-width:0;font-weight:600}' +
      'label.sw{display:flex;align-items:center;gap:6px;margin:0;font-weight:500;white-space:nowrap}label.sw input{width:20px;height:20px;margin:0}' +
      'button.gx{width:auto;min-height:44px;margin:0;padding:0 12px;font-size:14px;font-weight:500}button.gx.warn{color:#d9534f;border-color:#d9534f}.gs textarea{min-height:120px}' +
      '@media(prefers-color-scheme:dark){.gs{background:#1d1e22;border-color:#3a3c42}}.state{font-size:14px;font-weight:600;padding:12px;border-radius:12px;border:1px solid #ddd;background:#fff}#msg{min-height:22px;margin-top:12px;font-size:14px;white-space:pre-wrap}';
    document.title = '번역 설정';
    app.innerHTML = '<style>' + css + '</style><main><h1>번역 설정</h1>' +
      '<p class="s">여기 넣은 내용은 Violentmonkey 확장 프로그램 안에만 저장돼요. 소설 사이트는 볼 수 없어요.</p>' +
      '<div class="state" id="state"></div>' +
      '<button id="lib" class="sec">번역해 둔 글 보기</button>' +
      '<label for="key">OpenRouter API 키</label><input id="key" type="password" autocomplete="new-password" spellcheck="false" autocapitalize="off">' +
      '<div class="h">저장한 키는 이 화면에 다시 보여 주지 않아요. 바꿀 때만 새 키를 넣으세요.</div>' +
      '<label for="url">요청 주소</label><input id="url" autocomplete="off" spellcheck="false" autocapitalize="off">' +
      '<label for="m">모델</label><input id="m" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="예: google/gemini-2.5-flash">' +
      '<div class="h">OpenRouter 모델 이름을 그대로 적거나, 아래 저장한 모델을 누르세요. 저장하면 이 목록에 들어가요.</div><div id="ml" class="ml"></div>' +
      '<label for="alt">막혔을 때 쓸 모델 (선택)</label><input id="alt" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="비워두면 사용 안 함"><div class="h">번역이 막힌 부분만 이 모델로 다시 시도해요.</div>' +
      '<div class="h">모든 요청은 데이터를 남기지 않는 업체(ZDR, 학습 수집 안 함)로만 보내요. 그런 업체가 없는 모델이면 번역하지 않고 멈춰요. 추론은 꺼 두고, 끌 수 없는 모델이면 가장 낮게 써요.</div>' +
      '<label>용어집 (선택)</label><div class="h">한 줄에 하나씩 원문=번역. 세트로 나눠 켜고 끌 수 있어요. 켠 세트에서 원문에 나오는 말만 번역에 써요. 원문 쪽 말이 한자인 세트는 중국어 소설에만, 영어인 세트는 영어 소설에만 써서 둘 다 켜 둬도 괜찮아요.</div>' +
      '<div id="gsw"></div><button id="gadd" class="sec" type="button">+ 세트 추가</button>' +
      '<label for="rep">대체어 (선택)</label><textarea id="rep" placeholder="황부/부황, 영희/령희"></textarea><div class="h">번역된 본문에서 앞말을 뒷말로 바꿔 보여 줘요. 쉼표나 줄바꿈으로 여러 개. 이미 번역한 화에도 바로 적용되고, 지우면 원래대로 돌아가요.</div>' +
      '<button id="save">저장</button><button id="test" class="sec">연결 테스트</button><button id="del" class="sec">저장된 키 삭제</button>' +
      '<label for="bk">백업에서 용어집 되살리기</label><input id="bk" type="file" accept=".zip,application/zip">' +
      '<div class="h">Violentmonkey에서 내보낸 백업 zip을 고르면, 그 안의 용어집 세트와 대체어만 지금 설정에 더해요. 키와 서재, 번역해 둔 화는 건드리지 않아요. 파일은 이 폰 안에서만 읽어요.</div>' +
      '<div id="msg"></div></main>';
    var $ = function (id) { return document.getElementById(id); };
    var gsl = [], gDelI = -1, dirty = false;
    function gsRender() {
      $('gsw').innerHTML = gsl.map(function (S, i) {
        return '<div class="gs' + (S.on ? '' : ' off') + '" data-i="' + i + '"><div class="gsh"><input class="gn" value="' + esc(S.n || '') + '" placeholder="세트 이름" autocomplete="off">' +
          '<label class="sw"><input type="checkbox" class="go"' + (S.on ? ' checked' : '') + '>사용</label>' +
          '<button type="button" class="gx sec' + (gDelI === i ? ' warn' : '') + '">' + (gDelI === i ? '한 번 더' : '지우기') + '</button></div>' +
          '<textarea class="gt" spellcheck="false" autocapitalize="off" placeholder="太后=태후&#10;Empress Dowager=태후">' + esc(S.t || '') + '</textarea>' +
          (glossLang(S) ? '<div class="h">' + (glossLang(S) === 'en' ? '영어' : '중국어') + ' 소설에만 써요.</div>' : '') + '</div>';
      }).join('');
    }
    $('gsw').addEventListener('input', function (e) {
      var b = e.target.closest('.gs'); if (!b) return; var S = gsl[+b.dataset.i]; dirty = true;
      if (e.target.classList.contains('gn')) S.n = e.target.value;
      else if (e.target.classList.contains('gt')) S.t = e.target.value;
      else if (e.target.classList.contains('go')) { S.on = e.target.checked ? 1 : 0; b.classList.toggle('off', !S.on); }
    });
    $('gsw').addEventListener('click', function (e) {
      var x = e.target.closest('.gx'); if (!x) return; var i = +x.closest('.gs').dataset.i;
      if (gDelI !== i) gDelI = i; else { gsl.splice(i, 1); gDelI = -1; dirty = true; }
      gsRender();
    });
    $('gadd').onclick = function () { gsl.push({ n: '새 세트', on: 1, t: '' }); gDelI = -1; dirty = true; gsRender(); var ns = $('gsw').querySelectorAll('.gn'); ns[ns.length - 1].focus(); ns[ns.length - 1].select(); };
    document.querySelector('main').addEventListener('input', function () { dirty = true; });
    // 소설 탭에서 용어를 넣고 돌아왔을 때, 고치던 게 없으면 새로 불러옴 (옛 내용으로 덮어쓰지 않게)
    function maybeReload() { if (!dirty && document.visibilityState === 'visible') refresh(); }
    window.addEventListener('focus', maybeReload); document.addEventListener('visibilitychange', maybeReload);
    function refresh() {
      C = gget('cfg', {}) || {};
      $('m').value = C.m || ''; $('url').value = C.url || OR_URL; $('key').value = ''; $('key').placeholder = C.key ? '저장됨' : 'sk-or-로 시작하는 키'; mlist = (C.models || []).slice(); mlRender(); gsl = glossSets(C).map(function (x) { return { n: x.n, on: x.on, t: x.t }; }); gDelI = -1; gsRender(); dirty = false; $('rep').value = C.rep || ''; $('alt').value = C.alt || '';
      $('state').textContent = orReady(C) ? '✓ OpenRouter 키 저장됨, 모델 ' + C.m : C.key ? '키는 저장됐어요. 모델을 넣고 저장해 주세요.' : '아직 OpenRouter 키가 없어요. 키와 모델을 넣고 저장해 주세요.';
      $('state').style.color = orReady(C) ? '#2e8b57' : '';
    }
    var mlist = [];
    function mlRender() {
      var cur = $('m').value.trim();
      $('ml').innerHTML = mlist.map(function (m, i) { return '<span' + (m === cur ? ' class="on"' : '') + ' data-i="' + i + '"><b>' + esc(m) + '</b><i aria-label="목록에서 빼기">✕</i></span>'; }).join('');
    }
    $('ml').addEventListener('click', function (e) {
      var sp = e.target.closest('span'); if (!sp) return; var i = +sp.dataset.i;
      if (e.target.tagName === 'I') { mlist.splice(i, 1); dirty = true; } else $('m').value = mlist[i];
      mlRender();
    });
    $('m').addEventListener('input', mlRender);
    function msg(t, ok) { $('msg').textContent = t; $('msg').style.color = ok ? '#2e8b57' : '#d9534f'; }
    $('lib').onclick = function () { window.open(SETTINGS_URL + '#nvtrlib', READER); }; // 번역할 페이지 없이 서재만 열기
    $('save').onclick = function () {
      var C0 = gget('cfg', {}) || {}, m = $('m').value.trim(), k = $('key').value.trim(), u = $('url').value.trim() || OR_URL;
      if (!/^https:\/\/[^\s\/]+\.[^\s\/]+\//.test(u)) return msg('요청 주소는 https://로 시작하는 주소여야 해요.');
      if (k && !/^[\x21-\x7e]{10,}$/.test(k)) return msg('API 키 모양이 이상해요. 띄어쓰기 없이 키만 붙여넣어 주세요.');
      if (!k && !C0.key) return msg('OpenRouter API 키를 넣어 주세요.');
      if (!m) return msg('모델 이름을 넣어 주세요.');
      if (mlist.indexOf(m) < 0) mlist.push(m);
      var n = Object.assign({}, C0, { url: u, m: m, models: mlist.slice(), gs: gsl.filter(function (S) { return (S.n || '').trim() || (S.t || '').trim(); }).map(function (S) { return { n: (S.n || '').trim() || '이름 없음', on: S.on ? 1 : 0, t: glossRows(S.t).join('\n') }; }), rep: $('rep').value.trim(), alt: $('alt').value.trim() });
      if (k) n.key = k;
      delete n.g; ['loc', 'safe', 'noThink', 'thinkIdx', 'badLoc'].forEach(function (x) { delete n[x]; }); // 예전 구글 연결에만 쓰던 값
      gset('cfg', n); gdel('tok'); refresh(); msg('저장했어요. 소설 탭으로 돌아가면 바로 번역을 시작해요.', true);
    };
    $('test').onclick = async function () {
      msg('테스트 중…', true);
      try { var o = await callApi('你好，世界。', 0, '입력을 한국어로 번역해 번역문만 출력한다.', null, null, null, { n: 1 }); msg('연결 성공! 예시 번역: ' + o.split(/\n/)[0].slice(0, 40), true); }
      catch (e) { msg('실패: ' + e.message); }
    };
    // 백업 zip 읽기: 압축을 이 페이지 안에서 풀고(밖으로 보내지 않음), 들어 있는 JSON에서 용어집(gs, 예전 g)이 있는 설정을 찾음.
    // Violentmonkey는 저장값을 'o{...}'처럼 앞에 종류 글자를 붙여 두기도 해서, 글자 하나를 떼고도 읽어 봄
    // 파일 읽기: 파이어폭스 확장 안에서는 페이지가 준 파일의 ArrayBuffer를 직접 만지면 'Permission denied'가 나서,
    // 글자열(바이트마다 한 글자)로 읽어 확장 쪽에서 새로 바이트 배열을 만듦
    function readBytes(f) {
      return new Promise(function (ok, no) {
        var fr = new FileReader();
        fr.onload = function () { var s = String(fr.result), n = s.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = s.charCodeAt(i) & 255; ok(u.buffer); };
        fr.onerror = function () { no(new Error('파일을 열지 못했어요')); };
        fr.readAsBinaryString(f);
      });
    }
    async function unzip(buf) {
      var dv = new DataView(buf), u8 = new Uint8Array(buf), out = {}, e = -1;
      for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
      if (e < 0) throw new Error('zip 파일이 아니에요');
      var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true);
      for (var k = 0; k < n; k++) {
        if (dv.getUint32(p, true) !== 0x02014b50) break;
        var meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
        var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
        var ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), raw = u8.subarray(ds, ds + csz), data = null;
        if (!/\.user\.js$/i.test(name) && csz < 50e6) {
          if (meth === 0) data = raw;
          else if (meth === 8 && typeof DecompressionStream !== 'undefined') data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
          if (data) out[name] = new TextDecoder().decode(data);
        }
        p += 46 + nl + xl + cl;
      }
      return out;
    }
    function findCfgs(files) {
      var found = [];
      function dec(v) { if (typeof v !== 'string' || v.length < 2) return null; var t = v; for (var a = 0; a < 2; a++) { try { var j = JSON.parse(t); if (j && typeof j === 'object') return j; if (typeof j === 'string') { t = j; continue; } } catch (e) { } t = t.slice(1); } return null; }
      function walk(o, d) {
        if (!o || d > 8) return;
        if (typeof o === 'string') { var j = dec(o); if (j) walk(j, d + 1); return; }
        if (typeof o !== 'object') return;
        if ((Array.isArray(o.gs) && o.gs.length) || (typeof o.g === 'string' && o.g.trim())) found.push(o);
        Object.keys(o).forEach(function (k) { walk(o[k], d + 1); });
      }
      Object.keys(files).forEach(function (f) { var j; try { j = JSON.parse(files[f]); } catch (e) { return; } walk(j, 0); });
      return found;
    }
    $('bk').onchange = async function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      msg('백업을 읽는 중…', true);
      try {
        var cs = findCfgs(await unzip(await readBytes(f)));
        if (!cs.length) return msg('백업에서 용어집을 찾지 못했어요. Violentmonkey에서 "값 포함"으로 내보낸 zip인지 확인해 주세요.');
        var C0 = gget('cfg', {}) || {}, cur = glossSets(C0), have = {}, add = 0, repAdd = false;
        cur = cur.slice(); cur.forEach(function (S) { have[glossRows(S.t || '').join('\n')] = 1; });
        cs.forEach(function (B) {
          glossSets(B).forEach(function (S) {
            var t = glossRows(S.t || '').join('\n'); if (!t || have[t]) return; have[t] = 1;
            cur.push({ n: (S.n || '용어집') + (cur.some(function (x) { return x.n === S.n; }) ? ' (백업)' : ''), on: S.on ? 1 : 0, t: t }); add++;
          });
          if (B.rep && !String(C0.rep || '').trim()) { C0.rep = B.rep; repAdd = true; }
        });
        if (!add && !repAdd) return msg('백업의 용어집은 이미 지금 설정에 다 들어 있어요.', true);
        C0.gs = cur; delete C0.g; gset('cfg', C0); refresh();
        msg('되살렸어요: 용어집 세트 ' + add + '개' + (repAdd ? ', 대체어' : '') + '. 아래에서 확인하고 필요 없는 건 지우세요.', true);
      } catch (e) { msg('백업을 읽지 못했어요: ' + String(e.message || e).slice(0, 60)); }
    };
    $('del').onclick = function () { var C0 = gget('cfg', {}) || {}; delete C0.key; delete C0.sa; gset('cfg', C0); gdel('tok'); refresh(); msg('키를 지웠어요. 용어집과 다른 설정은 그대로예요.', true); }; // 키만 지움 (예전 구글 키도)
    refresh();
  }
