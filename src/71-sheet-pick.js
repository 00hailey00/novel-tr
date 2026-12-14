  // ===================== 시트: 링크 고르기 =====================
  var pickItem = null;
  function openPicker(kind, item) {
    pickItem = item; pn.dataset.mode = 'pick';
    var nm = { next: '다음 화', prev: '이전 화', toc: '목차' }[kind];
    var h = '<div class="grab"></div><div class="hd"><h3>' + nm + ' 링크 고르기</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<p class="hint">' + nm + ' 링크를 자동으로 못 찾았어요. 원본 페이지에 있던 링크 중에서 ' + nm + '로 가는 걸 골라 주세요. 한 번 고르면 이 사이트에서는 기억해요.</p>';
    h += '<div class="urlrow"><input class="url" type="url" inputmode="url" placeholder="' + nm + ' 주소를 붙여넣어도 돼요"><button class="go" data-act="pickUrl" data-k="' + kind + '">열기</button></div>';
    var ls = item.ch.links || [];
    if (!ls.length) h += '<p class="hint">원본 페이지에서 링크를 하나도 찾지 못했어요.</p>';
    ls.forEach(function (c, i) {
      h += '<button class="li" data-act="pickLink" data-k="' + kind + '" data-i="' + i + '"><b>' + esc(c.t.slice(0, 60)) + '</b><small>' + esc(c.u.replace(/^https?:\/\/[^\/]+/, '')) + '</small></button>';
    });
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }

