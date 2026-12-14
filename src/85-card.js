  // ===================== 문단을 사진으로 (인용 카드) =====================
  // ---- 풍경 배경: 사진 대신 그때그때 그림 (프랙탈 노이즈 + 필름 느낌: 흐린 대비, 들뜬 어둠, 입자) ----
  // 글마다 조금씩 다른 모양, 같은 글이면 같은 모양. 크기와 상관없이 같은 그림 (미리보기 작은 그림에도 씀)
  function rngOf(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function noiseOf(r) {
    var P = new Float32Array(4096); for (var i = 0; i < 4096; i++) P[i] = r();
    function v(x, y) { return P[((x & 63) << 6) | (y & 63)]; }
    function n(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf); var a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }
    return function (x, y, oct) { var s = 0, amp = 0.5, f = 1, t = 0; for (var o = 0; o < (oct || 5); o++) { s += n(x * f + o * 17.3, y * f + o * 9.1) * amp; t += amp; amp *= 0.5; f *= 2.03; } return s / t; };
  }
  function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function hexRgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function lerpC(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function ramp(stops, t) { // stops: [[위치, '#색'], …]
    for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) { var a = stops[i - 1], b = stops[i]; return lerpC(hexRgb(a[1]), hexRgb(b[1]), (t - a[0]) / (b[0] - a[0] || 1)); }
    return hexRgb(stops[stops.length - 1][1]);
  }
  // 작은 그림에 픽셀마다 색을 정한 뒤 크게 늘려 부드럽게 (fn(x,y) → [r,g,b], x·y는 0~1)
  function paintField(ctx, W, H, res, fn, blur) {
    var w = Math.max(16, Math.round(res)), h = Math.max(16, Math.round(res * H / W)), c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'), d = x.createImageData(w, h), p = d.data;
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var col = fn(i / (w - 1), j / (h - 1)), k = (j * w + i) * 4; p[k] = col[0]; p[k + 1] = col[1]; p[k + 2] = col[2]; p[k + 3] = 255; }
    x.putImageData(d, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    var b = (blur || 0) * W / 1080; if (b) ctx.filter = 'blur(' + b + 'px)';
    ctx.drawImage(c, -b * 2, -b * 2, W + b * 4, H + b * 4); ctx.restore();
  }
  function glow(ctx, x, y, rad, col, a) { var g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  // 필름 느낌: 대비를 낮추고 어두운 곳을 띄우고, 입자를 뿌림
  function film(ctx, W, H, r, o) {
    var d = ctx.getImageData(0, 0, W, H), p = d.data, lift = o.lift || 0, fade = 1 - lift / 255, g = o.grain * Math.min(1, W / 700) + 2, sat = o.sat == null ? 1 : o.sat;
    for (var i = 0; i < p.length; i += 4) {
      var R = p[i], G = p[i + 1], B = p[i + 2], L = R * 0.3 + G * 0.59 + B * 0.11, n = (r() + r() - 1) * g;
      p[i] = lift + (L + (R - L) * sat) * fade + n; p[i + 1] = lift + (L + (G - L) * sat) * fade + n; p[i + 2] = lift + (L + (B - L) * sat) * fade + n;
    }
    ctx.putImageData(d, 0, 0);
    if (o.vig) { var v = ctx.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,40,50,' + o.vig + ')'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
  }
  var SCENES = {
    // 햇빛이 부서지는 물결 (흐린 초록빛 물, 옆으로 길게 일렁이는 결, 반짝임)
    water: function (ctx, W, H, r) {
      var N = noiseOf(r), sx = 0.3 + r() * 0.3, sy = 0.55 + r() * 0.12;
      paintField(ctx, W, H, 240, function (x, y) {
        var n = N(x * 2.2, y * 11, 5), m = N(x * 1.2 + 5, y * 2.5 + 3, 3);
        var base = ramp([[0, '#a9b5aa'], [0.45, '#c3cdc2'], [1, '#dfe5dc']], y * 0.75 + m * 0.25);
        var sun = Math.max(0, 1 - Math.hypot((x - sx) / 0.55, (y - sy) / 0.35));
        base = lerpC(base, [128, 144, 134], (1 - sstep(0.3, 0.52, n)) * 0.4); // 물결 골은 어둡게
        var c = lerpC(base, [246, 248, 240], Math.min(1, sun * 0.6 + sstep(0.55, 0.8, n) * (0.3 + sun * 0.6)));
        return lerpC(c, ramp([[0, '#b7a58e'], [0.5, '#9fb7b0'], [1, '#c2a9b4']], m), 0.12 * sstep(0.4, 0.7, m)); // 물속 돌·잎 같은 흐린 색 얼룩
      }, 6);
      var u = W / 1080;
      for (var k = 0; k < 2200; k++) { // 반짝임: 해가 비치는 결의 밝은 곳에만
        var x = r(), y = r(), sun = Math.max(0, 1 - Math.hypot((x - sx) / 0.5, (y - sy) / 0.3)), n = N(x * 2.2, y * 11, 5);
        if (sun <= 0 || n < 0.52 || r() > sun * 1.6) continue;
        ctx.save(); ctx.translate(x * W, y * H); ctx.scale(2.5 + r() * 5, 1); glow(ctx, 0, 0, (2 + r() * r() * 9) * u, '255,255,250', 0.5 + sun * 0.5); ctx.restore();
      }
      glow(ctx, sx * W, sy * H, W * 0.5, '255,255,248', 0.35);
      film(ctx, W, H, r, { lift: 18, sat: 0.8, grain: 10 });
    },
    // 해 질 녘 흐린 구름 (회청색 구름, 아래쪽은 따뜻한 빛, 필름 입자)
    cloud: function (ctx, W, H, r) {
      var N = noiseOf(r), ox = r() * 9;
      paintField(ctx, W, H, 220, function (x, y) {
        var sky = ramp([[0, '#9da2b1'], [0.5, '#bbbcc5'], [0.78, '#e1d6c9'], [1, '#ebe0d0']], y);
        var d = N(x * 1.8 + ox, y * 3.6, 6);
        var wgt = 1.05 - 0.85 * sstep(0.5, 0.75, y) + 0.85 * sstep(0.8, 0.97, y) * sstep(0.45, 0.8, x); // 위쪽은 구름 띠, 가운데는 맑게, 오른쪽 아래는 뭉게구름
        var m = sstep(0.6 - wgt * 0.22, 0.78 - wgt * 0.16, d) * Math.min(1, wgt + 0.1);
        var lit = sstep(0.55, 0.9, N(x * 3 + 2, y * 6 - 1, 4));
        return lerpC(sky, lerpC([118, 122, 138], [214, 208, 204], lit * 0.6), m * 0.75);
      }, 7);
      film(ctx, W, H, r, { lift: 12, sat: 0.75, grain: 30, vig: 0.08 });
    },
    // 분홍빛 노을 구름 (연보라에서 분홍, 살구색으로, 솜 같은 구름과 초승달)
    dusk: function (ctx, W, H, r) {
      var N = noiseOf(r), ox = r() * 9, mx = 0.8 + r() * 0.08, my = 0.07 + r() * 0.025;
      paintField(ctx, W, H, 220, function (x, y) {
        var sky = ramp([[0, '#aeb0d2'], [0.45, '#d9bfd2'], [0.8, '#f0d3cb'], [1, '#f5dfcc']], y);
        var d = N(x * 2.6 + ox, y * 3.2 + 1, 6), m = sstep(0.44, 0.66, d) * sstep(0.12, 0.35, y) * (1 - sstep(0.78, 0.98, y) * 0.5);
        var sh = sstep(0.45, 0.75, N(x * 2.6 + ox, y * 3.2 + 1.08, 6));
        return lerpC(sky, lerpC([250, 236, 238], [196, 168, 190], (1 - sh) * 0.5), m * 0.85);
      }, 7);
      var u = W / 1080, R = 26 * u; // 초승달
      glow(ctx, mx * W, my * H, R * 4, '255,250,240', 0.25);
      var mc = document.createElement('canvas'); mc.width = mc.height = Math.ceil(R * 2 + 4); var mk = mc.getContext('2d');
      mk.fillStyle = 'rgba(255,252,245,0.92)'; mk.beginPath(); mk.arc(R + 2, R + 2, R, 0, 7); mk.fill();
      mk.globalCompositeOperation = 'destination-out'; mk.beginPath(); mk.arc(R + 2 + R * 0.42, R + 2 - R * 0.22, R * 0.9, 0, 7); mk.fill();
      ctx.drawImage(mc, mx * W - R - 2, my * H - R - 2);
      film(ctx, W, H, r, { lift: 14, sat: 0.85, grain: 14 });
    },
    // 흐린 바다 (수평선, 옆으로 흐르는 물결, 바다에 비친 빛)
    sea: function (ctx, W, H, r) {
      var N = noiseOf(r), hz = 0.56 + r() * 0.06, sx = 0.35 + r() * 0.3;
      paintField(ctx, W, H, 260, function (x, y) {
        if (y < hz) return lerpC(ramp([[0, '#c6d2de'], [0.7, '#e6e1dc'], [1, '#f1e4d8']], y / hz), [255, 255, 255], 0.1 * N(x * 2, y * 4, 3));
        var t = (y - hz) / (1 - hz), n = N(x * 0.9, y * 55, 4);
        var sea = ramp([[0, '#d9dcdc'], [0.25, '#b9c6cf'], [1, '#9fb1bf']], t);
        var glint = Math.max(0, 1 - Math.abs(x - sx) / (0.12 + t * 0.25)) * (1 - t * 0.6);
        return lerpC(sea, [246, 240, 232], Math.min(1, sstep(0.5, 0.75, n) * 0.35 + glint * sstep(0.45, 0.7, n) * 0.8));
      }, 4);
      glow(ctx, sx * W, hz * H, W * 0.4, '255,246,236', 0.3);
      film(ctx, W, H, r, { lift: 16, sat: 0.8, grain: 16 });
    }
  };
  var CARDS = {
    paper: { n: '종이', bg: '#f3eee3', fg: '#3a3027', mut: '#9a8b76', ac: '#c9b99a', f: 'ridibatang' },
    white: { n: '흰색', bg: '#ffffff', fg: '#222326', mut: '#8d8f95', ac: '#d6d8dc', f: 'pretendard' },
    ink: { n: '먹색', bg: '#1f2023', fg: '#e2dfd8', mut: '#8a877f', ac: '#4a4b50', f: 'maruburi' },
    sky: { n: '하늘', bg: '#e4ecf3', fg: '#243241', mut: '#7a8999', ac: '#b9c9d9', f: 'pretendard' },
    water: { n: '물결', scene: 'water', fg: '#25302b', mut: '#4f5c56', ac: '#7d8c84', f: 'maruburi' },
    cloud: { n: '구름', scene: 'cloud', fg: '#262a33', mut: '#4b505d', ac: '#7a7f8d', f: 'ridibatang' },
    dusk: { n: '노을', scene: 'dusk', fg: '#3a3040', mut: '#6a5c6c', ac: '#a893a8', f: 'ridibatang' },
    sea: { n: '바다', scene: 'sea', fg: '#25303a', mut: '#54616d', ac: '#8a9aa8', f: 'pretendard' }
  };
  var card = null;
  var thumbs = {};
  function cardThumb(k) { // 고르기 칸의 작은 그림: 배경과 글줄 모양만
    if (thumbs[k]) return thumbs[k];
    var D = CARDS[k], S = 116, c = document.createElement('canvas'); c.width = c.height = S; var x = c.getContext('2d');
    if (D.scene) SCENES[D.scene](x, S, S, rngOf(7 + k.length)); else { x.fillStyle = D.bg; x.fillRect(0, 0, S, S); }
    x.fillStyle = D.fg; x.globalAlpha = 0.55;
    [[0.3, 0.62], [0.42, 0.7], [0.54, 0.5]].forEach(function (l) { var w = S * l[1]; x.fillRect(D.scene ? (S - w) / 2 : S * 0.16, S * l[0], w, S * 0.035); });
    return (thumbs[k] = c.toDataURL('image/png'));
  }
  function openCard(p) {
    var it = itemOf(p); if (!it) return;
    var ps = [].slice.call(it.sec.querySelectorAll('p.tr,p.src')), i = ps.indexOf(p);
    card = { it: it, ps: ps, a: i, b: i };
    if (!CARDS[prefs.cardD]) prefs.cardD = 'paper';
    pn.dataset.mode = 'card';
    var h = '<div class="grab"></div><div class="hd"><h3>사진으로 저장</h3><button class="x" data-act="close" aria-label="닫기">' + I.x + '</button></div>' +
      '<div class="cdv"><canvas></canvas></div><div class="cds">' +
      Object.keys(CARDS).map(function (k) { return '<button data-act="cardD" data-v="' + k + '"><img alt="" src="' + cardThumb(k) + '">' + CARDS[k].n + '</button>'; }).join('') + '</div>' +
      '<div class="cdr"><span></span><button data-act="cardAdd" data-d="-1">＋ 앞 문단</button><button data-act="cardAdd" data-d="1">＋ 뒤 문단</button><button data-act="cardOne">되돌리기</button></div>' +
      '<div class="cdbar">' + (navigator.canShare ? '<button data-act="cardShare">공유</button>' : '') + '<button class="pri" data-act="cardSave">' + I.dl + '사진 저장</button></div>';
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
    var on = pn.querySelector('.cds .on, .cds [data-v="' + prefs.cardD + '"]'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
    drawCard();
  }
  function cardText() { return card.ps.slice(card.a, card.b + 1).map(function (x) { return x.textContent.trim(); }).filter(Boolean); }
  function wrapText(ctx, text, w) {
    var out = [], line = '';
    text.split(/(\s+)/).forEach(function (tok) {
      if (!tok) return;
      if (ctx.measureText(line + tok).width <= w) { line += tok; return; }
      if (/^\s+$/.test(tok)) { out.push(line); line = ''; return; }
      if (line.trim()) { out.push(line); line = ''; }
      if (ctx.measureText(tok).width <= w) { line = tok; return; }
      for (var j = 0; j < tok.length; j++) { if (ctx.measureText(line + tok[j]).width > w) { out.push(line); line = ''; } line += tok[j]; }
    });
    if (line.trim()) out.push(line);
    return out.map(function (l) { return l.trim(); });
  }
  var cardTok = 0;
  async function drawCard() {
    if (!card) return;
    var tok = ++cardTok, box = pn.querySelector('.cdv'); if (box) box.classList.add('busy');
    var lab = pn.querySelector('.cdr span'); if (lab) lab.textContent = '문단 ' + (card.b - card.a + 1) + '개';
    var bo0 = pn.querySelector('[data-act=cardOne]'); if (bo0) bo0.style.display = card.a === card.b ? 'none' : '';
    var D = CARDS[prefs.cardD] || CARDS.paper, F = FONTS[D.f] || FONTS.pretendard, cv = pn.querySelector('.cdv canvas'); if (!cv) return;
    [].forEach.call(pn.querySelectorAll('[data-act=cardD]'), function (b) { b.classList.toggle('on', b.dataset.v === prefs.cardD); });
    var bp = pn.querySelector('[data-act=cardAdd][data-d="-1"]'), bn = pn.querySelector('[data-act=cardAdd][data-d="1"]');
    var len = cardText().join('').length;
    if (bp) bp.disabled = card.a <= 0 || len > 900; if (bn) bn.disabled = card.b >= card.ps.length - 1 || len > 900;
    loadFont(D.f); loadFont('pretendard');
    try { await Promise.race([Promise.all([document.fonts.load('400 40px ' + F.f), document.fonts.load('700 30px ' + FONTS.pretendard.f)]), new Promise(function (ok) { setTimeout(ok, 2500); })]); } catch (e) { }
    if (!card || tok !== cardTok) return;
    await new Promise(function (ok) { requestAnimationFrame(function () { setTimeout(ok, 0); }); }); // '그리는 중' 표시가 먼저 보이게
    if (!card || tok !== cardTok) return;
    var W = 1080, P = 116, TW = W - P * 2, ctx = cv.getContext('2d'), paras = cardText();
    var w0 = libAll()[card.it.ch.id] || {}, book = bookName(w0), tp = titleParts(card.it.title || ''), chap = (tp.label ? tp.label + ' ' : '') + (tp.name || '');
    if (D.scene) { drawScene(cv, D, F, paras, book, chap); if (box) box.classList.remove('busy'); return; }
    var fs = 46, lines, lh, gap, H;
    for (; fs >= 30; fs -= 2) {
      ctx.font = '400 ' + fs + 'px ' + F.f; lh = Math.round(fs * 1.75); gap = Math.round(fs * 0.9);
      lines = paras.map(function (t) { return wrapText(ctx, t, TW); });
      var th = lines.reduce(function (s, l) { return s + l.length * lh; }, 0) + gap * (paras.length - 1);
      H = P + 120 + th + 110 + 96 + P;
      if (H <= 1920) break;
    }
    H = Math.max(1080, Math.min(H, 2400));
    cv.width = W; cv.height = H;
    ctx.fillStyle = D.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = D.ac; ctx.font = '700 150px ' + (FONTS.ridibatang || F).f; ctx.textBaseline = 'alphabetic'; ctx.fillText('“', P - 10, P + 110);
    var body = lines.reduce(function (s, l) { return s + l.length * lh; }, 0) + gap * (paras.length - 1);
    var top = P + 150, bot = H - P - 96 - 70, y = Math.max(top, Math.round(top + (bot - top - body) / 2)); // 짧은 글은 따옴표와 아래 작품명 사이 가운데에
    ctx.fillStyle = D.fg; ctx.font = '400 ' + fs + 'px ' + F.f; ctx.textBaseline = 'top';
    lines.forEach(function (ls, k) { ls.forEach(function (l) { ctx.fillText(l, P, y + (lh - fs) / 2); y += lh; }); if (k < lines.length - 1) y += gap; });
    var fy = H - P - 96;
    ctx.fillStyle = D.ac; ctx.fillRect(P, fy, 56, 3);
    ctx.fillStyle = D.fg; ctx.font = '700 30px ' + FONTS.pretendard.f; ctx.fillText(fitW(ctx, book, TW), P, fy + 28);
    ctx.fillStyle = D.mut; ctx.font = '400 26px ' + FONTS.pretendard.f; ctx.fillText(fitW(ctx, chap, TW), P, fy + 72);
    if (box) box.classList.remove('busy');
  }
  // 풍경 카드: 정사각형, 글은 가운데 정렬, 글자가 묻히지 않게 가운데를 살짝 밝힘
  function drawScene(cv, D, F, paras, book, chap) {
    var W = 1080, H = 1080, P = 140, TW = W - P * 2, ctx = cv.getContext('2d');
    cv.width = W; cv.height = H;
    SCENES[D.scene](ctx, W, H, rngOf(hashStr(paras.join('\n') + D.scene)));
    var g = ctx.createRadialGradient(W / 2, H * 0.47, 0, W / 2, H * 0.47, W * 0.62);
    g.addColorStop(0, 'rgba(255,255,255,0.24)'); g.addColorStop(0.7, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var avail = H - P * 2 - 150, fs, lines, lh, gap, body, over = false;
    for (fs = 40; fs >= 26; fs -= 2) {
      ctx.font = '400 ' + fs + 'px ' + F.f; lh = Math.round(fs * 1.75); gap = Math.round(fs * 0.8);
      lines = paras.map(function (t) { return wrapText(ctx, t, TW); });
      body = lines.reduce(function (s0, l) { return s0 + l.length * lh; }, 0) + gap * (paras.length - 1);
      if (body <= avail) break;
    }
    if (body > avail) { // 가장 작은 글자로도 넘치면 넘치는 줄은 '…'로 끊음
      over = true; var flat = [], used = 0;
      lines.forEach(function (ls, k) { ls.forEach(function (l) { if (used + lh <= avail) { flat.push(l); used += lh; } }); if (k < lines.length - 1) used += gap; });
      if (flat.length) flat[flat.length - 1] = flat[flat.length - 1].replace(/.?$/, '…');
      lines = [flat]; body = used;
    }
    card.over = over;
    var y = Math.round(P + (avail - body) / 2) + 10;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(255,255,255,0.7)'; ctx.shadowBlur = 18;
    ctx.fillStyle = D.fg; ctx.font = '400 ' + fs + 'px ' + F.f;
    lines.forEach(function (ls, k) { ls.forEach(function (l) { ctx.fillText(l, W / 2, y + (lh - fs) / 2); y += lh; }); if (k < lines.length - 1) y += gap; });
    var fy = H - P - 78;
    ctx.shadowBlur = 0; ctx.fillStyle = D.ac; ctx.fillRect(W / 2 - 24, fy, 48, 2);
    ctx.shadowBlur = 10; ctx.fillStyle = D.fg; ctx.font = '700 28px ' + FONTS.pretendard.f; ctx.fillText(fitW(ctx, book, TW), W / 2, fy + 24);
    ctx.fillStyle = D.mut; ctx.font = '400 24px ' + FONTS.pretendard.f; ctx.fillText(fitW(ctx, chap, TW), W / 2, fy + 64);
    ctx.shadowBlur = 0; ctx.textAlign = 'left';
    var bp = pn.querySelector('[data-act=cardAdd][data-d="-1"]'), bn = pn.querySelector('[data-act=cardAdd][data-d="1"]');
    if (over) { if (bp) bp.disabled = true; if (bn) bn.disabled = true; }
  }
  function fitW(ctx, t, w) { t = String(t || ''); if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  function cardBlob() { var cv = pn.querySelector('.cdv canvas'); return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, 'image/png'); }); }
  function cardName() { var w0 = libAll()[card.it.ch.id] || {}; return (bookName(w0) + ' ' + (card.it.title || '')).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) + '.png'; }
  async function saveCard(share) {
    var b = await cardBlob(); if (!b) { toast('사진을 만들지 못했어요'); return; }
    var name = cardName();
    if (share) {
      try { var f = new File([b], name, { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      toast('이 브라우저는 사진 공유가 안 돼서 저장할게요');
    }
    var u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
    toast('사진을 저장했어요 (다운로드 폴더)');
  }

