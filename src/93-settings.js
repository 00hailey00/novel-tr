  // ===== 설정 페이지 (github.io) =====
  function renderSettings() {
    var C = gget('cfg', {}) || {};
    var app = document.getElementById('app') || document.body;
    var css = 'body{margin:0;background:#fbfaf7;color:#222;font:16px/1.6 -apple-system,"Noto Sans KR",sans-serif}' +
      '@media(prefers-color-scheme:dark){body{background:#16171a;color:#ddd}input,textarea{background:#232529!important;color:#ddd!important;border-color:#3a3c42!important}.state{background:#232529!important;border-color:#3a3c42!important}}' +
      'main{max-width:560px;margin:0 auto;padding:22px 18px 60px}h1{font-size:22px;margin:0 0 6px}.s{color:#888;font-size:14px;margin:0 0 14px}' +
      'label{display:block;font-size:14px;font-weight:600;margin:18px 0 6px}input,textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:12px;border:1px solid #ddd;border-radius:12px;background:#fff;color:#222}' +
      'textarea{min-height:90px}#sa{min-height:120px;font:12px/1.4 ui-monospace,monospace}.h{font-size:13px;color:#888;margin-top:5px}' +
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
      '<label for="sa">서비스 계정 JSON</label><textarea id="sa" autocomplete="off" spellcheck="false"></textarea>' +
      '<div class="h">콜로모에 넣던 JSON 텍스트를 그대로 붙여넣으세요. 이미 저장했다면 비워두면 돼요.</div>' +
      '<label for="m">모델 이름</label><input id="m" autocomplete="off">' +
      '<label for="loc">리전</label><input id="loc" autocomplete="off"><div class="h">보통 global. 모델을 못 찾으면 다른 리전을 자동으로 시도해요.</div>' +
      '<label for="alt">막혔을 때 쓸 모델 (선택)</label><input id="alt" autocomplete="off" placeholder="비워두면 사용 안 함"><div class="h">안전 필터 때문에 번역이 막힌 부분만 이 모델로 다시 시도해요. 같은 구글 계정에서 쓸 수 있는 다른 Gemini 모델 이름을 적으세요.</div>' +
      '<label>용어집 (선택)</label><div class="h">한 줄에 하나씩 원문=번역. 세트로 나눠 켜고 끌 수 있어요. 켠 세트에서 원문에 나오는 말만 번역에 써요. 원문 쪽 말이 한자인 세트는 중국어 소설에만, 영어인 세트는 영어 소설에만 써서 둘 다 켜 둬도 괜찮아요.</div>' +
      '<div id="gsw"></div><button id="gadd" class="sec" type="button">+ 세트 추가</button>' +
      '<label for="rep">대체어 (선택)</label><textarea id="rep" placeholder="황부/부황, 영희/령희"></textarea><div class="h">번역된 본문에서 앞말을 뒷말로 바꿔 보여 줘요. 쉼표나 줄바꿈으로 여러 개. 이미 번역한 화에도 바로 적용되고, 지우면 원래대로 돌아가요.</div>' +
      '<button id="save">저장</button><button id="test" class="sec">연결 테스트</button><button id="del" class="sec">저장된 키 삭제</button><div id="msg"></div></main>';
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
      $('m').value = C.m || 'gemini-3.8-flash'; $('loc').value = C.loc || 'global'; gsl = glossSets(C).map(function (x) { return { n: x.n, on: x.on, t: x.t }; }); gDelI = -1; gsRender(); dirty = false; $('rep').value = C.rep || ''; $('alt').value = C.alt || ''; $('sa').value = '';
      $('state').textContent = C.sa ? '✓ 키 저장됨: ' + C.sa.client_email : '아직 키가 없어요. JSON을 붙여넣고 저장해 주세요.';
      $('state').style.color = C.sa ? '#2e8b57' : '';
    }
    function msg(t, ok) { $('msg').textContent = t; $('msg').style.color = ok ? '#2e8b57' : '#d9534f'; }
    $('lib').onclick = function () { window.open(SETTINGS_URL + '#nvtrlib', READER); }; // 번역할 페이지 없이 서재만 열기
    $('save').onclick = function () {
      var n = { sa: C.sa, m: $('m').value.trim() || 'gemini-3.8-flash', loc: $('loc').value.trim() || 'global', gs: gsl.filter(function (S) { return (S.n || '').trim() || (S.t || '').trim(); }).map(function (S) { return { n: (S.n || '').trim() || '이름 없음', on: S.on ? 1 : 0, t: glossRows(S.t).join('\n') }; }), rep: $('rep').value.trim(), alt: $('alt').value.trim(), safe: C.safe, noThink: (C.m === ($('m').value.trim() || 'gemini-3.8-flash')) ? C.noThink : 0 };
      var raw = $('sa').value.trim();
      if (raw) {
        var j; try { j = JSON.parse(raw); } catch (e) { return msg('JSON 형식이 올바르지 않아요. 처음부터 끝까지 빠짐없이 붙여넣었는지 확인하세요.'); }
        if (!j.private_key || !j.client_email || !j.project_id) return msg('JSON에 private_key, client_email, project_id가 있어야 해요.');
        n.sa = { project_id: j.project_id, client_email: j.client_email, private_key: j.private_key };
        gdel('tok');
      }
      if (!n.sa) return msg('서비스 계정 JSON을 붙여넣어 주세요.');
      gset('cfg', n); refresh(); msg('저장했어요. 소설 탭으로 돌아가면 바로 번역을 시작해요.', true);
    };
    $('test').onclick = async function () {
      msg('테스트 중…', true);
      try { var o = await callApi('[제목] 测试\n你好，世界。'); msg('연결 성공! 예시 번역:\n' + o, true); }
      catch (e) { msg('실패: ' + e.message); }
    };
    $('del').onclick = function () { gdel('cfg'); gdel('tok'); refresh(); msg('삭제했어요.', true); };
    refresh();
  }
