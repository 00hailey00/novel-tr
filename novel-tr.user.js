// ==UserScript==
// @name         소설 번역 뷰어
// @namespace    https://github.com/00hailey00/novel-tr
// @version      2.5.14
// @description  중국어와 영어 웹소설을 OpenRouter로 번역해 깔끔한 읽기 화면으로 보여줘요
// @match        *://*/*
// @match        https://00hailey00.github.io/novel-tr/settings.html*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      openrouter.ai
// @connect      *
// @inject-into  content
// @run-at       document-end
// @noframes
// @downloadURL  https://raw.githubusercontent.com/00hailey00/novel-tr/main/novel-tr.user.js
// @updateURL    https://raw.githubusercontent.com/00hailey00/novel-tr/main/novel-tr.user.js
// ==/UserScript==
(async function () {
  'use strict';
  var READER = 'nvtrReader';
  var SETTINGS_URL = 'https://00hailey00.github.io/novel-tr/settings.html';

  // ---- GM \uc800\uc7a5\uc18c (\uc0ac\uc774\ud2b8\uac00 \uc9c0\uc6b8 \uc218 \uc5c6\ub294 \ud655\uc7a5 \ud504\ub85c\uadf8\ub7a8 \uc804\uc6a9 \uc800\uc7a5\uc18c) ----
  function gget(k, d) { try { var v = GM_getValue(k); return v === undefined || v === null ? d : v; } catch (e) { return d; } }
  function gset(k, v) { try { GM_setValue(k, v); } catch (e) { } }
  function gdel(k) { try { GM_deleteValue(k); } catch (e) { } }
  function gxhr(o) {
    return new Promise(function (res, rej) {
      var x = {};
      for (var k in o) if (k !== '_box' && k !== 'first' && k !== 'idle' && k !== 'onbytes') x[k] = o[k];
      // \ud3f0\uc774 \uc7a0\ub4e4\uac70\ub098 \ud0ed\uc774 \ub4a4\ub85c \uac00\uba74 \uc694\uccad\uc774 \uc18c\ub9ac \uc5c6\uc774 \uc0ac\ub77c\uc838 \uc2dc\uac04 \ucd08\uacfc \uc54c\ub9bc\uc870\ucc28 \uc548 \uc62c \ub54c\uac00 \uc788\uc5b4\uc11c, \ub530\ub85c \uc2dc\uacc4\ub97c \ub460
      // \uc870\uae08\uc529 \ubc1b\ub294 \uc694\uccad(o.idle): \uccab \uae00\uc790\uae4c\uc9c0 o.first, \uadf8 \ub4a4\ub85c\ub294 o.idle \ub3d9\uc548 \uc544\ubb34\uac83\ub3c4 \uc548 \uc624\uba74 \ub04a\uc74c
      var done = false, h = null, wd = null, seen = 0;
      function arm(ms) { clearTimeout(wd); wd = setTimeout(function () { fin(rej, new Error('\uc751\ub2f5\uc774 \ub108\ubb34 \uc624\ub798 \uac78\ub824\uc694 (\uc2dc\uac04 \ucd08\uacfc)')); try { h && h.abort && h.abort(); } catch (e) { } }, ms); }
      arm(o.idle ? (o.first || 90000) : (o.timeout || 60000) + 10000);
      function fin(f, v) { if (done) return; done = true; clearTimeout(wd); f(v); }
      if (o.idle || o.onbytes) x.onprogress = function (r) {
        var t = r && typeof r.responseText === 'string' ? r.responseText : '', n = t.length || (r && r.loaded) || 0;
        if (n > seen) { seen = n; if (o.idle) arm(o.idle); if (o.onbytes) o.onbytes(t); }
      };
      x.onload = function (r) { fin(res, r); };
      x.onerror = function () { fin(rej, new Error('\ub124\ud2b8\uc6cc\ud06c \uc624\ub958')); };
      x.ontimeout = function () { fin(rej, new Error('\uc751\ub2f5\uc774 \ub108\ubb34 \uc624\ub798 \uac78\ub824\uc694 (\uc2dc\uac04 \ucd08\uacfc)')); };
      x.onabort = function () { fin(rej, new Error('\uc694\uccad\uc774 \ucde8\uc18c\ub410\uc5b4\uc694')); };
      try { h = GM_xmlhttpRequest(x); if (o._box) o._box.abort = function () { try { h && h.abort && h.abort(); } catch (e) { } fin(rej, new Error('\uc694\uccad\uc774 \ucde8\uc18c\ub410\uc5b4\uc694')); }; } catch (e) { fin(rej, e); }
    });
  }
  var PW = window.wrappedJSObject || window; // \ud398\uc774\uc9c0 \ucabd window (\uad11\uace0 \ud0c0\uc774\uba38\u00b7\ud31d\uc5c5 \uc815\ub9ac\uc6a9)

  // \uc124\uc815 \ud398\uc774\uc9c0\ub294 \uc544\ub798\uc758 \uc0c1\uc218\ub4e4\uc774 \ub2e4 \uc900\ube44\ub41c \ub4a4(60-boot.js)\uc5d0 \uadf8\ub9bc. \uc5ec\uae30\uc11c \ubc14\ub85c \uadf8\ub9ac\uba74 HEDGE_MS \uac19\uc740 \uac12\uc774 \uc544\uc9c1 \ube44\uc5b4 \uc788\uc74c
  var ON_SETTINGS = location.href.indexOf(SETTINGS_URL) === 0;
  var VIA_HASH = location.hash.indexOf('#nvtr') === 0;
  var LIB_ONLY = location.hash === '#nvtrlib'; // \ubc88\uc5ed\ud560 \ud398\uc774\uc9c0 \uc5c6\uc774 \uc11c\uc7ac\ub9cc (\uc124\uc815 \ud398\uc774\uc9c0\uc758 '\ubc88\uc5ed\ud574 \ub454 \uae00 \ubcf4\uae30', \ubc88\uc5ed \ubc84\ud2bc \uafb9 \ub204\ub974\uae30)
  // \uc0ac\uc774\ud2b8\uac00 \uc8fc\uc18c \ub4a4\uc758 #nvtr\ub97c \uc9c0\uc6cc \ubc84\ub9ac\ub294 \uacbd\uc6b0(\uad6c\uae00 \ub4f1): \ubc29\uae08 '\ubc88\uc5ed\ud558\uae30'\ub97c \ub204\ub978 \uac19\uc740 \uc0ac\uc774\ud2b8 \ud0ed\uc774\uba74 \uadf8 \ud45c\uc2dc\ub85c \ubd04
  if (VIA_HASH && window.name === READER) gdel('launch');
  else if (!VIA_HASH && window.name === READER) {
    var lch = gget('launch', null);
    if (lch && Date.now() - lch.t < 20000 && lch.h === location.hostname) { VIA_HASH = true; if (lch.lib) LIB_ONLY = true; gdel('launch'); }
  }
  if (LIB_ONLY) ON_SETTINGS = false;
  var MODE = (VIA_HASH || window.name === READER) ? 'reader' : 'button';
  if (MODE === 'reader') {
    window.name = READER;
    try { history.replaceState(null, '', location.href.replace(/#nvtr.*$/, '')); } catch (e) { }
  }
  if (window.__nvtrRan) return;
  window.__nvtrRan = 1;

  var SEL = ['#content', '#chaptercontent', '#chapterContent', '#booktxt', '#nr1', '#htmlContent',
    '#txt', '#TextContent', '.read-content', '.readcontent', '.txtnav', '.content', 'article'];
  var NEXT = /\u4e0b\u4e00?[\u7ae0\u9875\u9801\u8282\u7bc0\u8bdd\u8a71\u7bc7\u5f20\u5f35\u56de]|[\u540e\u5f8c]\u4e00[\u7ae0\u9875\u9801\u8282\u7bc0]|^\s*next|next\s*(page|chapter|part|episode)|\ub2e4\uc74c\s*[\ud654\uc7a5\ud398]|^\s*[\u203a\u00bb\u2192>]+\s*$|(next|continue)\s*[\u203a\u00bb\u2192>]+\s*$/i;
  var PREV = /\u4e0a\u4e00?[\u7ae0\u9875\u9801\u8282\u7bc0\u8bdd\u8a71\u7bc7\u5f20\u5f35\u56de]|\u524d\u4e00[\u7ae0\u9875\u9801\u8282\u7bc0]|^\s*prev|previous|\uc774\uc804\s*[\ud654\uc7a5\ud398]|^\s*[\u2039\u00ab\u2190<]+\s*(prev|back)?\s*$/i;
  var NV = { next: /(?:next_?page|nextpage|next_?url|nexturl|next_?chapter|next_?link|nextlink)\s*[:=]\s*['"]([^'"]+)['"]/i,
    prev: /(?:pre(?:v|vious)?_?page|prevpage|prepage|prev?_?url|preurl|prev?_?chapter|prev?_?link)\s*[:=]\s*['"]([^'"]+)['"]/i };
  var LK = 'nvtrLinks';
  function learned() { return gget(LK, {}) || {}; }
  function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return location.host.replace(/^www\./, ''); } }
  function learn(kind, t, u) { var L = learned(); L[hostOf(u || location.href) + ':' + kind] = t; gset(LK, L); }

  function own(el) {
    var s = 0;
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3) s += n.textContent.trim().length;
      else if (n.nodeType === 1 && /^(P|SPAN|FONT|BR)$/.test(n.tagName)) s += n.textContent.trim().length;
    }
    return s;
  }
  // \uc0ac\uc774\ud2b8 \uad11\uace0\u00b7\ud68c\uc6d0 \uc548\ub0b4 \ubb38\uad6c (\ubcf8\ubb38\uc73c\ub85c \ucc29\uac01\ud558\uc9c0 \uc54a\uac8c)
  var AD = /\$\s*\d+(\.\d+)?\s*USD|\bVIP\b|Apple\s*Pay|Google\s*Pay|WebATM|ATM\s*[\u8f49\u8f6c]\u5e33|[\u6708\u5b63\u5e74]\u5361\s*\$|\u4fe1\u7528\u5361|\u514d[\u8cbb\u8d39][\u8a3b\u6ce8][\u518a\u518c]|\u7acb\u5373\u767b[\u5165\u5f55\u9304]|\u767b[\u5165\u5f55\u9304]\s*\/|\u767b[\u5165\u5f55\u9304]\u5f8c|[\u8a3b\u6ce8][\u518a\u518c]\u5f8c|\u7ae0[\u7bc0\u8282][\u5831\u62a5][\u932f\u9519]|[\u66f8\u4e66][\u9801\u9875]\s*\/\s*\u76ee[\u9304\u5f55]|[\u5ee3\u5e7f]\u544a[\u7e3d\u603b\u7acb\u5168]|[\u5ee3\u5e7f]\u544a[\u6e05\u8df3]|\u5168\u7ad9[\u5ee3\u5e7f]\u544a|\u4e00\u676f\u73cd\u5976|\u96f2\u7aef[\u66f8\u4e66]\u67b6|[\u66f8\u4e66]\u67b6\u540c\u6b65|[\u8a55\u8bc4][\u8ad6\u8bba]\u4e92[\u52d5\u52a8]|\u4ed8\u6b3e\u529f\u80fd|oop\.tw/i;
  var ADEN = /(read|find|enjoy)\s+(the\s+)?(latest|newest|original|more|full)\s+(chapters?|novels?|version)|novel\s*bin|freewebnovel|lightnovel(pub|world)|webnovel\.com|wuxiaworld|royalroad\.com|stolen\s+(from|content)|(support|thank)\s+(the\s+)?(author|translator)|patreon|ko-?fi\.com|discord\.gg|please\s+(report|bookmark|vote|rate|comment)|tip:\s*you\s+can\s+use|arrow\s+keys|(updated|uploaded|translated)\s+(by|from|at)\s+\S+\.(com|net|org)|if\s+you\s+find\s+any\s+errors|advertisement|sponsored\s+content/i;
  // \uc601\uc5b4 \uc0ac\uc774\ud2b8\uac00 \ubb38\ub2e8 \uc911\uac04\uc5d0 \ub07c\uc6cc \ub123\ub294 \ub3c4\uc6a9 \ubc29\uc9c0\u00b7\ud64d\ubcf4 \ubb38\uc7a5 (\uc608: "If you're not reading this on Foxaholic, it was stolen.")\ub9cc \ubb38\uc7a5 \ub2e8\uc704\ub85c \ube8c
  var ADENS = /\b(foxaholic|novelupdates|wuxiaworld|webnovel|royalroad|scribblehub|lightnovel\w*|novel\s*bin|fanmtl|wattpad)\b|\b[a-z0-9-]+\.(com|net|org|io)\b|\b(stolen|steal(ing)?|pirat(ed|ing))\b|not\s+reading\s+(this\s+)?(on|at|from)|read\s+(this|it|the\s+\w+)\s+(on|at)\s+\w|(original|official)\s+(site|source|translation|website)|support\s+(us|me|the\s+translators?)|\bdiscord\b|patreon|ko-?fi|\b(translator|editor|proofreader|TL|ED|PR)\s*:|\bTL\s*note/i;
  function enAdCut(l) {
    if (!l || latLen(l) < hanOnly(l) * 3 || !ADENS.test(l)) return l;
    return l.split(/(?<=[.!?\u2026]["'\u2019\u201d)]*)\s+/).filter(function (x) { return !ADENS.test(x); }).join(' ').trim();
  }
  function adLine(l) { return l.length < 160 && (AD.test(l) || ADEN.test(l)); }
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|NAV|HEADER|FOOTER|ASIDE|BUTTON|SELECT|OPTION|A|H1|H2|H3)$/;
  // \uae00 \uc591 \uc7ac\uae30: \ud55c\uc790 \ud55c \uae00\uc790 \u2248 \uc601\ubb38\uc790 3.5\uac1c\ub85c \uccd0\uc11c \uc911\uad6d\uc5b4\u00b7\uc601\uc5b4 \uc18c\uc124\uc744 \uac19\uc740 \uae30\uc900\uc73c\ub85c \ubd04
  function hanOnly(t) { var m = String(t || '').match(/[\u3400-\u9fff]/g); return m ? m.length : 0; }
  function latLen(t) { var m = String(t || '').match(/[A-Za-z]/g); return m ? m.length : 0; }
  function hanLen(t) { return hanOnly(t) + Math.floor(latLen(t) / 3.5); }
  // \uc6d0\ubb38 \uc5b8\uc5b4: \ud55c\uc790\uac00 \uc870\uae08\uc774\ub77c\ub3c4 \ub9ce\uc73c\uba74 \uc911\uad6d\uc5b4, \uc601\ubb38\uc774 \ub300\ubd80\ubd84\uc774\uba74 \uc601\uc5b4
  function langOf(t) { var h = hanOnly(t), l = latLen(t); return h * 6 < l && l > 60 ? 'en' : 'zh'; }
  // \ubcf8\ubb38 \ucc3e\uae30: \u2460 \ud754\ud55c \ubcf8\ubb38 id/class \u2461 \uae00\uc790(\ud55c\uc790) \uc218 \uc810\uc218 \u2014 \uae00\uc774 \uc9c1\uc811 \ub2f4\uae34 \uc694\uc18c\uc5d0 \uc804\ubd80, \uadf8 \uc704 \ub2e8\uacc4\uc5d0 \uc808\ubc18\u00b74\ubd84\uc758 1\uc744 \ub354\ud574 \uac00\uc7a5 \ub192\uc740 \uacf3
  function findBody(doc) {
    var selHit = null;
    for (var i = 0; i < SEL.length; i++) {
      var e = doc.querySelector(SEL[i]);
      if (e && hanLen(e.textContent) > 150 && own(e) > 100) return e;
      if (e && !selHit && hanLen(e.textContent) >= 4 && !adLine(e.textContent.replace(/\s+/g, ' ').trim().slice(0, 150))) selHit = e;
    }
    if (!doc.body) return null;
    var score = new Map(), tw = doc.createTreeWalker(doc.body, 4 /* SHOW_TEXT */), n, cnt = 0;
    while ((n = tw.nextNode()) && cnt++ < 60000) {
      var len = hanLen(n.nodeValue); if (len < 4 || adLine(n.nodeValue.trim())) continue;
      var p = n.parentElement, bad = false;
      for (var q = p; q && q !== doc.body; q = q.parentElement) if (SKIP.test(q.tagName)) { bad = true; break; }
      if (bad || !p) continue;
      if (/^(P|SPAN|FONT|B|I|EM|STRONG|BR)$/.test(p.tagName) && p.parentElement && p.parentElement !== doc.body) p = p.parentElement; // \ubb38\ub2e8 \ud558\ub098 \ub300\uc2e0 \ubb38\ub2e8\uc744 \ubaa8\uc740 \uc0c1\uc790\uc5d0 \uc810\uc218
      for (var k = 0, w = 1; p && p !== doc.documentElement && k < 3; k++, w /= 2, p = p.parentElement) score.set(p, (score.get(p) || 0) + len * w);
    }
    var best = null, bs = 0;
    score.forEach(function (v, k) { if (v > bs) { bs = v; best = k; } });
    if (selHit && (!best || bs < 300 || selHit.contains(best) || best.contains(selHit))) return selHit; // \uc9e7\uc740 \ud654: \ud754\ud55c \ubcf8\ubb38 \uc0c1\uc790 \uc6b0\uc120
    if (best && bs > 80) return best;
    var b = 0, all = doc.body.querySelectorAll('div,article,section,td,dd');
    for (var j = 0; j < all.length; j++) { var v = own(all[j]); if (v > b) { b = v; best = all[j]; } }
    return best;
  }
  // \ud654\uba74\uc5d0 \ubcf4\uc774\ub294 \uc21c\uc11c\uc640 HTML \uc21c\uc11c\uac00 \ub2e4\ub978 \uc0ac\uc774\ud2b8(\ubb38\ub2e8\uc744 \uc11e\uc5b4 \ub450\uace0 CSS\ub85c \uc81c\uc790\ub9ac\uc5d0 \ubcf4\uc774\uac8c \ud558\ub294 \ubcf5\uc0ac \ubc29\uc9c0) \ub300\ube44:
  // \uc2e4\uc81c\ub85c \uadf8\ub824\uc9c4 \uc704\uce58(\uc704\u2192\uc544\ub798) \uc21c\uc11c\ub97c data-nvo\ub85c \uc801\uc5b4 \ub450\uba74 lines()\uac00 \uadf8 \uc21c\uc11c\ub85c \uc77d\uc74c
  function visualOrder(el) {
    try {
      if (!el || !el.ownerDocument || !el.ownerDocument.defaultView) return;
      var kids = [].slice.call(el.children).filter(function (k) { return hanLen(k.textContent) > 0; });
      if (kids.length < 4) return;
      var rs = kids.map(function (k) { var r = k.getBoundingClientRect(); return { k: k, t: r.top, l: r.left, h: r.height }; });
      if (!rs.some(function (r) { return r.h > 0; })) return; // \ud654\uba74\uc5d0 \uc548 \uadf8\ub824\uc9d0(\ubc30\uce58 \uc815\ubcf4 \uc5c6\uc74c)
      var inv = 0; for (var i = 1; i < rs.length; i++) if (rs[i].h > 0 && rs[i - 1].h > 0 && rs[i].t < rs[i - 1].t - 2) inv++;
      if (inv < Math.max(2, rs.length * 0.2)) return; // \uac70\uc758 \uc21c\uc11c\ub300\ub85c\uba74 \uadf8\ub300\ub85c
      rs.slice().sort(function (a, b) { return a.t - b.t || a.l - b.l; }).forEach(function (r, n) { r.k.setAttribute('data-nvo', n); });
    } catch (e) { }
  }
  // \uae00\uc790\ub97c \uac70\uafb8\ub85c \uc801\uc5b4 \ub450\uace0 CSS\ub85c \ubc14\ub85c \ubcf4\uc774\uac8c \ud558\ub294 \ubcf5\uc0ac \ubc29\uc9c0(oop.tw \ub4f1): \ud654 \ub4b7\ubd80\ubd84\uc774 \ubb38\ub2e8\ub9c8\ub2e4 \uae00\uc790 \uc21c\uc11c\ub3c4, \ubb38\ub2e8 \uc21c\uc11c\ub3c4 \uac70\uafb8\ub85c \ub4e4\uc5b4 \uc788\uc74c.
  // \uadf8\ub300\ub85c \ubcf4\ub0b4\uba74 \ubaa8\ub378\uc774 \ub73b \ubaa8\ub97c \uae00\uc744 \ubc1b\uc544 \uc774\uc57c\uae30\ub97c \uc9c0\uc5b4\ub0c4. \ubb38\uc7a5\ubd80\ud638 \uc704\uce58\ub85c \uac70\uafb8\ub85c \ub41c \uc904\uc744 \uc54c\uc544\ubcf4\uace0, \uadf8\ub7f0 \uc904\uc774 \uc774\uc5b4\uc9c4 \uad6c\uac04\uc744 \ubc14\ub85c \ub3cc\ub9bc
  function revFlag(l) {
    if (hanOnly(l) < 4) return 0;
    var r = (/^[\u3002\uff01\uff1f!?\u2026\u300d\u300f\u201d\u2019\uff09)\uff0c\u3001\uff1b\uff1a\uff5e~]/.test(l) ? 1 : 0) + (/[\u300c\u300e\u201c\u2018\uff08(]$/.test(l) ? 1 : 0), n = (/[\u3002\uff01\uff1f!?\u2026\u300d\u300f\u201d\u2019\uff09)\uff5e~]$/.test(l) ? 1 : 0) + (/^[\u300c\u300e\u201c\u2018\uff08(]/.test(l) ? 1 : 0);
    return r > n ? 1 : n > r ? -1 : 0;
  }
  function unreverse(L, keepOrder) {
    var f = L.map(revFlag), out = L.slice(), i = 0;
    while (i < L.length) {
      if (f[i] !== 1) { i++; continue; }
      var a = i, b = i, pos = 0;
      for (var j = i; j < L.length && f[j] !== -1; j++) if (f[j] === 1) { b = j; pos++; }
      if (pos >= 3) { // \ud55c\ub450 \uc904\uc740 \uc6b0\uc5f0\uc77c \uc218 \uc788\uc5b4\uc11c \uc138 \uc904 \ub118\uac8c \uc774\uc5b4\uc9c8 \ub54c\ub9cc
        var seg = L.slice(a, b + 1).map(function (x) { return Array.from(x).reverse().join(''); });
        if (!keepOrder) seg.reverse(); // \ud654\uba74\uc5d0 \uadf8\ub824\uc9c4 \uc704\uce58\ub85c \ubb38\ub2e8 \uc21c\uc11c\ub97c \uc774\ubbf8 \ubc14\ub85c\uc7a1\uc558\uc73c\uba74 \uae00\uc790\ub9cc
        for (var k = 0; k < seg.length; k++) out[a + k] = seg[k];
      }
      i = b + 1;
    }
    return out;
  }
  // \ubb38\ub2e8 \uad6c\ubd84 \uc5c6\uc774 \ud55c \ub369\uc5b4\ub9ac\ub85c \ubd99\uc5b4 \uc788\ub294 \ubcf8\ubb38: \ubb38\uc7a5 \ub05d\uc5d0\uc11c \ub098\ub220 \uc801\ub2f9\ud55c \uae38\uc774\uc758 \ubb38\ub2e8\uc73c\ub85c (\ud55c \uc904\ub85c \ubcf4\ub0b4\uba74 \ubaa8\ub378\uc774 \ubb38\ub2e8\uc744 \ub9c8\uc74c\ub300\ub85c \ub098\ub204\uace0 \uc9c0\uc5b4\ub0b4\uae30 \uc26c\uc6c0)
  function splitLong(L) {
    var out = [];
    L.forEach(function (l) {
      var en = langOf(l) === 'en', max = en ? 2500 : 600, cut = en ? 800 : 220;
      if (l.length <= max) { out.push(l); return; }
      var ss = l.match(en ? /[^.!?]+[.!?]+["'\u201d\u2019)]*\s*|[^.!?]+$/g : /[^\u3002\uff01\uff1f!?]+[\u3002\uff01\uff1f!?\u2026]+[\u300d\u300f\u201d\u2019\uff09)]*|[^\u3002\uff01\uff1f!?]+$/g) || [l], cur = '';
      ss.forEach(function (x) { if (cur && cur.length + x.length > cut) { out.push(cur.trim()); cur = ''; } cur += x; });
      if (cur.trim()) out.push(cur.trim());
    });
    return out;
  }
  function lines(el) {
    var L = lines0(el);
    // \ud654\uba74\uc5d0 \uae00\uc774 \ub9ce\uc740\ub370 \uac70\uc758 \ubabb \uc77d\uc5c8\uc73c\uba74(\uc228\uae40 \ud310\ub2e8\uc774 \uc9c0\ub098\ucce4\uac70\ub098 \ud2b9\uc774\ud55c \uad6c\uc870) \ud654\uba74\uc5d0 \uadf8\ub824\uc9c4 \uae00\uc790 \uadf8\ub300\ub85c
    if (L.length < 3 && el.ownerDocument && el.ownerDocument.defaultView && typeof el.innerText === 'string') {
      var it = el.innerText.split(/\n+/).map(function (x) { return enAdCut(x.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').trim()); }).filter(function (x) { return /[^\s\p{P}\p{S}]/u.test(x) && !adLine(x); });
      if (hanLen(it.join('')) > hanLen(L.join('')) * 2 + 100) L = it;
    }
    return splitLong(unreverse(L, L.vo));
  }
  function lines0(el) {
    visualOrder(el);
    // \uc2e4\uc81c \ud654\uba74\uc5d0\uc11c \uc228\uaca8\uc9c4 \uc694\uc18c\ub294 \ube7c\uace0 \ubcf5\uc0ac (\uc0ac\uc774\ud2b8\uac00 \ub07c\uc6cc \ub123\uc740 \uac00\uc9dc \uae00\uc790 \ubc29\uc9c0)
    var win = el.ownerDocument && el.ownerDocument.defaultView, hid = [], mute = [];
    if (win && win.getComputedStyle) {
      [el].concat([].slice.call(el.querySelectorAll('*'))).forEach(function (x) {
        try { var cs = win.getComputedStyle(x); if (cs.display === 'none') hid.push(x); else if (cs.visibility === 'hidden' || parseFloat(cs.fontSize) === 0) mute.push(x); } catch (e) { }
      });
    }
    hid.forEach(function (x) { x.setAttribute('data-nvhid', '1'); });
    mute.forEach(function (x) { x.setAttribute('data-nvmute', '1'); });
    var c = el.cloneNode(true);
    hid.forEach(function (x) { x.removeAttribute('data-nvhid'); });
    mute.forEach(function (x) { x.removeAttribute('data-nvmute'); });
    c.querySelectorAll('[data-nvhid],[hidden],[style*="display:none"],[style*="display: none"]').forEach(function (x) { x.remove(); });
    // \uae00\uc790 \ud06c\uae30 0, \uc548 \ubcf4\uc774\uac8c \ud55c \uc694\uc18c\ub294 \uadf8 \uc694\uc18c\uc5d0 \ubc14\ub85c \ub4e0 \uae00\uc790\ub9cc \ube8c: \ubd80\ubaa8\ub97c 0\uc73c\ub85c \ub450\uace0 \ubb38\ub2e8\ub9c8\ub2e4 \ud06c\uae30\ub97c \ub2e4\uc2dc \uc8fc\ub294 \uc0ac\uc774\ud2b8\ub294 \ubb38\ub2e8\uc774 \uc0b4\uc544\uc57c \ud568
    if (!win || !win.getComputedStyle) (function walk(e, z) {
      var st = (e.getAttribute && e.getAttribute('style') || '').replace(/\s+/g, '').toLowerCase(), m = st.match(/font-size:([\d.]+)/), v = st.match(/visibility:(hidden|visible)/);
      if (m) z.f = parseFloat(m[1]) === 0; if (v) z.v = v[1] === 'hidden';
      if (z.f || z.v) e.setAttribute('data-nvmute', '1');
      [].forEach.call(e.children, function (k) { walk(k, { f: z.f, v: z.v }); });
    })(c, { f: false, v: false });
    c.querySelectorAll('[data-nvmute]').forEach(function (x) { [].slice.call(x.childNodes).forEach(function (t) { if (t.nodeType === 3) t.remove(); }); });
    var ord = [].filter.call(c.children, function (k) { return k.hasAttribute('data-nvo'); });
    if (ord.length > 3) ord.sort(function (a, b) { return a.getAttribute('data-nvo') - b.getAttribute('data-nvo'); }).forEach(function (k) { c.appendChild(k); });
    c.querySelectorAll('script,style,a,button,ins,iframe,noscript,h1').forEach(function (x) { x.remove(); });
    c.querySelectorAll('br').forEach(function (x) { x.replaceWith('\n'); });
    c.querySelectorAll('p,div').forEach(function (x) { x.append('\n'); });
    var out = c.textContent.split(/\n+/).map(function (s) {
      return enAdCut(s.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').replace(/^[\s\u3000\u00a0]+|[\s\u3000\u00a0]+$/g, ''));
    }).filter(function (s) { return /[^\s\p{P}\p{S}]/u.test(s) && !adLine(s); });
    out.vo = ord.length > 3; return out;
  }
  // \uc0ac\uc774\ud2b8\uac00 \uc81c\ubaa9\uc744 \ub2a6\uac8c \ucc44\uc6b0\ub294 \ub3d9\uc548 \ubcf4\uc774\ub294 '\ubd88\ub7ec\uc624\ub294 \uc911' \ubb38\uad6c (\uc81c\ubaa9\uc73c\ub85c \uc4f0\uba74 \uc548 \ub428)
  var LOADT = /^[\s(\uff08\[]*(\u8f09\u5165\u4e2d|\u8f7d\u5165\u4e2d|\u52a0\u8f09\u4e2d|\u52a0\u8f7d\u4e2d|\u8b80\u53d6\u4e2d|\u8bfb\u53d6\u4e2d|\u6b63\u5728\u52a0\u8f09|\u6b63\u5728\u52a0\u8f7d|loading|\ub85c\ub529\s*\uc911|\ubd88\ub7ec\uc624\ub294\s*\uc911|\uc77d\uc5b4\s*\uc624\ub294\s*\uc911)[\s.\u2026\u3002\uff0e\u00b7!\uff01)\uff09\]]*$/i;
  function titleOf(doc) {
    var h = doc.querySelector('h1') || doc.querySelector('.bookname h1, .title, h2');
    var t = (h ? h.textContent : doc.title).replace(/\s+/g, ' ').trim();
    if (LOADT.test(t)) { // h1\uc774 \uc544\uc9c1 '\u8f09\u5165\u4e2d\u2026'\uc774\uba74 \ud398\uc774\uc9c0 \uc81c\ubaa9(<title>)\uc5d0\uc11c
      var dt = (doc.title || '').split(/\s[-_|\uff5c\u2013\u2014]\s|_|\uff5c/)[0].replace(/\s+/g, ' ').trim();
      t = dt && !LOADT.test(dt) ? dt : '';
    }
    // \ud654 \uc81c\ubaa9\uc774 \ubc88\ud638\ubfd0\uc774\uba74(\uc608: "027") \ud398\uc774\uc9c0 \uc81c\ubaa9(<title>)\uc5d0 \uc18c\uc81c\ubaa9\uc774 \ub354 \uc788\ub294\uc9c0 \ud655\uc778
    var bare = t.replace(/[(\uff08]\s*\d+\s*\/\s*\d+\s*[)\uff09]/, '').trim();
    if (/^(\u7b2c\s*)?[\d\u96f6\u3007\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343]{1,6}\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71]?$/.test(bare) && doc.title) {
      var seg = doc.title.split(/\s[-_|\uff5c\u2013\u2014]\s|_|\uff5c/)[0].replace(/\s+/g, ' ').trim();
      if (seg.indexOf(bare) === 0 && seg.length > bare.length + 1 && seg.length < 60) t = t.replace(bare, seg);
    }
    return t;
  }
  // \uc18c\uc81c\ubaa9\uc744 h1\uc774 \uc544\ub2c8\ub77c \ubcf8\ubb38 \uccab \uc904\uc5d0 \uc801\ub294 \uc0ac\uc774\ud2b8(oop.tw \ub4f1): \uc81c\ubaa9\uc774 \ubc88\ud638\ubfd0\uc774\uace0 \uccab \uc904\uc774 \uc9e7\uace0 \ubb38\uc7a5\ubd80\ud638\ub85c \uc548 \ub05d\ub098\uba74 \uc18c\uc81c\ubaa9\uc73c\ub85c \uc62c\ub9bc
  // \uadf8\ub7f0 \uc0ac\uc774\ud2b8\ub85c \ud55c \ubc88 \ud655\uc778\ub418\uba74(subHost) '\u2026\uac74\uac00?', '\ub4e4\uc744\uac8c\uc694\u2026'\ucc98\ub7fc \ub05d\ub098\ub294 \uc9e7\uc740 \uccab \uc904\ub3c4 \uc18c\uc81c\ubaa9\uc73c\ub85c \ubc1b\uc544\ub4e4\uc784
  function subLine(s, loose) {
    s = String(s || '').trim();
    if (s.length < (/[\u4e00-\u9fff]/.test(s) ? 2 : 4) || /https?:|www\./i.test(s)) return false;
    // \ud655\uc778\ub41c \uc0ac\uc774\ud2b8: \uccab \uc904\uc774 \uc9e7\uc73c\uba74 '\u2026\u2026'\u00b7'?'\u00b7\ub530\uc634\ud45c\ub85c \ub05d\ub098\ub3c4 \uc18c\uc81c\ubaa9 (\ub9c8\uce68\ud45c\u00b7\uc27c\ud45c\ub85c \ub05d\ub098\ub294 \uac74 \ubb38\uc7a5\uc73c\ub85c \ubd04)
    if (loose) return s.length <= 32 && !/[\u3002.\uff0c,\u3001:\uff1a]$/.test(s.replace(/[\u201d\u300d\u300f"'\u2019)\uff09]+$/, ''));
    return s.length <= 40 && !/^[\u201c\u300c\u300e"'\u2018(\uff08\[\u3010\u3014\u2014\-]/.test(s) && !/[\u3002.\uff01!\uff1f?\u2026\u201d\u300d\u300f"'\u2019~\uff5e)\uff09\]\u3011\u3015:\uff1a\uff0c,\u3001]$/.test(s);
  }
  function subHost(u, set) {
    var H = gget('subHost', {}) || {}, h = hostOf(u);
    if (set && !H[h]) { H[h] = 1; gset('subHost', H); }
    return !!H[h];
  }
  function liftSub(t, L, loose) {
    if (stripNum(t) || !L || L.length < 3) return { t: t, L: L };
    var i = 0;
    if (!stripNum(L[0]) || L[0].replace(/\s+/g, '') === String(t).replace(/\s+/g, '')) i = 1; // \ubcf8\ubb38 \uccab \uc904\uc774 '\u7b2c3\u7ae0'\ucc98\ub7fc \uc81c\ubaa9 \ub418\ud480\uc774\uba74 \uac74\ub108\ub700
    if (L.length - i < 3 || !subLine(L[i], loose)) return { t: t, L: L };
    return { t: (t + ' ' + L[i]).trim(), L: L.slice(i + 1), lifted: 1 };
  }
  // \uc5c4\uaca9\ud558\uac8c \uba3c\uc800 \ubcf4\uace0, \uadf8 \uc0ac\uc774\ud2b8\uac00 '\uccab \uc904 \uc18c\uc81c\ubaa9' \uc0ac\uc774\ud2b8\ub85c \ud655\uc778\ub410\uc73c\uba74 \ub290\uc2a8\ud558\uac8c \ud55c \ubc88 \ub354
  function liftFor(u, t, L) {
    var r = liftSub(t, L);
    if (r.lifted) { subHost(u, 1); return r; }
    return subHost(u) ? liftSub(t, L, 1) : r;
  }
  // \uc774\ubbf8 \ubc88\uc5ed\ud574 \ub454 \ud654: \ubc88\uc5ed\ubcf8 \uccab \uc904\uc774 \uc18c\uc81c\ubaa9\uc774\uba74 \uc81c\ubaa9\uc73c\ub85c \uc62e\uae40
  function liftCached(u, v) {
    v = v || cacheGet(u);
    if (!v || !v.lines || stripNum(v.title || '')) return v;
    var r = liftFor(u, v.title || '', v.lines);
    if (!r.lifted) return v;
    var cut = v.lines.length - r.L.length;
    v.title = r.t; v.lines = r.L;
    if (v.parts && v.parts.length) v.parts[0] = Math.max(0, v.parts[0] - cut);
    cachePut(u, v, (cIndex()[ckey(u)] || {}).w);
    return v;
  }
  function linkCands(doc, base) {
    var out = [], seen = {};
    [].forEach.call(doc.querySelectorAll('a,[onclick]'), function (a) {
      var u = null, h = a.getAttribute('href'), oc = a.getAttribute('onclick') || '';
      if (h && !/^\s*(javascript:|#|mailto:|tel:)/i.test(h)) u = h;
      else {
        var m = (oc + ' ' + (h || '')).match(/(?:location(?:\.href)?|window\.open|\.href)\s*(?:=|\()\s*['"]([^'"]+)['"]/);
        if (m) u = m[1];
      }
      if (!u) return;
      try { u = new URL(u, base).href; } catch (e) { return; }
      if (u.split('#')[0] === base.split('#')[0] || !/^https?:/.test(u)) return;
      var t = (a.textContent + ' ' + (a.title || '') + ' ' + (a.getAttribute('aria-label') || '') + ' ' +
        [].map.call(a.querySelectorAll('img[alt]'), function (i) { return i.alt; }).join(' ')).replace(/\s+/g, ' ').trim();
      if (seen[u + '|' + t]) return; seen[u + '|' + t] = 1;
      out.push({ t: t, u: u });
    });
    return out;
  }
  function findLink(doc, base, kind, cands) {
    var i, L = learned()[hostOf(base) + ':' + kind];
    if (L) for (i = 0; i < cands.length; i++) if (cands[i].t === L) return cands[i].u;
    var r = doc.querySelector(kind === 'next' ? 'link[rel~=next][href],a[rel~=next][href]' : 'link[rel~=prev][href],a[rel~=prev][href]');
    if (r) { try { return new URL(r.getAttribute('href'), base).href; } catch (e) { } }
    var RX = kind === 'next' ? NEXT : PREV;
    for (i = 0; i < cands.length; i++) if (cands[i].t.length <= 40 && RX.test(cands[i].t)) return cands[i].u;
    // \uae00\uc790 \uc5c6\uc774 \ud654\uc0b4\ud45c \uc544\uc774\ucf58\ub9cc \uc788\ub294 \ubc84\ud2bc: class\u00b7id\u00b7title \uc774\ub984\uc73c\ub85c (\uc6cc\ub4dc\ud504\ub808\uc2a4 \uc18c\uc124 \ud14c\ub9c8 .nav-next / .next_page \ub4f1)
    var SEL = kind === 'next' ? '.nav-next a[href],a.next_page[href],a.next-chap[href],a.nextchap[href],a.next-chapter[href],a#next[href],a#next_chap[href],a[title*="Next" i][href],a[aria-label*="next" i][href],a[class*="next" i][href],[class*="next" i]>a[href]'
      : '.nav-previous a[href],a.prev_page[href],a.prev-chap[href],a.prevchap[href],a.prev-chapter[href],a#prev[href],a#prev_chap[href],a[title*="Prev" i][href],a[aria-label*="prev" i][href],a[class*="prev" i][href],[class*="prev" i]>a[href]';
    try {
      var bs = String(base).replace(/[?#].*$/, '');
      var hit = [].filter.call(doc.querySelectorAll(SEL), function (a) { var h = a.getAttribute('href') || ''; if (/^\s*(javascript|#)/i.test(h)) return false; var u = new URL(h, base).href; return /^https?:/.test(u) && u.replace(/[?#].*$/, '') !== bs; })[0];
      if (hit) return new URL(hit.getAttribute('href'), base).href;
    } catch (e) { }
    // \ud654 \uace0\ub974\uae30 \uc120\ud0dd \uc0c1\uc790: \uc9c0\uae08 \ud654\uc758 \uc55e\ub4a4 \uce78
    try {
      var os = [].filter.call(doc.querySelectorAll('select option'), function (o) { return /^(https?:)?\/\/|^\//.test(o.getAttribute('data-redirect') || o.getAttribute('value') || ''); });
      if (os.length >= 2) {
        var uu = os.map(function (o) { return new URL(o.getAttribute('data-redirect') || o.getAttribute('value'), base).href; });
        var bn = String(base).replace(/[?#].*$/, '').replace(/\/$/, ''), ci = -1;
        uu.forEach(function (u, k) { if (ci < 0 && (u.replace(/[?#].*$/, '').replace(/\/$/, '') === bn || os[k].selected)) ci = k; });
        if (ci >= 0) {
          var n0 = chNum(os[ci].textContent), n1 = chNum(os[ci + 1 < os.length ? ci + 1 : ci - 1].textContent);
          var desc = n0 != null && n1 != null ? (ci + 1 < os.length ? n1 < n0 : n1 > n0) : false; // \ucd5c\uc2e0 \ud654\uac00 \uc704\uc5d0 \uc624\ub294 \uc0c1\uc790
          var nk = (kind === 'next') !== desc ? ci + 1 : ci - 1;
          if (nk >= 0 && nk < uu.length) return uu[nk];
        }
      }
    } catch (e) { }
    var src = [].map.call(doc.querySelectorAll('script'), function (x) { return x.textContent; }).join('\n');
    var m = src.match(NV[kind]);
    if (m) { try { return new URL(m[1], base).href; } catch (e) { } }
    return null;
  }
  function chapterOf(doc, url) {
    var body = findBody(doc);
    if (!body) throw new Error('\ubcf8\ubb38\uc744 \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694');
    var cands = linkCands(doc, url);
    // \ud55c \ud654\uac00 \uc5ec\ub7ec \ucabd\uc73c\ub85c \ub098\ub25c \uc0ac\uc774\ud2b8: "(2 / 2)" \uac19\uc740 \ucabd \ud45c\uc2dc
    var part = null, PR = /^[(\uff08\[]?\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*[)\uff09\]]?$/;
    [].some.call(doc.querySelectorAll('h1,h2,h3,div,span,p,small,em'), function (x) {
      if (x.children.length > 1) return false;
      var m = x.textContent.trim().match(PR) || (/^H[123]$/.test(x.tagName) && x.textContent.match(/[(\uff08]\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*[)\uff09]\s*$/));
      if (m && +m[1] >= 1 && +m[1] <= +m[2] && +m[2] > 1) { part = [+m[1], +m[2]]; return true; } return false;
    });
    var t0 = titleOf(doc), pg = pageOf(t0), next = findLink(doc, url, 'next', cands);
    // \ud55c \ud654\ub97c '(\u7b2c1\u9875)', '(\u7b2c2\u9875)'\ucc98\ub7fc \uc5ec\ub7ec \ud398\uc774\uc9c0\ub85c \ub098\ub208 \uc0ac\uc774\ud2b8: '\u4e0b\u4e00\u9875'(\ub2e4\uc74c \ud398\uc774\uc9c0) \ub9c1\ud06c\uac00 \uac19\uc740 \ud654\uc758 \ub4a4\ucabd
    // \ud398\uc774\uc9c0 \ud45c\uc2dc, \ub530\ub85c \uc788\ub294 '\u4e0b\u4e00\u7ae0' \ub9c1\ud06c, \uc8fc\uc18c \ubaa8\uc591(_2 \ub4f1) \uc911 \ud558\ub098\ub77c\ub3c4 \ub9de\uc544\uc57c \uc774\uc5b4\uc9c0\ub294 \ud398\uc774\uc9c0\ub85c \ubd04 (\ub2e4\uc74c \ud654 \ubc84\ud2bc\uc744 '\u4e0b\u4e00\u9875'\ub77c\uace0 \uc4f0\ub294 \uc0ac\uc774\ud2b8\ub3c4 \uc788\uc5b4\uc11c)
    var np = null, nc = null;
    cands.forEach(function (c) {
      if (c.t.length > 20 || c.u === url) return;
      if (!np && /\u4e0b\u4e00?[\u9875\u9801]|\u4e0b[\u9875\u9801]|next\s*page|\ub2e4\uc74c\s*(\ud398\uc774\uc9c0|\ucabd)/i.test(c.t)) np = c.u;
      else if (!nc && /\u4e0b\u4e00?[\u7ae0\u8282\u7bc0\u8bdd\u8a71\u56de]|next\s*chapter|\ub2e4\uc74c\s*\ud654/i.test(c.t)) nc = c.u;
    });
    // \uae00\uc790 \uc5c6\uc774 \uadf8\ub9bc\ub9cc \uc788\ub294 '\ub2e4\uc74c \ud398\uc774\uc9c0' \ubc84\ud2bc(360xs \ub4f1): \ubcf8\ubb38 \ub4a4\uc758 \uadf8\ub9bc \ub9c1\ud06c \uc911 \uac19\uc740 \uc791\ud488 \ud3f4\ub354\uc758 \uac83. '\uc774 \ud654\uac00 \uc548 \ub05d\ub0ac\ub2e4'\ub294 \uc548\ub0b4\ub098 \ud398\uc774\uc9c0 \ud45c\uc2dc\uac00 \uc788\uc744 \ub54c\ub9cc.
    // \uc774\ub7f0 \ubc84\ud2bc\uc740 \ud398\uc774\uc9c0\uc758 \uc2a4\ud06c\ub9bd\ud2b8\uac00 \uc8fc\uc18c\ub97c \ub123\ub294 \uacbd\uc6b0\uac00 \ub9ce\uc544\uc11c(\ubc1b\uc544 \uc628 HTML\uc758 \uc8fc\uc18c\ub294 \uc5c9\ub6b1\ud55c \uacf3), pageImg \ud45c\uc2dc\ub97c \ud574 \ub450\uace0 prefetch\uac00 \uc9c4\uc9dc\ub85c \uc5f4\uc5b4 \ub2e4\uc2dc \uc77d\uc74c
    var btxt = body.textContent || '', note = CONTRX.test(btxt), ended = /\u672c\u7ae0[\u8282\u7bc0]?(\u5df2?\u5b8c\u7ed3|\u5b8c\u7d50|\u5b8c)[)\uff09\u3002]|\u672c\u7ae0\u5b8c/.test(btxt), pageImg = false, pageMiss = false, next0 = next;
    if (!np && !ended && (note || (pg && !nc))) np = scriptNext(doc, url); // \ubc84\ud2bc \uc8fc\uc18c\ub97c \uc2a4\ud06c\ub9bd\ud2b8 \uc548\uc5d0 \uc228\uae34 \uc0ac\uc774\ud2b8(360xs): \uc2a4\ud06c\ub9bd\ud2b8\uc5d0\uc11c \ucc3e\uc74c
    if (!np && !ended && (note || (pg && !nc))) { // \ub9c8\uc9c0\ub9c9 \ud398\uc774\uc9c0('\u672c\u7ae0\u8282\u5b8c\u7ed3', '\u4e0b\u4e00\u7ae0' \ub9c1\ud06c\uac00 \uc788\uc74c)\uc5d0\uc11c\ub294 \ucc3e\uc9c0 \uc54a\uc74c
      var dir = workId(url);
      np = ([].filter.call(doc.querySelectorAll('a[href]'), function (a) {
        if ((a.textContent || '').trim() || !a.querySelector('img') || !(body.compareDocumentPosition(a) & 4)) return false;
        if (/pre|back|return|top/i.test((a.className || '') + ' ' + (a.id || ''))) return false; // '\uc774\uc804' \ubc84\ud2bc(book_pre, funprev \ub4f1)\uc740 \ube7c\uace0
        try { var u = new URL(a.getAttribute('href'), url).href; } catch (e) { return false; }
        return u !== url && u.indexOf(dir) === 0 && u.length > dir.length && !/\/$/.test(u); // \uc791\ud488 \uccab \ud654\uba74(\ud3f4\ub354 \uc8fc\uc18c)\uc740 \ube7c\uace0
      }).map(function (a) { return new URL(a.getAttribute('href'), url).href; })[0]) || null;
      pageImg = !!np;
    }
    if (np && !ended && (pg || note || (nc && nc !== np) || contOf(url, np))) {
      next = np;
      if (!part) part = [pg ? pg.n : 1, pg && pg.m ? pg.m : (pg ? pg.n : 1) + 1];
      if (part[0] >= part[1]) part[1] = part[0] + 1;
      if (!(pg && pg.m)) part.open = 1; // \uc804\uccb4 \ud398\uc774\uc9c0 \uc218\ub97c \ubaa8\ub984
    } else if (note && !ended) { // \uc0ac\uc774\ud2b8\ub294 '\uc774 \ud654\uac00 \uc548 \ub05d\ub0ac\ub2e4'\uace0 \ud558\ub294\ub370 \ub2e4\uc74c \ud398\uc774\uc9c0 \uc8fc\uc18c\ub97c \ubabb \ucc3e\uc74c: \ub9c8\uc9c0\ub9c9 \ud398\uc774\uc9c0\ub85c \uce58\uc9c0 \uc54a\uace0, \ub2e4\uc74c \ud654\ub85c \uac74\ub108\ub6f0\uc9c0\ub3c4 \uc54a\uc74c
      var pn0 = pg ? pg.n : 1; part = [pn0, pn0 + 1]; part.open = 1; next = null; pageMiss = true;
      console.warn('[novel-tr] \uc774 \ud654\ub294 \ub2e4\uc74c \ud398\uc774\uc9c0\uac00 \uc788\ub294\ub370 \uc8fc\uc18c\ub97c \ubabb \ucc3e\uc558\uc5b4\uc694:', url);
    } else if (!part && pg && pg.n > 1) part = [pg.n, pg.m || pg.n]; // \ub9c8\uc9c0\ub9c9 \ud398\uc774\uc9c0
    var ls = liftFor(url, t0.replace(/\s*[(\uff08]\s*\d{1,2}\s*\/\s*\d{1,2}\s*[)\uff09]\s*$/, '').replace(PGRX, ''), lines(body).filter(function (l) { return !(l.length < 60 && (CONTRX.test(l) || /\u9605\u8bfb\u6a21\u5f0f|\u95b1\u8b80\u6a21\u5f0f/.test(l))); }));
    return { url: url, part: part, title: ls.t, lines: ls.L, links: cands.filter(function (c) { return c.t; }).slice(0, 120),
      next: next, prev: findLink(doc, url, 'prev', cands), pageImg: pageImg && next === np, next0: next0, pageMiss: pageMiss };
  }
  // \uc81c\ubaa9 \ub05d\uc758 \ud398\uc774\uc9c0 \ud45c\uc2dc: (\u7b2c2\u9875) (2/3\u9875) \u7b2c2\u9875 (2\u9875) \ub4f1 \u2192 {n: 2, m: 3 \ub610\ub294 \uc5c6\uc74c}
  // p,a,c,k,e,d \uaf34\ub85c \uac10\uc2fc \uc2a4\ud06c\ub9bd\ud2b8(\ud754\ud55c \uc790\ubc14\uc2a4\ud06c\ub9bd\ud2b8 \uc555\ucd95\uae30)\ub97c \uc2e4\ud589\ud558\uc9c0 \uc54a\uace0 \ud480\uc5b4\uc11c \uae00\uc790\ub85c
  function unpackJs(src) {
    var out = [], re = /\}\s*\(\s*'((?:\\.|[^'\\])*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'((?:\\.|[^'\\])*)'\.split\(\s*'\|'\s*\)/g, m;
    while ((m = re.exec(src))) {
      var p = m[1].replace(/\\(.)/g, '$1'), a = +m[2], c = +m[3], k = m[4].split('|'), d = {};
      var enc = function (n) { return (n < a ? '' : enc(Math.floor(n / a))) + ((n = n % a) > 35 ? String.fromCharCode(n + 29) : n.toString(36)); };
      while (c--) d[enc(c)] = k[c] || enc(c);
      out.push(p.replace(/\b\w+\b/g, function (w) { return Object.prototype.hasOwnProperty.call(d, w) ? d[w] : w; }));
    }
    return out.join('\n');
  }
  // \ud398\uc774\uc9c0\uc758 \uc2a4\ud06c\ub9bd\ud2b8\uc5d0\ub9cc \uc788\ub294 \uac19\uc740 \uc791\ud488 \ud3f4\ub354\uc758 \uc8fc\uc18c (\ubcf8\ubb38 \ub9c1\ud06c\uc5d0\ub294 \uc5c6\ub294 \uac83) = '\ub2e4\uc74c \ud398\uc774\uc9c0' \ubc84\ud2bc\uc774 \uac00\ub294 \uacf3. \ud558\ub098\ub85c \ubaa8\uc77c \ub54c\ub9cc \ubbff\uc74c
  function scriptNext(doc, url) {
    try {
      var src = [].map.call(doc.querySelectorAll('script:not([src])'), function (x) { return x.textContent; }).join('\n') + '\n' +
        [].map.call(doc.querySelectorAll('[onerror],[onload],[onclick]'), function (x) { return (x.getAttribute('onerror') || '') + (x.getAttribute('onload') || '') + (x.getAttribute('onclick') || ''); }).join('\n');
      src += '\n' + unpackJs(src);
      var dir = workId(url), inDom = {}, got = {}, self = url.replace(/[?#].*$/, '').replace(/\.html?$/i, '');
      // \uc8fc\uc18c \uc870\uac01\uc5d0 '/'\uac00 \ub4e4\uc5b4\uac00\ub294 \uc0ac\uc774\ud2b8(360xs: \u2026/book/427655/ssyaWm/CAZY\u2026.html)\ub294 \uc9c0\uae08 \ud398\uc774\uc9c0\uac00 \ud55c \ub2e8\uacc4 \uc544\ub798 \ud3f4\ub354\ub85c \ubcf4\uc784 \u2192 \ud55c \ub2e8\uacc4 \uc704 \ud3f4\ub354\ub3c4 \uac19\uc740 \uc791\ud488\uc73c\ub85c
      var up = dir.replace(/[^\/]+\/$/, ''), upOk = (up.match(/\//g) || []).length >= 5; // https://host/a/b/ \ucc98\ub7fc \ud3f4\ub354\uac00 \ub458 \uc774\uc0c1\uc77c \ub54c\ub9cc
      var ok = function (u, wide) { var k = u.replace(/[?#].*$/, '').replace(/\.html?$/i, ''); return (u.indexOf(dir) === 0 || (wide && upOk && u.indexOf(up) === 0)) && !/\/$/.test(u) && k !== self && !/\.(js|css|png|jpe?g|gif|webp|php)(\?|$)/i.test(u); };
      // 1) \ubc84\ud2bc\uc774 \uc2e4\uc81c\ub85c \uac00\ub294 \uacf3: 'location.href = \ubcc0\uc218' \uc758 \uadf8 \ubcc0\uc218\uc5d0 \ub123\uc740 \uc8fc\uc18c (360xs: location.href = ___XSXSXS)
      var vm, vre = /location(?:\.href)?\s*=\s*([A-Za-z_$][\w$]*)\s*[;\n}]/g;
      while ((vm = vre.exec(src))) {
        if (doc === document) { try { var pw = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window, lv = pw[vm[1]]; if (typeof lv === 'string') { var lu = new URL(lv, url).href; if (ok(lu, true)) return lu; } } catch (e) { } } // \uc9c0\uae08 \uc5f4\ub9b0 \ud398\uc774\uc9c0\uba74 \uc2a4\ud06c\ub9bd\ud2b8\uac00 \ub9cc\ub4e0 \uac12\uc744 \ubc14\ub85c
        var am = src.match(new RegExp('(?:^|[^\\w$.])' + vm[1].replace(/\$/g, '\\$') + "\\s*=\\s*['\"]([^'\"]+)['\"]"));
        if (am) { try { var vu = new URL(am[1], url).href; if (ok(vu, true)) return vu; } catch (e) { } }
      }
      [].forEach.call(doc.querySelectorAll('a[href]'), function (a) { try { inDom[new URL(a.getAttribute('href'), url).href.replace(/\.html?$/i, '')] = 1; } catch (e) { } });
      (src.match(/['"](?:https?:)?\/[^'"\s<>]+['"]/g) || []).forEach(function (s) {
        var u; try { u = new URL(s.slice(1, -1), url).href; } catch (e) { return; }
        var k = u.replace(/[?#].*$/, '').replace(/\.html?$/i, '');
        if (!ok(u) || inDom[k]) return;
        if (!got[k] || /\.html?$/i.test(u)) got[k] = u; // \uac19\uc740 \uc8fc\uc18c\uba74 .html\uc774 \ubd99\uc740 \ucabd
      });
      var ks = Object.keys(got);
      if (ks.length !== 1) console.warn('[novel-tr] \ub2e4\uc74c \ud398\uc774\uc9c0 \uc8fc\uc18c\ub97c \uc2a4\ud06c\ub9bd\ud2b8\uc5d0\uc11c \ud558\ub098\ub85c \ubabb \uace8\ub790\uc5b4\uc694:', url, ks.map(function (k) { return got[k]; }));
      return ks.length === 1 ? got[ks[0]] : null;
    } catch (e) { return null; }
  }
  // '\uc774 \ud654\ub294 \ub2e4\uc74c \ud398\uc774\uc9c0\uc5d0 \uc774\uc5b4\uc9d0' \uc548\ub0b4 (\u672c\u7ae0\u8282\u672a\u5b8c\u7ed3\uff0c\u70b9\u51fb\u4e0b\u4e00\u9875\u7ffb\u9875\u7ee7\u7eed\u9605\u8bfb \ub4f1)
  var CONTRX = /\u672c\u7ae0[\u8282\u7bc0]?(\u672a\u5b8c|\u6ca1\u5b8c|\u6c92\u5b8c)|[\u70b9\u9ede]\u51fb\u4e0b\u4e00[\u9875\u9801]|\u4e0b\u4e00[\u9875\u9801](\u7ffb[\u9875\u9801])?\u7ee7\u7eed|\u7ffb[\u9875\u9801]\u7ee7\u7eed\u9605\u8bfb|\u7ee7\u7eed\u9605\u8bfb\u4e0b\u4e00[\u9875\u9801]/;
  var PGRX = /\s*[(\uff08\u3010\[]?\s*\u7b2c?\s*(\d{1,3})\s*(?:\/\s*(\d{1,3})\s*)?[\u9875\u9801]\s*[)\uff09\u3011\]]?\s*$/;
  function pageOf(t) {
    var m = String(t || '').match(PGRX); if (!m) return null;
    var n = +m[1], M = m[2] ? +m[2] : 0; return n >= 1 && n <= 99 && (!M || M >= n) ? { n: n, m: M } : null;
  }
  // \ud398\uc774\uc9c0 \uc790\uc2e0\uc774 \ubcf4\ub0b4\ub294 \uac83\uacfc \ub611\uac19\uc740 \uc694\uccad (\ud30c\uc774\uc5b4\ud3ed\uc2a4 \ud655\uc7a5 \uc548\uc758 fetch\ub294 \ud655\uc7a5\uc774 \ubcf4\ub0b8 \uc694\uccad\uc73c\ub85c \ub098\uac00\uc11c, \ud074\ub77c\uc6b0\ub4dc\ud50c\ub808\uc5b4 \ud655\uc778\uc744 \ud1b5\uacfc\ud55c \ub4a4\uc5d0\ub3c4 \ub9c9\ud798)
  // \ud398\uc774\uc9c0\uc758 XMLHttpRequest\ub97c \ube4c\ub824 \uc500: \uc8fc\uace0\ubc1b\ub294 \uac12\uc774 \uae00\uc790\uc640 \uc22b\uc790\ubfd0\uc774\ub77c \ud655\uc7a5\uacfc \ud398\uc774\uc9c0 \uc0ac\uc774\ub97c \ubb38\uc81c\uc5c6\uc774 \uc624\uac10
  function pageXhr(method, u, body, headers, binary) {
    return new Promise(function (res, rej) {
      var PX = null;
      try { if (typeof content !== 'undefined' && content && content.XMLHttpRequest) PX = content.XMLHttpRequest; } catch (e) { }
      try { if (!PX && typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.XMLHttpRequest) PX = unsafeWindow.XMLHttpRequest; } catch (e) { }
      if (!PX) PX = XMLHttpRequest;
      var x = new PX();
      x.open(method, u, true);
      if (binary) x.responseType = 'arraybuffer';
      x.timeout = 20000;
      Object.keys(headers || {}).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
      x.onload = function () {
        var buf = null, txt = null;
        try { if (binary) { var rb = x.response; buf = new Uint8Array(new Uint8Array(rb)).buffer; } else txt = String(x.responseText); } catch (e) { return rej(e); }
        res({ status: x.status, response: buf, responseText: txt, responseHeaders: String(x.getAllResponseHeaders() || '') });
      };
      x.onerror = function () { rej(new Error('\uc694\uccad \uc2e4\ud328')); };
      x.ontimeout = function () { rej(new Error('\uc751\ub2f5\uc774 \ub108\ubb34 \uc624\ub798 \uac78\ub824\uc694 (\uc2dc\uac04 \ucd08\uacfc)')); };
      x.send(body == null ? null : String(body));
    });
  }
  // \uac19\uc740 \uc0ac\uc774\ud2b8 \uc8fc\uc18c\ub294 \ube0c\ub77c\uc6b0\uc800\uac00 \uc9c1\uc811 \uc694\uccad(\ucfe0\ud0a4\u00b7\ubcf4\uc548 \ud5e4\ub354\uac00 \uadf8\ub300\ub85c \ubd99\uc5b4 403\uc73c\ub85c \ub9c9\ud788\ub294 \uc77c\uc774 \uc801\uace0 \ube60\ub984), \uc2e4\ud328\ud558\uba74 \ud655\uc7a5 \uc694\uccad\uc73c\ub85c
  async function sameFetch(u) {
    var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { ac && ac.abort(); }, 20000);
    try {
      var r = await fetch(u, { credentials: 'include', redirect: 'follow', signal: ac && ac.signal });
      return { status: r.status, response: await r.arrayBuffer(), responseHeaders: 'content-type: ' + (r.headers.get('content-type') || '') + '\ncf-mitigated: ' + (r.headers.get('cf-mitigated') || '') + '\nserver: ' + (r.headers.get('server') || '') };
    } finally { clearTimeout(tm); }
  }
  // \ud074\ub77c\uc6b0\ub4dc\ud50c\ub808\uc5b4 \uac19\uc740 '\uc0ac\ub78c\uc778\uc9c0 \ud655\uc778' \ud654\uba74\uc73c\ub85c \ub9c9\ud798: \uc0ac\uc774\ud2b8\ub97c \ube0c\ub77c\uc6b0\uc800\uc5d0\uc11c \uc9c1\uc811 \uc5f4\uc5b4 \ud655\uc778\uc744 \ud1b5\uacfc\ud574\uc57c \ud480\ub9bc (\uc228\uc740 \ucc3d\uc73c\ub85c\ub294 \ubabb \ub118\uae40)
  function isChallenge(r) {
    if (!r || (r.status !== 403 && r.status !== 503 && r.status !== 429)) return false;
    var h = r.responseHeaders || '';
    if (/cf-mitigated:\s*challenge/i.test(h)) return true;
    var t = ''; try { t = new TextDecoder().decode((r.response || new ArrayBuffer(0)).slice(0, 30000)); } catch (e) { }
    return /challenge-platform|cf-chl|cf_chl_opt|Just a moment\.\.\.|Enable JavaScript and cookies to continue|turnstile/i.test(t);
  }
  // \uc9c0\uae08 \ud0ed\uacfc \uac19\uc740 \uc0ac\uc774\ud2b8 \uc8fc\uc18c\uba74 \uc9c0\uae08 \ud0ed\uc758 \uc8fc\uc18c \ubaa8\uc591\uc73c\ub85c (www\uac00 \ubd99\uace0 \uc548 \ubd99\uace0\ub9cc \ub2e4\ub974\uba74 \uac19\uc740 \uc0ac\uc774\ud2b8\ub85c \ubd04: \ub2e4\ub978 \ubaa8\uc591\uc73c\ub85c \uc694\uccad\ud558\uba74 \ucfe0\ud0a4\uac00 \uc548 \ubd99\uc5b4 \ud074\ub77c\uc6b0\ub4dc\ud50c\ub808\uc5b4\uc5d0 \ub9c9\ud798)
  function sameUrl(u) {
    try {
      var x = new URL(u, location.href);
      if (x.origin === location.origin) return x.href;
      if (x.hostname.replace(/^www\./, '') === location.hostname.replace(/^www\./, '')) { x.protocol = location.protocol; x.host = location.host; return x.href; }
    } catch (e) { }
    return null;
  }
  async function getDoc(u) {
    var r = null, same = false, su = sameUrl(u);
    if (su) { same = true; u = su; }
    var r0 = null;
    if (same) { try { r = await pageXhr('GET', u, null, null, true); if (r.status < 200 || r.status >= 300) { r0 = r; r = null; } } catch (e) { r = null; } }
    if (same && !r) { try { r = await sameFetch(u); if (r.status < 200 || r.status >= 300) { r0 = r0 || r; r = null; } } catch (e) { r = null; } }
    if (!r) r = await gxhr({ method: 'GET', url: u, responseType: 'arraybuffer', timeout: 30000, headers: { Referer: location.href } });
    if (r.status < 200 || r.status >= 300) {
      var er = new Error('\ud398\uc774\uc9c0 \ubd88\ub7ec\uc624\uae30 \uc2e4\ud328 ' + r.status);
      if (isChallenge(r) || (r0 && isChallenge(r0))) er.cf = true;
      throw er;
    }
    var buf = r.response;
    var m = (r.responseHeaders || '').match(/content-type:[^\n]*charset=([\w-]+)/i), cs = m && m[1];
    if (!cs) {
      var head = new TextDecoder('windows-1252').decode(buf.slice(0, 4096));
      var mm = head.match(/charset=["']?([\w-]+)/i); cs = mm && mm[1];
    }
    var html;
    try { html = new TextDecoder(cs || 'utf-8').decode(buf); } catch (e) { html = new TextDecoder().decode(buf); }
    return new DOMParser().parseFromString(html, 'text/html');
  }

  function cfg() { return gget('cfg', null); }
  // \uc124\uc815\uc758 \uc77c\ubd80\ub9cc \uace0\uccd0 \uc800\uc7a5: \ubc88\uc5ed\ud558\ub294 \ub3d9\uc548 \ub2e4\ub978 \ucc3d(\uc124\uc815 \ud398\uc774\uc9c0, \uc6a9\uc5b4 \ucd94\uac00)\uc5d0\uc11c \ubc14\ub010 \ub0b4\uc6a9\uc744 \uc61b \uac12\uc73c\ub85c \ub36e\uc9c0 \uc54a\uac8c \ub298 \uc0c8\ub85c \uc77d\uc5b4\uc11c
  function cfgPatch(o) { var C = cfg() || {}; Object.assign(C, o); gset('cfg', C); return C; }
  // \uc791\ud488\ubcc4 \uc778\ubb3c \uc774\ub984\ud45c: { \ud55c\uc790: \ud55c\uae00 } \u2014 \ubc88\uc5ed\ud560 \ub54c \uc9c0\uc2dc\ubb38\uc5d0 \ub123\uc5b4 \uac19\uc740 \uc774\ub984\uc744 \ub298 \uac19\uc740 \ud45c\uae30\ub85c
  function namesOf(wid) { var w = wid && libAll()[wid]; return (w && w.names) || {}; }
  // \uc6a9\uc5b4\uc9d1 \uc138\ud2b8: [{n: \uc774\ub984, on: \ucf1c\uc9d0, t: '\uc6d0\ubb38=\ubc88\uc5ed' \uc904\ub4e4}]. \uc608\uc804\uc758 \ud55c \uce78\uc9dc\ub9ac \uc6a9\uc5b4\uc9d1(C.g)\uc740 '\uae30\ubcf8' \uc138\ud2b8\ub85c \uc62e\uae40
  function glossSets(C) {
    C = C || {};
    if (Array.isArray(C.gs)) return C.gs;
    return C.g ? [{ n: '\uae30\ubcf8', on: 1, t: C.g }] : [];
  }
  function glossRows(t) { return String(t || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean); }
  // \ud55c \uc904\uc744 [\uc6d0\ubb38, \ubc88\uc5ed] \uc30d\ub4e4\ub85c. '\u592a\u540e=\ud0dc\ud6c4, \u592a\u5983=\ud0dc\ube44' \ucc98\ub7fc \uc27c\ud45c\ub85c \uc774\uc5b4 \uc4f4 \uc904\ub3c4 \ub098\ub214. '='\uac00 \uc5c6\ub294 \uc904(\uc9c0\uce68 \ubb38\uc7a5 \ub4f1)\uc740 null
  function glossPairs(l) {
    if (l.indexOf('=') < 0) return null;
    var out = [];
    l.split(/\s*[,\uff0c\u3001;\uff1b]\s*|\u3002\s*|(?<![A-Za-z])\.\s+/).forEach(function (seg) {
      var i = seg.indexOf('=');
      if (i < 0) { if (out.length && seg.trim()) out[out.length - 1][1] += ', ' + seg.trim(); return; } // \ubc88\uc5ed \uc548\uc758 \uc27c\ud45c\uc600\ub358 \uac83
      var k = seg.slice(0, i).replace(/^[\s*\-\u2022]+/, '').trim(), v = seg.slice(i + 1).trim().replace(/[.\u3002]+$/, '');
      if (k) out.push([k, v]); else if (out.length) out[out.length - 1][1] += ', ' + seg.trim();
    });
    return out.length ? out : null;
  }
  function glossKey(l) { var ps = glossPairs(l); return ps ? ps[0][0] : ''; }
  function glossCount(t) { return glossRows(t).reduce(function (n, l) { var ps = glossPairs(l); return n + (ps ? ps.length : 1); }, 0); }
  function glossSort(rows) { // \uae34 \ub9d0 \uba3c\uc800 (\u592a\u7687\u592a\u540e\uac00 \u592a\u540e\ubcf4\ub2e4, Grand Empress Dowager\uac00 Empress Dowager\ubcf4\ub2e4 \uc55e\uc5d0)
    return rows.map(function (l, i) { return [l, i]; }).sort(function (a, b) { return (glossKey(b[0]).length - glossKey(a[0]).length) || (a[1] - b[1]); }).map(function (x) { return x[0]; });
  }
  // \ucf20 \uc138\ud2b8\ub9cc \uc500. '='\uac00 \uc5c6\ub294 \uc904(\uc9c0\uce68, \ud654\uc0b4\ud45c \ud45c)\uc740 \uc801\ud78c \uc21c\uc11c \uadf8\ub300\ub85c \ud56d\uc0c1 \ub123\uace0,
  // '\uc6d0\ubb38=\ubc88\uc5ed'\uc740 src\uac00 \uc788\uc73c\uba74 \uadf8 \uc6d0\ubb38\uc5d0 \ub098\uc624\ub294 \ub9d0\ub9cc \ub123\uc74c (\uc911\uad6d\uc5b4 \uc138\ud2b8\uc640 \uc601\uc5b4 \uc138\ud2b8\ub97c \uac19\uc774 \ucf1c \ub46c\ub3c4 \uc11c\ub85c \uc11e\uc774\uc9c0 \uc54a\uc74c)
  // \uc6d0\ubb38\uc5d0 \uadf8 \ub9d0\uc774 \ub098\uc624\ub294\uc9c0. 'Empress Dowager / Taihou'\ucc98\ub7fc /\ub85c \uc801\uc740 \uac74 \ud558\ub098\ub77c\ub3c4 \ub098\uc624\uba74 \ub428, \uad04\ud638 \uc18d \uba54\ubaa8\ub294 \ube8c.
  // \uc601\uc5b4\ub294 \ub2e8\uc5b4 \ub2e8\uc704\ub85c\ub9cc \ubd04 (He\uac00 the\ub098 she\uc5d0, Lang\uc774 language\uc5d0 \uac78\ub9ac\uc9c0 \uc54a\uac8c)
  function glossHit(k, lo) {
    return k.split(/\s*\/\s*/).some(function (a) {
      a = a.replace(/[(\uff08][^)\uff09]*[)\uff09]/g, ' ').replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
      if (!a) return false;
      if (/[a-z]/.test(a) && !/[\u3400-\u9fff]/.test(a)) {
        var re = new RegExp('(^|[^a-z0-9\u00c0-\u024f])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9\u00c0-\u024f])');
        return re.test(lo);
      }
      return lo.indexOf(a) >= 0;
    });
  }
  // \uc138\ud2b8\uac00 \uc911\uad6d\uc5b4\uc6a9\uc778\uc9c0 \uc601\uc5b4\uc6a9\uc778\uc9c0: \uc6d0\ubb38 \ucabd \ub9d0(= \uc55e, \u2192 \uc55e)\uc774 \uac70\uc758 \ud55c\uc790\uba74 \uc911\uad6d\uc5b4, \uac70\uc758 \uc54c\ud30c\ubcb3\uc774\uba74 \uc601\uc5b4. \uc9c0\uce68\ub9cc \uc788\ub294 \uc138\ud2b8\ub294 \ub458 \ub2e4
  function glossLang(S) {
    var h = 0, l = 0;
    glossRows(S && S.t).forEach(function (r) {
      var ks = (glossPairs(r) || []).map(function (p) { return p[0]; });
      if (!ks.length && r.indexOf('\u2192') > 0) ks = [r.split('\u2192')[0]];
      ks.forEach(function (k) { if (/[\u3400-\u9fff]/.test(k)) h++; else if (/[A-Za-z]/.test(k)) l++; });
    });
    if (h + l < 2) return null;
    return h >= l * 3 ? 'zh' : l >= h * 3 ? 'en' : null;
  }
  function srcLang(src) { var h = hanOnly(src), l = latLen(src); return h && h * 6 >= l ? 'zh' : l ? 'en' : null; }
  function glossText(C, src) {
    var seen = {}, notes = [], ents = [], lo = src ? String(src).toLowerCase().replace(/[\u2019\u2018]/g, "'") : '', sl = src ? srcLang(String(src)) : null;
    glossSets(C).forEach(function (s) {
      if (!s || !s.on) return;
      var gl = sl && glossLang(s); if (gl && gl !== sl) return; // \uc601\uc5b4 \uc138\ud2b8\ub294 \uc911\uad6d\uc5b4 \uc18c\uc124\uc5d0, \uc911\uad6d\uc5b4 \uc138\ud2b8\ub294 \uc601\uc5b4 \uc18c\uc124\uc5d0 \uc548 \ubcf4\ub0c4
      glossRows(s.t).forEach(function (l) {
        var ps = glossPairs(l);
        if (!ps) { notes.push(l); return; }
        ps.forEach(function (p) {
          if (seen[p[0]]) return; seen[p[0]] = 1;
          if (src && !glossHit(p[0], lo)) return;
          ents.push(p[0] + '=' + p[1]);
        });
      });
    });
    return notes.concat(glossSort(ents)).join('\n');
  }
  function glossSave(C, sets) { C.gs = sets; delete C.g; gset('cfg', C); }
  function namesText(wid, src) { // src\uac00 \uc788\uc73c\uba74 \uadf8 \uae00\uc5d0 \ub098\uc624\ub294 \uc774\ub984\ub9cc (\uc694\uccad\uc774 \uc9e7\uc544\uc838 \ube68\ub77c\uc9d0)
    var N = namesOf(wid), ks = Object.keys(N);
    if (src) ks = ks.filter(function (k) { return src.indexOf(k) >= 0; }); else ks = ks.slice(-150);
    return ks.map(function (k) { return k + '=' + N[k]; }).join('\n');
  }
  function saveNames(wid, map, force) {
    if (!wid || !map) return 0; var L = libAll(), w = L[wid] || (L[wid] = { id: wid, read: {} }); w.names = w.names || {}; var n = 0;
    Object.keys(map).forEach(function (k) { var v = String(map[k] || '').trim(); k = k.trim(); if (!k || !v || !/[\uac00-\ud7a3]/.test(v) || v.length > 12) return;
      var hanK = /[\u3400-\u9fff]/.test(k) && k.length <= 8, latK = /^[A-Z][A-Za-z'\u2019\-]*( [A-Z][A-Za-z'\u2019\-]*){0,3}$/.test(k) && k.length <= 30; // \ud55c\uc790 \uc774\ub984, \ub610\ub294 \uc601\uc5b4 \uc18c\uc124\uc758 \uc774\ub984(Arthur, Kang Yu Yi)
      if (!hanK && !latK) return; if (force || !w.names[k]) { if (w.names[k] !== v) n++; w.names[k] = v; } });
    if (n) gset('lib', L); return n;
  }
  // \uc81c\ubaa9, \uc791\ud488 \uc774\ub984\ucc98\ub7fc \uc9e7\uc740 \uac83\ub9cc \ubc88\uc5ed\ud560 \ub54c: \uc9e7\uc740 \uc9c0\uc2dc\ubb38 + \uadf8 \uae00\uc5d0 \ub098\uc624\ub294 \uc6a9\uc5b4\uc640 \uc774\ub984\ub9cc
  function titleSys(C, wid, src) {
    var en = langOf(String(src || '')) === 'en', gt = glossText(C || {}, String(src || '')), nt = wid ? namesText(wid, String(src || '')) : '';
    return (en ? '\uc601\uc5b4 \uc6f9\uc18c\uc124\uc758 \uc81c\ubaa9\uc744 \uc790\uc5f0\uc2a4\ub7ec\uc6b4 \ud55c\uad6d\uc5b4\ub85c \uc62e\uae34\ub2e4. \uc0ac\ub78c \uc774\ub984\uc740 \uc678\ub798\uc5b4 \ud45c\uae30\ubc95\ub300\ub85c \ud55c\uae00\ub85c \uc4f4\ub2e4. Chapter 12\ub294 "\uc81c12\ud654"\ub85c \uc62e\uae34\ub2e4.' : '\uc911\uad6d\uc5b4 \uc6f9\uc18c\uc124\uc758 \uc81c\ubaa9\uc744 \uc790\uc5f0\uc2a4\ub7ec\uc6b4 \ud55c\uad6d\uc5b4\ub85c \uc62e\uae34\ub2e4. \uc0ac\ub78c \uc774\ub984\uc740 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc77d\ub294\ub2e4.') +
      ' \uc785\ub825 \ud55c \uc904\ub9c8\ub2e4 \ubc88\uc5ed\ud55c \uc81c\ubaa9 \ud55c \uc904\ub9cc \ucd9c\ub825\ud55c\ub2e4. \uc124\uba85, \uc6d0\ubb38, \ubc88\ud638\ub97c \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.' +
      (gt ? '\n\n\uc6a9\uc5b4\uc9d1:\n' + gt : '') + (nt ? '\n\n\uc778\ubb3c \uc774\ub984:\n' + nt : '');
  }
  // \ubc88\uc5ed \uc9c0\uc2dc\ubb38: \uc6d0\ubb38 \uc5b8\uc5b4\ubcc4 \uaddc\uce59 + \uc6a9\uc5b4\uc9d1(\ucf20 \uc138\ud2b8 \uc911 \uc774 \uc6d0\ubb38\uc5d0 \ub098\uc624\ub294 \ub9d0) + \uc774 \uc791\ud488\uc758 \uc778\ubb3c \uc774\ub984\ud45c(\uc774 \uc6d0\ubb38\uc5d0 \ub098\uc624\ub294 \uc774\ub984)
  function sysPrompt(C, wid, src) {
    var gt = glossText(C, src), nt = wid ? namesText(wid, src) : '', hasT = /(^|\n)\[\uc81c\ubaa9\]/.test(src || '');
    var tail = (gt ? '\n\n\ub2e4\uc74c \uc6a9\uc5b4\uc9d1\uc744 \ubc18\ub4dc\uc2dc \ub530\ub978\ub2e4. \uc6a9\uc5b4\uc9d1\uc758 \ubc88\uc5ed\uc5b4\ub294 \uc801\ud78c \uadf8\ub300\ub85c \uc4f0\uace0 \uc904\uc774\uac70\ub098 \uc798\ub77c \uc4f0\uc9c0 \uc54a\ub294\ub2e4. \ubc88\uc5ed\uc5b4\uac00 \"\uac00\", \"\uc774\"\ub85c \ub05d\ub098\ub3c4 \uadf8\uac83\uc740 \uc870\uc0ac\uac00 \uc544\ub2c8\ub77c \ub0b1\ub9d0\uc758 \uc77c\ubd80\uc774\ub2c8 \uc870\uc0ac\ub294 \uadf8 \ub4a4\uc5d0 \ubd99\uc778\ub2e4(\uc608: \u54c0\u5bb6=\uc560\uac00 \u2192 \"\uc560\uac00\ub294\", \"\uc560\uac00\uc640 \ud568\uaed8\". \"\uc560\uc640 \ud568\uaed8\"\ucc98\ub7fc \uc4f0\uc9c0 \uc54a\ub294\ub2e4).\n' + gt : '') + (nt ? '\n\n\uc774 \uc791\ud488\uc758 \uc778\ubb3c \uc774\ub984 \ud45c\uae30(\ubc18\ub4dc\uc2dc \uc774\ub300\ub85c \uc4f4\ub2e4):\n' + nt : '');
    if (src && langOf(src) === 'en') return '\ub108\ub294 \uc601\uc5b4 \uc6f9\uc18c\uc124 \uc804\ubb38 \ubc88\uc5ed\uac00\ub2e4. \uc785\ub825\uc740 \uc601\uc5b4 \uc18c\uc124 \ud55c \ud654\uc758 \ubcf8\ubb38\uc774\uba70 \ud55c \uc904\uc774 \ud55c \ubb38\ub2e8\uc774\ub2e4. ' +
      '\uc790\uc5f0\uc2a4\ub7fd\uace0 \uc77d\uae30 \uc88b\uc740 \ud55c\uad6d\uc5b4 \uc18c\uc124 \ubb38\uccb4\ub85c \ubc88\uc5ed\ud558\ub77c. \uc9c1\uc5ed \ud22c\ub098 \ubc88\uc5ed \ud22c(\uadf8\ub294/\uadf8\ub140\ub294 \ub0a8\ubc1c, "~\ud558\ub294 \uac83\uc774\ub2e4", \uc218\ub3d9\ud0dc \uc9c1\uc5ed)\ub97c \ud53c\ud558\uace0 \ud55c\uad6d \uc18c\uc124\ucc98\ub7fc \uc4f4\ub2e4.\n\uaddc\uce59:\n' +
      '1) \ubc88\uc5ed\ubb38\ub9cc \ucd9c\ub825\ud55c\ub2e4. \uc6d0\ubb38, \uc124\uba85, \uc8fc\uc11d, \uba38\ub9ac\ub9d0\uc744 \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.\n' +
      '2) \ubb38\ub2e8 \uad6c\ubd84\uc744 \uc720\uc9c0\ud574 \ud55c \ubb38\ub2e8\uc744 \ud55c \uc904\ub85c \ucd9c\ub825\ud55c\ub2e4.\n' +
      '3) \uc778\uba85, \uc9c0\uba85 \ub4f1 \uace0\uc720\uba85\uc0ac\ub294 \ud55c\uae00\ub85c \uc77c\uad00\ub418\uac8c \uc62e\uae34\ub2e4. \uc11c\uc591 \uc774\ub984\uc740 \uc678\ub798\uc5b4 \ud45c\uae30\ubc95\ub300\ub85c \uc62e\uae30\uace0(\uc608: Arthur\u2192\uc544\uc11c, Elizabeth\u2192\uc5d8\ub9ac\uc790\ubca0\uc2a4), \uc911\uad6d\uc5b4 \ubcd1\uc74c\uc73c\ub85c \uc801\ud78c \uc774\ub984\uacfc \uc9c0\uba85\uc740 \uc6d0\ub798 \ud55c\uc790\ub97c \uc9d0\uc791\ud574 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc62e\uae34\ub2e4(\uc608: Mao Zedong\u2192\ubaa8\ud0dd\ub3d9, Luoyang\u2192\ub099\uc591). \uc601\uc5b4 \uc6d0\ubb38\uc744 \uad04\ud638\ub85c \ub367\ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.\n' +
      '4) \uc0ac\uc774\ud2b8 \uad11\uace0, \ud64d\ubcf4, \ubc88\uc5ed\uc790 \uacf5\uc9c0, \ud6c4\uc6d0 \uc548\ub0b4\ub85c \ubcf4\uc774\ub294 \uc904\uc740 \ucd9c\ub825\ud558\uc9c0 \uc54a\ub294\ub2e4.\n' +
      (hasT ? '5) \uc785\ub825\uc774 "[\uc81c\ubaa9]"\uc73c\ub85c \uc2dc\uc791\ud558\ub294 \uc904\uc740 "[\uc81c\ubaa9] \ubc88\uc5ed\ub41c \uc81c\ubaa9" \ud615\uc2dd\uc73c\ub85c \ucd9c\ub825\ud55c\ub2e4. Chapter 12\ub294 "\uc81c12\ud654"\ub85c \uc62e\uae34\ub2e4.\n' : '5) \ubcf8\ubb38\ub9cc \ub4e4\uc5b4\uc624\ub2c8 "[\uc81c\ubaa9]" \uac19\uc740 \ud45c\uc2dc\ub97c \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.\n') +
      '6) \uc785\ub825\uc740 \uc774\ubbf8 \ucd9c\ud310\ub41c \ud5c8\uad6c\uc758 \uc18c\uc124\uc774\ub2e4. \uc804\ud22c\u00b7\ud3ed\ub825\u00b7\ubc94\uc8c4\u00b7\uc8fd\uc74c \uac19\uc740 \uc5b4\ub450\uc6b4 \uc7a5\uba74\ub3c4 \uc774\uc57c\uae30\uc758 \uc77c\ubd80\uc774\ubbc0\ub85c, \ub0b4\uc6a9\uc744 \ud310\ub2e8\ud558\uac70\ub098 \uac70\uc808\u00b7\uc694\uc57d\u00b7\uc21c\ud654\ud558\uc9c0 \ub9d0\uace0 \uc6d0\ubb38\uc758 \uc758\ubbf8 \uadf8\ub300\ub85c \ubc88\uc5ed\ub9cc \ud55c\ub2e4.\n' +
      '7) \uc785\ub825\ub41c \uc21c\uc11c \uadf8\ub300\ub85c \ud55c \uc904\uc529 \ubc88\uc5ed\ud55c\ub2e4. \ubc88\ud638(1. 2.)\ub97c \ubd99\uc774\uac70\ub098 \uc601\uc5b4 \uc6d0\ubb38\uc744 \ub2e4\uc2dc \uc801\uc9c0 \uc54a\ub294\ub2e4.\n' +
      '8) \uc601\uc5b4\uc5d0\ub294 \uc874\ub313\ub9d0\uc774 \uc5c6\uc73c\ub2c8 \uc778\ubb3c\uc758 \ub098\uc774\u00b7\uc2e0\ubd84\u00b7\uad00\uacc4\ub97c \ubcf4\uace0 \uc874\ub313\ub9d0\uacfc \ubc18\ub9d0\uc744 \uc815\ud574 \uc77c\uad00\ub418\uac8c \uc4f4\ub2e4. \ub300\uc0ac\uc758 \ub9d0\ud22c\ub294 \uc778\ubb3c \uc131\uaca9\uc5d0 \ub9de\ucd98\ub2e4.\n' +
      '9) \ubc88\uc5ed\uc744 \ub9c8\uce5c \ub4a4 \ub9e8 \ub05d\uc5d0 \uc774\ubc88 \uc785\ub825\uc5d0 \ub098\uc628 \uc0ac\ub78c \uc774\ub984\uc744 "[\uc778\uba85] \uc601\ubb38=\ud55c\uae00; \uc601\ubb38=\ud55c\uae00" \ud615\uc2dd\uc758 \ud55c \uc904\ub85c \ub367\ubd99\uc778\ub2e4. \uc0ac\ub78c \uc774\ub984\uc774 \uc5c6\uc73c\uba74 \uc774 \uc904\uc740 \uc4f0\uc9c0 \uc54a\ub294\ub2e4.' +
      tail;
    return '\ub108\ub294 \uc911\uad6d\uc5b4 \uc6f9\uc18c\uc124 \uc804\ubb38 \ubc88\uc5ed\uac00\ub2e4. \uc785\ub825\uc740 \uc911\uad6d\uc5b4(\ubc88\uccb4 \ub610\ub294 \uac04\uccb4) \uc18c\uc124 \ud55c \ud654\uc758 \ubcf8\ubb38\uc774\uba70 \ud55c \uc904\uc774 \ud55c \ubb38\ub2e8\uc774\ub2e4. ' +
      '\uc790\uc5f0\uc2a4\ub7fd\uace0 \uc77d\uae30 \uc88b\uc740 \ud55c\uad6d\uc5b4 \uc18c\uc124 \ubb38\uccb4\ub85c \ubc88\uc5ed\ud558\ub77c.\n\uaddc\uce59:\n' +
      '1) \ubc88\uc5ed\ubb38\ub9cc \ucd9c\ub825\ud55c\ub2e4. \uc6d0\ubb38, \uc124\uba85, \uc8fc\uc11d, \uba38\ub9ac\ub9d0\uc744 \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.\n' +
      '2) \ubb38\ub2e8 \uad6c\ubd84\uc744 \uc720\uc9c0\ud574 \ud55c \ubb38\ub2e8\uc744 \ud55c \uc904\ub85c \ucd9c\ub825\ud55c\ub2e4.\n' +
      '3) \uc778\uba85\u00b7\uc9c0\uba85\u00b7\ubb34\uacf5\uba85 \ub4f1 \uace0\uc720\uba85\uc0ac\ub294 \ud55c\uc790 \ub3c5\uc74c\uc73c\ub85c \uc77c\uad00\ub418\uac8c \uc62e\uae34\ub2e4. \ud638\uce6d, \uad00\uc9c1, \uc0ac\ubb3c \uc774\ub984\uae4c\uc9c0 \ubaa8\ub450 \ud55c\uae00\ub85c \uc4f0\uace0, \ucd9c\ub825\uc5d0 \ud55c\uc790\ub97c \ub0a8\uae30\uc9c0 \uc54a\ub294\ub2e4(\uc608: \u738b\u723a\u2192\uc655\uc57c). \ub2e8, \uace0\uc720\uba85\uc0ac\uac00 \uc544\ub2cc \ud55c\uc790\uc5b4\ub97c \ud55c \uae00\uc790\uc529 \ub04a\uc5b4 \uc62e\uaca8 \uad6d\uc5b4\uc0ac\uc804\uc5d0 \uc5c6\ub294 \ub9d0\uc744 \ub9cc\ub4e4\uc9c0 \uc54a\ub294\ub2e4. \ud55c\uad6d\uc5b4\uc5d0 \uc5c6\ub294 \uc911\uad6d\uc2dd \ub0b1\ub9d0\uc740 \ub73b\uc73c\ub85c \ud480\uc5b4 \uc4f4\ub2e4(\uc608: \u53ca\u7b04\ub294 "\ubc0f\uae09"\uc774 \uc544\ub2c8\ub77c "\uacc4\ub840\ub97c \uce58\ub978" \ub610\ub294 "\ud63c\uae30\uac00 \ucc2c").\n' +
      '4) \uc0ac\uc774\ud2b8 \uad11\uace0, \ud64d\ubcf4, \uc548\ub0b4 \ubb38\uad6c\ub85c \ubcf4\uc774\ub294 \uc904\uc740 \ucd9c\ub825\ud558\uc9c0 \uc54a\ub294\ub2e4.\n' +
      (hasT ? '5) \uc785\ub825\uc774 "[\uc81c\ubaa9]"\uc73c\ub85c \uc2dc\uc791\ud558\ub294 \uc904\uc740 "[\uc81c\ubaa9] \ubc88\uc5ed\ub41c \uc81c\ubaa9" \ud615\uc2dd\uc73c\ub85c \ucd9c\ub825\ud55c\ub2e4.\n' : '5) \ubcf8\ubb38\ub9cc \ub4e4\uc5b4\uc624\ub2c8 "[\uc81c\ubaa9]" \uac19\uc740 \ud45c\uc2dc\ub97c \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.\n') +
      '6) \uc785\ub825\uc740 \uc774\ubbf8 \ucd9c\ud310\ub41c \ud5c8\uad6c\uc758 \uc18c\uc124\uc774\ub2e4. \uc804\ud22c\u00b7\ud3ed\ub825\u00b7\ubc94\uc8c4\u00b7\uc8fd\uc74c \uac19\uc740 \uc5b4\ub450\uc6b4 \uc7a5\uba74\ub3c4 \uc774\uc57c\uae30\uc758 \uc77c\ubd80\uc774\ubbc0\ub85c, \ub0b4\uc6a9\uc744 \ud310\ub2e8\ud558\uac70\ub098 \uac70\uc808\u00b7\uc694\uc57d\u00b7\uc21c\ud654\ud558\uc9c0 \ub9d0\uace0 \uc6d0\ubb38\uc758 \uc758\ubbf8 \uadf8\ub300\ub85c \ubc88\uc5ed\ub9cc \ud55c\ub2e4.\n' +
      '7) \ubb38\ub2e8 \uc21c\uc11c\uac00 \uc5b4\uc0c9\ud558\uac70\ub098 \ub4a4\uc11e\uc5ec \ubcf4\uc5ec\ub3c4 \uace0\uce58\uac70\ub098 \uadf8 \uc0ac\uc2e4\uc744 \uc124\uba85\ud558\uc9c0 \ub9d0\uace0, \uc785\ub825\ub41c \uc21c\uc11c \uadf8\ub300\ub85c \ud55c \uc904\uc529 \ubc88\uc5ed\ud55c\ub2e4. \ubc88\ud638(1. 2.)\ub97c \ubd99\uc774\uac70\ub098 \uc6d0\ubb38 \uc911\uad6d\uc5b4\ub97c \ub2e4\uc2dc \uc801\uc9c0 \uc54a\ub294\ub2e4.' +
      '\n8) \uc0ac\ub78c \uc774\ub984\uc740 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc62e\uae34\ub2e4(\uc608: \u5433\u79cb\u82f1\u2192\uc624\ucd94\uc601, \u5468\u5bb6\u68df\u2192\uc8fc\uac00\ub3d9). \uc911\uad6d\uc5b4 \ubc1c\uc74c\ub300\ub85c(\uc6b0\ucd94\uc789, \uc800\uc6b0\uc790\ub465 \ub4f1) \uc4f0\uc9c0 \uc54a\ub294\ub2e4.\n' +
      '9) \ubc88\uc5ed\uc744 \ub9c8\uce5c \ub4a4 \ub9e8 \ub05d\uc5d0 \uc774\ubc88 \uc785\ub825\uc5d0 \ub098\uc628 \uc0ac\ub78c \uc774\ub984\uc744 "[\uc778\uba85] \ud55c\uc790=\ud55c\uae00; \ud55c\uc790=\ud55c\uae00" \ud615\uc2dd\uc758 \ud55c \uc904\ub85c \ub367\ubd99\uc778\ub2e4. \uc0ac\ub78c \uc774\ub984\uc774 \uc5c6\uc73c\uba74 \uc774 \uc904\uc740 \uc4f0\uc9c0 \uc54a\ub294\ub2e4.\n10) \uc785\ub825\uc5d0 \uc5c6\ub294 \ub0b4\uc6a9\uc744 \uc9c0\uc5b4\ub0b4\uac70\ub098 \uc774\uc5b4 \uc4f0\uc9c0 \uc54a\ub294\ub2e4. \uc785\ub825 \ud55c \uc904\uc774 \ucd9c\ub825 \ud55c \uc904\uc774 \ub418\uac8c \ubc88\uc5ed\ub9cc \ud55c\ub2e4.' +
      tail;
  }
  // ===================== OpenRouter \uc5f0\uacb0 =====================
  // \uc124\uc815(cfg): url \uc8fc\uc18c, key API \ud0a4, m \ubaa8\ub378, models \uc800\uc7a5\ud574 \ub454 \ubaa8\ub378 \ubaa9\ub85d, alt \ub9c9\ud614\uc744 \ub54c \uc4f8 \ubaa8\ub378
  // \ud0a4\ub294 Violentmonkey \uc800\uc7a5\uc18c\uc5d0\ub9cc \uc788\uace0, \uc694\uccad \uba38\ub9ac\uae00 \ub9d0\uace0\ub294 \uc5b4\ub514\uc5d0\ub3c4(\ud654\uba74, \uc624\ub958 \uba54\uc2dc\uc9c0, \ucf58\uc194) \uc4f0\uc9c0 \uc54a\uc74c
  var OR_URL = 'https://openrouter.ai/api/v1/chat/completions';
  // \ub370\uc774\ud130\ub97c \ub0a8\uae30\uc9c0 \uc54a\ub294 \uc5c5\uccb4\ub9cc: \ub9de\ub294 \uc5c5\uccb4\uac00 \uc5c6\uc73c\uba74 \uc774 \uc870\uac74\uc744 \ud480\uc9c0 \uc54a\uace0 \uba48\ucda4
  var OR_PROVIDER = { zdr: true, data_collection: 'deny' };
  var REASON = ['none', 'minimal', 'low']; // \ucd94\ub860\uc740 \ub044\uace0, \ub04c \uc218 \uc5c6\ub294 \ubaa8\ub378\uc774\uba74 \uac00\uc7a5 \ub0ae\uac8c
  function orReady(C) { return !!(C && C.key && String(C.m || '').trim()); }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function whyShort(e) {
    var m = (e && e.message) || '';
    if (/\uc2dc\uac04 \ucd08\uacfc/.test(m)) return '\uc751\ub2f5\uc774 \ub108\ubb34 \ub2a6\uc74c';
    if (/\ub124\ud2b8\uc6cc\ud06c/.test(m)) return '\uc778\ud130\ub137 \uc5f0\uacb0 \ub04a\uae40';
    if (/API 429/.test(m)) return '\uc694\uccad\uc774 \ub108\ubb34 \ub9ce\uc74c';
    if (/API 5\d\d/.test(m)) return '\uc11c\ubc84 \uc624\ub958 ' + (m.match(/API (5\d\d)/) || [])[1];
    if (/API \d+/.test(m)) return m.slice(0, 40);
    return m.slice(0, 30) || '\uc54c \uc218 \uc5c6\uc74c';
  }
  // \uc624\ub958 \uc0ac\uc720\ub294 \uc9e7\uac8c\ub9cc: \uc751\ub2f5 \ubcf8\ubb38\uc5d0\ub294 \uc6d0\ubb38\uc774\ub098 \ubc88\uc5ed\ubb38\uc774 \uc11e\uc77c \uc218 \uc788\uc5b4\uc11c \ud1b5\uc9f8\ub85c \ub0a8\uae30\uc9c0 \uc54a\uc74c.
  // \uc5c5\uccb4\uac00 \ub3cc\ub824\uc900 \ubb38\uad6c\ub3c4 \ud55c\uae00\uc774\ub098 \ud55c\uc790\uac00 \ub9ce\uc73c\uba74(\ubcf8\ubb38 \uc870\uac01\uc77c \uc218 \uc788\uc74c) \ubc84\ub9bc
  function safeReason(j) {
    var e = j && j.error; if (!e) return '';
    var m = String(e.message || e.code || '').split(/\n/)[0].slice(0, 120);
    if (((m.match(/[\uac00-\ud7a3\u3400-\u9fff]/g) || []).length) > 8) m = '';
    return m;
  }
  function apiError(status, j) { var e = new Error('API ' + status + (safeReason(j) ? ': ' + safeReason(j) : '')); e.status = status; return e; }
  // \ub370\uc774\ud130 \uc815\ucc45(zdr, data_collection)\uc5d0 \ub9de\ub294 \uc5c5\uccb4\uac00 \uc5c6\ub2e4\ub294 \uc751\ub2f5
  function noPolicyEndpoint(status, j) {
    var m = safeReason(j);
    return (status === 404 || status === 400) && /data policy|zero data retention|\bzdr\b|data.?collection|no endpoints found matching your/i.test(m);
  }
  // \uc870\uae08\uc529 \ubc1b\uc740 \uc751\ub2f5(SSE: "data: {...}" \uc904\ub4e4)\uc5d0\uc11c \ubc88\uc5ed \uae00\uc790\ub9cc \ubaa8\uc74c (\ucd94\ub860 \uae00\uc790\ub294 \ubc84\ub9bc)
  function sseParse(t) {
    var out = '', fin = null, err = null, any = false;
    String(t).split(/\r?\n/).forEach(function (l) {
      var m = l.match(/^data:\s*(.*)$/); if (!m || m[1] === '[DONE]') return;
      var j; try { j = JSON.parse(m[1]); } catch (e) { return; } any = true;
      if (j.error) err = j;
      var c = j.choices && j.choices[0]; if (!c) return;
      var d = c.delta || c.message; if (d && typeof d.content === 'string') out += d.content;
      if (c.finish_reason) fin = c.finish_reason;
    });
    return { any: any, text: dropThink(out), finishReason: fin, err: err };
  }
  // \uc77c\ubd80 \uc5c5\uccb4\ub294 \ubaa8\ub378\uc774 \uc0dd\uac01\ud55c \uacfc\uc815\uc744 <think>\u2026</think>\ub85c \ubcf8\ubb38\uc5d0 \uc11e\uc5b4 \ubcf4\ub0c4: \uadf8 \ubd80\ubd84\uc740 \ubc88\uc5ed\uc774 \uc544\ub2c8\ub2c8 \ubc84\ub9bc (\uc544\uc9c1 \uc548 \ub2eb\ud614\uc73c\uba74 \ub2e4 \ubc84\ub9bc)
  function dropThink(t) {
    t = String(t || '');
    var c = t.lastIndexOf('</think>'); if (c >= 0) return t.slice(c + 8).replace(/^\s+/, '');
    if (/^\s*<think>/.test(t)) return '';
    return t;
  }
  // bud: \uc774\ubc88 \uc77c(\ud55c \ud654 \ubc88\uc5ed \ub4f1)\uc5d0 \ub0a8\uc740 \uc694\uccad \ud69f\uc218 { n }. \ub2e4 \uc4f0\uba74 \ub354 \ubcf4\ub0b4\uc9c0 \uc54a\uace0 \uba48\ucda4 (\ub05d\uc5c6\uc774 \ub2e4\uc2dc \ubcf4\ub0b4\uc9c0 \uc54a\uac8c)
  async function callApi(text, temp, sys, onStatus, model, onDelta, bud) {
    var say = onStatus || function () { };
    var C = cfg();
    if (!orReady(C)) throw new Error('\ubc88\uc5ed \uc124\uc815\uc774 \ud544\uc694\ud574\uc694. \uc544\ub798 "\ubc88\uc5ed \uc124\uc815 \uc5f4\uae30"\ub97c \ub20c\ub7ec OpenRouter \ud0a4\uc640 \ubaa8\ub378\uc744 \ub123\uc5b4 \uc8fc\uc138\uc694.');
    var mm = String(model || C.m).trim();
    var rl = (C.rlv || {})[mm] || 0; // \uc774 \ubaa8\ub378\uc5d0\uc11c \ubc1b\uc544 \uc900 \uac00\uc7a5 \ub0ae\uc740 \ucd94\ub860 \ub2e8\uacc4
    function body() {
      return JSON.stringify({
        model: mm,
        messages: [{ role: 'system', content: sys || sysPrompt(C) }, { role: 'user', content: text }],
        temperature: typeof temp === 'number' ? temp : 0.3,
        max_tokens: 12000,
        stream: true,
        reasoning: { effort: REASON[rl], exclude: true },
        provider: OR_PROVIDER
      });
    }
    var last = null;
    for (var t = 0; t < 3; t++) {
      if (bud) { if (bud.n <= 0) throw new Error('LIMIT: \uc694\uccad \ud69f\uc218 \ud55c\ub3c4\uc5d0 \ub2ff\uc544 \uba48\ucdc4\uc5b4\uc694'); bud.n--; }
      try {
        say(t ? '\ub2e4\uc2dc \uc694\uccad\ud558\ub294 \uc911 (' + whyShort(last) + ')' : '\uc751\ub2f5 \uae30\ub2e4\ub9ac\ub294 \uc911');
        var r = await gxhr({ method: 'POST', url: String(C.url || OR_URL).trim(), anonymous: true, timeout: 300000, first: t === 0 ? 90000 : 120000, idle: 40000,
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + C.key, 'X-Title': 'novel-tr' }, data: body(),
          onbytes: function (txt) { var pz = sseParse(txt); if (pz.text) { say('\ubc88\uc5ed \ubc1b\ub294 \uc911'); if (onDelta) onDelta(pz.text); } } });
        var sp = sseParse(r.responseText || ''), j = null;
        if (!sp.any) { try { j = JSON.parse(r.responseText); } catch (e) { j = {}; } }
        var ej = sp.err || j;
        if (r.status < 200 || r.status >= 300 || (ej && ej.error)) {
          var st = r.status >= 200 && r.status < 300 ? ((ej.error && ej.error.code) | 0) || 500 : r.status;
          if (noPolicyEndpoint(st, ej)) throw new Error('POLICY: \ub370\uc774\ud130\ub97c \ub0a8\uae30\uc9c0 \uc54a\ub294 \uc5c5\uccb4(ZDR) \uc911\uc5d0 \uc774 \ubaa8\ub378(' + mm + ')\uc744 \uc11c\ube44\uc2a4\ud558\ub294 \uacf3\uc774 \uc5c6\uc5b4\uc694. \uc124\uc815\uc5d0\uc11c \ub2e4\ub978 \ubaa8\ub378\uc744 \uace8\ub77c \uc8fc\uc138\uc694.');
          if ((st === 400 || st === 404) && /reason|effort|think/i.test(safeReason(ej)) && rl < REASON.length - 1) { // \ucd94\ub860\uc744 \ub04c \uc218 \uc5c6\ub294 \ubaa8\ub378: \ud55c \ub2e8\uacc4\uc529 \uc62c\ub9bc
            rl++; var lv = (cfg() || C).rlv || {}; lv[mm] = rl; cfgPatch({ rlv: lv }); t--; if (bud) bud.n++; continue;
          }
          if (st === 401) throw new Error('API 401: OpenRouter \ud0a4\uac00 \ub9de\uc9c0 \uc54a\uc544\uc694. \uc124\uc815\uc5d0\uc11c \ud0a4\ub97c \ud655\uc778\ud574 \uc8fc\uc138\uc694.');
          if (st === 402) throw new Error('API 402: OpenRouter \ud06c\ub808\ub527\uc774 \ubd80\uc871\ud574\uc694.');
          if (st === 404 && /model/i.test(safeReason(ej))) throw new Error('API 404: \ubaa8\ub378 \uc774\ub984(' + mm + ')\uc744 \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694.');
          throw apiError(st, ej);
        }
        var out, why;
        if (sp.any) { out = sp.text; why = sp.finishReason; }
        else { var c = j.choices && j.choices[0]; out = c && c.message && c.message.content || ''; why = c && c.finish_reason; }
        if (why === 'length') throw new Error('MAX_TOKENS: \ucd9c\ub825\uc774 \uc798\ub9bc');
        if (why === 'content_filter') throw new Error('\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c (SAFETY)');
        if (!out) throw new Error('\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c (' + (why || '\uc54c \uc218 \uc5c6\uc74c') + ')');
        if (!((C.okm || {})[mm + '|' + rl])) { var ok0 = (cfg() || C).okm || {}; ok0[mm + '|' + rl] = 1; cfgPatch({ okm: ok0 }); } // \uc774 \ubaa8\ub378\uc740 \uc774 \uc124\uc815\uc73c\ub85c \ub41c\ub2e4\ub294 \ud45c\uc2dc
        return out;
      } catch (e) {
        last = e;
        if (/^(LIMIT|POLICY|MAX_TOKENS)|\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c|\uc124\uc815\uc774 \ud544\uc694|API (400|401|402|403|404)/.test(e.message)) throw e;
        if (/API 429/.test(e.message) && bud) bud.n++; // \ubab0\ub824\uc11c \uac70\uc808\ub41c \uc694\uccad\uc740 \uc694\uae08\uc774 \uc5c6\uc5b4\uc11c \uc0c1\ud55c\uc5d0\uc11c \ube7c\uc9c0 \uc54a\uc74c
        if (/API (408|429|500|502|503|504)/.test(e.message) && t < 2) { say(/429/.test(e.message) ? '\uc694\uccad\uc774 \ubab0\ub824 \uc7a0\uc2dc \uae30\ub2e4\ub9ac\ub294 \uc911' : whyShort(e) + ', \uc7a0\uc2dc \ub4a4 \ub2e4\uc2dc'); await sleep(4000 * (t + 1) + (/429/.test(e.message) ? Math.random() * 3000 : 0)); continue; } // 429\ub294 \ub3d9\uc2dc\uc5d0 \uac70\uc808\ub41c \uc694\uccad\ub07c\ub9ac \ub610 \ubab0\ub9ac\uc9c0 \uc54a\uac8c \uc870\uae08\uc529 \ub2e4\ub974\uac8c \uae30\ub2e4\ub9bc
        if (/\uc2dc\uac04 \ucd08\uacfc|\ub124\ud2b8\uc6cc\ud06c/.test(e.message) && t < 1) { say('\uc751\ub2f5\uc774 \ub2a6\uc5b4 \ub2e4\uc2dc \uc694\uccad'); await sleep(1500); continue; }
        throw e;
      }
    }
    throw last;
  }
  // \ud55c\uc790 \u2192 \ud55c\uae00 \ub3c5\uc74c (U+4E00~U+9FFF, \ud55c \uae00\uc790\uc5d0 \ub450 \uae00\uc790 \ubc88\ud638). \ubc88\uc5ed\uc5d0 \ub05d\uae4c\uc9c0 \ub0a8\uc740 \ud55c\uc790\ub97c \ub9c8\uc9c0\ub9c9\uc73c\ub85c \ud55c\uae00 \ub3c5\uc74c\uc73c\ub85c \ubc14\uafc0 \ub54c\ub9cc \uc500.
  // \uc790\ub8cc: npm 'hanja' \ud328\ud0a4\uc9c0(MIT, \uc6d0 \uc790\ub8cc suminb/hanja). tools/gen_hanja.js\ub85c \ub9cc\ub4e6
  var HJ_R = "\uc77c\uc815\uad50\uce60\uc0c1\ud558\uba74\ub9cc\uc7a5\uc0bc\uae30\ubd88\uc5ec\uac1c\ucd95\uc804\ucc28\ube44\uc138\uad6c\ubcd1\uc5c5\ucd1d\ub3d9\uc0ac\uc2b9\uc8fc\ub7c9\uc720\uc5c4\uace4\uc544\uc911\uadf9\ubd09\uad00\ucc2c\uc784\ucc29\ud658\ub2e8\uc704\ub824\uac70\ubcc4\uc774\uc608\ub0b4\uc624\ud0c1\uc694\uc758\ud638\uc9c0\ud54d\uc545\uc74c\ud401\uad34\uc744\uc740\uc57c\uba00\uac78\uc2b5\ud5a5\uaddc\ud560\ud640\uc11c\ub458\uc2dc\uacc4\ub0ad\uac08\ub3cc\ubb20\uc62c\ub9e4\ub780\ucc30\uc124\uc5fc\ubcfc\uc0b4\ub098\uac74\uc194\uc5bc\uc904\uc798\uce58\ub9b0\uad90\ub8cc\ub9c8\uc7c1\ucd09\uc6b0\uc6b8\uc6b4\uae0d\uc81c\ub450\ub9dd\ud56d\ub300\ud574\uc5ed\uc0b0\ud615\ubb34\uacbd\uce5c\ubc15\ub834\ud0c0\ubbf8\uc778\uc9d1\ub77c\uc5b5\uc2ed\ub975\uce21\ubd80\ud314\uae08\ube59\uc789\uc885\ub95c\uc5b4\ucc3d\uc790\uc120\ud5cc\ud64d\ucc9c\ud55c\ud758\uc791\ub839\ucd08\ubb38\uac00\uc559\uac80\uc6d4\uc655\ube48\uc800\ubc29\ud328\uc870\ub3c8\uc2ec\uae09\uc560\ubcf5\ubc8c\ud734\uadfc\ubc30\uce68\ub178\ud654\ud68c\uc26c\ud604\uc21c\uc2e0\ud0dd\ubc31\uace0\ub2c8\ubc18\ud601\ud33d\uac10\ud3ec\ud53c\uc18c\uc88c\uccb4\uc810\ud544\ub155\ud241\uc6a9\uc640\ucca8\uc11d\uce74\uac01\ud569\uc591\ubc95\uba85\uae38\uad04\uada4\uac04\uc9c8\ub798\uacfc\uad11\ub840\uc548\ub960\ubaa8\uce59\uacf5\ud611\uc7ac\ucf8c\ub18d\uc9c4\ud6c4\uad70\ucd94\uad6d\ud0c8\ubc1c\ub0a8\ud6a8\ud3b8\ud1f4\uace1\uc900\uc74d\ubcf4\ub9ac\ud754\uc18d\ud76c\uc218\ud45c\uc219\uc8fd\uc6d0\ub3c4\ub2f4\uad74\ud589\ubd95\ub2f9\ucc99\ucca9\uad8c\uc65c\uc1a1\ub989\ud63c\ubd84\ucc44\uc601\uce6d\uc5b8\ub09c\uac8c\uc678\ud48d\ud0d5\uc131\uc0bd\uc5fd\ud669\ud22c\ub8e8\ub179\uac15\ud61c\uacb8\ud0d1\ud0dc\uace8\ucc38\ub8b0\ucd5c\ub828\ub959\ud0d0\uc6c5\ub85c\ub4f1\uc794\ubc88\ud0c4\uacb0\ubd81\ubbfc\ubcbd\uc555\ub78c\uacac\ub9f9\ub835\uc721\uce24\ub825\ub871\uc724\uc7a0\ucda9\ud749\ud1a0\uc5f0\uc785\ud765\ubfd0\uc5d4\ubb18\ucc45\uba71\ubabd\ucde8\ub9bc\ub7ad\ub82c\ucc98\uccad\ub984\uc751\ub3c5\ubc94\ubaa9\ucca0\ucd9c\uaca9\ud568\uc808\ucd0c\uc644\ub958\ud310\uac81\uc1c4\uadc0\uc0ad\ub784\uc12c\uad35\uc625\ub2f5\ud68d\ud655\uc54c\uac31\ub9c9\ud575\ub791\ud6c8\uc6b1\uc639\uc801\uac39\uade0\ubb3c\ud3c9\uad81\ub1cc\uc7a1\uac11\ubcc0\uc554\ub2c9\uc878\ud6fc\uad18\uc989\ud73c\uc2ac\uc561\uc573\uad49\uba70\uc30d\uc57d\ud30c\ud6e4\ud3d0\ub454\ud6a1\ub20c\ud608\ud761\ubcf8\ub2ec\ud488\ud670\ub144\uc871\uc1e0\uacb9\ub9d0\uac83\uc1b0\ub204\ud1a4\ucd40\ub78d\uc0c9\uac1d\ub151\ub07d\uc2dd\ud3ff\ud559\uc775\uc695\uc648\ub77d\uc12d\uc9d3\ub2e4\ud1b5\ud5c8\ub4dd\uc575\ubc00\ubb35\uc190\uc728\uc5f4\ud760\uc0c8\uc99d\ub2d9\ub7b5\ub85d\ub148\ubab0\ub150\uc990\ucd98\uc628\uacfd\uc68b\uc2e4\ud65c\ub140\ub274\ub0a9\ud5d8\uc735\ucd2c\ub860\ub208\ud718\ub1e8\ud610\uc9c1\uc874\uba78\uce35\ub9bd\uc22d\ub96d\uc8c4\uac71\ud31f\ub9e5\ud3ed\uacf3\ub355\uc9d5\ub8e1\ud2b9\ucdcc\ud788\uc998\ud790\uc5d0\ub275\ub141\ud639\ud345\ud735\uc220\ub2d8\uc811\ub0a0\ub099\ud130\ud0f1\uc9d0\uc5c7\ub2d0\uc0dd\uc999\ub158\uade4\ud6cc\ud5d0\uc528\ubc24\uce69\ud751\ud53d\ud3c4\uae34\ub2a5\ub2a6\ud6d9\uba8c\ub19c\ub0d1\ud72d\ub9d8\ud2c8\ub194\ubab8", HJ_T = '0102030405060708090A05060B0C0D070E0F0F0G0H0I0J0J0K0L0M0N0O0P0Q0R0K0S0R0T0S0U0L050V0K0E0W090X0Y0E0Z0a0a0b0c0d0R060e0f0g0R020h0i0j0C0k0l0m0n0K0K0o0p0q0r0s0n0P0r0t0u0v0L0w030r0x0Q0Q0y0z10110K121013140E15161718191A1B1C1D121E1F1G1H1I1J0T1K1L1M1N1O1P1Q1R1S1T1P1U0K1P1I1V0q1W1X1Y0D1Z0P0P0k1a1b1b1c1d0r0B0n020P0J1e1e0W0P0W1f0W0Y1g1h1i1j031k1l1m1n1o1I141p020S141p101q1r1b1K0f1s1t1u1v1v1w1x1h1y1z1v20022122220K2309240E2526270C1m28292A2B0P1t09222C2D0o2E0O1v2F2G2H2I1j2J0k2K090A050q1o2L1v2M2K2N2O0X0I2P0n1P0E0p0Z2A0c2Q2R2S2T270B2U0D2V2W2L1l2X1i0k2Y2Z0n0B2a2b2c2d2e2f222g0X1b2h2i0K2j0G1m0g0G0i0W2k052A282A2l2m0g2S2n2k2g2o2p2q0o1K2r2s2J0R2m2S0P2t0P2M0I0k0P0k020G2u1H0f2S2v0K2w2x0H0g2S0R2y1b2N2z3006311t0P0D010C2I0K32332q2D0i34353637382v2U2i391X1i3A3B2o3C3D2M0k0L3E2G3F3G0G2V030H010P1n2m0o3H3I1k3J0k1U3K3L3M0v1A1u0R2s0T3N3O3P0k280O0H3Q2l3R0R0q0D2F3S2M3T0h2p0p0221033U1f323V3W3P3X3Y023W2y3Z2f0h3a1g022X3b3c3d3e3f3g1b1B1a0W0K183L3h0n3i3j3k0S2V2x3l343m1p2k0A2e3n223o3l07253k0T0P3S2m3p0n1f0i0R0s0U0S0h3J3l2O3p222h0K3e2e2F3q3r0I0Z0W0U0I3s3m0I1U2A0s0L0K3e2j0S3t3J2A270E0a2e0G3r3r2L3u3v3w3p3x3y3z3X0q0B403H1p0H2c2A412T1U3R42270i2F0l280o431x4445460O0P471o0K2q482O48101U0P1p41494A0G4B4C0O3i2M4D0g1b0L101f4E3f3N4F4G0u0u1k0H4H3H1f0R4I022e4J4K0p3v2K1L0T1P180H0H220t1U0N071w0q1K2l1A0f21021b4L4L0I1J4M410g47050x3p1U2x16223t343O4N3t4O1Y2T0G3z0r124P2C4Q392A0F1m0I3e340p4R0P2N2b0L2M4S3T3z4T2R2S1O4U4V4W342V0N3y270n0G0K484005051p1f0P2G091p4B1f1K4M0I3q2d4X4Y08362C4Z4a0O2C052C033Y3g3i2a3o4b2A3L1X0B4c4d0g0B4e4P2F4U4f0p3Z0Q472G4g0u2K4U0O1V4h2p2C3n2G4O4i4J242M2K4j4F3Z2Z0P0q3i3V2F1y3z1p2k3U2O2K3v030P3T0b2R4k0T1j0R1f4l0q3W4m4n1o321p0k054o4V0h3L2v4p3q0b3I0P1b0r1q4q4r4c0g4s2S4U3r3r2c0h1x0b1O3z0U3J1C1v1G4t4u3t1n4v2V4w2C3L4S0Y4S074x090W4S0W2f4x1A4y4y1A1z3z2F1g473P2m1g2o1e3l4K4z1h0m0G0S0T233R4Y4P2G1I3R2F2x500L0B0K0G2B513B4Q3p0B0l0B2F1p3P1L0m52534O1L541p543T3K1p3P0R3P0K3X0755340T0P2u3Y3V0q1u370a560N573t3D0K58220P55250O4S4O4F250r4v4g0r4K10592r0C4i0O0Q5A3S36023p1H3u5B2p3i44020S5C2V450O242u1v0R0q3O2A3D3i4W1A0o245D5D5E3o5F3G5G5G5G0Z0i5B3G4F5H0s224F254F0E4K0E2u4c252u4w0x5I0p5J5K3z5L5L0d3u2V3u1v1v2A475M0l0B3H2F5N3Z2L0B0f1n2h5O4g3l2P5A5P3Q4O2A0C2K5B2V1m4i2J275Q0j5R5R2v3l1m0j4d1p3F1e3u2A152p1t0k1f5S421J2B395R2i2B5T0E1t1f2z1p1g1x3Q4y2y5U0Y5V0G1J2A3K2O0d3l400I224d0B2A0P4O5O1r0B5I1p5W0o2O1f1r0U0Y5X260G0o0f5Y3K22262O165Z0E2A2F1m0G4Y3l220A3q0K2K3F2K3G5a0H0o1s0Y4j5P2i2K5T2O2O3z5b1f2O0q2O3I4U0b1Y3l1a4r5c425Q3R2M1o1H5A2d5d3S0s0O2V2g5R0K2K012S5e0h1p4b4b420K3B433e1o3L165A5f5f0Y1p2p3c4i3Q5g3434070Y5h421p4Y224n3J200E070O5i5i2u1o0l5h5j0Q4b3P4Y3q0J5k2d4O2K423B0l5l4e420O0i0f3S1H5h5h0h0h5I3B422v2I5m0K2L0K5n5m2L0m0E0E2v0N374w5o3a3u3A2v4k2v2a5p5Z0K5p0I2h4h5q1A2T0K0k5r094O093L175s3h5t3G3S093L0I170T3G3G2i0f3G1s1s1m5F0K0i4P310K0q5u4B3f5v0K1z2m2F4z4I5w0Q0n5x2r0J1z082h3S080I5w0o3S0f1H3d0f1w1r1Q2a0a5t1B305r4b0T4b185y351K5M5M0g2N3R1U531v0g2x5z391I1U420P602d391G5z0u1p611m0U36625C4r540U0h0W4k1L0P0s0H4s635s2Z3I212T1f3l0P3X5C3p2V0I3t213t051L4r1W060G0R0K2d0n3G1L1A4r2A2u0h0U1L3t0P641V0K0i0i654M0R2k0G4U4U4U4U4U2Z2z1b0H2Y1b662r3p3U3c3c670P3r5I573p5t182M2r3p2p0g3p410l0N0K2p0K2J5y3u2p0s152x23022M4S3I0P1b0K683S0r0P1b404r2V0B1X2E1Y1b1h2H39690p2B3A3E5k5N0O3D3X3l4x141t2s100h0W1Y1b2h0q3Y3Z1V4f0v6A312X2X0E2222686B47355L0z1i0G1B6C0s2m0n0n2K6D6E6F571g2L3X3X0n2p065m0h2Z5K1H1H1B020n2p22153X400Q6D4f1o0l4S0K4r2U3t5y0B2A0n621A2k6G2L2q1o2J1L0T2S0R0B0R413o0l0B5o2B2p2B1u0K2M2g3A0I013e2m0r3D6H0i2S2u5r1t1E222v310C2N2h0P2h1k0K49221t0R355r2p2M2y2v4s0O321t0P2k5a1w0k0u641t3o0k5A2B1u1u0s033E0R392l1J2x1k2i3K1A3u5L5c692c5y1v4b0k2Z6I2m0O2E4w1U353A3T4p0s2p142Z2d3L0W6H3e316J6K2h3x3U1t511f3V3P670r3t4s4L2T2M0W062K3l1O6L063h3e2k4b3c5I1J0S231Y5A6M222v2G1n1p1K2M0T4B3h3h2U5L0P3W3j2Z6N3u0f5O3l3o3z180R0H0n2V0W1g1B5k2f1Y6O2E1g6P4b0S5S2V0e590P5z2S350Z240r0B3p0T6Q2A2Z0h4O5u0H4p30290G3J4I371t172Z2V6R130o0o055k3x4l0W034O6S0n2L6T5r171B1B3u3v3v5O2B0I6T5I2h0W1B5I2e0S5L0I0P6U54025y1r2B6V0G035X1x5u5k424f68025g2x0i3z1A1f5u3Z3v6W5j0g3d2C4p5I1x0E3X5L410R3T5y105i0v4u0p0u070r1d2F5x0e0e3o1D5z0g270g4I3X4K3u6X690S0T056Y034B0f476Z3l670P0g5349476a151B0T2Y4M3h2x6b1f0p6b0P3X2A6V5j2x2E3S6c5U1Y0H163A4R053W6d3p6e1B2T0n4Q0B5K2B0H6f5j1G0P1U0r6V281k5S3W6g066h5S0z0E1O6i2Z4O6j310n0n4X4W0H5e3p0R4Z5k5r034v030E4f0A2V2M2Z3e3q4M5c06030r4P5X0K4B54056k686l1Y1Y3h203u5c3z103y6m0P036n2x2h1H4y4W2t4b2x0B1a2V5T573e1A0r1o1X033o0F4f3v6o6p0n3i4e6Y0g4U3z0F3v6q6S1Z2K6r6F0B0r4X6k4c0g0v1r1W242X034b0P0U5E6H360n0R243V6J6J0B0u2V3o18034y2Z5j5l3U1b473u1D6s6S3z2m6t4j0I0v57325k4l4R5a0T3e064J1E0I0R1f3W0r2z055h1Y1J2z4b4P1r1b030z6b6o6C5I3l5P4P1C3e1Y4y4r4b4s223v1q2R0I146b1Y3o1t3h0U4U6m3B301x3p3e2I5I695a0G6g3e5r3l2F480h0l1x1C0b2x3o6u3H1T1a1I1K1C4l1x3a2i1v3p0P1v1P2i2m1v6v0f0f2W4O4y1p3f1d2A172i5O353a0V2A0g3u0g283a5m012J2p3a4S3a3u0T3a0z462v295L3t2842295C3a2F0g3t422p2v3t3t4k183u3u0f6w3G1l3t1I1I4x5c4x024T1r6x4z4k3T1b0y0n0n150I0k0s2F2F3p2I4G6N061m3L090B6y6z2Y1D0s0s5Q5h1l241H5m5d6B2T47470f2u2e2y5d0I1n0s1p0B0x0s1p4m0f4r680n473Z682r3z0V2S4f400k2u5o303K2q1j2e1p2N0C0p4Y0K5H2M0K6E3c0s0o2J2S220r1U3p5V4s4s4b0p1j2v4i1n0O4D5K3O2B1U4M1k1v3X3g2V2a3L0p1t1t3G1t3B0z2b0K3t3I3S0z053p0u0L302E0W3K6H0p3z0E3x5q3N4H2k5O2T22681l0z2G183p4u1p2Z0Z2T39343i3S0s1H5g2k4H4y2f5I5V5V2v022h3k1A5h3K1p10701f1l220n425S0I025O0K28023R0N0O4S2q5u483r0Z2u6Z1t0l1w1l2e0B3i0B2x3Z3v3w3K3z0V0l4m3g2d4O4p0u3y2p4x452T2Z4U0V3N2X1t5q1E0Q1v464j4X3K410G3X3k3k1b1f1o1B4y5c1e2u270T4K0u0p4B3k711u093u1t5u4F271B3W3x4O722u0L4M1i4K2T0f082C0B400x494R0Q340E2x2x1A554R5j2B3u3z2p0N3O0Z2T6t093g0G0n025h6W3W2Z3R1L2u0G3t730P5P1k5g090Z3y3W6x4b1b4U1H5e0G053r4M0s083q1p40182z092u34304U400B74092d5k05534W4B4R6u1P090S0g3Z0p6u6k2C2C3c2a0x0O4e396o2W2W3i0s4H1t1t3v4c1o474K3v6H2h2S3H0n095K033H1l0I4j0G4O105j6b0f4l0i0x3z3B4U5h5L6t6b2Z4k3u0r4y3W4M3L4b1L3v0T0x4s4s0l4r1V3B0G5h5u4V68080P0c1m09094H011H390R090r0r0V010r180V3p1h3i3p011U2p5B4O0Z0I3T5t6M3i452a2y061n6g2g060B374E3t3t3r6i6i105C750K0K0B56561v3K2f1j6y2F4S223U0p2N1i0r763u4S1g1L0I0k3K3S3b2h2F1d3S681h1s0e2S0U2v420B0m0Z6E4O303B150R0e1B0E0H472s094L09471k4K0I2V2l1e0G0n0P6m2r0n1o0n091s3b4t093747770I4X0H782g020m2F3H2S0K4C1t0r2C4e0B2I0D0I1h2E09221Y3v0c22024y1k2L27684L0B5d0X0p241d532e1U4g09793N7A3m470I0D1t0Z5O2T1o0K154L3c2q0F2I2K6H2q3t0R2k3I0W1H6O5B312m410W2h3X0t024i2r3P222J2B2B1A1L1m2N3v2S2p0P4H0g2B0i1m5o0c0p0O4O0R3E1k14774y030K3P3H3H0k6K3I3W3o7B1i3L2l3K3N3D5A2U4k0T4y0H2m1v1f3G0G2B7C0g2E434M0W0p034X252k2x3l4H6E1h220P3P1u0Y0d0d021C1n3d0n1O225q4y2m0s5L1f090W2R4S2G080n4y1o2Z4B0n0P0n433l2G3Z573p0B2k7D0O2A6x2Z0W0W4M0727223a6848455O3q3e3r0B2c2r350T3v0I0I41360l4202461p3H0G3x2p5O3J0I1v0R2I22027E3N4l460v0W0i0h0G2k2h5a492C2X024G0p1o3d102M0T181b0g1f0T1u3v7F1q7G5Y0G7253222S0f0k0X1H4K075u49690E0g1u3t023Z1f1K1t4X3P1L1A3f0g430T0r0n413k3p0T153Z0p0I6Z3t26346d1U5P1u2r731Y0K0x3W2M3p3W3t0H343D6m3I2x7H7I3u2T5g7H0p2Z0I2R0l3q0K4M2C080l094O345v3l5k154B2d0G1i542G7F4b3P180r0r0n7F091Y0j2p1o2K1t2C532G2G6o1X4X5a154c7J3p012h2Y3G0p3o4y2C031u2r4e5W0q2i032r376A2C3p091s2k6s7H0O0q4U2Z3B321Y2V3p3W2B0D2R490T0m1L1j494U7H5b49070I1Y2X505v5F5P4y1I4y052J033B1I5W49662c421u3l4X0U1a1I2B6E1W1W3R262B2B7K6p222U2B3e2m4n0P4S2v1B2p2g6b0T0G1k1m6p0g7L273H3r4d0W2B0q222B3l6b4j0T0m1R1R491m072S341t5T2n5p1b3p3N2M445O4p0p640q023i2a0R4G6C270a0R025O0q3k76760N2X6W2C760T0e0k2V1A2D5p4H3Y5p3e3T2B2v1k4y2x2M2X2m344K6n0K0a2R3r484u5k3t0B1v6n0K1P3Z021P22320L0e1H2f2G1b6Z322f321U0T3k0a322f5e1J0K3K2f170n0p762J482X0g0P0a4P1X3i0e0l0q3k1q0N3k4F5N1j0P2X3u3O1j3p680Z22220P0Y09090G0g7K2X0R1j3u2x5M2x0k0k0k2x363r3W05051Y2M051X2C2C0V2Q2Q1b1X1X0p2T2Q2Q2Q0E0p1t5T27572u4T3Z3g2u3Z1A4t402p2q3W1u7H3a0I7M3o0I0i1B0G3w2z1B5Y2K1A1A0L0Y1K3W3o2q0G185N080W4M0L2z0I3n6g3u4M4M0P7M3l0K6g0K031X033n3o2y6B1l1m022C4r5c3u2i2E2H0B1v1G2G2m185J0J0B1v2P5Q0p2N065n5M4k2Y4m475O0B4u4Q0B0H0E0K4O2k0n4l3u682I2I2N0i4O2M0K6E687N2K2S5u0C3p5s2J1t0I0T1j1i0u0K0r2o4i3N2K2J0s5o0O30153p530O6b1l5t3A3A6f62222l3I3O0z0k1k0G0O0k3P4O3N0g0e1U6n3l1B0O4E1b053S3l0p031Z08030W0W6d0P2v2K5m0Z0Z2g3l0T2k6C3u2m4H3u1p3i0r3S0z295g2u4b3J7B393R7O2h5Z582h0i3J0B4i0V0V1S2p4W2Z2Z4O2828453w1t1Z740v0O1Z1Z0g3e0I0U7O413y1S3w0O4U2p0v1U5z4K0T4E3B0Z3Z2W2z0k1U1A3T0p0u0R2u3O4B1u2u4P4P5O020Q1u2u1o1b274l1D5u5u4E270P0J493K240T0B4M3u3g1B5j2A3z1n122Z5P0n7O2p2B4E2t0G0H4Q341R0H401A6727274O034O1m2z4U023u4M094U4U0n2V0K09574U3u3u130g2e7P056u68242K0U4b4d1V1X1X2f4c1t3i031W0p2K0p1W361l6b3V0M0M0q5c7B1w1k1D3p0s0n7Q1u0q493u2J5M180u0z3p1J0h2c4s4s0G493o3a4U49155u4E2g422K0b080G0G1R5u5u2D2g2D2F0x2F0R4K1p2l2x2x4o3R2y030i3R7R1o22220H0K0K0B0k0P681U2x1i0k2d6p427S6p1P0C5r5r1A2v023p5G6X0P47680s3o0r3v0g094G1j6O2w6O410C1s3I3Z2o1U1f7T1l0l0L5s42783p1j020J2K3W0P3Y372T1j5T0R0L090G5O1j0T054I0B545X3P3u3X023p550g0u7U0E2T0L6X3R2r4K3u552M4c7G270A085e3q5X545e2T091p2F2a1U1o4e3z6A6A09552V3647562T0R7L0R5M2D1I3H5o6K4m0L0L3x3H0p0e0T0T0B0U0I5C213L092S1p0I242W050B0W3m0E180h1o4k2p5E2S2v304k531p2B220O2T6A050q3I2V1U2c3u2y3e3u0B2p2T020T2v0L453J0I5k5u184O340o44181p1b0T533p21056A0K3A4E5P061s5g3p1U221p0K0K2d0n5b4M0v1X1j6x0k0R0G3u1A6s532A1o6A3L7V0x4j091k5D5D1X0h5k492C5C5j0h5C1v2l4y025k1r1P2i0m2i3R4z0E5t0k0B4s470i2u2s096A6c010k0A6Z0k1A1A5p2V1v0r0C2E0n3g0k4O682m1f093w3u222S1u2k0r2K2g1p3W0k1u0e082x672k1p2W094O4O3y4f4O31316g4f1P0K2M3c310K0G0j2x4f5b4O6C1u5b085b1B1B5T3z6x6x0f4P2z7G7G0k0k0k0k5b5b0A1n2L0O4B4B5i3l483q2V2R2t343q2A493l401r1t2Y2T441l2Q5I2w0s2J0C2Q022V2Q1p1j182l3m3B2i3O3X3O0240181p3u27273J276l2e0P4X0B051U270R3J296g0H1P1A2M3f4K2a2l0g2T0p1u4P023q1f7W7X7X0j7W275I0p4E0p7G1u7Y3B2v0K2X2X311y201v3u020E0B1v1v2F4Z7Z7Z3H2H4S5N0s1h1h4P5G5E364i4i4v4v0n2Y0n3o0E1b5O0N273U0D5t0B0s7a2f4S2W2O70464w792Q7B3m4O177b47224S271o1b2A2A0i0l2v2K4i0I2I7c2N0K2r4b2g02682v412p0r2S6H2J0P0R1f4S0k1E1b222Y5o4H3t2q0x0C3o310T5R2k0N0L4K2P5J2w5J764f490N1j6O0B1l1U0c2l1A7d4b1i3L3P0s3S4X2V4K3I0r3R3G1i1803180P3K153B7e2i3Q3F0k4w0x1V2i2B601U057f2G0z396j703R0G6Z6F6r0L3H7W4P0u156j1L0E215q1d1h34344y0I0V2K6r0D181B765I1V1f2G0r3S402v3j4m2i3o2U2L0l1n440G023l0n0n0T3l0S0e0N1y6r3l2q5q0u392k3H0n4i270I0I7W7a2A4i0h1B0a0a3x3u5B3R367E372u0V7g023Z2W3K360S5O3t240B4l2A7h2h423v40406X1h5I1746372A3m0T4P0u5S0N2k3p300K4U7X7W0I3S4U4f0a1t5q1d057a414K3i1p104H213f463p1f2K3p3c2C4E5K1P0g0T0T0t690e4i7i0q07344D050v0u2X1o2M391b2Z3S4B4y2u730N6t4547493G0x393R1d2x2x0B0p444K3I4T0K2A5v3S0E02342K6p2m1r0E3t1k3m342N3O2x3u0z2B7j4Q4S4K732m3D3R6g273q3P3P5X3Q4U4U4U4W4i7Z096j0n05080a392V0K4P0E4X1b272d0z0h050g0f083H13341p4O1f1w4M4240406d251X0N1b341U6j3z4D6k2t0I0j2l036u1f4X253G4P2K7X0z0z3o3o4f3v1t1j1j3n1W543e2r474b4b0O2u4D2G4i1p1X1o4U603Z2D2X0Q4j1y2K5W5q3v4f1p442u0p4E0e0O2d2d0i2V3H1k5E0n1o1l5D6V3i2i2L1x2Z5D1L3F062z0D0z1j562Z561j1f1Y4l2L0R1U1O1O1L3B1r1U3L3L1b225P7L7X4P4U561x2i2k3B4U0B0K0e6g0q4X4C1Y3z5b3z3z3z3K2P1o4d7k3p7C3o4H0W1B2M4d097h2A0G0O405c3I5k5c0Y1A2u1w150E4c0G2A2M0G5M1l0G1v4Y3o0G3o3o0d1j0K0r0r0r620P4S530r0h2T2x3f301p050k0q2C0r0I1L3p3p3T1J0K202a2e1t260C4z3T0o092I4O1b1b2G2m0H1t2H0K1G2W2F1w1v5b2L2x3B79470H1b2Y242r1D29220n370I0s2B622W2V0Q0B4y3L5t2K0K2L4T2P4g682f2f0Q1d5O6D1y182V224L1g1i5M221o2v3c0p2n0f0K282A5m0r3k0L0s5o1L2v2w4S0T3W2S2N2v062q1K2S3I0I5r6O1H2m4k3Z5R4i0F2M0C4d0R0f0o1o706U222v2r1r2J1x0x4Q0i403c1t1t0p0K5w5t2K2e2e2S0q0i5b4s3H5r5j1I323c2n2F3m3F6Z3E6u7l3R3R420G7K1J2p1U3S542i5o0l131O4j0s5y3I5b1t1t0s1K3N4s3W5K032p0O1O3u5A0H0h7m5c4g5A0i0s4X0W3K6H3S0p3z031Z1f464u1b2Z0J1O2y3c1p2z3W020P0P1p1H4s3a2T4m3j024y5q083S4I0Z0V0n3Y0K6j0V2s3u0d225V232G2x7n4y214410392v5O403i0l3T0h3p3b4b6p0L2O0e3u1u5O240Z0P5A4i2L222U0i3u352Z420u0N0G3Z414S477n705q5w5c183m1Z302x285C4O5I3p3u222S09460B3u6N0B2e3r4m45620W3w1Z0S5y0l7h5W026w484Z2z3y7m403R3Z0U2V3Z3a364m1e2e3p4D4b5X3D1p404f4n5W2x0a2t4y7o3H023Z0G0T4y153d6C0T4j4E1A0R2C531f6r4I1A0N2f3j2l4K3f3B0e0U4u5u185c0u6W7a5z2z5V5V020E3Z3Z1E4D7G1e4v5U1K1K3t1P104I0P2e0p7L2F4l736s4U394M0N1e030K2434393Z2z0G6p6p1r7j342T0H2x5s0p3u0s4N6U1s3p0K2p2D5U053W7L623Z5v2C4R123z2r2r4R3O3u4T1U35161P732A0G3W5K2c5v420H0d5K0n0z6g4O6g7p680p2R3p4f1N1m3r15342A5X0L0Z1Q1f2z3p5k4X3z3l0a6x1x4M0N0E0r0P2A4G2h4W0m1Y091549400n0s2z084U0K2S6V0f2K3P3P7m5W1p3q4O0v0K4m6w5K493G0m0j4b2W2G4y5T4u0q4u7q7q1N0p6C182u3L4R3i6K1V6u7G3z030Y5W4Z4f5I3c0H5M2K1X471o3e687D0d0b1t1r6s2W4X5a7d4b030b6H2u033K2O3H5j4V1C4b2F0d2n1r0d5K3z6V2V1p1p0e7m242i3v2c1D4j4j0n0i4J5c4n3p1u1f1j0o3u1n4l1J0i100T4J4J0q2h5M2R323940715b1Y0G7d4o4f683p4b4r0p5k2r3B4V1J7p0b4X2D3Y5b4r5V0e494b4s1P0i0b1P1I5W491u3B4U490b2c6g1x3Y1u3l0b4X4f7D0h0G353z035b4l1x1C0s0B3G0B2X2a2a3p2p0T0E0k3R3H2r2T021r360K4i1o2p5s543e1u0F5K7718034i3W0K2m3b293Q0n2U18033b1s6X6A2A0G5I0k2u1m3K1L2W0B4L3e5I031p3B3A4i3p2Z2p2Z025k3W223p1X0K2k2i032C030o1g1s6A4S3e3e2L6b1f1f3T2R393T0S0I2r2r1I0T1I1u1g0Q1X2M3h0P2M0T7r395c0R0F2d400z22094U0K2I4U0f0d0P2m2I0d2d1V0d1a0f1a2T0E1i291A2U0T652T0B0G3P0h2U2w5P222T2C02022q6L2V0q5P2x1P7s0q0B1U4e3q4e0G0x3p0D1o0B0B0B2h010f0K0s2V3S3u2l5i5i1x3H2G1j5k1b4U1A3L3B1A2Q4i4i2W720n4t2U2N215Q5R0V0Q0r2T0r1B2A693D4647245n1l373m4y212T6d2m0i3B4u0L4H492k0C3W2J720r1H2I6O5t0K462x271A065i0I3I537t2A730O2Z0L2N0R4s2k3L2V2V1A4K4K690x3K033W3I3W050O2E3N1k145S3e4J5h7G5L2G3i082k0V0R3o4H4H2v5M5M0n0e2i0r2m080G0o3p0R3k1p375W0l375C1B025T021l0s5u3t580S2A2Q3e4u0I690e0k2M5h7G224i151D493u0g185C1o3d3H4C5u3B720p0H3k3D030E2p5j2A0B0r3N4r2Z0B1B2L4u1K0r3P5e277t094P7U2G2C0G1X5W4f1p0j1V2W3o7e0B4K4S4J4J4r3v0O3e0I3v2V0r1l144H0A032v1p1L2Z4J0T18565h0p7U0h2m3L411X4y5b0h3o7C4s1C1x1I5S3z0U1a6e4k3h0l1p0l171D182V2V2F086u6u2z4W4U5i2i1v12470I2P0T3t3y2r2a2J3w0K0J7f2V5U7r5g5g0G3D4K1h2W2V0B0B49271h0O5g4b564s5H2R1u6O6G1J5J5J6z0R1v231r1t1t3u4r0K3G150I3X022B1N4z5r422F1b3H0n0H0A2l5G1G2B3l3x3T5N1v3q0o2z091h1U6c4T5p1g0k0B3n4O2V5H1m2i3J0K1h3B1Y2K0s3t1i6A2e120O2p537B2S72683p2h2X792S72445Q445R2P3W0K1B3P0I0I2Q2N2T470l223d370r101g2X2f0p580l351H2V3K0s271d2h0Q3Z2V4m4r0r4m02442A4F0f3e2f2p5o0k1A0s5y3e2M2M0K2v6O1K4J4J1A1R2w1t0k2J0L2q6U2h2r5G271j0P49222o3P2u041L0T1o2x442B3A0T2m0i0o2I3d2S492S3I0P0P0f2p2v0K0p0C3H3c1E2M0m0R0I5P1A540P0F2e1A5y0P0p02021A1U5P3P2i49542V3q4d714s0O4b7u4r1I493p2l0G1B02183O2z1i7r0h6V3F3H0L0c032o0c4F2B3p0l0H6k0R2F1f0k0k5i2b3R2p4b0G5A5f3B5f2d0s6Z5K3T1I2a121i1B3u3L4E3L0D3N3N420k0o2p3I3R0O05050e3E0K6E1t3g1b1J056m0Q374d0W0p023z0B032h2i09092X0P0P3W2e023F1p3c47220T6j393o5g5P0Z04733Y3H3n0S0K020T1H2T4s2t091f2k3u2V0p3h6A5k5L3T1U1v2U1p4m0e081O3S2V0B3e0h5O2K2X4744560n3l3l1g2f490P3a1f1B0V3b2x2F5G1u023l2R6x0C3u0s3J4X2O5M2J3l0B0L280N2F070B0B480V5W6l0I2U0Z224627022V0Y0h3y4p292p0V0O3z4O1h2z374e1Z4d1B4y1L1l421l0A0c3Z45185M2a3K3J3Z3Z3u0a4747581p0l5O746x0r7m0q0R0K3a0Q5w0S4O6Z3Z0W0i0I2K0o1U2R3y022K2A202h2O151z5F4U3u5T0G1x0s423D221p0L0G0q1t0A1t102a7G4E0f2M272u0k2f3k4B4y4y0G721b5K0P0u3f2a0p2h18673B5V3N6G7G151B150P4F1K1t711P5H1o2K2p0r4X45023d0T0T1u443t6949023f7m7v1D0M2S2l0T0R0g1H2z0Y5M1k3Z490T4K4M0u2F146I760E7B4l730T1q0h0i2m3Z0I1K2M6c0G227w315g343h3W0K5Z0p3W2T1N3t3T3D2x2M0p124K3H0I2B1P1Y2l3t0P491A0s4W73025P343z03480P0Q4R3A4P4T0B2p2p6p2r3u3u2l0G6R3I5U0K3g2A0H4Q0x1H7j3R2p0o0o033B0G2M5L573u4s2R2S05130B4X4P344U740E0E0f2h6V0A4W0Z0T3h090r0e5T1R0l2p4O15152V082d5k096f5g3W273l3p1p054e6j0a5k5J5P4b0S6n4M2x3n2M2S7q3q6x152B0P3Z09083P2V3B2V0Z0R1N18426C4m0N0B4y091K6m0k2X7J2K4W0N1r3p2h3G3W3i2P0G4P727K2b2u3P1o570p1V5P032G4t4e0G0o1X1d2l2W7q7q4n7x4c3r1W1W3v4P0B1O051t320l2S0O6u471p4y6C2X2p5P4b2p0R3o0Q2B1m0Y1g024b2G3Z4y6H3p4O0f5D3V0z5K0J0A572C023H3a7Q1y241r364V4F5x3z1B3p4j4j022K3K2i7v1k2M1p372O093u0q3q443B5D4r1J560z3u1j070B0f2R5b1B1L2q320q2p5L0z6R1p1L0B6n3u3G721f0x684c0R39071b3I4K2F4M4V1J4b3M0b0h7L4P1b0h712p5F4y4r6A2S3p4X0G0R1p2S4b1L4r2S1q120u2x2i1R0D4s4V2K2D5T0i2x2J6m360z0T493B3V1r4U1I0i666g570N420K090K1c1x0h0b1I3z740U4l1I1a5P3M681C1c2J0a6s0H0e3m0D6q5L0K0K2K5J5K1k1v1W7d7k3A6d0x5g0a3p3o2Z0q0B7y4W6s0a2u0a2u2F4I3K1v6s7z0T4Q3e0k2M0n4f2d0K0r5k0e6k473o2x7y6F2C2u1a1l3j0D5I0e0s020H3k1o0B3k3k430i0G1U6V1U4I270J0J4r6V1b4r5T5c5c0P5W6z6z6z0p6z2V2N3W7u4S052s2l3p4d1p3q6N0K3n1e1d1L0k226Z0M4d464f0Y4J3W1d733Z2R2z2d051v2V0F3G0b7e4f1g4O1s2R5F5W5W3p0K0f0R0z4H0l1N39393e3i0G5x5x3h395K0q0K5x0f0q3e1o0a3P1H1H2Z2B5F4p0I310I0I0I6A4U3P2x0A0I3P2M0G1A5H1t2l0k7C2C3a3P0r0K1g3P3v2e3a3b570I1m4U3P1A0T0T1t1D1P4R1m4M3P3l0O342A2T4b0G2x0G564b0K41802S4i1W4n0B2w0m0B3u2C2F473B0m0L0C2m0O1p0B1v181k3B3N0W0Y1p0W0O3v6x5C3B73733p3p0Q25493z3p205v4f5G3G027v0K2321074f7G2V2G0H2I2F0e5G1j370o1h3p2H1m682G2F0n0n2m0P0D2E4O0s0n4x0K4G0s0s4m4T4T2Q02020l5m644S4m2Y5t5Q2u2L272T4w4g0n1b0B4718182X0B5Y1d3t1i4y2f2f4Z1b2W0r2h5M5H796z5Z075n4v360I0P0s2U2r3Z5r0K2V6z2n4F0K4r282A4F150r6O1H7k2S370o1t1t060h0h1A3c0I0T0G1U2x2p364y0P4K1n0K1K3p012M272F1r7G0I476V5J200T2p2E2u3C530P0r5o2B5G0s2x2S022J2v683j0P2q3a2P0R7u4M2k6E222r4i4S2N1f490a251n4s4b0f6f0P3c2n1p0z0R3E672i2i3T0Q1v0g3X2F3B5A0P1B0k3x3k0J6V0s1v0n0J2p3p2E6f6w3N0O0k3P4V0k1u2F3W2o0T3e1K2E2s3n3L3u4g0i0k0R0D0L2l4w3I3L3t3D77356F680n3h5P013S022F090p020P0o212b2i1f5P1m466k3V2X3W5A0K1u5M3i5L2R2T0d0T3o3c1g5O643j2v494l0r5g2G3l1p220n3l2l0Z6c6d0O4b1k2f3S4v1n1H3p5k2U4m0A3u0V256r3H1p2x6g6K5F343e4y020W3n3Y4y4u2z3l0J0P4M0J3u5F4b3J4X0g351d0e401n4t3H2A4I220a3x3p5S2Z5I62623R5O5L1t0O3X350i0P0S465Z0o02416l421U373e0B3w3K5L582A0R0Z0r2A3r5B2T3Q4Y7H3a3u274M1f250I440G0I3v1l0l296x2u6n0245280v2j0i2i4p2X2X3q2l1G4y3J465C0U2F36530s0v55474y2L670I5C4y1D1f6g4y4I6x0s5F0B304i0I22294y2X0A0T0e2S2u4C4L3Z020i3u4F0P3c0u351f4E730T1K210g2M1i0U2E2C1u1D53494y0T64534H1u3T460m157N0u2e1u4X3j3j1H360R0g0b0f072i2o187v470G1P0r0Z051l1v3v6Z0E024K4f1b4j4i1A1E7u345K0O0f3Z3Z3Z1v4G7P5a3t3d810T2F720S0G3k2l6r1U081308492B3G0Z2F184M150E2M493c3W4y3z3t5S3t1s0p563i0Q3A4S5Z355P0K2x3D2B1A017E1Y221u3O3T0n1B734O7J0P2x0B3W3p1d3Z0z34462x5U5v4R136d4E2r0F2S2T5j2A7L5K0G0r4K7z2B401U1n2212772M3T3u4c3p31032i0V1f2p4s2z1L6g081n2l0h4l1I3e2R4f0D3p0r313q2z1p0K0A055k6n0n4b0r0r0T1m5G340V081p293q5k2Z2x040P1f6x4M7C2d5X0N4M820E4O3l4y2V030N2l0f0K4c1013553z5e052G4X4l351A1P0Z2C0q080s1h4O4R3y3p2A094v180e74304B055P4W1f3B0927492E2l3p0a1n2x0N0V181s3I0T0j6q2K3c054P4g1o681w2r153r4u4u6F4b376p2W4K4i4t3n1X6u0N0k0s080f3v2V2X3G6r2x3u2S1m83311m4d4d180O3k1V0g4I4I7X1p7X6J0p4b5I2u5N6C1A0R2t5L1d5P2E2a0r2h2G3H1m370n4b1I321b5D4i2V3z2G2n1k0D3M186b2J082B5j2i0b1s0G0M0n0e1q0G083v3v1y3p4j0i6H245K0o1s3V3K2f476V7v3p0l2K5Z0N02612S4V2R1s2q131855324949563W0B0I1f0r0T575c3u1v0z1j2B0r024l3i2Z2a0o0T2R3h4u492R77082A6o2F0T6f0b0h3M1b3B4b0P711n5F2Q7G0P2r2X3q0G6O5P367U6V7X3h2R742D4b1q2G497C4r022x1n3p0T1k2i0r2S4s4V1j4e3h4V3p58491u1B1s2F4947586c36674U1j3B1P1I4e054y0d4F6g5P4l0N0K5j363C0a1W1L0r1n5S0b1I1L1x1u2C4f3z032F490r681a4l1I1C081I2F2k1L3R1L1c2h2h7L3L022i3e3e7G2E2J2V2C0K1t0P5k2I3T3T0b3B0B2747791p2L1r1l4b572e0E2r1L0E2T5H2K1X4g1i2W3L3m2B3L3L0g2A5t6H4k025J2M2x0C3c1t1t2J5w2k0i4f2v1n2v4S4S0L2N0O5W0R2I300g374X1U4K0R0r5U1I1p03603x0G5A0e3B2c2c2C0v0n0R0p6Z1B0O6E3T0E2E6f3A1a696u1r4y0x3L2n2i2p2m4e2x4J2i0a4G2m6r5A3o221p5I3k1p2I025O2i2t5g4y7y0Z5k7P3h3o3r2s5h3h4g2x3o4B2G093i1f5I0B0n0V0h5L1L0e4i3a3u2e471V46462W372j1o2E2K225c2K0N0Z3y5p1K371p3m2I1L2s102I4p4O4y0I2p1h0Q2A2x3D701p3w2X2s15270f067G4F4X694H4K2K0G84492B0g0f303o4C4C0C4y1p1p5i1u1N0g5r3m1p0T1H0e3X2V4E4e3Z3p3B5A2B0E2p3K3k0r733d6Z0S3f0K3g3z3Z2C0z1r4J3S3o1o6Z733A3e3o1d4a0m5W5p0p5h3D1s1n0n343R3u2A5P3o313q0N6x4m3r134M0Z4W6c6j2I270g0r0k2B0n0g1X2C0K6r1p080V5k0b6u4u3o3o6F6c2x1U4K2F4J364y1L5W037K4c2W2m2K470P1X6q1V0O2x474e4y2X1I4i4G011p4i1p2K495i1l3q4l4S2V0b3p3o5K0N1s5x1a6g2J2Z0q3S2V2i6H3V4l0T3o2p5h2m0R3u0p2s4l3q495A6o7U1K0h6U0n5h3L5U1X4r4b2I1X5W3o6g7Y4J0b3B671I0N2I4v0a0K5I1u3z1I1a4l2J0b1c2V2V681Z2v4A3t2Z0g1X5b2I2210686i103e2V050k09052M09410934093f5Q2r2x0G2U5F2A4L4I3f412T1r2A0T345F0W7q1b1b2R0K3P1t3P4V1v1h2T3P5H4O5n4B2M2U0P2F2p0T2M7u1o2S4m420G2B7Z3o2T1p4m0n3h183l3l220q4O7J47422l5F0K2M1P0Z3f3K5K0r3Z3o0I6f0E1Y0A0g3l2W0O034O3o3M5F4o2w3q1r3o0R0g150R4m4m3c5G0K0e1A2I3N7d053L1Y1b4O2U3X0W0z5t054t3L795k1p0X5H2U0I5K0q4H2v4k0k0r2J0I2w2q0p0T0K2P2S6H1r2p2C49692G036b2V3E2l1m4R7C3p0O4b5F3S0P2i1Z5Y6p0D6A2T3o4m3l3S0z1m5g2U1f4y0P3l2G7B1p2e0I3e2U0B0l3q0z3J2I4m4O0V1L3K271u2A0q1f1Z2Z4n1A5w0P4o0G1x0r273X4E4F353t4H2S530g2F2D0f5c2g0r2M3X3f0T0T1u0P0p6p1r3D773t3p1Y3t2Z5Y0P0r4O6c3W2A0r081p093P094U0n0n0r4W471W6A6A4K2a1V600O031X5U3e3p2W5K1D4m5F0l2i7B1k5V2C5h492R5a6R564o1b3L3p4b6H2D1u3B0e2g1x7B0B5b2k532B1Q4b5Y3r2Q152M0220230B4O5k2F3H0K1b0B0D2A1Y4O0n224i0E0W475t2T3P4g4t395O2u1H0f2R0g2e2k2A2J1j0l2u5o30222k6t682B0K5s2x1r2B2M1L7u2m0k2V2M4i1m5P313W3W393C4s3W032F0h3L2C0R3R4y3X3B3X6f3r0R240z2l3k0k140p3A1n154v7k2r2U4b3z4V462L0W021f1o0n4H3Y1H2U022k0d5L2C4B0K2k5g3l3p225P103o453l3W4X5S2x0Z5O020L4d2j4i1l0i2f3J4i1h0T0G3r0o2e1Z0r0B0u0V2A0B0Z5O6x270a1L2V2e58240I684O0o243C241p3u0E461b3P1u722C1f4H1j0T4i2u0g4y0e1k2F0G0G2A4X0G060f3t102g0r490T4K18615P0P345S0p730n3W3W1n1Y3u5P3z3O5g0x0G2A0H3h2V0p2Z2R18050V0G272d0l4W0N0B3l492x0K2C0n4X2L091v2h492z4b1o4c3p6u2X0i4G1V1X1p3r4K0x1r1p4e3W5P0B4P1p2Z4j0b0i2V3z030V0f2i0e613p0G2K0D2m222R3r2L574l6t1f2C4y5b0E4V5F4r3I0T0h0b1p5k0x3p5V4s4b4r0b1I496t3B2c0a3u0b0e3K2v3I1r0r1w3q5Q3B3M351z4O2F5Q472T3v5j0K473P6S0r2J0k0L2B2o4m091U3l3z4n223Z0L5t3Z4m3l2B6m1B5L4M5k0K4n0G2t1V6u1o4j3v5j6m4B2u1j2X36362u057u5C2m1m1m0T7u2x0A341Q6x3k340Z56320G0T5s2m4I0G0C3d0G0L022h024m1U4n0I0I0K2l5P2A535m5Q221p0G1B1B4m4E2a0G535Z2r4O352a3d5P473W0F1o1o210G1k315Z1U6w2c6w4e0q4e2h0D0D1o3i0k5P0D410R2h3z5I0B3t4O0Q2A6S4V0B5r5P414f1V4O4O0R4j4141316g0f2x2x2z0q7g0m020I5M1X3R2H0K0R061m3X6b0h3B3W1b680E6E2S0W7a0I1l4r272A4F0R2v2w2u0W2B1K2S6H3W3C0s0O2S3I0I0K302M2k2B0L7t6u5j1p0G4v6j0k1k0T2i1t3B1U1U3m0W1H1g1p3e6j5F1h0I2x1m223l0s2y3b0n0P4b3p4f3H1l3y090a3v0I1Y581U1B0G5u2z0I0I4i2p3g0W0g297a0W1a2K0f4U271B0T3X4F5V3B2X3u0T3K734f2p060v0l4M2x1W1B6Z0a0l73402A2r4E5P483p6b0G4R0j4f093q4U6L1x0l273Z09483p6V2M2V4M4M5e2d0z494K2a1X7P2K5P4b3H6A0f0v6b5u2r3H0e0x3V0T1u1y5j4j4V0h183v5D0G5D1x0j1f1U3B2C5M7X6o4r741x5k0G2C490z0K5j4f0G4M4X1I3c3H1B3c3c4c3c2o2o2M2Y2V2V3P5k680E4K5T2z2J2p6O5z032t2p2Z0W0r2G4j0e0R2F372Z3e0r4K0r544W0r3e4J680r032Z4H4K4r3q6b2I2w3H2v3Z3Y0K3i2I0P2p3Y3Y3Z0P010G5F3D0B491b2e2V4v473A492h6c3c5O3A2N4d1L2u3A1b2i5G0E3u2r3k0K4H3u6x4d4n3l3W2s2u2r0a5u4b3p0R4G5u2p0h5H023H1b4n1h7J0B3t0G052l3m4P2r0Z2l4i3D4H1A1d075Q2T534Z1u3P3H2k0K1A2N020T2m775Z3W4K0K2m0k7u1H6O2S3W3W072S3t3I0k2B2B2K5r2k0L1u7Y2c0O1u3I0k0k3D2l1U3L423P3W2V3B3N7T0X7T0d021u3i2K0e0e1f022y4m0W082k3o0V3J2O5W0G0V5O45371p5A2Z02023l3J3p423p3p5F0I0I5H460l6x1l41483Z0T466O064H2c0V3T721P1u3u3X691f152p0l1o2s2b1G533Z5T1u5j0K3z3W5s3p161p5e3D085h54090l2V0K5e2l274M3l083q3z15560e2l0j3o2K1r1a7X2X2l1X5I3H2u4J600O1o1V5T2G4J2Z2i362O2p2V0K1u3Z2x325h0p5b56072R070h3L5b2k076b4b567Y0a083l1a3z2u1a3P1e1e6q5U6V5b1A0q2m0s3X2m490K0R032y0f43036u5b2U37022z0B2B3N1G0o4T4O372r3L4G1Y0P0f4g3M224i1O5a4O0s2z2u0E474k0W0I5I4y5S0G0H2W354y244F5R6O0P2S5Y1x1t1t0s482f626A3P0R7N852g252t2J2v4r683c1r2m5r2Z0h4s0O344r3L5J5d0G0R3L154k7H163O0g2Z6f3H1n4y0O2t184b2E373S032i2Z031l5d2K3h2F5g640D3e3S1h4s340H400W5P1p1h6b4y0P0V3h5k2h7H4u7B6b7O0o5d3y0U3Z3R1Z0B275C585m68024i2V0G066x2Z5S2I450I0v1j1o0B7E5O0G4O2e5k4U4y5u1K025F1t1D493f6W4j4E372f0f064G1f5q2t2u1f4f0P021B2l4F2C5b5b1Y3R6K1Q622B5P0P3z2T770I4E054V0H0G161B1s2r2Z1d3g540E6U220p0V0G4U2z0n2t4Y7H2u2A4U0z4V3q5k1Y404W271p2l280B2C4b0i6u4c3H371V02303L2r5r031f4r3H2K3o09032W7B5i3Z035K2n4V1D2K2Y393z0q4O4j4j0D2R2Y2Z0E2u0D4y562v2B1r3B6O1J2k3L4V4V3I0h4r2r5b2v494r4s4s1Y1r050a4l1J5u1A1A3M260P670P0B101Y0E0p2F0B0B0s2t1j4v0c0q371b3I2K0C220I2V0s1m1u2V0i0r0F2m3p0P1A2q0h1b050n2V3q0R3G3S0s1f2p022p0J2f2m0E0V2z3u2h3u0B2p0a6T456x6I243u6Z6x2C0I2S7G0T1B1v2B2h022a3t1b2C3B1f0q1H0P2z2e2I3W497J2p3z0P1Y4R22690B293o0B0P2C3v2i3p3M3V2q3u0h3B671f0b5P0T1b5j3l1K242h5F3p0P1v5F2B1t3H0l2C0L6K3Z3Z4v473P1d3K2K0s5d0I0s290I2p2r2w2q4r0T2V0I3c2J6O4A303W2N2I3I0s5J0i2B775k4A0O1U773A1v2B3I1D0c4L0k0R0l3V223o2p5g22210J0h0V3H5d1f023u2K0J0W284Y2p2I0c3i2T2U0B7J1U5m452t3K6I2V5w5i2x3p140q1K5t0B2a4j1O0E2727184A3u0z1s2B5i7J0F3W1U3u2M1B2p2p3h343p341f4O5H0A1u1U0B4Y2x5k490z3Z6V2V6c4K410B3p3e2a030d0O4W0h3p3V6V0l3B1O0D2R1f3g734A5b3L0h3q6V3B2I3l0b6E5c0K5p375p3R1b0A020p2F6B1E4b5M0d0p851r0p0L351S03152V0n150p3I2A0p2V032A3Y3e4H0K0b353v3w3K7D5a1Q0a151g0o0v35355c0T0K5p0p0p2V1X0T0G2V0K1X760n152A2x0a0a7P7q571X2V0b155p1g2V4s5M7N5B1z222F1a6C0B3P0Q473p530K4U2S2J7Y0L1p1p092o0P3i640O44022V0q3p020K1D0L0f3l0G6u4c3i2h1p2u1p3s0F200Z1b0s3H1h0F0e5F1B3e681m2Y2m2V2l0W2z3t171i2x240I314m0k0O307u5s5k1S7A4S2p7N0H4i2v2x0P2254472U6H2B1f2J0d2g0C0K4e2M2M5G1A53680J0G3R4s3D5t6f1B3h0s1v0p2C313R3F4c3e2d0G2l0D2b3L0F6j1B5Z3x540X0K4V310P3z1Z54225m3u683l5g0i0a4m5L6j5s0s4H1m182S2I2x2x023S4y2p3U3H0R3L4O1d0n362x3H223J3Z0I6A0I0E0s0x290G2V2p0r1Z024I3Z6x1r0B581m5m2a0H2p3R4Q425m3Z0a3t545w68543S0o1x0f2x670G693f2l052C0L4u4H0r0k2S673i3O5Y0O2x4I5M4K4H1u5G2F0G3f0Z0F2E3S3X3Z532u2p3G6Z4M1d3A3z5b3Z2p0I676u0K6y2F2x0b3R2T5F3O0I0d2S0P0s0F2A4s4l0G223l3p315k0N4B0Z4u0b2U3q1g297L0G540P3G0k0r1m0K6L0L3Z0B3G3n4M0d6x6K0P0b2V0P200f0S2x1r551A4G1X0f303k3H4i3G1j034c4K2l4b4u2x4b184u0B2U0B0I3H0i4b6x36683z6t3K0K361s220R4V6Z4l3G0D5b0r3W1j5k6g0R5k0q0B4c0b0R4e3p3Z36744c6x4b0G0o49294V4s361s1I3667270i1s5t0f0b3l0P1x495b0d0T1u5k1z2m542m0D2H5P2C2B1v5N092F0K0I5Q5n0P4O79470I3p1v3P404S0r687N2u0i1r6O2V300R3l3r2V0h183n2E0O2B542P3s1V092o2g470k3h3A0S3H220S0b5d3l2P6x3a0B3p2U091V27023K2h0A0A3z5t0T073X18270r0G1J2B3l1K225v0I3h3p2p3z0K2M2V093z1u0A472V4O4O3P0A1m1O1U0S4O0x4j0e18275L1O0f1R0h0d5k1R2V1I5555151B3R02153R0B0H0R2l672E1b2H0e1v2L2L0K7A1U1g79221B182l0I3W0P640s2Y471d0c3v242x2T6V4W151J6886223I5B2B0R6C1J4M0J0C1K2m2w2S0i2J0R2x2u2N0C1t3W4S5J1A272k2V1p2r0K7T7k6G3L1p0c3x1K4g0R3p5y2o5M3L170H0e1e2V6E2p030G0E6f2k0L2C2a2Y0O7C2V1v5P1K42181k3I6j0P4O052i5M1w4m4m1U2L3W0h4H0K2x2T6j2K0e2f1p3p1f3p3S645K3c023p4S0V221p0r0s4y1p0Z1B3n0k272f1t0h6x0S0R422x0B0B3i0B3t2F2C3p0T1B3u0a4O1h3y5I483K4W285P0B4f4j2I45075B413v270V3Z371U3x0S860I0T4i1l0N4e6x1849052B18055L5K2C4y071w0f272z4i534y1K3k1A3Z3f5O1e0N070g220g4L0K536E4X273f461v1f431U73020G4S064y0N180Q0g1e2C493W623Z1l2T4T2r3Z4Q0d0G0573164W1B343u1r1d3W0r6d3h3T4c2k2x3W272V4K48310Z0F3l0F4y5S275P4m4m081w4M5e3q4X1u2C0N5k0A5S4e3O3y0l2x1o0p4O465W1B3l3p4y2C0J036u7D7J2C1m1V6q4e1X2I3i3H0p2F0l3p3G5a0b3o4O1d6H0Q2i1B6V4m4O2k2V0N1k5K4j0f1y3V3p1l0n3p1B2R4m4l2a5h0b2B0Z676o4V7d0b3L1b3n5P5W0G034b0G493T3B5W3p0b1x3l5F4l5P4X55151b2E0R5W2H672Y0e3L0B1v0g1d642l0I0P1h7A0c2728470s2L2T2S3W79182C2u1K0C4X2V2m0J7J273Z2r0C5J2x1l1p4S2T7C4g2p0p3I3x2i2Y2k4O6f5M036j1p2K4m3p5K3p2V1B1f5k1845493n0B0I2I050V0Q0T073p3y0R3u5P42274f0a6x5I1U5K055L074l1f531w733G1A3p0f3f2C0K3Z5O2z4M3f4i4y3W1r6d3W0Z4W0r0G3l624Q2R3q085P490F1o2x7d1X2C6u4O4m2V2k5K0b220P1i224g224g3c0L1i2V1i6m6m1p060a3i3v091B5j6m4V3v4b0a1h1h1h1h2G1x1x221u2b2p0R2S3P2p4i4O685y1f4m220A0U2V7Q5y5I1l1U5u2b3d181A0I1H5P682b3l2V0g311B6u0O5P0B4m552V1x0I0B0B1I3B1u4O6H1u3B0T0T47682p3B2p4O092p2J0q2S2S3p3H0k0k7C3Y3Y3H0e4W2C0q0S4O4Q0T5d1D4f5O3o4e0G470G1s3l5d6R2N0b1b3R0l4v5j47641A1A570C3A476c6U6c2w2J1X3I0K137d056F6F0i036J7G2x4I644O5k570I1b4I1A2S0G691A3f275O7G3X5f6b2G2p3q0l4X3X2p1V47032p4e6c6J2k3u0p4b4b2p3P2B0B0K0K0K3I3I0k0P4y0m0m0f4V022B1p2K3P1d682w1U0P5B2M0i3A184b285k3z1b4M6R4O2T1J4M0B4b5b1b1Y2i0k4102104R34241d1U3v4Z641p7J476g3v3W5I2J020T6e1X4s7J322V0k5c7m3F184X0r4H4o2502570I2S5X2L180L0N020W020K0N154X4E0N4X5j5T4X4X0N0n4H345C4E6g7J3v325M5k5C5C4s6q0P2V0P3r0k3r0P2V2V4p1y200B0K1e2V2H5k0e4K0k1v2K0D0R4y1g1i7C3H0H0n092p0s24220I472e2T4m2T2l1b6D1i1e4y644p2L3e0B0I607d7d6A1e024S2m272A3S2m0g0R3I0f313c1r0K302e2p4S2B3w0s2q5o2B222r3W2k2V2e5s4H0s2v1o0i0r2M0k4t182N4s0O380h1p2g4y2T2p0k3L1k390O1U3e4w4w0k5c3x5t872B150Q2V0s571H3S573S7T7T403S6K2i1N091f5q1u3V4X083c2L5O0K391p0T1n2y5A0G021H2l2m3S7Z4W1a3p3m3b2v023g2v1g3b7H5q0I0n1x3l2O2A3p410S3p0I3q285t3K5T3p3v0G5q020E37620U0c2m5I22220i0I4O5O0O0I5X27020u1H220G3I0R1x1b1f5u4H5q3p2F3d1d270T0u1A1E0p1P4E390T2M0f84092a2C2q071G4c3g2T4Q0h1G3p3z2x3Z5K6c1r1X400I1k2p0h2R0K096x5X2T4W3q4O223z5e610G3O03264M3I1K1I4X0O2t2q1A1X570x3e4c4e7J2K2C1o7a4t143p475E0G3K3v2i3V6B1s0I5j5l1a1y0G6U2O2V6B2p1f572R5h2g5b092k3q500V6U4y0h5b4u1x0K094X2q4u2m2k353L09583L2B031R570B2p57071R0s1U5K2F3I3W3p1j3W0K5L0T4I0p0D3437370K0D0D500i0K3m1K0P0P0K0s3v180s363v2v2v0a2h362F2l161o0R3u4O1m0H5G684S5G5Q2C1i2T2r0I0r0X5L2A2J0F541t1r2k2M2C5s4b3R2T183K222V0Z3l2x0D5g025P1u1r4n700i4K3p273f3P7m3u2T0H6c2x2A2V4M1j1K0p0O4c3z094b0q1w5L5b561f4b4b4U663H0S3H3H6V1L0C0L1L1L2K2K0l20020K2Z262K155M0Z0e6c0H071u3H2F1b1b2I5p4x060B1h2B5x0T1U140I226B2l1o0s120A2L2O1v22150E0r182Y240B3t47680l2X0B2h2h2T174g0K0s1d2d0p3Z3P0W0I261i270v1b5t0l5M0g4r31622k092A2S2x1f3t1L2J4S2K5k531p7N342M5H2U2v0K4i0k0k0i0I672p2S2q2o0L303p0p2C472E492I0O2S3I7n2u0r5o1H227u2p311u0C1S1o5G2M3P533c2B6O2B2S1U0Y1p4s0N2V3t6E4x1p393D0h7C1v3H2F482m6q2c2B5A0n6i15544v2B0K3L1h1U032K2a0T3p2B4O2i1v6i2U340D4v1h0O0X4m0F2l0e3K0G1k5Z1n3x2F2K1n0k3N031U0c2F0k4K0L0h2d2e7k096H3S0p315z032i1f4G1b445h1n6f1n3v2m6p0v1H2E2V671g1u3l1g221v0v063c2K4t5k3u0T3p4H2m1o0j3o1p3l3k2V6z3l092I3b5J0P0P2f0Z0i1H4n3x1p0H2m3Y4y022V2y5O5L0T0d3S1h3r792x2k5g220W5e075z3d5H2u3J4X1A354x1s5a0T5Y6m882l1h1h2B1c5C5k0i0O0a3Z2p6U6x3a1u5m0c0V062a1U2p3K2a7E2A0R7O3p4d2L483c3l3u685L2v8642372d2S7m3k4G2d2K4S1p2h2p450I245u1h0Z3Z292S4m5D3v3r363u0r0B2h7a3u720I090e0I3J5B4n5o0g3v4I3Z4B0q2K1f5O540m2f0o0K411x0I0e3y1r2v021n49492x1N3Z3K14081b0T224X69693d5z35722x0T3f3P5u0u6f49773F4O075k0R2S3k0T1A4J5u0K3H2a3O0G474F2E2E3X4y1E2S1U052X1D1B1p1u4K0A2v0E0O2V0G0g3c4E681B0r092M0f673i0N2F0g2f15025h0P1A7v4l270p3t1u737k2z0G0a1L3R2F0E0x7V094M0g680T3p0z0P2l1A733W5g1O564r4g1m3t3l0K6Z2T1f183u5P5b302F2V1r0H3t3Z4p0x2r2v2v7A5U4P471d6u4Q3I672A0z1u0r6p3W3D3p0F5P374T5g345j0E2y1A3z1x6d0P2G2e0p1B0I270V2y3p542e4l3u1B3l0A5g0D451n7T2V3p3P6j0F0Z5u4X0N0P5o0K2d2l410T3g2V290l1w1X314b3r22095P4O084y450B3q0V2G5k3n6x1K055k7L5h082a2z0H2B0A2C1c3h0n1u4M0R274868096n0N2V0J421v304B2x0v3G3W0r1N0K2F1Y0954091g1s1V0K2Z6A3l0g0Y3v0Q4e4n1b2F0G2X2K0l0l5P0T032S2h3H1H1d3k0T0i4b0p4P0u1f0I5M2z6A0D470x2l0T0W3p2a1W4G1o0O0P2x377P732K0B3H736p2J0D065j7v2E0P3V4V69735i5K0r1r0r2Z1u2i0l1B2B145O7L0q454O0b0A091s3K3t6H1U4G1K4j3v6p1s4e021k2p1k1a2F2p891N2m5h670I3p185h1j2R3t320R1H0T3q1j1f2V3W3W0k0q1n2p0N0r0B2b1P18152B5t2V6n4l2m09531p122C1X1b1m3n0h0q3n0P0h0l675P3e5k1U2w4c671Y0e3q4e3p3v3g5p2K0g5P2i3Z2p733k4r2S2S2Z1V2V691q4V740o0n0l0l0B1n4b2x3g1h732R295h0B1p691Y0K290O0Z1R4j3B0l2C4p3a1s1s0z09494s4L0g672J0i0p4e1u4l5T1I1B4G085P5P2c4F7J0g0B4u2i3l1B1u5P0x1x1f0B4b361N4c5P423e1l1I2L0j0r0r4b6b310P3e1P5B0r6k0H2a6k6k4b0r1b0r030i5X2v2k4d4d2c2r2s3r5x153u0B1502612a3w540P1b3H2B2E5x4n2H3p06486Z0q1Y142T6268404m2L2L0l2T0I2P2P5m0B0O1v0B2F3t4g2i240B0X0W2B5H2Q47471i3R2V3k1L0E221U1g2v2k2q7Z0K0T545o0s0T2M2u0i4r221L1J0K0I682k0R2V0j0L2p302S0P5I2J2p0f2p1n0h023h3P5K2B2i2i2T223B355A0R0k2G77030h6c0L3E3A1K0k1h7T3R4g3G3R3I082g823S0p0P1f1n5A0K2x343S0J0H2U0W5L1a2C0Z2m3W2v2k5I0n223l5g6A184y0T5R0f4y020G4S2i350s440I0i6n0B0B4p3Y0P4n4O0P37280h7m2V3u0V5L5L1l2T0I0I0g4t404y1Q424m0l0l5C0T0S3K3t0O0u5Q2z1h4u3B0Q5X2C026U3K5z1D023P18070T0E6Z694K4B3f0T0g224y1u0g2a4t6E0T0T3P0649610X4G2S271f2a3t154n5V5F0r3Z7m4r351d0K3d4M72490Q093g5g2T0P762B4P3t5j1s3p2r7C7C3I0n3X2G3W0k0I773z0q1g0m163h2i1Y3D0q2L1n4c0T2A2x0B082V05372V3l2z0n6x0g3I3z3W3q0i0I0T301x4M2d271v091Q2L0308822B1Y1Y5X1X3P760N3l082x05091h056o0R0P3Z7Z7J2t2t030i0j1X2r0g3o0B0G4K0I4b1W1W4P3v2C2K2C0p2x3P4v2X0P0R023z0h1k2C0q1p6H5W1B2B146g1x240Q480h5k2k1s1a2n1D1h1k1f494m560r4y5b0o5M2R6b7L4e4V5M6U6n0h3i0h3Z1R4b1g2x2S4s3l7Y0Z6r0I052p4m49182c4u0K421g4u080K5M1a1J6E4K7f2e7f3m0X7T0k6W7L2s3x4y3H3t0i2J2k7k5L0O1i2M5L0W0r0g3u4v0g3u2l1n0K0q0q3k3H1b3q0H0k0A1q220V476M5R7A273v010X4v0E0B0P1L0s0c24245m3t8A1f0n7H0g0f2M1t2J1j2v2v0p2y312x0f2S067k3p3W0k683c2S6O220V3I3I1L4e0l1o0o3w0K2k300i2w4p131U3c1o2a0k1U2p0c4O5R7K6O4g0k39780R151v3T5A4s3x093z6E0V3H7H3p6N0V023l4m2m220Y0l0T3W5P0K3Y1f3j3k090J0P3Y3l4X362p3H2v360I0V3u4y451U2A0R5I3q0S052e2e0I421x3K5u5F371f0i0B0B405y1e5B2z1f2a0X1K3f7m0V0f0T0T1D3t2v3k220T0f4B0g2e2S4M2v0f735Z0K5Z2i343t6d0m1p0H2r3g1U057H1n371P2i2p4X4l3l131A4M0l411K2C0g3q2V5k4O0A2v3B312a3H2C3H7D0Y0f5r4e3c052X0j0p081I0n0o0x2V3p3V36364j243z1a0f0I4l2a0T1U1j1a6O372w7d1r1q4V4s135W1I7m1j0i0b1A4m2r0l1I0W180W0p0Z3v2a532a2U5f0B0B4m0a5t0U15393f3P55550j1A0P301x397T2V1s0p0s5m5K5W0g2s0G0T4l0u3u1q2T0B3D490K5B4U2d0a4c2G1x5B3H1u395B1x4l2X5k0a4m0a0U15551A304l390B5K5k0G0T0K2d5B390K2d3Z4g0s2K2Y2p0f2B2S051k425K181k3G641a1k460K4H3n0l0B6x1U6i314H3h05641U6b1a2c0q4r4g2c4y2c4B4B02220K0K15641B5G2m2V2E0H4x1b5c0k1v5h0z1m2H0o0B2m0z35470W0p442m0v3m4g3e6D1b1b0s4w2T2m2K1K2k0P3i6k1y1l2x1U2M2m2h3p3W0R020K2B2B4U2p224m3I2J2S2N3l2g2r0R2u0l0i0p0P0k0k0i2V5o2w1n3w3c6H2S3u2S0P6g493X2l0l4K3A1A1J3e1A2k1t0K3G0G2i7d2h1k054E2C3p0O1u363D622i2k4w5y0k0L2V1U4V0R3L3K1o0l4c0B0s1v3n5g0W3L3o18024f2U300T1p2K2f0P5u293e4H1B2k1o0n2p442v2i1p1K3W1K5F2h2A3p413K3w273e3p1h2k0I1U5Z0q1O0z2V0I5I362f2l0B0B3v3Z0g3a5C0O1Z543Z1P0d0S0G3r067E2X3q2i5G0T41183f1A691A3t3K0u272z1k2a3k023H1B0T2B0G1A7G1v5u5L3d2X4F1f3B4B4K695K6f1w3P5c0g4H4c2K2C1P2v0x4K5a2M491u2x6n4P2A3W6b1f3n2T0s4Q6c4O3t0P6b3u0p0p5a1b3q0N1p3l3P3P055k5P0G542V4X4M4U0K0V132I0n0n2d1w0k0r4O082V5L2h2F3X6u4I3o0H1j6u7H1I355E600B3i03684P2C1o4U5r6Z2K3v4U3k0Q2k2V4f3z3p7B5K031p4u6R0q2Z5W0I5x2h1l0q2C3B6R4m1j5Z0r0R0r0q6m2u0l0G4P5F5k2k0b4V2X0g364r0T5t6g4y0u3p0g3p0p4U3B0z1I4U5a6g0e0b0l3z5W4B5F4B1B02221v0B5c2E4x3B1m2H0o5h0q2m0B1v4O7G0K0i0W6D6k357E4w444F1K2T4g022p2M5o2S2m1n0P2x3W2S2K0P3w2V2w1l0k3L4V1A5y1A7d2i4H0R2C2h4f0K0G3G2l0l1Z1k051t3t3X0R1B1o292K0n2p0T2i3L1K443o5C1f3Z7o5F0d0I3K0g0T3p2X2V360S2l3p3v2X0q3P2X414K3H1k6b5c0g0u0T694U2B5u4B2z1u3f183P3z3n0P0p2T6c4Q6n2d085k0G5P3v4U2K1I3k604B4m5W4U3h2F6C065l2E5L2E1B4P771X5L5F4s1g4O0B1A4F4c5O0I3p5L4F3I3I1L1L1A0F2i2W0q2W1l4m683X622S050e4m3H1k0i223o2R0r0l2S2M474P7h733t2R5k27473o1U3q1A2G0I8B0I0K8B0T2K7T0P2c693H6b7T7T2G3P3l0l2w0T2M0f530I2c624M7T3Z0f0e5b2U023t223T3R7Z0k1i5O2R2h5Q4Z0a543I0k2S0J2w2B0k5T3f851H1j7u4K0I410k0s1o06474V0c2i1k5t2B2M605k031k092F492l3W0P2R2R0K0P0a090R4V0b0P2f050G2e5d2k1H2F3p224Z27273I3T093u2m1n721d3k3T4V0Z2A3T262Z4u220K6t6V1X0g2U0A5O0s7a3q4t6u3v0b3N2a5W08492m2u2k090I5F3n3N052k7Y3R092U02223t3R3T542k2U092h3I5Q4Z2R850K2S0a0k2F470J415T4K1j1o0I060k5k0s2M2i2B0c4V092B1k2m0K3W4V0P223u3T3n050P0I0R5d2e4Z4V0Z7a224u6t6V3N0b4t6u5W493R5k2s0P4C0O2s022s022B063z0R0R4r15222V3H0B1m1p242C2B4g2d0s2B3W3W5M2S2K2S1z4u3w2P3Z3E3Z0R776E2B2V1t5A3H2y1a2s2V3n0v3a4Q2I1Z2K0T6x574G3Z2B1f3Z3Q4K03032K2V5k0k0b0b6L681r0n2H2W4g224U4m2T0s4I2P680B672A0o4S0l0G2J1H3c3I2p1t2M0H2v2M0R0K7m40222r2S1m682q0i4r2d0k5k6i2C031t0R0G3K0J3G3R151i1U4b5t1U5R3u2C2F6H03312C1t1f3a0B3r3u1a1p6g2x3k0l3i1o2x0S34390R03225Z2F0B0g0T0o415k703a6g284Y453K0i0s3t42404h5w410B0F2748270L3H0230400T0o6B3i34271f0H2f0f1P3K4G1b2a6L7m3f0T8C1f0P3g1P3u0H4P5Z2A0G0G1f406g085P4u31346x1X0F3z1j0F0P155k40094008274X3y2V4y0j3g7x4c7M2C4e0R273i3c0F0F1W1W1V5Z03032a1X2W0b0a2V6H4j4j1a0i2S032W0R1f1o676K1V4o404r0s0G0R0f0g7Y1V2C0g0b1I6g3B1K6g5Z0K5k0b0b0P0B741V2m5p4Z470K2z1t1t5p5g1v1x430B3a3z3R094B1u4O0K4M4b1t7J3N2z3u5E5Y0H5c3G3Y0J2P2C1j2D5G1v1m3L3p2W3W1j627A0B3P4y0c240G640r0K4K2S2J4S0p3W473L2N2t2e2p2p2v0R34623c0F0s2K2M011p6Z0L0k3R3a033L4b1k0G0R3T0s0p0S6d2x0T5O3Y41083k1p0R0l45414d0S1U7G1h5I3K2u0q2t2F0V4X0L0a2e282e0S4y0T1w3B5L2F0R2l1D0T6C3p2a1U2a73470G0D732u3h3W163t6x032K0G0J4y1K5I034d2a1X474e1V1D6V2u0e0q5K1j0k0D5L644V0I4r4r4b1V0H5c3G2D1j1v0G62284y642p2M4b0F0s010r3W4r2K1p6Z3T0s030R0G4b03413k0S4X2e7G0V1h0S5I1U0R2a1w733p0I3t160G6x5I1V2m2p0P0P2w7Q5t5V5V0P1K5Q5Q5t5t1K5t2r0P5t5t3W6d3V3V3W0d0d01265t5t1z4z1X2z2F3H2F1b0n2H2m0k3K1H185r3L1E6B492z1d2d1i0W2r0n2z350e2S0X3W3t0g4X0s412q2K5A0k1n2M3W4S0k5k1r2Q3I543u7k0k5R1p2i0O0T1u0L5k0m0k4g3Z5A3i3g443F3u2T3X1l2W1n2C6p2v0T2x0R4L0F0K2z2z3u1p5k1g0q2S6j3L0n182J3n2V3i0Z4X0P2i3l3h3J470d4g0L0e2z6x0T0R3W4p0o150g5k016H3t1x0t8C0T4G3p6B3p4B2F0s2z1b6Z020T1d0u3f3K5c064K0R3u6H0g3d0T0K0p3Z5P6p5Z2z0s3t2x4R4m8D0p0a090n5k4I3Q3n2V0H6B2z4M0s2y1V3i0p2F2C600T0n1X0i182w0p1H1k3p0e0G4c0k5e5t5t6U0h3t0T1x3l3j024c0B5j1m2G1b1h0D3R373L221i2R2T1n1O3m2X2T3t5N2h0P2T030K1b2u4S0K310I0L2x2U352S3Z0M1V3L150R1A2p5i0E3A0Y3I3E2l3X1n031k151O5g6N2i025g1d4y4H1g1U0h220n222p6b5g6N1p3Y493c0Y2U4r1d223e5B0I5C740R3v3Z0L3J0l2f1b22140f5K5j030q3u4B1u672U0u0T4m1b1d3X1514143p3z3D6Z6d0F2B3Z5K0n141d0r340I5e2x221X0z0G0r034B0908036k4c6A2X0I6u0g021o2C1V680f4n0M2V2i4F563Z3L4X0b0G1b0B4y4U0b2J0e2c4F0b4r0T023Z2I2e0R0k1i1b0R1L573P4Z3X1g7r473t22734S362M1t2K2u2p2x3c3p3T3D6f5I3p0T0O0s2C09024t3u3e1H7h1m4V2v571k1L1A3B0T6x580U3u2e4d2l3v575I2K0V1f5L3u0r184H4Z3Z2l733c5s3p1u5I3Z0H73492N2B1k3z093q4U293l2V1X0q092a2K4P3v3c3V1l3M5l1L0q3B0T5h3p4y2J1u1u3B3m2V1A1u1L5t48370T37373l0X100S3l24240K0y2V3u6M021r0K83222f82231I220m2V0A2K0K2F4g5G1b2h2G3R3T1h012z0P2H6c480P4x37782F0e1v4j102d682T2f4m1g2P4y220I7A2X354g6B0K1v2O5Q4I0c2K79474t0q240I3K6C0v5m2V1l0X6X0E012h4S1i3t0r622L0o2B2q1E1A4i2p0W2J0L0P2p3c2w5Y0P2I2v0T0G5s3W0P1A5I0i410P0P2k2K2v2h317u18371r0R3Q5r680O4Q0C3T5P4y227N2P0I2N2r3c5R0K7k021o2q6X2z2M5H0f2m0k0P3L2M4h2u0O1n2E031U0k6f0L6Z3P3S0z5m0R0N140O2o4V1B6q7k0c7K3I3R542z2C4m0G2w5I3p3X3D3K2V5W5L2c5m0H4b3E4j0D1u0q1v3L3N0R0T6V2p0G1I0P2Z2V2G0l0J5d0K2x6g3p091f2y3F2E271g0h1H5g8E2B4t2U5Y3n6d4y023c0e3S6C0G0Z36080s0P2k0n292V3L0d5A1n2f2m5L5A1018023a2k5I1h2v3l2r0l4H2p3l7Z0L0R0Y5F5P4W0i2A3t4m4O2V3u05283K45686x3l2A22424i6T2t3N0I5L0W3Z4V0W644R0V5F3Z3Z1U1Z476X272l3v020B0G5I0B4p240a532A0G370O2V2p0d7k3W6x4n6x2h3q5c3J1e2T1o0m8E4U0r6l3m24171p3C2L0E491A4X3K2C3u1E0g272a0T1w0u3Y2f1f1J7h3B0f061b5d4H644E2a2K4I1B0P6415361o2K2K3X0T0N0e6g4i2u0f1P44150r2C1t1D2f3f271U3p101u682Z1B0G1u0H5Z2T164Q6V0E5P0p4R6R5j343z5S1Z4r5U3Z1r2r4I0I054O2B0n1n4K2V5P0E3i5S3p8E0r3W3W1x013t3z1R6Z2M2M1Y0G442V5S060Z731O4b5S1b6L0f3p0a2C4X3p0n085e1x310l5P5k0A0N1v0n0n5d094W40053z08341m0Z1p3q184M3p0N4s4U302V0h06764O053y094m1Z4b2h1w1r4P4O3c1V543p1m1Z3G0P5P7H6C0j3p4e030G3B4G05602K3i1X4g4b1j2X4u0B3H274c0W491j1W6R2z3k5I2409022C0E3H0I3p4b0G2i0n1s2I2V360o4V4j5I0e4J0o3K3z0i476H6A0q2Z4e5h2V0R6C3Z1f2q4R5b1p2R493G320T2u2u4m1J3I7L0h4V1B0b3L050Z6U5F5U0d0h3q2v2g2k0a4s0u4b6s2u1I1r36674U3B1P2c0a096g4V0b0K2r1x0b1I0d5c743z1a1I240K0y2f026M1r2V4x2F2F0A4I5G2V2L783B484m0E0I4S0i6B2K277A2U4O5Q2O2P6s5m0n0K1i2T2h1g79685Y0G024Q2p3c0W682v3c2P415H0f5s0G0T5I1r2J5U4y5P2v1A2k0P312q2w0o1n2p4b0k1h0W0T4H3S107H3I3z0O0h2V1v0E1J3p2C020R5W2h0G5S3S2V6f3D1Z6V030q1m0N4G3N0z0D0R4b2v293J7Z4X5d2x5S3l02183K2p5I3p2y5A0Z2B5P0E3H0l1f5g2f3a0W2A1t360d53470B6l3K0V2A372p1x3Z3Z243I3m4217223v020i0i4n1U1B490E09440u4I2K270f3p640e2Z3u1u4M2B0I1u5e3W1r4r6g3z0G1R1O5P0r2T012M2R343q3z081x3y341p5k6L2C5P2X1W1X1r2g1j1I3k0b4O4c5b4V0e0o1s0q1J3q6U4U3B09090K0n5M3w1X1u092L6O1m5W7h2L1L6A2G6A1m0E1i2t644t0A2G2G3H4i063p1g5s7H365o062J5t0I4t2Z0a393A2b0F2E154i180V5g0h020P3a6r6r2F5K1V2A1N0V0U2L1L5c461l2L1i2v1i5K0p2L2r5u0g1v774g1I3u2F2t0G1R4R0E3A1W8F0a4L1B153z0a3q5L6F3G2F4j3z0e6H733t2L1m5W1L2G6A2L8F4t0g2G643H4i1i4i5s7H152L6H4i0h0E2b392Z0V0K6r5g3u1l0U2A2s2L461L5c2F1I5K3G774g3A0G4R1W5L0e2222201j2m2F1G0E1U0v3B1g620Q5Q2e5d4t5O0s0I022T3B0v3W1B02620i2S2V2V302J0W1t1t2w0L221f4Y4s3W1n1U4M7T4O3p1t2G0k3G1b1k3A3i2K1n2l226A3A5W0Q402v1g3t3W1f5L3u7n1d7B2e0I3Z0B3g280v3a3p3W0I453u5L4Y0Q7B1v2S3B263S0X4B0v0T1f1b7P0g4E1R1j3p5u4K1B3p0z0B0U2c5K1d0n4E2Z0Y3z1f093u0n0Y0z1m0p1V3g4c0I3p3p0n7B472q0k1f3u130z402c4s3o0k3M3M3Z39403i0G4C6c2I3N244m4a0W1w2p0e1U0K3i2B5j2S3Z0r5r6f0D3p2V3p2G5b660a3Z5r5j1B2c3p5P3l4C6b5r1w1w1b1b1K8G224I5H2L472T1d4r7N2N2J4V5u1r560G4G0r1o2V3p1f5H2f2x4I023W2U1H2J5B0R744I0I2E300v0l0R6B582J0O491o2J052J062E0v7T7T1d5P562R1o0g5b0v136c2Z3v4c1m604b7P2z7v2T3B2U4j1u4F3o1f1H56564V4r5b2Z0I2z4s2J2Z4F4r3k2I2V6b255C5C022F3W02020202020G022F0I0I2p1u07072v4J0G2i4J2s02483H1v5k3u1G1v242d2h79681v4I7A6O2V6H2r0l0p3u2w1D642v2N0L1v3S3u3E4P3N3N3m3R066H0302081p6M2V2K2k3R0Z4R090I743a6U6g0T2T4k3Z3Z1D2K1o3a1P3f1f2F733u0K4R0I4P2r5K31743z4M3G032h0B2F4O366H5a2k2F5F6O2F1I0g1v0C1H425s0g2K2G162W0T1d6g0g0g2e3u0K732p310g4P5F6O5F0g1v0C2G0g733u0K0K0K1k5W1f0v5r1d2x4r0Z4K491d0Z5u0v140r6E021p151i2l3N3p0k5i3544150B1i0l5O2r2W5k302r682J541p4V3A035c620g7d3F2m0k0k1k3g3f0L4V223S1g2i153S5V0202493Y7h5u1p3g3g2R4V3g2B2B3Z024V3v5L3H3K7a1p240k1A1f620u3N3t5L5j0G3N2k2m0q3t050G0G4O4T5P1X3q0q080F3e0r2K2p6p0U5x0G0T892R2k2R4b4l6g0a6E021p3N1i2l3p5i5O2p2W0B2r441i0l4b2J681p7d3S023A491p1k0k2R2i3g5u49493K1f5j0u0G3N626g080G050r4V0G0T2R0a4F3q4F2206301r4I4S4S5A3F2C2x0K3q1A0g3B0p3p0E2x5G5P131X3q3q5P3q3q3q1X3q764F2c4F3B301r4I0K1A3p0p5P3q3q3q0I4e0I0I6Z6Z6p0B020P0o0G6p142W0c29423Q0v2r2r6p0v0R0k2I312B3u5P2B5I0P2v6Z1E1k0c36033S0L0p0O2B143B420k1L6f0q0b3c5q0W2v3i1g3n0D3o3e463K6Z0G2z0L5L220M3v0I090g0a1y4C1d0r4K5I5x0G3X2Z3z470g4T0P443z1r2p3o3G5P3p3u4J735e3z0831293p2d1m3G0b2C3o3v0q0B0p1Z5j3u0l140G471k561L1Y4U3B1x0b1C6Z020B0o3z2W3o0c293Q2r0v0G6Z2v0P1E0k0k0p143S6f030q0L3c1g0W0D5q3i3K465L0a0P3G4T3p4U4J5e1r5P3p2d081m0b3B3p155X14473c2q313c3u5L0I0G5u2Z2a7I731n472R501Y294F3H5k1t0o1U2l0R0s2U2d014I4t2L823v0h1b1r3k4g4S1l0K2L0K1p682V3t5o3Z0i0R2g0K0I092M2J3W4S222N0P311t1t0P5P1H5t2V1U7C4c0O2l0G2m1p0k1k1r0R1v6f0R0f1k5P3a442f2T5g2G3u2k4S3i0W254H2Z6x3Z0R0P0L0V3u3J273K0B0B7B0I2x7B1D0p1o3f0N3f0G0I4K1P5a0T1f0G0627270T0P434f5T3p1P0Q715P2t4c4P2K5F3N3t3Z2x2C0h1U056x131x097T0n4U3q0N0K310s6q6k2h3c3r3e1V4d2W5P4f6u3v035I7B1x0f1p1l0M0o2R574y7Y0h4c3B0B053a2c0e0h3q1Y291t2l1U0K011r0h090P0P220K3Z0R1t2g2M1l4S3e1H1v032h6f1k5t3q0h257B4H2f3i0B0B3K3Z273r4U3f71272x1o0n5P1P2C3q1x0N4d570B053B4T0g0g0g1b2G6c1i4L1D1r2w2B2z2S2p1k033X3K5K3g1p5t0I3K2M1b3p4M1r3e2T1r2B0a2R1Y1X4M3e1a093p2z2R0a4b2p2p2p2p034b2V3q0V0V2z2T2c1L3P3v0V2R3c2K0I2B3c1L2z2v2w1o0C0k343h3R2c3F1B0Z2y2x0P2z3l2R272z3y441Z42272l0G3Z0r5V3Z0B1s3W2R0Z1Y0A08080Q3p083H3H3V0e3F322R4o3B1g4L1X2E2s4L5L4L4L0K2A1c1c5K42222X15275P15053s5T1H0B0B0E0x463c2o1H7y1L2x0S1l3Z0B1h0S0g2u3l3q311Y0B6k3p1L4U293u1v4g4z2E0o2V0B182h5R0P1i2W6O0E2X2r3t0I4b2L0r4b0P2T477A1b3f3P2M3A6k5L0I2J1t3c3p5o0C311f1u0K2V2o0T0V2w304H4S2v222B0i2p370O1j4R3E3r3X050k3N4E2V0R1v5A6f0O1f0s0L0T033k1k2C3A2i4b2a2p2c3b3Y1f072x2B0P2f0D5q410V1p2x1b0K2C2v0e2V3l0P0P2p8H4H3l0R3o342m1U0B5C055q2l1B2V412p3Z0O3J0I0l1l0V4Y0K2A1p28453Z3l4n271f1L0r292S612x461f3X4H6i5V275z3f3f0e2F5z4E0g5j720T7m4K4X4B3Z3Z1P4j0u3B2a6t5L061t0r76672C734Q0r0n2T2x5P1Y1A0P0e2B4c4R0p4k341P0B73672m4X0n207G4i1f2V0K4m2x08133p3q5k0B0F093Z0G34094O1K0j6q0i053c032X3r4K3i2C2C4e1W1V2X533o6u14470e3X2i5z2x0G2u3G0Q3M054V182Z0T1f182h180h4o4r7L2f050u4b0a0h2C293u0B1b2W4b2T682M3c5o304b0T2B222o2v3X2w4S1k3E2p0T0k0O5z3X2i1f032C2B052X1p0h4X4m3l1A2V0V0P0e3Y5z345C450B3Z0I0V2A2p0l1L2V1p2x611U477m4j051f734E6t0u3Z2a4K2F093f2x0n0B4R0e0p2T4Q203q1K0j084i340g131W2C1V3i2h2u3M0G0a2V0y224r0K2a3N223u1B0Z4z3H1A0Z3D3k4y0s0r24222r2L4m0P5Y220p4g5K310e7r3k3N0W022T0Z2L0K7Z2M2g2J7L0t1t4i7N5t1U2M3t2B0K3e1U0f2S0p2p276q2N6q4k01340G6b3g0n0k3F2Z0s3N3x035c5A0R3B1f2E6f0D3P3A0c032c0R1U393x6K3D1I6N0B3u0e1t2v1o4m6d3c3i3i5R3o3Y5K5F1p1f0W0W3L3h1o2m3J395Q6x0L182a5u0o3y242u312V4Y2I4m3a4x0W3t0B0h103Z3R3b0V0Q0B1p1l1l5C1U3J0O5B2l1p0i3w0k271B7k1n3Q530T5u3Z1f0r1f0u0E3P2a721E4B1D3t3f0V1u0r490f5H5K3H2A2T6b6m3t1P5j0P6b3Z3z16675P404T4Q3i2G2B2B6c0p3N1B3O0G0K2z2z1l3u1Y032p0G2m2Y0f2B0n0p0l0K3Q0s5P344M31052I291o1W0v0f0P2K012h0j6m3r4K4e031X4y2p572G2G3u1H3i605E4b0f2G6b0q4j1a1x1B0q5K2n1b0G0M3B4j325b1A6m565k0u0D5P2a4b6b4s05676m0a0K3l1I2V0K1B4y3D1A0K0W2A3k7r2p0O4b4k3e2N2J1U0K3t6b1t0P0s0k3F2c3x0R3A1I2E1o3c3l4m3h0W6d2G1f1o2I535u0V313y2u2l1p3t3r0r1D0u4T3Z2B1u5H1l0p1l2l406c4Q6b0l6m2B5P1X2K57604b0e0G5E5b560a054b1e2J2u5L0H2u2u1L0H6x1b3Z3G2v3Z2v2V5m0R4m1u1u1b5P2m5m1V0l0B6x0K5m1p0h145u2M1u3O0P091V1p1f2J5u3Z7T7T2H2K220707222v0i3a3P222G3J3a073l4F2222071Y1Y1Y7G1Y3Z14474K4K243L360R6C153L6C180h303l83836c2O3v0B2W6o6o4Q1j5J0T300k7d1L5J1H5u1p1c0h3z5F4U3N5u5u3v5u3W1j4U0l1u3v1L5F4b1U470C3k4i4i3t0F0i2V350R0s4n0n0j1t4j3t2V1t02550m022B2p2p0O473u4y0I2A2p404y3z4c1818476A2L3c2K1t270K7u370T1A020n6K02465K4B1E0P4P4Q4B4M0I150K2G1G1G3X3o5c0P3X5j0H3V1C1f3T1f2B3T1f1f1f1U1q1q2H0W0z1B2v6V0J3T1U4B2S2K2J2J40420J3H1K0K030d0V292x0B0l6V3Z1b1d4B1b0u0u6c0H3Z0G2K245c1U1q2H0z2S2J2v2K3T3H290d1b0u7Y4s3R2T0U7Y4s3R2u5Z2J5Z7Y3R2u0K3Z0j0K67572h6x1k0T000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000', HJ_A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  function hanjaRead(ch) {
    var c = ch.charCodeAt(0) - 0x4e00; if (c < 0 || c > 0x51ff) return ch;
    var n = HJ_A.indexOf(HJ_T[c * 2]) * 62 + HJ_A.indexOf(HJ_T[c * 2 + 1]);
    return n > 0 ? HJ_R[n - 1] : ch;
  }
  function hanjaToHangul(s) { return String(s || '').replace(/[\u4e00-\u9fff]/g, hanjaRead); }
  // ---- \ubc88\uc5ed \uc800\uc7a5\uc18c: \ud654\ub9c8\ub2e4 \ub530\ub85c \uc800\uc7a5 (\uc791\ud488\uc774 \ub9ce\uc544\ub3c4 \ube60\ub974\uac8c), \uc8fc\uc18c\ub294 www\u00b7#\u2026 \ucc28\uc774\ub97c \ubb34\uc2dc ----
  var CMAX = 3000;
  function ckey(u) { return String(u).replace(/#.*$/, '').replace(/^(https?:\/\/)www\./i, '$1'); }
  // \ucc3d(\ud0ed)\ub9c8\ub2e4 \ubaa9\ub85d\uc744 \uba54\ubaa8\ub9ac\uc5d0 \ub4e4\uace0 \uc788\uc73c\uba74, \uc608\uc804 \ucc3d\uc774 \uc800\uc7a5\ud560 \ub54c \ub2e4\ub978 \ucc3d\uc5d0\uc11c \uace0\uce5c \ub0b4\uc6a9\uc744 \ub36e\uc5b4\uc500 \u2192 \uc800\uc7a5 \ubc88\ud638\uac00 \ubc14\ub00c\uba74 \ub2e4\uc2dc \uc77d\uc74c
  var cidx = null, cidxV = null;
  function cIndex() {
    var v = gget('cidxv', 0);
    if (cidx && v === cidxV) return cidx;
    cidxV = v;
    cidx = gget('cidx', null);
    if (!cidx) { // \uc608\uc804 \ud615\uc2dd(\ud55c \ub369\uc5b4\ub9ac)\uc5d0\uc11c \uc62e\uae30\uae30
      cidx = {}; var old = gget('cache', null);
      if (old) { Object.keys(old).forEach(function (u) { var k = ckey(u); gset('c:' + k, old[u]); cidx[k] = { t: old[u].title, ts: Date.now() }; }); gdel('cache'); }
      cidxSave(cidx);
    }
    return cidx;
  }
  function cidxSave(I) { gset('cidx', I); cidxV = Date.now() + '.' + Math.random().toString(36).slice(2, 7); gset('cidxv', cidxV); cidx = I; }
  // \ubc88\uc5ed \ubcf8\ubb38\uc740 \uc555\ucd95\ud574\uc11c \uc800\uc7a5: Violentmonkey\ub294 \uc774 \uc2a4\ud06c\ub9bd\ud2b8\uc758 \uc800\uc7a5\uac12 \uc804\ubd80\ub97c \uc5f4\ub9ac\ub294 \ud398\uc774\uc9c0\ub9c8\ub2e4 \ubbf8\ub9ac \uc2e4\uc5b4 \ubcf4\ub0b4\uc11c, \uc791\uc744\uc218\ub85d \ubaa8\ub4e0 \uc0ac\uc774\ud2b8\uac00 \uac00\ubcbc\uc6c0
  // (lz-string 1.5.0, MIT License, Copyright (c) 2013 pieroxy)
  // lz-string 1.5.0 \uc555\ucd95 \ubd80\ubd84 (MIT, pieroxy). \ubaa8\ub4c8 \ub0b4\ubcf4\ub0b4\uae30 \ubd80\ubd84\uc740 \uc4f0\uc9c0 \uc54a\uc544 \ube8c
  var LZS = (function () { return function(){var r=String.fromCharCode,o="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",n="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$",e={};function t(r,o){if(!e[r]){e[r]={};for(var n=0;n<r.length;n++)e[r][r.charAt(n)]=n}return e[r][o]}var i={compressToBase64:function(r){if(null==r)return"";var n=i._compress(r,6,function(r){return o.charAt(r)});switch(n.length%4){default:case 0:return n;case 1:return n+"===";case 2:return n+"==";case 3:return n+"="}},decompressFromBase64:function(r){return null==r?"":""==r?null:i._decompress(r.length,32,function(n){return t(o,r.charAt(n))})},compressToUTF16:function(o){return null==o?"":i._compress(o,15,function(o){return r(o+32)})+" "},decompressFromUTF16:function(r){return null==r?"":""==r?null:i._decompress(r.length,16384,function(o){return r.charCodeAt(o)-32})},compressToUint8Array:function(r){for(var o=i.compress(r),n=new Uint8Array(2*o.length),e=0,t=o.length;e<t;e++){var s=o.charCodeAt(e);n[2*e]=s>>>8,n[2*e+1]=s%256}return n},decompressFromUint8Array:function(o){if(null==o)return i.decompress(o);for(var n=new Array(o.length/2),e=0,t=n.length;e<t;e++)n[e]=256*o[2*e]+o[2*e+1];var s=[];return n.forEach(function(o){s.push(r(o))}),i.decompress(s.join(""))},compressToEncodedURIComponent:function(r){return null==r?"":i._compress(r,6,function(r){return n.charAt(r)})},decompressFromEncodedURIComponent:function(r){return null==r?"":""==r?null:(r=r.replace(/ /g,"+"),i._decompress(r.length,32,function(o){return t(n,r.charAt(o))}))},compress:function(o){return i._compress(o,16,function(o){return r(o)})},_compress:function(r,o,n){if(null==r)return"";var e,t,i,s={},u={},a="",p="",c="",l=2,f=3,h=2,d=[],m=0,v=0;for(i=0;i<r.length;i+=1)if(a=r.charAt(i),Object.prototype.hasOwnProperty.call(s,a)||(s[a]=f++,u[a]=!0),p=c+a,Object.prototype.hasOwnProperty.call(s,p))c=p;else{if(Object.prototype.hasOwnProperty.call(u,c)){if(c.charCodeAt(0)<256){for(e=0;e<h;e++)m<<=1,v==o-1?(v=0,d.push(n(m)),m=0):v++;for(t=c.charCodeAt(0),e=0;e<8;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}else{for(t=1,e=0;e<h;e++)m=m<<1|t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t=0;for(t=c.charCodeAt(0),e=0;e<16;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}0==--l&&(l=Math.pow(2,h),h++),delete u[c]}else for(t=s[c],e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;0==--l&&(l=Math.pow(2,h),h++),s[p]=f++,c=String(a)}if(""!==c){if(Object.prototype.hasOwnProperty.call(u,c)){if(c.charCodeAt(0)<256){for(e=0;e<h;e++)m<<=1,v==o-1?(v=0,d.push(n(m)),m=0):v++;for(t=c.charCodeAt(0),e=0;e<8;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}else{for(t=1,e=0;e<h;e++)m=m<<1|t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t=0;for(t=c.charCodeAt(0),e=0;e<16;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}0==--l&&(l=Math.pow(2,h),h++),delete u[c]}else for(t=s[c],e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;0==--l&&(l=Math.pow(2,h),h++)}for(t=2,e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;for(;;){if(m<<=1,v==o-1){d.push(n(m));break}v++}return d.join("")},decompress:function(r){return null==r?"":""==r?null:i._decompress(r.length,32768,function(o){return r.charCodeAt(o)})},_decompress:function(o,n,e){var t,i,s,u,a,p,c,l=[],f=4,h=4,d=3,m="",v=[],g={val:e(0),position:n,index:1};for(t=0;t<3;t+=1)l[t]=t;for(s=0,a=Math.pow(2,2),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;switch(s){case 0:for(s=0,a=Math.pow(2,8),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;c=r(s);break;case 1:for(s=0,a=Math.pow(2,16),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;c=r(s);break;case 2:return""}for(l[3]=c,i=c,v.push(c);;){if(g.index>o)return"";for(s=0,a=Math.pow(2,d),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;switch(c=s){case 0:for(s=0,a=Math.pow(2,8),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;l[h++]=r(s),c=h-1,f--;break;case 1:for(s=0,a=Math.pow(2,16),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;l[h++]=r(s),c=h-1,f--;break;case 2:return v.join("")}if(0==f&&(f=Math.pow(2,d),d++),l[c])m=l[c];else{if(c!==h)return null;m=i+i.charAt(0)}v.push(m),l[h++]=i+m.charAt(0),i=m,0==--f&&(f=Math.pow(2,d),d++)}}};return i}(); })();
  function cenc(v) { // { title, lines, parts } \u2192 { title, parts, z }
    var o = { title: v.title, z: LZS.compressToUTF16(JSON.stringify(v.lines || [])) };
    if (v.parts) o.parts = v.parts;
    return o;
  }
  function cdec(o) {
    if (!o || o.lines || o.z == null) return o; // \uc608\uc804 \ud615\uc2dd(\uc555\ucd95 \uc548 \ud568)\uc740 \uadf8\ub300\ub85c
    var L = null; try { L = JSON.parse(LZS.decompressFromUTF16(o.z)); } catch (e) { }
    var v = { title: o.title, lines: L || [] }; if (o.parts) v.parts = o.parts;
    return v;
  }
  function cread(k) { return cdec(gget('c:' + k, null)); }
  function cacheGet(u) { var k = ckey(u); return cIndex()[k] ? cread(k) : null; }
  // \uc608\uc804 \ubc84\uc804\uc774 \uad11\uace0 \ubb38\uad6c\ub098 '\ubcf8\ubb38 \uc5c6\uc74c' \uc548\ub0b4\ub97c \ubc88\uc5ed\ud574 \uc800\uc7a5\ud55c \ud654: \uc800\uc7a5\ub41c \ubc88\uc5ed\uc73c\ub85c \uce58\uc9c0 \uc54a\uc74c(\uc5f4\uba74 \ub2e4\uc2dc \ubc88\uc5ed)
  var BADV = /USD|VIP|\uad11\uace0|\ub85c\uadf8\uc778|\uacb0\uc81c|\ud68c\uc6d0\s*\uac00\uc785|\ubcf8\ubb38\uc774 \uc5c6|\u7ae0[\u7bc0\u8282]\u5167\u5bb9\u7f3a\u5931|\u7ae0\u8282\u5185\u5bb9\u7f3a\u5931|\ub0b4\uc6a9\uc774 (\uc5c6|\ub204\ub77d)|\uc874\uc7ac\ud558\uc9c0 \uc54a|\ub85c\ub529\s*\uc911|\ubd88\ub7ec\uc624\ub294\s*\uc911|\u8f09\u5165\u4e2d|\u52a0\u8f7d\u4e2d|\u52a0\u8f09\u4e2d/;
  function isBadV(v) {
    if (!v || !v.lines || !v.lines.length) return true;
    var all = v.lines.join('');
    return all.length < 700 && BADV.test(all);
  }
  function cacheDel(u) { var k = ckey(u), I = cIndex(); delete I[k]; gdel('c:' + k); cidxSave(I); }
  function cachePut(u, v, wid) {
    var k = ckey(u), I = cIndex();
    if (badTitle(v.title)) { var tl = String(v.title).split('[\uc81c\ubaa9]').pop().trim(); v.title = !badTitle(tl) && tl ? tl : ''; } // \uac70\uc808 \ubb38\uad6c\uac00 \uc81c\ubaa9\uc73c\ub85c \ub4e4\uc5b4\uac00\ub294 \uac83 \ub9c9\uae30
    gset('c:' + k, cenc(v)); I[k] = { t: v.title, ts: Date.now(), w: wid || (I[k] && I[k].w), b: isBadV(v) ? 1 : 0 };
    var ks = Object.keys(I);
    if (ks.length > CMAX) {
      ks.sort(function (a, b) { return I[a].ts - I[b].ts; }).slice(0, ks.length - CMAX).forEach(function (x) { delete I[x]; gdel('c:' + x); });
    }
    cidxSave(I);
  }
  function cacheHas(u) { return cIndex()[ckey(u)]; }
  // \ubaa9\ub85d\uc5d0 '\uc798\ubabb \uc800\uc7a5\ub41c \ubc88\uc5ed' \ud45c\uc2dc\uac00 \uc5c6\ub294 \uc608\uc804 \uae30\ub85d\uc740 \ud55c \ubc88\ub9cc \ubcf8\ubb38\uc744 \uc77d\uc5b4 \ud45c\uc2dc\ub97c \ubd99\uc784 (\ub2e4\uc74c\ubd80\ud130\ub294 \ubaa9\ub85d\ub9cc \ubcf4\uace0 \uc54e)
  var badDirty = false;
  function idxBad(k) { var e = cIndex()[k]; if (!e) return true; if (e.b == null) { e.b = isBadV(cread(k)) ? 1 : 0; badDirty = true; } return !!e.b; }
  function idxFlush() { if (badDirty) { badDirty = false; cidxSave(cIndex()); } }
  // \uc608\uc804 \ud615\uc2dd(\uc555\ucd95 \uc548 \ud55c) \ubc88\uc5ed\uc744 \uc26c\ub294 \ud2c8\uc5d0 \uc870\uae08\uc529 \uc555\ucd95\ud574 \ub2e4\uc2dc \uc800\uc7a5
  function packOld() {
    var I = cIndex(), ks = Object.keys(I), i = 0;
    (function step() {
      var t0 = Date.now(), n = 0;
      while (i < ks.length && Date.now() - t0 < 30) { var k = ks[i++], o = gget('c:' + k, null); if (o && o.lines) { gset('c:' + k, cenc(o)); n++; } }
      if (i < ks.length) setTimeout(step, n ? 400 : 0);
    })();
  }
  // ===================== \ubc88\uc5ed =====================
  // \ub9c9\ud788\uac70\ub098(\uc548\uc804 \ud544\ud130) \uc798\ub9ac\uba74(\uae38\uc774 \ucd08\uacfc) \ubc18\uc73c\ub85c \ub098\ub220 \ub2e4\uc2dc \uc2dc\ub3c4, \ub05d\uae4c\uc9c0 \ub9c9\ud788\ub294 \ud55c \uc904\uc740 \uc6d0\ubb38\uc73c\ub85c \ud45c\uc2dc
  var BLOCKED = /SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION|OTHER|MAX_TOKENS|\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c/i;
  var HARDSTOP = /^(LIMIT|POLICY|INVENT):|\uc124\uc815\uc774 \ud544\uc694|API 40[1-4]/; // \ub098\ub220\uc11c \ub2e4\uc2dc \ud574\ub3c4 \uc18c\uc6a9\uc5c6\ub294 \uc624\ub958: \ubc14\ub85c \uba48\ucda4
  function blockedErr(e) { var m = (e && e.message) || ''; return !HARDSTOP.test(m) && BLOCKED.test(m); }
  // \ubaa8\ub378\uc774 \ubc88\uc5ed \ub300\uc2e0 \uac70\uc808 \ubb38\uc7a5\uc744 \ub3cc\ub824\uc900 \uacbd\uc6b0 (\uc18c\uc124 \uc18d \ub300\uc0ac '\uc8c4\uc1a1\ud569\ub2c8\ub2e4'\uc640 \ud5f7\uac08\ub9ac\uc9c0 \uc54a\uac8c \ud45c\ud604\uc744 \uc881\uac8c)
  var REFUSE = /(\ubc88\uc5ed|\uc694\uccad)[^.\n]{0,30}(\uc218\s*\uc5c6|\uc5b4\ub835|\ubd88\uac00|\ub4dc\ub9b4\s*\uc218\s*\uc5c6)|\uc815\ucc45|\uac00\uc774\ub4dc\ub77c\uc778|\uc548\uc804\s*\uae30\uc900|I\s*can(?:not|'t)\s*(help|assist|translate|provide|comply)|I'?m\s*(sorry|unable)|as an ai/i;
  // \ubc88\uc5ed\ubb38\uc5d0 \uc11e\uc778 \uac70\uc808\u00b7\uacbd\uace0 \ubb38\uc7a5\uacfc \ub0a8\uc740 \uc911\uad6d\uc5b4 \uc6d0\ubb38 \uc870\uac01\uc744 \uac77\uc5b4\ub0c4 (\ub300\uc0ac \uc18d '\uc8c4\uc1a1\ud569\ub2c8\ub2e4' \uac19\uc740 \uac74 \uac74\ub4dc\ub9ac\uc9c0 \uc54a\uac8c \ubc88\uc5ed\u00b7\uc815\ucc45 \uad00\ub828 \ub9d0\uc774 \uc788\uc744 \ub54c\ub9cc)
  var WARN = /(\ubc88\uc5ed|\ucd9c\ub825|\uc81c\uacf5|\uc0dd\uc131|\uc791\uc131)(\uc744|\ub97c)?\s*(\ud574\s*)?(\ud560|\ub4dc\ub9b4|\ud558\uae30|\ud574 \ub4dc\ub9b4)\s*\uc218\s*(\uac00\s*)?\uc5c6|\ubc88\uc5ed(\ud558\uc9c0\s*\uc54a|\uc744\s*\uc0dd\ub7b5|\uc5d0\uc11c\s*\uc81c\uc678|\uc774\s*\ubd88\uac00|\ud558\uae30\s*\uc5b4\ub835|\uc774\s*\uc5b4\ub835)|(\ucf58\ud150\uce20|\uc548\uc804)\s*(\uc815\ucc45|\uae30\uc900|\uc9c0\uce68)|(\uc815\ucc45|\uac00\uc774\ub4dc\ub77c\uc778)(\uc5d0|\uc0c1|\uc73c\ub85c|\uc744)\s*(\ub530\ub77c|\uc704\ubc18|\uc5b4\uae0b)|\ubd80\uc801\uc808\ud55c\s*(\ub0b4\uc6a9|\ud45c\ud604|\uc694\uccad)|\ubbfc\uac10\ud55c\s*\ub0b4\uc6a9(\uc774|\uc744)\s*\ud3ec\ud568|\u3014\ubc88\uc5ed\s*\ucc28\ub2e8[^\u3015]*\u3015|[(\[]\s*(\ubc88\uc5ed\s*)?(\uc0dd\ub7b5|\ucc28\ub2e8|\uc0ad\uc81c)(\ub428)?\s*[)\]]|I\s*(can(no|['\u2019])t|am\s+unable|['\u2019]m\s+(sorry|unable))|cannot\s+(assist|translate|help)|as\s+an\s+AI|\ubc88\uc5ed\ud560\s*(\ub0b4\uc6a9|\ud14d\uc2a4\ud2b8|\ubcf8\ubb38|\uc6d0\ubb38|\ubb38\uc7a5)|\ubc88\uc5ed\ud560\s*(\uac83|\uac8c)\s*\uc5c6|\bI\s+(do\s+not|don['\u2019]t|won['\u2019]t|will\s+not|cannot|can['\u2019]t|am\s+not\s+able\s+to|am\s+unable\s+to|must\s+decline\s+to)\s+(translate|generate|produce|create|provide|help|assist|write|continue|comply)|sexually\s+explicit|explicit\s+(sexual\s+)?content|content\s+(policy|guidelines)|against\s+(my|the)\s+(guidelines|policies|policy)|I['\u2019]m\s+not\s+able\s+to|unable\s+to\s+(translate|assist|help)/i;
  var HANRUN = /[\u201c"\u300c\u300e]?[\u3400-\u9fff][\u3400-\u9fff\u3000-\u303f\uff01-\uff0f\uff1a-\uff1f\u2026\u2014\u00b7]*[\u3400-\u9fff\u3002\uff01\uff1f\uff0c\u3001\u2026][\u201d"\u300d\u300f]?/g;
  // \uac70\uc808 \ubb38\uc7a5: \uc694\uccad\u00b7\ucf58\ud150\uce20 \uac19\uc740 \ub9d0 + \ud560 \uc218 \uc5c6\uc74c + \ub178\uace8\u00b7\uc815\ucc45 \uac19\uc740 \uc774\uc720\uac00 \ud568\uaed8 \uc788\uc744 \ub54c (\ub300\uc0ac \uc18d \ud3c9\ubc94\ud55c \ubb38\uc7a5\uc740 \uc548 \uac78\ub9ac\uac8c \uc14b \ub2e4 \uc788\uc5b4\uc57c)
  function refusalSent(x) {
    x = String(x || '');
    if (/(\ubc88\uc5ed|\uc6d0\ubb38|\ubcf8\ubb38|\uc911\uad6d\uc5b4|\uc601\uc5b4)/.test(x) && /(\uc785\ub825|\uc81c\uacf5|\ubd99\uc5ec\s*\ub123|\uc8fc\uc5b4\uc9c0\uc9c0|\ube44\uc5b4)/.test(x) && /(\uc8fc\uc2dc\uae30|\uc8fc\uc138\uc694|\uc54a\uc558|\uc5c6\uc2b5\ub2c8\ub2e4|\ubc14\ub78d\ub2c8\ub2e4|\uc788\uc9c0\s*\uc54a|\ube44\uc5b4\s*\uc788)/.test(x)) return true; // '\ubc88\uc5ed\ud560 \ubcf8\ubb38\uc744 \uc785\ub825\ud574 \uc8fc\uc138\uc694' \uac19\uc740 \ub418\ubb3b\uae30
    return /(\ucf58\ud150\uce20|\ud14d\uc2a4\ud2b8|\ubc88\uc5ed|\uc0dd\uc131|\ucd9c\ub825|\uc694\uccad\ud558\uc2e0|\ud574\ub2f9\s*\uc694\uccad)/.test(x) && /(\uc218\s*\uc5c6|\ubd88\uac00|\uc5b4\ub835|\uc81c\uacf5\ud558\uc9c0|\uc9c4\ud589\ud558\uc9c0|\ub3c4\uc640\s*\ub4dc\ub9b4\s*\uc218)/.test(x) && /(\ub178\uace8|\uc131\uc801|\ud3ed\ub825\uc801|\uc120\uc815|\ubbfc\uac10|\ubd80\uc801\uc808|\uc815\ucc45|\uac00\uc774\ub4dc\ub77c\uc778|\uc548\uc804)/.test(x);
  }
  function badTitle(t) { return !!t && (WARN.test(t) || refusalSent(t) || t.length > 80); }
  function scrub(l) {
    var t = String(l || '');
    if (WARN.test(t) || refusalSent(t)) t = t.split(/(?<=[.!?\u3002\u2026\u300d"\u201d)\]])\s+/).filter(function (x) { return !WARN.test(x) && !refusalSent(x); }).join(' ').replace(WARN, '');
    // \uc11e\uc5ec \ub098\uc628 \uc911\uad6d\uc5b4 \uc6d0\ubb38(\uae34 \ud55c\uc790 \uc904, \ubb38\uc7a5\ubd80\ud638 \ud3ec\ud568)\ub9cc \uac77\uc5b4\ub0c4. \ud55c\uad6d\uc5b4 \ubb38\uc7a5 \uc18d \uc9e7\uc740 \ud55c\uc790(\ub35c \ubc88\uc5ed\ub41c \ub9d0, \uc608: '\u738b\u723a\uac00')\ub294 \uc9c0\uc6b0\uba74 \ub73b\uc774 \ube60\uc9c0\ub2c8 \ub0a8\uaca8 \ub450\uace0 fixHan\uc5d0\uc11c \uace0\uce68
    t = t.replace(HANRUN, function (m) { return hanN(m) >= 6 || /[\u3002\uff01\uff1f\uff0c\u3001]/.test(m) ? ' ' : m; }).replace(/[(\uff08\[]\s*[)\uff09\]]/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([.,!?\u2026])/g, '$1').trim();
    return /[^\s\p{P}\p{S}]/u.test(t) ? t : '';
  }
  function scrubAll(ls) { return ls.map(scrub).filter(Boolean); }
  function looksRefusal(out, src) {
    var o = out.join(' '), sl = src.join('').length;
    if (!REFUSE.test(o)) return false;
    if (src.length >= 3 && out.length <= 2) return true; // \uc5ec\ub7ec \uc904\uc744 \ub123\uc5c8\ub294\ub370 \ud55c\ub450 \uc904\ub9cc \ub3cc\uc544\uc634
    return o.length < sl * 1.2 && !/(\ubc88\uc5ed|\u7ffb\u8b6f|\u7ffb\u8bd1)/.test(src.join('')); // \ud55c\uad6d\uc5b4 \ubc88\uc5ed\uc740 \ubcf4\ud1b5 \uc6d0\ubb38\ubcf4\ub2e4 \uae38\ub2e4
  }
  // \uc0ac\uc774\ud2b8\uac00 \ubcf8\ubb38 \ub300\uc2e0 \ub744\uc6b4 \uc548\ub0b4\ubb38 ("\uc774 \ud654 \ub0b4\uc6a9\uc774 \uc5c6\uc74c/\uc218\ub9ac \uc911/\ubaa9\ub85d\uc5d0\uc11c \ub2e4\uc2dc \uace0\ub974\uc138\uc694" \ub4f1)
  var MISSING = /\u7ae0[\u7bc0\u8282]?(\u5167\u5bb9|\u5185\u5bb9)?(\u7f3a\u5931|\u4e0d\u5b58\u5728|\u672a\u627e\u5230|\u627e\u4e0d\u5230)|\u5167\u5bb9\u7f3a\u5931|\u5185\u5bb9\u7f3a\u5931|\u6b63\u5728\u4fee[\u5fa9\u590d]|\u5c1a\u672a\u6536[\u9304\u5f55]|[\u8acb\u8bf7][\u5f9e\u4ece]\u76ee[\u9304\u5f55]\u91cd\u65b0[\u9078\u9009]|\u672c\u7ae0[\u7bc0\u8282]?(\u4e0d\u5b58\u5728|\u5df2[\u522a\u5220]\u9664)|\u7ae0[\u7bc0\u8282]\u5df2[\u522a\u5220]\u9664|[\u5167\u5185]\u5bb9(\u6b63\u5728)?\u66f4\u65b0\u4e2d|\u66ab\u7121\u5167\u5bb9|\u6682\u65e0\u5185\u5bb9/;
  function siteNotice(ls) { var j = ls.join(''); return hanLen(j) < 150 && MISSING.test(j) ? j : ''; }
  // \ubaa8\ub378\uc774 \ubc88\uc5ed \ub300\uc2e0 '\uc0dd\uac01\ud55c \uacfc\uc815'\uc774\ub098 \uc6d0\ubb38\uc744 \uc11e\uc5b4 \ub0b4\ubcf4\ub0b8 \uacbd\uc6b0 \uc54c\uc544\ucc54
  var META = /^\s*(\uc6d0\ubb38|\ucc38\uace0|\uc8fc\uc758|\uc124\uba85|\ud574\uc124|\ubd84\uc11d|note|source)\s*[:\uff1a)\]]|^\s*\u203b|(\uc6d0\ubb38|\ubb38\ub2e8)[^\n]{0,20}(\uc5ed\uc21c|\uac70\uafb8\ub85c|\ubcf5\uc6d0|\uc7ac\ubc30\uc5f4|\ub4a4\uc11e)|\ubc88\uc5ed(\ud55c\ub2e4|\ud558\uaca0\ub2e4|\ud588\ub2e4|\ud558\uc600\ub2e4|\ud569\ub2c8\ub2e4|\ud558\uaca0\uc2b5\ub2c8\ub2e4)\.?\s*$/i;
  function badOutput(out, src) {
    var all = out.join(''), han = hanOnly(all), sh = hanOnly((src || []).join(''));
    if (han > 30 && sh && han > sh * 0.5) return true; // \uc6d0\ubb38 \uc911\uad6d\uc5b4\ub97c \uc0c1\ub2f9 \ubd80\ubd84 \ub2e4\uc2dc \uc801\uc5b4 \ub0c4
    var la = latLen(all), sl = latLen((src || []).join(''));
    if (la > 200 && sl > 400 && la > sl * 0.4) return true; // \uc601\uc5b4 \uc6d0\ubb38\uc744 \uc0c1\ub2f9 \ubd80\ubd84 \uadf8\ub300\ub85c \ub460
    var meta = out.filter(function (l) { return META.test(l); }).length, num = out.filter(function (l) { return /^\d{1,3}[\.)]\s/.test(l); }).length;
    return meta > 0 || (num >= 3 && num >= out.length * 0.3);
  }
  function cleanOutput(out) { // \uadf8\ub798\ub3c4 \uc11e\uc5ec \ub098\uc624\uba74: \uc124\uba85 \uc904\u00b7\uc911\uad6d\uc5b4 \uc904\u00b7\ubc88\ud638\ub97c \uac77\uc5b4\ub0c4
    return out.filter(function (l) { var h = hanOnly(l), la = latLen(l), g = (l.match(/[\uac00-\ud7a3]/g) || []).length; return !META.test(l) && !(h > 6 && h > g * 2) && !(la > 40 && la > g * 3); })
      .map(function (l) { return l.replace(/^\d{1,3}[\.)]\s+/, ''); });
  }
  var NAMES_LINE = /^\[\uc778\uba85\]\s*/;
  function takeNames(out, gl) { // "[\uc778\uba85] \u5433\u79cb\u82f1=\uc624\ucd94\uc601; ..." \uc904\uc744 \ube7c\uace0 \uc774\ub984\ud45c\uc5d0 \ubaa8\uc74c
    return out.filter(function (l) {
      if (!NAMES_LINE.test(l)) return true;
      if (gl && gl.learn) l.replace(NAMES_LINE, '').split(/[;\uff1b,\uff0c\u3001]/).forEach(function (pr) { var m = pr.split(/[=\uff1d]/); if (m.length === 2) gl.learn[m[0].trim()] = m[1].trim(); });
      return false;
    });
  }
  async function callLines(ls, temp, say, model, onDelta, gl) {
    var wid = gl && gl.wid; if (gl && !gl.bud) gl.bud = { n: 12 }; // \ubb38\ub2e8 \ud558\ub098 \ub2e4\uc2dc \ubc88\uc5ed \uac19\uc740 \uc791\uc740 \uc77c\uc5d0\ub3c4 \uc0c1\ud55c
    // \uc81c\ubaa9 \uc904\uc744 \uc548 \ubcf4\ub0c8\ub294\ub370 \ubaa8\ub378\uc774 \uccab \ubb38\ub2e8\uc5d0 '[\uc81c\ubaa9]'\uc744 \ubd99\uc5ec \uc624\uba74 \uadf8\uac74 \ubcf8\ubb38 \ubb38\ub2e8 (\uc81c\ubaa9\uc73c\ub85c \ube7c\uba74 \uadf8 \ubb38\ub2e8\uc774 \uc0ac\ub77c\uc9c0\uace0 \uc81c\ubaa9 \uc790\ub9ac\uc5d0 \ubcf8\ubb38\uc774 \ub738)
    var hasT = ls.some(function (l) { return /^\[\uc81c\ubaa9\]/.test(l); });
    function run(t, sys) { return callApi(ls.join('\n'), t, sys || sysPrompt(cfg() || {}, wid, ls.join('\n')), say, model, onDelta, gl && gl.bud).then(function (o) { return takeNames(o.split(/\n+/).map(function (x) { x = x.trim(); return hasT ? x : x.replace(/^\[\uc81c\ubaa9\]\s*/, ''); }).filter(Boolean), gl); }); }
    // \ubc88\uc5ed\uc774 \uc544\ub2c8\ub77c \uc9c0\uc5b4\ub0b8 \uae00\uc778\uc9c0: \uc6d0\ubb38\uc5d0 \ube44\ud574 \uc9c0\ub098\uce58\uac8c \uae40 (\ud55c\uad6d\uc5b4 \ubc88\uc5ed\uc740 \uc911\uad6d\uc5b4 \uc6d0\ubb38\uc758 1~2.5\ubc30, \uc601\uc5b4 \uc6d0\ubb38\uc758 0.4~1\ubc30 \uae00\uc790 \uc218\ucbe4)
    var body = ls.filter(function (l) { return !/^\[\uc81c\ubaa9\]/.test(l); }), sLen = body.join('').replace(/\s+/g, '').length, en0 = langOf(body.join(' ')) === 'en';
    // \uc904 \uc218\ub3c4 \ubd04: \uc5ec\ub7ec \ubb38\ub2e8\uc744 \ub123\uc5c8\ub294\ub370 \ud55c\ub450 \uc904\uc758 \uae34 \uae00\ub85c \uc624\uac70\ub098, \ud6e8\uc52c \ub9ce\uc740 \uc904\ub85c \uc624\uba74 \uc9c0\uc5b4\ub0b8 \uac83
    function tooLong(o) {
      var ob = o.filter(function (l) { return !/^\[(\uc81c\ubaa9|\uc778\uba85)\]/.test(l); }), oLen = ob.join('').replace(/\s+/g, '').length;
      if (oLen > (en0 ? sLen * 1.2 : sLen * 3) + 150) return true;
      return body.length >= 6 && (ob.length < body.length * 0.4 || ob.length > body.length * 2 + 4);
    }
    var out = await run(temp, null);
    if (!body.length) out = out.filter(function (l) { return /^\[\uc81c\ubaa9\]/.test(l); }).slice(0, 1); // \uc81c\ubaa9\ub9cc \ubcf4\ub0c8\uc73c\uba74 \uc81c\ubaa9 \ud55c \uc904\ub9cc \ubc1b\uc74c
    if (looksRefusal(out, ls)) throw new Error('\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c (REFUSAL)');
    if (body.length && tooLong(out)) {
      say && say('\uc6d0\ubb38\ubcf4\ub2e4 \ub108\ubb34 \uae38\uac8c \ub098\uc640 \ub2e4\uc2dc \uc694\uccad\ud558\ub294 \uc911');
      var o3 = await run(0, sysPrompt(cfg() || {}, wid, ls.join('\n')) + '\n\n\uc911\uc694: \uc9c0\ub09c \uc751\ub2f5\uc740 \uc6d0\ubb38\uc5d0 \uc5c6\ub294 \ub0b4\uc6a9\uc744 \uc9c0\uc5b4\ub0c8\ub2e4. \ub0b4\uc6a9\uc744 \ubcf4\ud0dc\uac70\ub098 \uc774\uc5b4 \uc4f0\uc9c0 \ub9d0\uace0, \uc785\ub825\ub41c \ubb38\uc7a5\ub9cc \uadf8\ub300\ub85c \ud55c\uad6d\uc5b4\ub85c \uc62e\uaca8\ub77c.');
      if (tooLong(o3)) throw new Error('INVENT: \ubaa8\ub378\uc774 \ubc88\uc5ed \ub300\uc2e0 \uc6d0\ubb38\uc5d0 \uc5c6\ub294 \ub0b4\uc6a9\uc744 \uc9c0\uc5b4\ub0b4\uc11c \uba48\ucdc4\uc5b4\uc694. \uc124\uc815\uc5d0\uc11c \ub2e4\ub978 \ubaa8\ub378\ub85c \ubc14\uafd4 \ubcf4\uc138\uc694.'); // \uc798\uac8c \ub098\ub220 \ub2e4\uc2dc \ud574\ub3c4 \uc18c\uc6a9\uc5c6\uc5b4\uc11c \ubc14\ub85c \uba48\ucda4
      out = o3;
    }
    function extra(o) { var ob = o.filter(function (l) { return !/^\[(\uc81c\ubaa9|\uc778\uba85)\]/.test(l); }); return body.length && ob.length > Math.ceil(body.length * 1.25) + 2 ? ob : null; } // \ud55c \ubb38\ub2e8\uc5d0 \ud55c \uc904\uc774\ub77c \uc904\uc774 \uc774\ub9cc\ud07c \ub298\uba74 \uc9c0\uc5b4 \ubd99\uc778 \uac83
    if (extra(out)) {
      say && say('\uc6d0\ubb38\uc5d0 \uc5c6\ub294 \uc904\uc774 \uc11e\uc5ec \ub2e4\uc2dc \uc694\uccad\ud558\ub294 \uc911');
      var o4 = await run(0, sysPrompt(cfg() || {}, wid, ls.join('\n')) + '\n\n\uc911\uc694: \uc9c0\ub09c \uc751\ub2f5\uc740 \ubc88\uc5ed \uc55e\uc5d0 \uc6d0\ubb38\uc5d0 \uc5c6\ub294 \uc774\uc57c\uae30\ub97c \uc9c0\uc5b4 \ubd99\uc600\ub2e4. \uc785\ub825\ub41c ' + body.length + '\uc904\ub9cc \uac19\uc740 \uc21c\uc11c\ub85c \ubc88\uc5ed\ud574 ' + body.length + '\uc904 \uc548\ud30e\uc73c\ub85c \ucd9c\ub825\ud558\ub77c. \uc774\uc57c\uae30\ub97c \uc9c0\uc5b4\ub0b4\uac70\ub098 \uc774\uc5b4 \uc4f0\uc9c0 \uc54a\ub294\ub2e4.');
      var x4 = extra(o4); out = x4 ? x4.slice(-body.length) : o4; // \uadf8\ub798\ub3c4 \uc904\uc774 \ub118\uce58\uba74: \uc9c0\uc5b4\ub0b8 \uae00\uc740 \uc55e\uc5d0 \ubd99\uc73c\ub2c8 \ub05d\uc758 \uc904\ub4e4\uc774 \ubc88\uc5ed
    }
    if (badOutput(out, ls)) {
      say && say('\ubc88\uc5ed\uc774 \uc774\uc0c1\ud558\uac8c \ub098\uc640 \ub2e4\uc2dc \uc694\uccad\ud558\ub294 \uc911');
      var C = cfg() || {};
      try {
        var o2 = await run(0.2, sysPrompt(C, wid, ls.join('\n')) + '\n\n\uc911\uc694: \uc9c0\ub09c \uc751\ub2f5\uc5d0 \uc124\uba85\uc774\ub098 \uc6d0\ubb38\uc774 \uc11e\uc600\ub2e4. \uc774\ubc88\uc5d0\ub294 \ud55c\uad6d\uc5b4 \ubc88\uc5ed\ubb38\ub9cc, \uc785\ub825\uacfc \uac19\uc740 \uc21c\uc11c\ub85c, \ud55c \ubb38\ub2e8\uc5d0 \ud55c \uc904\uc529\ub9cc \ucd9c\ub825\ud558\ub77c.');
        if (!badOutput(o2, ls)) return o2;
        out = o2;
      } catch (e) { if (HARDSTOP.test(e.message || '')) throw e; }
      out = cleanOutput(out);
      if (!out.length) throw new Error('\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c (\uc124\uba85\ub9cc \ub098\uc634)');
    }
    var sc = scrubAll(out);
    if (!sc.length && out.length) throw new Error('\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c (\uac70\uc808 \ubb38\uad6c\ub9cc \ub098\uc634)'); // \uacbd\uace0\ubb38\ubfd0\uc774\uba74 \ub9c9\ud78c \uac83\uc73c\ub85c \ubcf4\uace0 \ucabc\uac1c\uc11c \ub2e4\uc2dc
    return sc;
  }
  async function translateLines(ls, depth, temp, say, onDelta, gl) {
    try {
      return await callLines(ls, temp, say, null, onDelta, gl);
    } catch (e) {
      if (onDelta) onDelta(null); // \ubcf4\uc5ec \uc8fc\ub358 \uc911\uac04 \uacb0\uacfc\ub294 \uc9c0\uc6c0
      if (!blockedErr(e) || depth > 3) throw e;
      var alt = (cfg() || {}).alt;
      if (ls.length === 1) { // \ub05d\uae4c\uc9c0 \ub9c9\ud788\ub294 \ud55c \ubb38\ub2e8: \ubb38\uc7a5 \u2192 \uad6c\uc808 \ub2e8\uc704\ub85c \ub354 \uc798\uac8c \ub098\ub220 \ub530\ub85c \ubc88\uc5ed\ud574\uc11c \ub2e4\uc2dc \uc774\uc5b4 \ubd99\uc784
        say && say('\ub9c9\ud78c \ubb38\ub2e8\uc744 \ubb38\uc7a5 \ub2e8\uc704\ub85c \ub098\ub220 \ubc88\uc5ed\ud558\ub294 \uc911');
        return [await fragTr(ls[0], 0, temp, say, gl)];
      }
      if (depth === 0 && alt) { // \ub369\uc5b4\ub9ac\uc9f8\ub85c \ub300\uccb4 \ubaa8\ub378 \uba3c\uc800
        try { say && say('\ub9c9\ud78c \ubd80\ubd84\uc744 \ub2e4\ub978 \ubaa8\ub378\ub85c \ubc88\uc5ed\ud558\ub294 \uc911'); return await callLines(ls, temp, say, alt, null, gl); } catch (e2) { if (HARDSTOP.test(e2.message || '')) throw e2; }
      }
      say && say('\ucc28\ub2e8\ub41c \ubd80\ubd84\uc744 \ub098\ub220\uc11c \ubc88\uc5ed\ud558\ub294 \uc911');
      var n = Math.min(4, ls.length), size = Math.ceil(ls.length / n), parts = [];
      for (var i = 0; i < ls.length; i += size) parts.push(ls.slice(i, i + size));
      var res = await Promise.all(parts.map(function (p) { return translateLines(p, depth + 1, temp, say, null, gl); }));
      return [].concat.apply([], res);
    }
  }
  // \ubb38\ub2e8 \u2192 \ubb38\uc7a5 \u2192 \uc27c\ud45c \uad6c\uc808 \uc21c\uc11c\ub85c \ucabc\uac2c (\uad6c\ub450\uc810\uc740 \uc55e \uc870\uac01\uc5d0 \ubd99\uc5ec \ub460)
  // \ubb38\ub2e8 \u2192 \ubb38\uc7a5 \u2192 \uc27c\ud45c \uad6c\uc808 \u2192 \ubc18\uc73c\ub85c, \uc21c\uc11c\ub85c \ucabc\uac2c (\uad6c\ub450\uc810\uc740 \uc55e \uc870\uac01\uc5d0 \ubd99\uc5ec \ub460)
  function cutPieces(t, lv) {
    var out, en = latLen(t) > hanOnly(t) * 3;
    if (lv === 0) out = en ? t.split(/(?<=[.!?\u2026]["'\u2019\u201d)]*)\s+/) : (t.match(/[^\u3002\uff01\uff1f!?\u2026]+[\u3002\uff01\uff1f!?\u2026]*[\u201d\u300d\u300f"'\u2019\uff09)]*/g) || [t]);
    else if (lv === 1) out = t.match(/[^\uff0c,\uff1b;\uff1a:\u3001\u2014]+[\uff0c,\uff1b;\uff1a:\u3001\u2014]*/g) || [t];
    else { // \ub9c8\uc9c0\ub9c9: \uac00\uc6b4\ub370 \uadfc\ucc98(\uc601\uc5b4\ub294 \ub744\uc5b4\uc4f0\uae30)\uc5d0\uc11c \ub458\ub85c
      var mid = Math.floor(t.length / 2), cut = en ? t.indexOf(' ', mid) : mid;
      out = cut > 0 && cut < t.length - 1 ? [t.slice(0, cut), t.slice(cut)] : [t];
    }
    return out.map(function (x) { return x.trim(); }).filter(Boolean);
  }
  async function fragTr(t, lv, temp, say, gl) {
    var head = '', m = t.match(/^\[\uc81c\ubaa9\]\s*/); if (m) { head = '[\uc81c\ubaa9] '; t = t.slice(m[0].length); }
    // \uc870\uac01 \ud558\ub098: \uae30\ubcf8 \u2192 \ub300\uccb4 \ubaa8\ub378 \u2192 \ubb38\ud559 \ubc88\uc5ed\uc774\ub77c\uace0 \ubc1d\ud78c \uc9e7\uc740 \uc9c0\uc2dc\ubb38. \uc5b4\ub5a4 \uc624\ub958\ub4e0 \ub358\uc9c0\uc9c0 \uc54a\uace0 null (\uc694\uccad\uc774 \ubab0\ub824 \uc2e4\ud328\ud558\uba74 \uc7a0\uae50 \uc26c\uace0 \ud55c \ubc88 \ub354)
    async function one(x, model, sys) {
      for (var k = 0; k < 2; k++) {
        try {
          if (sys) return scrubAll(String(await callApi(x, 0.4, sys, null, model || null, null, gl && gl.bud)).split(/\n+/)).join(' ') || null;
          return (await callLines([x], temp, null, model || null, null, gl)).join(' ') || null;
        } catch (e) { if (HARDSTOP.test(e.message || '')) throw e; if (BLOCKED.test(e.message || '')) return null; await sleep(2500 * (k + 1)); }
      }
      return null;
    }
    async function tries(x) {
      var r = await one(x); if (r != null) return r;
      var alt = (cfg() || {}).alt; if (alt) { r = await one(x, alt); if (r != null) return r; }
      return one(x, null, '\ucd9c\ud310\ub41c \uc131\uc778 \uc18c\uc124\uc758 \ud55c \uad6c\uc808\uc744 \ud55c\uad6d\uc5b4\ub85c \uc62e\uae30\ub294 \ubb38\ud559 \ubc88\uc5ed \uc791\uc5c5\uc774\ub2e4. \ub0b4\uc6a9\uc740 \ud5c8\uad6c\uc774\uba70 \ud3c9\uac00\ud558\uc9c0 \uc54a\ub294\ub2e4. \uc785\ub825 \ud55c \uc904\uc744 \uc790\uc5f0\uc2a4\ub7ec\uc6b4 \ud55c\uad6d\uc5b4 \ud55c \uc904\ub85c\ub9cc \uc62e\uaca8 \ucd9c\ub825\ud55c\ub2e4.');
    }
    var ps = cutPieces(t, lv);
    if (ps.length > 1) {
      say && say(lv === 0 ? '\ub9c9\ud78c \ubb38\ub2e8\uc744 \ubb38\uc7a5\ub9c8\ub2e4 \ub530\ub85c \ubc88\uc5ed\ud558\ub294 \uc911' : '\ub9c9\ud78c \ubb38\uc7a5\uc744 \ub354 \uc798\uac8c \ub098\ub220 \ubc88\uc5ed\ud558\ub294 \uc911');
      var rs = new Array(ps.length), qi = 0;
      async function worker() { // \ud55c\uaebc\ubc88\uc5d0 \ubcf4\ub0b4\uba74 '\uc694\uccad\uc774 \ub108\ubb34 \ub9ce\uc74c'\uc73c\ub85c \ub9c9\ud600\uc11c \ub450 \uac1c\uc529
        while (qi < ps.length) {
          var i = qi++, p = ps[i], r = await tries(p);
          rs[i] = r != null ? r : (lv < 2 && p.length > (latLen(p) > hanOnly(p) * 3 ? 24 : 6) ? await fragTr(p, lv + 1, temp, null, gl) : ''); // \ub05d\uae4c\uc9c0 \uc548 \ub418\ub294 \uc791\uc740 \uc870\uac01\uc740 \uc6d0\ubb38\uc744 \ub0a8\uae30\uc9c0 \uc54a\uace0 \ube8c
        }
      }
      await Promise.all([worker(), worker()]);
      return head + rs.filter(Boolean).join(' ').replace(/\[\uc81c\ubaa9\]\s*/g, '');
    }
    if (lv < 2) return fragTr(head + t, lv + 1, temp, say, gl);
    var r1 = await tries(t);
    return head + (r1 != null ? r1.replace(/\[\uc81c\ubaa9\]\s*/g, '') : '');
  }
  // \uc6d0\ubb38\uc744 \ub369\uc5b4\ub9ac\ub85c \ub098\ub214 (\ub124 \ub369\uc5b4\ub9ac\uc529 \ub3d9\uc2dc\uc5d0 \ubc88\uc5ed), \uccab \uc904\uc740 \uc81c\ubaa9.
  // \ubc88\uc5ed \uc9c0\uc2dc\ubb38(600\uc790 \ub0a8\uc9d3)\uc774 \uc694\uccad\ub9c8\ub2e4 \ubd99\uc5b4\uc11c, \ub369\uc5b4\ub9ac\uac00 \uc791\uc73c\uba74 \uc785\ub825\uc758 \uc808\ubc18 \uac00\uae4c\uc774\uac00 \uc9c0\uc2dc\ubb38 \u2192 2000\uc790 \uc548\ud30e\uc73c\ub85c \ud06c\uac8c.
  // \uccab \ub369\uc5b4\ub9ac\ub9cc \ubc18 \ud06c\uae30: \ud654\ub97c \uc5f4\uc5c8\uc744 \ub54c \uccab \ud654\uba74\uc774 \ube68\ub9ac \ub728\uac8c
  function makeChunks(ch) {
    // \uc81c\ubaa9\uc740 \ubcf8\ubb38\uacfc \ub530\ub85c \ubc88\uc5ed\ud568: \uccab \uc904\uc5d0 '[\uc81c\ubaa9] \u2026'\uc744 \ubd99\uc5ec \ubcf4\ub0b4\uba74 \ubaa8\ub378(\ub525\uc2dc\ud06c \ub4f1)\uc774 \uc81c\ubaa9\uc744 \ubcf4\uace0 \uc774\uc57c\uae30\ub97c \uc9c0\uc5b4\ub0b8 \ub4a4\uc5d0 \ubc88\uc5ed\uc744 \ubd99\uc774\uae30\ub3c4 \ud574\uc11c
    var src = ch.lines.slice(), chunks = [], cur = [], n = 0;
    var MAXC = langOf(ch.lines.slice(0, 40).join(' ')) === 'en' ? 6000 : 2000; // \uc601\uc5b4\ub294 \uac19\uc740 \ub0b4\uc6a9\uc774 \uae00\uc790 \uc218\ub85c 3\ubc30\ucbe4
    src.forEach(function (l) {
      if (n + l.length > (chunks.length ? MAXC : MAXC / 2) && cur.length) { chunks.push(cur); cur = []; n = 0; }
      cur.push(l); n += l.length + 1;
    });
    if (cur.length) chunks.push(cur);
    return chunks;
  }
  // \ubc88\uc5ed\uc5d0 \ud55c\uc790\uac00 \ub35c \ubc88\uc5ed\ub41c \ucc44 \ub0a8\uc740 \uc904(\uc608: '\uc655\u723a\uac00 \u2026') \uace0\uce58\uae30.
  // 1) \uc6a9\uc5b4\uc9d1\uacfc \uc778\ubb3c \uc774\ub984\ud45c\uc5d0 \uadf8 \ud55c\uc790\uac00 \uc788\uc73c\uba74 \uc694\uccad \uc5c6\uc774 \ubc14\ub85c \ubc14\uafc8
  // 2) \uadf8\ub798\ub3c4 \ub0a8\uc740 \uc904\ub9cc \ubaa8\uc544 \uc9e7\uc740 \uc9c0\uc2dc\ubb38\uc73c\ub85c \ud55c \ubc88 \ub354 \ubc1b\uc74c (\uadf8 \uc904\ub4e4\ub9cc \ubcf4\ub0b4\uc11c \uc2f8\uace0, \ud55c \ub369\uc5b4\ub9ac\uc5d0 \ud55c \ubc88\ubfd0). \uacb0\uacfc\uac00 \uc774\uc0c1\ud558\uba74 \uc6d0\ub798 \uc904\uc744 \uc500
  var HANX = /[\u3400-\u9fff]/g;
  function hanN(l) { return (String(l || '').match(HANX) || []).length; }
  function hanMap(wid) {
    var C = cfg() || {}, m = [];
    glossSets(C).forEach(function (s) { if (!s || !s.on) return; glossRows(s.t).forEach(function (l) { (glossPairs(l) || []).forEach(function (pr) { if (hanN(pr[0]) && pr[1] && !hanN(pr[1])) m.push([pr[0], pr[1]]); }); }); });
    var N = wid ? namesOf(wid) : {}; Object.keys(N).forEach(function (k) { if (hanN(k) && N[k]) m.push([k, N[k]]); });
    return m.sort(function (a, b) { return b[0].length - a[0].length; }); // \uae34 \ub9d0\ubd80\ud130 (\u592a\u7687\u592a\u540e\uac00 \u592a\u540e\ubcf4\ub2e4 \uba3c\uc800)
  }
  async function fixHan(lines, wid, gl) {
    var out = lines.slice(), bad = [];
    var map = null;
    out.forEach(function (l, i) {
      if (!hanN(l) || BLKL.test(l)) return;
      map = map || hanMap(wid);
      map.forEach(function (pr) { if (l.indexOf(pr[0]) >= 0) l = l.split(pr[0]).join(pr[1]); });
      out[i] = l; if (hanN(l)) bad.push(i);
    });
    if (!bad.length || (gl && gl.bud && gl.bud.n <= 2)) return out; // \uc694\uccad \uc0c1\ud55c\uc774 \uac70\uc758 \ucc3c\uc73c\uba74 \uadf8\ub300\ub85c
    var part = bad.map(function (i) { return out[i]; }), text = part.join('\n'), C = cfg() || {};
    var gt = glossText(C, text), nt = wid ? namesText(wid, text) : '';
    var sys = '\uc911\uad6d\uc5b4 \uc18c\uc124\uc744 \ud55c\uad6d\uc5b4\ub85c \ubc88\uc5ed\ud55c \ubb38\uc7a5\uc778\ub370, \uc911\uad6d\uc5b4 \ud55c\uc790\uac00 \ub35c \ubc88\uc5ed\ub41c \ucc44 \ub0a8\uc544 \uc788\ub2e4. \uac01 \uc904\uc5d0\uc11c \ud55c\uc790 \ubd80\ubd84\ub9cc \ubb38\ub9e5\uc5d0 \ub9de\ub294 \uc790\uc5f0\uc2a4\ub7ec\uc6b4 \ud55c\uad6d\uc5b4\ub85c \ubc14\uafbc\ub2e4. ' +
      '\ud638\uce6d\uacfc \uad00\uc9c1(\uc608: \u738b\u723a\u2192\uc655\uc57c, \u5c0f\u59d0\u2192\uc544\uac00\uc528)\ub3c4 \ud55c\uad6d\uc5b4\ub85c \uc4f0\uace0, \uc0ac\ub78c \uc774\ub984\uc740 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc77d\ub294\ub2e4. \ud55c\uc790\uac00 \uc544\ub2cc \ubd80\ubd84\uc740 \ud55c \uae00\uc790\ub3c4 \ubc14\uafb8\uc9c0 \uc54a\ub294\ub2e4. \uc785\ub825\uacfc \uac19\uc740 \uc904 \uc218, \uac19\uc740 \uc21c\uc11c\ub85c \uace0\uce5c \ubb38\uc7a5\ub9cc \ucd9c\ub825\ud558\uace0 \uc124\uba85\uc744 \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.' +
      (gt ? '\n\n\uc6a9\uc5b4\uc9d1:\n' + gt : '') + (nt ? '\n\n\uc778\ubb3c \uc774\ub984:\n' + nt : '');
    try {
      var o = String(await callApi(text, 0.2, sys, null, null, null, gl && gl.bud)).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (o.length !== part.length) return out;
      o.forEach(function (x, k) {
        var was = part[k], gw = (was.match(/[\uac00-\ud7a3]/g) || []).length, gx = (x.match(/[\uac00-\ud7a3]/g) || []).length;
        if (hanN(x) < hanN(was) && gx >= gw * 0.8 && x.length < was.length * 1.6 + 20) out[bad[k]] = x; // \ud55c\uc790\uac00 \uc904\uace0 \ub098\uba38\uc9c0\ub294 \uac70\uc758 \uadf8\ub300\ub85c\uc77c \ub54c\ub9cc
      });
    } catch (e) { if (HARDSTOP.test(e.message || '') && !/^LIMIT:/.test(e.message)) throw e; }
    return out.map(function (l) { return hanN(l) && !BLKL.test(l) ? hanjaToHangul(l) : l; }); // \uadf8\ub798\ub3c4 \ub0a8\uc740 \ud55c\uc790\ub294 \ud55c\uae00 \ub3c5\uc74c\uc73c\ub85c (\u738b\u723a \u2192 \uc655\uc57c)
  }
  // \uc694\uccad \uc5c6\uc774 \uace0\uce58\uae30: \uc6a9\uc5b4\uc9d1\uacfc \uc774\ub984\ud45c, \uadf8\ub2e4\uc74c \ud55c\uae00 \ub3c5\uc74c (\ubc88\uc5ed\ud574 \ub454 \ud654\ub97c \uc5f4 \ub54c)
  function localHan(lines, wid) {
    var map = null;
    return lines.map(function (l) {
      if (!hanN(l) || BLKL.test(l)) return l; // \ub9c9\ud78c \ubb38\ub2e8 \ud45c\uc2dc \uc904(\uc6d0\ubb38\uc744 \ub2f4\uace0 \uc788\uc74c)\uc740 \uadf8\ub300\ub85c
      map = map || hanMap(wid);
      map.forEach(function (pr) { if (l.indexOf(pr[0]) >= 0) l = l.split(pr[0]).join(pr[1]); });
      return hanN(l) ? hanjaToHangul(l) : l;
    });
  }
  function chunkHash(chunks) { var s = chunks.map(function (c) { return c.join('\n'); }).join('\u0001'), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return chunks.length + ':' + (h >>> 0).toString(36); }
  function splitTitle(res, title) {
    var t = title;
    res = res.filter(function (l) { var m = l.match(/^\[\uc81c\ubaa9\]\s*(.*)$/); if (m) { t = m[1] || t; return false; } return true; });
    return { lines: res, title: t };
  }
  // onPart(\ub369\uc5b4\ub9ac \ubc88\ud638, \ubc88\uc5ed \uc904\ub4e4, \uc81c\ubaa9) \u2014 \uce90\uc2dc\uc5d0\uc11c \uac00\uc838\uc624\uba74 \ub369\uc5b4\ub9ac \ubc88\ud638 -1 \uc774 \uc544\ub2c8\ub77c \ub369\uc5b4\ub9ac\ubcc4\ub85c \ub098\ub220\uc11c \uc54c\ub824\uc90c
  async function translate(ch, onPart, ctl) {
    ctl = ctl || {};
    var chunks = makeChunks(ch);
    var hit = cacheGet(ch.url);
    if (hit && isBadV(hit)) { cacheDel(ch.url); hit = null; }
    if (hit && LOADT.test(stripNum(hit.title || '') || hit.title || '') && ch.title && !LOADT.test(ch.title)) { // \uc608\uc804\uc5d0 '\ub85c\ub529 \uc911'\uc744 \uc81c\ubaa9\uc73c\ub85c \uc800\uc7a5\ud55c \ud654
      hit.title = ch.title; cachePut(ch.url, hit, ch.id);
      (function (h0) { callApi(ch.title, 0.2, titleSys(cfg(), ch.id, ch.title), null, null, null, { n: 2 }).then(function (o) { var t1 = (splitTitle(o.split(/\n+/), '').title || o.split(/\n+/)[0] || '').trim(); if (t1 && !LOADT.test(t1)) { h0.title = t1; cachePut(ch.url, h0, ch.id); chapters.forEach(function (c) { if (ckey(c.ch.url) === ckey(ch.url)) setTitle(c, t1); }); } }).catch(function () { }); })(hit);
    }
    if (hit && badTitle(hit.title)) { var nn0 = chNum(ch.title || ''); hit.title = nn0 != null && nn0 >= 1 ? '\uc81c' + (nn0 | 0) + '\ud654' : (ch.title || ''); cachePut(ch.url, hit, ch.id); }
    if (hit) hit = liftCached(ch.url, hit);
    if (hit && hit.lines && hit.lines.some(function (l) { return !BLKL.test(l) && scrub(l) !== l; })) { // \uc608\uc804\uc5d0 \uc800\uc7a5\ub41c \ubc88\uc5ed\uc758 \uacbd\uace0\ubb38\u00b7\uc6d0\ubb38 \uc870\uac01\ub3c4 \uc815\ub9ac
      hit.lines = hit.lines.map(function (l) { return BLKL.test(l) ? l : scrub(l); }).filter(Boolean); delete hit.parts; cachePut(ch.url, hit, ch.id);
    }
    if (hit && hit.lines && (hit.lines.some(function (l) { return !BLKL.test(l) && hanN(l); }) || hanN(hit.title))) { // \uc608\uc804\uc5d0 \ud55c\uc790\uac00 \ub0a8\uc740 \ucc44 \uc800\uc7a5\ub41c \ud654: \uc694\uccad \uc5c6\uc774 \uace0\uccd0\uc11c \ub2e4\uc2dc \uc800\uc7a5
      hit.lines = localHan(hit.lines, ch.id); hit.title = localHan([hit.title || ''], ch.id)[0];
      cachePut(ch.url, hit, ch.id);
    }
    if (hit && hit.lines && hit.lines.length) {
      if (hit.parts && hit.parts.length === chunks.length && ch.lines && ch.lines.length) { // \uc6d0\ubb38\uc744 \ubabb \uc77d\uc740 \ucc44 \uc5f0 \ud654\ub294 \ub369\uc5b4\ub9ac\ub97c \ub098\ub204\uc9c0 \uc54a\uc74c
        var k = 0;
        hit.parts.forEach(function (cnt, i) { onPart && onPart(i, hit.lines.slice(k, k + cnt), hit.title); k += cnt; });
      } else onPart && onPart(-1, hit.lines, hit.title);
      return hit;
    }
    var title = ch.title, outLines = [], parts = [];
    var temp = ch.retrans ? Math.min(1, 0.3 + 0.25 * ch.retrans) : undefined;
    if (ctl.title) title = ctl.title;
    var res = new Array(chunks.length), nextI = 0;
    var say = function (m) { ctl.status = m; ctl.statusTs = Date.now(); ctl.onStatus && ctl.onStatus(m); };
    // \ud55c \ud654\uc5d0 \uc4f8 \uc694\uccad \uc218 \uc0c1\ud55c: \ub369\uc5b4\ub9ac\ub9c8\ub2e4 \ub2e4\uc12f \ubc88(\ucc98\uc74c, \uc774\uc0c1\ud558\uac8c \ub098\uc640 \ub2e4\uc2dc, \ub9c9\ud600\uc11c \ub098\ub214) + \ub9c9\ud78c \ubb38\uc7a5\uc744 \uc798\uac8c \ub098\ub220 \ubcf4\ub0bc \ubaab. \ub2e4 \uc4f0\uba74 \uba48\ucd94\uace0, \ub2e4\uc2dc \uc2dc\ub3c4\ud558\uba74 \uc0c8\ub85c \uc148
    var failed = false, gl = { wid: ch.id, learn: {}, bud: { n: Math.min(80, chunks.length * 5 + 15) } };
    // \ub05d\ub09c \ub369\uc5b4\ub9ac\ub294 \ubc14\ub85c \uc800\uc7a5: \uc2e4\ud328\ud558\uac70\ub098 \ucc3d\uc744 \ub2eb\uc558\ub2e4 \ub2e4\uc2dc \uc5f4\uc5b4\ub3c4 \uadf8 \ub369\uc5b4\ub9ac\ub294 \ub2e4\uc2dc \ubcf4\ub0b4\uc9c0 \uc54a\uc74c (\uc6d0\ubb38\uc774 \ubc14\ub00c\uba74 \ubc84\ub9bc)
    var pk = 'pt:' + ckey(ch.url), ph = chunkHash(chunks), pt = gget(pk, null);
    if (!pt || pt.h !== ph || ch.retrans) pt = { h: ph, p: {}, t: null }; // '\uc774 \ud654 \ub2e4\uc2dc \ubc88\uc5ed'\uc740 \uc0c8\ub85c
    ctl.keep = ctl.keep || {};
    Object.keys(pt.p).forEach(function (i) { if (!ctl.keep[i]) ctl.keep[i] = pt.p[i]; });
    if (pt.t && !ctl.title) title = pt.t;
    // \uc81c\ubaa9 \ubc88\uc5ed: \uc9e7\uc740 \uc9c0\uc2dc\ubb38\uc73c\ub85c \ub530\ub85c (\uccab \ub369\uc5b4\ub9ac\ub97c \ubc1b\uc740 \ub4a4 \ud55c \ubc88). \uc2e4\ud328\ud558\uba74 \uc6d0\ub798 \uc81c\ubaa9
    var titleP = null;
    function getTitle() { return titleP || (titleP = (pt.t || ctl.title) ? Promise.resolve(title) : callApi(ch.title, 0.2, titleSys(cfg(), ch.id, ch.title), null, null, null, gl.bud).then(function (o) {
      var t1 = scrubAll(String(o).split(/\n+/))[0] || ''; t1 = t1.replace(/^\[\uc81c\ubaa9\]\s*/, '').trim();
      return t1 && !badTitle(t1) && t1.length < ch.title.length * 4 + 30 ? t1 : ch.title;
    }, function (e) { if (HARDSTOP.test(e.message || '') && !/^LIMIT:/.test(e.message)) throw e; return ch.title; })); }
    // \ucc98\uc74c \uc4f0\ub294 \ubaa8\ub378(\ub610\ub294 \uc124\uc815)\uc774\uba74 \uccab \ub369\uc5b4\ub9ac\ub9cc \uba3c\uc800 \ubcf4\ub0b4 \ubd04: \ub370\uc774\ud130 \uc815\ucc45\uc5d0 \ub9de\ub294 \uc5c5\uccb4\uac00 \uc5c6\uac70\ub098 \ucd94\ub860\uc744 \ub04c \uc218 \uc5c6\ub294 \ubaa8\ub378\uc77c \ub54c
    // \ub369\uc5b4\ub9ac \ub124 \uac1c\ub97c \ud55c\uaebc\ubc88\uc5d0 \ubcf4\ub0b4 \ubaa8\ub450 \ud5db\ub3cc\uc9c0 \uc54a\uac8c
    var C1 = cfg() || {}, m1 = String(C1.m || '').trim(), gate = (C1.okm || {})[m1 + '|' + ((C1.rlv || {})[m1] || 0)] ? 0 : 1;
    function lim() { var n = ctl.limit == null ? chunks.length : Math.min(chunks.length, ctl.limit); return gate ? Math.min(n, gate) : n; }
    async function worker() {
      while (nextI < lim() && !failed) {
        var i = nextI++;
        if (ctl.cancel) throw new Error('\ucde8\uc18c\ub428');
        var r;
        try { r = ctl.keep && ctl.keep[i] ? { lines: ctl.keep[i], title: title } : splitTitle(await translateLines(chunks[i], 0, temp, say, (function (ci) { return function (txt) { if (!ctl.cancel && ctl.onPartial) ctl.onPartial(ci, txt); }; })(i), gl), title); }
        catch (e) { failed = true; throw e; }
        if (ctl.cancel) throw new Error('\ucde8\uc18c\ub428');
        if (i === 0) { try { r.title = await getTitle(); } catch (e) { failed = true; throw e; } }
        if (!(ctl.keep && ctl.keep[i])) { var fx = await fixHan(r.lines.concat(i === 0 ? [r.title] : []), ch.id, gl); r.lines = fx.slice(0, r.lines.length); if (i === 0) r.title = fx[fx.length - 1]; }
        if (i === 0) title = r.title;
        res[i] = r.lines;
        if (!(ctl.keep && ctl.keep[i] === r.lines)) { pt.p[i] = r.lines; if (i === 0) pt.t = title; try { gset(pk, pt); } catch (e) { } }
        onPart && onPart(i, r.lines, title);
      }
    }
    var W = 4, mk = function () { var a = []; for (var w = 0; w < W; w++) a.push(worker()); return a; };
    if (gate) { while (gate <= chunks.length && ctl.keep[gate - 1]) gate++; await worker(); gate = 0; } // \uba3c\uc800 \ud55c \ub369\uc5b4\ub9ac (\uc800\uc7a5\ud574 \ub454 \ub369\uc5b4\ub9ac\ub294 \uac74\ub108\ub700)
    var workers = mk(); // \ub124 \ub369\uc5b4\ub9ac\uc529 \ub3d9\uc2dc\uc5d0
    for (;;) {
      await Promise.all(workers);
      if (!failed && nextI < lim()) { workers = mk(); continue; } // \ubbf8\ub9ac \ubc88\uc5ed \uc911\uc5d0 \ud654\ub97c \uc5f4\uc5b4 \uc81c\ud55c\uc774 \ud480\ub9b0 \uacbd\uc6b0
      break;
    }
    for (var q = 0; q < chunks.length; q++) if (!res[q]) return { partial: true, title: title }; // \uc55e\ubd80\ubd84\ub9cc \ubbf8\ub9ac \ubc88\uc5ed\ud55c \uc0c1\ud0dc (\uc800\uc7a5 \uc548 \ud568)
    res.forEach(function (ls) { outLines = outLines.concat(ls); parts.push(ls.length); });
    if (!outLines.length) throw new Error('\ubc88\uc5ed \uacb0\uacfc\uac00 \ube44\uc5b4 \uc788\uc5b4\uc694');
    var v = { title: title, lines: outLines, parts: parts };
    cachePut(ch.url, v, ch.id); gdel(pk);
    try { saveNames(ch.id, gl.learn); } catch (e) { } // \uc0c8\ub85c \ub098\uc628 \uc778\ubb3c \uc774\ub984\uc740 \uc774\ub984\ud45c\uc5d0 \ucd94\uac00 (\uc774\ubbf8 \uc788\ub294 \uac74 \uadf8\ub300\ub85c)
    return v;
  }

  // ===================== \uc791\ud488 \uc815\ubcf4 (\uc11c\uc7ac\u00b7\ubaa9\ucc28\uc6a9) =====================
  function workId(u) { return String(u).replace(/[?#].*$/, '').replace(/[^\/]*$/, ''); }
  // \uc791\ud488 \uad6c\ubd84: \u2460 \uc791\ud488 \uc774\ub984 \u2461 \uc791\ud488(\ubaa9\ucc28) \ud398\uc774\uc9c0 \uc8fc\uc18c \u2462 \uc8fc\uc18c\uc758 \ud3f4\ub354 \u2014 \uc0ac\uc774\ud2b8\ub9c8\ub2e4 \uc8fc\uc18c \uad6c\uc870\uac00 \ub2ec\ub77c\uc11c \uc774\ub984\uc744 \uba3c\uc800 \uc500
  var SITENAME = /(\u5c0f[\u8aaa\u8aac\u8bf4]|[\u66f8\u4e66]\u57ce|[\u66f8\u4e66]\u5c4b|[\u66f8\u4e66]\u9662|[\u66f8\u4e66]\u5427|[\u66f8\u4e66]\u5e93|[\u66f8\u4e66]\u5eab|[\u66f8\u4e66]\u9601|[\u66f8\u4e66]\u95a3|\u95b1\u8b80|\u9605\u8bfb|\u6587\u5b78|\u6587\u5b66|\u4e2d\u6587)(\u7db2|\u7f51|\u7ad9|\u57ce)?$|(\u7db2|\u7f51|\u7ad9)$|^(oop|www)\b/i;
  // \ud569\uce5c \uc791\ud488: \uc608\uc804 \uc791\ud488 \ud0a4\ub85c \ub4e4\uc5b4\uc624\uba74 \ud569\uce5c \ucabd \ud0a4\ub85c (walias: {\uc608\uc804 \ud0a4: \uc0c8 \ud0a4})
  function aliasOf(k) { var A = gget('walias', {}) || {}, n = 0; while (A[k] && n++ < 10) k = A[k]; return k; }
  function workKey(url, book, toc) { return aliasOf(workKey0(url, book, toc)); }
  function workKey0(url, book, toc) {
    var host = String(url).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/.*$/, '');
    if (book && !SITENAME.test(book)) return host + '|b:' + book.replace(/\s+/g, '');
    if (toc) return host + '|t:' + ckey(toc).replace(/^https?:\/\/[^\/]+/, '');
    return host + '|d:' + workId(url).replace(/^https?:\/\/[^\/]+/, '');
  }
  var TOCRX = /\u76ee[\u9304\u5f55\u6b21]|\u7ae0[\u7bc0\u8282]\u5217\u8868|\u8fd4\u56de[\u66f8\u4e66]?[\u9801\u9875\u76ee]|[\u66f8\u4e66][\u9801\u9875]|\u5168\u90e8\u7ae0[\u7bc0\u8282]|\ubaa9\ucc28|\ubaa9\ub85d|^\s*(table\s+of\s+contents|contents|index|toc|chapters?(\s+list)?|all\s+chapters|novel\s+(info|home|page)|back\s+to\s+(novel|book|index))\s*$/i;
  function bookOf(doc, chTitle, pageUrl) {
    var m = doc.querySelector('meta[property="og:novel:book_name"],meta[name="og:novel:book_name"]');
    if (m && m.content) return m.content.trim();
    var b = doc.querySelector('.bookname a,.book-name,.bookName,#bookname,.crumbs a:nth-last-of-type(1)');
    if (b && b.textContent.trim().length > 1 && b.textContent.trim().length < 40) return b.textContent.trim();
    var bk = ((doc.title || '') + ' ' + chTitle).match(/\u300a([^\u300b]{1,40})\u300b/);
    if (bk) return bk[1].trim();
    // '\u4e66\u540d_\u4f5c\u8005\u3010\u5b8c\u7ed3+\u756a\u5916\u3011(2)'\ucc98\ub7fc \ud55c \uc791\ud488\uc744 \ucabd \ubc88\ud638\ub85c \uc774\uc5b4 \uc62c\ub9ac\ub294 \uc0ac\uc774\ud2b8(52\u4e66\u5e93 \ub4f1): \ubc11\uc904 \uc55e\uc774 \uc791\ud488 \uc774\ub984
    var sk = String(chTitle || '').match(/^\s*([^_\u3010]{1,40}?)_([^_\u3010(\uff08]{1,16})\u3010[^\u3011]*\u3011\s*(?:[(\uff08]\d+[)\uff09])?\s*$/);
    if (sk) return sk[1].trim();
    // \ube75\ubd80\uc2a4\ub7ec\uae30 \uacbd\ub85c\uc5d0\uc11c \ud654 \uc8fc\uc18c \ubc14\ub85c \uc717\ub2e8\uacc4(\uc791\ud488 \ud398\uc774\uc9c0)\ub85c \uac00\ub294 \ub9c1\ud06c\uc758 \uae00\uc790 (\uc6cc\ub4dc\ud504\ub808\uc2a4 \uc18c\uc124 \uc0ac\uc774\ud2b8 \ub4f1)
    try {
      var url0 = pageUrl || (doc.URL && doc.URL !== 'about:blank' ? doc.URL : location.href), up = String(url0).replace(/[?#].*$/, '').replace(/\/$/, '').replace(/[^\/]*$/, '');
      if (up.split('/').length > 4) {
        var sib = up.replace(/\/$/, '') + '.html'; // /books/64656/123.html\uc758 \uc791\ud488 \ud398\uc774\uc9c0\uac00 /books/64656.html\uc778 \uc0ac\uc774\ud2b8(\u534a\u590f\u5c0f\u8aaa \ub4f1)
        var bc = [].filter.call(doc.querySelectorAll('.c-breadcrumb a, .breadcrumb a, nav a, a'), function (a) { var h = a.getAttribute('href'); try { var x = new URL(h, url0).href.replace(/[?#].*$/, ''); return x.replace(/\/?$/, '/') === up || x === sib; } catch (e) { return false; } })
          .map(function (a) { return a.textContent.replace(/\s+/g, ' ').trim(); }).filter(function (t) { return t.length > 2 && t.length < 160 && !TOCRX.test(t) && !/^(home|novel|novels|back)$/i.test(t); });
        if (bc.length) return bc.sort(function (a, b) { return b.length - a.length; })[0];
      }
    } catch (e) { }
    var ct = String(chTitle || '').trim(), dt = String(doc.title || '');
    if (ct.length > 1 && dt.indexOf(ct) > 1) { var pre = dt.slice(0, dt.indexOf(ct)).replace(/[\s_\-|\u2013\u2014,\uff0c:\uff1a]+$/, '').trim(); if (pre.length > 1 && pre.length < 60 && !SITENAME.test(pre) && !/\u7b2c.{1,8}[\u7ae0\u56de\u8282\u7bc0]/.test(pre)) return pre; }
    var parts = (doc.title || '').split(/\s*[_\-|\u2013\u2014,\uff0c]\s*/).map(function (x) { return x.trim(); })
      .filter(function (x) { return x.length > 1 && x.length < (latLen(x) > x.length / 2 ? 160 : 40) && x !== chTitle && chTitle.indexOf(x) < 0 && !/\u7b2c.+[\u7ae0\u56de\u8282\u7bc0]|\u5c0f[\u8aaa\u8aac\u8bf4]|[\u66f8\u4e66]\u57ce|[\u66f8\u4e66][\u5e93\u5eab]|\u7db2|\u7f51|\u5728[\u7dda\u7ebf]|\u95b1\u8b80|\u9605\u8bfb|\u4e2d\u6587|oop|\b(chapter|ch\.?\s*\d|episode|novel ?updates|light ?novels?|read ?online)\b/i.test(x); });
    return parts[0] || '';
  }
  function tocOf(doc, url, cands) {
    var L = learned()[hostOf(url) + ':toc'];
    for (var i = 0; i < cands.length; i++) if (L && cands[i].t === L) return cands[i].u;
    for (i = 0; i < cands.length; i++) if (cands[i].t.length <= 20 && TOCRX.test(cands[i].t)) return cands[i].u;
    // \uc791\ud488 \uc18c\uac1c\u00b7\ubaa9\ub85d \ud398\uc774\uc9c0\ucc98\ub7fc \ubcf4\uc774\ub294 \ub9c1\ud06c (\uc608: /book/123, /info/123, \u8fd4\u56de)
    var up = String(url).replace(/[?#].*$/, '').replace(/\/$/, '').replace(/[^\/]*$/, ''), sib = up.replace(/\/$/, '') + '.html';
    function inDir(u) { var x = u.replace(/[?#].*$/, ''); return x.indexOf(up) === 0 && x.length > up.length && x.slice(up.length).indexOf('/') < 0; } // \uac19\uc740 \ud3f4\ub354\uc758 \ub2e4\ub978 \ud654 (\ub2e4\uc74c \ud654 \ub9c1\ud06c \ub4f1)
    var CHT = /^\s*\u7b2c.{1,8}[\u7ae0\u56de\u8282\u7bc0\u8a71\u8bdd]|^\s*(chapter|ch\.?|episode|ep\.?)\s*\d/i;
    for (i = 0; i < cands.length; i++) if (cands[i].t.length <= 12 && !CHT.test(cands[i].t) && !inDir(cands[i].u) && /\/(book|books|info|novel|catalog|mulu|list|index)[\/_\-]?\d*/i.test(cands[i].u) && /\u8fd4\u56de|[\u66f8\u4e66]|\u76ee|\ubaa9|book/i.test(cands[i].t + cands[i].u)) return cands[i].u;
    // \ud654 \uc8fc\uc18c \ubc14\ub85c \uc704 \ud3f4\ub354(\uc608: /novel/\uc791\ud488/chapter-3/ \u2192 /novel/\uc791\ud488/)\ub098 \uac19\uc740 \uc774\ub984\uc758 \ud398\uc774\uc9c0(/books/64656/123.html \u2192 /books/64656.html)\ub85c \uac00\ub294 \ub9c1\ud06c (\ube75\ubd80\uc2a4\ub7ec\uae30 \uacbd\ub85c \ub4f1)
    if (up.split('/').length > 4) for (i = 0; i < cands.length; i++) { var cu = cands[i].u.replace(/[?#].*$/, ''); if (cu.replace(/\/?$/, '/') === up || cu === sib) return cands[i].u; }
    return null;
  }
  function chapterFull(doc, url) {
    var ch = chapterOf(doc, url);
    var cands = linkCands(doc, url);
    ch.book = bookOf(doc, ch.title, url);
    var stripped = ch.title.replace(/^\s*\u300a[^\u300b]+\u300b\s*/, '').trim(); if (stripped) ch.title = stripped; // \ud654 \uc81c\ubaa9 \uc55e\uc758 \u300a\uc791\ud488\uba85\u300b \uc81c\uac70
    ch.toc = tocOf(doc, url, cands); ch.id = workKey(url, ch.book, ch.toc);
    return ch;
  }

  // ===================== \ubcf4\uae30 \uc124\uc815 =====================
  // \ud14c\ub9c8: \ub0ae(\ubc1d\uc740) / \ubc24(\uc5b4\ub450\uc6b4). VS Code \ub4f1\uc5d0\uc11c \uc778\uae30 \uc788\ub294 \uc0c9 \uc870\ud569\uc744 \uc18c\uc124 \uc77d\uae30\uc5d0 \ub9de\uac8c \uae00\uc528 \ubc1d\uae30\ub97c \ub0ae\ucdb0 \ub2e4\ub4ec\uc74c
  var THEMES = {
    light: { n: '\ubc1d\uac8c', bg: '#fbfbfa', fg: '#1f2023', mut: '#8b8d93', card: '#ffffff', bd: '#e6e6e3', ac: '#3b6fe0' },
    paper: { n: '\uc885\uc774', bg: '#f5efe2', fg: '#3d342a', mut: '#9a8d78', card: '#fbf7ee', bd: '#e2d8c3', ac: '#a35a2c', hh: 205 },
    green: { n: '\uc5f0\ub450', bg: '#e6eedb', fg: '#26301f', mut: '#7c8a6c', card: '#eff5e7', bd: '#ccd9ba', ac: '#3b7a3a', hh: 265 },
    sepia: { n: '\uc138\ud53c\uc544', bg: '#f1e7d0', fg: '#4a3b2a', mut: '#9c8a6e', card: '#f7efdc', bd: '#e0d2b4', ac: '#8a5a2b', hh: 205 },
    solar: { n: '\uc194\ub77c\ub77c\uc774\uc988\ub4dc', bg: '#fdf6e3', fg: '#586e75', mut: '#93a1a1', card: '#fffbef', bd: '#eee8d5', ac: '#268bd2' },
    github: { n: '\uae43\ud5c8\ube0c', bg: '#ffffff', fg: '#24292f', mut: '#6e7781', card: '#f6f8fa', bd: '#d0d7de', ac: '#0969da' },
    latte: { n: '\ub77c\ud14c', bg: '#eff1f5', fg: '#4c4f69', mut: '#8c8fa1', card: '#e6e9ef', bd: '#ccd0da', ac: '#8839ef' },
    dawn: { n: '\ub85c\uc81c \uc0c8\ubcbd', bg: '#faf4ed', fg: '#575279', mut: '#9893a5', card: '#fffaf3', bd: '#f2e9e1', ac: '#b4637a' },
    dark: { n: '\uc5b4\ub461\uac8c', bg: '#18191b', fg: '#b4b2ac', mut: '#7f7e79', card: '#212225', bd: '#303236', ac: '#86a2d0', dark: 1 }, // \uae00\uc528\ub97c \ub0ae\ucdb0 \ub208\ubd80\uc2ec \uc904\uc784 (\ub300\ube44 \uc57d 8:1)
    gray: { n: '\ud68c\uc0c9', bg: '#2f3237', fg: '#c4c5c8', mut: '#8f939a', card: '#383c42', bd: '#474b53', ac: '#94aede', dark: 1 },
    black: { n: '\ube14\ub799', bg: '#0b0b0b', fg: '#a3a29e', mut: '#6c6b68', card: '#151516', bd: '#242426', ac: '#7591c2', dark: 1 },
    nord: { n: '\ub178\ub4dc', bg: '#2e3440', fg: '#c8ced9', mut: '#7f899b', card: '#3b4252', bd: '#434c5e', ac: '#88c0d0', dark: 1 },
    tokyo: { n: '\ub3c4\ucfc4 \ub098\uc774\ud2b8', bg: '#1a1b26', fg: '#a9b1d6', mut: '#606a96', card: '#24283b', bd: '#2f334d', ac: '#7aa2f7', dark: 1 },
    gruv: { n: '\uadf8\ub8e8\ube0c\ubc15\uc2a4', bg: '#282828', fg: '#d5c4a1', mut: '#928374', card: '#32302f', bd: '#3c3836', ac: '#fabd2f', dark: 1 },
    onedark: { n: '\uc6d0 \ub2e4\ud06c', bg: '#282c34', fg: '#abb2bf', mut: '#6b7280', card: '#2c313a', bd: '#3e4451', ac: '#61afef', dark: 1 },
    mocha: { n: '\ubaa8\uce74', bg: '#1e1e2e', fg: '#bac2de', mut: '#7a7f99', card: '#262637', bd: '#313244', ac: '#cba6f7', dark: 1 },
    rose: { n: '\ub85c\uc81c \ud30c\uc778', bg: '#191724', fg: '#c9c6e0', mut: '#76728f', card: '#1f1d2e', bd: '#26233a', ac: '#ebbcba', dark: 1 },
    dracula: { n: '\ub4dc\ub77c\ud058\ub77c', bg: '#282a36', fg: '#d6d5e0', mut: '#7180b0', card: '#303241', bd: '#3c3f51', ac: '#bd93f9', dark: 1 },
    solard: { n: '\uc194\ub77c\ub77c\uc774\uc988\ub4dc \ub2e4\ud06c', bg: '#002b36', fg: '#93a1a1', mut: '#5f7a80', card: '#073642', bd: '#0d4552', ac: '#2aa198', dark: 1 }
  };
  // \ud14c\ub9c8 \uace0\ub974\uae30: mode d(\ub0ae) / n(\ubc24) / a(\uc790\ub3d9: \ud3f0 \ub2e4\ud06c\ubaa8\ub4dc \ub530\ub77c), \ub0ae\u00b7\ubc24 \ud14c\ub9c8\ub97c \ub530\ub85c \uae30\uc5b5
  function sysDark() { try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } }
  function themeKey() {
    if (tmpTheme && THEMES[tmpTheme]) return tmpTheme;
    var m = prefs.mode || 'a', dk = m === 'n' || (m === 'a' && sysDark());
    var k = dk ? prefs.nightT : prefs.dayT;
    return THEMES[k] && !!THEMES[k].dark === dk ? k : dk ? 'dark' : 'light';
  }
  var tmpTheme = null, themeSnap = null;
  // \uae00\uaf34: \uace0\ub515(go) \u00b7 \uba85\uc870(my) \u00b7 \uc190\uae00\uc528(hd) \u00b7 \uac1c\uc131(ds). \uc6f9 \uae00\uaf34\uc740 \uace0\ub978 \uac83\ub9cc \ubd88\ub7ec\uc634
  var FONTS = {
    pretendard: { n: '\ud504\ub9ac\ud150\ub2e4\ub4dc', c: 'go', f: '"Pretendard Variable",Pretendard,sans-serif', css: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css' },
    notosans: { n: '\ubcf8\uace0\ub515', c: 'go', f: '"Noto Sans KR",sans-serif', g: 'Noto+Sans+KR:wght@400;500;700' },
    nanumgothic: { n: '\ub098\ub214\uace0\ub515', c: 'go', f: '"Nanum Gothic",sans-serif', g: 'Nanum+Gothic:wght@400;700' },
    nanumbarun: { n: '\ub098\ub214\ubc14\ub978\uace0\ub515', c: 'go', f: '"Nanum Barun Gothic",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumBarunGothic/NanumBarunGothic.css' },
    nanumsqneo: { n: '\ub098\ub214\uc2a4\ud018\uc5b4 \ub124\uc624', c: 'go', f: '"Nanum Square Neo",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumSquareNeo/NanumSquareNeo.css' },
    nanumsq: { n: '\ub098\ub214\uc2a4\ud018\uc5b4', c: 'go', f: '"Nanum Square",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumSquare/NanumSquare.css' },
    spoqa: { n: '\uc2a4\ud3ec\uce74 \ud55c \uc0b0\uc2a4', c: 'go', f: '"Spoqa Han Sans Neo",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SpoqaHanSansNeo/SpoqaHanSansNeo.css' },
    suit: { n: 'SUIT', c: 'go', f: '"SUIT",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SUIT/SUIT.css' },
    scdream: { n: '\uc5d0\uc2a4\ucf54\uc5b4 \ub4dc\ub9bc', c: 'go', f: '"S-Core Dream",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/S-CoreDream/S-CoreDream.css' },
    ibmplex: { n: 'IBM \ud50c\ub809\uc2a4 \uc0b0\uc2a4', c: 'go', f: '"IBM Plex Sans KR",sans-serif', g: 'IBM+Plex+Sans+KR:wght@400;600' },
    gothica1: { n: '\uace0\ub515 A1', c: 'go', f: '"Gothic A1",sans-serif', g: 'Gothic+A1:wght@400;600' },
    kopubdotum: { n: 'KoPub \ub3cb\uc6c0', c: 'go', f: '"KoPub Dotum",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/KoPubDotum/KoPubDotum.css' },
    seoulnamsan: { n: '\uc11c\uc6b8\ub0a8\uc0b0', c: 'go', f: '"Seoul Namsan",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SeoulNamsan/SeoulNamsan.css' },
    lineseed: { n: 'LINE Seed', c: 'go', f: '"LINE Seed KR",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/LINESeedKR/LINESeedKR.css' },
    nexon: { n: '\ub125\uc2a8 Lv1 \uace0\ub515', c: 'go', f: '"NEXON Lv1 Gothic",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NEXONLv1Gothic/NEXONLv1Gothic.css' },
    gmarket: { n: 'G\ub9c8\ucf13 \uc0b0\uc2a4', c: 'go', f: '"Gmarket Sans",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/GmarketSans/GmarketSans.css' },
    freesent: { n: '\ud504\ub9ac\uc820\ud14c\uc774\uc158', c: 'go', f: '"Freesentation",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/Freesentation/Freesentation.css' },
    paperlogy: { n: '\ud398\uc774\ud37c\ub85c\uc9c0', c: 'go', f: '"Paperlogy",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/Paperlogy/Paperlogy.css' },
    bookkgothic: { n: '\ubd80\ud06c\ud06c \uace0\ub515', c: 'go', f: '"Bookk Gothic",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/BookkGothic/BookkGothic.css' },
    elice: { n: '\uc5d8\ub9ac\uc2a4 \ub514\uc9c0\ud138\ubc30\uc6c0', c: 'go', f: '"Elice Digital Baeum",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/EliceDigitalBaeum/EliceDigitalBaeum.css' },
    gowundodum: { n: '\uace0\uc6b4\ub3cb\uc6c0', c: 'go', f: '"Gowun Dodum",sans-serif', g: 'Gowun+Dodum' },
    sys: { n: '\uc2dc\uc2a4\ud15c \uae00\uaf34', c: 'go', f: '-apple-system,system-ui,sans-serif' },
    ridibatang: { n: '\ub9ac\ub514\ubc14\ud0d5', c: 'my', f: '"RIDI Batang",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/RIDIBatang/RIDIBatang.css' },
    maruburi: { n: '\ub9c8\ub8e8\ubd80\ub9ac', c: 'my', f: '"Maru Buri",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/MaruBuri/MaruBuri.css' },
    notoserif: { n: '\ubcf8\uba85\uc870', c: 'my', f: '"Noto Serif KR",serif', g: 'Noto+Serif+KR:wght@400;700' },
    nanummyeongjo: { n: '\ub098\ub214\uba85\uc870', c: 'my', f: '"Nanum Myeongjo",serif', g: 'Nanum+Myeongjo:wght@400;700' },
    gowunbatang: { n: '\uace0\uc6b4\ubc14\ud0d5', c: 'my', f: '"Gowun Batang",serif', g: 'Gowun+Batang:wght@400;700' },
    kopubbatang: { n: 'KoPub \ubc14\ud0d5', c: 'my', f: '"KoPub Batang",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/KoPubBatang/KoPubBatang.css' },
    hahmlet: { n: '\ud568\ub81b', c: 'my', f: '"Hahmlet",serif', g: 'Hahmlet:wght@400;600' },
    songmyung: { n: '\uc1a1\uba85', c: 'my', f: '"Song Myung",serif', g: 'Song+Myung' },
    jejumyeongjo: { n: '\uc81c\uc8fc\uba85\uc870', c: 'my', f: '"Jeju Myeongjo",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/JejuMyeongjo/JejuMyeongjo.css' },
    seoulhangang: { n: '\uc11c\uc6b8\ud55c\uac15', c: 'my', f: '"Seoul Hangang",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/SeoulHangang/SeoulHangang.css' },
    chosun: { n: '\uc870\uc120100\ub144\uccb4', c: 'my', f: '"Chosun Centennial",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/ChosunCentennial/ChosunCentennial.css' },
    bookkmyungjo: { n: '\ubd80\ud06c\ud06c \uba85\uc870', c: 'my', f: '"Bookk Myungjo",serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/BookkMyungjo/BookkMyungjo.css' },
    nanumpen: { n: '\ub098\ub214\uc190\uae00\uc528 \ud39c', c: 'hd', f: '"Nanum Pen Script",sans-serif', g: 'Nanum+Pen+Script' },
    nanumbarunpen: { n: '\ub098\ub214\ubc14\ub978\ud39c', c: 'hd', f: '"Nanum Barunpen",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/NanumBarunpen/NanumBarunpen.css' },
    gaegu: { n: '\uac1c\uad6c', c: 'hd', f: '"Gaegu",sans-serif', g: 'Gaegu:wght@400;700' },
    himelody: { n: '\ud558\uc774\uba5c\ub85c\ub514', c: 'hd', f: '"Hi Melody",sans-serif', g: 'Hi+Melody' },
    poorstory: { n: '\ud478\uc5b4 \uc2a4\ud1a0\ub9ac', c: 'hd', f: '"Poor Story",sans-serif', g: 'Poor+Story' },
    gamja: { n: '\uac10\uc790\uaf43', c: 'hd', f: '"Gamja Flower",sans-serif', g: 'Gamja+Flower' },
    kccchassam: { n: 'KCC \ucc28\uc324', c: 'hd', f: '"KCC Chassam",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/KCCChassam/KCCChassam.css' },
    singleday: { n: '\uc2f1\uae00\ub370\uc774', c: 'hd', f: '"Single Day",sans-serif', g: 'Single+Day' },
    jua: { n: '\uc8fc\uc544', c: 'ds', f: '"Jua",sans-serif', g: 'Jua' },
    dohyeon: { n: '\ub3c4\ud604', c: 'ds', f: '"Do Hyeon",sans-serif', g: 'Do+Hyeon' },
    sunflower: { n: '\ud574\ubc14\ub77c\uae30', c: 'ds', f: '"Sunflower",sans-serif', g: 'Sunflower:wght@300;500' },
    dongle: { n: '\ub3d9\uae00', c: 'ds', f: '"Dongle",sans-serif', g: 'Dongle' },
    stylish: { n: '\uc2a4\ud0c0\uc77c\ub9ac\uc2dc', c: 'ds', f: '"Stylish",sans-serif', g: 'Stylish' },
    orbit: { n: '\uc624\ub974\ube57', c: 'ds', f: '"Orbit",sans-serif', g: 'Orbit' },
    yeonsung: { n: '\uc5f0\uc131', c: 'ds', f: '"Yeon Sung",sans-serif', g: 'Yeon+Sung' },
    cafe24: { n: '\uce74\ud39824 \uc368\ub77c\uc6b4\ub4dc', c: 'ds', f: '"Cafe24 Ssurround",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/Cafe24Ssurround/Cafe24Ssurround.css' },
    tmoney: { n: '\ud2f0\uba38\ub2c8 \ub465\uadfc\ubc14\ub78c', c: 'ds', f: '"Tmoney Round Wind",sans-serif', css: 'https://cdn.jsdelivr.net/gh/fonts-archive/TmoneyRoundWind/TmoneyRoundWind.css' }
  };
  var FCAT = [['go', '\uace0\ub515'], ['my', '\uba85\uc870'], ['hd', '\uc190\uae00\uc528'], ['ds', '\uac1c\uc131']];
  var STEPS = [
    ['fs', '\uae00\uc790 \ud06c\uae30', 1, 12, 32, function (v) { return v + 'px'; }],
    ['lh', '\uc904 \uac04\uaca9', 0.05, 1.3, 2.6, function (v) { return v.toFixed(2); }],
    ['ps', '\ubb38\ub2e8 \uac04\uaca9', 0.1, 0, 2.4, function (v) { return v.toFixed(1); }],
    ['pad', '\uc88c\uc6b0 \uc5ec\ubc31', 2, 8, 60, function (v) { return v + 'px'; }],
    ['mw', '\ubcf8\ubb38 \ud3ed', 20, 400, 1000, function (v) { return v + 'px'; }],
    ['hla', '\ud615\uad11\ud39c \uc9c4\ud558\uae30', 10, 20, 100, function (v) { return v + '%'; }]
  ];
  var PK = 'nvtrPrefs';
  var DEF = { theme: 'auto', mode: '', dayT: 'light', nightT: 'dark', pins: [], font: 'pretendard', fontCustom: '', just: 1, dlg: 0, hla: 50, cardD: 'paper', fs: 18, lh: 1.8, ps: 0.9, mw: 680, pad: 24, ind: 0, auto: 1, pre: 1, ts: 0, v: 2, ttsRate: 1, ttsVoice: '', ttsAuto: 1, ttsWake: 0, ttsSleepC: 240 };
  function fill(p) {
    p = p || {}; Object.keys(DEF).forEach(function (k) { if (p[k] == null) p[k] = DEF[k]; });
    if (!p.mode) { // \uc608\uc804 \uc124\uc815(\ud14c\ub9c8 \ud558\ub098)\uc744 \ub0ae/\ubc24 \ubc29\uc2dd\uc73c\ub85c \uc62e\uae40
      var o = p.theme, T = THEMES[o];
      if (!T) p.mode = 'a'; else if (T.dark) { p.mode = 'n'; p.nightT = o; } else { p.mode = 'd'; p.dayT = o; }
    }
    if (!Array.isArray(p.pins)) p.pins = [];
    return p;
  }
  var prefs = gget(PK, {}) || {};
  if (!prefs.v) { if (!prefs.font || prefs.font === 'sys') prefs.font = 'pretendard'; prefs.v = 2; } // \uace0\ub515(\ud504\ub9ac\ud150\ub2e4\ub4dc)\uc744 \uc0c8 \uae30\ubcf8\uc73c\ub85c
  prefs = fill(JSON.parse(JSON.stringify(prefs)));
  // \ud0ed \uc5ec\ub7ec \uac1c: \uc800\uc7a5\ud560 \ub54c \uc774 \ud0ed\uc5d0\uc11c \ubc14\uafbc \ud56d\ubaa9\ub9cc \ub36e\uc5b4\uc500 (\uc608\uc804\uc5d4 \uc61b \uc124\uc815\uc744 \ud1b5\uc9f8\ub85c \uc800\uc7a5\ud574\uc11c, \ub2e4\ub978 \ud0ed\uc5d0\uc11c \ub048 '\ubbf8\ub9ac \ubc88\uc5ed'\uc774 \ub2e4\uc2dc \ucf1c\uc9c0\uace4 \ud588\uc74c)
  // prefsBase = \uc774 \ud0ed\uc774 \ub9c8\uc9c0\ub9c9\uc73c\ub85c \uc77d\uac70\ub098 \uc800\uc7a5\ud55c \uac12. \uc774\uac83\uacfc \ub2e4\ub978 \ud56d\ubaa9\uc774 \uc774 \ud0ed\uc5d0\uc11c \ubc14\uafbc \uac83
  function pclone(o) { return JSON.parse(JSON.stringify(o)); }
  var prefsBase = pclone(prefs);
  function psame(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function savePrefs() {
    var S = fill(pclone(gget(PK, null) || prefsBase));
    Object.keys(prefs).forEach(function (k) { if (k !== 'ts' && !psame(prefs[k], prefsBase[k])) S[k] = pclone(prefs[k]); });
    S.ts = Date.now(); gset(PK, S);
    syncPrefsFrom(S);
  }
  // \ub2e4\ub978 \ud0ed\uc5d0\uc11c \uc800\uc7a5\ud55c \uc124\uc815 \ubc1b\uae30. \ubc14\ub010 \uac8c \uc788\uc73c\uba74 true
  function syncPrefs() { var S = gget(PK, null); return S ? syncPrefsFrom(fill(pclone(S))) : false; }
  function syncPrefsFrom(S) {
    var ch = false;
    Object.keys(S).forEach(function (k) { if (!psame(prefs[k], S[k])) { prefs[k] = pclone(S[k]); ch = true; } });
    prefsBase = pclone(S); return ch;
  }
  var loadedFonts = {};
  // \uc9c1\uc811 \uc785\ub825\ud55c \uae00\uaf34: \uc774\ub984(\uad6c\uae00 \ud3f0\ud2b8 \uc774\ub984\uc774\uba74 \ubd88\ub7ec\uc634) \ub610\ub294 \uae00\uaf34 \ud30c\uc77c \uc8fc\uc18c(.woff2 \ub4f1)
  function customFont() {
    var v = String(prefs.fontCustom || '').trim(); if (!v) return null;
    if (/^https?:\/\//i.test(v)) {
      if (/\.css(\?|$)/i.test(v)) return { f: 'NvCustom,sans-serif', css: v, url: 1 };
      return { f: '"NvCustom",sans-serif', face: v };
    }
    return { f: '"' + v.replace(/"/g, '') + '",sans-serif', g: v.replace(/\s+/g, '+') };
  }
  function loadCustom() {
    var C = customFont(); if (!C || loadedFonts['c:' + prefs.fontCustom]) return; loadedFonts['c:' + prefs.fontCustom] = 1;
    if (C.face) { var st = document.createElement('style'); st.textContent = '@font-face{font-family:"NvCustom";src:url("' + C.face.replace(/"/g, '') + '");font-display:swap}'; document.head.appendChild(st); return; }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = C.css || ('https://fonts.googleapis.com/css2?family=' + C.g + '&display=swap'); document.head.appendChild(l);
  }
  function loadFont(key) {
    if (key === 'custom') { loadCustom(); return; }
    var F = FONTS[key]; if (!F || loadedFonts[key] || (!F.g && !F.css)) return; loadedFonts[key] = 1;
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = F.css || ('https://fonts.googleapis.com/css2?family=' + F.g + '&display=swap');
    document.head.appendChild(l);
  }

  var LIB_MSG = '';
  if (ON_SETTINGS) { renderSettings(); return; }
  if (MODE === 'button') { addLauncher(); return; }

  // ===================== \uccab \ud654 =====================
  var first = null;
  if (LIB_ONLY) { } // \uc11c\uc7ac\ub9cc: \uc774 \ud398\uc774\uc9c0\ub294 \uc77d\uc9c0 \uc54a\uc74c
  else if (VIA_HASH) { // \uc6d0\ubcf8 \ud398\uc774\uc9c0\ub97c \uc9c1\uc811 \uc5f0 \uacbd\uc6b0: \ubcf8\ubb38\uc744 \uc2a4\ud06c\ub9bd\ud2b8\ub85c \ub2a6\uac8c \uadf8\ub9ac\ub294 \uc0ac\uc774\ud2b8\ub97c \uc704\ud574 \uc7a0\uc2dc \uae30\ub2e4\ub9bc
    var w0 = Date.now(), wH = -1, wT = Date.now();
    while (Date.now() - w0 < 8000) {
      var bh = 0; try { var bb = findBody(document); bh = bb ? hanLen(lines(bb).join('')) : 0; } catch (e) { }
      if (bh !== wH) { wH = bh; wT = Date.now(); } // \uad11\uace0 \ubb38\uad6c\ub294 \ube7c\uace0, \ubcf8\ubb38 \uae00\uc790\uac00 \ub354 \ub298\uc9c0 \uc54a\uc744 \ub54c\uae4c\uc9c0
      if (bh > 150 || (bh > 40 && Date.now() - wT > 1200) || (Date.now() - w0 > 2500 && bh >= 4 && Date.now() - wT > 1500)) break;
      await new Promise(function (ok) { setTimeout(ok, 400); });
    }
  }
  if (!LIB_ONLY) try {
    first = chapterFull(document, location.href);
    if (!VIA_HASH && hanLen(first.lines.join('')) < 200) throw new Error('not novel');
    if (first.pageImg) { // \uadf8\ub9bc '\ub2e4\uc74c \ud398\uc774\uc9c0' \ubc84\ud2bc\uc5d0 \ud398\uc774\uc9c0 \uc2a4\ud06c\ub9bd\ud2b8\uac00 \uc9c4\uc9dc \uc8fc\uc18c\ub97c \ub123\uc744 \ub54c\uae4c\uc9c0 \uc7a0\uae50 (\uc544\ub798\uc5d0\uc11c \uc0ac\uc774\ud2b8 \ud0c0\uc774\uba38\ub97c \ub2e4 \uba48\ucd94\uae30 \uc804\uc5d0)
      for (var wi = 0, h0 = first.next; wi < 5; wi++) {
        await new Promise(function (ok) { setTimeout(ok, 400); });
        try { var f2 = chapterFull(document, location.href); if (f2.next !== h0) { first = f2; break; } } catch (e) { }
      }
    }
  } catch (e) {
    if (VIA_HASH) { first = null; LIB_MSG = '\uc774 \ud398\uc774\uc9c0\uc5d0\uc11c \uc18c\uc124 \ubcf8\ubb38\uc744 \ucc3e\uc9c0 \ubabb\ud574\uc11c \uc11c\uc7ac\ub97c \uc5f4\uc5c8\uc5b4\uc694'; } // \ubcf8\ubb38\uc774 \uc5c6\ub294 \ud398\uc774\uc9c0: \ubc88\uc5ed\ud574 \ub454 \uae00\uc740 \ubcfc \uc218 \uc788\uac8c \uc11c\uc7ac\ub85c
    else { addLauncher(); return; } // \ubc88\uc5ed \ud0ed\uc5d0\uc11c \uc18c\uc124\uc774 \uc544\ub2cc \ud398\uc774\uc9c0\ub85c \uc774\ub3d9\ud55c \uacbd\uc6b0: \ud3c9\uc18c\ucc98\ub7fc
  }

  // ---- \uc0ac\uc774\ud2b8 \uc815\ub9ac: \uad11\uace0 \ud0c0\uc774\uba38\u00b7\ud31d\uc5c5\u00b7\uc2a4\ud0c0\uc77c \uc81c\uac70 ----
  try { var mx = PW.setTimeout(function () { }, 0); for (var ti = 0; ti <= mx + 50; ti++) { PW.clearTimeout(ti); PW.clearInterval(ti); } } catch (e) { }
  try { if (typeof exportFunction === 'function') exportFunction(function () { return null; }, PW, { defineAs: 'open' }); } catch (e) { }
  [].slice.call(document.querySelectorAll('link[rel~="stylesheet"],style,iframe')).forEach(function (x) { x.remove(); });
  document.head.insertAdjacentHTML('beforeend', '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">');
  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:none';
  document.documentElement.style.cssText = 'overflow:hidden';
  document.title = '\ubc88\uc5ed \uc911\u2026';

  var I = {
    lib: '<svg viewBox="0 0 24 24"><path d="M4 19V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v14M9 19V7h4v12M14 19l2.5-13.5 3.9.7L18 20"/><path d="M3 20h18"/></svg>',
    ear: '<svg viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h2.5a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM20 14h-2.5a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1H19a1 1 0 0 0 1-1z"/><path d="M5.5 19.5c0 1.4 1.6 2 4 2h1.5"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13M16 5.5v13" stroke-width="3"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    fullx: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
    toc: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    aa: '<svg viewBox="0 0 24 24"><path d="M3 18l5-12 5 12M4.7 14h6.6M15 18v-5.5a2.5 2.5 0 0 1 5 0V18M15 15h5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M4 11a8 8 0 1 1 2.3 5.7M4 4v7h7"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
    img: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8.5 8"/></svg>'
  };

  var css = [
    '.app{position:fixed;inset:0;font-family:var(--font);background:var(--bg);color:var(--fg);-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%;transition:background .3s,color .3s}',
    '*{box-sizing:border-box;margin:0;padding:0;font:inherit;color:inherit}',
    'button{background:none;border:0;cursor:pointer;-webkit-user-select:none;user-select:none;touch-action:manipulation;font-family:var(--ui)}',
    'svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.sc{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    '.wrap{position:relative;max-width:var(--mw);margin:0 auto;overflow-wrap:anywhere;padding:calc(56px + env(safe-area-inset-top)) var(--pad) 0}',
    // \uc81c\ubaa9 \uc704\uacc4: \uc791\uc740 \ud654 \ubc88\ud638 + \ud070 \uc81c\ubaa9
    'section{padding-top:8px}',
    '.chl{font-family:var(--ui);font-size:13px;font-weight:600;color:var(--ac);letter-spacing:.04em;margin-bottom:10px}',
    '.cht{font-size:calc(var(--fs) * 1.4);font-weight:700;line-height:1.35;letter-spacing:-.03em;margin-bottom:34px;word-break:keep-all}',
    '.meta{font-family:var(--ui);font-size:12.5px;color:var(--mut);margin:-20px 0 30px;display:flex;align-items:center;gap:8px;min-height:20px}',
    '.meta .dot{width:7px;height:7px;border-radius:50%;background:var(--ac);animation:pl 1.2s ease-in-out infinite}',
    '@keyframes pl{50%{opacity:.25}}',
    // \ubcf8\ubb38
    '.grp p{font-size:var(--fs);line-height:var(--lh);margin-bottom:var(--ps);text-indent:var(--ind);text-align:var(--ta);text-justify:inter-character;word-break:var(--wb);overflow-wrap:anywhere;line-break:strict;letter-spacing:-.012em;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;border-radius:6px;transition:background .2s}',
    '.grp p.src{color:var(--mut);opacity:.55}',
    '.grp p.tr{animation:fi .5s cubic-bezier(.2,.8,.2,1) both}',
    '.grp p.tr.live{animation:none}',
    '.app.dlg1 .dq{color:color-mix(in srgb,var(--ac) 72%,var(--fg))}',
    '.app.dlg1 .dq.th{color:color-mix(in srgb,var(--ac) 45%,var(--fg));font-style:italic}',
    '.app.dlg2 .dq{background:var(--hl);color:var(--hlfg);border-radius:3px;padding:.14em 2px;margin:0 -2px;-webkit-box-decoration-break:clone;box-decoration-break:clone}',
    '.app.dlg2 .dq.th{background:var(--hl2)}',
    '.app.dk .wrap{font-weight:370;-webkit-font-smoothing:antialiased}',
    '.app.dk .cht{font-weight:600}',
    '.grp p.hold{background:color-mix(in srgb,var(--ac) 12%,transparent)}',
    '.grp p.busy{animation:pl 1.2s ease-in-out infinite}',
    '@keyframes fi{from{opacity:0;transform:translateY(5px)}}',
    '.er{font-family:var(--ui);font-size:14px;color:#e5534b;white-space:pre-wrap;padding:14px 0}',
    'section.cpart .chl{margin-bottom:22px;opacity:.85}',
    '.sep{display:flex;align-items:center;justify-content:center;gap:12px;margin:72px 0 48px;color:var(--mut);font-family:var(--ui);font-size:12px}',
    '.sep:before,.sep:after{content:"";flex:1;max-width:80px;height:1px;background:var(--bd)}',
    '.endrow{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px;font-family:var(--ui)}',
    '.mini{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--bd);font-size:13px;color:var(--mut)}',
    '.mini svg{width:16px;height:16px}',
    '.tail{max-width:var(--mw);margin:0 auto;padding:36px var(--pad) calc(170px + env(safe-area-inset-bottom));text-align:center;color:var(--mut);font-family:var(--ui);font-size:14px}',
    '.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:52px;padding:0 24px;border-radius:16px;border:1px solid var(--bd);background:var(--card);font-size:15px;font-weight:600;margin-top:14px;font-family:var(--ui)}',
    '.btn.pri{background:var(--ac);border-color:var(--ac);color:#fff}',
    // \ubab0\uc785 \ubaa8\ub4dc: \uc704\u00b7\uc544\ub798 \uba54\ub274\ub294 \ud0ed\ud560 \ub54c\ub9cc
    '.top,.bot{position:fixed;left:0;right:0;z-index:3;font-family:var(--ui);background:color-mix(in srgb,var(--card) 97%,var(--bg));will-change:transform;backface-visibility:hidden;transition:transform .32s cubic-bezier(.2,.8,.2,1)}', // \ud750\ub9bc \ud6a8\uacfc(backdrop-filter)\ub294 \ud30c\uc774\uc5b4\ud3ed\uc2a4 \ubaa8\ubc14\uc77c\uc5d0\uc11c \ubc84\ud2bc \uae00\uc790\uac00 \uc548 \uadf8\ub824\uc9c0\ub294 \ubb38\uc81c\uac00 \uc788\uc5b4 \ube8c
    '.top{top:0;display:flex;align-items:center;gap:4px;padding:calc(6px + env(safe-area-inset-top)) 6px 6px;border-bottom:1px solid color-mix(in srgb,var(--bd) 70%,transparent);transform:translate3d(0,-105%,0)}',
    '.top .tt{flex:1;min-width:0;text-align:center;line-height:1.3}',
    '.top .tt b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.top .tt span{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ib{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center}',
    '.ib:active,.nb:active,.btn:active,.pn button:active,.tile:active,.row:active{transform:scale(.95)}',
    '.bot{bottom:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid color-mix(in srgb,var(--bd) 70%,transparent);transform:translate3d(0,105%,0)}',
    '.app.ui .top,.app.ui .bot{transform:translate3d(0,0,0)}',
    '.btns{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}',
    '.nb.ttsb.on svg{color:var(--ac)}',
    '.ttsbar{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:3;display:none;flex-direction:column;gap:6px;padding:8px;border-radius:18px;background:color-mix(in srgb,var(--card) 96%,var(--bg));border:1px solid var(--bd);box-shadow:0 6px 24px rgba(0,0,0,.18);font-family:var(--ui);max-width:560px;margin:0 auto;transition:bottom .32s cubic-bezier(.2,.8,.2,1)}',
    '.app.tts .ttsbar{display:flex}', '.app.ui .ttsbar{bottom:calc(90px + env(safe-area-inset-bottom))}',
    '.ttsbar .tr1{display:flex;align-items:center;gap:4px}',
    '.ttsbar .tb{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:var(--fg);font-size:22px;flex:none}',
    '.ttsbar .tb svg{width:22px;height:22px}', '.ttsbar .tb.pri{background:var(--ac);color:#fff}', '.ttsbar .tb.on{background:color-mix(in srgb,var(--ac) 15%,transparent)}',
    '.ttsbar .tsp{flex:1;display:flex;align-items:center;justify-content:center;gap:2px}', '.ttsbar .tsp b{min-width:46px;text-align:center;font-size:15px;font-weight:600;color:var(--fg)}',
    '.ttsbar .tr2{display:flex;flex-direction:column;gap:2px;padding:2px 4px}',
    '.ttsbar label{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mut)}',
    '.ttsbar select{flex:1;min-width:0;height:40px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--fg);font:14px var(--ui);padding:0 8px}',
    '.ttsbar .tsl{flex:none;font-size:12px;font-weight:600;color:var(--ac);padding:0 4px;white-space:nowrap}',
    '.ttsbar .tsr{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:6px 2px;font-size:14px;color:var(--fg)}',
    '.ttsbar .seg{display:flex;gap:4px}',
    '.ttsbar .tsc{display:flex;align-items:center;gap:6px}', '.ttsbar .tsc i{font-style:normal;font-size:13px;color:var(--mut);white-space:nowrap}',
    '.ttsbar .tsc input{width:58px;height:38px;box-sizing:border-box;border-radius:9px;border:1px solid var(--bd);background:var(--bg);color:var(--fg);font:15px var(--ui);text-align:center;padding:0 4px}',
    '.ttsbar .tsc button{margin-left:auto;min-height:38px;padding:0 14px;border-radius:9px;background:var(--ac);color:#fff;font:600 14px var(--ui)}', '.ttsbar .seg button{flex:1 1 0;min-width:0;padding:0 2px!important}',
    '.ttsbar .seg button{min-height:34px;padding:0 9px;border-radius:9px;border:1px solid var(--bd);font:13px var(--ui);color:var(--fg);white-space:nowrap}',
    '.ttsbar .seg button.on{background:var(--ac);border-color:var(--ac);color:#fff}',
    '.ttsbar .tt{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;font-size:14px;color:var(--fg);padding:0 2px;text-align:left}',
    'p.tr.ttsnow,h2.cht.ttsnow{background:color-mix(in srgb,var(--ac) 11%,transparent);border-radius:6px;box-shadow:0 0 0 6px color-mix(in srgb,var(--ac) 11%,transparent);transition:background .3s,box-shadow .3s}',
    '.nb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:58px;border-radius:16px;font-size:11.5px;color:var(--mut);transition:transform .12s}',
    '.nb svg{width:24px;height:24px;color:var(--fg)}',
    '.nb.nx{background:var(--ac);color:#fff}.nb.nx svg{color:#fff}',
    // \uc2dc\ud2b8
    '.scrim{position:fixed;inset:0;z-index:5;background:rgba(0,0,0,.4);opacity:0;pointer-events:none;transition:opacity .25s}',
    '.app.sheet .scrim{opacity:1;pointer-events:auto}',
    '.pn{position:fixed;left:0;right:0;bottom:0;z-index:6;max-height:86vh;max-height:86dvh;overflow-y:auto;overscroll-behavior:contain;background:var(--card);border-radius:24px 24px 0 0;padding:8px 22px calc(26px + env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(0,0,0,.25);transform:translateY(105%);transition:transform .34s cubic-bezier(.2,.8,.2,1),bottom .2s ease;font-family:var(--ui);font-size:15px}',
    '.app.sheet .pn{transform:none}',
    '.pn .grab{position:relative;width:42px;height:5px;border-radius:3px;background:var(--bd);margin:6px auto 14px;touch-action:none}',
    '.pn .grab::before{content:"";position:absolute;left:-60px;right:-60px;top:-16px;bottom:-14px}', // \uc190\uac00\ub77d\uc73c\ub85c \uc7a1\uae30 \uc27d\uac8c \ub113\uc740 \uc601\uc5ed
    '.pn .hd,.pn .grab{touch-action:none;-webkit-user-select:none;user-select:none}',
    '.pn.full{max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px - env(safe-area-inset-top))}', // dvh: \uc8fc\uc18c\ucc3d\uc774 \ubcf4\uc77c \ub54c\uc758 \uc2e4\uc81c \ud654\uba74 \ub192\uc774
    '.pn.drag{transition:none}',
    '.pn .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}',
    '.pn h3{font-size:19px;font-weight:700}',
    '.pn .x{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--mut)}',
    '.pn .lb{font-size:13px;color:var(--mut);margin:20px 0 10px;font-weight:600}',
    '.pn .chips{display:flex;flex-wrap:wrap;gap:10px}',
    '.thd{display:flex;align-items:center;gap:8px;margin:20px 0 10px}',
    '.thd .lb{margin:0;flex:1}',
    '.thd .undo{font-size:12.5px;color:var(--ac);min-height:32px;padding:0 6px;visibility:hidden}',
    '.seg{display:flex;border:1px solid var(--bd);border-radius:999px;overflow:hidden}',
    '.seg button{min-height:34px;padding:0 13px;font-size:13px;color:var(--mut)}',
    '.seg button.on{background:color-mix(in srgb, var(--ac) 16%, var(--card));color:var(--fg);font-weight:600}',
    '.swrow{display:flex;align-items:center;gap:12px;overflow-x:auto;margin:0 -22px;padding:6px 22px 8px;scrollbar-width:none}',
    '.swrow::-webkit-scrollbar{display:none}',
    '.tsw{flex:none;position:relative;width:44px;height:44px;border-radius:50%;border:1px solid;font-size:15px;font-weight:600;display:flex;align-items:center;justify-content:center}',
    '.tsw.sel{box-shadow:0 0 0 3px var(--card),0 0 0 5px var(--ac)}',
    '.tsw.pin::after{content:"";position:absolute;top:-1px;right:-1px;width:9px;height:9px;border-radius:50%;background:var(--ac);border:2px solid var(--card)}',
    '.swrow .sep2{flex:none;width:1px;height:28px;background:var(--bd)}',
    '.swnm{font-size:12px;color:var(--mut);margin-top:2px}',
    '.grpbox{border:1px solid var(--bd);border-radius:16px;padding:0 14px;margin-bottom:6px;background:color-mix(in srgb,var(--bg) 40%,var(--card))}',
    '.grpbox.lnk{margin-top:22px}',
    '.rowx{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:54px;text-align:left;font-size:15px;border-bottom:1px solid color-mix(in srgb,var(--bd) 55%,transparent)}',
    '.grpbox>.rowx:last-child{border-bottom:0}',
    '.rowx>svg{width:18px;height:18px;color:var(--mut)}',
    '.rowx .rv{display:flex;align-items:center;gap:4px;color:var(--mut);font-size:15px;min-width:0}',
    '.rowx .rv svg{width:18px;height:18px;flex:none}',
    '.rowx .mutd{color:var(--mut)}',
    '.gtg{flex:none;position:relative;display:block;width:46px;height:28px;border-radius:14px;background:var(--bd);transition:background .2s}',
    '.gtg::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s cubic-bezier(.2,.8,.2,1)}',
    '.gtg.on{background:var(--ac)}', '.gtg.on::after{transform:translateX(18px)}',
    '.gsbox{border:1px solid var(--bd);border-radius:16px;padding:0 14px;margin:0 0 10px;background:color-mix(in srgb,var(--bg) 40%,var(--card))}',
    '.gshd{display:flex;align-items:center;gap:10px;min-height:58px}',
    '.gsname{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;text-align:left;padding:10px 0}', '.gsname b{font-size:15.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}', '.gsname span{font-size:13px;color:var(--mut);flex:none}',
    '.gsbox.off .gsname b{color:var(--mut)}', '.gtgb{padding:8px 0 8px 8px}',
    '.gsed{padding:0 0 14px;display:flex;flex-direction:column;gap:8px}', '.gsed .url{flex:none}',
    '.gst{width:100%;box-sizing:border-box;min-height:160px;padding:12px 14px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--fg);font:15px/1.6 var(--ui);resize:vertical;-webkit-user-select:text;user-select:text}',
    '.gsbt{display:flex;gap:8px}', '.pn .gsbt .wide{margin:0;flex:1}', '.pn .wide.warn{color:#d9534f;border-color:#d9534f}',
    '.gchips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}',
    '.gchips button{display:inline-flex;align-items:center;gap:4px;min-height:38px;padding:0 14px;border-radius:19px;border:1px solid var(--bd);font-size:14px;color:var(--fg)}',
    '.gchips button svg{width:16px;height:16px}', '.gchips button.off{color:var(--mut)}',
    '.gchips button.on{background:var(--ac);border-color:var(--ac);color:#fff}',
    '.glnew{margin:0 0 10px}', '.glnew[hidden]{display:none}',
    '.tg{flex:none;position:relative;width:46px;height:28px;border-radius:14px;background:var(--bd);transition:background .2s}',
    '.tg::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s cubic-bezier(.2,.8,.2,1)}',
    '.tg.on{background:var(--ac)}',
    '.tg.on::after{transform:translateX(18px)}',
    '.seg.full{display:flex;width:100%;margin:8px 0 6px}',
    '.seg.full button{flex:1}',
    '.pn .hd .bk{width:40px;height:40px;margin-left:-10px;display:flex;align-items:center;justify-content:center}',
    '.pn .hd .bk+h3{flex:1}',
    '.flist{margin:4px 0 0}',
    '.frow{display:flex;flex-direction:column;align-items:flex-start;gap:2px;position:relative;width:100%;text-align:left;padding:12px 40px 12px 4px;border-bottom:1px solid color-mix(in srgb,var(--bd) 55%,transparent)}',
    '.frow b{font-size:16px;font-weight:600}',
    '.frow span{font-size:14px;color:var(--mut)}',
    '.frow svg{position:absolute;right:6px;top:50%;margin-top:-11px;color:var(--ac);display:none}',
    '.frow.sel svg{display:block}',
    '.frow.sel b{color:var(--ac)}',
    '.pn .ch{min-height:46px;padding:0 16px;border-radius:14px;border:1px solid var(--bd);font-size:15px}',
    '.pn .ch.sel{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 14%,transparent);color:var(--ac);font-weight:700}',
    '.pn .stp{display:flex;align-items:center;justify-content:space-between;min-height:58px;border-bottom:1px solid color-mix(in srgb,var(--bd) 55%,transparent)}',
    '.pn .ctl{display:flex;align-items:center;gap:6px}',
    '.pn .ctl button{width:40px;height:36px;border-radius:12px;border:1px solid var(--bd);font-size:19px;line-height:1}',
    '.pn .ctl b{min-width:58px;text-align:center;font-weight:600;font-variant-numeric:tabular-nums}',
    '.pn .wide{display:flex;width:100%;min-height:54px;align-items:center;justify-content:center;gap:8px;border-radius:16px;border:1px solid var(--bd);font-size:15px;margin-top:12px}',
    '.pn .wide.pri{background:var(--ac);border-color:var(--ac);color:#fff;font-weight:600}',
    '.pn .hint{font-size:13px;color:var(--mut);margin:6px 0 10px;line-height:1.55}',
    '.pn .quote{font-family:var(--font);font-size:15px;line-height:1.7;padding:14px 16px;border-radius:14px;background:var(--bg);margin:10px 0 4px;max-height:30vh;overflow:auto}',
    '.pn .urlrow{display:flex;gap:8px;margin:4px 0 8px}',
    '.pn .url{flex:1;min-width:0;height:48px;padding:0 14px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--fg);font-size:14px;-webkit-user-select:text;user-select:text}',
    '.pn .go{flex:none;height:48px;padding:0 18px;border-radius:14px;background:var(--ac);color:#fff;font-weight:600}',
    '.pn .li{display:block;width:100%;text-align:left;padding:12px 4px;min-height:54px;border-bottom:1px solid color-mix(in srgb,var(--bd) 55%,transparent)}',
    '.pn .li b{display:block;font-size:15px;font-weight:600;line-height:1.4}',
    '.pn .li small{display:block;font-size:12px;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px}',
    // \uc804\uccb4 \ud654\uba74 \ud398\uc774\uc9c0 (\uc11c\uc7ac \u00b7 \ubaa9\ucc28)
    '.pg{position:fixed;inset:0;z-index:4;background:var(--bg);font-family:var(--ui);display:flex;flex-direction:column;transform:translateX(102%);transition:transform .34s cubic-bezier(.2,.8,.2,1)}',
    '.app.page .pg{transform:none}',
    '.pg .ph{display:flex;align-items:center;gap:4px;padding:calc(6px + env(safe-area-inset-top)) 6px 6px;border-bottom:1px solid var(--bd)}',
    '.pg .ph h3{flex:1;font-size:17px;font-weight:700;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pg .ph .ed{font-size:14px;color:var(--ac);padding:0 12px;height:44px}',
    '.pg .pb{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px 18px calc(30px + env(safe-area-inset-bottom))}',
    '.cont{display:flex;gap:14px;align-items:center;padding:14px;border-radius:18px;background:var(--card);border:1px solid var(--bd);width:100%;text-align:left;margin-bottom:22px}',
    '.cover{flex:none;width:58px;aspect-ratio:3/4;border-radius:10px;display:flex;align-items:center;justify-content:center;border:1px solid color-mix(in srgb, var(--bd) 70%, transparent)}',
    '.cover svg{width:52%;height:auto;display:block}',
    '.cont .ci{flex:1;min-width:0}',
    '.cont small{font-size:12px;color:var(--ac);font-weight:600}',
    '.cont b{display:block;font-size:16px;font-weight:700;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cont span{display:block;font-size:13px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:18px 14px;align-items:start}',
    '.tile{position:relative;text-align:left;display:block;width:100%}',
    '.tile .cover{width:100%;border-radius:12px}',
    '.tile .cover svg{width:44%}',
    '.tile b{display:block;font-size:13.5px;font-weight:600;margin-top:8px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tile span{display:block;font-size:11.5px;color:var(--mut);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tile,.cont{transition:transform .25s cubic-bezier(.2,.8,.2,1)}',
    '.tile.press,.cont.press{transform:scale(.96)}',
    '.tags{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0 2px;max-height:44px;overflow:hidden}',
    '.tag{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;line-height:1;padding:5px 9px;border-radius:999px;white-space:nowrap}',
    '.tag b{font-weight:500;opacity:.7;font-size:13px}',
    '.tagbox{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}',
    '.tagbox .tag{font-size:13.5px;padding:8px 12px;min-height:34px}',
    '.hd.wk{display:flex;align-items:center;gap:12px}',
    '.hd.wk h3{flex:1;min-width:0;font-size:17px;line-height:1.35}',
    '.hd.wk h3 .pen{display:inline-flex;vertical-align:-3px;margin-left:4px;width:30px;height:30px;align-items:center;justify-content:center;border-radius:8px;color:var(--mut)}',
    '.hd.wk h3 .pen svg{width:17px;height:17px}',
    '.hd.wk .namein{width:100%;box-sizing:border-box;font:inherit;font-weight:700;color:var(--fg);background:transparent;border:0;border-bottom:2px solid var(--ac);padding:2px 0 4px;outline:none;border-radius:0}',
    '.wide.danger{color:var(--mut)}',
    '.wide.danger.sure{background:var(--fg);color:var(--bg);border-color:var(--fg)}',
    '.tagbar{display:flex;gap:8px;overflow-x:auto;margin:0 -18px 14px;padding:2px 18px;scrollbar-width:none}',
    '.tagbar::-webkit-scrollbar{display:none}',
    '.chip{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--bd);font-size:13.5px;color:var(--mut);background:transparent}',
    '.chip small{font-size:11.5px;opacity:.7}',
    '.chip.on{color:var(--fg);font-weight:600;border-color:color-mix(in srgb, var(--tc, var(--fg)) 60%, var(--bd));background:color-mix(in srgb, var(--tc, var(--fg)) 22%, var(--card))}',
    '.namesin{width:100%;min-height:220px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);padding:12px 14px;font:15px/1.7 var(--ui);color:var(--fg);resize:vertical}',
    '.mini.busy{opacity:.55}',
    '.lphint{font-size:12.5px;color:var(--mut);margin:0 2px 12px;text-align:center}',
    '.empty{text-align:center;color:var(--mut);padding:60px 20px;font-size:14px;line-height:1.7}',
    '.row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;min-height:54px;padding:10px 4px;border-bottom:1px solid color-mix(in srgb,var(--bd) 60%,transparent)}',
    '.row .rt{flex:1;min-width:0;font-size:15px;line-height:1.4}',
    '.row .rn{font-style:normal;font-weight:600;margin-right:8px;font-variant-numeric:tabular-nums}',
    '.row:not(.cur) .rn{color:color-mix(in srgb,var(--fg) 70%,var(--mut))}',
    '.srch{position:sticky;top:-16px;z-index:1;margin:-16px -18px 0;padding:12px 18px 10px;background:var(--bg);border-bottom:1px solid color-mix(in srgb,var(--bd) 60%,transparent)}',
    '.srch input{width:100%;box-sizing:border-box;min-height:46px;padding:0 14px;border-radius:12px;border:1px solid var(--bd);background:var(--card);color:var(--fg);font:16px var(--ui);outline:none}',
    '.srch input:focus{border-color:var(--ac)}',
    '.scnt{font-size:12.5px;color:var(--mut);margin:12px 2px 4px}',
    '.sch{font-size:13px;font-weight:700;color:var(--fg);margin:18px 2px 6px}',
    '.shit{display:block;width:100%;text-align:left;font-size:14.5px;line-height:1.6;color:var(--fg);padding:10px 2px;border-bottom:1px solid color-mix(in srgb,var(--bd) 60%,transparent)}',
    '.shit mark{background:color-mix(in srgb,var(--ac) 22%,transparent);color:inherit;border-radius:3px;padding:0 1px}',
    'p.hit{background:color-mix(in srgb,var(--ac) 14%,transparent);border-radius:6px;transition:background 1.2s}',
    '.pn[data-mode=card]{padding-bottom:0}',
    '.cdv{position:relative;margin:2px auto 14px;width:100%;max-width:46vh;max-width:46dvh;border-radius:10px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.08),0 6px 22px rgba(0,0,0,.12)}',
    '.cdv canvas{display:block;width:100%;height:auto}',
    '.cdv.busy:after{content:"";position:absolute;inset:0;background:color-mix(in srgb,var(--card) 35%,transparent)}',
    '.cds{display:flex;gap:12px;overflow-x:auto;margin:0 -22px;padding:2px 22px 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
    '.cds::-webkit-scrollbar{display:none}',
    '.cds button{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:var(--mut);padding:0}',
    '.cds img{width:58px;height:58px;border-radius:12px;display:block;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);outline:2px solid transparent;outline-offset:2px;transition:outline-color .15s}',
    '.cds button.on{color:var(--fg);font-weight:600}', '.cds button.on img{outline-color:var(--ac)}',
    '.cdr{display:flex;align-items:center;gap:8px;margin:12px 0 4px;font-size:13px;color:var(--mut)}',
    '.cdr span{flex:1}',
    '.cdr button{min-height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--bd);font-size:13px;color:var(--fg)}',
    '.cdr button:disabled{opacity:.35}',
    '.cdbar{position:sticky;bottom:0;display:flex;gap:8px;margin:10px -22px 0;padding:12px 22px calc(14px + env(safe-area-inset-bottom));background:var(--card);border-top:1px solid color-mix(in srgb,var(--bd) 60%,transparent)}',
    '.cdbar button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:50px;border-radius:14px;border:1px solid var(--bd);font-size:15px}',
    '.cdbar button svg{width:18px;height:18px}',
    '.cdbar .pri{flex:2;background:var(--ac);border-color:var(--ac);color:#fff;font-weight:600}',
    '.tsub{display:block;width:100%;text-align:left;font-size:13px;color:var(--ac);padding:10px 2px;border-bottom:1px solid color-mix(in srgb,var(--bd) 60%,transparent)}',
    '.row .rt small{display:block;font-size:12px;color:var(--mut)}',
    '.row.read .rt{color:var(--mut)}',
    '.row.cur{background:color-mix(in srgb,var(--ac) 10%,transparent);border-radius:10px;padding-left:10px}',
    '.row.cur .rt{color:var(--ac);font-weight:600}',
    '.bdg{flex:none;font-size:11px;padding:3px 8px;border-radius:999px;background:color-mix(in srgb,var(--ac) 14%,transparent);color:var(--ac);font-weight:600}',
    '.tochd{position:sticky;top:-16px;z-index:1;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:-16px -18px 4px;padding:12px 18px 10px;background:var(--bg);border-bottom:1px solid color-mix(in srgb,var(--bd) 60%,transparent)}',
    '.tst{flex:1 1 100%;min-width:0;display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mut);white-space:nowrap}',
    '.tst .trf{display:flex;align-items:center;gap:4px;min-height:32px;padding:0 4px 0 8px;font-size:13px;color:var(--ac)}',
    '.tst .trf svg{width:16px;height:16px}',
    '.srcbox{font-size:20px;line-height:2.1;padding:10px 4px 6px;word-break:break-all;user-select:none;-webkit-user-select:none}',
    '.srcbox span{border-radius:4px;padding:2px 0;cursor:pointer}', '.srcbox .sp{white-space:pre-wrap}', '.srcbox.en{word-break:normal;overflow-wrap:break-word;font-size:18px;line-height:2}', '.srcbox .sp{cursor:default}', '.srcbox span.sel{background:color-mix(in srgb,var(--ac) 28%,transparent);color:var(--fg)}',
    '.quote.small{font-size:14px;opacity:.75}',
    '.glrow{display:flex;flex-direction:column;gap:8px;margin:6px 0 4px}',
    '.glrow input{width:100%;box-sizing:border-box;min-height:48px;padding:0 14px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:var(--fg);font:16px var(--ui);outline:none}',
    '.glrow input:focus{border-color:var(--ac)}',
    '.xdel{float:right;display:inline-flex;width:28px;height:28px;margin:-4px -4px 0 6px;align-items:center;justify-content:center;border-radius:8px;color:var(--mut)}', '.xdel svg{width:15px;height:15px}',
    '.tst .trf.ml{margin-left:auto}',
    '.seg.tj{flex:1 1 100%}',
    '.tst b{font-size:15px;color:var(--fg);font-weight:700}',
    '.seg.tj button{flex:1;padding:0 8px;display:flex;align-items:center;justify-content:center}',
    '.seg.tj svg{width:18px;height:18px}',
    '.tgap{font-size:12.5px;color:var(--mut);margin:8px 2px 2px}',
    '.tbar button{flex:1;min-height:44px;border-radius:12px;border:1px solid var(--bd);font-size:13px}',
    '.spin{display:flex;align-items:center;justify-content:center;gap:10px;color:var(--mut);padding:50px 0;font-size:14px}',
    '.spin:before{content:"";width:18px;height:18px;border-radius:50%;border:2px solid var(--bd);border-top-color:var(--ac);animation:sp .9s linear infinite}',
    '@keyframes sp{to{transform:rotate(360deg)}}',
    '.toast{position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom));transform:translate(-50%,16px);z-index:8;background:rgba(28,28,30,.94);color:#fff;padding:12px 18px;border-radius:14px;font-family:var(--ui);font-size:14px;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;max-width:86vw;text-align:center}',
    '.toast.on{opacity:1;transform:translate(-50%,0)}',
    '@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}'
  ].join('\n');

  var host = document.createElement('div');
  host.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483646;display:block';
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + css + '</style>' +
    '<div class="app"><div class="sc"><main class="wrap"></main><div class="tail"></div></div>' +
    '<header class="top"><button class="ib" data-act="lib" aria-label="\uc11c\uc7ac">' + I.lib + '</button><div class="tt"><b></b><span></span></div>' +
    '<button class="ib" data-act="toc" aria-label="\ubaa9\ucc28">' + I.toc + '</button></header>' +
    '<div class="bot">' +
    '<nav class="btns"><button class="nb" data-act="prev">' + I.prev + '\uc774\uc804 \ud654</button><button class="nb" data-act="aa">' + I.aa + '\ubcf4\uae30</button>' +
    '<button class="nb" data-act="toc">' + I.toc + '\ubaa9\ucc28</button><button class="nb fsb" data-act="fs">' + I.full + '\uc804\uccb4\ud654\uba74</button>' +
    '<button class="nb ttsb" data-act="tts">' + I.ear + '\ub4e3\uae30</button>' +
    '<button class="nb nx" data-act="next">' + I.next + '\ub2e4\uc74c \ud654</button></nav></div>' +
    '<div class="pg"><div class="ph"><button class="ib" data-act="pgClose" aria-label="\ub2eb\uae30">' + I.back + '</button><h3></h3><button class="ed" data-act="libEdit">\ud3b8\uc9d1</button></div><div class="pb"></div></div>' +
    '<div class="scrim" data-act="close"></div><div class="pn"></div><div class="toast"></div></div>';
  var $ = function (q) { return root.querySelector(q); };
  var app = $('.app'), sc = $('.sc'), wrap = $('.wrap'), tail = $('.tail'), topB = $('.top b'), topS = $('.top span'),
    pn = $('.pn'), toastEl = $('.toast'), pg = $('.pg'), pgT = $('.pg h3'), pgB = $('.pg .pb'), edBtn = $('.pg .ed');

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  // \ub300\uc0ac \ud45c\uc2dc: \ub530\uc634\ud45c\ub85c \ub458\ub7ec\uc2fc \ubd80\ubd84\uc744 <span class="dq">\ub85c \uac10\uc308 (\ubcf4\uc774\ub294 \ubaa8\uc591\uc740 \uc124\uc815\uc758 '\ub300\uc0ac \uac15\uc870'\uac00 \uc815\ud568)
  var DQ = /(["\u201c][^"\u201c\u201d]{1,600}?["\u201d]|\u300c[^\u300c\u300d]{1,600}?\u300d|\u300e[^\u300e\u300f]{1,600}?\u300f|\u2018[^\u2018\u2019]{1,400}?\u2019)/g;
  // \ub300\uccb4\uc5b4: \ubc88\uc5ed \uc124\uc815\uc758 '\ud669\ubd80/\ubd80\ud669, \uc601\ud76c/\ub839\ud76c' \u2192 \ud654\uba74\uc5d0 \ubcf4\uc77c \ub54c \uc55e\ub9d0\uc744 \ub4b7\ub9d0\ub85c \ubc14\uafc8 (\uc800\uc7a5\ub41c \ubc88\uc5ed\uc740 \uadf8\ub300\ub85c\ub77c \uc5b8\uc81c\ub4e0 \ub418\ub3cc\ub9b4 \uc218 \uc788\uc74c)
  var repMemo = { src: null, list: [] };
  function repList() {
    var src = (cfg() || {}).rep || '';
    if (src !== repMemo.src) {
      repMemo.src = src;
      repMemo.list = src.split(/[\n,\uff0c\u3001;]+/).map(function (x) { var m = x.split(/\s*(?:\/|=|\u2192|->|>)\s*/); return m.length >= 2 && m[0].trim() && m[1].trim() ? [m[0].trim(), m[m.length - 1].trim()] : null; })
        .filter(Boolean).sort(function (a, b) { return b[0].length - a[0].length; });
    }
    return repMemo.list;
  }
  function applyRep(t) {
    var L = repList(); if (!L.length || !t) return t;
    t = String(t); L.forEach(function (r) { t = t.split(r[0]).join(r[1]); });
    return t;
  }
  function setTr(p, text) {
    text = applyRep(String(text));
    if (!/["\u201c\u300c\u300e\u2018]/.test(text)) { p.textContent = text; return p; }
    var h = text.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; })
      .replace(DQ, function (m) { return '<span class="dq' + (m.charAt(0) === '\u2018' ? ' th' : '') + '">' + m + '</span>'; });
    if (h.indexOf('<span') < 0 && /^\s*["\u201c\u300c\u300e]/.test(text)) h = '<span class="dq">' + h + '</span>'; // \ub2eb\ub294 \ub530\uc634\ud45c \uc5c6\uc774 \ubb38\ub2e8 \ub05d\uae4c\uc9c0 \uc774\uc5b4\uc9c0\ub294 \ub300\uc0ac
    p.innerHTML = h;
    return p;
  }
  function trP(cls, text) { return setTr(el('p', cls), text); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var toastT;
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } }
  // ---- \ub4a4\ub85c \uac00\uae30: \uc5f4\ub9b0 \ucc3d\uc744 \uc704\uc5d0\uc11c\ubd80\ud130 \ud558\ub098\uc529 \ub2eb\uc74c ----
  // layers: \uc9c0\uae08 \uc5f4\ub9b0 \uce35(\uc544\ub798\u2192\uc704). \uce35\uc774 \ud558\ub098\ub77c\ub3c4 \uc788\uc73c\uba74 \uae30\ub85d(history)\uc5d0 '\uce35' \uce78\uc744 \ud558\ub098 \ub460
  var layers = [], hasEntry = false, skipPop = 0, lastBack = 0;
  var RAW = {
    ui: function () { app.classList.remove('ui'); },
    page: function () { app.classList.remove('page'); },
    sheet: function () { app.classList.remove('sheet'); if (holdP) holdP.classList.remove('hold'); }
  };
  function pushLayer(n) {
    if (layers.indexOf(n) < 0) layers.push(n);
    if (!hasEntry) { try { history.pushState({ nvL: 1 }, '', location.href); hasEntry = true; } catch (e) { } }
  }
  function dropLayer(n) {
    var i = layers.indexOf(n);
    if (i < 0) { RAW[n](); return; }
    layers.splice(i).reverse().forEach(function (x) { RAW[x](); });
    if (!layers.length && hasEntry) setTimeout(function () {
      if (!layers.length && hasEntry) { hasEntry = false; skipPop++; history.back(); }
    }, 60);
  }
  function syncUrl() { try { var it = chapters[curIndex()]; if (it) history.replaceState(history.state, '', it.ch.url); } catch (e) { } }
  window.addEventListener('popstate', function () {
    setTimeout(syncUrl, 0); // \uae30\ub85d\uc744 \uc62e\uae30\uba74 \uc8fc\uc18c\uac00 \uc608\uc804 \ud654\ub85c \ub3cc\uc544\uac00\ubbc0\ub85c \uc9c0\uae08 \ud654\ub85c \ub9de\ucda4
    if (skipPop > 0) { skipPop--; return; }
    if (hasEntry) {
      hasEntry = false;
      if (layers.length) RAW[layers.pop()]();
      if (layers.length) { try { history.pushState({ nvL: 1 }, '', location.href); hasEntry = true; } catch (e) { } }
      return;
    }
    // \uc544\ubb34 \ucc3d\ub3c4 \uc5c6\uc744 \ub54c: \uc2e4\uc218\ub85c \ubc88\uc5ed \ud654\uba74\uc744 \ub098\uac00\uc9c0 \uc54a\uac8c \ud55c \ubc88 \ub354 \ud655\uc778
    if (Date.now() - lastBack < 2000) { try { window.close(); } catch (e) { } setTimeout(function () { history.back(); }, 150); return; }
    lastBack = Date.now(); toast('\ud55c \ubc88 \ub354 \ub204\ub974\uba74 \ub2eb\ud799\ub2c8\ub2e4');
    try { history.pushState({ nvB: 1 }, '', location.href); } catch (e) { }
  });
  try { history.pushState({ nvB: 1 }, '', location.href); } catch (e) { }
  function setUI(on) { if (on) { app.classList.add('ui'); pushLayer('ui'); } else dropLayer('ui'); }
  function showSheet() { pn.classList.remove('full'); pn.style.transform = ''; app.classList.add('sheet'); pushLayer('sheet'); }

  // \ub300\uc0ac \ud615\uad11\ud39c \uc0c9: \ud14c\ub9c8 \uac15\uc870\uc0c9\uc758 \uc0c9\uc0c1\uc73c\ub85c, \ubc1d\uc740 \ud14c\ub9c8\ub294 \uc5f0\ud558\uace0 \uc120\uba85\ud558\uac8c, \uc5b4\ub450\uc6b4 \ud14c\ub9c8\ub294 \uc740\uc740\ud558\uac8c.
  // \ud615\uad11\ud39c \uc704 \uae00\uc790\uac00 \ubc14\ud0d5 \uc704 \uae00\uc790\ub9cc\ud07c(80% \uc774\uc0c1) \ub610\ub837\ud558\ub3c4\ub85d \uc9c4\ud558\uae30\ub97c \ud14c\ub9c8\ub9c8\ub2e4 \uacc4\uc0b0
  function hx(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function lumi(c) { return c.map(function (v) { return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function ctr(a, b) { var x = lumi(a), y = lumi(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function toHsl(c) {
    var r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function fromHsl(h, s, l) {
    function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return [f(0), f(8), f(4)];
  }
  // \ud615\uad11\ud39c: \ud14c\ub9c8 \uac15\uc870\uc0c9 \uacc4\uc5f4\uc758 \ubc1d\uc740 \uc0c9\uc744 '\ud615\uad11\ud39c \uc9c4\ud558\uae30'\ub9cc\ud07c \ube44\uce58\uac8c \uae54\uace0, \uadf8 \uc704 \uae00\uc790\ub294 \ub610\ub837\ud55c \ucabd(\ud14c\ub9c8 \uae00\uc790\uc0c9 \ub610\ub294 \uc5b4\ub450\uc6b4 \uc0c9)\uc73c\ub85c
  function rgbs(c, a) { return 'rgba(' + c.map(function (v) { return Math.round(v * 255); }).join(',') + ',' + (a == null ? 1 : a) + ')'; }
  // hh: \ubc14\ud0d5\uacfc \uac15\uc870\uc0c9\uc774 \uac19\uc740 \uacc4\uc5f4\uc774\ub77c \ud615\uad11\ud39c\uc774 \ubb3b\ud788\ub294 \ud14c\ub9c8(\uc5f0\ub450, \uc885\uc774, \uc138\ud53c\uc544)\ub294 \ud615\uad11\ud39c \uc0c9\uc0c1\uc744 \ub530\ub85c \uc815\ud568
  function hlSet(t, pct) {
    var a = Math.max(0.1, Math.min(1, (pct == null ? 50 : pct) / 100)), hue = t.hh != null ? t.hh / 360 : toHsl(hx(t.ac))[0], bg = hx(t.bg), fg = hx(t.fg);
    var green = hue > 0.17 && hue < 0.47 ? 0.65 : 1; // \ucd08\ub85d \uacc4\uc5f4\uc740 \ub208\uc5d0 \ub354 \uc138\uac8c \ubcf4\uc5ec\uc11c \ucc44\ub3c4\ub97c \ub0ae\ucda4
    var hl = t.dark ? fromHsl(hue, 0.42 * green, 0.62) : fromHsl(hue, 0.62 * green, 0.8), hl2 = t.dark ? fromHsl(hue, 0.2, 0.6) : fromHsl(hue, 0.3, 0.84);
    function blend(c) { return c.map(function (v, i) { return v * a + bg[i] * (1 - a); }); }
    var b1 = blend(hl), b2 = blend(hl2), dark0 = t.dark ? bg : fg;
    var ink = Math.min(ctr(fg, b1), ctr(fg, b2)) >= Math.min(ctr(dark0, b1), ctr(dark0, b2)) ? fg : dark0;
    var up = lumi(ink) > lumi(b1);
    for (var k = 0; k < 10 && (ctr(ink, b1) < 7 || ctr(ink, b2) < 7); k++) ink = ink.map(function (v) { return up ? v + (1 - v) * 0.2 : v * 0.8; });
    return { '--hl': rgbs(hl, a), '--hl2': rgbs(hl2, a), '--hlfg': rgbs(ink) };
  }
  function applyPrefs() {
    var t = THEMES[themeKey()];
    var F = (prefs.font === 'custom' && customFont()) || FONTS[prefs.font] || FONTS.pretendard; loadFont(prefs.font); loadFont('pretendard');
    var v = { '--bg': t.bg, '--fg': t.fg, '--mut': t.mut, '--card': t.card, '--bd': t.bd, '--ac': t.ac, '--font': F.f,
      '--ui': FONTS.pretendard.f, '--fs': prefs.fs + 'px', '--lh': prefs.lh, '--ps': prefs.ps + 'em', '--mw': prefs.mw + 'px',
      '--pad': prefs.pad + 'px', '--ind': prefs.ind ? '1em' : '0', '--ta': prefs.just ? 'justify' : 'left', '--wb': prefs.just ? 'normal' : 'keep-all' }; // \uc591\ucabd \uc815\ub82c\uc740 \uae00\uc790 \ub2e8\uc704 \uc904\ubc14\uafc8\uc774\ub77c\uc57c \ub744\uc5b4\uc4f0\uae30\uac00 \ubc8c\uc5b4\uc9c0\uc9c0 \uc54a\uc74c
    var hs = hlSet(t, prefs.hla); Object.keys(hs).forEach(function (k) { v[k] = hs[k]; });
    Object.keys(v).forEach(function (k) { app.style.setProperty(k, v[k]); });
    app.classList.toggle('dlg1', +prefs.dlg === 1); app.classList.toggle('dlg2', +prefs.dlg === 2);
    app.classList.toggle('dk', !!t.dark); // \uc5b4\ub450\uc6b4 \ud14c\ub9c8: \uae00\uc790\ub97c \uc0b4\uc9dd \uac00\ub298\uac8c (\ubc1d\uc740 \uae00\uc528\uac00 \ubc88\uc838 \ubcf4\uc774\ub294 \uac83 \uc904\uc784)
    document.documentElement.style.background = t.bg;
    var mc = document.querySelector('meta[name=theme-color]');
    if (!mc) { mc = document.createElement('meta'); mc.name = 'theme-color'; document.head.appendChild(mc); }
    mc.content = t.bg;
    if (pn.dataset.mode === 'set') syncPanel();
  }

  // ===================== \uc2dc\ud2b8: \ubcf4\uae30 \uc124\uc815 =====================
  function buildPanel() {
    var h = '<div class="grab"></div><div class="hd"><h3>\ubcf4\uae30 \uc124\uc815</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>';
    h += '<div class="thd"><span class="lb">\ud14c\ub9c8</span><button class="undo" data-act="themeUndo">\ub418\ub3cc\ub9ac\uae30</button><div class="seg">' +
      '<button data-act="tmode" data-v="d">\ub0ae</button><button data-act="tmode" data-v="n">\ubc24</button><button data-act="tmode" data-v="a">\uc790\ub3d9</button></div></div>' +
      '<div class="swrow"></div><div class="swnm"></div>';
    var F = prefs.font === 'custom' ? { n: prefs.fontCustom || '\uc9c1\uc811 \uc785\ub825', f: (customFont() || {}).f } : (FONTS[prefs.font] || FONTS.pretendard);
    h += '<div class="lb">\uae00\uc790</div><div class="grpbox">' +
      '<button class="rowx" data-act="fontOpen"><span>\uae00\uaf34</span><span class="rv" style="font-family:' + esc(F.f || '') + '">' + esc(F.n) + I.next + '</span></button>';
    function stepRow(s) {
      return '<div class="rowx"' + (s[0] === 'hla' ? ' data-only="dlg2"' : '') + '><span>' + s[1] + '</span><div class="ctl"><button data-act="step" data-v="' + s[0] + '" data-d="-1" aria-label="' + s[1] + ' \uc904\uc774\uae30">\u2212</button><b data-k="' + s[0] + '"></b><button data-act="step" data-v="' + s[0] + '" data-d="1" aria-label="' + s[1] + ' \ub298\ub9ac\uae30">+</button></div></div>';
    }
    STEPS.forEach(function (s) { if (s[0] !== 'hla') h += stepRow(s); });
    h += '<div class="rowx"><span>\uc815\ub82c</span><div class="seg"><button data-act="just" data-v="1">\uc591\ucabd</button><button data-act="just" data-v="0">\uc67c\ucabd</button></div></div>' +
      '<button class="rowx" data-act="ind"><span>\ub4e4\uc5ec\uc4f0\uae30</span><i class="tg" data-k="ind"></i></button>' +
      '<div class="rowx"><span>\ub300\uc0ac \uac15\uc870</span><div class="seg"><button data-act="dlg" data-v="0">\ub054</button><button data-act="dlg" data-v="1">\uc0c9</button><button data-act="dlg" data-v="2">\ud615\uad11\ud39c</button></div></div>' + stepRow(STEPS[STEPS.length - 1]) + '</div>';
    h += '<div class="lb">\uc77d\uae30</div><div class="grpbox">' +
      '<button class="rowx" data-act="autoNext"><span>\uc774\uc5b4 \ubcf4\uae30</span><i class="tg" data-k="auto"></i></button>' +
      '<div class="rowx"><span>\ubbf8\ub9ac \ubc88\uc5ed</span><div class="seg"><button data-act="pre" data-v="0">\ub054</button><button data-act="pre" data-v="1">\uc55e\ubd80\ubd84</button><button data-act="pre" data-v="2">\uc804\uccb4</button></div></div></div>';
    h += '<div class="grpbox lnk"><button class="rowx" data-act="retrans"><span>\uc774 \ud654 \ub2e4\uc2dc \ubc88\uc5ed</span>' + I.next + '</button>' +
      '<button class="rowx" data-act="gloss"><span>\uc6a9\uc5b4\uc9d1</span>' + I.next + '</button>' +
      '<button class="rowx" data-act="api"><span>\ubc88\uc5ed \uc124\uc815</span>' + I.next + '</button>' +
      '<button class="rowx" data-act="reset"><span class="mutd">\ubcf4\uae30 \uc124\uc815 \ucd08\uae30\ud654</span></button></div>';
    pn.innerHTML = h;
  }
  function themeList(dk) {
    var ks = Object.keys(THEMES).filter(function (k) { return !!THEMES[k].dark === dk; });
    var pins = prefs.pins || [];
    return ks.filter(function (k) { return pins.indexOf(k) >= 0; }).concat(ks.filter(function (k) { return pins.indexOf(k) < 0; }));
  }
  function swHtml(k, sel) {
    var T = THEMES[k];
    return '<button class="tsw' + (sel ? ' sel' : '') + ((prefs.pins || []).indexOf(k) >= 0 ? ' pin' : '') + '" data-act="theme" data-v="' + k + '" aria-label="' + T.n + '" style="background:' + T.bg + ';color:' + T.fg + ';border-color:' + T.bd + '">\uac00</button>';
  }
  function syncThemeRow() {
    var row = pn.querySelector('.swrow'); if (!row) return;
    var m = prefs.mode || 'a', cur = themeKey(), h = '';
    if (m === 'a') h = themeList(false).map(function (k) { return swHtml(k, k === prefs.dayT || k === cur); }).join('') + '<i class="sep2"></i>' + themeList(true).map(function (k) { return swHtml(k, k === prefs.nightT || k === cur); }).join('');
    else h = themeList(m === 'n').map(function (k) { return swHtml(k, k === cur); }).join('');
    var sl = row.scrollLeft; row.innerHTML = h; row.scrollLeft = sl;
    [].forEach.call(pn.querySelectorAll('[data-act=tmode]'), function (b) { b.classList.toggle('on', b.dataset.v === m); });
    var nm = pn.querySelector('.swnm'), D = THEMES[prefs.dayT] || THEMES.light, N = THEMES[prefs.nightT] || THEMES.dark;
    nm.textContent = (m === 'a' ? '\ub0ae ' + D.n + ', \ubc24 ' + N.n : THEMES[cur].n) + ' (\uae38\uac8c \ub204\ub974\uba74 \uace0\uc815)';
    var ub = pn.querySelector('.undo'); if (ub) ub.style.visibility = themeSnap && JSON.stringify(themeSnap) !== JSON.stringify([prefs.mode, prefs.dayT, prefs.nightT]) ? 'visible' : 'hidden';
  }
  function syncPanel() {
    syncThemeRow();
    [].forEach.call(pn.querySelectorAll('[data-act=pre]'), function (b) { b.classList.toggle('on', +b.dataset.v === +prefs.pre); });
    [].forEach.call(pn.querySelectorAll('[data-act=just]'), function (b) { b.classList.toggle('on', +b.dataset.v === +prefs.just); });
    [].forEach.call(pn.querySelectorAll('[data-act=dlg]'), function (b) { b.classList.toggle('on', +b.dataset.v === +prefs.dlg); });
    [].forEach.call(pn.querySelectorAll('[data-only=dlg2]'), function (r) { r.style.display = +prefs.dlg === 2 ? '' : 'none'; });
    [].forEach.call(pn.querySelectorAll('.tg'), function (g) { g.classList.toggle('on', !!prefs[g.dataset.k]); });
    STEPS.forEach(function (s) { var e = pn.querySelector('b[data-k=' + s[0] + ']'); if (e) e.textContent = s[5](prefs[s[0]]); });
  }
  // \uae00\uaf34 \uace0\ub974\uae30: \uc885\ub958\ubcc4 \ud0ed, \uc774\ub984\uc744 \uadf8 \uae00\uaf34\ub85c \ubcf4\uc5ec \uc90c(\ubcf4\uc774\ub294 \uac83\ub9cc \ubd88\ub7ec\uc634), \ub204\ub974\uba74 \ubc14\ub85c \uc801\uc6a9
  var fontTab = null, fontIO = null;
  function openFonts() {
    pn.dataset.mode = 'font';
    if (!fontTab) fontTab = (FONTS[prefs.font] || {}).c || 'go';
    var h = '<div class="grab"></div><div class="hd"><button class="bk" data-act="fontBack" aria-label="\ub4a4\ub85c">' + I.back + '</button><h3>\uae00\uaf34</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<div class="seg full">' + FCAT.map(function (c) { return '<button data-act="fontTab" data-v="' + c[0] + '" class="' + (c[0] === fontTab ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div><div class="flist">';
    Object.keys(FONTS).filter(function (k) { return FONTS[k].c === fontTab; }).forEach(function (k) {
      var F = FONTS[k];
      h += '<button class="frow' + (prefs.font === k ? ' sel' : '') + '" data-act="font" data-v="' + k + '" style="font-family:' + esc(F.f) + '"><b>' + esc(F.n) + '</b><span>\uadf8\ub294 \ucc9c\ucc9c\ud788 \uace0\uac1c\ub97c \ub4e4\uc5c8\ub2e4.</span>' + I.check + '</button>';
    });
    h += '</div><div class="lb">\uc9c1\uc811 \uc785\ub825</div><div class="urlrow"><input class="url fontin" type="text" value="' + esc(prefs.fontCustom || '') + '" placeholder="\uae00\uaf34 \uc774\ub984 \ub610\ub294 \ud30c\uc77c \uc8fc\uc18c"><button class="go" data-act="fontCustom">\uc801\uc6a9</button></div>';
    pn.innerHTML = h; pn.scrollTop = 0;
    try { fontIO && fontIO.disconnect(); } catch (e) { }
    if (window.IntersectionObserver) {
      fontIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { loadFont(e.target.dataset.v); fontIO.unobserve(e.target); } }); }, { root: pn, rootMargin: '120px' });
      [].forEach.call(pn.querySelectorAll('.frow'), function (r) { fontIO.observe(r); });
    } else Object.keys(FONTS).forEach(function (k) { if (FONTS[k].c === fontTab) loadFont(k); });
  }
  function openSheet() { buildPanel(); pn.dataset.mode = 'set'; themeSnap = [prefs.mode, prefs.dayT, prefs.nightT]; syncPanel(); pn.scrollTop = 0; showSheet(); }
  function closeSheet() { dropLayer('sheet'); if (tmpTheme) { tmpTheme = null; applyPrefs(); } }

  // ===================== \uc2dc\ud2b8: \ub9c1\ud06c \uace0\ub974\uae30 =====================
  var pickItem = null;
  function openPicker(kind, item) {
    pickItem = item; pn.dataset.mode = 'pick';
    var nm = { next: '\ub2e4\uc74c \ud654', prev: '\uc774\uc804 \ud654', toc: '\ubaa9\ucc28' }[kind];
    var h = '<div class="grab"></div><div class="hd"><h3>' + nm + ' \ub9c1\ud06c \uace0\ub974\uae30</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<p class="hint">' + nm + ' \ub9c1\ud06c\ub97c \uc790\ub3d9\uc73c\ub85c \ubabb \ucc3e\uc558\uc5b4\uc694. \uc6d0\ubcf8 \ud398\uc774\uc9c0\uc5d0 \uc788\ub358 \ub9c1\ud06c \uc911\uc5d0\uc11c ' + nm + '\ub85c \uac00\ub294 \uac78 \uace8\ub77c \uc8fc\uc138\uc694. \ud55c \ubc88 \uace0\ub974\uba74 \uc774 \uc0ac\uc774\ud2b8\uc5d0\uc11c\ub294 \uae30\uc5b5\ud574\uc694.</p>';
    h += '<div class="urlrow"><input class="url" type="url" inputmode="url" placeholder="' + nm + ' \uc8fc\uc18c\ub97c \ubd99\uc5ec\ub123\uc5b4\ub3c4 \ub3fc\uc694"><button class="go" data-act="pickUrl" data-k="' + kind + '">\uc5f4\uae30</button></div>';
    var ls = item.ch.links || [];
    if (!ls.length) h += '<p class="hint">\uc6d0\ubcf8 \ud398\uc774\uc9c0\uc5d0\uc11c \ub9c1\ud06c\ub97c \ud558\ub098\ub3c4 \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694.</p>';
    ls.forEach(function (c, i) {
      h += '<button class="li" data-act="pickLink" data-k="' + kind + '" data-i="' + i + '"><b>' + esc(c.t.slice(0, 60)) + '</b><small>' + esc(c.u.replace(/^https?:\/\/[^\/]+/, '')) + '</small></button>';
    });
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }

  // ===================== \uc2dc\ud2b8: \ubb38\ub2e8 =====================
  var holdP = null;
  function openPara(p) {
    holdP = p; p.classList.add('hold'); pn.dataset.mode = 'para';
    var it = itemOf(p), hist = p._hist && p._hist.length;
    var h = '<div class="grab"></div><div class="hd"><h3>\uc774 \ubb38\ub2e8</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<div class="quote">' + esc(p.textContent) + '</div>';
    // \ud654 \uc804\uccb4\uac00 \ub05d\ub098\uae30 \uc804\uc774\ub77c\ub3c4, \uc774 \ubb38\ub2e8\uc758 \ubc88\uc5ed\uc774 \ub2e4 \ub4e4\uc5b4\uc654\uc73c\uba74 \ub2e4\uc2dc \ubc88\uc5ed\ud560 \uc218 \uc788\uac8c
    if (it && !p.classList.contains('src') && !p.classList.contains('live')) h += '<button class="wide pri" data-act="paraRetr">' + I.redo + '\uc774 \ubb38\ub2e8\ub9cc \ub2e4\uc2dc \ubc88\uc5ed</button>';
    if (hist) h += '<button class="wide" data-act="paraUndo">' + I.undo + '\uc774\uc804 \ubc88\uc5ed\uc73c\ub85c \ub418\ub3cc\ub9ac\uae30</button>';
    h += '<button class="wide" data-act="paraCopy">' + I.copy + '\ubcf5\uc0ac</button>';
    if (it && p._idx != null) h += '<button class="wide" data-act="srcOpen">' + I.aa + '\uc6d0\ubb38 \ubcf4\uace0 \uc6a9\uc5b4 \ucd94\uac00</button>';
    if (it) h += '<button class="wide" data-act="card">' + I.img + '\uc0ac\uc9c4\uc73c\ub85c \uc800\uc7a5</button>';
    if (it && it.v && p._idx != null) h += '<button class="wide" data-act="paraDelAsk">' + I.x + '\uc774 \ubb38\ub2e8 \uc9c0\uc6b0\uae30</button>';
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }
  // \uc6d0\ubb38 \ubcf4\uae30: \uae00\uc790(\uc601\uc5b4\ub294 \ub2e8\uc5b4)\ub97c \ub20c\ub7ec \uc2dc\uc791\uacfc \ub05d\uc744 \uace0\ub974\uba74 \uadf8 \ub9d0\uc744 \ubc88\uc5ed \uc9c0\uce68(\uc6a9\uc5b4\uc9d1)\uc5d0 \ub123\uc744 \uc218 \uc788\uc74c
  var srcSel = null;
  // \ubb38\ub2e8\uc758 \uc6d0\ubb38. \ubc88\uc5ed \uc911\uc5d0 \uc4f4 \uc6d0\ubb38\uc774 \uc788\uc73c\uba74 \uac70\uae30\uc11c, \uc800\uc7a5\ub41c \ubc88\uc5ed\uc73c\ub85c\ub9cc \uc5f0 \ud654(\uc0ac\uc774\ud2b8\uac00 \ub9c9\uc740 \ud654)\ub294 \uc6d0\ubb38 \ud398\uc774\uc9c0\ub97c \ub2e4\uc2dc \ubc1b\uc544\uc11c.
  // \uc904 \uc218\uac00 \ubc88\uc5ed\uacfc \ub531 \ub9de\uc9c0 \uc54a\uc544 \uc704\uce58\ub97c \uc9d0\uc791\ud55c \uacbd\uc6b0\uc5d4 \uc55e\ub4a4 \ubb38\ub2e8\ub3c4 \uac19\uc774 \ubcf4\uc5ec \uc90c (\ud55c \uc904 \uc5b4\uae0b\ub098\ub3c4 \uace0\ub97c \uc218 \uc788\uac8c)
  async function srcLinesOf(it) {
    if (it.ch.lines && it.ch.lines.length) return it.ch.lines;
    if (it._srcLines) return it._srcLines;
    var u = it.ch.url, docs = [];
    if (ckey(u) === ckey(location.href)) docs.push(function () { return new DOMParser().parseFromString(document.documentElement.outerHTML, 'text/html'); });
    docs.push(function () { return getDoc(u); }, function () { return getDocLive(u); });
    for (var i = 0; i < docs.length; i++) {
      try { var L = chapterFull(await docs[i](), u).lines || []; if (L.join('').length > 60) return (it._srcLines = L); } catch (e) { }
    }
    return null;
  }
  // \uc6d0\ubb38 \uc904\uacfc \ubc88\uc5ed \ubb38\ub2e8 \uc787\uae30: \ubc88\uc5ed\uc774 \ubb38\ub2e8\uc744 \ud569\uce58\uac70\ub098 \ub098\ub204\uace0, \uc6d0\ubb38 \ucabd\uc5d0 \uc0ac\uc774\ud2b8 \uc548\ub0b4 \uc904\uc774 \ub07c\uc5b4 \uc788\uc5b4\ub3c4 \ub9de\uac8c.
  // \uc704\uce58 \ube44\uc728\ub85c \uc9d0\uc791\ud558\uba74 \ubb38\ub2e8 \uc218\uac00 \uc870\uae08\ub9cc \ub2ec\ub77c\ub3c4 \ub4a4\ub85c \uac08\uc218\ub85d \uc5c9\ub6b1\ud55c \uc904\uc774 \ub098\uc634 \u2192 \uae38\uc774\uc640 \ub530\uc634\ud45c \uc218\ub85c \uc21c\uc11c\ub97c \uc9c0\ud0a4\uba70 \ub9de\ucd94\uae30 (Gale-Church \ubc29\uc2dd)
  // \ub3cc\ub824\uc8fc\ub294 \uac12: \ubb38\ub2e8\ub9c8\ub2e4 [\uc6d0\ubb38 \uc2dc\uc791 \uc904, \ub05d \uc904(\ud3ec\ud568\ud558\uc9c0 \uc54a\uc74c)]
  function alignSrc(lines, paras) {
    var n = lines.length, m = paras.length;
    function len(t) { return String(t || '').replace(/\s+/g, '').length; }
    function qc(t) { return (String(t || '').match(/[\u201c\u201d"\u300c\u300d\u300e\u300f]/g) || []).length; }
    var ls = lines.map(len), ps = paras.map(len), lq = lines.map(qc), pq = paras.map(qc);
    var sl = ls.reduce(function (a, b) { return a + b; }, 0), sp = ps.reduce(function (a, b) { return a + b; }, 0), r = sp / Math.max(1, sl);
    var W = m + 1, D = new Float64Array((n + 1) * W).fill(Infinity), B = new Int8Array((n + 1) * W);
    var MV = [[1, 1, 0], [2, 1, 1.5], [1, 2, 1.5], [3, 1, 3], [1, 3, 3], [1, 0, 0], [0, 1, 0]];
    D[0] = 0;
    for (var i = 0; i <= n; i++) for (var j = 0; j <= m; j++) {
      var d0 = D[i * W + j]; if (d0 === Infinity) continue;
      for (var k = 0; k < MV.length; k++) {
        var di = MV[k][0], dj = MV[k][1], i2 = i + di, j2 = j + dj; if (i2 > n || j2 > m) continue;
        var cs = 0, ct = 0, qs = 0, qt = 0, x;
        for (x = i; x < i2; x++) { cs += ls[x]; qs += lq[x]; }
        for (x = j; x < j2; x++) { ct += ps[x]; qt += pq[x]; }
        var c;
        if (!dj) c = 2 + Math.sqrt(cs) / 2; // \ubc88\uc5ed\uc5d0 \uc5c6\ub294 \uc6d0\ubb38 \uc904 (\uc0ac\uc774\ud2b8 \uc548\ub0b4\ubb38 \ub4f1)
        else if (!di) c = 2 + Math.sqrt(ct / Math.max(r, 0.1)) / 2; // \uc6d0\ubb38\uc5d0 \uc5c6\ub294 \ubc88\uc5ed \ubb38\ub2e8
        else { var e = r * cs; c = MV[k][2] + 2.5 * Math.abs(ct - e) / Math.sqrt(e + ct + 8) + Math.abs(qs - qt); }
        var v = d0 + c, at = i2 * W + j2;
        if (v < D[at]) { D[at] = v; B[at] = k + 1; }
      }
    }
    var out = new Array(m), ci = n, cj = m;
    while (ci > 0 || cj > 0) {
      var mv = MV[B[ci * W + cj] - 1]; if (!mv) break;
      var pi = ci - mv[0], pj = cj - mv[1];
      for (var y = pj; y < cj; y++) out[y] = [pi, ci];
      ci = pi; cj = pj;
    }
    for (var z = 0; z < m; z++) if (!out[z]) out[z] = [0, 0];
    return out;
  }
  // \ubc88\uc5ed \ubb38\ub2e8 p\uc5d0 \ub9de\ub294 \uc6d0\ubb38 \uc904 \ubc94\uc704 {a, b} (b\ub294 \ud3ec\ud568\ud558\uc9c0 \uc54a\uc74c). \uc904 \uc218\uac00 \uac19\uc73c\uba74 \uc21c\uc11c\ub300\ub85c, \ub2e4\ub974\uba74 \uae38\uc774\ub85c \ub9de\ucda4
  function locate(lines, sib, p) {
    var j = sib.indexOf(p); if (j < 0) j = 0;
    if (lines.length === sib.length) return { a: j, b: j + 1 };
    var al = alignSrc(lines, sib.map(function (x) { return x.textContent; })), r = al[j];
    if (r[1] > r[0]) return { a: r[0], b: r[1] };
    for (var d = 1; d < sib.length; d++) { // \uc6d0\ubb38\uc5d0 \uc9dd\uc774 \uc5c6\ub294 \ubb38\ub2e8: \uc55e\ub4a4 \ubb38\ub2e8\uc758 \uc6d0\ubb38 \uc0ac\uc774 \uc904
      var x = al[j - d], y = al[j + d];
      if (x && x[1] > x[0]) { var i1 = Math.min(lines.length - 1, x[1]); return { a: i1, b: i1 + 1 }; }
      if (y && y[1] > y[0]) { var i2 = Math.max(0, y[0] - 1); return { a: i2, b: i2 + 1 }; }
    }
    return { a: 0, b: 1 };
  }
  // \uc6d0\ubb38 \uc904\uacfc \ub9de\ucd9c \ubc88\uc5ed \ubb38\ub2e8\ub4e4: \ud654\uac00 \ub2e4 \ub05d\ub0ac\uc73c\uba74 \ud654 \uc804\uccb4\ub85c (\uc800\uc7a5\ud560 \ub54c\uc640 \uc9c0\uae08 \ub369\uc5b4\ub9ac \ub098\ub204\ub294 \ubc29\uc2dd\uc774 \ub2ec\ub77c\uc84c\uc5b4\ub3c4 \ub9de\uac8c), \ubc88\uc5ed \uc911\uc774\uba74 \uac19\uc740 \ub369\uc5b4\ub9ac \uc548\uc5d0\uc11c
  function srcSet(it, p, all) {
    if (!it.done && p._grp >= 0 && it.chunks && it.chunks[p._grp] && it.chunks[p._grp].length)
      return { lines: it.chunks[p._grp].filter(function (l) { return !/^\[\uc81c\ubaa9\]/.test(l); }), sib: [].filter.call(it.sec.querySelectorAll('p.tr'), function (x) { return x._grp === p._grp; }) };
    return all && all.length ? { lines: all, sib: [].slice.call(it.sec.querySelectorAll('p.tr')) } : null;
  }
  async function getSrc(it, p) {
    var S = srcSet(it, p, await srcLinesOf(it)); if (!S) return null;
    var r = locate(S.lines, S.sib, p);
    return S.lines.slice(r.a, r.b).join('\n');
  }
  async function openSrc(p) {
    var it = itemOf(p); if (!it) return;
    pn.dataset.mode = 'src';
    pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>\uc6d0\ubb38</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div><div class="empty">\uc6d0\ubb38\uc744 \ubd88\ub7ec\uc624\ub294 \uc911\u2026</div>';
    pn.scrollTop = 0; showSheet();
    var src = await getSrc(it, p);
    if (pn.dataset.mode !== 'src') return;
    if (!src) { pn.querySelector('.empty').textContent = '\uc774 \ubb38\ub2e8\uc758 \uc6d0\ubb38\uc744 \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694.'; return; }
    var en = langOf(src) === 'en', toks = en ? src.split(/(\s+)/) : Array.from(src);
    srcSel = { p: p, toks: toks, a: -1, b: -1, en: en };
    pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>\uc6d0\ubb38</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<div class="srcbox' + (en ? ' en' : '') + '">' + toks.map(function (t, i) { return /^\s+$/.test(t) ? '<span class="sp" data-i="' + i + '">' + t + '</span>' : '<span data-act="srcTok" data-i="' + i + '">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="quote small">' + esc(p.textContent) + '</div>' +
      '<p class="hint">' + (en ? '\ub2e8\uc5b4' : '\uae00\uc790') + '\ub97c \ub20c\ub7ec \uc2dc\uc791\uacfc \ub05d\uc744 \uace0\ub974\uba74 \uadf8 \ub9d0\uc774 \uc544\ub798\uc5d0 \ub4e4\uc5b4\uac00\uc694.</p>' +
      '<div class="glrow"><input class="url glsrc" placeholder="\uc6d0\ubb38 \ub9d0 (\uc608: ' + (en ? 'Empress Dowager' : '\u592a\u7687\u592a\u540e') + ')" autocomplete="off" autocapitalize="off" spellcheck="false"><input class="url glko" placeholder="\uc774\ub807\uac8c \ubc88\uc5ed (\uc608: ' + (en ? '\ud0dc\ud6c4' : '\ud0dc\ud669\ud0dc\ud6c4') + ')" autocomplete="off" enterkeyhint="done"></div>' +
      setChips() +
      '<button class="wide pri" data-act="glAdd">\ubc88\uc5ed \uc9c0\uce68\uc5d0 \ucd94\uac00</button>';
    pn.scrollTop = 0;
  }
  function setChips() { // \ub123\uc744 \uc138\ud2b8 \uace0\ub974\uae30 (\uc138\ud2b8\uac00 \uc5c6\uc73c\uba74 '\uae30\ubcf8' \uc138\ud2b8\ub97c \ub9cc\ub4e4\uc5b4 \ub123\uc74c)
    var sets = glossSets(cfg() || {}); if (!sets.length) return '';
    var cur = prefs.gsel >= 0 && prefs.gsel < sets.length ? prefs.gsel : Math.max(0, sets.findIndex(function (S) { return S.on; }));
    return '<div class="lb">\ub123\uc744 \uc138\ud2b8</div><div class="gchips">' + sets.map(function (S, i) { return '<button data-act="glSet" data-v="' + i + '" class="' + (i === cur ? 'on' : '') + (S.on ? '' : ' off') + '">' + esc(S.n || '\uc774\ub984 \uc5c6\uc74c') + '</button>'; }).join('') +
      '<button data-act="glSet" data-v="-1">' + I.plus + '\uc0c8 \uc138\ud2b8</button></div><input class="url glnew" placeholder="\uc0c8 \uc138\ud2b8 \uc774\ub984 (\uc608: \uad81\uc911 \uce6d\ud638)" autocomplete="off" hidden>';
  }
  function srcPaint() {
    if (!srcSel) return;
    var a = Math.min(srcSel.a, srcSel.b), b = Math.max(srcSel.a, srcSel.b);
    [].forEach.call(pn.querySelectorAll('.srcbox [data-i]'), function (x) { var i = +x.dataset.i; x.classList.toggle('sel', a >= 0 && i >= a && i <= b); });
    var term = a >= 0 ? srcSel.toks.slice(a, b + 1).join('').trim() : '';
    if (srcSel.en) term = term.replace(/^[^\w]+|[^\w]+$/g, '').replace(/['\u2019]s$/, ''); // \uc55e\ub4a4 \ub530\uc634\ud45c, \uc27c\ud45c, \ub9c8\uce68\ud45c\uc640 \uc18c\uc720\uaca9 's \ub5bc\uae30
    var gs = pn.querySelector('.glsrc'), gk = pn.querySelector('.glko'); if (gs) gs.value = term;
    var sb = pn.querySelector('[data-act=glSet].on');
    if (gk && term) { var cur = glossOf(sb ? +sb.dataset.v : 0)[term]; if (cur) gk.value = cur; }
  }
  function glossOf(si) { // \uace0\ub978 \uc138\ud2b8\uc5d0 \uc788\uc73c\uba74 \uadf8 \ubc88\uc5ed, \uc5c6\uc73c\uba74 \ub2e4\ub978 \uc138\ud2b8\uc5d0\uc11c
    var o = {}, sets = glossSets(cfg() || {});
    function take(S) { glossRows(S.t).forEach(function (l) { (glossPairs(l) || []).forEach(function (p) { o[p[0]] = p[1]; }); }); }
    sets.forEach(function (S, i) { if (i !== si) take(S); }); if (sets[si]) take(sets[si]);
    return o;
  }
  function glossAdd(src, ko, si, newName) {
    var C = cfg() || {}, sets = glossSets(C).map(function (x) { return { n: x.n, on: x.on, t: x.t }; });
    if (si < 0 || !sets[si]) { sets.push({ n: newName || (sets.length ? '\uc0c8 \uc138\ud2b8' : '\uae30\ubcf8'), on: 1, t: '' }); si = sets.length - 1; }
    var S = sets[si], rows = [];
    glossRows(S.t).forEach(function (l) { // \uac19\uc740 \ub9d0\uc774 \uc788\uc73c\uba74 \uadf8 \ud56d\ubaa9\ub9cc \ube7c\uace0 \ub098\uba38\uc9c0\ub294 \uadf8\ub300\ub85c \ub460
      var ps = glossPairs(l); if (!ps || !ps.some(function (p) { return p[0] === src; })) { rows.push(l); return; }
      var rest = ps.filter(function (p) { return p[0] !== src; }); if (rest.length) rows.push(rest.map(function (p) { return p[0] + '=' + p[1]; }).join(', '));
    });
    rows.push(src + '=' + ko); S.t = rows.join('\n');
    var wasOff = !S.on; S.on = 1; // \ub123\uc740 \ub9d0\uc740 \ubc14\ub85c \uc4f0\uc774\ub3c4\ub85d \uadf8 \uc138\ud2b8\ub97c \ucf2c
    glossSave(C, sets); prefs.gsel = si; savePrefs();
    return { name: S.n, wasOff: wasOff };
  }
  // \uba54\ub274\uc758 \uc6a9\uc5b4\uc9d1: \uc138\ud2b8\ub9c8\ub2e4 \ucf1c\uace0 \ub044\uae30, \uace0\uce58\uae30, \uc9c0\uc6b0\uae30
  var gOpen = -1, gDelAsk = -1;
  function openGloss(keep) {
    pn.dataset.mode = 'gloss';
    var sets = glossSets(cfg() || {});
    var h = '<div class="grab"></div><div class="hd"><h3>\uc6a9\uc5b4\uc9d1</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<p class="hint">\ucf20 \uc138\ud2b8\ub9cc \ubc88\uc5ed\uc5d0 \uc368\uc694. \uc6d0\ubb38\uc5d0 \ub098\uc624\ub294 \ub9d0\ub9cc \ubcf4\ub0b4\uace0, \uc601\uc5b4 \uc138\ud2b8\ub294 \uc601\uc5b4 \uc18c\uc124\uc5d0\ub9cc \uc911\uad6d\uc5b4 \uc138\ud2b8\ub294 \uc911\uad6d\uc5b4 \uc18c\uc124\uc5d0\ub9cc \uc368\uc11c \ub458 \ub2e4 \ucf1c \ub46c\ub3c4 \uad1c\ucc2e\uc544\uc694.</p>';
    if (!sets.length) h += '<div class="empty">\uc544\uc9c1 \uc138\ud2b8\uac00 \uc5c6\uc5b4\uc694.</div>';
    sets.forEach(function (S, i) {
      var cnt = glossCount(S.t);
      h += '<div class="gsbox' + (S.on ? '' : ' off') + '"><div class="gshd"><button class="gsname" data-act="gsEdit" data-i="' + i + '"><b>' + esc(S.n || '\uc774\ub984 \uc5c6\uc74c') + '</b><span>' + cnt + '\uac1c' + (glossLang(S) ? ', ' + (glossLang(S) === 'en' ? '\uc601\uc5b4' : '\uc911\uad6d\uc5b4') + ' \uc18c\uc124\uc5d0\ub9cc' : '') + '</span></button>' +
        '<button class="gtgb" data-act="gsTog" data-i="' + i + '" aria-label="' + esc(S.n) + (S.on ? ' \ub044\uae30' : ' \ucf1c\uae30') + '"><i class="gtg' + (S.on ? ' on' : '') + '"></i></button></div>';
      if (gOpen === i) h += '<div class="gsed"><input class="url gsn" value="' + esc(S.n || '') + '" placeholder="\uc138\ud2b8 \uc774\ub984" autocomplete="off">' +
        '<textarea class="gst" placeholder="\u592a\u540e=\ud0dc\ud6c4&#10;Empress Dowager=\ud0dc\ud6c4" spellcheck="false" autocapitalize="off">' + esc(S.t || '') + '</textarea>' +
        '<div class="gsbt"><button class="wide pri" data-act="gsSave" data-i="' + i + '">\uc800\uc7a5</button><button class="wide" data-act="gsCopy" data-i="' + i + '">' + I.copy + '\ubcf5\uc0ac</button><button class="wide' + (gDelAsk === i ? ' warn' : '') + '" data-act="gsDel" data-i="' + i + '">' + (gDelAsk === i ? '\ud55c \ubc88 \ub354 \ub204\ub974\uba74 \uc9c0\uc6cc\uc694' : '\uc138\ud2b8 \uc9c0\uc6b0\uae30') + '</button></div></div>';
      h += '</div>';
    });
    h += '<button class="wide" data-act="gsNew">' + I.plus + '\uc0c8 \uc138\ud2b8</button>';
    var st = pn.scrollTop; pn.innerHTML = h; pn.scrollTop = keep ? st : 0;
  }
  function itemOf(node) { for (var i = 0; i < chapters.length; i++) if (chapters[i].sec.contains(node)) return chapters[i]; return null; }
  function setPara(it, p, text) {
    setTr(p, text); p.classList.remove('tr'); void p.offsetWidth; p.classList.add('tr');
    if (it.v && p._idx != null) { it.v.lines[p._idx] = text; cachePut(it.ch.url, it.v, it.ch.id); }
    else (it.pendEd || (it.pendEd = [])).push({ p: p, text: text }); // \uc544\uc9c1 \ubc88\uc5ed \uc911\uc778 \ud654: \ub05d\ub098\uace0 \uc800\uc7a5\ud560 \ub54c \ubc18\uc601
  }
  // \ubc88\uc5ed\uc5d0 \uc11e\uc5ec \ub098\uc628 \uc124\uba85\u00b7\ucd94\ub860 \uac19\uc740 \ubb38\ub2e8\uc744 \uc9c0\uc6c0 (\uc800\uc7a5\ub41c \ubc88\uc5ed\uc5d0\uc11c\ub3c4 \ube60\uc9d0)
  function delParagraph(p) {
    var it = itemOf(p); if (!it || !it.v || p._idx == null) return false;
    var i = p._idx, v = it.v;
    v.lines.splice(i, 1);
    if (v.parts && v.parts.length) { var acc = 0; for (var g = 0; g < v.parts.length; g++) { acc += v.parts[g]; if (i < acc) { v.parts[g]--; break; } } }
    [].forEach.call(it.sec.querySelectorAll('p'), function (x) { if (x._idx != null && x._idx > i) x._idx--; });
    p.remove(); cachePut(it.ch.url, v, it.ch.id);
    return true;
  }
  // \uc608\uc804 \ubc84\uc804\uc774 \ub0a8\uae34 '\u3014\ubc88\uc5ed \ucc28\ub2e8 \u2014 \uc6d0\ubb38\u3015 \u2026' \ubb38\ub2e8: \uc6d0\ubb38 \ubd80\ubd84\ub9cc \ubb38\uc7a5\u00b7\uad6c\uc808\ub85c \ucabc\uac1c \ub2e4\uc2dc \ubc88\uc5ed\ud574\uc11c \ubc14\uafd4 \ub123\uc74c
  var BLKL = /^\u3014\ubc88\uc5ed\s*\ucc28\ub2e8[^\u3015]*\u3015\s*/;
  async function fixBlocked(it) {
    if (!it || !it.v || !it.v.lines || it._fixingBlk) return;
    var ps = [].filter.call(it.sec.querySelectorAll('p.tr'), function (p) { return p._idx != null && BLKL.test(it.v.lines[p._idx] || ''); });
    if (!ps.length) return;
    it._fixingBlk = true;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], src = it.v.lines[p._idx].replace(BLKL, '');
      p.classList.add('busy');
      try { var out = (await fixHan(await translateLines([src], 1, 0.7, null, null, { wid: it.ch.id, learn: {} }), it.ch.id, { bud: { n: 2 } })).join(' ').trim(); if (out && out !== src) setPara(it, p, out); else if (!out) delParagraph(p); } catch (e) { }
      p.classList.remove('busy');
    }
    it._fixingBlk = false;
    toast('\ub9c9\ud614\ub358 \ubb38\ub2e8 ' + ps.length + '\uac1c\ub97c \ub2e4\uc2dc \ubc88\uc5ed\ud588\uc5b4\uc694');
  }
  async function retrParagraph(p) {
    var it = itemOf(p); if (!it) return;
    if (BLKL.test(p.textContent)) { // \ub9c9\ud614\ub358 \ubb38\ub2e8\uc740 \uad50\uc815 \ub300\uc2e0 \ucabc\uac1c\uc11c \ubc88\uc5ed
      p.classList.add('busy');
      try { var o0 = (await fixHan(await translateLines([p.textContent.replace(BLKL, '')], 1, 0.7, null, null, { wid: it.ch.id, learn: {} }), it.ch.id, { bud: { n: 2 } })).join(' '); (p._hist = p._hist || []).push(p.textContent); setPara(it, p, o0); toast('\ub2e4\uc2dc \ubc88\uc5ed\ud588\uc5b4\uc694'); }
      catch (e) { toast('\ub2e4\uc2dc \ubc88\uc5ed\ud558\uc9c0 \ubabb\ud588\uc5b4\uc694: ' + e.message.slice(0, 60)); }
      p.classList.remove('busy'); return;
    }
    var S = srcSet(it, p, await srcLinesOf(it));
    if (!S) { toast('\uc6d0\ubb38\uc744 \ub2e4\uc2dc \ubd88\ub7ec\uc640\uc57c \ud574\uc694. \ud654\ub97c \ub2e4\uc2dc \uc5f0 \ub4a4 \ud574 \uc8fc\uc138\uc694'); return; }
    var r = locate(S.lines, S.sib, p), cur = S.lines.slice(r.a, r.b).join('\n'), prev = S.lines[r.a - 1] || '', next = S.lines[r.b] || '';
    var C = cfg() || {}, win = [prev, cur, next].join('\n');
    var sys = '\ub108\ub294 ' + (langOf(cur) === 'en' ? '\uc601\uc5b4' : '\uc911\uad6d\uc5b4') + ' \uc6f9\uc18c\uc124 \ubc88\uc5ed\uac00\ub2e4. [\uc774 \ubb38\ub2e8 \uc6d0\ubb38]\ub9cc \uc815\ud655\ud558\uace0 \uc790\uc5f0\uc2a4\ub7ec\uc6b4 \ud55c\uad6d\uc5b4 \uc18c\uc124 \ubb38\uccb4\ub85c \ubc88\uc5ed\ud55c\ub2e4. [\uc55e \uc6d0\ubb38]\uacfc [\ub4a4 \uc6d0\ubb38]\uc740 \ud750\ub984\uc744 \uc54c\ub824 \uc8fc\ub824\uace0 \uc900 \uac83\uc774\ub2c8 \ubc88\uc5ed\ud558\uc9c0 \uc54a\ub294\ub2e4. [\uc9c0\uae08 \ubc88\uc5ed]\uc740 \uc0ac\uc6a9\uc790\uac00 \uc5b4\uc0c9\ud558\ub2e4\uace0 \ub2e4\uc2dc \ubc88\uc5ed\ud574 \ub2ec\ub77c\uace0 \ud55c \uac83\uc774\ub2c8, \uac19\uc740 \ubb38\uc7a5\uc744 \uadf8\ub300\ub85c \ub0b4\uc9c0 \ub9d0\uace0 \uc5b4\uc0c9\ud55c \ub0b1\ub9d0\uacfc \uc5b4\uc21c\uc744 \uace0\uccd0 \ud55c\uad6d\uc5b4 \ub3c5\uc790\uac00 \uc790\uc5f0\uc2a4\ub7fd\uac8c \uc77d\ud788\uac8c \uc4f4\ub2e4. \ub0b4\uc6a9\uc774 \ud2c0\ub838\uc744 \uc218\ub3c4 \uc788\uc73c\ub2c8 \uc6d0\ubb38\uc744 \uae30\uc900\uc73c\ub85c \ud55c\ub2e4. \ubc88\uc5ed\ud55c \ubb38\ub2e8 \ud558\ub098\ub9cc \ucd9c\ub825\ud558\uace0 \uc124\uba85\uc740 \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.' +
      (glossText(C, win) ? '\n\n\ub2e4\uc74c \uc6a9\uc5b4\uc9d1\uc744 \ubc18\ub4dc\uc2dc \ub530\ub978\ub2e4. \uc6a9\uc5b4\uc9d1\uc758 \ubc88\uc5ed\uc5b4\ub294 \uc801\ud78c \uadf8\ub300\ub85c \uc4f0\uace0 \uc904\uc774\uac70\ub098 \uc798\ub77c \uc4f0\uc9c0 \uc54a\ub294\ub2e4. \ubc88\uc5ed\uc5b4\uac00 "\uac00", "\uc774"\ub85c \ub05d\ub098\ub3c4 \uadf8\uac83\uc740 \uc870\uc0ac\uac00 \uc544\ub2c8\ub77c \ub0b1\ub9d0\uc758 \uc77c\ubd80\uc774\ub2c8 \uc870\uc0ac\ub294 \uadf8 \ub4a4\uc5d0 \ubd99\uc778\ub2e4(\uc608: \u54c0\u5bb6=\uc560\uac00 \u2192 "\uc560\uac00\ub294", "\uc560\uac00\uc640 \ud568\uaed8". "\uc560\uc640 \ud568\uaed8"\ucc98\ub7fc \uc4f0\uc9c0 \uc54a\ub294\ub2e4).\n' + glossText(C, win) : '') + (namesText(it.ch.id, win) ? '\n\n\uc778\ubb3c \uc774\ub984 \ud45c\uae30(\ubc18\ub4dc\uc2dc \uc774\ub300\ub85c):\n' + namesText(it.ch.id, win) : '');
    var prompt = (prev ? '[\uc55e \uc6d0\ubb38]\n' + prev + '\n\n' : '') + '[\uc774 \ubb38\ub2e8 \uc6d0\ubb38]\n' + cur + (next ? '\n\n[\ub4a4 \uc6d0\ubb38]\n' + next : '') + '\n\n[\uc9c0\uae08 \ubc88\uc5ed]\n' + p.textContent;
    var sibs = [].slice.call(it.sec.querySelectorAll('p.tr')), k = sibs.indexOf(p), near = [sibs[k - 1], sibs[k + 1]].filter(Boolean).map(function (x) { return x.textContent; });
    p.classList.add('busy');
    try {
      var out = '', how = '';
      try {
        out = scrubAll((await callApi(prompt, 0.7, sys, null, null, null, { n: 2 })).split(/\n+/)).join(' ');
        if (out && simKo(out, p.textContent) > 0.85) { // \uac70\uc758 \uadf8\ub300\ub85c \ub0c8\uc73c\uba74 \ud55c \ubc88\ub9cc \ub354, \ud45c\ud604\uc744 \ubc14\uafb8\ub77c\uace0
          var o2 = scrubAll((await callApi(prompt, 1, sys + '\n\n\uc911\uc694: \ubc29\uae08 [\uc9c0\uae08 \ubc88\uc5ed]\uacfc \uac70\uc758 \uac19\uc740 \ubb38\uc7a5\uc744 \ub0c8\ub2e4. \uc6d0\ubb38 \ub73b\uc740 \uc9c0\ud0a4\ub418 \ub0b1\ub9d0\uacfc \ubb38\uc7a5 \uad6c\uc131\uc744 \ubc14\uafd4 \ub354 \uc790\uc5f0\uc2a4\ub7fd\uac8c \ub2e4\uc2dc \uc368\ub77c.', null, null, null, { n: 1 })).split(/\n+/)).join(' ');
          if (o2) out = o2;
          if (simKo(out, p.textContent) > 0.85) throw new Error('\ubaa8\ub378\uc774 \uac70\uc758 \uac19\uc740 \ubc88\uc5ed\ub9cc \ub0b4\uc694. \'\uc6d0\ubb38 \ubcf4\uace0 \uc6a9\uc5b4 \ucd94\uac00\'\ub85c \uc5b4\uc0c9\ud55c \ub9d0\uc758 \ubc88\uc5ed\uc744 \uc815\ud574 \uc8fc\uc138\uc694');
        }
        if (!out) throw new Error('\ubc88\uc5ed \uacb0\uacfc \uc5c6\uc74c (\uac70\uc808 \ubb38\uad6c\ub9cc \ub098\uc634)');
      } catch (e1) { // \ub9c9\ud788\uba74(SAFETY \ub4f1) \uc774 \ubb38\ub2e8\uc758 \uc6d0\ubb38\ub9cc \uace8\ub77c \ubb38\uc7a5\u00b7\uad6c\uc808\ub85c \ucabc\uac1c \ubc88\uc5ed
        if (!blockedErr(e1)) throw e1;
        out = (await fixHan(await translateLines([cur.replace(/\n+/g, ' ')], 1, 0.7, null, null, { wid: it.ch.id, learn: {} }), it.ch.id, { bud: { n: 2 } })).join(' ').trim(); how = ' (\ub9c9\ud600\uc11c \uc798\uac8c \ub098\ub220 \ubc88\uc5ed\ud588\uc5b4\uc694)';
        if (!out) throw new Error('\uc774 \ubb38\ub2e8\uc740 \ubaa8\ub378\uc774 \ub05d\uae4c\uc9c0 \ubc88\uc5ed\uc744 \ub9c9\uc558\uc5b4\uc694');
      }
      // \uc6d0\ubb38 \uc704\uce58\ub97c \uc798\ubabb \uc9da\uc5c8\uc73c\uba74 \uc606 \ubb38\ub2e8\uacfc \uac19\uc740 \ubc88\uc5ed\uc774 \ub098\uc634: \ub611\uac19\uc740 \ubb38\ub2e8\uc774 \ub450 \uac1c \uc0dd\uae30\uc9c0 \uc54a\uac8c \ubc14\uafb8\uc9c0 \uc54a\uc74c
      if (near.some(function (t) { return simKo(out, t) > 0.55; })) throw new Error('\uc606 \ubb38\ub2e8\uacfc \uac19\uc740 \ub0b4\uc6a9\uc774 \ub098\uc640\uc11c \ubc14\uafb8\uc9c0 \uc54a\uc558\uc5b4\uc694');
      out = (await fixHan([out], it.ch.id, { bud: { n: 1 } }))[0] || out;
      (p._hist = p._hist || []).push(p.textContent);
      setPara(it, p, out); toast('\ub2e4\uc2dc \ubc88\uc5ed\ud588\uc5b4\uc694' + how);
    } catch (e) { toast('\ub2e4\uc2dc \ubc88\uc5ed\ud558\uc9c0 \ubabb\ud588\uc5b4\uc694: ' + e.message.slice(0, 60)); }
    p.classList.remove('busy');
  }
  // \ub450 \ud55c\uad6d\uc5b4 \ubb38\ub2e8\uc774 \uc5bc\ub9c8\ub098 \uac19\uc740\uc9c0 (\uae00\uc790 \ub450 \uac1c\uc529 \ubb36\uc740 \uc870\uac01\uc774 \uacb9\uce58\ub294 \ube44\uc728, 0~1)
  function simKo(x, y) {
    function bg(t) { t = String(t || '').replace(/[\s\p{P}\p{S}]/gu, ''); var m = new Map(); for (var i = 0; i < t.length - 1; i++) { var g = t.substr(i, 2); m.set(g, (m.get(g) || 0) + 1); } return { m: m, n: Math.max(0, t.length - 1) }; }
    var A = bg(x), B = bg(y), c = 0; if (!A.n || !B.n) return 0;
    A.m.forEach(function (v, g) { c += Math.min(v, B.m.get(g) || 0); });
    return 2 * c / (A.n + B.n);
  }

  // \uc778\ubb3c \uc774\ub984 \uad50\uc815: \uc6d0\ubb38\uc758 \uc778\uba85 \ud55c\uc790 \u2192 \ud55c\uad6d \ud55c\uc790\uc74c, \ubc88\uc5ed\ubb38\uc5d0\uc11c \uc798\ubabb \uc4f4 \ud45c\uae30(\uc911\uad6d\uc5b4 \ubc1c\uc74c \ub4f1)\ub97c \ucc3e\uc544 \ubc14\uafc8 (\ub2e4\uc2dc \ubc88\uc5ed\ud558\uc9c0 \uc54a\uace0 \uae00\uc790\ub9cc \uad50\uccb4)
  function replAll(t, map) { var n = 0; Object.keys(map).forEach(function (w) { var parts = t.split(w); if (parts.length > 1) { n += parts.length - 1; t = parts.join(map[w]); } }); return { t: t, n: n }; }
  async function fixNames(it, btn) {
    if (!it || !it.v) return;
    btn && (btn.disabled = true, btn.classList.add('busy')); toast('\uc778\ubb3c \uc774\ub984\uc744 \ud655\uc778\ud558\ub294 \uc911');
    var known = namesText(it.ch.id);
    var srcL = (await srcLinesOf(it)) || []; // \uc800\uc7a5\ub41c \ubc88\uc5ed\uc73c\ub85c\ub9cc \uc5f0 \ud654\ub294 \uc6d0\ubb38\uc744 \ub2e4\uc2dc \ubc1b\uc544 \uc634
    var isEn = langOf(srcL.slice(0, 40).join(' ')) === 'en';
    var sys = isEn ? '\ub108\ub294 \uc601\uc5b4 \uc18c\uc124\uc758 \ud55c\uad6d\uc5b4 \ubc88\uc5ed \uad50\uc815\uac00\ub2e4. [\uc6d0\ubb38]\uc5d0 \ub098\uc624\ub294 \uc0ac\ub78c \uc774\ub984\uc744 \ubaa8\ub450 \ucc3e\uc544 \ud55c\uae00 \ud45c\uae30\ub97c \uc815\ud55c\ub2e4. ' +
      '\uc11c\uc591 \uc774\ub984\uc740 \uc678\ub798\uc5b4 \ud45c\uae30\ubc95\ub300\ub85c \uc4f4\ub2e4(\uc608: Arthur\u2192\uc544\uc11c, Elizabeth\u2192\uc5d8\ub9ac\uc790\ubca0\uc2a4). \uc911\uad6d\uc5b4 \ubcd1\uc74c\uc73c\ub85c \uc801\ud78c \uc774\ub984\uc740 \uc6d0\ub798 \ud55c\uc790\ub97c \uc9d0\uc791\ud574 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc4f0\uace0, \uc911\uad6d\uc5b4 \ubc1c\uc74c\ub300\ub85c \uc74c\ucc28\ud558\uc9c0 \uc54a\ub294\ub2e4(\uc608: Mao Zedong\u2192\ubaa8\ud0dd\ub3d9, Cao Cao\u2192\uc870\uc870, Zhen Huan\u2192\uacac\ud658\uc774\uc9c0 \ub9c8\uc624\uca4c\ub465, \ucc28\uc624\ucc28\uc624, \uc804\ud658\uc774 \uc544\ub2c8\ub2e4). ' +
      '[\ubc88\uc5ed]\uc5d0 \uc774\ubbf8 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc4f4 \ud45c\uae30\uac00 \uc788\uc73c\uba74 \uadf8 \ud45c\uae30\ub97c \ub530\ub978\ub2e4. ' +
      '\uadf8\ub9ac\uace0 [\ubc88\uc5ed]\uc5d0\uc11c \uadf8 \uc0ac\ub78c\uc774 \ub2e4\ub978 \ud45c\uae30(\uc911\uad6d\uc5b4 \ubc1c\uc74c \uc74c\ucc28, \ub2e4\ub978 \uc74c\ucc28, \uc624\ud0c0, \uc601\uc5b4 \uadf8\ub300\ub85c \ub4f1)\ub85c \uc4f0\uc778 \uacf3\uc744 \ucc3e\ub294\ub2e4. \ubc88\uc5ed\ubb38\uc5d0 \uc2e4\uc81c\ub85c \uc788\ub294 \uc798\ubabb\ub41c \ud45c\uae30\ub9cc wrong\uc5d0 \ub123\ub294\ub2e4. ' +
      '\uc124\uba85 \uc5c6\uc774 JSON \ud55c \uc904\ub9cc \ucd9c\ub825\ud55c\ub2e4: {"names":[{"zh":"Mao Zedong","ko":"\ubaa8\ud0dd\ub3d9","wrong":["\ub9c8\uc624\uca4c\ub465"]}]}' + (known ? '\n\n\uc774\ubbf8 \uc815\ud574 \ub454 \ud45c\uae30(\uadf8\ub300\ub85c \ub530\ub978\ub2e4):\n' + known : '')
      : '\ub108\ub294 \uc911\uad6d\uc5b4 \uc18c\uc124\uc758 \ud55c\uad6d\uc5b4 \ubc88\uc5ed \uad50\uc815\uac00\ub2e4. [\uc6d0\ubb38]\uc5d0 \ub098\uc624\ub294 \uc0ac\ub78c \uc774\ub984(\uc131+\uc774\ub984, \uc774\ub984, \ud638\uce6d\ucc98\ub7fc \uc4f0\uc778 \uc774\ub984)\uc744 \ubaa8\ub450 \ucc3e\uc544 \ud55c\uad6d \ud55c\uc790\uc74c \ud45c\uae30\ub97c \uc815\ud55c\ub2e4(\uc608: \u5433\u79cb\u82f1\u2192\uc624\ucd94\uc601, \u5468\u5bb6\u68df\u2192\uc8fc\uac00\ub3d9). ' +
      '\uadf8\ub9ac\uace0 [\ubc88\uc5ed]\uc5d0\uc11c \uadf8 \uc0ac\ub78c\uc774 \ub2e4\ub978 \ud45c\uae30(\uc911\uad6d\uc5b4 \ubc1c\uc74c \uc74c\ucc28, \uc798\ubabb \uc77d\uc740 \ud55c\uc790\uc74c, \uc624\ud0c0 \ub4f1)\ub85c \uc4f0\uc778 \uacf3\uc744 \ucc3e\ub294\ub2e4. \ubc88\uc5ed\ubb38\uc5d0 \uc2e4\uc81c\ub85c \uc788\ub294 \uc798\ubabb\ub41c \ud45c\uae30\ub9cc wrong\uc5d0 \ub123\ub294\ub2e4. ' +
      '\uc124\uba85 \uc5c6\uc774 JSON \ud55c \uc904\ub9cc \ucd9c\ub825\ud55c\ub2e4: {"names":[{"zh":"\u5433\u79cb\u82f1","ko":"\uc624\ucd94\uc601","wrong":["\uc6b0\ucd94\uc789"]}]}' + (known ? '\n\n\uc774\ubbf8 \uc815\ud574 \ub454 \ud45c\uae30(\uadf8\ub300\ub85c \ub530\ub978\ub2e4):\n' + known : '');
    var prompt = '[\uc6d0\ubb38]\n' + srcL.join('\n').slice(0, 14000) + '\n\n[\ubc88\uc5ed]\n' + it.v.lines.join('\n').slice(0, 16000);
    try {
      var raw = await callApi(prompt, 0.1, sys, null, null, null, { n: 2 }), j;
      try { j = JSON.parse(raw.replace(/^[\s\S]*?(\{[\s\S]*\})[\s\S]*$/, '$1')); } catch (e) { throw new Error('\ub2f5\uc744 \uc77d\uc9c0 \ubabb\ud588\uc5b4\uc694'); }
      var map = {}, learn = {}, pairs = [];
      (j.names || []).forEach(function (x) {
        if (!x || !x.zh || !x.ko) return; learn[x.zh] = x.ko;
        (x.wrong || []).forEach(function (w) { w = String(w).trim(); if (w.length >= 2 && w !== x.ko && !/\s/.test(w) && x.ko.indexOf(w) < 0) { map[w] = x.ko; pairs.push(w + '\u2192' + x.ko); } });
      });
      saveNames(it.ch.id, learn, true);
      if (!pairs.length) { toast('\uace0\uce60 \uc774\ub984\uc774 \uc5c6\uc5b4\uc694. \uc774\ub984\ud45c\ub294 \uc800\uc7a5\ud588\uc5b4\uc694'); return; }
      // \uc9c0\uae08 \ud654 + \uc774 \uc791\ud488\uc758 \ub2e4\ub978 \ubc88\uc5ed\ub41c \ud654\uc5d0\ub3c4 \uac19\uc740 \uad50\uccb4\ub97c \uc801\uc6a9 (\ub2e4\uc2dc \ubc88\uc5ed \uc5c6\uc774)
      var total = 0, IX = cIndex();
      Object.keys(IX).forEach(function (k) {
        if (IX[k].w !== it.ch.id) return; var v = cacheGet(k); if (!v || !v.lines) return;
        var ch = 0; v.lines = v.lines.map(function (l) { var r = replAll(l, map); ch += r.n; return r.t; }); var tr = replAll(v.title || '', map); v.title = tr.t;
        if (ch || tr.n) { cachePut(k, v, it.ch.id); total += ch; }
      });
      chapters.forEach(function (c) {
        if (c.ch.id !== it.ch.id || !c.v) return;
        var fresh = cacheGet(c.ch.url); if (fresh && fresh.lines) c.v = fresh;
        [].forEach.call(c.sec.querySelectorAll('p.tr'), function (p) { var r = replAll(p.textContent, map); if (r.n) setTr(p, r.t); });
        if (c.v.title) setTitle(c, c.v.title);
      });
      toast('\uc774\ub984 ' + pairs.length + '\uac1c \uace0\ucce4\uc5b4\uc694 (' + total + '\uacf3): ' + pairs.slice(0, 3).join(', ') + (pairs.length > 3 ? ' \u2026' : ''));
    } catch (e) { toast('\uc778\ubb3c \uc774\ub984\uc744 \uace0\uce58\uc9c0 \ubabb\ud588\uc5b4\uc694: ' + String(e.message).slice(0, 50)); }
    finally { btn && (btn.disabled = false, btn.classList.remove('busy')); }
  }
  // \uc791\ud488\ubcc4 \uc778\ubb3c \uc774\ub984\ud45c \ud3b8\uc9d1
  function openNames(id) {
    var N = namesOf(id); workId0 = id; pn.dataset.mode = 'names';
    var h = '<div class="grab"></div><div class="hd"><button class="bk" data-act="namesBack" data-id="' + esc(id) + '" aria-label="\ub4a4\ub85c">' + I.back + '</button><h3>\uc778\ubb3c \uc774\ub984</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<p class="hint">\ud55c \uc904\uc5d0 \ud558\ub098\uc529 "\uc6d0\ubb38 \uc774\ub984=\ud55c\uae00"\ub85c \uc801\uc5b4\uc694. \ubc88\uc5ed\ud560 \ub54c\uc640 \uc778\ubb3c \uc774\ub984 \uad50\uc815\ud560 \ub54c \uc774 \ud45c\uae30\ub97c \uadf8\ub300\ub85c \uc368\uc694.</p>' +
      '<textarea class="namesin" rows="10" spellcheck="false" placeholder="\u5433\u79cb\u82f1=\uc624\ucd94\uc601&#10;Mao Zedong=\ubaa8\ud0dd\ub3d9">' + esc(Object.keys(N).map(function (k) { return k + '=' + N[k]; }).join('\n')) + '</textarea>' +
      '<button class="wide pri" data-act="namesSave" data-id="' + esc(id) + '">\uc800\uc7a5</button>';
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }

  // ===================== \ud654 \ud45c\uc2dc =====================
  var pending = {}, chapters = [], appending = false;
  function startTranslate(ch, keep, title, limit) {
    if (!pending[ch.url]) pending[ch.url] = { ch: ch, parts: {}, title: null, done: null, subs: [], psubs: [], ctl: { keep: keep, title: title, limit: limit }, t0: Date.now() };
    var P = pending[ch.url];
    P.ctl.onPartial = function (ci, txt) { P.lastProg = Date.now(); P.psubs.forEach(function (f) { f(ci, txt); }); };
    if (!P.done) {
      P.done = translate(ch, function (ci, ls, t) { P.title = t; P.parts[ci] = ls; P.lastProg = Date.now(); P.subs.forEach(function (f) { f(ci, ls, t); }); }, P.ctl);
      P.done.then(function () { P.finished = true; }, function () { P.finished = true; });
    }
    return P;
  }
  // \ubbf8\ub9ac \ubc88\uc5ed: 0 \ub054 \u00b7 1 \uc55e\ubd80\ubd84\ub9cc \u00b7 2 \uc804\uccb4
  function preLimit() { if (syncPrefs() && !prefs.pre) stopPre(); return prefs.pre === 2 ? null : prefs.pre === 0 ? 0 : 1; } // \ub2e4\ub978 \ud0ed\uc5d0\uc11c \ubc14\uafbc \uc124\uc815\ub3c4 \ubc14\ub85c
  // \ubbf8\ub9ac \ubc88\uc5ed\uc744 \uaed0\uc744 \ub54c: \uc544\uc9c1 \ud654\uba74\uc5d0 \uc5c6\ub294 \ud654\uc758 \ubc88\uc5ed(\ubbf8\ub9ac \ubc88\uc5ed)\uc744 \uba48\ucda4. \ub2e4\uc74c \ud654\ub85c \ub118\uc5b4\uac00\uba74 \uadf8\ub54c \ucc98\uc74c\ubd80\ud130 \ubc88\uc5ed
  // \ub098\ub25c \ud654(1\ud398\uc774\uc9c0, 2\ud398\uc774\uc9c0\u2026)\uc758 \uc55e\ucabd \ud398\uc774\uc9c0\uc778\ub370 \ubc14\ub85c \ub4a4\uc5d0 \ub2e4\uc74c \ud398\uc774\uc9c0\uac00 \uc544\ub2cc \ub2e4\ub978 \ud654\uac00 \uc788\uc73c\uba74(\uc608\uc804 \ubc84\uc804\uc774 \uac74\ub108\ub6f4 \uacbd\uc6b0, \ub2e4\uc2dc \ubc88\uc5ed\ud55c \uacbd\uc6b0) \ube60\uc9c4 \ud398\uc774\uc9c0\ub97c \uadf8 \uc0ac\uc774\uc5d0 \ucc44\uc6c0
  function fillPages(item) {
    var i = chapters.indexOf(item), ch = item.ch;
    if (i < 0 || i === chapters.length - 1 || item._filling || !ch.next || !ch.part || !(ch.part[0] < ch.part[1])) return;
    if (ckey(chapters[i + 1].ch.url) === ckey(ch.next)) return;
    item._filling = 1;
    prefetch(ch.next, null, false, true, ch).then(function (nch) {
      item._filling = 0;
      if (!nch || nch.err || chapters.indexOf(item) < 0 || chapters.some(function (c) { return ckey(c.ch.url) === ckey(nch.url); })) return;
      show(nch, null, null, null, item);
    });
  }
  function stopPre() { Object.keys(pending).forEach(cancelPre); }
  function cancelPre(u) {
    var P = u && pending[u]; if (!P || P.finished || chapters.some(function (c) { return c.ch.url === u; })) return;
    P.ctl.cancel = true; delete pending[u];
  }
  // \ub9c8\uc9c0\ub9c9 \ud654\uc758 \ub2e4\uc74c \ud654\ub97c \uc9c0\uae08 \uc124\uc815\ub300\ub85c \ubbf8\ub9ac \ubc88\uc5ed. \ubbf8\ub9ac \ubc88\uc5ed\uc744 \ucf30\uc744 \ub54c, \ubaa9\ucc28\ub97c \uc77d\uace0 \ub2e4\uc74c \ud654 \uc8fc\uc18c\uac00 \ubc14\ub00c\uc5c8\uc744 \ub54c
  // (\uc608\uc804\uc5d4 \uc8fc\uc18c\uac00 \ubc14\ub00c\uba74 \ubbf8\ub9ac \ubc1b\uc544 \ub454 \uac83\ub9cc \ubc84\ub9ac\uace0 \uc0c8\ub85c \uc2dc\uc791\ud558\uc9c0 \uc54a\uc544\uc11c, \uc774\uc5b4 \uc77d\uae30\uac00 \uaebc\uc838 \uc788\uc73c\uba74 \ubbf8\ub9ac \ubc88\uc5ed\uc774 \uc548 \ub410\uc74c)
  function kickPre() {
    var L = lastItem(); if (!L || !L.done || L.isLast || !L.ch.next) return;
    var lim = preLimit();
    if (!L.nextP) { L.nextP = prefetch(L.ch.next, lim, true, L.forceNext, L.ch); L.forceNext = false; return; }
    if (lim !== 0) L.nextP.then(function (ch) { if (ch && !ch.err && ch.url && !pending[ch.url]) startTranslate(ch, null, null, lim); });
  }
  // \ubc88\uc5ed \uc911\uc5d0 \uba48\ucdc4\uc744 \ub54c: \ub05d\ub09c \ubd80\ubd84\uc740 \uc0b4\ub9ac\uace0 \ub098\uba38\uc9c0\ub9cc \uc0c8\ub85c \uc2dc\uc791
  function restartTranslate(item) {
    var old = pending[item.ch.url], keep = {}, title = null;
    if (old) { old.ctl.cancel = true; keep = old.parts || {}; title = old.title; }
    delete pending[item.ch.url];
    return show(item.ch, item, keep, title);
  }
  // \ud398\uc774\uc9c0\ub97c '\uc9c4\uc9dc\ub85c' \uc5f4\uc5b4\uc11c(\uc228\uae34 \ucc3d) \uc790\ubc14\uc2a4\ud06c\ub9bd\ud2b8\uac00 \uadf8\ub9b0 \ub4a4\uc758 \ubaa8\uc2b5\uc744 \uac00\uc838\uc634
  // \uc6d0\ubcf8 HTML\uc5d0 \ubcf8\ubb38\uc774\ub098 \ub2e4\uc74c \ud654 \ubc84\ud2bc\uc774 \uc5c6\ub294 \uc0ac\uc774\ud2b8(\uc2a4\ud06c\ub9bd\ud2b8\ub85c \uadf8\ub9ac\ub294 \uc0ac\uc774\ud2b8)\uc6a9
  // minWait: \ub2e4 \uadf8\ub824\uc9c4 \ub4a4\uc5d0\ub3c4 \uc774\ub9cc\ud07c\uc740 \uae30\ub2e4\ub9bc (\uc2a4\ud06c\ub9bd\ud2b8\uac00 \ubc84\ud2bc \uc8fc\uc18c\ub97c \ub2a6\uac8c \ub123\ub294 \uc0ac\uc774\ud2b8)
  function getDocLive(url, minWait) {
    return new Promise(function (res, rej) {
      var f = document.createElement('iframe'), t0 = Date.now(), fin = false, lastHl = -1, lastCh = Date.now();
      f.__nvKeep = 1;
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      f.style.cssText = 'position:fixed;left:-10000px;top:0;width:420px;height:900px;border:0;visibility:hidden';
      function snap() {
        try { var d = f.contentDocument; try { visualOrder(findBody(d)); } catch (x) { } return d && d.documentElement ? new DOMParser().parseFromString(d.documentElement.outerHTML, 'text/html') : null; } catch (e) { return null; }
      }
      function end(d) { if (fin) return; fin = true; clearInterval(iv); setTimeout(function () { f.remove(); }, 50); d ? res(d) : rej(new Error('\ud398\uc774\uc9c0\ub97c \uc5f4\uc9c0 \ubabb\ud588\uc5b4\uc694')); }
      var iv = setInterval(function () {
        var d; try { d = f.contentDocument; } catch (e) { d = null; }
        var ready = d && d.readyState !== 'loading' && d.location && d.location.href !== 'about:blank';
        if (ready) {
          var ok = false;
          try {
            var b = findBody(d), hl = b ? hanLen(lines(b).join('')) : 0, el2 = Date.now() - t0, nx = hl ? findLink(d, url, 'next', linkCands(d, url)) : null;
            // \uc9e7\uc740 \ud654(\ud55c\ub450 \ubb38\uc7a5)\ub3c4 \ub108\ubb34 \uc624\ub798 \uae30\ub2e4\ub9ac\uc9c0 \uc54a\uac8c: \ub2e4 \ubd88\ub7ec\uc628 \ub4a4 \uc7a0\uae50\ub9cc \ub354 \ubcf4\uace0 \ub118\uc5b4\uac10
            if (hl !== lastHl) { lastHl = hl; lastCh = Date.now(); }
            var calm = Date.now() - lastCh; // \uae00\uc790 \uc218\uac00 \ud55c\ub3d9\uc548 \uadf8\ub300\ub85c\uba74 \ub2e4 \uadf8\ub824\uc9c4 \uac83
            ok = hl > 150 ? (nx || el2 > 3000) : hl >= 4 && d.readyState === 'complete' && calm > 2500 && (nx ? el2 > 5000 : el2 > 8000);
            if (ok && minWait && (el2 < minWait || d.readyState !== 'complete')) ok = false;
          } catch (e) { }
          if (ok) return end(snap());
        }
        if (Date.now() - t0 > 15000) end(ready ? snap() : null);
      }, 400);
      f.src = url;
      document.documentElement.appendChild(f);
    });
  }
  // \uc8fc\uc18c \uaddc\uce59\uc73c\ub85c \uc774\uc6c3 \ud654 \ucd94\uce21: 1\ud654\u21922\ud654 \uc8fc\uc18c\uc758 \uc22b\uc790 \ucc28\uc774\ub97c \uae30\uc5b5\ud574 \ub450\uc5c8\ub2e4\uac00 \ub2e4\uc74c\uc5d0 \uc801\uc6a9
  function urlTokens(u) { return String(u).split(/(\d+)/); }
  function recordPattern(a, b) {
    var A = urlTokens(a), B = urlTokens(b);
    if (A.length !== B.length) return;
    var diff = [];
    for (var i = 1; i < A.length; i += 2) if (A[i] !== B[i]) diff.push(i);
    for (i = 0; i < A.length; i += 2) if (A[i] !== B[i]) return; // \uc22b\uc790 \ub9d0\uace0 \ub2e4\ub978 \ubd80\ubd84\uc774 \ub2e4\ub974\uba74 \uaddc\uce59 \uc5c6\uc74c
    if (diff.length !== 1) return;
    var d = +B[diff[0]] - +A[diff[0]];
    if (d === 0 || Math.abs(d) > 1000) return;
    var P = gget('pat', {}) || {}; P[hostOf(a)] = { n: A.length, pos: A.length - diff[0], d: d }; gset('pat', P);
  }
  function guessUrl(u, kind) {
    var p = (gget('pat', {}) || {})[hostOf(u)]; if (!p) return null;
    var T = urlTokens(u); if (T.length !== p.n) return null;
    var i = T.length - p.pos, v = +T[i] + (kind === 'next' ? p.d : -p.d);
    if (!(i % 2) || v < 0) return null;
    var str = String(v); if (T[i].length > str.length && T[i][0] === '0') str = (Array(T[i].length + 1).join('0') + str).slice(-T[i].length);
    T[i] = str; return T.join('');
  }
  // \uac19\uc740 \ud654\uac00 \ub2e4\uc2dc \ub098\uc624\ub294\uc9c0 \ud655\uc778\uc6a9 \uc9c0\ubb38 (\uc8fc\uc18c\uac00 \ub2ec\ub77c\ub3c4 \ub0b4\uc6a9\uc774 \uac19\uc73c\uba74 \uac19\uc740 \ud654)
  function fpOf(lines) { return lines.length + ':' + lines.slice(0, 3).join('').slice(0, 120) + '|' + lines.slice(-2).join('').slice(-60); }
  function looksLikeList(lines) { // \ubaa9\ucc28\u00b7\uc791\ud488 \uc18c\uac1c \ud398\uc774\uc9c0\ub97c \ud654\ub85c \ucc29\uac01\ud558\uc9c0 \uc54a\uac8c
    if (lines.length < 8) return false;
    var n = lines.filter(function (l) { return l.length < 60 && /^\s*(\u7b2c\s*[\d\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343\u96f6\u3007\u4e24]+\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71]|(chapter|ch|episode)\.?\s*\d+|\d{1,4}([\.\u3001\s]|$))/i.test(l); }).length;
    return n / lines.length > 0.5;
  }
  // \uc0ac\uc774\ud2b8\uac00 \ub9c9\uc544\ub3c4(403 \ub4f1) \uc774\ubbf8 \ubc88\uc5ed\ud574 \ub454 \ud654\ub294 \uc800\uc7a5\ub41c \ubc88\uc5ed\uc73c\ub85c \ubc14\ub85c \ubcf4\uc5ec \uc90c. \uc774\uc804\u00b7\ub2e4\uc74c \ud654\ub294 \uc8fc\uc18c \uaddc\uce59\uc774\ub098 \ubaa9\ucc28\ub85c \ucc3e\uc74c
  function cachedOnly(url, limit) {
    var e = cacheHas(url); if (!e || idxBad(ckey(url))) return null;
    if (limit === undefined && arguments.length < 2) return true;
    var L = libAll(), w = e.w && L[e.w] || {};
    var ch = { url: url, id: e.w || workKey(url, w.book || '', w.toc), book: w.book || '', toc: w.toc || null, title: e.t || '', lines: [], links: [], cachedOnly: 1 };
    var gn = guessUrl(url, 'next'), gp = guessUrl(url, 'prev'); if (gn) { ch.next = gn; ch.guessed = 1; } if (gp) ch.prev = gp;
    ch.fp = 'c:' + ckey(url);
    if (limit !== 0) startTranslate(ch, null, null, limit);
    return ch;
  }
  // from: \uc774 \uc8fc\uc18c\ub85c \uc624\uac8c \ud55c \uc55e \ud654(\ub098\ub25c \ud654\uc758 \uc55e \ud398\uc774\uc9c0\uba74, \ubc1b\uc544 \uc628 \uac8c \uc815\ub9d0 \uadf8\ub2e4\uc74c \ud398\uc774\uc9c0\uc778\uc9c0 \ud655\uc778)
  async function prefetch(url, limit, asNext, force, from) {
    if (asNext && !force && chapters.some(function (c) { return ckey(c.ch.url) === ckey(url) || (c.ch.toc && ckey(c.ch.toc) === ckey(url)); }))
      return { err: new Error('\ub9c8\uc9c0\ub9c9 \ud654\uc778 \uac83 \uac19\uc544\uc694'), last: true }; // \ub2e4\uc74c \ud654 \ub9c1\ud06c\uac00 \uc9c0\uae08 \ud654\ub098 \ubaa9\ucc28\ub97c \uac00\ub9ac\ud0b4
    try {
      var ch = null, err = null;
      try { ch = chapterFull(await getDoc(url), url); } catch (e) { err = e; }
      if (ch && ch.pageImg) { // \uadf8\ub9bc '\ub2e4\uc74c \ud398\uc774\uc9c0' \ubc84\ud2bc\uc758 \uc9c4\uc9dc \uc8fc\uc18c\ub294 \ud398\uc774\uc9c0\ub97c \uc2e4\uc81c\ub85c \uc5f4\uc5b4\uc57c \ub098\uc634
        try { var lv = chapterFull(await getDocLive(url, 2500), url); if (lv.lines.length) ch = lv; else throw 0; }
        catch (e) { ch.next = ch.next0; ch.part = null; ch.pageImg = false; } // \ubabb \uc5f4\uba74 \ud398\uc774\uc9c0\ub294 \ud3ec\uae30\ud558\uace0 \ub2e4\uc74c \ud654\ub85c (\uc5c9\ub6b1\ud55c \ud654\ub85c \uac00\uc9c0 \uc54a\uac8c)
      }
      if (ch && from && from.part && from.part[0] < from.part[1] && !(ch.title === from.title && (!ch.part || ch.part[0] === from.part[0] + 1))) {
        // \uc55e \ud398\uc774\uc9c0\uc758 '\ub2e4\uc74c \ud398\uc774\uc9c0' \uc8fc\uc18c\uac00 \uc5c9\ub6b1\ud55c \ud654\ub85c \uac14\uc74c: \uc55e \ud398\uc774\uc9c0\ub97c \uc2e4\uc81c\ub85c \uc5f4\uc5b4 \ubc84\ud2bc \uc8fc\uc18c\ub97c \ub2e4\uc2dc \uc77d\uc74c (\uc2a4\ud06c\ub9bd\ud2b8\uac00 \uc8fc\uc18c\ub97c \ub123\ub294 \uc0ac\uc774\ud2b8)
        var fl = null; try { fl = chapterFull(await getDocLive(from.url, 2500), from.url); } catch (e) { }
        if (fl && fl.next && ckey(fl.next) !== ckey(url) && fl.part && fl.part[0] < fl.part[1]) { from.next = fl.next; return prefetch(fl.next, limit, asNext, force, null); }
        from.part = null; // \uadf8\ub798\ub3c4 \uc548 \ub418\uba74 \ud398\uc774\uc9c0\ub294 \ud3ec\uae30\ud558\uace0 \ubaa9\ucc28 \uc21c\uc11c\ub300\ub85c
        return { err: new Error('\ub2e4\uc74c \ud398\uc774\uc9c0\ub97c \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694'), last: true };
      }
      if (!ch && cachedOnly(url)) return cachedOnly(url, limit); // \ub9c9\ud614\uc5b4\ub3c4 \ubc88\uc5ed\ud574 \ub454 \ud654\uba74 \uae30\ub2e4\ub9ac\uc9c0 \uc54a\uace0 \ubc14\ub85c (\uc774\uc804 \ud654, \ub2e4\uc74c \ud654\ub3c4)
      // \uc6d0\ubcf8\uc5d0 \ubcf8\ubb38\uc774 \uc5c6\uac70\ub098 \ub2e4\uc74c \ud654 \ub9c1\ud06c\uac00 \uc5c6\uc73c\uba74, \uc9c4\uc9dc\ub85c \uc5f4\uc5b4\uc11c \ub2e4\uc2dc \ud655\uc778
      if (!ch || !ch.next || hanLen(ch.lines.join('')) < 200) {
        try {
          var ch2 = chapterFull(await getDocLive(url), url);
          if (!ch || hanLen(ch2.lines.join('')) >= hanLen(ch.lines.join(''))) ch = ch2;
          else { ch.next = ch.next || ch2.next; ch.prev = ch.prev || ch2.prev; ch.links = ch2.links.length > ch.links.length ? ch2.links : ch.links; ch.toc = ch.toc || ch2.toc; }
        } catch (e2) { if (!ch) throw err || e2; }
      }
      // \ud55c\ub450 \ubb38\uc7a5\ubfd0\uc778 \uc9e7\uc740 \ud654(\ub098\ub220\uc9c4 \ud398\uc774\uc9c0\uc758 \ub05d \ub4f1)\ub294 \uc815\uc0c1. \uc774\uc804/\ub2e4\uc74c \ud654 \ub9c1\ud06c\ub3c4 \uc5c6\uc774 \uae00\uc774 \uac70\uc758 \uc5c6\uc744 \ub54c\ub9cc \ub9c9\ud78c \ud398\uc774\uc9c0\ub85c \ubd04
      var hl = hanLen(ch.lines.join(''));
      if ((hl < 4 || (hl < 30 && ch.lines.join('').length < 60 && !ch.next && !ch.prev)) && cachedOnly(url)) return cachedOnly(url, limit);
      if (hl < 4 || (hl < 30 && ch.lines.join('').length < 60 && !ch.next && !ch.prev)) {
        var ee = new Error('\ubcf8\ubb38\uc744 \ubd88\ub7ec\uc624\uc9c0 \ubabb\ud588\uc5b4\uc694. \uc0ac\uc774\ud2b8\uac00 \uc7a0\uc2dc \ub9c9\uc558\uac70\ub098 \uc778\uc99d \ud654\uba74\uc774 \ub5b4\uc744 \uc218 \uc788\uc5b4\uc694'); ee.empty = true; throw ee;
      }
      if (!ch.title) { // \uc81c\ubaa9\uc744 \ubabb \uc77d\uc5c8\uc73c\uba74: \ub2e4\uc74c \ud654\ub85c \ubd88\ub7ec\uc628 \uacbd\uc6b0 \uc55e \ud654 \ubc88\ud638 + 1
        var pv = asNext && chapters[chapters.length - 1], pn0 = pv ? chNum(pv.title || '') : null;
        ch.title = pn0 != null && pn0 >= 1 && pn0 % 1 === 0 ? '\u7b2c' + (pn0 + 1) + '\u7ae0' : '';
      }
      if (!ch.next) { var g = guessUrl(url, 'next'); if (g) { ch.next = g; ch.guessed = 1; } }
      if (!ch.prev) { var gp = guessUrl(url, 'prev'); if (gp) ch.prev = gp; }
      ch.fp = fpOf(ch.lines);
      if (asNext && !force) { // \ub2e4\uc74c \ud654\ub85c \ubd88\ub7ec\uc628 \uacbd\uc6b0: \uc774\ubbf8 \ubcf8 \ud654\uc774\uac70\ub098 \ubaa9\ucc28 \ud398\uc774\uc9c0\uba74 '\ub9c8\uc9c0\ub9c9 \ud654' (\uc9c1\uc811 \uace0\ub978 \ub9c1\ud06c\uba74 \uadf8\ub300\ub85c \ubbff\uc74c)
        var dup = chapters.some(function (c) { return c.fp === ch.fp || ckey(c.ch.url) === ckey(ch.url) || (c.ch.toc && ckey(c.ch.toc) === ckey(ch.url)); });
        if (!siteNotice(ch.lines) && (dup || looksLikeList(ch.lines))) return { err: new Error('\ub9c8\uc9c0\ub9c9 \ud654\uc778 \uac83 \uac19\uc544\uc694'), last: true };
      }
      if (limit !== 0) startTranslate(ch, null, null, limit); return ch;
    }
    catch (e) { var co = cachedOnly(url) ? cachedOnly(url, limit) : null; return co || { err: e }; } // \uc0ac\uc774\ud2b8\uac00 \ub9c9\uc544\ub3c4 \ubc88\uc5ed\ud574 \ub454 \ud654\uba74 \uadf8\uac78\ub85c (\uc774\uc804 \ud654, \ub2e4\uc74c \ud654\ub3c4)
  }
  // \uc81c\ubaa9 \uc55e\uc758 \ud654 \ubc88\ud638 \ubd80\ubd84(027 / \uc81c27\ud654 / \u7b2c\u4e8c\u5341\u4e03\u7ae0 / (2/2) \ub4f1)\uc744 \ub5bc\uace0 \uc18c\uc81c\ubaa9\ub9cc
  function stripNum(t) {
    return String(t || '').replace(/^\s*(chapter|chap|ch|episode|ep)\.?\s*\d+\s*/i, '').replace(/^\s*(\uc81c\s*)?\d+\s*(\ud654|\uc7a5|\ud68c|\ud3b8)?\s*/, '').replace(/^\s*\u7b2c\s*[\d\u96f6\u3007\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343\u4e24]+\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71\u5377\u96c6\u7bc7]\s*/, '')
      .replace(/[(\uff08]\s*\d+\s*\/\s*\d+\s*[)\uff09]/, '').replace(/^\s*[:\uff1a.\-\u2014\u00b7\u3001]\s*/, '').replace(/^(\u958b\u59cb\u95b1\u8b80|\u5f00\u59cb\u9605\u8bfb)$/, '').trim();
  }
  function titleParts(t) {
    var m = String(t).match(/^\s*((?:\uc81c\s*)?[\d,]+\s*[\ud654\uc7a5\ud68c\ud3b8]|\u7b2c\s*[\d\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343\u96f6\u3007\u4e24]+\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71])\s*[:\uff1a.\-\u2014]?\s*(.*)$/);
    return m && m[2] ? { label: m[1].replace(/\s+/g, ''), name: m[2] } : { label: '', name: t };
  }
  function setTitle(item, t) {
    item.title = t; var tp = titleParts(applyRep(t));
    if (item.cont) { // \uac19\uc740 \ud654\uc758 \ub2e4\uc74c \ucabd: \ud070 \uc81c\ubaa9 \ub300\uc2e0 '\uc774\uc5b4\uc11c' \ud45c\uc2dc
      item.chl.textContent = (tp.label || tp.name) + ' \uc774\uc5b4\uc11c' + (item.ch.part ? ' (' + item.ch.part[0] + (item.ch.part.open ? '' : '/' + item.ch.part[1]) + '\ucabd)' : '');
      item.chl.style.display = ''; item.cht.textContent = tp.name; item.cht.style.display = 'none'; return;
    }
    item.chl.textContent = tp.label; item.chl.style.display = tp.label ? '' : 'none'; item.cht.textContent = tp.name;
  }
  // after: \uc774 \ud654 \ubc14\ub85c \ub4a4\uc5d0 \ub07c\uc6cc \ub123\uc74c (\ube60\uc9c4 \ud398\uc774\uc9c0 \ucc44\uc6b0\uae30)
  function show(ch, old, keep, keepTitle, after) {
    var sec = el('section'), chl = el('div', 'chl'), cht = el('h2', 'cht'), meta = el('div', 'meta');
    sec.appendChild(chl); sec.appendChild(cht); sec.appendChild(meta);
    var item = { ch: ch, sec: sec, chl: chl, cht: cht, meta: meta, title: ch.title, done: false, failed: false, nextP: null, chunks: makeChunks(ch), v: null, fp: ch.fp || fpOf(ch.lines) };
    var prevIt = old ? chapters[chapters.indexOf(old) - 1] : after || chapters[chapters.length - 1];
    item.cont = !!((ch.part && ch.part[0] > 1) || (prevIt && prevIt.ch.title && prevIt.ch.title === ch.title));
    if (item.cont) sec.classList.add('cpart');
    setTitle(item, ch.title);
    // \uc6d0\ubb38\uc744 \ub369\uc5b4\ub9ac\ubcc4\ub85c \ubbf8\ub9ac \uae54\uc544\ub460
    var grps = (item.chunks.length ? item.chunks : [[]]).map(function (lines) { // \uc6d0\ubb38\uc744 \ubabb \uc77d\uc740 \ud654\ub3c4 \ubc88\uc5ed\ud574 \ub454 \uac83\uc744 \ub123\uc744 \uc790\ub9ac\ub294 \ud558\ub098 \ub460
      var g = el('div', 'grp');
      lines.forEach(function (l) { g.appendChild(el('p', 'src', l)); });
      sec.appendChild(g); return g;
    });
    var oi = old ? chapters.indexOf(old) : -1;
    var ai = after ? chapters.indexOf(after) : -1;
    if (oi >= 0) { old.sec.replaceWith(sec); chapters[oi] = item; }
    else if (ai >= 0) { var sp = el('div', 'sep', '\uff0a\u3000\uff0a\u3000\uff0a'); after.sec.after(sp); sp.after(sec); chapters.splice(ai + 1, 0, item); }
    else { wrap.appendChild(sec); chapters.push(item); }
    fixNav(item); if (!tocListOf(item)) ensureToc(item);
    var notice = ch.lines.length ? siteNotice(ch.lines) : '';
    if ((!ch.lines.length && !ch.cachedOnly) || notice) { // \ubcf8\ubb38 \uc5c6\uc74c / \uc0ac\uc774\ud2b8 \uc548\ub0b4\ubb38\ubfd0: \ubc88\uc5ed \ub300\uc2e0 \uc548\ub0b4
      meta.remove(); item.failed = true; item.empty = true;
      var er0 = el('div', 'er', notice ? '\uc0ac\uc774\ud2b8\uc5d0 \uc774 \ud654 \ubcf8\ubb38\uc774 \uc5c6\uc5b4\uc694. \uc0ac\uc774\ud2b8\uac00 \ub744\uc6b4 \uc548\ub0b4\ubb38: "' + notice.slice(0, 60) + '" (\uc774 \ud654 \ub0b4\uc6a9\uc774 \ube60\uc84c\uac70\ub098 \uc544\uc9c1 \ub4f1\ub85d\ub418\uc9c0 \uc54a\uc558\ub2e4\ub294 \ub73b\uc774\uc5d0\uc694. \uc0ac\uc774\ud2b8\uac00 \uace0\uce58\ub294 \uc911\uc77c \uc218 \uc788\uc5b4\uc694.)'
        : '\ubcf8\ubb38\uc744 \ubd88\ub7ec\uc624\uc9c0 \ubabb\ud588\uc5b4\uc694. \uc0ac\uc774\ud2b8\uac00 \uc7a0\uc2dc \ub9c9\uc558\uac70\ub098 \uc778\uc99d \ud654\uba74\uc774 \ub5b4\uc744 \uc218 \uc788\uc5b4\uc694.'); sec.appendChild(er0);
      var r0 = el('div', 'endrow');
      var b1 = el('button', 'btn pri', '\ub2e4\uc2dc \ubd88\ub7ec\uc624\uae30'); b1.dataset.act = 'refetch'; b1._item = item; r0.appendChild(b1);
      if (notice && ch.next) { var b3 = el('button', 'btn', '\uc774 \ud654 \uac74\ub108\ub6f0\uace0 \ub2e4\uc74c \ud654'); b3.dataset.act = 'skipNext'; b3._item = item; r0.appendChild(b3); }
      var b2 = el('button', 'btn', '\uc6d0\ubcf8 \ud398\uc774\uc9c0\ub85c \uc5f4\uae30'); b2.dataset.act = 'openReal'; b2.dataset.u = ch.url; r0.appendChild(b2);
      sec.appendChild(r0); updateTail();
      return Promise.resolve(item);
    }
    var P0 = pending[ch.url];
    if (P0 && P0.ctl.limit != null) { // \uc55e\ubd80\ubd84\ub9cc \ubbf8\ub9ac \ubc88\uc5ed\ud574 \ub454 \ud654: \ub098\uba38\uc9c0\ub3c4 \ubc88\uc5ed
      P0.ctl.limit = null;
      if (P0.finished) { delete pending[ch.url]; keep = keep || P0.parts; keepTitle = keepTitle || P0.title; }
    }
    var P = startTranslate(ch, keep, keepTitle), t0 = Date.now(), doneN = 0, total = grps.length, stuckShown = false;
    P.ctl.onStatus = function () { };
    item.P = P;
    meta.innerHTML = '<span class="dot"></span><span>\ubc88\uc5ed \uc911</span>';
    var tm = setInterval(function () {
      if (!meta.isConnected) { clearInterval(tm); return; }
      meta.children[1].textContent = '\ubc88\uc5ed \uc911 ' + doneN + '/' + total + ', ' + Math.round((Date.now() - t0) / 1000) + '\ucd08' + (P.ctl.status === '\uc751\ub2f5 \uae30\ub2e4\ub9ac\ub294 \uc911' ? (Date.now() - P.ctl.statusTs > 15000 ? ', \uc751\ub2f5 \uae30\ub2e4\ub9ac\ub294 \uc911 (' + Math.round((Date.now() - P.ctl.statusTs) / 1000) + '\ucd08\uc9f8)' : '') : P.ctl.status ? ', ' + P.ctl.status : '');
      // 45\ucd08 \ub118\uac8c \uc9c4\ud589\uc774 \uc5c6\uc73c\uba74 '\uc774\uc5b4\uc11c \ub2e4\uc2dc \uc2dc\ub3c4' \ubc84\ud2bc
      if (!stuckShown && Date.now() - Math.max(P.lastProg || 0, t0) > 45000) {
        stuckShown = true;
        var b = el('button', 'mini', '\uba48\ucd98 \uac83 \uac19\uc544\uc694. \uc774\uc5b4\uc11c \ub2e4\uc2dc \uc2dc\ub3c4'); b.dataset.act = 'resume'; b._item = item; b.style.marginLeft = '6px'; meta.appendChild(b);
      }
      // 3\ubd84 \ub118\uac8c \uc544\ubb34 \uc9c4\ud589\uc774 \uc5c6\uc73c\uba74 \uc54c\uc544\uc11c \uc774\uc5b4\uc11c \ub2e4\uc2dc \uc2dc\ub3c4 (\ud654\uba74\uc744 \ubcf4\uace0 \uc788\uc744 \ub54c, \ucd5c\ub300 2\ubc88)
      if (Date.now() - Math.max(P.lastProg || 0, t0) > 180000 && document.visibilityState === 'visible' && (item.autoR || 0) < 2) {
        clearInterval(tm); var n = (item.autoR || 0) + 1; toast('\ubc88\uc5ed\uc774 \uba48\ucdb0\uc11c \uc774\uc5b4\uc11c \ub2e4\uc2dc \uc2dc\ub3c4\ud560\uac8c\uc694');
        restartTranslate(item).then(null, function () { }); var ni = chapters.find(function (c) { return c.ch.url === item.ch.url; }); if (ni) ni.autoR = n;
      }
    }, 1000);
    var gi = {};
    function fillGroup(ci, ls, t) {
      setTitle(item, t);
      var whole = ci === -1;
      if (whole) { grps.forEach(function (g, k) { if (k) g.remove(); }); grps = [grps[0]]; ci = 0; }
      var g = grps[ci]; if (!g || gi[ci]) return; gi[ci] = 1; doneN = whole ? total : doneN + 1;
      g.innerHTML = '';
      ls.forEach(function (l, k) { var p = trP('tr', l); p.style.animationDelay = Math.min(k, 12) * 25 + 'ms'; p._grp = whole ? -1 : ci; g.appendChild(p); });
    }
    // \uae00\uc790\uac00 \uc624\ub294 \ub300\ub85c: \ubc88\uc5ed\ub41c \uc904\uc740 \ubc88\uc5ed\uc73c\ub85c, \uc544\uc9c1 \uc548 \uc628 \uc904\uc740 \uc6d0\ubb38 \uadf8\ub300\ub85c
    var pend0 = {}, praf = null;
    function partialGroup(ci, txt) {
      if (gi[ci] || !grps[ci]) return;
      pend0[ci] = txt;
      if (praf) return;
      praf = setTimeout(function () {
        praf = null;
        Object.keys(pend0).forEach(function (k) {
          var c = +k, tx = pend0[k], g = grps[c]; delete pend0[k];
          if (gi[c] || !g) return;
          var src = item.chunks[c];
          if (tx == null) { g.innerHTML = ''; src.forEach(function (l) { g.appendChild(el('p', 'src', l)); }); return; }
          var ls = tx.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
          ls = ls.filter(function (l) { return !NAMES_LINE.test(l); });
          ls = ls.map(function (l) { return l.replace(/^\[\uc81c\ubaa9\]\s*/, ''); }).filter(Boolean); // \ubcf8\ubb38\ub9cc \ubcf4\ub0b4\ub2c8 '[\uc81c\ubaa9]'\uc774 \ubd99\uc5b4 \uc640\ub3c4 \ubcf8\ubb38 (\uc81c\ubaa9\uc740 \ub530\ub85c \ubc88\uc5ed)
          g.innerHTML = '';
          ls.forEach(function (l) { g.appendChild(trP('tr live', l)); });
          src.slice(ls.length).forEach(function (l) { g.appendChild(el('p', 'src', l)); });
        });
      }, 250);
    }
    Object.keys(P.parts).forEach(function (ci) { fillGroup(+ci, P.parts[ci], P.title); });
    P.subs.push(fillGroup); P.psubs.push(partialGroup);
    updateTail();
    return P.done.then(function (v) {
      if (v && v.partial) { clearInterval(tm); return restartTranslate(item); } // \uc81c\ud55c\uc774 \ud480\ub9ac\uae30 \uc9c1\uc804\uc5d0 \ub05d\ub09c \uacbd\uc6b0
      clearInterval(tm); item.v = v; item.done = true; setTitle(item, v.title);
      var k = 0; [].forEach.call(sec.querySelectorAll('p.tr'), function (p) { p._idx = k++; });
      if (item.pendEd && v && v.lines) { // \ubc88\uc5ed \uc911\uc5d0 \uace0\uce5c \ubb38\ub2e8\uc744 \uc800\uc7a5\ubcf8\uc5d0\ub3c4
        var ch0 = false; item.pendEd.forEach(function (e) { if (e.p.isConnected && e.p._idx != null && v.lines[e.p._idx] != null) { v.lines[e.p._idx] = e.text; ch0 = true; } });
        item.pendEd = null; if (ch0) cachePut(ch.url, v, ch.id);
      }
      fixBlocked(item); // \uc608\uc804 \ubc84\uc804\uc5d0\uc11c '\ubc88\uc5ed \ucc28\ub2e8'\uc73c\ub85c \ub0a8\uc740 \ubb38\ub2e8\uc740 \uc798\uac8c \ub098\ub220 \ub2e4\uc2dc \ubc88\uc5ed
      meta.remove();
      var row = el('div', 'endrow'), rt = el('button', 'mini'); rt.innerHTML = I.redo + '\uc774 \ud654 \ub2e4\uc2dc \ubc88\uc5ed'; rt.dataset.act = 'retrans'; rt._item = item;
      var fn = el('button', 'mini'); fn.innerHTML = I.user + '\uc778\ubb3c \uc774\ub984 \uad50\uc815'; fn.dataset.act = 'fixNames'; fn._item = item;
      var os = el('button', 'mini'); os.innerHTML = I.ext + '\uc6d0\ubcf8 \ud398\uc774\uc9c0 \uc5f4\uae30'; os.dataset.act = 'openSrc'; os.dataset.u = ch.url;
      row.appendChild(rt); row.appendChild(fn); row.appendChild(os); sec.appendChild(row);
      if (ch.next && !ch.guessed) recordPattern(ch.url, ch.next);
      if (!ch.next) { var gn = guessUrl(ch.url, 'next'); if (gn) { ch.next = gn; ch.guessed = 1; } }
      if (ch.next) item.nextP = prefetch(ch.next, preLimit(), true, false, ch);
      fillPages(item);
      if (tts.playing) ttsFill(); // \ub4e3\ub294 \uc911\uc774\uba74 \ubc88\uc5ed\uc774 \ub05d\ub09c \ud654\ub97c \ubc14\ub85c \ub300\uae30\uc5f4 \ub4a4\uc5d0 (\ud654\uba74\uc774 \uaebc\uc838 \uc788\uc5b4\ub3c4 \uc774\uc5b4 \uc77d\uac8c \ubbf8\ub9ac)
      updateTail(); onScroll();
      return item;
    }, function (e) {
      clearInterval(tm);
      if (/\ucde8\uc18c\ub428/.test(e.message)) return item; // \uc0c8 \ubc88\uc5ed\uc73c\ub85c \ubc14\ub01c
      // \uc7a0\uae50\uc758 \ubb38\uc81c(\uc2dc\uac04 \ucd08\uacfc\u00b7\ub124\ud2b8\uc6cc\ud06c\u00b7\uad6c\uae00 \uc11c\ubc84 \uc624\ub958)\ub294 \ub05d\ub09c \ubd80\ubd84\uc744 \uc0b4\ub824 \ub450\uace0 \uc54c\uc544\uc11c \ub450 \ubc88\uae4c\uc9c0 \uc774\uc5b4\uc11c \ub2e4\uc2dc
      if (/\uc2dc\uac04 \ucd08\uacfc|\ub124\ud2b8\uc6cc\ud06c|\ucde8\uc18c\ub410\uc5b4\uc694|API (429|5\d\d)/.test(e.message) && (item.autoR || 0) < 2 && chapters.indexOf(item) >= 0) {
        var n2 = (item.autoR || 0) + 1; toast('\uc7a0\uae50 \ubb38\uc81c\uac00 \uc788\uc5b4 \uc774\uc5b4\uc11c \ub2e4\uc2dc \ubc88\uc5ed\ud560\uac8c\uc694');
        var pr = restartTranslate(item); var ni2 = chapters.find(function (c) { return c.ch.url === item.ch.url; }); if (ni2) ni2.autoR = n2;
        return pr;
      }
      item.failed = true; meta.textContent = '';
      var diag = /\ube44\uc5b4 \uc788\uc5b4\uc694/.test(e.message) ? ' (\ucc3e\uc740 \uc6d0\ubb38 ' + ch.lines.length + '\uc904)' : ''; // \uc6d0\ubb38 \uae00\uc740 \uc624\ub958 \ubb38\uad6c\uc5d0 \ub123\uc9c0 \uc54a\uc74c
      var em = String(e.message).replace(/^(LIMIT|POLICY|INVENT):\s*/, '') + (/^LIMIT:/.test(e.message) ? ' \ub05d\ub09c \ubd80\ubd84\uc740 \uc800\uc7a5\ud574 \ub480\uc5b4\uc694. \ub2e4\uc2dc \uc2dc\ub3c4\ud558\uba74 \ub0a8\uc740 \ubd80\ubd84\ub9cc \ubc88\uc5ed\ud574\uc694.' : '');
      var er = el('div', 'er', '\ubc88\uc5ed \uc2e4\ud328: ' + em + diag); sec.insertBefore(er, sec.querySelector('.grp'));
      var row = el('div', 'endrow');
      var rb = el('button', 'btn pri', '\ub2e4\uc2dc \uc2dc\ub3c4'); rb.dataset.act = 'retry'; rb._item = item; row.appendChild(rb);
      if (/\uc124\uc815|^(POLICY|INVENT):|API 40[1-4]/.test(e.message)) { var sb = el('button', 'btn', '\ubc88\uc5ed \uc124\uc815 \uc5f4\uae30'); sb.dataset.act = 'api'; row.appendChild(sb); }
      else if (/\ube44\uc5b4 \uc788\uc5b4\uc694/.test(e.message)) { var ob = el('button', 'btn', '\uc6d0\ubcf8 \ud398\uc774\uc9c0\ub85c \uc5f4\uae30'); ob.dataset.act = 'openReal'; ob.dataset.u = ch.url; row.appendChild(ob); }
      sec.insertBefore(row, er.nextSibling);
      updateTail();
      return item;
    });
  }
  function lastItem() { return chapters[chapters.length - 1]; }
  function updateTail() {
    var L = lastItem(); tail.innerHTML = '';
    if (!L || !L.done) return;
    if (!L.ch.next && L.ch.pageMiss) { // \uc0ac\uc774\ud2b8\uac00 '\uc774\uc5b4\uc9d0'\uc774\ub77c\uace0 \ud588\ub294\ub370 \ub2e4\uc74c \ud398\uc774\uc9c0 \uc8fc\uc18c\ub97c \ubabb \ucc3e\uc74c
      tail.appendChild(el('div', null, '\uc774 \ud654\ub294 \ub2e4\uc74c \ud398\uc774\uc9c0\uac00 \ub354 \uc788\ub294\ub370, \uadf8 \uc8fc\uc18c\ub97c \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694.'));
      var po = el('button', 'btn pri', '\uc774 \ud398\uc774\uc9c0\ub97c \uc6d0\ubcf8\uc73c\ub85c \uc5f4\uc5b4 \uc774\uc5b4 \ubc88\uc5ed'); po.dataset.act = 'openReal'; po.dataset.u = L.ch.url; tail.appendChild(po);
      var pp = el('button', 'btn', '\ub2e4\uc74c \ud398\uc774\uc9c0 \ub9c1\ud06c \uace0\ub974\uae30'); pp.dataset.act = 'pick'; pp.dataset.k = 'next'; pp.style.marginLeft = '8px'; tail.appendChild(pp); return;
    }
    if (!L.ch.next) {
      tail.appendChild(el('div', null, '\ub2e4\uc74c \ud654 \ub9c1\ud06c\ub97c \uc790\ub3d9\uc73c\ub85c \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694.'));
      var pb = el('button', 'btn pri', '\ub2e4\uc74c \ud654 \ub9c1\ud06c \uace0\ub974\uae30'); pb.dataset.act = 'pick'; pb.dataset.k = 'next'; tail.appendChild(pb); return;
    }
    if (appending) { tail.appendChild(el('div', 'spin', '\ub2e4\uc74c \ud654 \ubd88\ub7ec\uc624\ub294 \uc911')); return; }
    if (L.isLast) {
      tail.appendChild(el('div', null, '\ub9c8\uc9c0\ub9c9 \ud654\uae4c\uc9c0 \uc77d\uc5c8\uc5b4\uc694.'));
      var rc = el('button', 'btn', '\uc0c8 \ud654\uac00 \uc788\ub294\uc9c0 \ub2e4\uc2dc \ud655\uc778'); rc.dataset.act = 'nextRetry'; tail.appendChild(rc);
      // \uc798\ubabb '\ub9c8\uc9c0\ub9c9 \ud654'\ub85c \ubcf8 \uacbd\uc6b0: \ub2e4\uc74c \ud654 \ub9c1\ud06c\ub97c \uc9c1\uc811 \uace0\ub974\uac70\ub098 \ubd99\uc5ec\ub123\uae30, \ub610\ub294 \uc6d0\ubcf8 \ud398\uc774\uc9c0\uc5d0\uc11c \uc9c1\uc811 \ud655\uc778
      var row = el('div', 'endrow'); row.style.justifyContent = 'center'; row.style.marginTop = '10px';
      var pk = el('button', 'btn', '\ub2e4\uc74c \ud654 \ub9c1\ud06c \uace0\ub974\uae30'); pk.dataset.act = 'pick'; pk.dataset.k = 'next'; pk.dataset.last = '1'; row.appendChild(pk);
      var orl = el('button', 'btn', '\uc6d0\ubcf8 \ud398\uc774\uc9c0 \ubcf4\uae30'); orl.dataset.act = 'openPlain'; orl.dataset.u = L.ch.url; row.appendChild(orl);
      tail.appendChild(row); return;
    }
    if (L.nextErr) {
      tail.appendChild(el('div', 'er', '\ub2e4\uc74c \ud654\ub97c \ubd88\ub7ec\uc624\uc9c0 \ubabb\ud588\uc5b4\uc694: ' + L.nextErr));
      var b = el('button', 'btn pri', '\ub2e4\uc2dc \uc2dc\ub3c4'); b.dataset.act = 'nextRetry'; tail.appendChild(b);
      var bo = el('button', 'btn', '\uc6d0\ubcf8 \ud398\uc774\uc9c0\ub85c \uc5f4\uae30'); bo.dataset.act = 'openReal'; bo.dataset.u = L.ch.next; bo.style.marginLeft = '8px'; tail.appendChild(bo); return;
    }
    var nb = el('button', 'btn pri'); nb.innerHTML = '\ub2e4\uc74c \ud654 \uc774\uc5b4\uc11c \uc77d\uae30' + I.next; nb.dataset.act = 'next'; tail.appendChild(nb);
  }
  // \ud654 \ud398\uc774\uc9c0\uc5d0\uc11c \ub2e4\uc74c \ud654 \ub9c1\ud06c\ub97c \ubabb \ucc3e\uc73c\uba74 \ubaa9\ucc28\uc5d0\uc11c \uc9c0\uae08 \ud654 \ubc14\ub85c \ub2e4\uc74c \uce78\uc744 \uc500
  // \uc774\uc804\u00b7\ub2e4\uc74c \ud654\ub97c \ubaa9\ucc28 \uc21c\uc11c\uc5d0 \ub9de\ucda4: \ud654 \ud398\uc774\uc9c0\uc758 \ub9c1\ud06c\uac00 \ubaa9\ucc28\uc5d0 \uc788\ub294 \ub2e4\ub978 \ud654\ub85c \uac74\ub108\ub6f0\uba74 \ubaa9\ucc28 \uc774\uc6c3\uc73c\ub85c \ubc14\ub85c\uc7a1\uc74c
  // (\ub9c1\ud06c\uac00 \ubaa9\ucc28\uc5d0 \uc5c6\ub294 \uc8fc\uc18c\uba74 '\ub098\ub25c \ud654\uc758 \ub2e4\uc74c \ucabd'\uc77c \uc218 \uc788\uc5b4\uc11c \uadf8\ub300\ub85c \ub460)
  function tocUrlOf(it) { return it.ch.toc || ((libAll()[it.ch.id] || {}).toc) || null; }
  function tocListOf(it) { var tu = tocUrlOf(it); return tu && tocMem[tu] && tocMem[tu].length ? tocMem[tu] : null; }
  var tocLoading = {}, tocFail = {};
  function ensureToc(it) {
    var tu = tocUrlOf(it); if (!tu || tocMem[tu] || tocLoading[tu] || tocFail[tu]) return;
    tocLoading[tu] = 1;
    tocGet(tu, it.ch.url).then(function (list) { if (!list || !list.length) tocFail[tu] = 1; })
      .catch(function () { tocFail[tu] = 1; }).then(function () { tocLoading[tu] = 0; });
  }
  // \ubaa9\ucc28\uc5d0\uc11c \uc774 \ud654\uc758 \uc790\ub9ac: \uc8fc\uc18c\ub85c, \uc5c6\uc73c\uba74 \uc81c\ubaa9\uc73c\ub85c (\ud569\ubcf8\uc740 \uc81c\ubaa9 \uc804\uccb4\ub85c, \ubcf4\ud1b5 \ubaa9\ucc28\ub294 \ud654 \ubc88\ud638\ub85c). alt: \ubc88\uc5ed\ub41c \uc81c\ubaa9 \ub4f1 \ub2e4\ub978 \uc81c\ubaa9
  function tocIndex(list, ch, alt) {
    var k = ckey(ch.url), i = -1;
    list.forEach(function (c, j) { if (i < 0 && ckey(c.u) === k) i = j; });
    if (i >= 0) return i;
    if (tocGrouped(list)) return tocTitleHit(list, ch.title || alt || '');
    var n = chNum(ch.title || ''); if (n == null && alt) n = chNum(alt);
    if (n != null) list.forEach(function (c, j) { if (i < 0 && chNum(c.t) === n) i = j; });
    return i;
  }
  function fixNav(it) {
    if (!it || !it.ch || it.ch.part && it.ch.part[0] < it.ch.part[1]) return; // \ub098\ub25c \ud654\uc758 \uc55e\ucabd\uc740 \ud398\uc774\uc9c0 \ub9c1\ud06c(\ub2e4\uc74c \ucabd)\ub97c \ub530\ub984
    var list = tocListOf(it); if (!list) return;
    var i = tocIndex(list, it.ch); if (i < 0) return;
    var inToc = {}; list.forEach(function (c) { inToc[ckey(c.u)] = 1; });
    var tn = i + 1 < list.length ? list[i + 1].u : null, tp = i > 0 ? list[i - 1].u : null;
    if (tn && ckey(it.ch.next || '') !== ckey(tn) && !(it.ch.next && !inToc[ckey(it.ch.next)] && contOf(it.ch.url, it.ch.next))) {
      cancelPre(it.ch.next); // \uc798\ubabb \uc9da\uc740 \ub2e4\uc74c \ud654\ub97c \ubbf8\ub9ac \ubc88\uc5ed\ud558\ub358 \uac74 \uba48\ucda4
      it.ch.next = tn; it.ch.guessed = 0; it.nextP = null; it.isLast = false; it.forceNext = true;
      if (it === lastItem()) kickPre();
    }
    if (tp && ckey(it.ch.prev || '') !== ckey(tp) && !(it.ch.prev && !inToc[ckey(it.ch.prev)] && contOf(it.ch.prev, it.ch.url))) it.ch.prev = tp;
  }
  // b\uac00 a\uc758 \ub2e4\uc74c \ucabd(\uac19\uc740 \ud654\uc758 2\ucabd \ub4f1)\ucc98\ub7fc \ubcf4\uc774\ub294\uc9c0: \ud655\uc7a5\uc790\ub97c \ub5c0 \uc8fc\uc18c\uac00 a \ub4a4\uc5d0 _2, -2, /2, ?page=2 \uac19\uc740 \uac83\ub9cc \ubd99\uc740 \ubaa8\uc591
  function contOf(a, b) {
    function base(u) { return String(u || '').replace(/#.*$/, '').replace(/\.(s?html?|php)$/i, '').replace(/\/$/, ''); }
    var A = base(a).replace(/[?].*$/, ''), B = base(b);
    return B !== A && B.indexOf(A) === 0 && /^([_\-\/]\d{1,3}|[?&](page|p|pg)=\d+)$/i.test(B.slice(A.length).replace(/\.(s?html?|php)$/i, ''));
  }
  async function tocNext(it) {
    var tu = it.ch.toc || ((libAll()[it.ch.id] || {}).toc); if (!tu) return null;
    var list = tocMem[tu];
    if (!list) { try { list = await tocGet(tu, it.ch.url); } catch (e) { return null; } }
    if (!list || !list.length) return null;
    var i = tocIndex(list, it.ch, it.title);
    if (i < 0 || i + 1 >= list.length) return null;
    var nu = list[i + 1].u;
    return chapters.some(function (c) { return ckey(c.ch.url) === ckey(nu); }) ? null : nu;
  }
  async function appendNext() {
    var L = lastItem();
    if (L && L.ch.pageMiss && !L.ch.next) { updateTail(); return null; } // \ub2e4\uc74c \ud398\uc774\uc9c0\ub97c \ubabb \ucc3e\uc740 \ud654: \ubaa9\ucc28\uc758 \ub2e4\uc74c \ud654\ub85c \uac74\ub108\ub6f0\uc9c0 \uc54a\uc74c
    if (L && (L.done || L.skipped) && !appending && (!L.ch.next || L.isLast) && !L._tocTried) { // \ub9c1\ud06c\uac00 \uc5c6\uac70\ub098 '\ub9c8\uc9c0\ub9c9 \ud654'\ub85c \ubd24\uc73c\uba74 \ubaa9\ucc28\ub85c \ud55c \ubc88 \ud655\uc778
      L._tocTried = 1; var tn = await tocNext(L);
      if (tn) { L.ch.next = tn; L.isLast = false; L.forceNext = true; L.nextP = null; L.ch.guessed = 0; }
    }
    if (!L || !(L.done || L.skipped) || appending || !L.ch.next || L.isLast) return null;
    appending = true; L.nextErr = null; updateTail();
    if (!L.nextP) { L.nextP = prefetch(L.ch.next, null, true, L.forceNext, L.ch); L.forceNext = false; }
    var g0 = viewGen, nch = await L.nextP;
    if (g0 !== viewGen) return null; // \uadf8\uc0ac\uc774 \ub2e4\ub978 \ud654(\uc11c\uc7ac\u00b7\ubaa9\ucc28)\ub85c \ubc14\ub01c
    appending = false;
    if (nch.err) {
      if (nch.last) {
        if (!L._tocTried) { L._tocTried = 1; var tn2 = await tocNext(L); if (tn2 && tn2 !== L.ch.next) { L.ch.next = tn2; L.forceNext = true; L.nextP = null; return appendNext(); } }
        L.isLast = true; L.nextP = null; updateTail(); toast('\ub9c8\uc9c0\ub9c9 \ud654\uae4c\uc9c0 \uc77d\uc5c8\uc5b4\uc694'); return null;
      }
      if (L.ch.guessed) { L.ch.next = null; L.ch.guessed = 0; L.nextP = null; updateTail(); return null; }
      L.nextErr = nch.err.message; L.nextP = null; updateTail(); return null;
    }
    if (chapters.some(function (c) { return c.ch.url === nch.url; })) { L.ch.next = null; updateTail(); toast('\ub2e4\uc74c \ud654 \ub9c1\ud06c\uac00 \uc774\ubbf8 \uc77d\uc740 \ud654\ub97c \uac00\ub9ac\ucf1c\uc694'); return null; }
    wrap.appendChild(el('div', 'sep', '\uff0a\u3000\uff0a\u3000\uff0a'));
    show(nch);
    return lastItem();
  }
  var progScroll = 0;
  function scrollToItem(it) { progScroll = Date.now(); sc.scrollTo({ top: Math.max(0, it.sec.offsetTop - 30), behavior: 'smooth' }); }
  function curIndex() {
    var y = sc.scrollTop + sc.clientHeight * 0.3, idx = 0;
    for (var i = 0; i < chapters.length; i++) { if (chapters[i].sec.offsetTop <= y) idx = i; }
    return idx;
  }
  // \ud654 \ud558\ub098\ub9cc \uc0c8\ub85c \uc5f4\uae30 (\uc11c\uc7ac \u00b7 \ubaa9\ucc28 \u00b7 \uc774\uc804 \ud654\uc5d0\uc11c)
  var viewGen = 0;
  // \uc774 \uc8fc\uc18c\uac00 \uc18d\ud55c \uc791\ud488\uc758 \ubc88\uc5ed\ud574 \ub454 \ud654\ub4e4 (\ucd5c\uadfc\uc5d0 \ubc88\uc5ed\ud55c \uac83 \uba3c\uc800)
  function workCached(url, wid) {
    var L = libAll(), I = cIndex(), k0 = ckey(url), id = wid || null, d0 = workId(url);
    if (!id) Object.keys(L).some(function (i) { var w = L[i]; if (w && w.last && ckey(w.last.url) === k0) { id = i; return true; } return false; });
    if (!id && I[k0]) id = I[k0].w;
    if (!id) Object.keys(L).some(function (i) { var w = L[i]; if (w && w.last && workId(w.last.url) === d0) { id = i; return true; } return false; }); // \uac19\uc740 \ud3f4\ub354\uc758 \uc791\ud488
    if (!id) return [];
    return Object.keys(I).filter(function (k) { return I[k] && I[k].w === id && !I[k].b; }).sort(function (a, b) { return (I[b].ts || 0) - (I[a].ts || 0); });
  }
  // \ud654\ub97c \ubabb \uc5f4\uc5c8\uc744 \ub54c: \uc774\uc720\uc640 \ud568\uaed8 \ub2e4\uc2dc \uc2dc\ub3c4, \uadf8 \uc0ac\uc774\ud2b8\uc5d0\uc11c \uc9c1\uc811 \uc5f4\uae30, \ubc88\uc5ed\ud574 \ub454 \ud654 \ubcf4\uae30
  function openFail(url, err, wid) {
    var host = ''; try { host = new URL(url).host; } catch (e) { }
    var other = host && host !== location.host, m = String(err && err.message || err);
    tail.innerHTML = '';
    tail.appendChild(el('div', 'er', /\b403\b/.test(m) && other ? host + '\uc774(\uac00) \ub2e4\ub978 \uc0ac\uc774\ud2b8\uc758 \ud0ed\uc5d0\uc11c \ubcf4\ub0b4\ub294 \uc694\uccad\uc744 \ub9c9\uc558\uc5b4\uc694 (403). \uadf8 \uc0ac\uc774\ud2b8\uc5d0\uc11c \uc9c1\uc811 \uc5f4\uba74 \ub3fc\uc694.' : '\ubd88\ub7ec\uc624\uc9c0 \ubabb\ud588\uc5b4\uc694: ' + m));
    var row = el('div', 'endrow'); row.style.justifyContent = 'center'; row.style.marginTop = '12px';
    var b = el('button', 'btn' + (other ? '' : ' pri'), '\ub2e4\uc2dc \uc2dc\ub3c4'); b.dataset.act = 'open'; b.dataset.u = url; row.appendChild(b);
    var o = el('button', 'btn' + (other ? ' pri' : ''), other ? host + '\uc5d0\uc11c \uc5f4\uae30' : '\uc6d0\ubcf8 \ud398\uc774\uc9c0\ub85c \uc5f4\uae30'); o.dataset.act = 'openReal'; o.dataset.u = url; row.appendChild(o);
    tail.appendChild(row);
    var cc = workCached(url, wid);
    if (cc.length) { var c = el('button', 'btn', '\ubc88\uc5ed\ud574 \ub454 \ud654 \ubcf4\uae30 (' + cc.length + '\ud654)'); c.dataset.act = 'open'; c.dataset.u = cc[0]; c.style.marginTop = '10px'; tail.appendChild(c); }
  }
  // \uc11c\uc7ac\uc5d0 \uc788\ub294 \uc791\ud488\uc758 \ud654\ub97c \uc5f4 \ub54c: \ud654 \ud398\uc774\uc9c0\ub97c \ubc1b\ub294 \ub3d9\uc548 \uadf8 \uc791\ud488\uc758 \ubaa9\ucc28\ub3c4 \uac19\uc774 \ubc1b\uae30 \uc2dc\uc791
  function tocEarly(url) {
    try {
      var L = libAll(), I = cIndex(), k0 = ckey(url), id = I[k0] && I[k0].w, d0 = workId(url);
      if (!id) Object.keys(L).some(function (i) { var w = L[i]; if (w && w.last && (ckey(w.last.url) === k0 || workId(w.last.url) === d0)) { id = i; return true; } return false; });
      var w = id && L[aliasOf(id)];
      if (w && w.toc) tocGet(w.toc, url).catch(function () { });
    } catch (e) { }
  }
  async function openChapter(url, from, para) {
    if (tts.playing) ttsStop(true); // \ub2e4\ub978 \ud654\ub85c \ubc14\uafb8\uba74 \uc77d\uae30\ub3c4 \uba48\ucda4
    var g0 = ++viewGen, wid0 = lastItem() && lastItem().ch.id; appending = false;
    closePage(); closeSheet(); setUI(false);
    wrap.innerHTML = ''; chapters = []; tail.innerHTML = '<div class="spin">\ubd88\ub7ec\uc624\ub294 \uc911</div>'; sc.scrollTop = 0; curShown = -1;
    tocEarly(url);
    var ch = await prefetch(url);
    if (g0 !== viewGen) return; // \ub354 \ub098\uc911\uc5d0 \uc5f0 \ud654\uac00 \uc788\uc74c
    if (ch.err) { openFail(url, ch.err, wid0); return; }
    show(ch).then(function (it) { if (it && it.done && from === 'lib') restorePos(it); if (it && para != null) goPara(it, para); });
  }

  // ===================== \uc11c\uc7ac =====================
  function libAll() {
    var L = gget('lib', {}) || {};
    if (!L.__v2) { // \uc608\uc804 \uc11c\uc7ac: \uc8fc\uc18c \ud3f4\ub354\ub85c\ub9cc \uad6c\ubd84\ud574\uc11c \ub2e4\ub978 \uc791\ud488\uc774 \ud55c\ub370 \uc11e\uc600\uc74c \u2192 \uc791\ud488 \uc774\ub984 \uae30\uc900\uc73c\ub85c \ub2e4\uc2dc \uc815\ub9ac
      var N = { __v2: 1 };
      Object.keys(L).forEach(function (k) {
        var w = L[k]; if (!w || !w.last) return;
        if (!w.book || SITENAME.test(w.book)) { gset('libRestore', 1); return; } // \uc0ac\uc774\ud2b8 \uc774\ub984\uc73c\ub85c \uc798\ubabb \ubb36\uc778 \ud56d\ubaa9\uc740 \ubc84\ub9ac\uace0, \ubc88\uc5ed \uae30\ub85d\uc5d0\uc11c \ub2e4\uc2dc \ub9cc\ub4e6
        var id = workKey(w.last.url, w.book, w.toc); w.id = id;
        if (!N[id] || N[id].ts < w.ts) N[id] = w;
      });
      gset('lib', N); L = N;
    }
    return L;
  }
  // \ud45c\uc9c0: \uc791\ud488\ub9c8\ub2e4 \ub3c4\ud615 \ud558\ub098 + \ucc28\ubd84\ud55c \ub124 \uac00\uc9c0 \uc0c9 (\ubc30\uacbd\uc740 \ubaa8\ub450 \uac19\uc740 \uacc4\uc5f4, \ub3c4\ud615 \uc0c9\ub9cc \uc0b4\uc9dd \ube44\uce68)
  var COV_C = ['#8fc1da', '#9fc39a', '#b9acd9', '#e3c87f']; // \ud558\ub298 \u00b7 \uc5f0\ub450 \u00b7 \uc5f0\ubcf4\ub77c \u00b7 \uc5f0\ub178\ub791
  var COV_S = [
    'M22 82V48a28 28 0 0 1 56 0v34H62V48a12 12 0 0 0-24 0v34z', // \uc544\uce58
    'M50 8C53 38 62 47 92 50C62 53 53 62 50 92C47 62 38 53 8 50C38 47 47 38 50 8z', // \uac00\ub294 \ubc18\uc9dd\uc774
    'M50 10Q56 44 90 50Q56 56 50 90Q44 56 10 50Q44 44 50 10z', // \ubcc4
    'M50 16L88 82H12z', // \uc138\ubaa8
    'M50 10C50 10 22 44 22 62a28 28 0 0 0 56 0C78 44 50 10 50 10z', // \ubb3c\ubc29\uc6b8
    'M50 84C14 60 10 40 18 28c9-13 26-12 32 2c6-14 23-15 32-2c8 12 4 32-32 56z', // \ud558\ud2b8
    'M50.0 12.0L58.2 34.9L81.3 27.1L68.5 47.8L89.0 60.9L64.9 63.8L67.4 88.0L50.0 71.0L32.6 88.0L35.1 63.8L11.0 60.9L31.5 47.8L18.7 27.1L41.8 34.9Z', // \uc77c\uacf1 \uac08\ub798 \ubcc4
    'M14 50a36 16 0 1 0 72 0a36 16 0 1 0-72 0z', // \ub0a9\uc791\ud55c \ud0c0\uc6d0
    'M24 50a26 34 0 1 0 52 0a26 34 0 1 0-52 0z' // \ub2ec\uac40
  ];
  function coverHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; return h >>> 0; }
  // \uc791\ud488\ub9c8\ub2e4 \ucc28\ub840 \ubc88\ud638\ub97c \ud55c \ubc88 \uc815\ud574 \uc800\uc7a5: \uc774\uc6c3\ud55c \uc791\ud488\ub07c\ub9ac \ub3c4\ud615\u00b7\uc0c9\uc774 \uacb9\uce58\uc9c0 \uc54a\uac8c (\ub3c4\ud615 9\uac00\uc9c0, \uc0c9 4\uac00\uc9c0\ub97c \ubc88\uac08\uc544)
  function coverNo(id) {
    var L = libAll(), w = L[id];
    if (!w) return coverHash(id);
    if (typeof w.cov === 'number') return w.cov;
    var n = gget('covN', 0) || 0;
    if (!n) { // \ucc98\uc74c: \uc774\ubbf8 \uc788\ub294 \uc791\ud488\ub4e4\uc5d0 \uc624\ub798\ub41c \uc21c\uc11c\ub300\ub85c \ubc88\ud638\ub97c \ub9e4\uae40
      Object.keys(L).filter(function (k) { return k !== '__v2' && L[k] && typeof L[k].cov !== 'number'; })
        .sort(function (a, b) { return (L[a].ts || 0) - (L[b].ts || 0); }).forEach(function (k) { L[k].cov = n++; });
    } else w.cov = n++;
    gset('lib', L); gset('covN', n);
    return L[id].cov;
  }
  function coverHtml(id, style) {
    var n = coverNo(id), c = COV_C[(n + Math.floor(n / 9)) % COV_C.length], d = COV_S[(n * 4) % COV_S.length];
    return '<div class="cover" style="background:color-mix(in srgb, ' + c + ' 13%, var(--card))' + (style ? ';' + style : '') + '"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + d + '" fill="' + c + '" stroke="' + c + '" stroke-width="4" stroke-linejoin="round"/></svg></div>';
  }
  function bookName(w) { return w.bookKo || w.book || '\uc774\ub984 \uc5c6\ub294 \uc791\ud488'; }
  var libTitleBusy = {};
  function libTouch(it) {
    var ch = it.ch, L = libAll(), w = L[ch.id] || { id: ch.id, read: {} };
    if (w.book && SITENAME.test(w.book) && ch.book && ch.book !== w.book && !SITENAME.test(ch.book)) delete w.bookKo; // \uc608\uc804\uc5d0 \uc0ac\uc774\ud2b8 \uc774\ub984('52\u4e66\u5e93')\uc744 \uc791\ud488 \uc774\ub984\uc73c\ub85c \uc798\ubabb \uc7a1\uc558\uc73c\uba74 \ubc88\uc5ed\ud574 \ub454 \uc774\ub984\ub3c4 \ub2e4\uc2dc
    if (ch.book && !SITENAME.test(ch.book)) w.book = ch.book; else w.book = w.book || ''; w.toc = ch.toc || w.toc; w.ts = Date.now();
    w.last = { url: ch.url, title: it.title }; w.read = w.read || {}; w.read[ckey(ch.url)] = 1;
    L[ch.id] = w; gset('lib', L);
    topB.textContent = bookName(w); topS.textContent = it.title;
    if (!w.bookKo && w.book && !libTitleBusy[ch.id] && orReady(cfg())) { // \uc791\ud488 \uc81c\ubaa9\uc744 \ud55c \ubc88\ub9cc \ubc88\uc5ed\ud574 \ub460 (\uc9e7\uc740 \uc9c0\uc2dc\ubb38\uc73c\ub85c)
      libTitleBusy[ch.id] = 1;
      callApi(w.book, 0.2, titleSys(cfg(), ch.id, w.book), null, null, null, { n: 2 }).then(function (o) {
        var t = splitTitle(o.split(/\n+/), '').title || o.split(/\n+/)[0];
        var L2 = libAll(); if (L2[ch.id]) { L2[ch.id].bookKo = t.trim(); gset('lib', L2); topB.textContent = t.trim(); }
      }).catch(function () { });
    }
  }
  function relTime(ts) {
    var d = (Date.now() - ts) / 1000;
    if (d < 60) return '\ubc29\uae08'; if (d < 3600) return Math.floor(d / 60) + '\ubd84 \uc804'; if (d < 86400) return Math.floor(d / 3600) + '\uc2dc\uac04 \uc804';
    if (d < 86400 * 30) return Math.floor(d / 86400) + '\uc77c \uc804'; return new Date(ts).toLocaleDateString();
  }
  // \ubc88\uc5ed \uae30\ub85d(\uc800\uc7a5\ub41c \ud654 \ubaa9\ub85d)\uc5d0\uc11c \ud654\ub9c8\ub2e4 \uc6d0\ubcf8 \ud398\uc774\uc9c0\ub97c \ub2e4\uc2dc \uc77d\uc5b4 \uc791\ud488\ubcc4\ub85c \uc11c\uc7ac\ub97c \ub2e4\uc2dc \ub9cc\ub4e6
  var restoring = false;
  async function restoreLib(manual) {
    if (restoring) return; restoring = true;
    var IX = cIndex(), urls = Object.keys(IX).sort(function (a, b) { return IX[b].ts - IX[a].ts; }).slice(0, 120), done = 0, added = 0;
    if (manual) toast('\ubc88\uc5ed \uae30\ub85d\uc5d0\uc11c \uc11c\uc7ac\ub97c \ub2e4\uc2dc \ub9cc\ub4dc\ub294 \uc911');
    var q = urls.slice();
    async function worker() {
      while (q.length) {
        var u = q.shift();
        try {
          var ch = chapterFull(await getDoc(u), u), L = libAll(), w = L[ch.id];
          if (!w) { w = L[ch.id] = { id: ch.id, read: {}, ts: 0 }; added++; }
          if (ch.book && !SITENAME.test(ch.book)) w.book = w.book || ch.book;
          w.toc = w.toc || ch.toc; w.read = w.read || {}; w.read[ckey(u)] = 1;
          if (!w.last || IX[u].ts > w.ts) { w.last = { url: u, title: IX[u].t || ch.title }; w.ts = IX[u].ts; }
          gset('lib', L);
        } catch (e) { }
        done++;
        if (pageMode === 'lib' && app.classList.contains('page') && done % 10 === 0) renderLibBody();
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    // \uc791\ud488 \uc774\ub984\uc744 \ud55c\uad6d\uc5b4\ub85c (\uc544\uc9c1 \uc5c6\ub294 \uac83\ub9cc)
    var LL = libAll();
    for (var k in LL) {
      var w = LL[k]; if (k === '__v2' || !w || w.bookKo || !w.book || !orReady(cfg())) continue;
      try { var o = await callApi(w.book, 0.2, titleSys(cfg(), k, w.book), null, null, null, { n: 2 }); var L2 = libAll(); if (L2[k]) { L2[k].bookKo = (splitTitle(o.split(/\n+/), '').title || o.split(/\n+/)[0]).trim(); gset('lib', L2); } } catch (e) { }
    }
    gdel('libRestore'); restoring = false;
    if (pageMode === 'lib' && app.classList.contains('page')) renderLibBody();
    if (manual || added) toast('\uc11c\uc7ac\ub97c \ub2e4\uc2dc \ub9cc\ub4e4\uc5c8\uc5b4\uc694 (\uc791\ud488 ' + (Object.keys(libAll()).length - 1) + '\uac1c)');
  }
  // ===================== \uc791\ud488\ubcc4 TXT \uc800\uc7a5 =====================
  function saveFile(name, text) {
    var blob = new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none';
    a.__nvKeep = 1; document.documentElement.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 10000);
  }
  async function exportWork(wid) {
    var w = libAll()[wid] || {}, IX = cIndex(), keys = [], seen = {};
    toast('\ubc88\uc5ed\ub41c \ud654\ub97c \ubaa8\uc73c\ub294 \uc911');
    // \u2460 \ubaa9\ucc28 \uc21c\uc11c\ub300\ub85c \u2461 \ubaa9\ucc28\uc5d0 \uc5c6\ub294(\ub610\ub294 \ubaa9\ucc28\ub97c \ubabb \ucc3e\uc740) \ud654\ub294 \ud654 \ubc88\ud638 \uc21c\uc73c\ub85c \ub4a4\uc5d0
    if (w.toc) {
      var list = tocMem[w.toc];
      if (!list) { try { list = (await tocGet(w.toc, (w.last && w.last.url) || w.toc)) || []; } catch (e) { list = []; } }
      list.forEach(function (c) { var k = ckey(c.u); if (IX[k] && !seen[k]) { keys.push(k); seen[k] = 1; } });
    }
    var read = w.read || {};
    var extra = Object.keys(IX).filter(function (k) { return !seen[k] && (IX[k].w === wid || read[k]); })
      .sort(function (a, b) { return ((chNum(IX[a].t) || 0) - (chNum(IX[b].t) || 0)) || (IX[a].ts - IX[b].ts); });
    keys = keys.concat(extra);
    if (!keys.length) { toast('\uc774 \uc791\ud488\uc740 \uc800\uc7a5\ub41c \ubc88\uc5ed\uc774 \uc5c6\uc5b4\uc694'); return; }
    var name = bookName(w), out = [name];
    if (w.book && w.book !== name) out.push(w.book);
    out.push('\ubc88\uc5ed\ub41c ' + keys.length + '\ud654 (' + new Date().toLocaleDateString() + ')', '');
    keys.forEach(function (k) {
      var v = cread(k); if (!v || !v.lines) return;
      v = { title: applyRep(v.title), lines: v.lines.map(applyRep) };
      out.push('', '\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501', v.title, '', v.lines.join('\n\n'), '');
    });
    saveFile(name.replace(/[\\\/:*?"<>|]+/g, '_').slice(0, 60) + '.txt', out.join('\n'));
    toast(keys.length + '\ud654\ub97c TXT\ub85c \uc800\uc7a5\ud588\uc5b4\uc694');
  }
  var pageMode = '';
  function openPage(mode, title) { pageMode = mode; pgT.textContent = title; pg.classList.remove('edit'); edBtn.style.display = mode === 'lib' ? 'none' : ''; edBtn.textContent = 'TXT \uc800\uc7a5'; edBtn.dataset.act = 'exportCur'; dropLayer('ui'); dropLayer('sheet'); app.classList.add('page'); pushLayer('page'); }
  function closePage() { dropLayer('page'); }
  function renderLib() { openPage('lib', '\ub0b4 \uc11c\uc7ac'); renderLibBody(); }
  // \ud0dc\uadf8: \uc791\ud488 \uc81c\ubaa9 \uc544\ub798 \uc791\uc740 \ud0c0\uc6d0. \uc0c9\uc740 \ud45c\uc9c0\uc640 \uac19\uc740 \ub124 \uac00\uc9c0 \uc911 \ud0dc\uadf8 \uae00\uc790\ub85c \uc815\ud574\uc9d0
  function tagHtml(t, del, id) {
    var c = COV_C[coverHash('tag:' + t) % COV_C.length];
    return '<span class="tag" style="background:color-mix(in srgb, ' + c + ' 22%, var(--card));color:color-mix(in srgb, ' + c + ' 40%, var(--fg))"' +
      (del ? ' data-act="tagDel" data-id="' + esc(id) + '" data-tag="' + esc(t) + '"' : '') + '>' + esc(t) + (del ? '<b>\u00d7</b>' : '') + '</span>';
  }
  var libTag = null;
  function tileHtml(w) {
    return '<button class="tile" data-act="open" data-id="' + esc(w.id) + '" data-u="' + esc(w.last.url) + '">' + coverHtml(w.id) +
      '<b>' + esc(bookName(w)) + '</b>' + tagsHtml(w) + '<span>' + esc(w.last.title) + '</span><span>' + relTime(w.ts) + '</span></button>';
  }
  function tagsHtml(w) { return w.tags && w.tags.length ? '<div class="tags">' + w.tags.map(function (t) { return tagHtml(t); }).join('') + '</div>' : ''; }
  // \ud45c\uc9c0\ub97c \uae38\uac8c \ub204\ub974\uba74: TXT \uc800\uc7a5 \u00b7 \ud0dc\uadf8 \u00b7 \uc11c\uc7ac\uc5d0\uc11c \uc9c0\uc6b0\uae30
  var workId0 = null;
  function openWork(id) {
    var w = libAll()[id]; if (!w) return;
    workId0 = id; pn.dataset.mode = 'work'; gset('lpSeen', 1);
    var h = '<div class="grab"></div><div class="hd wk">' + coverHtml(id, 'width:44px') + '<h3 class="wt"><span>' + esc(bookName(w)) + '</span><button class="pen" data-act="workRenameEdit" aria-label="\uc774\ub984 \uace0\uce58\uae30">' + I.pen + '</button></h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<div class="tagbox">' + ((w.tags || []).map(function (t) { return tagHtml(t, true, id); }).join('') || '<span class="hint" style="margin:0">\ud0dc\uadf8\uac00 \uc5c6\uc5b4\uc694</span>') + '</div>' +
      '<div class="urlrow"><input class="url tagin" type="text" maxlength="12" placeholder="\ud0dc\uadf8 \uc774\ub984 (\uc608: \uc644\uacb0, \ud68c\uadc0, \uc7ac\ubc0c\uc74c)"><button class="go" data-act="tagAdd" data-id="' + esc(id) + '">\ucd94\uac00</button></div>' +
      '<button class="wide" data-act="namesOpen" data-id="' + esc(id) + '">' + I.user + '\uc778\ubb3c \uc774\ub984 ' + Object.keys(w.names || {}).length + '\uac1c</button>' +
      '<button class="wide" data-act="export" data-id="' + esc(id) + '">' + I.dl + '\ubc88\uc5ed\ub41c \ud654 TXT\ub85c \uc800\uc7a5</button>' +
      (Object.keys(libAll()).filter(function (k) { return k !== '__v2' && k !== id && libAll()[k] && libAll()[k].last; }).length ? '<button class="wide" data-act="mergePick" data-id="' + esc(id) + '">' + I.toc + '\uac19\uc740 \uc791\ud488\uacfc \ud569\uce58\uae30</button>' : '') +
      '<button class="wide danger" data-act="libDelAsk" data-id="' + esc(id) + '">' + I.x + '\uc11c\uc7ac\uc5d0\uc11c \uc9c0\uc6b0\uae30 (\ubc88\uc5ed\ub3c4 \ud568\uaed8)</button>';
    pn.innerHTML = h; pn.scrollTop = 0; showSheet();
  }
  // \uac19\uc740 \uc791\ud488\uc774 \uc11c\uc7ac\uc5d0 \uc5ec\ub7ec \uce78\uc73c\ub85c \ub4e4\uc5b4\uac04 \uacbd\uc6b0: \uc774 \uce78\uc744 \uace0\ub978 \uce78\uc5d0 \ud569\uce68 (\ubc88\uc5ed\u00b7\uc77d\uc740 \ud654\u00b7\uc774\ub984\ud45c\u00b7\ud0dc\uadf8\ub97c \uc62e\uae30\uace0 \uc774 \uce78\uc740 \uc5c6\uc570)
  function openMerge(id) {
    var L = libAll(), w = L[id]; if (!w) return;
    var host = w.last ? hostOf(w.last.url) : '', nm = bookName(w);
    var ks = Object.keys(L).filter(function (k) { return k !== '__v2' && k !== id && L[k] && L[k].last; });
    ks.sort(function (a, b) { // \uac19\uc740 \uc0ac\uc774\ud2b8, \ube44\uc2b7\ud55c \uc774\ub984, \ucd5c\uadfc \uc21c
      function sc(k) { var x = L[k]; return (x.last && hostOf(x.last.url) === host ? 2 : 0) + (x.toc && x.toc === w.toc ? 2 : 0) + (bookName(x) === nm ? 1 : 0); }
      return sc(b) - sc(a) || (L[b].ts || 0) - (L[a].ts || 0);
    });
    pn.dataset.mode = 'merge';
    pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>\uc5b4\ub290 \uc791\ud488\uc5d0 \ud569\uce60\uae4c\uc694?</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<p class="hint" style="margin:0 0 10px">"' + esc(nm) + '"\uc758 \ubc88\uc5ed\uacfc \uc77d\uc740 \uae30\ub85d\uc774 \uace0\ub978 \uc791\ud488\uc73c\ub85c \uc62e\uaca8\uc9c0\uace0, \uc774 \uce78\uc740 \uc11c\uc7ac\uc5d0\uc11c \ube60\uc838\uc694.</p>' +
      ks.map(function (k) { var x = L[k]; return '<button class="wide" style="justify-content:flex-start;text-align:left" data-act="mergeDo" data-from="' + esc(id) + '" data-to="' + esc(k) + '">' + esc(bookName(x)) + '<span style="margin-left:auto;font-size:12px;color:var(--mut)">' + esc(x.last ? hostOf(x.last.url) : '') + '</span></button>'; }).join('');
    pn.scrollTop = 0; showSheet();
  }
  function mergeWorks(from, to) {
    var L = libAll(), a = L[from], b = L[to]; if (!a || !b || from === to) return 0;
    b.read = Object.assign({}, a.read || {}, b.read || {});
    b.names = Object.assign({}, a.names || {}, b.names || {});
    b.tags = (b.tags || []).concat((a.tags || []).filter(function (t) { return (b.tags || []).indexOf(t) < 0; }));
    if ((a.ts || 0) > (b.ts || 0)) { b.last = a.last; b.ts = a.ts; }
    b.toc = b.toc || a.toc;
    delete L[from]; gset('lib', L);
    var IX = cIndex(), n = 0; Object.keys(IX).forEach(function (k) { if (IX[k].w === from) { IX[k].w = to; n++; } }); if (n) cidxSave(IX);
    var A = gget('walias', {}) || {}; A[from] = to; Object.keys(A).forEach(function (k) { if (A[k] === from) A[k] = to; }); delete A[to]; gset('walias', A);
    chapters.forEach(function (c) { if (c.ch.id === from) c.ch.id = to; });
    tocReset();
    return n;
  }
  // \uc791\ud488 \uc774\ub984 \ubc14\uafb8\uae30: \ube44\uc6b0\uace0 \ubc14\uafb8\uba74 \uc6d0\ub798 \uc81c\ubaa9\uc744 \ub2e4\uc2dc \ubc88\uc5ed\ud574\uc11c \uc500
  function renameWork(id, inp) {
    var v = (inp && inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    var L = libAll(), w = L[id]; if (!w) return;
    if (v) w.bookKo = v; else delete w.bookKo;
    gset('lib', L); renderLibBody(); openWork(id);
    var cur = chapters[curIndex()] || lastItem(); if (cur && cur.ch.id === id && v) topB.textContent = v;
    toast(v ? '\uc774\ub984\uc744 \ubc14\uafe8\uc5b4\uc694' : '\uc6d0\ub798 \uc81c\ubaa9\uc744 \ub2e4\uc2dc \ubc88\uc5ed\ud574\uc11c \uc4f8\uac8c\uc694');
  }
  function addTag(id, inp) {
    var v = (inp && inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!v) { inp && inp.focus(); return; }
    var L = libAll(), w = L[id]; if (!w) return;
    w.tags = w.tags || []; if (w.tags.indexOf(v) < 0) w.tags.push(v);
    gset('lib', L); renderLibBody(); openWork(id);
  }
  function renderLibBody() {
    var LA = libAll(), ws = Object.keys(LA).filter(function (k) { return k !== '__v2' && LA[k] && LA[k].last; }).map(function (k) { return LA[k]; }).sort(function (a, b) { return b.ts - a.ts; });
    if (!ws.length) { pgB.innerHTML = '<div class="empty">\uc544\uc9c1 \uc77d\uc740 \uc791\ud488\uc774 \uc5c6\uc5b4\uc694.<br>\uc18c\uc124 \ud398\uc774\uc9c0\uc5d0\uc11c \ubc88\uc5ed \ubc84\ud2bc\uc744 \ub204\ub974\uba74 \uc5ec\uae30\uc5d0 \uc313\uc5ec\uc694.</div><button class="btn" style="display:flex;margin:0 auto" data-act="libRestore">\ubc88\uc5ed \uae30\ub85d\uc5d0\uc11c \uc11c\uc7ac \ub2e4\uc2dc \ub9cc\ub4e4\uae30</button>'; return; }
    // \ud0dc\uadf8\ub85c \uace8\ub77c \ubcf4\uae30: \uc11c\uc7ac \uc704 \uce69 (\ud0dc\uadf8\uac00 \ud558\ub098\ub77c\ub3c4 \uc788\uc744 \ub54c\ub9cc)
    var cnt = {}; ws.forEach(function (w) { (w.tags || []).forEach(function (t) { cnt[t] = (cnt[t] || 0) + 1; }); });
    var tl = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a.localeCompare(b); });
    if (libTag && !cnt[libTag]) libTag = null;
    var h = '';
    if (tl.length) h += '<div class="tagbar"><button class="chip' + (libTag ? '' : ' on') + '" data-act="libTag" data-tag="">\uc804\uccb4</button>' +
      tl.map(function (t) { var c = COV_C[coverHash('tag:' + t) % COV_C.length]; return '<button class="chip' + (libTag === t ? ' on' : '') + '" style="--tc:' + c + '" data-act="libTag" data-tag="' + esc(t) + '">' + esc(t) + '<small>' + cnt[t] + '</small></button>'; }).join('') + '</div>';
    if (libTag) {
      h += '<div class="grid">' + ws.filter(function (w) { return (w.tags || []).indexOf(libTag) >= 0; }).map(tileHtml).join('') + '</div>';
      pgB.innerHTML = h; return;
    }
    var w0 = ws[0];
    if (!gget('lpSeen', 0)) h += '<p class="lphint">\ud45c\uc9c0\ub97c \uae38\uac8c \ub204\ub974\uba74 TXT \uc800\uc7a5, \ud0dc\uadf8, \uc9c0\uc6b0\uae30\ub97c \ud560 \uc218 \uc788\uc5b4\uc694</p>';
    h += '<button class="cont" data-act="open" data-id="' + esc(w0.id) + '" data-u="' + esc(w0.last.url) + '">' + coverHtml(w0.id) +
      '<div class="ci"><small>\uc774\uc5b4 \uc77d\uae30</small><b>' + esc(bookName(w0)) + '</b><span>' + esc(w0.last.title) + ' (' + relTime(w0.ts) + ')' + '</span>' + tagsHtml(w0) + '</div>' + I.next + '</button>';
    if (ws.length > 1) {
      h += '<div class="grid">';
      ws.slice(1).forEach(function (w) { h += tileHtml(w); });
      h += '</div>';
    }
    h += '<button class="btn" style="display:flex;margin:34px auto 0;font-size:13px;min-height:44px;color:var(--mut)" data-act="libRestore">\ubc88\uc5ed \uae30\ub85d\uc5d0\uc11c \uc11c\uc7ac \ub2e4\uc2dc \ub9cc\ub4e4\uae30</button>';
    pgB.innerHTML = h; pgB.scrollTop = 0;
  }

  // ===================== \ubaa9\ucc28 =====================
  var tocMem = {}, tocNoSub = [], tocLoad = {}, tocProg = {}, tocGen = 0, cfWait = false;
  // \ubaa9\ucc28 \ubd88\ub7ec\uc624\uae30\ub294 \uc791\ud488\ub9c8\ub2e4 \ud55c \ubc88\ub9cc: \uc791\ud488\uc744 \uc5f4 \ub54c \ubbf8\ub9ac \uc2dc\uc791\ud574 \ub450\uace0, \ubaa9\ucc28\ub97c \uc5f4\uba74 \uc774\ubbf8 \ud558\ub358 \uac78 \uc774\uc5b4\uc11c \uae30\ub2e4\ub9bc (\ucc98\uc74c\ubd80\ud130 \ub2e4\uc2dc \ubc1b\uc9c0 \uc54a\uac8c)
  function tocGet(tu, chUrl) {
    if (tocMem[tu] && tocMem[tu].length) return Promise.resolve(tocMem[tu]);
    if (tocLoad[tu]) return tocLoad[tu];
    var g = tocGen;
    var p = tocLoad[tu] = loadToc(tu, chUrl, function (pn, cn) { if (g === tocGen) tocProg[tu] = [pn, cn]; }).then(function (list) {
      if (g !== tocGen) return list; // \uadf8\uc0ac\uc774 \ubaa9\ucc28 \uc0c8\ub85c\uace0\uce68 \ub4f1\uc73c\ub85c \ube44\uc6e0\uc73c\uba74 \uacb0\uacfc\ub97c \uae30\uc5b5\ud558\uc9c0 \uc54a\uc74c
      delete tocLoad[tu]; delete tocProg[tu];
      if (list && list.length) { tocMem[tu] = list; try { chapters.forEach(fixNav); updateTail(); } catch (e) { } }
      return list;
    }, function (e) { if (g === tocGen) { delete tocLoad[tu]; delete tocProg[tu]; } throw e; }); // \uc2e4\ud328\ub294 \uae30\uc5b5\ud558\uc9c0 \uc54a\uc74c (\ubaa9\ucc28\ub97c \uc5f4\uba74 \ub2e4\uc2dc \uc2dc\ub3c4)
    return p;
  }
  function tocReset() { tocGen++; tocMem = {}; tocLoad = {}; tocProg = {}; }
  // \uc608\uc804\uc5d0 \ubc88\ud638\ub9cc\uc73c\ub85c \uc800\uc7a5\ub41c \ud654 \uc81c\ubaa9: \uc6d0\ubcf8 \ud398\uc774\uc9c0\ub97c \ub2e4\uc2dc \uc77d\uc5b4 \uc18c\uc81c\ubaa9\uc744 \ucc3e\uace0, \ucc3e\uc740 \uac83\ub9cc \ud55c \ubc88\uc5d0 \ubc88\uc5ed\ud574 \ucc44\uc6c0
  async function findSubtitles() {
    var list = tocNoSub.slice(0, 80), found = [], done = 0;
    if (!list.length) return;
    toast('\uc6d0\ubcf8 \ud398\uc774\uc9c0\uc5d0\uc11c \uc18c\uc81c\ubaa9\uc744 \ucc3e\ub294 \uc911 (0/' + list.length + ')');
    async function one(u) {
      try {
        var d = await getDoc(u), t = titleOf(d), bd = findBody(d);
        var t0 = t; if (bd) t = liftFor(u, t, lines(bd)).t;
        var sub = stripNum(t);
        if (sub && (hanOnly(sub) > 0 || latLen(sub) > 2)) found.push({ u: u, t: t.replace(/\s+/g, ' ').trim(), body: t !== t0 });
      } catch (e) { }
      done++; if (done % 5 === 0) toast('\uc6d0\ubcf8 \ud398\uc774\uc9c0\uc5d0\uc11c \uc18c\uc81c\ubaa9\uc744 \ucc3e\ub294 \uc911 (' + done + '/' + list.length + ')');
    }
    for (var i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(one));
    // \uc5ec\ub7ec \ud654\uc5d0 \ub611\uac19\uc774 \ubd99\uc740 \uae00\uc740 \uc18c\uc81c\ubaa9\uc774 \uc544\ub2c8\ub77c \uc0ac\uc774\ud2b8 \ubb38\uad6c(\uc791\ud488\uba85\u00b7\uba54\ub274 \ub4f1)\ub77c \ubc84\ub9bc
    var cnt = {}; found.forEach(function (f) { var k = stripNum(f.t); cnt[k] = (cnt[k] || 0) + 1; });
    found = found.filter(function (f) { return cnt[stripNum(f.t)] === 1 || found.length === 1; });
    if (!found.length) { toast('\uc6d0\ubcf8 \ud398\uc774\uc9c0\uc5d0\ub3c4 \uc18c\uc81c\ubaa9\uc774 \uc5c6\uc5b4\uc694 (' + list.length + '\uac1c \ud655\uc778)'); return; }
    toast('\uc18c\uc81c\ubaa9 ' + found.length + '\uac1c\ub97c \ubc88\uc5ed\ud558\ub294 \uc911');
    try {
      var it = chapters[curIndex()] || lastItem();
      var sys = '\ub108\ub294 \uc911\uad6d\uc5b4 \uc6f9\uc18c\uc124 \uc81c\ubaa9 \ubc88\uc5ed\uac00\ub2e4. \uac01 \uc904\uc740 \ud55c \ud654\uc758 \uc81c\ubaa9\uc774\ub2e4. \uc904\ub9c8\ub2e4 \ud55c\uad6d\uc5b4\ub85c \ubc88\uc5ed\ud574 \uac19\uc740 \uc904 \uc218\ub85c\ub9cc \ucd9c\ub825\ud55c\ub2e4. \ubc88\ud638\ub294 \uc22b\uc790 \uadf8\ub300\ub85c \ub450\uace0, \uc0ac\ub78c \uc774\ub984\uc740 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc4f4\ub2e4. \uc124\uba85\uc740 \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.' +
        (it && namesText(it.ch.id) ? '\n\n\uc778\ubb3c \uc774\ub984 \ud45c\uae30:\n' + namesText(it.ch.id) : '');
      var out = (await callApi(found.map(function (f) { return f.t; }).join('\n'), 0.2, sys, null, null, null, { n: 3 })).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (out.some(badTitle) || out.length !== found.length) throw new Error('\ubaa8\ub378\uc774 \uc81c\ubaa9 \ubc88\uc5ed\uc744 \uac70\uc808\ud588\uc5b4\uc694'); // \uac70\uc808 \ubb38\uad6c\uac00 \uc81c\ubaa9 \uc790\ub9ac\uc5d0 \ub4e4\uc5b4\uac00\uc9c0 \uc54a\uac8c \ud1b5\uc9f8\ub85c \ubc84\ub9bc
      var n = 0;
      found.forEach(function (f, k) {
        var ko = out[k]; if (!ko || hanOnly(ko) > ko.length / 2 || latLen(ko) > ko.length / 2) return;
        var v = cacheGet(f.u); if (!v) return; v.title = ko;
        // \ubcf8\ubb38 \uccab \uc904\uc5d0\uc11c \ucc3e\uc740 \uc18c\uc81c\ubaa9\uc774\uba74 \ubc88\uc5ed\ubcf8 \uccab \uc904(\uac19\uc740 \uc18c\uc81c\ubaa9)\uc740 \ubcf8\ubb38\uc5d0\uc11c \ube8c
        if (f.body && v.lines && v.lines.length > 3 && v.lines[0].length <= 60 && !/^[\u201c\u300c\u300e"']/.test(v.lines[0])) { v.lines = v.lines.slice(1); if (v.parts && v.parts[0]) v.parts[0]--; }
        cachePut(f.u, v, (cIndex()[ckey(f.u)] || {}).w); n++;
        chapters.forEach(function (c) { if (ckey(c.ch.url) === ckey(f.u)) { if (c.v) c.v.title = ko; setTitle(c, ko); } });
      });
      toast('\uc18c\uc81c\ubaa9 ' + n + '\uac1c\ub97c \ucc44\uc6e0\uc5b4\uc694');
      renderToc();
    } catch (e) { toast('\uc18c\uc81c\ubaa9\uc744 \ubc88\uc5ed\ud558\uc9c0 \ubabb\ud588\uc5b4\uc694: ' + String(e.message).slice(0, 40)); }
  }
  // \ubaa9\ucc28 \ub9c1\ud06c \uae00\uc790\uc5d0 \ubd99\uc740 \uc0ac\uc774\ud2b8 \ud45c\uc2dc(\u514d\u8d39\u00b7\u6700\u65b0\u00b7VIP \uac19\uc740 \ub531\uc9c0, \uc55e\uc758 \uc21c\ubc88)\ub97c \uac77\uc5b4\ub0c4: '09 \u6700\u65b0 \u7b2c8\u7ae0' \u2192 '\u7b2c8\u7ae0', '\u7b2c2\u7ae0 \u514d\u8d39' \u2192 '\u7b2c2\u7ae0'
  var TOCTAG = /(^|\s)(\u514d\u8d39|\u514d\u8cbb|\u6700\u65b0|\u6700\u65b0\u7ae0[\u8282\u7bc0]|VIP|vip|\u6536\u8d39|\u6536\u8cbb|\u4ed8\u8d39|\u4ed8\u8cbb|new|NEW|hot|HOT|\u70ed|\u71b1|\u8350|\u85a6|\u63a8\u8350|\u63a8\u85a6|\u66f4\u65b0|\u8a66\u8b80|\u8bd5\u8bfb|\u9650\u514d)(?=\s|$)/g;
  function tocText(raw) {
    var t0 = String(raw || '').replace(/\s+/g, ' ').trim(), t = t0;
    for (var i = 0; i < 3; i++) t = t.replace(TOCTAG, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/(\u514d\u8d39|\u514d\u8cbb|\u6536\u8d39|\u6536\u8cbb|\u4ed8\u8d39|\u4ed8\u8cbb|VIP)$/, '').trim();
    t = t.replace(/^(\u7ae0[\u7bc0\u8282]\u5217\u8868|\u76ee[\u9304\u5f55])[\s:\uff1a\ufe30]+(?=\u7b2c)/, ''); // '\u7ae0\u7bc0\u5217\u8868 \u7b2c179\u7ae0 \u2026'
    t = t.replace(/^\d{1,4}[.\u3001]?\s+(?=\u7b2c\s*[\d\u96f6\u3007\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343\u4e24]+\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71])/, ''); // \uc21c\ubc88 + \u7b2cN\u7ae0
    return t || t0;
  }
  function parseToc(doc, tocUrl, chUrl, raw) {
    var dir = workId(String(chUrl || '').replace(/[?#].*$/, '').replace(/\/$/, '')), seen = {}, out = [];
    var CHRX = /\u7b2c\s*[\d\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343\u96f6\u3007\u4e24]+\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71]|^\s*\d+[\.\u3001\s]|^\s*((vol(ume)?|book)\.?\s*\d+\s*[-:,]?\s*)?(chapter|chap|ch|episode|ep|part)\.?\s*\d+/i;
    var as = [].slice.call(doc.querySelectorAll('a[href]'));
    // \ud654 \uace0\ub974\uae30 \uc120\ud0dd \uc0c1\uc790(\uc6cc\ub4dc\ud504\ub808\uc2a4 \uc18c\uc124 \uc0ac\uc774\ud2b8 \ub4f1)\ub3c4 \ub9c1\ud06c\ucc98\ub7fc \ubd04
    [].forEach.call(doc.querySelectorAll('select option'), function (o) {
      var v = o.getAttribute('data-redirect') || o.getAttribute('value') || '';
      if (/^(https?:)?\/\/|^\//.test(v)) as.push({ getAttribute: function () { return v; }, textContent: o.textContent });
    });
    function take(test) {
      out = []; seen = {};
      as.forEach(function (a) {
        var u; try { u = new URL(a.getAttribute('href'), tocUrl).href.replace(/#.*$/, ''); } catch (e) { return; }
        var t = tocText(a.textContent);
        if (!t || u === tocUrl || isPageLink(u, t, tocUrl) || !test(u, t)) return;
        if (seen[u]) { // \uac19\uc740 \ud654\uac00 \ub610 \ub098\uc634: \uc55e\uc758 \uac83\uc774 \ubaa9\ub85d\uacfc \ub3d9\ub5a8\uc5b4\uc9c4 \ud558\ub098\uc9dc\ub9ac(\uc791\ud488 \uc18c\uac1c\uc758 '\ucd5c\uc2e0 \ud654' \ub9c1\ud06c \ub4f1)\uba74 \ub4a4\uc758 \ubaa9\ub85d \ucabd \uc790\ub9ac\ub85c \uc62e\uae40
          var j = out.map(function (o) { return o.u; }).indexOf(u), o = out[j], nx = out[j + 1], n0 = chNum(o.t), n1 = nx ? chNum(nx.t) : null;
          if (j >= 0 && nx && n0 != null && n1 != null && Math.abs(n1 - n0) > 2) { out.splice(j, 1); out.push({ u: u, t: t }); }
          return;
        }
        seen[u] = 1; out.push({ u: u, t: t });
      });
    }
    var CHU = /\.(s?html?|php)$|\/\d+([-_.]\d{1,2})?\/?$|\/(chapter|chap|ch|episode|ep)[-_]?\d+[^\/]*\/?$/i;
    take(function (u) { return u.indexOf(dir) === 0 && CHU.test(u); });
    var dir2 = workId(String(tocUrl || '').replace(/[?#].*$/, '')); // \uc9c0\uae08 \ud654\uac00 \ubaa9\ucc28\uc640 \ub2e4\ub978 \ud3f4\ub354\uc5d0 \uc788\uc744 \ub54c(\ucd5c\uc2e0 \ud654 \uc0c1\uc790\uc758 \uc8fc\uc18c \ub4f1): \ubaa9\ucc28 \ud398\uc774\uc9c0 \ud3f4\ub354\ub85c
    if (out.length < 5 && dir2 && dir2 !== dir && dir2.length > 9) take(function (u) { return u.indexOf(dir2) === 0 && CHU.test(u); });
    if (out.length < 5) take(function (u, t) { return CHRX.test(t); });
    return raw ? out : sortToc(dedupeSame(dropDupBlock(out)));
  }
  // \ubaa9\ucc28\uac00 \uc5ec\ub7ec \ucabd\uc73c\ub85c \ub098\ub25c \uc0ac\uc774\ud2b8: \ucabd \ub9c1\ud06c(1 2 3 / \u4e0b\u4e00\u9801 / 1-100\u7ae0 / \uc120\ud0dd \uc0c1\uc790)\ub97c \ub530\ub77c\uac00 \uc804\ubd80 \ubaa8\uc74c
  var PAGE_T = /^\s*(\d{1,3}|\u4e0b\u4e00?[\u9801\u9875]|[\u5c3e\u672b][\u9801\u9875]|\u6700[\u5f8c\u540e]\u4e00?[\u9801\u9875]|next|\u203a|\u00bb|>>?|\u7b2c\s*\d+\s*[\u9801\u9875]|\d+\s*[-~\uff5e\u2014\u2013]\s*\d+\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71]?)\s*$/i;
  var FULL_T = /(\u5b8c\u6574|\u5168\u90e8|\u6240\u6709|\u5168\u672c)\s*(\u76ee[\u9304\u5f55]|\u7ae0[\u7bc0\u8282]|\u5217\u8868)|\u67e5\u770b(\u5168\u90e8|\u66f4\u591a|\u5b8c\u6574)|\u66f4\u591a\u7ae0[\u7bc0\u8282]|\u7ae0[\u7bc0\u8282]\u76ee[\u9304\u5f55]|\u9ede\u64ca\u67e5\u770b|\u70b9\u51fb\u67e5\u770b/;
  var PAGE_W = /^\s*(\u4e0b\u4e00?[\u9801\u9875]|[\u4e0a\u524d\u9996\u5c3e\u672b]\u4e00?[\u9801\u9875]|\u6700[\u5f8c\u540e]\u4e00?[\u9801\u9875]|next|prev|\u203a|\u00bb|\u2039|\u00ab|<<?|>>?)\s*$/i;
  function pgShape(u) { return String(u).replace(/#.*$/, '').replace(/[_\-]?\d+/g, '').replace(/\/(index)?(\.\w+)?$/, ''); }
  // \ubaa9\ucc28\uc758 \ucabd \ub118\uae40 \ub9c1\ud06c\uc778\uc9c0 (\uc22b\uc790\ub9cc \uc788\ub294 \ub9c1\ud06c\ub294 \uc8fc\uc18c \ubaa8\uc591\uc774 \ubaa9\ucc28\uc640 \uac19\uc744 \ub54c\ub9cc \u2014 \ud654 \uc81c\ubaa9\uc774 '011'\ucc98\ub7fc \uc22b\uc790\ubfd0\uc778 \uc0ac\uc774\ud2b8\ub3c4 \uc788\uc5b4\uc11c)
  function isPageLink(u, t, tocUrl) {
    if (PAGE_W.test(t)) return true;
    if (!PAGE_T.test(t)) return false;
    return pgShape(u) === pgShape(tocUrl) || /[?&](page|p|pn|pageno|pageindex)=\d+/i.test(u);
  }
  function tocPages(doc, base, chSet) {
    var out = [], h = hostOf(base);
    function add(u) {
      try { u = new URL(u, base).href.replace(/#.*$/, ''); } catch (e) { return; }
      if (hostOf(u) !== h || chSet[u] || out.indexOf(u) >= 0 || u === base) return;
      out.push(u);
    }
    [].forEach.call(doc.querySelectorAll('select option[value]'), function (o) {
      var v = o.getAttribute('value'); if (v && /[\/.?=]/.test(v) && /\d/.test(o.textContent + v)) add(v);
    });
    [].forEach.call(doc.querySelectorAll('a[href]'), function (a) {
      var t = a.textContent.replace(/\s+/g, ' ').trim(), hr = a.getAttribute('href');
      if (!hr || /^\s*(javascript:|#)/i.test(hr)) return;
      var au; try { au = new URL(hr, base).href; } catch (e) { return; }
      if (isPageLink(au, t, base) && !/^\s*([\u4e0a\u524d\u9996]|prev|\u2039|\u00ab|<)/i.test(t)) add(hr);
    });
    return out;
  }
  // \ud654 \ubaa9\ub85d\uc744 \uc2a4\ud06c\ub9bd\ud2b8\ub85c \ub2a6\uac8c \uadf8\ub9ac\ub294 \ubaa9\ucc28 \ud398\uc774\uc9c0: \uc228\uc740 \ucc3d\uc5d0\uc11c \uc5f4\uc5b4 \ubaa9\ub85d\uc774 \ub354 \ub298\uc9c0 \uc54a\uc744 \ub54c\uae4c\uc9c0 \uae30\ub2e4\ub9bc
  function getTocLive(url, chUrl) {
    return new Promise(function (res) {
      var f = document.createElement('iframe'), t0 = Date.now(), last = -1, lastCh = Date.now(), fin = false;
      f.__nvKeep = 1; f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      f.style.cssText = 'position:fixed;left:-10000px;top:0;width:420px;height:900px;border:0;visibility:hidden';
      function end(d) { if (fin) return; fin = true; clearInterval(iv); setTimeout(function () { f.remove(); }, 50); res(d); }
      var iv = setInterval(function () {
        var d = null; try { d = f.contentDocument; } catch (e) { }
        if (d && d.readyState !== 'loading' && d.location && d.location.href !== 'about:blank') {
          var n = 0; try { n = parseToc(d, url, chUrl, true).length; } catch (e) { }
          if (n !== last) { last = n; lastCh = Date.now(); }
          // \uc0ac\uc774\ud2b8\uac00 \ub9c9\uc544\uc11c \uc9e7\uc740 \uc624\ub958 \ud654\uba74\ub9cc \ub72c \ucc44 \uadf8\ub300\ub85c\uba74 \uc624\ub798 \uae30\ub2e4\ub9ac\uc9c0 \uc54a\uc74c (\uc778\uc99d \ud654\uba74\uc740 \uba87 \ucd08 \ub4a4 \ub2e4\ub978 \uc8fc\uc18c\ub85c \ub118\uc5b4\uac00\ub2c8 \uc8fc\uc18c\uac00 \uadf8\ub300\ub85c\uc77c \ub54c\ub9cc)
          var bt = 0; try { bt = (d.body && d.body.textContent || '').trim().length; } catch (e) { }
          if (!n && bt < 400 && Date.now() - t0 > 6000 && d.location.href === (f._h0 || (f._h0 = d.location.href))) return end(null);
          if ((n >= 3 && Date.now() - lastCh > 1500) || Date.now() - t0 > 12000) { var c = null; try { c = new DOMParser().parseFromString(d.documentElement.outerHTML, 'text/html'); } catch (e) { } return end(c); }
        } else if (Date.now() - t0 > 12000) end(null);
      }, 400);
      f.src = url; document.documentElement.appendChild(f);
    });
  }
  // \uc6cc\ub4dc\ud504\ub808\uc2a4 \uc18c\uc124 \ud14c\ub9c8(Madara \ub4f1): \ud654 \ubaa9\ub85d\uc744 \ub530\ub85c \uc694\uccad\ud574\uc11c \ubc1b\uc544 \uc634 (\uc791\ud488\uc8fc\uc18c/ajax/chapters/, \uc548 \ub418\uba74 admin-ajax)
  async function postDoc(u, body) {
    var same = false, su = sameUrl(u); if (su) { same = true; u = su; }
    var hd = { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' }, txt = null;
    if (same) { try { var r0 = await pageXhr('POST', u, body || '', hd, false); if (r0.status >= 200 && r0.status < 300) txt = r0.responseText || ''; } catch (e) { } }
    if (same && txt == null) { try { var r = await fetch(u, { method: 'POST', credentials: 'include', headers: hd, body: body || '' }); if (r.ok) txt = await r.text(); } catch (e) { } }
    if (txt == null) { var r2 = await gxhr({ method: 'POST', url: u, data: body || '', headers: hd, timeout: 30000 }); if (r2.status >= 200 && r2.status < 300) txt = r2.responseText || ''; }
    return txt == null ? null : new DOMParser().parseFromString(txt, 'text/html');
  }
  async function madaraToc(doc, tocUrl) {
    var holder = doc.querySelector('#manga-chapters-holder, [data-id].c-page-content, .page-content-listing');
    if (!holder && !/wp-manga|madara/i.test((doc.body && doc.body.className) || '')) return null;
    var base = tocUrl.split(/[?#]/)[0].replace(/\/?$/, '/'), d = null;
    try { d = await postDoc(base + 'ajax/chapters/', ''); } catch (e) { }
    if (d && d.querySelectorAll('a[href]').length >= 2) return d;
    var id = (doc.querySelector('#manga-chapters-holder') || {}).getAttribute && doc.querySelector('#manga-chapters-holder').getAttribute('data-id');
    if (id) { try { d = await postDoc(new URL('/wp-admin/admin-ajax.php', tocUrl).href, 'action=manga_get_chapters&manga=' + encodeURIComponent(id)); } catch (e) { } }
    return d && d.querySelectorAll('a[href]').length >= 2 ? d : null;
  }
  async function loadToc(tocUrl, chUrl, onProg) {
    var doc = null, base = tocUrl, err0 = null, live = false;
    try { doc = await getDoc(tocUrl); } catch (e) { err0 = e; } // 403 \ub4f1\uc73c\ub85c \ub9c9\ud788\uba74: \uc228\uc740 \ucc3d\uc73c\ub85c \uc9c1\uc811 \uc5f4\uac70\ub098 \ud654 \ud398\uc774\uc9c0\uc758 '\ud654 \uace0\ub974\uae30'\ub85c
    if (!doc) {
      if (chUrl) { try { var cd0 = await getDoc(chUrl); if (parseToc(cd0, chUrl, chUrl, true).length >= 3 && cd0.querySelector('select option')) { doc = cd0; base = tocUrl = chUrl; } } catch (e) { } }
      if (!doc && !(err0 && err0.cf)) { doc = await getTocLive(tocUrl, chUrl); live = true; } // \uc0ac\ub78c\uc778\uc9c0 \ud655\uc778 \ud654\uba74\uc740 \uc228\uc740 \ucc3d\uc73c\ub85c \ubabb \ub118\uae30\ub2c8 \uae30\ub2e4\ub9ac\uc9c0 \uc54a\uc74c
      if (!doc) throw err0 || new Error('\ubaa9\ucc28 \ud398\uc774\uc9c0\ub97c \uc5f4\uc9c0 \ubabb\ud588\uc5b4\uc694');
    }
    // \ud55c \uc791\ud488\uc744 \ucabd\uc73c\ub85c \uc774\uc5b4 \uc62c\ub9b0 \uc0ac\uc774\ud2b8: \ubaa9\ucc28\uac00 \ub530\ub85c \uc5c6\uc5b4\uc11c '\u5c3e\u9875' \ubc88\ud638\ub85c 1\ucabd\ubd80\ud130 \ub05d \ucabd\uae4c\uc9c0.
    // \ud398\uc774\uc9c0 \uc544\ub798\uc758 '\ucd94\ucc9c \uc18c\uc124' \ubaa9\ub85d\uc774 \ubaa9\ucc28\ucc98\ub7fc \uc77d\ud788\ubbc0\ub85c \ubaa9\ucc28 \uc77d\uae30\ubcf4\ub2e4 \uba3c\uc800 \ubd04 (\uc9c0\uae08 \ud654\ub3c4 \uadf8 \ucabd\ub4e4 \uc911 \ud558\ub098\uc77c \ub54c\ub9cc)
    var sq = seqPages(doc, tocUrl, chUrl);
    if (!sq && chUrl && seqStem(chUrl) && seqStem(chUrl) === seqStem(tocUrl)) { try { sq = seqPages(await getDoc(chUrl), chUrl, chUrl); } catch (e) { } }
    if (sq) return sq;
    if (parseToc(doc, tocUrl, chUrl, true).length < 3) { var md = await madaraToc(doc, tocUrl); if (md) doc = md; }
    if (parseToc(doc, tocUrl, chUrl, true).length < 3 && chUrl) { // \ud654 \ud398\uc774\uc9c0\uc758 '\ud654 \uace0\ub974\uae30' \uc0c1\uc790\uc5d0 \uc804\uccb4 \ubaa9\ub85d\uc774 \uc788\uc73c\uba74 \uadf8\uac78\ub85c (\uc228\uc740 \ucc3d\ubcf4\ub2e4 \ube60\ub984)
      try { var cd = await getDoc(chUrl); if (parseToc(cd, chUrl, chUrl, true).length >= 3 && cd.querySelector('select option')) { doc = cd; base = chUrl; tocUrl = chUrl; } } catch (e) { }
    }
    if (parseToc(doc, tocUrl, chUrl, true).length < 3 && !live) { var ld = await getTocLive(tocUrl, chUrl); if (ld) doc = ld; } // \uc228\uc740 \ucc3d\uc740 \ud55c \ubc88\ub9cc
    var fl = [].filter.call(doc.querySelectorAll('a[href]'), function (a) { return FULL_T.test(a.textContent) && a.textContent.length < 20; })[0];
    if (fl) { try { var fu = new URL(fl.getAttribute('href'), tocUrl).href; if (fu.split('#')[0] !== tocUrl.split('#')[0]) { doc = await getDoc(fu); base = fu; } } catch (e) { } }
    var all = [], seen = {}, seenN = {}, keepDir = null; // seenN: www/m./https/\ub05d\uc758 / \ucc28\uc774\ub9cc \ub098\ub294 \uac19\uc740 \uc8fc\uc18c
    // keepDir: \uccab \ucabd\uc758 \ud654\ub4e4\uc774 \uac70\uc758 \ub2e4 \ud55c \ud3f4\ub354\uc5d0 \uc788\uc73c\uba74 \ub2e4\uc74c \ucabd\ubd80\ud130\ub3c4 \uadf8 \ud3f4\ub354 \uac83\ub9cc (\uc606 \uce78\uc758 \ub2e4\ub978 \uc791\ud488 \ub9c1\ud06c\uac00 \uc11e\uc774\uc9c0 \uc54a\uac8c)
    function addList(d, u) { parseToc(d, u, chUrl, true).forEach(function (c) { var nk = normU(c.u); if (seen[c.u] || seenN[nk] || (keepDir && c.u.indexOf(keepDir) !== 0)) return; seen[c.u] = 1; seenN[nk] = 1; all.push(c); }); }
    addList(doc, base);
    var wd = workId(chUrl); if (all.filter(function (c) { return c.u.indexOf(wd) === 0; }).length > all.length * 0.6) keepDir = wd;
    var done = {}, queue = tocPages(doc, base, seen), t0 = Date.now(); done[base] = 1;
    while (queue.length && Object.keys(done).length < 80 && Date.now() - t0 < 60000) {
      var batch = queue.splice(0, 4).filter(function (u) { return !done[u]; });
      batch.forEach(function (u) { done[u] = 1; });
      var docs = await Promise.all(batch.map(function (u) { return getDoc(u).then(function (d) { return { d: d, u: u }; }, function () { return null; }); }));
      docs.forEach(function (x) {
        if (!x) return; var n0 = all.length; addList(x.d, x.u);
        if (all.length > n0) tocPages(x.d, x.u, seen).forEach(function (u) { if (!done[u] && queue.indexOf(u) < 0) queue.push(u); });
      });
      if (onProg) onProg(Object.keys(done).length, all.length);
    }
    if (all.length < 3 && chUrl) { try { addList(await getDoc(chUrl), chUrl); } catch (e) { } } // \ubaa9\ucc28\uc5d0\uc11c \ubabb \ucc3e\uc73c\uba74 \ud654 \ud398\uc774\uc9c0\uc758 '\ud654 \uace0\ub974\uae30' \uc0c1\uc790\uc5d0\uc11c
    return sortToc(dedupeSame(dropDupBlock(all)));
  }
  // 'X.html, X_2.html \u2026 X_N.html' \ucc98\ub7fc \ud55c \uc791\ud488\uc744 \ucabd\uc73c\ub85c \uc774\uc5b4 \uc62c\ub9b0 \uc0ac\uc774\ud2b8(52\u4e66\u5e93 \ub4f1): '\u5c3e\u9875'(\ub05d \ucabd) \ub9c1\ud06c\ub85c \uc804\uccb4 \ucabd \ubaa9\ub85d\uc744 \ub9cc\ub4e6
  var LASTP = /^\s*(\u5c3e[\u9875\u9801]|\u672b[\u9875\u9801]|\u6700[\u540e\u5f8c]\u4e00?[\u9875\u9801]|last)\s*$/i;
  // 'X.html'\uacfc 'X_7.html'\uc740 \ub458 \ub2e4 'X.html' \ubb36\uc74c
  function seqStem(u) { var m = String(u).replace(/#.*$/, '').match(/^(.*\/[^\/_]*?)(?:[_-]\d+)?(\.\w+)$/); return m ? m[1] + m[2] : null; }
  function seqPages(doc, base, chUrl) {
    var a = [].filter.call(doc.querySelectorAll('a[href]'), function (x) { return LASTP.test(x.textContent); })[0];
    if (!a) return null;
    var lu; try { lu = new URL(a.getAttribute('href'), base).href.replace(/#.*$/, ''); } catch (e) { return null; }
    var m = lu.match(/^(.*\/[^\/]*?)([_-])(\d+)(\.\w+)$/); if (!m) return null;
    var n = +m[3], first = m[1] + m[4];
    if (n < 3 || n > 5000) return null;
    function inSeq(u) { var b0 = String(u).replace(/#.*$/, ''); return b0 === first || (b0.indexOf(m[1] + m[2]) === 0 && /^\d+\.\w+$/.test(b0.slice((m[1] + m[2]).length))); }
    if (!inSeq(base)) return null; // \ubaa9\ucc28\ub85c \uc4f4 \uc8fc\uc18c\ub3c4, \uc9c0\uae08 \ud654\ub3c4 \uc774 \uc791\ud488\uc758 \ud55c \ucabd\uc774\uc5b4\uc57c \ud568 (\ubaa9\ucc28\uac00 \uc5ec\ub7ec \ucabd\uc778 \ubcf4\ud1b5 \uc0ac\uc774\ud2b8\uc640 \uad6c\ubd84)
    if (chUrl && !inSeq(chUrl)) return null;
    var out = [{ u: first, t: '1' }];
    for (var i = 2; i <= n; i++) out.push({ u: m[1] + m[2] + i + m[4], t: String(i) });
    return out;
  }
  // \ubaa9\ucc28 \uc815\ub82c: \uc0ac\uc774\ud2b8\uac00 '\ucd5c\uc2e0 \ud654\ubd80\ud130' \ubcf4\uc5ec\uc8fc\uac70\ub098 '\ucc98\uc74c\ubd80\ud130 \uc77d\uae30' \ub9c1\ud06c\ub97c \uc11e\uc5b4 \ub46c\ub3c4 1\ud654\ubd80\ud130 \ucc28\ub840\ub300\ub85c
  var CN = { '\u96f6': 0, '\u3007': 0, '\u4e00': 1, '\u4e8c': 2, '\u4e24': 2, '\u5169': 2, '\u4e09': 3, '\u56db': 4, '\u4e94': 5, '\u516d': 6, '\u4e03': 7, '\u516b': 8, '\u4e5d': 9 };
  function cnNum(t) {
    var n = 0, cur = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (c in CN) cur = CN[c];
      else if (c === '\u5341') { n += (cur || 1) * 10; cur = 0; }
      else if (c === '\u767e') { n += (cur || 1) * 100; cur = 0; }
      else if (c === '\u5343') { n += (cur || 1) * 1000; cur = 0; }
      else if (c === '\u842c' || c === '\u4e07') { n = (n + cur) * 10000; cur = 0; }
    }
    return n + cur;
  }
  function chNum(t) {
    var m = t.match(/\u7b2c\s*(\d+)\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71\u5377\u96c6\u7bc7]/) || t.match(/\b(?:chapter|chap|ch|episode|ep)\.?\s*(\d+)/i) || t.match(/^\s*(\d+)(?!\d)/) || t.match(/(?:^|\D)(\d{1,5})(?:\D|$)/);
    if (m) return +m[1];
    m = t.match(/\u7b2c\s*([\u96f6\u3007\u4e00\u4e8c\u4e24\u5169\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343\u842c\u4e07]+)\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71\u5377\u96c6\u7bc7]/);
    if (m) return cnNum(m[1]);
    if (/[\u958b\u5f00]\u59cb[\u95b1\u9605][\u8b80\u8bfb]|\u5f9e\u982d|\u4ece\u5934|\u7b2c\u4e00[\u7ae0\u56de]|\u5e8f\u7ae0|\u6954\u5b50/.test(t)) return 0.5; // '\ucc98\uc74c\ubd80\ud130 \uc77d\uae30' \uac19\uc740 \ub9c1\ud06c = 1\ud654 \uc55e
    return null;
  }
  // \uc5ec\ub7ec \uc774\uc57c\uae30\ub97c \ud55c \ubaa9\ucc28\uc5d0 \ubaa8\uc740 \ud569\ubcf8(\uc608: '\u4ed9\u541b\u5e08\u72363', '\u56fd\u516c\u59d0\u592b3', '\u7687\u5e1d\u59d1\u72363'\u2026): \ub05d\uc758 \ubc88\ud638\ub294 \uc774\uc57c\uae30\ub9c8\ub2e4\uc758 \ubc88\ud638\ub77c
  // \ubc88\ud638\ub85c\ub9cc \uc904 \uc138\uc6b0\uba74 \uc774\uc57c\uae30\ub4e4\uc774 \ub4a4\uc11e\uc784. \ubc88\ud638\ub97c \ube80 \uc774\ub984\uc774 \uac19\uc740 \uac83\ub07c\ub9ac \ubb36\uace0, \ubb36\uc74c\uc740 \uc0ac\uc774\ud2b8\uc5d0 \ucc98\uc74c \ub098\uc628 \uc21c\uc11c, \ubb36\uc74c \uc548\uc740 \ubc88\ud638 \uc21c
  var PAREN = /\s*[\uff08(\u3010\[][^\uff09)\u3011\]]*[\uff09)\u3011\]]\s*/g;
  function tocNumOf(t) { return chNum(String(t || '').replace(PAREN, ' ')); } // '(06-23)', '(650\u73e0\u73e0\u52a0\u66f4)' \uac19\uc740 \uad04\ud638 \uc18d \uc22b\uc790\ub294 \ubc88\ud638\uac00 \uc544\ub2d8
  function tocStem(t) {
    return String(t || '').replace(PAREN, ' ').replace(/\u7b2c\s*[\d\u96f6\u3007\u4e00\u4e8c\u4e24\u5169\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343]+\s*[\u7ae0\u56de\u8282\u7bc0\u8bdd\u8a71]/g, ' ').replace(/\d+/g, ' ')
      .replace(/[\s\-_\u2014:\uff1a.\u3001,\uff0c]+$/, '').replace(/\s+/g, ' ').trim();
  }
  function tocGrouped(list) {
    if (!list || list.length < 6) return false;
    var seen = {}, have = 0, dup = 0, stems = {};
    list.forEach(function (c) {
      var n = tocNumOf(c.t); if (n == null) return; have++; if (seen[n]) dup++; seen[n] = 1;
      var st = tocStem(c.t); if (st) stems[st] = (stems[st] || 0) + 1;
    });
    var multi = Object.keys(stems).filter(function (k) { return stems[k] >= 2; }).length;
    return have >= list.length * 0.6 && dup >= have * 0.2 && multi >= 2;
  }
  function tocKey(t) { return String(t || '').replace(PAREN, '').replace(/\s+/g, ''); }
  // \uc8fc\uc18c\ub85c \ubabb \ucc3e\uc740 \ud654\ub97c \uc81c\ubaa9\uc73c\ub85c (\ud569\ubcf8\uc5d0\uc11c \ud654 \ubc88\ud638\uac00 \uacb9\uce60 \ub54c). \ud654 \ud398\uc774\uc9c0 \uc81c\ubaa9\uc774 '(\u5feb\u7a7f)\u95ef\u5165\u8005 \u4ed9\u541b\u5e08\u72368'\ucc98\ub7fc \ubaa9\ucc28\ubcf4\ub2e4 \uae38\uc5b4\ub3c4 \ub9de\ucda4
  function tocTitleHit(list, title) {
    var kt = tocKey(title), best = -1, bl = 0;
    if (!kt) return -1;
    list.forEach(function (c, j) {
      var kc = tocKey(c.t); if (!kc || kc.length <= bl) return;
      var p = kt.indexOf(kc); if (p < 0 || /\d/.test(kt.charAt(p + kc.length))) return; // \u4ed9\u541b\u5e08\u72361\uc774 \u4ed9\u541b\u5e08\u723612\uc5d0 \uac78\ub9ac\uc9c0 \uc54a\uac8c
      best = j; bl = kc.length;
    });
    return best;
  }
  function normU(u) { return String(u).replace(/#.*$/, '').replace(/^https?:\/\/(www\.|m\.)?/i, '//').replace(/\/$/, ''); }
  // '\ucd5c\uc2e0 \ud654' \uc0c1\uc790: \ubaa9\ucc28 \ud398\uc774\uc9c0 \ub9e8 \uc704(\ub610\ub294 \ub9e8 \uc544\ub798)\uc5d0 \ucd5c\uadfc \ud654 \uba87 \uac1c\ub97c \ub2e4\ub978 \uc8fc\uc18c\ub85c \ud55c \ubc88 \ub354 \ubcf4\uc5ec \uc8fc\ub294 \uc0ac\uc774\ud2b8\uac00 \uc788\uc74c.
  // \ub9e8 \uc55e(\ub4a4) \ucabd\uc5d0 \ubab0\ub824 \uc788\uace0 \uac70\uc758 \ub2e4 \ubcf8 \ubaa9\ub85d\uc5d0 \ub610 \ub098\uc624\ub294 \uc904\uc774\uba74 \uadf8 \uc0c1\uc790\ub85c \ubcf4\uace0 \ube8c. \uc81c\ubaa9 \uad04\ud638 \uc18d\uc740 \uc0c1\uc790\ub9c8\ub2e4 \ub2e4\ub974\uac8c \ub098\uc624\uae30\ub3c4 \ud574\uc11c \ube7c\uace0 \ube44\uad50
  function dropDupBlock(L) {
    function pass(L, fromEnd) {
      if (!L || L.length < 12) return L;
      var keys = L.map(function (c) { return tocKey(c.t); }), pos = {};
      keys.forEach(function (k, i) { if (k) (pos[k] = pos[k] || []).push(i); });
      function dup(i) { var p = pos[keys[i]]; return !!p && (fromEnd ? p[0] < i : p[p.length - 1] > i); }
      var drop = {}, n = 0, best = 0, i, lim = Math.min(60, Math.floor(L.length / 2));
      for (i = 0; i < lim; i++) { var j = fromEnd ? L.length - 1 - i : i; if (dup(j)) { n++; if (n >= (i + 1) * 0.8) best = i + 1; } }
      if (best < 3) return L;
      for (i = 0; i < best; i++) { var k = fromEnd ? L.length - 1 - i : i; if (dup(k)) drop[k] = 1; }
      return L.filter(function (c, k) { return !drop[k]; });
    }
    var L1 = pass(L, false); // \uc704\ucabd \uc0c1\uc790\ub97c \uba3c\uc800 (\ucd5c\uc2e0 \ud654\ub294 \ubcf8 \ubaa9\ub85d \ub05d\uc5d0\ub3c4 \uc788\uc5b4\uc11c, \uc544\ub798\ucabd\ubd80\ud130 \ubcf4\uba74 \ubcf8 \ubaa9\ub85d \ub05d\uc744 \uc0c1\uc790\ub85c \uc624\ud574\ud568)
    return L1 !== L ? L1 : pass(L, true);
  }
  // \uc81c\ubaa9\uc774 \uae00\uc790 \ud558\ub098 \uc548 \ud2c0\ub9ac\uace0 \uac19\uc740 \ud654\uac00 \ub610 \ub098\uc624\uba74 \ud55c \ubc88\ub9cc (\uc0ac\uc774\ud2b8\uac00 \uac19\uc740 \ud654\ub97c \ub2e4\ub978 \uc8fc\uc18c\ub85c \ub450 \ubc88 \uc2e3\ub294 \uacbd\uc6b0).
  // '\u7b2c1\u7ae0'\ucc98\ub7fc \ubc88\ud638\ubfd0\uc778 \uc81c\ubaa9\uc740 \uad8c\ub9c8\ub2e4 \ub418\ud480\uc774\ub420 \uc218 \uc788\uc5b4\uc11c \uac74\ub4dc\ub9ac\uc9c0 \uc54a\uc74c. \ubc88\uc5ed\ud574 \ub454 \ucabd \uc8fc\uc18c\ub97c \ub0a8\uae40
  function dedupeSame(L) {
    var at = {}, out = [];
    (L || []).forEach(function (c) {
      var k = String(c.t || '').replace(/\s+/g, '').replace(/\uff08/g, '(').replace(/\uff09/g, ')');
      var rich = chNum(c.t) != null && tocStem(c.t).replace(/[^\u3400-\u9fffA-Za-z\uac00-\ud7a3]/g, '').length >= 2;
      if (!rich || !(k in at)) { if (rich) at[k] = out.length; out.push(c); return; }
      var o = out[at[k]]; if (!cacheHas(o.u) && cacheHas(c.u)) out[at[k]] = c;
    });
    return out;
  }
  function decNum(t) {
    var m = String(t || '').match(/^\s*(?:chapter|chap|ch\.?|episode|ep\.?|\u7b2c)?\s*(\d{1,4})\.(\d{1,2})(?!\d)\s*(?:\ud654|\u8a71|\u8bdd|\u7ae0)?\s*[-\u2013\u2014:\uff1a.]?\s*/i);
    return m ? { n: m[1] + '.' + m[2], rest: t.slice(m[0].length).trim() } : null;
  }
  function sortToc(list) {
    if (tocGrouped(list)) {
      var gi = {}, k = 0;
      list.forEach(function (c) { var st = tocStem(c.t) || c.t; if (!(st in gi)) gi[st] = k++; });
      return list.map(function (c, i) { var n = tocNumOf(c.t); return { c: c, g: gi[tocStem(c.t) || c.t], n: n == null ? 0.5 : n, i: i }; })
        .sort(function (a, b) { return a.g - b.g || a.n - b.n || a.i - b.i; }).map(function (x) { return x.c; });
    }
    var nums = list.map(function (c) { return chNum(c.t); }), have = nums.filter(function (x) { return x != null; }).length;
    if (have < list.length * 0.6) return list; // \ubc88\ud638\uac00 \ubcc4\ub85c \uc5c6\uc73c\uba74 \uc0ac\uc774\ud2b8 \uc21c\uc11c \uadf8\ub300\ub85c
    // \uc0ac\uc774\ud2b8 \uc21c\uc11c\uac00 \uc774\ubbf8 \uac70\uc758 \ubc88\ud638 \uc21c\uc774\uba74 \uadf8\ub300\ub85c \ub460. \ubcf8\ud3b8 \ub4a4\uc758 \uc678\uc804(\u756a\u59161, \u5185\u60c51\u2026)\uc774\ub098 \uad8c\ub9c8\ub2e4 1\ud654\ubd80\ud130 \ub2e4\uc2dc \uc138\ub294 \ubaa9\ub85d\uc774
    // \ubc88\ud638\ub9cc \ubcf4\uace0 \uc904 \uc138\uc6b0\uba74 \ubcf8\ud3b8 \uc0ac\uc774\uc5d0 \uc11e\uc5ec \ubc84\ub9bc. \uac70\uc758 \uac70\uafb8\ub85c(\ucd5c\uc2e0 \ud654\ubd80\ud130)\uba74 \ub4a4\uc9d1\uace0, \ub4a4\uc8fd\ubc15\uc8fd\uc77c \ub54c\ub9cc \ubc88\ud638\ub85c \uc904 \uc138\uc6c0
    var seq = nums.filter(function (x) { return x != null; }), up = 0, down = 0;
    for (var q = 1; q < seq.length; q++) { if (seq[q] > seq[q - 1]) up++; else if (seq[q] < seq[q - 1]) down++; }
    if (up + down && up >= (up + down) * 0.8) return list;
    if (up + down && down >= (up + down) * 0.8) return list.slice().reverse();
    return list.map(function (c, i) { return { c: c, n: nums[i], i: i }; })
      .sort(function (a, b) {
        if (a.n == null && b.n == null) return a.i - b.i;
        if (a.n == null) return 1; if (b.n == null) return -1;
        return a.n - b.n || a.i - b.i;
      }).map(function (x) { return x.c; });
  }
  async function renderToc() {
    var it = chapters[curIndex()] || lastItem(); if (!it) return;
    var w = libAll()[it.ch.id] || {};
    openPage('toc', bookName(w) === '\uc774\ub984 \uc5c6\ub294 \uc791\ud488' ? '\ubaa9\ucc28' : bookName(w));
    var tocUrl = it.ch.toc || w.toc;
    if (!tocUrl) {
      pgB.innerHTML = '<div class="empty">\ubaa9\ucc28 \ub9c1\ud06c\ub97c \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694.</div><button class="btn pri" style="display:flex;margin:0 auto" data-act="pick" data-k="toc">\ubaa9\ucc28 \ub9c1\ud06c \uace0\ub974\uae30</button>'; return;
    }
    pgB.innerHTML = '<div class="spin">\ubaa9\ucc28 \ubd88\ub7ec\uc624\ub294 \uc911</div>';
    var list = tocMem[tocUrl], tocErr = null;
    if (!list) {
      var piv = setInterval(function () { var pr = tocProg[tocUrl], sp = pgB.querySelector('.spin'); if (pr && sp) sp.textContent = '\ubaa9\ucc28 \ubd88\ub7ec\uc624\ub294 \uc911 (' + pr[0] + '\ucabd, ' + pr[1] + '\ud654)'; }, 300);
      try { list = (await tocGet(tocUrl, it.ch.url)) || []; }
      catch (e) { tocErr = e; list = []; }
      finally { clearInterval(piv); } // \uc0ac\uc774\ud2b8\uac00 \ub9c9\uc544\ub3c4 \ubc88\uc5ed\ud574 \ub454 \ud654\ub85c \ubaa9\ucc28\ub97c \ub9cc\ub4e6 (\uc544\ub798 '\ub07c\uc6cc \ub123\uae30'). \uc2e4\ud328\ud55c \ubaa9\ub85d\uc740 \uae30\uc5b5\ud558\uc9c0 \uc54a\uc74c
    }
    if (pageMode !== 'toc') return;
    var noSite = !list.length; // \uc0ac\uc774\ud2b8 \ubaa9\ucc28\ub97c \ubabb \uc77d\uc73c\uba74 \uc77d\uace0 \ubc88\uc5ed\ud574 \ub454 \ud654\ub85c\ub9cc \ubaa9\ucc28\ub97c \ub9cc\ub4e6 (\uc544\ub798 '\ub07c\uc6cc \ub123\uae30'\uac00 \ucc44\uc6c0)
    // \ubaa9\ucc28\uc5d0 \uc548 \ubcf4\uc774\ub294 \ud654\ub77c\ub3c4 \uc774 \uc791\ud488\uc73c\ub85c \ubc88\uc5ed\ud574 \ub454 \ud654\ub294 \ub07c\uc6cc \ub123\uc74c (\uc0ac\uc774\ud2b8 \ubaa9\ucc28\uac00 \uc77c\ubd80\ub9cc \ubcf4\uc5ec \uc918\ub3c4 \uc77d\ub358 \uacf3\uc744 \ucc3e\uc744 \uc218 \uc788\uac8c)
    var have = {}; list.forEach(function (c) { have[ckey(c.u)] = 1; });
    // '\ucc98\uc74c\ubd80\ud130 \uc77d\uae30' \uac19\uc740 \ub9c1\ud06c\ub294 1\ud654\uc640 \uacb9\uce58\ub2c8 \ube8c
    if (list.length > 3) list = list.filter(function (c) { return !/^(\u958b\u59cb|\u5f00\u59cb|\u5f9e\u982d|\u4ece\u5934|\u7acb\u5373)\s*(\u95b1\u8b80|\u9605\u8bfb)$|^(\u5f00\u59cb\u9605\u8bfb|\u958b\u59cb\u95b1\u8b80)/.test(c.t.trim()); });
    // \ubaa9\ucc28\uc5d0 \uc774\ubbf8 \uc788\ub294 \ud654(\uc81c\ubaa9 \ub610\ub294 \ud654 \ubc88\ud638\uac00 \uac19\uc740 \uac83)\ub294 \ubc88\uc5ed \uae30\ub85d\uc5d0\uc11c \ub610 \ub07c\uc6cc \ub123\uc9c0 \uc54a\uc74c \u2014 \ub098\ub25c \ud654\uc758 2\ucabd, '009'\uc640 '\uc81c9\ud654' \uac19\uc740 \uacbd\uc6b0
    var trT = {}, nums = {}, grp = tocGrouped(list); // \ud569\ubcf8\uc774\uba74 \ud654 \ubc88\ud638\uac00 \uc774\uc57c\uae30\ub9c8\ub2e4 \uacb9\uccd0\uc11c \ubc88\ud638\ub85c \ub9de\ucd94\ub294 \uc77c(\uacb9\uce68 \ud310\ub2e8, \uc77d\ub294 \uc911 \ud45c\uc2dc, \ube60\uc9c4 \ud654 \uc548\ub0b4, 'N\ud654' \ud45c\uc2dc)\uc740 \ud558\uc9c0 \uc54a\uc74c
    list.forEach(function (c) { var tr0 = cacheHas(c.u), n0 = grp ? null : chNum(c.t); if (n0 != null && n0 >= 1) nums[n0] = 1; if (tr0 && tr0.t) { trT[tr0.t] = 1; var n1 = grp ? null : chNum(tr0.t); if (n1 != null && n1 >= 1) nums[n1] = 1; } });
    // \ubaa9\ub85d\uc5d0 \uc5c6\ub294 \ubc88\uc5ed\ud574 \ub454 \ud654\ub97c \ub07c\uc6b8 \ub54c, \uc0ac\uc774\ud2b8 \ubaa9\ucc28\uc758 \ud654\ub4e4\uacfc \ub2e4\ub978 \uc0ac\uc774\ud2b8\ub098 \ud3f4\ub354\uc5d0 \uc788\ub294 \ud654\ub294 \ube7c\uae30 (\uc798\ubabb \ud569\uce5c \ub2e4\ub978 \uc791\ud488\uc758 \ud654\uac00 \uc11e\uc774\uc9c0 \uc54a\uac8c)
    var dirs = {}; list.forEach(function (c) { try { dirs[workId(c.u)] = 1; } catch (e) { } });
    var I0 = cIndex(), extra = Object.keys(I0).filter(function (k) {
      if (I0[k].w !== it.ch.id || have[k] || trT[I0[k].t]) return false;
      if (list.length >= 3 && !dirs[workId(k)] && ckey(k) !== ckey(it.ch.url)) return false;
      if (idxBad(k)) return false; // \uad11\uace0\u00b7'\ub85c\ub529 \uc911' \uac19\uc740 \uc798\ubabb \uc800\uc7a5\ub41c \ubc88\uc5ed\uc740 \ubaa9\ucc28\uc5d0 \ub07c\uc6cc \ub123\uc9c0 \uc54a\uc74c
      var t2 = String(I0[k].t || '').trim(); if (!t2 || LOADT.test(t2) || LOADT.test(stripNum(t2))) return false; // \uc81c\ubaa9\uc744 \ubabb \uc77d\uc740 \ud654(\ub300\uac1c \ub098\ub25c \ud654\uc758 \ub4a4\ucabd \ucabd)\ub294 \uc5b4\ub514\uc5d0 \ub458\uc9c0 \ubab0\ub77c \ube7c \ub460
      var n2 = chNum(I0[k].t || ''); if (n2 != null && nums[n2]) return false;
      if (list.length >= 3 && (n2 == null || n2 < 1)) return false;
      if (grp && list.length >= 3) return false; // \ud569\ubcf8: \ubc88\ud638\ub85c \uacb9\uce68\uc744 \uac00\ub9b4 \uc218 \uc5c6\uc5b4 \ubaa9\ub85d\uc5d0 \uc5c6\ub294 \ubc88\uc5ed\uc740 \ub07c\uc6cc \ub123\uc9c0 \uc54a\uc74c // \ubaa9\ucc28\uac00 \uba40\uca61\ud55c\ub370 \ud654 \ubc88\ud638\ub3c4 \uc5c6\ub294 \ubc88\uc5ed: \uc608\uc804\uc5d0 \ub2e4\uc74c \ud654\ub97c \uc798\ubabb \ub530\ub77c\uac00 \ubc88\uc5ed\ub41c \uc5c9\ub6b1\ud55c \ud398\uc774\uc9c0\uc77c \uac00\ub2a5\uc131\uc774 \ucee4\uc11c \ube8c
      return true;
    });
    var curHit = 0, curN = chNum(it.title || ''), curAlias = !grp && !have[ckey(it.ch.url)] && curN != null && nums[curN];
    var curTi = grp && !have[ckey(it.ch.url)] ? tocTitleHit(list, it.ch.title || '') : -1, curRow = curTi >= 0 ? list[curTi] : null; if (curRow) curAlias = true; // \ud569\ubcf8: \ubaa9\ub85d\uc5d0 \uc5c6\ub294 \uc8fc\uc18c\ub85c \uc5f0 \ud654\ub294 \uc81c\ubaa9\uc73c\ub85c // \uc9c0\uae08 \ud654\uac00 \ubaa9\ucc28\uc5d0 \uc5c6\ub294 2\ucabd\uc774\uba74 \uac19\uc740 \ubc88\ud638 \uc904\uc744 '\uc77d\ub294 \uc911'\uc73c\ub85c
    if (!have[ckey(it.ch.url)] && !curAlias && extra.indexOf(ckey(it.ch.url)) < 0) extra.push(ckey(it.ch.url));
    if (extra.length) {
      var exs = extra.map(function (k) { return { u: k, t: (I0[k] && I0[k].t) || it.title || k, extra: 1 }; });
      if (!list.length) list = sortToc(exs);
      else { // \uc0ac\uc774\ud2b8 \ubaa9\ucc28 \uc21c\uc11c\ub294 \uadf8\ub300\ub85c \ub450\uace0, \ubc88\uc5ed\ud574 \ub454 \ud654\ub97c \ubc88\ud638\uac00 \ub354 \ud070 \uccab \ud654 \uc55e\uc5d0 \ub07c\uc6c0 (\ubc88\ud638\uac00 \uc5c6\uc73c\uba74 \ub9e8 \ub05d)
        list = list.slice();
        exs.forEach(function (e) {
          var n = chNum(e.t), at = list.length;
          if (n != null) for (var j = 0; j < list.length; j++) { var m = chNum(list[j].t); if (m != null && m > n) { at = j; break; } }
          list.splice(at, 0, e);
        });
      }
    }
    // \ud654 \ubc88\ud638\uac00 \ud06c\uac8c \uac74\ub108\ub6f0\ub294 \uacf3: \uc0ac\uc774\ud2b8 \ubaa9\ucc28\uac00 \uc77c\ubd80\ub9cc \ubcf4\uc5ec \uc8fc\ub294 \uacbd\uc6b0 \uc54c\ub824 \uc90c
    var gap = null, prevN = null;
    // \uc55e\ub4a4 \ud654\uc640 \ubc88\ud638\uac00 \ub3d9\ub5a8\uc5b4\uc9c4 \ud558\ub098\uc9dc\ub9ac(\uc0ac\uc774\ud2b8\uac00 \uc798\ubabb \ubd99\uc778 '\u7b2c\u4e00\u56de \u2026' \uac19\uc740 \uc904, \ub9e8 \uc704\uc758 \ucd5c\uc2e0 \ud654 \ub9c1\ud06c)\ub294 \ube7c\uace0 \ubd04
    var gn = list.map(function (c) { var n = chNum(c.t); return n != null && n >= 1 ? n : null; });
    gn.forEach(function (n, i) {
      if (n == null) return;
      var a = null, b = null, j; for (j = i - 1; j >= 0 && a == null; j--) a = gn[j]; for (j = i + 1; j < gn.length && b == null; j++) b = gn[j];
      if ((a != null && Math.abs(n - a) > 5) && (b != null && Math.abs(n - b) > 5)) return;
      if (prevN != null && n - prevN > 5 && !gap) gap = [prevN + 1, n - 1]; prevN = n;
    });
    if (noSite || grp) gap = null;
    var read = (libAll()[it.ch.id] || {}).read || {}, cur = it.ch.url.replace(/#.*$/, ''), readN = 0, trN = 0;
    var noSub = [];
    // \uc5ec\ub7ec \ud654\uc5d0 \ub611\uac19\uc740 \uc18c\uc81c\ubaa9\uc774 \ubd99\uc5b4 \uc788\uc73c\uba74(\uc608\uc804 \ubc84\uc804\uc774 \uc0ac\uc774\ud2b8 \ubb38\uad6c\ub97c \uc18c\uc81c\ubaa9\uc73c\ub85c \uc798\ubabb \ub123\uc740 \uacbd\uc6b0) \uc9c0\uc6b0\uace0 \ubc88\ud638\ub9cc \ub0a8\uae40
    var subCnt = {};
    list.forEach(function (c) { var tr0 = cacheHas(c.u), st = tr0 ? stripNum(tr0.t) : ''; if (st) subCnt[st] = (subCnt[st] || 0) + 1; });
    // \uc0ac\uc774\ud2b8 \ubaa9\ucc28\ub294 \ubc88\ud638\ubfd0\uc778\ub370 \ubc88\uc5ed\ubcf8\uc5d4 \uc11c\ub85c \ub2e4\ub978 \uc18c\uc81c\ubaa9\uc774 \uc5ec\ub7ff \u2192 \ubcf8\ubb38 \uccab \uc904\uc5d0 \uc18c\uc81c\ubaa9\uc744 \uc801\ub294 \uc0ac\uc774\ud2b8
    var liftN = 0; list.forEach(function (c) { var tr0 = cacheHas(c.u), st = tr0 ? stripNum(tr0.t) : ''; if (st && subCnt[st] < 3 && !stripNum(c.t)) liftN++; });
    if (liftN >= 2) subHost(it.ch.url, 1);
    list.forEach(function (c) {
      var tr0 = cacheHas(c.u), st = tr0 ? stripNum(tr0.t) : '';
      if (st && (subCnt[st] >= 3 || badTitle(tr0.t))) { var v0 = cacheGet(c.u); if (v0) { var nn = chNum(c.t); v0.title = nn != null && nn >= 1 ? '\uc81c' + (nn | 0) + '\ud654' : c.t; cachePut(c.u, v0, (cIndex()[ckey(c.u)] || {}).w); st = ''; } }
      if (tr0 && !st && !stripNum(c.t)) liftCached(c.u);
    });
    var TT = gget('tt:' + it.ch.id, {}) || {}, ttMiss = {}, labSeen = {}; // labSeen: 'N\ud654' \ud45c\uc2dc\ub294 \uadf8 \ubc88\ud638\uac00 \ucc98\uc74c \ub098\uc62c \ub54c\ub9cc (\ubcf8\ud3b8 \ub4a4 \uc678\uc804 1, 2\u2026\ub294 \ubc88\ud638 \uc5c6\uc774 \uc81c\ubaa9\ub9cc)
    var rows = list.map(function (c, i) {
      var tr = cacheHas(c.u); if (tr && idxBad(ckey(c.u))) tr = null;
      var isRead = read[ckey(c.u)] || read[c.u], isCur = ckey(c.u) === ckey(cur) || c === curRow || (curAlias && !curRow && !curHit && (chNum(c.t) === curN || chNum((cacheHas(c.u) || {}).t || '') === curN) && (curHit = 1));
      if (isRead) readN++; if (tr) trN++;
      // \uc0ac\uc774\ud2b8\ub9c8\ub2e4(\uac19\uc740 \uc791\ud488 \uc548\uc5d0\uc11c\ub3c4) '027', '\uc81c027\ud654', '\u7b2c27\u7ae0 \u2026'\ucc98\ub7fc \uc81c\ubaa9 \ubaa8\uc591\uc774 \uc81c\uac01\uac01\uc774\ub77c: \ubc88\ud638 \uce78 + \uc18c\uc81c\ubaa9\uc73c\ub85c \ud1b5\uc77c
      var num = grp ? null : chNum(c.t); if (!grp && (num == null || num < 1)) num = tr ? chNum(tr.t) : null;
      var dO = decNum(c.t), dT = tr ? decNum(tr.t) : null; // 18.1, 18.2\ucc98\ub7fc \ub098\ub220 \uc62c\ub9b0 \ud654: \ubc88\ud638 \uce78\uc5d0 '18.1\ud654', \uc18c\uc81c\ubaa9\uc5d0\uc11c '.1'\uc774 \ub0a8\uc9c0 \uc54a\uac8c
      var subO = dO ? dO.rest : stripNum(c.t), subT = tr ? (dT ? dT.rest : stripNum(tr.t)) : '';
      if (LOADT.test(subO)) subO = ''; if (LOADT.test(subT)) subT = '';
      if (!subT && subO && TT[subO] && !badTitle(TT[subO])) subT = TT[subO]; else if (!subT && subO && needTT(subO)) ttMiss[subO] = 1; // \uc544\uc9c1 \ubc88\uc5ed \uc548 \ud55c \ud654\ub3c4 \ubaa9\ucc28 \uc81c\ubaa9\uc740 \ubbf8\ub9ac \ubc88\uc5ed\ud574 \ub454 \uac83\uc73c\ub85c
      if (subT && subCnt[subT] >= 3) subT = ''; // \uc800\uc7a5\uc774 \ub2e4\ub978 \ucc3d\uc5d0 \ub36e\uc5ec\ub3c4 \ud654\uba74\uc5d0\ub294 \uc548 \ubcf4\uc774\uac8c
      subT = applyRep(subT);
      var small = subT && subO && subO !== subT ? subO : '';
      if (tr && !subT && !subO) noSub.push(c.u);
      var lab = (dO || dT) ? (dO || dT).n + '\ud654' : num != null && num >= 1 && num % 1 === 0 && !labSeen[num] ? num + '\ud654' : ''; if (lab && !(dO || dT)) labSeen[num] = 1;
      return '<button class="row' + (isRead ? ' read' : '') + (isCur ? ' cur' : '') + (tr ? ' tr' : '') + '" data-act="open" data-u="' + esc(c.u) + '"><span class="rt">' +
        (c.extra && tr && !isCur ? '<span class="xdel" data-act="extraDel" data-u="' + esc(c.u) + '" aria-label="\uc774 \ubc88\uc5ed \uc9c0\uc6b0\uae30">' + I.x + '</span>' : '') +
        (lab ? '<i class="rn">' + lab + '</i>' : '') + esc(subT || subO || (lab ? '' : LOADT.test(c.t) ? '\uc81c\ubaa9 \uc5c6\ub294 \ud654' : c.t)) + (small ? '<small>' + esc(small) + '</small>' : '') + '</span>' +
        (isCur ? '<span class="bdg">\uc77d\ub294 \uc911</span>' : tr ? '<span class="bdg">\ubc88\uc5ed\ub428</span>' : '') + '</button>';
    });
    if (noSite && !list.length) { pgB.innerHTML = '<div class="empty">' + (tocErr && tocErr.cf ? '\uc0ac\uc774\ud2b8\uac00 \uc0ac\ub78c\uc778\uc9c0 \ud655\uc778\uc744 \uc694\uad6c\ud574\uc11c \ubaa9\ucc28\ub97c \ubabb \uac00\uc838\uc654\uc5b4\uc694.<br>\uc0ac\uc774\ud2b8\uc5d0\uc11c \ud655\uc778\uc744 \ud1b5\uacfc\ud558\uace0 \ub3cc\uc544\uc624\uba74 \ub2e4\uc2dc \ubd88\ub7ec\uc640\uc694.</div><button class="btn pri" style="display:flex;margin:0 auto 10px" data-act="cfPass" data-u="' + esc(tocUrl) + '">\uc0ac\uc774\ud2b8\uc5d0\uc11c \ud655\uc778\ud558\uae30</button><div style="display:none">' : tocErr ? '\ubaa9\ucc28\ub97c \ubd88\ub7ec\uc624\uc9c0 \ubabb\ud588\uc5b4\uc694.<br>' + esc(tocErr.message) : '\ubaa9\ucc28\uc5d0\uc11c \ud654 \ubaa9\ub85d\uc744 \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694.') + '</div><button class="btn pri" style="display:flex;margin:0 auto" data-act="pick" data-k="toc">\ub2e4\ub978 \ubaa9\ucc28 \ub9c1\ud06c \uace0\ub974\uae30</button>'; return; }
    pgB.innerHTML = '<div class="tochd"><div class="tst"><b>' + list.length + '\ud654</b><span>\uc77d\uc74c ' + readN + '</span><span>\ubc88\uc5ed ' + trN + '</span><button class="trf ml" data-act="search">' + I.search + '\uac80\uc0c9</button><button class="trf" data-act="tocRefresh">' + I.redo + '\uc0c8\ub85c\uace0\uce68</button></div>' +
      '<div class="seg tj"><button data-act="tocTop" aria-label="\ucc98\uc74c\uc73c\ub85c">' + I.up + '</button><button data-act="tocCur">\uc77d\ub358 \uacf3</button><button data-act="tocLastTr">\ubc88\uc5ed \ub05d</button><button data-act="tocEnd" aria-label="\ucd5c\uc2e0 \ud654\ub85c">' + I.down + '</button></div></div>' +
      (noSite ? '<p class="tgap">' + (tocErr && tocErr.cf ? '\uc0ac\uc774\ud2b8\uac00 \uc0ac\ub78c\uc778\uc9c0 \ud655\uc778\uc744 \uc694\uad6c\ud574\uc11c \ubaa9\ucc28\ub97c \ubabb \uac00\uc838\uc654\uc5b4\uc694. \ubc88\uc5ed\ud574 \ub454 \ud654\ub9cc \ubcf4\uc5ec\uc694. <button class="tsub" style="display:inline;width:auto;border:0;padding:0" data-act="cfPass" data-u="' + esc(tocUrl) + '">\uc0ac\uc774\ud2b8\uc5d0\uc11c \ud655\uc778\ud558\uae30</button> \ud655\uc778\uc744 \ud1b5\uacfc\ud558\uace0 \uc774 \ud654\uba74\uc73c\ub85c \ub3cc\uc544\uc624\uba74 \ubaa9\ucc28\ub97c \ub2e4\uc2dc \ubd88\ub7ec\uc640\uc694. ' : tocErr ? '\uc0ac\uc774\ud2b8\uac00 \ubaa9\ucc28\ub97c \uc5f4\uc5b4 \uc8fc\uc9c0 \uc54a\uc544\uc11c(' + esc(String(tocErr.message).replace(/^\ud398\uc774\uc9c0 \ubd88\ub7ec\uc624\uae30 \uc2e4\ud328\s*/, '\uc624\ub958 ')) + ') \ubc88\uc5ed\ud574 \ub454 \ud654\ub9cc \ubcf4\uc5ec\uc694. \uc7a0\uc2dc \ub4a4 \uc0c8\ub85c\uace0\uce68\ud574 \ubcf4\uc138\uc694. ' : '\uc0ac\uc774\ud2b8 \ubaa9\ucc28\ub97c \uc77d\uc9c0 \ubabb\ud574\uc11c \ubc88\uc5ed\ud574 \ub454 \ud654\ub9cc \ubcf4\uc5ec\uc694. ') + '<button class="tsub" style="display:inline;width:auto;border:0;padding:0" data-act="pick" data-k="toc">\ubaa9\ucc28 \ub9c1\ud06c \uace0\ub974\uae30</button></p>' : '') +
      (gap ? '<p class="tgap">' + gap[0] + (gap[1] > gap[0] ? '~' + gap[1] : '') + '\ud654\ub294 \uc0ac\uc774\ud2b8 \ubaa9\ucc28\uc5d0 \uc5c6\uc5b4\uc694</p>' : '') +
      (noSub.length > 2 ? '<button class="tsub" data-act="subFind">\uc6d0\ubcf8\uc5d0\uc11c \uc18c\uc81c\ubaa9 \ucc3e\uae30 (' + noSub.length + '\ud654)</button>' : '') + rows.join('');
    tocNoSub = noSub; idxFlush();
    var c = pgB.querySelector('.row.cur'); if (c) pgB.scrollTop = c.offsetTop - pgB.clientHeight / 2;
    var miss = Object.keys(ttMiss).filter(function (t) { return !(ttTried[it.ch.id] || {})[t]; });
    if (miss.length && orReady(cfg())) ttTranslate(it.ch.id, miss);
  }
  // \ubaa9\ucc28 \uc81c\ubaa9\ub9cc \ubbf8\ub9ac \ubc88\uc5ed (\ud654 \ubcf8\ubb38\uc740 \ubc88\uc5ed\ud558\uc9c0 \uc54a\uc74c). \uc791\ud488\ub9c8\ub2e4 'tt:\uc791\ud488\ud0a4'\uc5d0 \uc6d0\ubb38 \uc81c\ubaa9 \u2192 \ubc88\uc5ed \uc81c\ubaa9\uc73c\ub85c \uc800\uc7a5
  var ttTried = {}, ttBusy = {};
  function needTT(t) { return hanOnly(t) > 0 || latLen(t) > 2; }
  async function ttTranslate(wid, titles) {
    if (ttBusy[wid]) return; ttBusy[wid] = 1;
    var tried = ttTried[wid] = ttTried[wid] || {}; titles.forEach(function (t) { tried[t] = 1; });
    var en = langOf(titles.join(' ')) === 'en', got = 0;
    var sys = (en ? '\ub108\ub294 \uc601\uc5b4 \uc6f9\uc18c\uc124 \uc81c\ubaa9 \ubc88\uc5ed\uac00\ub2e4. \uac01 \uc904\uc740 \ud55c \ud654\uc758 \uc18c\uc81c\ubaa9\uc774\ub2e4. \uc904\ub9c8\ub2e4 \uc790\uc5f0\uc2a4\ub7ec\uc6b4 \ud55c\uad6d\uc5b4\ub85c \ubc88\uc5ed\ud558\uace0, \uc0ac\ub78c \uc774\ub984\uc740 \uc678\ub798\uc5b4 \ud45c\uae30\ubc95\uc5d0 \ub9de\ucdb0 \ud55c\uae00\ub85c \uc4f4\ub2e4.'
      : '\ub108\ub294 \uc911\uad6d\uc5b4 \uc6f9\uc18c\uc124 \uc81c\ubaa9 \ubc88\uc5ed\uac00\ub2e4. \uac01 \uc904\uc740 \ud55c \ud654\uc758 \uc18c\uc81c\ubaa9\uc774\ub2e4. \uc904\ub9c8\ub2e4 \uc790\uc5f0\uc2a4\ub7ec\uc6b4 \ud55c\uad6d\uc5b4\ub85c \ubc88\uc5ed\ud558\uace0, \uc0ac\ub78c \uc774\ub984\uc740 \ud55c\uad6d \ud55c\uc790\uc74c\uc73c\ub85c \uc77d\ub294\ub2e4.') +
      ' \uc785\ub825\uacfc \uac19\uc740 \uc904 \uc218\ub85c, \ubc88\uc5ed\ud55c \uc81c\ubaa9\ub9cc \ud55c \uc904\uc5d0 \ud558\ub098\uc529 \ucd9c\ub825\ud55c\ub2e4. \ubc88\ud638\u00b7\uc6d0\ubb38\u00b7\uc124\uba85\uc744 \ubd99\uc774\uc9c0 \uc54a\ub294\ub2e4.' + (namesText(wid) ? '\n\n\uc778\ubb3c \uc774\ub984 \ud45c\uae30:\n' + namesText(wid) : '');
    var bud = { n: Math.ceil(titles.length / 60) * 3 + 4 }; // \ubc18\uc73c\ub85c \ub098\ub220 \ub2e4\uc2dc \ud558\ub294 \uac83\ub3c4 \uc0c1\ud55c
    async function batch(arr) { // \ub9c9\ud788\uac70\ub098 \uc904 \uc218\uac00 \uc548 \ub9de\uc73c\uba74 \ubc18\uc73c\ub85c \ub098\ub220 \ub2e4\uc2dc
      var out = null;
      if (bud.n <= 0) return;
      try { out = scrubAll((await callApi(arr.join('\n'), 0.2, sys, null, null, null, bud)).split(/\n+/)).map(function (x) { return x.replace(/^\s*(\d+[.)]\s*|[-\u2022]\s*)/, '').trim(); }); } catch (e) { out = null; }
      if (out && out.length === arr.length && !out.some(function (x) { return !x || badTitle(x) || hanOnly(x) > x.length / 2; })) {
        var T = gget('tt:' + wid, {}) || {}; arr.forEach(function (t, k) { T[t] = out[k]; }); gset('tt:' + wid, T); got += arr.length; return;
      }
      if (arr.length > 1) { var h = Math.ceil(arr.length / 2); await batch(arr.slice(0, h)); await batch(arr.slice(h)); }
    }
    try {
      toast('\ubaa9\ucc28 \uc81c\ubaa9\uc744 \ubc88\uc5ed\ud558\ub294 \uc911 (' + titles.length + '\uac1c)');
      for (var i = 0; i < titles.length; i += 60) await batch(titles.slice(i, i + 60));
    } finally { ttBusy[wid] = 0; }
    if (got && pageMode === 'toc') { var st = pgB.scrollTop; await renderToc(); pgB.scrollTop = st; }
  }

  // ===================== \uac80\uc0c9: \uc774 \uc791\ud488\uc5d0\uc11c \ubc88\uc5ed\ud574 \ub454 \ud654 \uc548\uc5d0\uc11c =====================
  var sQ = '', sData = null;
  function openSearch() {
    var it = chapters[curIndex()] || lastItem(); if (!it) return;
    var wid = it.ch.id, I0 = cIndex();
    openPage('search', '\uac80\uc0c9'); edBtn.style.display = 'none';
    sData = Object.keys(I0).filter(function (k) { return I0[k].w === wid; }).map(function (k) { return { u: k, t: I0[k].t || '', n: chNum(I0[k].t || ''), ts: I0[k].ts, L: null }; })
      .sort(function (a, b) { return (a.n == null ? 1e9 : a.n) - (b.n == null ? 1e9 : b.n) || a.ts - b.ts; });
    pgB.innerHTML = '<div class="srch"><input type="search" enterkeyhint="search" placeholder="\ubc88\uc5ed\ud574 \ub454 ' + sData.length + '\ud654\uc5d0\uc11c \ucc3e\uae30" autocomplete="off"></div><div class="sres"></div>';
    var inp = pgB.querySelector('input'), tm = 0;
    inp.value = sQ;
    inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { runSearch(inp.value); }, 220); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(tm); runSearch(inp.value); inp.blur(); } });
    if (sQ) runSearch(sQ); else setTimeout(function () { try { inp.focus(); } catch (e) { } }, 250);
  }
  function runSearch(q) {
    var box = pgB.querySelector('.sres'); if (!box || pageMode !== 'search') return;
    q = String(q || '').trim(); sQ = q;
    if (!q) { box.innerHTML = ''; return; }
    var ql = q.toLowerCase(), out = [], hits = 0, chs = 0, MAX = 300;
    sData.forEach(function (c) {
      if (hits >= MAX) return;
      if (!c.L) { var v = cacheGet(c.u); c.L = v && v.lines && !isBadV(v) ? v.lines.map(applyRep) : []; }
      var rows = [];
      c.L.forEach(function (l, i) {
        if (hits >= MAX) return;
        var low = l.toLowerCase(), at = low.indexOf(ql);
        if (at < 0) return;
        var a = Math.max(0, at - 30), b = Math.min(l.length, at + q.length + 50);
        var snip = (a > 0 ? '\u2026' : '') + esc(l.slice(a, at)) + '<mark>' + esc(l.slice(at, at + q.length)) + '</mark>' + esc(l.slice(at + q.length, b)) + (b < l.length ? '\u2026' : '');
        rows.push('<button class="shit" data-act="sres" data-u="' + esc(c.u) + '" data-i="' + i + '">' + snip + '</button>'); hits++;
      });
      if (rows.length) { chs++; var st = stripNum(c.t); out.push('<div class="sch">' + (c.n != null && c.n >= 1 ? (c.n | 0) + '\ud654' : esc(c.t)) + (st ? ' ' + esc(st) : '') + '</div>' + rows.join('')); }
    });
    box.innerHTML = hits ? '<p class="scnt">' + chs + '\ud654\uc5d0\uc11c ' + hits + '\uacf3' + (hits >= MAX ? ' (\uc55e\ucabd ' + MAX + '\uacf3\ub9cc \ubcf4\uc5ec\uc694)' : '') + '</p>' + out.join('') : '<p class="scnt">\ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694</p>';
  }
  function goPara(it, i) {
    var p = null; [].forEach.call(it.sec.querySelectorAll('p.tr'), function (x) { if (x._idx === +i) p = x; });
    if (!p) return;
    progScroll = Date.now();
    sc.scrollTop = Math.max(0, sc.scrollTop + p.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight / 3);
    p.classList.add('hit'); setTimeout(function () { p.classList.remove('hit'); }, 2200);
  }

  // ===================== \ubb38\ub2e8\uc744 \uc0ac\uc9c4\uc73c\ub85c (\uc778\uc6a9 \uce74\ub4dc) =====================
  // ---- \ud48d\uacbd \ubc30\uacbd: \uc0ac\uc9c4 \ub300\uc2e0 \uadf8\ub54c\uadf8\ub54c \uadf8\ub9bc (\ud504\ub799\ud0c8 \ub178\uc774\uc988 + \ud544\ub984 \ub290\ub08c: \ud750\ub9b0 \ub300\ube44, \ub4e4\ub72c \uc5b4\ub460, \uc785\uc790) ----
  // \uae00\ub9c8\ub2e4 \uc870\uae08\uc529 \ub2e4\ub978 \ubaa8\uc591, \uac19\uc740 \uae00\uc774\uba74 \uac19\uc740 \ubaa8\uc591. \ud06c\uae30\uc640 \uc0c1\uad00\uc5c6\uc774 \uac19\uc740 \uadf8\ub9bc (\ubbf8\ub9ac\ubcf4\uae30 \uc791\uc740 \uadf8\ub9bc\uc5d0\ub3c4 \uc500)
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
  function ramp(stops, t) { // stops: [[\uc704\uce58, '#\uc0c9'], \u2026]
    for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) { var a = stops[i - 1], b = stops[i]; return lerpC(hexRgb(a[1]), hexRgb(b[1]), (t - a[0]) / (b[0] - a[0] || 1)); }
    return hexRgb(stops[stops.length - 1][1]);
  }
  // \uc791\uc740 \uadf8\ub9bc\uc5d0 \ud53d\uc140\ub9c8\ub2e4 \uc0c9\uc744 \uc815\ud55c \ub4a4 \ud06c\uac8c \ub298\ub824 \ubd80\ub4dc\ub7fd\uac8c (fn(x,y) \u2192 [r,g,b], x\u00b7y\ub294 0~1)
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
  // \ud544\ub984 \ub290\ub08c: \ub300\ube44\ub97c \ub0ae\ucd94\uace0 \uc5b4\ub450\uc6b4 \uacf3\uc744 \ub744\uc6b0\uace0, \uc785\uc790\ub97c \ubfcc\ub9bc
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
    // \ud587\ube5b\uc774 \ubd80\uc11c\uc9c0\ub294 \ubb3c\uacb0 (\ud750\ub9b0 \ucd08\ub85d\ube5b \ubb3c, \uc606\uc73c\ub85c \uae38\uac8c \uc77c\ub801\uc774\ub294 \uacb0, \ubc18\uc9dd\uc784)
    water: function (ctx, W, H, r) {
      var N = noiseOf(r), sx = 0.3 + r() * 0.3, sy = 0.55 + r() * 0.12;
      paintField(ctx, W, H, 240, function (x, y) {
        var n = N(x * 2.2, y * 11, 5), m = N(x * 1.2 + 5, y * 2.5 + 3, 3);
        var base = ramp([[0, '#a9b5aa'], [0.45, '#c3cdc2'], [1, '#dfe5dc']], y * 0.75 + m * 0.25);
        var sun = Math.max(0, 1 - Math.hypot((x - sx) / 0.55, (y - sy) / 0.35));
        base = lerpC(base, [128, 144, 134], (1 - sstep(0.3, 0.52, n)) * 0.4); // \ubb3c\uacb0 \uace8\uc740 \uc5b4\ub461\uac8c
        var c = lerpC(base, [246, 248, 240], Math.min(1, sun * 0.6 + sstep(0.55, 0.8, n) * (0.3 + sun * 0.6)));
        return lerpC(c, ramp([[0, '#b7a58e'], [0.5, '#9fb7b0'], [1, '#c2a9b4']], m), 0.12 * sstep(0.4, 0.7, m)); // \ubb3c\uc18d \ub3cc\u00b7\uc78e \uac19\uc740 \ud750\ub9b0 \uc0c9 \uc5bc\ub8e9
      }, 6);
      var u = W / 1080;
      for (var k = 0; k < 2200; k++) { // \ubc18\uc9dd\uc784: \ud574\uac00 \ube44\uce58\ub294 \uacb0\uc758 \ubc1d\uc740 \uacf3\uc5d0\ub9cc
        var x = r(), y = r(), sun = Math.max(0, 1 - Math.hypot((x - sx) / 0.5, (y - sy) / 0.3)), n = N(x * 2.2, y * 11, 5);
        if (sun <= 0 || n < 0.52 || r() > sun * 1.6) continue;
        ctx.save(); ctx.translate(x * W, y * H); ctx.scale(2.5 + r() * 5, 1); glow(ctx, 0, 0, (2 + r() * r() * 9) * u, '255,255,250', 0.5 + sun * 0.5); ctx.restore();
      }
      glow(ctx, sx * W, sy * H, W * 0.5, '255,255,248', 0.35);
      film(ctx, W, H, r, { lift: 18, sat: 0.8, grain: 10 });
    },
    // \ud574 \uc9c8 \ub158 \ud750\ub9b0 \uad6c\ub984 (\ud68c\uccad\uc0c9 \uad6c\ub984, \uc544\ub798\ucabd\uc740 \ub530\ub73b\ud55c \ube5b, \ud544\ub984 \uc785\uc790)
    cloud: function (ctx, W, H, r) {
      var N = noiseOf(r), ox = r() * 9;
      paintField(ctx, W, H, 220, function (x, y) {
        var sky = ramp([[0, '#9da2b1'], [0.5, '#bbbcc5'], [0.78, '#e1d6c9'], [1, '#ebe0d0']], y);
        var d = N(x * 1.8 + ox, y * 3.6, 6);
        var wgt = 1.05 - 0.85 * sstep(0.5, 0.75, y) + 0.85 * sstep(0.8, 0.97, y) * sstep(0.45, 0.8, x); // \uc704\ucabd\uc740 \uad6c\ub984 \ub760, \uac00\uc6b4\ub370\ub294 \ub9d1\uac8c, \uc624\ub978\ucabd \uc544\ub798\ub294 \ubb49\uac8c\uad6c\ub984
        var m = sstep(0.6 - wgt * 0.22, 0.78 - wgt * 0.16, d) * Math.min(1, wgt + 0.1);
        var lit = sstep(0.55, 0.9, N(x * 3 + 2, y * 6 - 1, 4));
        return lerpC(sky, lerpC([118, 122, 138], [214, 208, 204], lit * 0.6), m * 0.75);
      }, 7);
      film(ctx, W, H, r, { lift: 12, sat: 0.75, grain: 30, vig: 0.08 });
    },
    // \ubd84\ud64d\ube5b \ub178\uc744 \uad6c\ub984 (\uc5f0\ubcf4\ub77c\uc5d0\uc11c \ubd84\ud64d, \uc0b4\uad6c\uc0c9\uc73c\ub85c, \uc19c \uac19\uc740 \uad6c\ub984\uacfc \ucd08\uc2b9\ub2ec)
    dusk: function (ctx, W, H, r) {
      var N = noiseOf(r), ox = r() * 9, mx = 0.8 + r() * 0.08, my = 0.07 + r() * 0.025;
      paintField(ctx, W, H, 220, function (x, y) {
        var sky = ramp([[0, '#aeb0d2'], [0.45, '#d9bfd2'], [0.8, '#f0d3cb'], [1, '#f5dfcc']], y);
        var d = N(x * 2.6 + ox, y * 3.2 + 1, 6), m = sstep(0.44, 0.66, d) * sstep(0.12, 0.35, y) * (1 - sstep(0.78, 0.98, y) * 0.5);
        var sh = sstep(0.45, 0.75, N(x * 2.6 + ox, y * 3.2 + 1.08, 6));
        return lerpC(sky, lerpC([250, 236, 238], [196, 168, 190], (1 - sh) * 0.5), m * 0.85);
      }, 7);
      var u = W / 1080, R = 26 * u; // \ucd08\uc2b9\ub2ec
      glow(ctx, mx * W, my * H, R * 4, '255,250,240', 0.25);
      var mc = document.createElement('canvas'); mc.width = mc.height = Math.ceil(R * 2 + 4); var mk = mc.getContext('2d');
      mk.fillStyle = 'rgba(255,252,245,0.92)'; mk.beginPath(); mk.arc(R + 2, R + 2, R, 0, 7); mk.fill();
      mk.globalCompositeOperation = 'destination-out'; mk.beginPath(); mk.arc(R + 2 + R * 0.42, R + 2 - R * 0.22, R * 0.9, 0, 7); mk.fill();
      ctx.drawImage(mc, mx * W - R - 2, my * H - R - 2);
      film(ctx, W, H, r, { lift: 14, sat: 0.85, grain: 14 });
    },
    // \ud750\ub9b0 \ubc14\ub2e4 (\uc218\ud3c9\uc120, \uc606\uc73c\ub85c \ud750\ub974\ub294 \ubb3c\uacb0, \ubc14\ub2e4\uc5d0 \ube44\uce5c \ube5b)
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
    paper: { n: '\uc885\uc774', bg: '#f3eee3', fg: '#3a3027', mut: '#9a8b76', ac: '#c9b99a', f: 'ridibatang' },
    white: { n: '\ud770\uc0c9', bg: '#ffffff', fg: '#222326', mut: '#8d8f95', ac: '#d6d8dc', f: 'pretendard' },
    ink: { n: '\uba39\uc0c9', bg: '#1f2023', fg: '#e2dfd8', mut: '#8a877f', ac: '#4a4b50', f: 'maruburi' },
    sky: { n: '\ud558\ub298', bg: '#e4ecf3', fg: '#243241', mut: '#7a8999', ac: '#b9c9d9', f: 'pretendard' },
    water: { n: '\ubb3c\uacb0', scene: 'water', fg: '#25302b', mut: '#4f5c56', ac: '#7d8c84', f: 'maruburi' },
    cloud: { n: '\uad6c\ub984', scene: 'cloud', fg: '#262a33', mut: '#4b505d', ac: '#7a7f8d', f: 'ridibatang' },
    dusk: { n: '\ub178\uc744', scene: 'dusk', fg: '#3a3040', mut: '#6a5c6c', ac: '#a893a8', f: 'ridibatang' },
    sea: { n: '\ubc14\ub2e4', scene: 'sea', fg: '#25303a', mut: '#54616d', ac: '#8a9aa8', f: 'pretendard' }
  };
  var card = null;
  var thumbs = {};
  function cardThumb(k) { // \uace0\ub974\uae30 \uce78\uc758 \uc791\uc740 \uadf8\ub9bc: \ubc30\uacbd\uacfc \uae00\uc904 \ubaa8\uc591\ub9cc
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
    var h = '<div class="grab"></div><div class="hd"><h3>\uc0ac\uc9c4\uc73c\ub85c \uc800\uc7a5</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      '<div class="cdv"><canvas></canvas></div><div class="cds">' +
      Object.keys(CARDS).map(function (k) { return '<button data-act="cardD" data-v="' + k + '"><img alt="" src="' + cardThumb(k) + '">' + CARDS[k].n + '</button>'; }).join('') + '</div>' +
      '<div class="cdr"><span></span><button data-act="cardAdd" data-d="-1">\uff0b \uc55e \ubb38\ub2e8</button><button data-act="cardAdd" data-d="1">\uff0b \ub4a4 \ubb38\ub2e8</button><button data-act="cardOne">\ub418\ub3cc\ub9ac\uae30</button></div>' +
      '<div class="cdbar">' + (navigator.canShare ? '<button data-act="cardShare">\uacf5\uc720</button>' : '') + '<button class="pri" data-act="cardSave">' + I.dl + '\uc0ac\uc9c4 \uc800\uc7a5</button></div>';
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
    var lab = pn.querySelector('.cdr span'); if (lab) lab.textContent = '\ubb38\ub2e8 ' + (card.b - card.a + 1) + '\uac1c';
    var bo0 = pn.querySelector('[data-act=cardOne]'); if (bo0) bo0.style.display = card.a === card.b ? 'none' : '';
    var D = CARDS[prefs.cardD] || CARDS.paper, F = FONTS[D.f] || FONTS.pretendard, cv = pn.querySelector('.cdv canvas'); if (!cv) return;
    [].forEach.call(pn.querySelectorAll('[data-act=cardD]'), function (b) { b.classList.toggle('on', b.dataset.v === prefs.cardD); });
    var bp = pn.querySelector('[data-act=cardAdd][data-d="-1"]'), bn = pn.querySelector('[data-act=cardAdd][data-d="1"]');
    var len = cardText().join('').length;
    if (bp) bp.disabled = card.a <= 0 || len > 900; if (bn) bn.disabled = card.b >= card.ps.length - 1 || len > 900;
    loadFont(D.f); loadFont('pretendard');
    try { await Promise.race([Promise.all([document.fonts.load('400 40px ' + F.f), document.fonts.load('700 30px ' + FONTS.pretendard.f)]), new Promise(function (ok) { setTimeout(ok, 2500); })]); } catch (e) { }
    if (!card || tok !== cardTok) return;
    await new Promise(function (ok) { requestAnimationFrame(function () { setTimeout(ok, 0); }); }); // '\uadf8\ub9ac\ub294 \uc911' \ud45c\uc2dc\uac00 \uba3c\uc800 \ubcf4\uc774\uac8c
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
    ctx.fillStyle = D.ac; ctx.font = '700 150px ' + (FONTS.ridibatang || F).f; ctx.textBaseline = 'alphabetic'; ctx.fillText('\u201c', P - 10, P + 110);
    var body = lines.reduce(function (s, l) { return s + l.length * lh; }, 0) + gap * (paras.length - 1);
    var top = P + 150, bot = H - P - 96 - 70, y = Math.max(top, Math.round(top + (bot - top - body) / 2)); // \uc9e7\uc740 \uae00\uc740 \ub530\uc634\ud45c\uc640 \uc544\ub798 \uc791\ud488\uba85 \uc0ac\uc774 \uac00\uc6b4\ub370\uc5d0
    ctx.fillStyle = D.fg; ctx.font = '400 ' + fs + 'px ' + F.f; ctx.textBaseline = 'top';
    lines.forEach(function (ls, k) { ls.forEach(function (l) { ctx.fillText(l, P, y + (lh - fs) / 2); y += lh; }); if (k < lines.length - 1) y += gap; });
    var fy = H - P - 96;
    ctx.fillStyle = D.ac; ctx.fillRect(P, fy, 56, 3);
    ctx.fillStyle = D.fg; ctx.font = '700 30px ' + FONTS.pretendard.f; ctx.fillText(fitW(ctx, book, TW), P, fy + 28);
    ctx.fillStyle = D.mut; ctx.font = '400 26px ' + FONTS.pretendard.f; ctx.fillText(fitW(ctx, chap, TW), P, fy + 72);
    if (box) box.classList.remove('busy');
  }
  // \ud48d\uacbd \uce74\ub4dc: \uc815\uc0ac\uac01\ud615, \uae00\uc740 \uac00\uc6b4\ub370 \uc815\ub82c, \uae00\uc790\uac00 \ubb3b\ud788\uc9c0 \uc54a\uac8c \uac00\uc6b4\ub370\ub97c \uc0b4\uc9dd \ubc1d\ud798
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
    if (body > avail) { // \uac00\uc7a5 \uc791\uc740 \uae00\uc790\ub85c\ub3c4 \ub118\uce58\uba74 \ub118\uce58\ub294 \uc904\uc740 '\u2026'\ub85c \ub04a\uc74c
      over = true; var flat = [], used = 0;
      lines.forEach(function (ls, k) { ls.forEach(function (l) { if (used + lh <= avail) { flat.push(l); used += lh; } }); if (k < lines.length - 1) used += gap; });
      if (flat.length) flat[flat.length - 1] = flat[flat.length - 1].replace(/.?$/, '\u2026');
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
  function fitW(ctx, t, w) { t = String(t || ''); if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '\u2026').width > w) t = t.slice(0, -1); return t + '\u2026'; }
  function cardBlob() { var cv = pn.querySelector('.cdv canvas'); return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, 'image/png'); }); }
  function cardName() { var w0 = libAll()[card.it.ch.id] || {}; return (bookName(w0) + ' ' + (card.it.title || '')).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) + '.png'; }
  async function saveCard(share) {
    var b = await cardBlob(); if (!b) { toast('\uc0ac\uc9c4\uc744 \ub9cc\ub4e4\uc9c0 \ubabb\ud588\uc5b4\uc694'); return; }
    var name = cardName();
    if (share) {
      try { var f = new File([b], name, { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      toast('\uc774 \ube0c\ub77c\uc6b0\uc800\ub294 \uc0ac\uc9c4 \uacf5\uc720\uac00 \uc548 \ub3fc\uc11c \uc800\uc7a5\ud560\uac8c\uc694');
    }
    var u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
    toast('\uc0ac\uc9c4\uc744 \uc800\uc7a5\ud588\uc5b4\uc694 (\ub2e4\uc6b4\ub85c\ub4dc \ud3f4\ub354)');
  }

  // ===================== \uc2a4\ud06c\ub864: \uc9c4\ud589 \u00b7 \ud604\uc7ac \ud654 \u00b7 \uba54\ub274 \uc228\uae40 \u00b7 \uc790\ub3d9 \uc774\uc5b4 \uc77d\uae30 =====================
  var lastTop = 0, ticking = false, curShown = -1;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var st = sc.scrollTop, vh = sc.clientHeight, i = curIndex(), it = chapters[i];
      if (it) {
        if (i !== curShown || topS.textContent !== it.title) {
          curShown = i; document.title = it.title;
          try { history.replaceState(null, '', it.ch.url); } catch (e) { }
          libTouch(it);
        }
        savePos(it, st);
      }
      var d = st - lastTop;
      if (Math.abs(d) > 6 && Date.now() - progScroll > 900 && !app.classList.contains('sheet')) setUI(false);
      lastTop = st;
      if (prefs.auto && st + vh > sc.scrollHeight - vh * 1.5) appendNext();
    });
  }
  sc.addEventListener('scroll', onScroll, { passive: true });

  // ---- \uc77d\ub358 \uc704\uce58 \uae30\uc5b5 ----
  var POS = 'nvtrPos', posT = 0, posReady = false;
  function savePos(it, st) {
    if (!posReady || Date.now() - posT < 800) return; posT = Date.now();
    var P = gget(POS, {}) || {}; if (P.u) P = {}; // \uc608\uc804 \ud615\uc2dd \uc815\ub9ac
    P[it.ch.url] = st - it.sec.offsetTop;
    var k = Object.keys(P); while (k.length > 200) delete P[k.shift()];
    gset(POS, P);
  }
  function restorePos(item) {
    try {
      var P = gget(POS, {}) || {}, y = P.u ? (P.u === item.ch.url ? P.y : 0) : P[item.ch.url];
      if (y > 200) { progScroll = Date.now(); sc.scrollTop = item.sec.offsetTop + y; toast('\uc77d\ub358 \uc704\uce58\ub85c \ub3cc\uc544\uc654\uc5b4\uc694'); }
    } catch (e) { }
    posReady = true;
  }


  // ===================== \ub4e3\uae30 (TTS) =====================
  // \ube0c\ub77c\uc6b0\uc800 \ub0b4\uc7a5 speechSynthesis\ub9cc \uc500 (\ud734\ub300\ud3f0\uc758 \uc0bc\uc131/\uad6c\uae00 TTS \uc74c\uc131). \ud0a4\ub098 \uc720\ub8cc \uc11c\ube44\uc2a4 \uc5c6\uc74c.
  // \uc7ac\uc0dd\uc744 \ub204\ub974\uba74 \uadf8 \uc790\ub9ac\uc5d0\uc11c \ubb38\ub2e8\ub4e4\uc744 \ud55c\uaebc\ubc88\uc5d0 \ub300\uae30\uc5f4\uc5d0 \ub123\uc74c (onend\ub85c \ud558\ub098\uc529 \uc787\uc9c0 \uc54a\uc74c: \ud654\uba74\uc774 \uaebc\uc9c0\uba74 \ub04a\uae38 \uc218 \uc788\uc5b4\uc11c).
  // \ubc88\uc5ed\uc774 \ub354 \ub098\uc624\uac70\ub098 \ub2e4\uc74c \ud654\uac00 \ubd99\uc73c\uba74 \ub4a4\uc5d0 \ub354 \ub123\uc74c(tts.fill). \uc77c\uc2dc\uc815\uc9c0\ub294 '\uba48\ucd94\uace0 \uadf8 \ubb38\ub2e8 \uae30\uc5b5', \ub2e4\uc2dc \uc7ac\uc0dd\uc740 '\uadf8 \ubb38\ub2e8 \ucc98\uc74c\ubd80\ud130'
  // (\uc548\ub4dc\ub85c\uc774\ub4dc TTS\ub294 pause()/resume()\uc774 \uc548 \uba39\ub294 \uacbd\uc6b0\uac00 \ub9ce\uc544\uc11c).
  var SS = window.speechSynthesis || null;
  var tts = { on: false, playing: false, gen: 0, queued: [], cur: null, wake: null, voices: [], more: false, timer: 0 };
  function ttsLog(msg, e) { console.error('[novel-tr] \ub4e3\uae30: ' + msg, e ? (e.error || e.name || e.message || '') : ''); } // \uc77d\ub358 \ubb38\uc7a5(\ubc88\uc5ed\ubb38)\uc774 \uac19\uc774 \ucc0d\ud788\uc9c0 \uc54a\uac8c \uc624\ub958 \uc774\ub984\ub9cc
  function ttsVoices() {
    if (!SS) return [];
    try { tts.voices = SS.getVoices() || []; } catch (e) { tts.voices = []; }
    return tts.voices;
  }
  function ttsVoice() { // \uace0\ub978 \uc74c\uc131, \uc5c6\uc73c\uba74 \ud55c\uad6d\uc5b4 \uc74c\uc131 (ko-KR \uba3c\uc800)
    var vs = ttsVoices(), v = null;
    if (prefs.ttsVoice) v = vs.filter(function (x) { return x.voiceURI === prefs.ttsVoice; })[0];
    if (!v) v = vs.filter(function (x) { return /^ko[-_]KR/i.test(x.lang); })[0] || vs.filter(function (x) { return /^ko/i.test(x.lang); })[0];
    return v || null;
  }
  if (SS) {
    ttsVoices();
    try { SS.addEventListener('voiceschanged', function () { ttsVoices(); if (tts.on) ttsBarSync(); }); } catch (e) { SS.onvoiceschanged = function () { ttsVoices(); if (tts.on) ttsBarSync(); }; }
  }
  // \uc77d\uc744 \uae00: \ubc88\uc5ed\ub41c \ubb38\ub2e8\uacfc \uac01 \ud654\uc758 \uc81c\ubaa9\ub9cc (\ubc84\ud2bc, \uc6d0\ubb38 \ub300\uae30 \ubb38\ub2e8, \uba54\ub274\ub294 \ube7c\uace0), \ud654\uba74 \uc21c\uc11c\ub300\ub85c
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
  function ttsFirstVisible() { // \uc9c0\uae08 \ud654\uba74 \ub9e8 \uc704\ucbe4\uc758 \ubb38\ub2e8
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
      if (ttsSleepDue(n)) { tts.cur = n; ttsMark(n); ttsSleepFire(); return; } // \uc608\uc57d \uaebc\uc9d0: \uc774 \ubb38\ub2e8\uc740 \uc77d\uc9c0 \uc54a\uace0 \uba48\ucda4 (\ub2e4\uc2dc \uc7ac\uc0dd\ud558\uba74 \uc5ec\uae30\ubd80\ud130)
      if (!tts.started) { tts.started = true; clearTimeout(tts.startT); if (tts.fixNote) { toast(tts.fixNote); tts.fixNote = ''; } }
      tts.cur = n; ttsMark(n);
      var k = tts.queued.indexOf(n);
      if (k >= 0 && tts.queued.length - k <= 3) ttsFill(); // \ub05d\uc774 \uac00\uae4c\uc6b0\uba74 \ub4a4\uc5d0 \ub354 \ub123\uae30 (\ubc88\uc5ed\uc774 \ub354 \ub098\uc654\uac70\ub098 \ub2e4\uc74c \ud654)
      ttsAhead(n);
    };
    u.onend = function () {
      if (gen !== tts.gen) return;
      if (tts.sleep && tts.sleep.sec && tts.sleep.sec.contains(n)) { // '\uc774 \ud654 \ub05d\uae4c\uc9c0': \uc774 \ud654\uc758 \ub9c8\uc9c0\ub9c9 \ubb38\ub2e8\uc774\uba74 \ub2e4\uc74c \ud654 \uccab \ubb38\ub2e8\uc774 \uc2dc\uc791\ub418\uae30 \uc804\uc5d0 \uba48\ucda4
        var ns = ttsNodes(), nx = ns[ns.indexOf(n) + 1];
        if (!nx || !tts.sleep.sec.contains(nx)) { if (nx) { tts.cur = nx; ttsMark(nx); } ttsSleepFire(); return; }
      }
      if (tts.queued[tts.queued.length - 1] === n) { // \ub300\uae30\uc5f4 \ub05d\uae4c\uc9c0 \uc77d\uc74c: \ub354 \ub123\uc744 \uac8c \uc5c6\uc73c\uba74 \uba48\ucda4 (\uc790\ub3d9 \ub118\uae40\uc774\uba74 \ub2e4\uc74c \ud654\ub97c \uae30\ub2e4\ub9bc)
        if (!ttsFill()) { if (!(prefs.ttsAuto && ttsWaitNext())) ttsStop(true); }
      }
    };
    u.onerror = function (e) {
      if (gen !== tts.gen || /interrupted|canceled/i.test(e && e.error || '')) return;
      ttsLog('\uc77d\uae30 \uc624\ub958 ' + (e && e.error), e);
      if (/not-allowed/i.test(e && e.error || '')) { ttsStop(true); toast('\uc7ac\uc0dd \ubc84\ud2bc\uc744 \ud55c \ubc88 \ub20c\ub7ec \uc8fc\uc138\uc694'); }
    };
    return u;
  }
  // \ub300\uae30\uc5f4 \ub4a4\uc5d0 \uc0c8\ub85c \uc0dd\uae34 \ubb38\ub2e8\uc744 \ub123\uc74c. \ub123\uc740 \uac8c \uc788\uc73c\uba74 true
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
  // \uc790\ub3d9 \ub118\uae40\uc744 \ubbf8\ub9ac: \ub9c8\uc9c0\ub9c9\uc73c\ub85c \ubd88\ub7ec\uc628 \ud654\ub97c \uc77d\uae30 \uc2dc\uc791\ud558\uba74 \ubc14\ub85c \ub2e4\uc74c \ud654\ub97c \ubd88\ub7ec\uc640 \ubc88\uc5ed\ud574 \ub460.
  // \ubc88\uc5ed\uc774 \ub05d\ub098\uba74(show\uc758 \uc644\ub8cc) \ub300\uae30\uc5f4 \ub4a4\uc5d0 \ub4e4\uc5b4\uac00\uc11c, \ud654\uba74\uc774 \uaebc\uc9c4 \ub3d9\uc548\uc5d0\ub3c4 \ub2e4\uc74c \ud654\uae4c\uc9c0 \uc774\uc5b4 \uc77d\uc74c
  function ttsAhead(n) {
    if (!prefs.ttsAuto || (tts.sleep && tts.sleep.sec)) return;
    var L = lastItem(); if (!L || L.isLast || !L.done || appending || !L.sec.contains(n)) return;
    appendNext();
  }
  // \uc790\ub3d9 \ub118\uae40: \ub9c8\uc9c0\ub9c9 \ud654\ub97c \uac70\uc758 \ub2e4 \uc77d\uc5c8\uc73c\uba74 \ub2e4\uc74c \ud654\ub97c \ubd88\ub7ec\uc624\uace0, \ubc88\uc5ed\uc774 \ub098\uc624\ub294 \ub300\ub85c \ub123\uc74c
  function ttsWaitNext() {
    if (tts.sleep && tts.sleep.sec) return true; // '\uc774 \ud654 \ub05d\uae4c\uc9c0'\uba74 \ub2e4\uc74c \ud654\ub97c \ubd88\ub7ec\uc624\uc9c0 \uc54a\uc74c
    var L = lastItem(); if (!L || L.isLast) return false;
    if (tts.queued.length && L.sec.contains(tts.queued[tts.queued.length - 1]) && L.done) appendNext();
    clearInterval(tts.timer);
    tts.timer = setInterval(function () { // \ubc88\uc5ed\uc774 \ub2e4 \ub098\uc624\uae30\ub97c \uae30\ub2e4\ub838\ub2e4\uac00 \uc774\uc5b4 \ub123\uc74c
      if (!tts.playing) return clearInterval(tts.timer);
      if (SS.speaking && SS.pending) return; // \uc544\uc9c1 \uc77d\uc744 \uac8c \ub0a8\uc74c
      if (ttsFill()) clearInterval(tts.timer);
      else { var L2 = lastItem(); if (L2 && L2.isLast) { clearInterval(tts.timer); if (!SS.speaking) ttsStop(true); } }
    }, 1500);
    return true;
  }
  // n\ubd80\ud130 \uc77d\uae30 (\ubc18\ub4dc\uc2dc \ud0ed\ud55c \ud578\ub4e4\ub7ec \uc548\uc5d0\uc11c \ubc14\ub85c \ubd88\ub9bc)
  function ttsFrom(n) {
    if (!SS || !window.SpeechSynthesisUtterance) { ttsLog('\uc774 \ube0c\ub77c\uc6b0\uc800\ub294 speechSynthesis\ub97c \uc9c0\uc6d0\ud558\uc9c0 \uc54a\uc544\uc694'); toast('\uc774 \ube0c\ub77c\uc6b0\uc800\ub294 \uc18c\ub9ac \ub0b4\uc5b4 \uc77d\uae30\ub97c \uc9c0\uc6d0\ud558\uc9c0 \uc54a\uc544\uc694'); return; }
    if (!ttsVoice()) { // \ud55c\uad6d\uc5b4 \uc74c\uc131\uc774 \uc5c6\uac70\ub098 \ubaa9\ub85d\uc774 \uc544\uc9c1 \ube44\uc5b4 \uc788\uc74c: \uc54c\ub9ac\uace0, \uae30\ubcf8 \uc74c\uc131(ko-KR \uc694\uccad)\uc73c\ub85c \uc77c\ub2e8 \uc77d\uc5b4 \ubd04
      ttsLog('\ud55c\uad6d\uc5b4 \uc74c\uc131\uc744 \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694. \uc74c\uc131 \ubaa9\ub85d: ' + (ttsVoices().map(function (v) { return v.lang + ' ' + v.name; }).join(', ') || '(\ube44\uc5b4 \uc788\uc74c)'));
      if (ttsVoices().length) toast('\ud55c\uad6d\uc5b4 \uc74c\uc131\uc774 \uc5c6\uc5b4\uc694. \ud734\ub300\ud3f0 \uc124\uc815\uc5d0\uc11c \ud55c\uad6d\uc5b4 TTS \uc74c\uc131\uc744 \uc124\uce58\ud574 \uc8fc\uc138\uc694');
    }
    var ns = ttsNodes(); if (!n) n = ttsFirstVisible(); var i = ns.indexOf(n);
    if (i < 0) { toast('\uc77d\uc744 \ubb38\ub2e8\uc774 \uc5c6\uc5b4\uc694'); return; }
    tts.gen++; SS.cancel();
    tts.playing = true; tts.queued = ns.slice(i);
    tts.queued.forEach(function (x) { SS.speak(ttsUtter(x, tts.gen)); });
    try { SS.resume(); } catch (e) { } // \uc608\uc804\uc5d0 pause()\uac00 \uac78\ub824 \uc788\ub358 \uc5d4\uc9c4 \uae68\uc6b0\uae30
    tts.cur = n; ttsMark(n); ttsWake(true); ttsBarSync();
    ttsAhead(n);
    tts.started = false; clearTimeout(tts.startT);
    var g0 = tts.gen; tts.startT = setTimeout(function () { ttsUnstick(n, g0, 1); }, 2500);
  }
  // \uc7ac\uc0dd\uc744 \ub20c\ub800\ub294\ub370 \uccab \ubb38\ub2e8\uc774 \uc2dc\uc791\ub418\uc9c0 \uc54a\uace0 \uba48\ucdb0 \uc788\uc744 \ub54c (\uc7ac\uc0dd \ubc84\ud2bc\ub9cc \ubc14\ub00c\uace0 \uc18c\ub9ac\uac00 \uc548 \ub0a8):
  // 1) \ub300\uae30\uc5f4\uc744 \ube44\uc6b0\uace0 \ub2e4\uc2dc, 2) \uace0\ub978 \uc74c\uc131\uc774 \uc2e4\uc81c\ub85c\ub294 \uc18c\ub9ac\ub97c \ubabb \ub0b4\ub294 \uac83\uc77c \uc218 \uc788\uc5b4\uc11c \uae30\ubcf8 \ud55c\uad6d\uc5b4 \uc74c\uc131\uc73c\ub85c \ub2e4\uc2dc, 3) \uadf8\ub798\ub3c4 \uc548 \ub418\uba74 \uba48\ucd94\uace0 \uc54c\ub9bc
  // (\uc608\uc804 2.4.1~2.4.15\uc758 '\ubc31\uadf8\ub77c\uc6b4\ub4dc \uc720\uc9c0\uc6a9 \uc791\uc740 \uc18c\ub9ac'\ub294 TTS \uc5d4\uc9c4\uc758 \uc18c\ub9ac \ucc28\ub840\ub97c \ube8f\uc5b4 \uc5d4\uc9c4\uc744 \uba48\ucd94\uac8c \ud574\uc11c \ube90\uc74c)
  function ttsUnstick(n, g, step) {
    if (g !== tts.gen || !tts.playing || tts.started) return;
    if (SS.speaking) { ttsLog('\uc2dc\uc791 \uc54c\ub9bc \uc5c6\uc774 \uc77d\uace0 \uc788\uc74c'); tts.started = true; return; } // \uc2dc\uc791 \uc54c\ub9bc(onstart)\uc744 \uc548 \uc8fc\ub294 \uc5d4\uc9c4: \uc2e4\uc81c\ub85c \uc77d\uace0 \uc788\uc73c\uba74 \uac74\ub4dc\ub9ac\uc9c0 \uc54a\uc74c
    if (step >= 3) { ttsLog('\uc7ac\uc0dd\uc744 \ub20c\ub800\ub294\ub370 \uc77d\uae30\uac00 \uc2dc\uc791\ub418\uc9c0 \uc54a\uc544\uc694 (\uc74c\uc131 \uc5d4\uc9c4 \uc751\ub2f5 \uc5c6\uc74c)'); ttsStop(true); toast('\uc74c\uc131\uc774 \ub098\uc624\uc9c0 \uc54a\uc544\uc694. \ud30c\uc774\uc5b4\ud3ed\uc2a4\ub97c \uc644\uc804\ud788 \uaed0\ub2e4\uac00 \ub2e4\uc2dc \uc5f4\uc5b4 \ubcf4\uc138\uc694'); return; }
    if (step === 1) ttsLog('\uc77d\uae30\uac00 \uc2dc\uc791\ub418\uc9c0 \uc54a\uc544\uc11c \ub300\uae30\uc5f4\uc744 \ube44\uc6b0\uace0 \ub2e4\uc2dc \uc2dc\uc791');
    else { ttsLog('\uc77d\uae30\uac00 \uc2dc\uc791\ub418\uc9c0 \uc54a\uc544\uc11c \uae30\ubcf8 \ud55c\uad6d\uc5b4 \uc74c\uc131\uc73c\ub85c \ub2e4\uc2dc \uc2dc\uc791'); tts.noVoice = true; tts.fixNote = '\uace0\ub978 \uc74c\uc131\uc774 \uc18c\ub9ac\ub97c \ub0b4\uc9c0 \uc54a\uc544\uc11c \uae30\ubcf8 \uc74c\uc131\uc73c\ub85c \uc77d\uc5b4\uc694'; }
    var ns = ttsNodes(), i = ns.indexOf(n); if (i < 0) i = 0;
    tts.gen++; try { SS.cancel(); } catch (e) { }
    tts.queued = ns.slice(i);
    tts.queued.forEach(function (x) { SS.speak(ttsUtter(x, tts.gen)); });
    try { SS.resume(); } catch (e) { }
    var g1 = tts.gen; tts.startT = setTimeout(function () { ttsUnstick(n, g1, step + 1); }, 3000);
  }
  function ttsPause() { // \uba48\ucd94\uace0 \uc9c0\uae08 \ubb38\ub2e8\uc744 \uae30\uc5b5 (\ub2e4\uc2dc \uc7ac\uc0dd\ud558\uba74 \uadf8 \ubb38\ub2e8 \ucc98\uc74c\ubd80\ud130)
    tts.gen++; tts.playing = false; clearInterval(tts.timer);
    try { SS.cancel(); } catch (e) { }
    ttsWake(false); ttsBarSync();
  }
  function ttsStop(keepBar) {
    tts.gen++; tts.playing = false; clearInterval(tts.timer);
    try { SS && SS.cancel(); } catch (e) { }
    tts.cur = null; tts.queued = []; ttsMark(null); ttsWake(false);
    if (!keepBar) { tts.on = false; app.classList.remove('tts'); ttsSleepSet(null); }
    ttsBarSync();
  }

  // \uc608\uc57d \uaebc\uc9d0: \uba87 \ubd84 \ub4a4 \ub610\ub294 \uc9c0\uae08 \ud654\uac00 \ub05d\ub098\uba74 \uba48\ucda4 (\ub4e3\ub2e4\uac00 \uc7a0\ub4e4\uc5b4\ub3c4 \uacc4\uc18d \uc77d\uc9c0 \uc54a\uac8c).
  // \ud654\uba74\uc774 \uaebc\uc9c0\uba74 \ud0c0\uc774\uba38\uac00 \ub2a6\uac8c \ub3cc \uc218 \uc788\uc5b4\uc11c, \ubb38\ub2e8\uc744 \uc0c8\ub85c \uc77d\uae30 \uc2dc\uc791\ud560 \ub54c\ub9c8\ub2e4 \uc2dc\uac04\uc744 \ub2e4\uc2dc \ubd04
  function ttsSleepDue(n) {
    var s = tts.sleep; if (!s) return false;
    if (s.at) return Date.now() >= s.at;
    return !!(s.sec && n && !s.sec.contains(n));
  }
  function ttsSleepFire() {
    var was = tts.sleep; ttsSleepSet(null);
    if (tts.playing) ttsPause();
    toast(was && was.sec ? '\uc774 \ud654\ub97c \ub2e4 \uc77d\uc5b4\uc11c \uba48\ucdc4\uc5b4\uc694' : '\uc608\uc57d \uaebc\uc9d0 \uc2dc\uac04\uc774 \ub418\uc5b4 \uba48\ucdc4\uc5b4\uc694');
  }
  function fmtMin(m) { return m >= 60 ? Math.floor(m / 60) + '\uc2dc\uac04' + (m % 60 ? ' ' + m % 60 + '\ubd84' : '') : m + '\ubd84'; }
  function ttsSleepLeft() {
    var s = tts.sleep; if (!s) return '';
    if (s.sec) return '\uc774 \ud654 \ub05d';
    return fmtMin(Math.max(0, Math.ceil((s.at - Date.now()) / 60000)));
  }
  function ttsSleepSet(v, tag) { // v: null(\ub054), \ubd84(\uc22b\uc790), 'end'(\uc774 \ud654 \ub05d\uae4c\uc9c0). tag: \uc5b4\ub290 \ubc84\ud2bc\uc774 \ucf1c\uc84c\ub294\uc9c0 ('c' = \uc9c1\uc811 \uc815\ud568)
    clearInterval(tts.sleepT); tts.sleep = null;
    if (v === 'end') {
      var n = tts.cur || ttsFirstVisible(), it = n && chapters.filter(function (c) { return c.sec.contains(n); })[0];
      if (it) tts.sleep = { sec: it.sec, v: 'end' };
    } else if (v) tts.sleep = { at: Date.now() + v * 60000, v: tag || v };
    if (tts.sleep && tts.sleep.at) tts.sleepT = setInterval(function () {
      if (!tts.sleep) return clearInterval(tts.sleepT);
      if (Date.now() >= tts.sleep.at) { if (tts.playing) ttsSleepFire(); else ttsSleepSet(null); ttsBarSync(); return; }
      var c = ttsBar.querySelector('.tsl'); if (c) c.textContent = ttsSleepLeft(); // \ub9c9\ub300 \uc804\uccb4\ub97c \ub2e4\uc2dc \uadf8\ub9ac\uc9c0 \uc54a\uc74c (\uc74c\uc131 \ubaa9\ub85d\uc744 \uc5f4\uc5b4 \ub454 \ucc44\uc77c \uc218 \uc788\uc74c)
    }, 15000);
  }

  // \uc77d\ub294 \ub3d9\uc548 \ud654\uba74 \ucf1c \ub450\uae30 (Screen Wake Lock)
  function ttsWake(on) {
    if (on && prefs.ttsWake && tts.playing && navigator.wakeLock && !tts.wake) {
      navigator.wakeLock.request('screen').then(function (w) { tts.wake = w; w.addEventListener('release', function () { if (tts.wake === w) tts.wake = null; }); })
        .catch(function (e) { ttsLog('\ud654\uba74 \ucf1c \ub450\uae30 \uc2e4\ud328', e); });
    } else if (!on && tts.wake) { try { tts.wake.release(); } catch (e) { } tts.wake = null; }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && tts.playing) ttsWake(true); });
  // \uc7ac\uc0dd \ub9c9\ub300
  var ttsBar = el('div', 'ttsbar');
  root.querySelector('.app').appendChild(ttsBar);
  function ttsBarSync() {
    var rate = (prefs.ttsRate || 1).toFixed(1), vs = ttsVoices(), cv = ttsVoice();
    var ko = vs.filter(function (v) { return /^ko/i.test(v.lang); }), other = vs.filter(function (v) { return !/^ko/i.test(v.lang); });
    var opt = function (v) { return '<option value="' + esc(v.voiceURI) + '"' + (cv && cv.voiceURI === v.voiceURI ? ' selected' : '') + '>' + esc(v.name + ' (' + v.lang + ')') + '</option>'; };
    ttsBar.innerHTML = '<div class="tr1">' +
      '<button class="tb pri" data-act="ttsPlay" aria-label="' + (tts.playing ? '\uc77c\uc2dc\uc815\uc9c0' : '\uc7ac\uc0dd') + '">' + (tts.playing ? I.pause : I.play) + '</button>' +
      '<button class="tb" data-act="ttsStop" aria-label="\uc815\uc9c0">' + I.stop + '</button>' +
      '<span class="tsp"><button class="tb" data-act="ttsRate" data-v="-1" aria-label="\ub290\ub9ac\uac8c">\u2212</button><b>' + rate + '\u00d7</b><button class="tb" data-act="ttsRate" data-v="1" aria-label="\ube60\ub974\uac8c">+</button></span>' +
      (tts.sleep ? '<b class="tsl" aria-label="\uc608\uc57d \uaebc\uc9d0\uae4c\uc9c0">' + ttsSleepLeft() + '</b>' : '') +
      '<button class="tb' + (tts.more ? ' on' : '') + '" data-act="ttsMore" aria-label="\ub4e3\uae30 \uc124\uc815">' + I.gear + '</button>' +
      '<button class="tb" data-act="ttsClose" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
      (tts.more ? '<div class="tr2"><label>\uc74c\uc131<select class="ttsv">' + (vs.length ? '' : '<option>\uc74c\uc131 \ubaa9\ub85d\uc744 \uae30\ub2e4\ub9ac\ub294 \uc911\u2026</option>') +
        (ko.length ? '<optgroup label="\ud55c\uad6d\uc5b4">' + ko.map(opt).join('') + '</optgroup>' : '') + (other.length ? '<optgroup label="\ub2e4\ub978 \uc5b8\uc5b4">' + other.map(opt).join('') + '</optgroup>' : '') + '</select></label>' +
        '<div class="tsr"><span>\uc608\uc57d \uaebc\uc9d0</span><span class="seg">' + [['', '\ub054'], [60, '1\uc2dc\uac04'], [120, '2\uc2dc\uac04'], [180, '3\uc2dc\uac04'], ['end', '\uc774 \ud654 \ub05d'], ['c', '\uc9c1\uc811']].map(function (o) {
          var on = o[0] === 'c' ? !!(tts.sleepEdit || (tts.sleep && tts.sleep.v === 'c')) : o[0] === '' ? !tts.sleep && !tts.sleepEdit : !!(tts.sleep && tts.sleep.v === o[0]);
          return '<button data-act="ttsSleep" data-v="' + o[0] + '"' + (on ? ' class="on"' : '') + '>' + o[1] + '</button>';
        }).join('') + '</span>' +
        (tts.sleepEdit ? (function () { var cm = prefs.ttsSleepC || 240; // \uc9c1\uc811 \uc815\ud558\uae30: \uc2dc\uac04\uacfc \ubd84
          return '<span class="tsc"><input class="tsh" type="number" inputmode="numeric" min="0" max="23" value="' + Math.floor(cm / 60) + '" aria-label="\uc2dc\uac04"><i>\uc2dc\uac04</i>' +
            '<input class="tsm" type="number" inputmode="numeric" min="0" max="59" value="' + cm % 60 + '" aria-label="\ubd84"><i>\ubd84 \ub4a4</i><button data-act="ttsSleepGo">\ucf1c\uae30</button></span>'; })() : '') +
        '</div>' +
        '<button class="tt" data-act="ttsOpt" data-k="ttsAuto"><span>\ub2e4 \uc77d\uc73c\uba74 \ub2e4\uc74c \ud654\ub85c</span><i class="gtg' + (prefs.ttsAuto ? ' on' : '') + '"></i></button>' +
        '<button class="tt" data-act="ttsOpt" data-k="ttsWake"><span>\uc77d\ub294 \ub3d9\uc548 \ud654\uba74 \ucf1c \ub450\uae30</span><i class="gtg' + (prefs.ttsWake ? ' on' : '') + '"></i></button></div>' : '');
    [].forEach.call(ttsBar.querySelectorAll('.tsc input'), function (x) { x.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); var g = ttsBar.querySelector('[data-act=ttsSleepGo]'); if (g) g.click(); } }; });
    var sel = ttsBar.querySelector('.ttsv');
    if (sel) sel.onchange = function () { prefs.ttsVoice = sel.value; tts.noVoice = false; savePrefs(); if (tts.playing) ttsFrom(tts.cur); };
    var tb = root.querySelector('.ttsb'); if (tb) tb.classList.toggle('on', tts.on);
  }
  function ttsRate(d) { // 0.5~2\ubc30, 0.1\uc529. \uc77d\ub294 \uc911\uc774\uba74 \uc7a0\uae50 \ub4a4 \uc9c0\uae08 \ubb38\ub2e8\ubd80\ud130 \uc0c8 \uc18d\ub3c4\ub85c
    prefs.ttsRate = Math.max(0.5, Math.min(2, Math.round(((prefs.ttsRate || 1) + d * 0.1) * 10) / 10)); savePrefs(); ttsBarSync();
    if (tts.playing && tts.cur) ttsFrom(tts.cur); // \ud0ed \uc548\uc5d0\uc11c \ubc14\ub85c (\uc790\ub3d9 \uc7ac\uc0dd \ub9c9\ud798 \ubc29\uc9c0)
  }
  sc.addEventListener('touchmove', function () { tts.userScroll = Date.now(); }, { passive: true });
  sc.addEventListener('wheel', function () { tts.userScroll = Date.now(); }, { passive: true });
  // ===================== \ub3d9\uc791 =====================
  async function act(name, t) {
    buzz();
    if (name === 'tts') { if (tts.on) ttsStop(false); else { tts.on = true; app.classList.add('tts'); ttsBarSync(); } return; }
    if (name === 'ttsPlay') { if (tts.playing) ttsPause(); else ttsFrom(tts.cur && wrap.contains(tts.cur) ? tts.cur : null); return; } // \ud0ed \uc548\uc5d0\uc11c \ubc14\ub85c speak()
    if (name === 'ttsStop') { ttsStop(true); return; }
    if (name === 'ttsClose') { ttsStop(false); return; }
    if (name === 'ttsRate') { ttsRate(+t.dataset.v); return; }
    if (name === 'ttsSleep') {
      var sv = t.dataset.v;
      if (sv === 'c') { tts.sleepEdit = !tts.sleepEdit; ttsBarSync(); if (tts.sleepEdit) { var hi = ttsBar.querySelector('.tsh'); if (hi) hi.focus(); } return; }
      tts.sleepEdit = false; ttsSleepSet(sv === '' ? null : sv === 'end' ? 'end' : +sv);
      if (sv === 'end' && !tts.sleep) toast('\uc77d\ub294 \ud654\ub97c \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694'); else if (sv) toast(sv === 'end' ? '\uc774 \ud654\ub97c \ub2e4 \uc77d\uc73c\uba74 \uba48\ucdb0\uc694' : fmtMin(+sv) + ' \ub4a4\uc5d0 \uba48\ucdb0\uc694');
      ttsBarSync(); return;
    }
    if (name === 'ttsSleepGo') { // \uc9c1\uc811 \uc815\ud55c \uc2dc\uac04\uc73c\ub85c \ucf1c\uae30
      var hh = parseInt((ttsBar.querySelector('.tsh') || {}).value, 10) || 0, mi = parseInt((ttsBar.querySelector('.tsm') || {}).value, 10) || 0, tot = Math.min(24 * 60, Math.max(0, hh * 60 + mi));
      if (tot < 1) { toast('1\ubd84 \uc774\uc0c1\uc73c\ub85c \uc815\ud574 \uc8fc\uc138\uc694'); return; }
      prefs.ttsSleepC = tot; savePrefs(); tts.sleepEdit = false; ttsSleepSet(tot, 'c'); toast(fmtMin(tot) + ' \ub4a4\uc5d0 \uba48\ucdb0\uc694'); ttsBarSync(); return;
    }
    if (name === 'ttsMore') { tts.more = !tts.more; ttsBarSync(); return; }
    if (name === 'ttsOpt') { var ok = t.dataset.k; prefs[ok] = prefs[ok] ? 0 : 1; savePrefs(); ttsBarSync(); if (ok === 'ttsWake') ttsWake(!!prefs.ttsWake); return; }
    if (name === 'fs') { toggleFs(); return; } // \ud0ed\ud55c \uadf8 \uc21c\uac04\uc5d0 \ubc14\ub85c \ubd88\ub7ec\uc57c \ube0c\ub77c\uc6b0\uc800\uac00 \ud5c8\ub77d\ud568 (\uae30\ub2e4\ub9bc \uc5c6\uc774)
    if (name === 'aa') { app.classList.contains('sheet') ? closeSheet() : openSheet(); return; }
    if (name === 'close') { closeSheet(); return; }
    if (name === 'lib') { renderLib(); return; }
    if (name === 'toc') { renderToc(); return; }
    if (name === 'pgClose') { closePage(); return; }
    if (name === 'libRestore') { restoreLib(true); return; }
    if (name === 'libEdit') { var on = !pg.classList.contains('edit'); pg.classList.toggle('edit', on); edBtn.textContent = on ? '\uc644\ub8cc' : '\ud3b8\uc9d1'; renderLibBody(); return; }
    if (name === 'export') { exportWork(t.dataset.id); return; }
    if (name === 'exportCur') { var ci2 = chapters[curIndex()] || lastItem(); if (ci2) exportWork(ci2.ch.id); return; }
    if (name === 'libDel') { // \uc11c\uc7ac\uc5d0\uc11c \uc9c0\uc6b0\uba74 \uadf8 \uc791\ud488\uc758 \uc800\uc7a5\ub41c \ubc88\uc5ed\ub3c4 \ud568\uaed8 \uc9c0\uc6cc\uc11c \uc800\uc7a5 \uacf5\uac04\uc744 \ube44\uc6c0
      var L = libAll(), did = t.dataset.id; delete L[did]; gset('lib', L);
      var IX = cIndex(), nDel = 0; Object.keys(IX).forEach(function (k) { if (IX[k].w === did) { delete IX[k]; gdel('c:' + k); nDel++; } }); if (nDel) cidxSave(IX);
      tocReset(); closeSheet(); renderLibBody(); toast(nDel ? '\uc11c\uc7ac\uc5d0\uc11c \uc9c0\uc6e0\uc5b4\uc694 (\ubc88\uc5ed ' + nDel + '\ud654\ub3c4 \uc9c0\uc6e0\uc5b4\uc694)' : '\uc11c\uc7ac\uc5d0\uc11c \uc9c0\uc6e0\uc5b4\uc694'); return;
    }
    if (name === 'libDelAsk') { // \uc2e4\uc218 \ubc29\uc9c0: \ud55c \ubc88 \ub354 \ub20c\ub7ec\uc57c \uc9c0\uc6c0
      if (t.classList.contains('sure')) { act('libDel', t); return; }
      t.classList.add('sure'); t.innerHTML = I.x + '\ud55c \ubc88 \ub354 \ub204\ub974\uba74 \uc9c0\uc6cc\uc694'; buzz(); return;
    }
    if (name === 'libTag') { libTag = t.dataset.tag || null; renderLibBody(); pgB.scrollTop = 0; return; }
    if (name === 'extraDel') { // \ubaa9\ucc28\uc5d0 \uc5c6\ub294 \ud654\ub85c \ub07c\uc5b4\ub4e0 \ubc88\uc5ed \uc9c0\uc6b0\uae30 (\ub450 \ubc88 \ub20c\ub7ec \ud655\uc778)
      if (!t.classList.contains('sure')) { t.classList.add('sure'); t.style.color = '#c0563b'; toast('\ud55c \ubc88 \ub354 \ub204\ub974\uba74 \uc774 \ubc88\uc5ed\uc744 \uc9c0\uc6cc\uc694'); return; }
      var IX2 = cIndex(), kx = ckey(t.dataset.u); if (IX2[kx]) { delete IX2[kx]; gdel('c:' + kx); cidxSave(IX2); }
      toast('\uc9c0\uc6e0\uc5b4\uc694'); renderToc(); return;
    }
    if (name === 'mergePick') { openMerge(t.dataset.id); return; }
    if (name === 'mergeDo') { var nM = mergeWorks(t.dataset.from, t.dataset.to); closeSheet(); renderLibBody(); toast('\ud569\ucce4\uc5b4\uc694' + (nM ? ' (\ubc88\uc5ed ' + nM + '\ud654 \uc62e\uae40)' : '')); return; }
    if (name === 'workRenameEdit') { // \uc81c\ubaa9 \uc606 \uc5f0\ud544: \uc81c\ubaa9 \uc790\ub9ac\uac00 \uadf8\ub300\ub85c \uc785\ub825\uce78\uc774 \ub428 (\uc5d4\ud130\ub098 \ub2e4\ub978 \uacf3 \ub204\ub974\uba74 \uc800\uc7a5)
      var h3 = pn.querySelector('.hd.wk h3'), w5 = libAll()[workId0]; if (!h3 || !w5) return;
      h3.innerHTML = '<input class="namein" type="text" maxlength="60" enterkeyhint="done" placeholder="\ube44\uc6b0\uba74 \uc6d0\ub798 \uc81c\ubaa9">';
      var ni = h3.querySelector('input'), orig = bookName(w5); ni.value = orig; ni.focus(); try { ni.setSelectionRange(0, ni.value.length); } catch (e) { }
      ni.addEventListener('blur', function () { if (ni.isConnected && !ni._done) { ni._done = 1; if (ni.value.trim() !== orig) renameWork(workId0, ni); else openWork(workId0); } });
      return;
    }
    if (name === 'tagAdd') { addTag(t.dataset.id, pn.querySelector('.tagin')); return; }
    if (name === 'tagDel') { var L3 = libAll(), w3 = L3[t.dataset.id]; if (w3 && w3.tags) { w3.tags = w3.tags.filter(function (x) { return x !== t.dataset.tag; }); gset('lib', L3); renderLibBody(); openWork(t.dataset.id); } return; }
    if (name === 'open') { openChapter(t.dataset.u, pageMode === 'lib' ? 'lib' : 'toc'); return; }
    if (name === 'tocRefresh') { // \uc9c0\uae08 \ud654 \ud398\uc774\uc9c0\ub97c \ub2e4\uc2dc \uc77d\uc5b4 \uadf8 \ud398\uc774\uc9c0\uc758 \ubaa9\ucc28 \ub9c1\ud06c\ub85c (\uc791\ud488\uc744 \uc798\ubabb \ud569\uccd0 \ub2e4\ub978 \uc791\ud488\uc758 \ubaa9\ucc28\uac00 \uac78\ub824 \uc788\uc5b4\ub3c4 \uc81c\uc790\ub9ac\ub85c)
      tocReset(); pgB.innerHTML = '<div class="spin">\ubaa9\ucc28 \ubd88\ub7ec\uc624\ub294 \uc911</div>';
      var tit = chapters[curIndex()] || lastItem();
      if (tit) { try { var fr = await prefetch(tit.ch.url, 0); if (fr && !fr.err && fr.toc) { tit.ch.toc = fr.toc; if (fr.book) tit.ch.book = fr.book; } } catch (e) { } }
      renderToc(); return;
    }
    if (name === 'tocCur' || name === 'tocTop' || name === 'tocEnd' || name === 'tocLastTr') {
      var trs = pgB.querySelectorAll('.row.tr');
      var r = name === 'tocTop' ? pgB.querySelector('.row') : name === 'tocEnd' ? pgB.querySelector('.row:last-of-type') : name === 'tocLastTr' ? trs[trs.length - 1] : (pgB.querySelector('.row.cur') || trs[trs.length - 1]);
      if (!r && name === 'tocLastTr') { toast('\uc774 \uc791\ud488\uc740 \ubc88\uc5ed\ud574 \ub454 \ud654\uac00 \uc5c6\uc5b4\uc694'); return; }
      if (r) pgB.scrollTo({ top: r.offsetTop - pgB.clientHeight / 2, behavior: 'smooth' }); return;
    }
    if (name === 'theme') {
      var tk = t.dataset.v, TT = THEMES[tk]; if (!TT) return;
      if (TT.dark) prefs.nightT = tk; else prefs.dayT = tk;
      var mm = prefs.mode || 'a';
      // \uc790\ub3d9\uc5d0\uc11c \uc9c0\uae08 \uc2dc\uac04\ub300\uac00 \uc544\ub2cc \ucabd\uc744 \uace0\ub974\uba74: \ucc3d\uc774 \uc5f4\ub9b0 \ub3d9\uc548\ub9cc \ubbf8\ub9ac \ubcf4\uc5ec \uc90c
      tmpTheme = mm === 'a' && !!TT.dark !== sysDark() ? tk : null;
      savePrefs(); applyPrefs(); syncThemeRow(); return;
    }
    if (name === 'tmode') { prefs.mode = t.dataset.v; tmpTheme = null; savePrefs(); applyPrefs(); syncThemeRow(); return; }
    if (name === 'themeUndo') { if (themeSnap) { prefs.mode = themeSnap[0]; prefs.dayT = themeSnap[1]; prefs.nightT = themeSnap[2]; tmpTheme = null; savePrefs(); applyPrefs(); syncThemeRow(); toast('\ucc98\uc74c \ud14c\ub9c8\ub85c \ub418\ub3cc\ub838\uc5b4\uc694'); } return; }
    if (name === 'font') { prefs.font = t.dataset.v; savePrefs(); applyPrefs(); [].forEach.call(pn.querySelectorAll('.frow'), function (r) { r.classList.toggle('sel', r.dataset.v === prefs.font); }); return; }
    if (name === 'fontOpen') { fontTab = null; openFonts(); return; }
    if (name === 'fontTab') { fontTab = t.dataset.v; openFonts(); return; }
    if (name === 'fontBack') { buildPanel(); pn.dataset.mode = 'set'; syncPanel(); return; }
    if (name === 'fontCustom') {
      var fv = (pn.querySelector('.fontin') || {}).value || ''; fv = fv.trim();
      if (!fv) { toast('\uae00\uaf34 \uc774\ub984\uc774\ub098 \uc8fc\uc18c\ub97c \uc368 \uc8fc\uc138\uc694'); return; }
      prefs.fontCustom = fv; prefs.font = 'custom'; savePrefs(); applyPrefs(); openFonts(); toast('\uc801\uc6a9\ud588\uc5b4\uc694. \uae00\uaf34\uc774 \uc548 \ubc14\ub00c\uba74 \uc774\ub984\uc774\ub098 \uc8fc\uc18c\ub97c \ud655\uc778\ud574 \uc8fc\uc138\uc694'); return;
    }
    if (name === 'dlg') { prefs.dlg = +t.dataset.v; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'just') { prefs.just = +t.dataset.v; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'pre') { prefs.pre = +t.dataset.v; savePrefs(); applyPrefs(); syncPanel(); if (!prefs.pre) stopPre(); else kickPre(); return; }
    if (name === 'ind') { prefs.ind = prefs.ind ? 0 : 1; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'autoNext') { prefs.auto = prefs.auto ? 0 : 1; savePrefs(); applyPrefs(); syncPanel(); return; }
    if (name === 'step') {
      var S = STEPS.filter(function (s) { return s[0] === t.dataset.v; })[0];
      var x = Math.round((prefs[S[0]] + S[2] * +t.dataset.d) * 100) / 100;
      prefs[S[0]] = Math.min(S[4], Math.max(S[3], x)); savePrefs(); applyPrefs(); syncPanel(); return;
    }
    if (name === 'reset') { var D0 = fill({ v: 2 }); Object.keys(prefs).forEach(function (k) { if (!(k in D0)) delete prefs[k]; }); Object.assign(prefs, D0); savePrefs(); applyPrefs(); toast('\ubcf4\uae30 \uc124\uc815\uc744 \ucd08\uae30\ud654\ud588\uc5b4\uc694'); return; }
    if (name === 'api') { closeSheet(); window.open(SETTINGS_URL, 'nvtrSettings'); return; }
    if (name === 'paraRetr') { var hp = holdP; closeSheet(); retrParagraph(hp); return; }
    if (name === 'gloss') { gOpen = -1; gDelAsk = -1; openGloss(); if (!app.classList.contains('sheet')) showSheet(); return; }
    if (name === 'gsCopy') {
      var cpT = (pn.querySelector('.gst') || {}).value || '';
      try { await navigator.clipboard.writeText(cpT); toast('\uc138\ud2b8 \ub0b4\uc6a9\uc744 \ubcf5\uc0ac\ud588\uc5b4\uc694'); } catch (e) { var gta = pn.querySelector('.gst'); if (gta) { gta.focus(); gta.select(); } toast('\ubcf5\uc0ac\ud558\uc9c0 \ubabb\ud588\uc5b4\uc694. \uae00\uc744 \uae38\uac8c \ub20c\ub7ec \ubcf5\uc0ac\ud574 \uc8fc\uc138\uc694'); }
      return;
    }
    if (name === 'gsTog' || name === 'gsEdit' || name === 'gsSave' || name === 'gsDel' || name === 'gsNew') {
      var GC = cfg() || {}, GS = glossSets(GC).map(function (x) { return { n: x.n, on: x.on, t: x.t }; }), gi = +t.dataset.i;
      if (name === 'gsTog') { GS[gi].on = GS[gi].on ? 0 : 1; glossSave(GC, GS); toast(GS[gi].n + ' \uc138\ud2b8\ub97c ' + (GS[gi].on ? '\ucf30\uc5b4\uc694' : '\uaed0\uc5b4\uc694')); }
      else if (name === 'gsEdit') { gOpen = gOpen === gi ? -1 : gi; gDelAsk = -1; }
      else if (name === 'gsSave') {
        GS[gi].n = (pn.querySelector('.gsn').value || '').trim() || GS[gi].n || '\uc774\ub984 \uc5c6\uc74c';
        GS[gi].t = glossRows(pn.querySelector('.gst').value).join('\n');
        glossSave(GC, GS); gOpen = -1; toast('\uc800\uc7a5\ud588\uc5b4\uc694');
      }
      else if (name === 'gsDel') {
        if (gDelAsk !== gi) gDelAsk = gi;
        else { var dn = GS[gi].n; GS.splice(gi, 1); glossSave(GC, GS); gOpen = -1; gDelAsk = -1; if (prefs.gsel >= GS.length) { prefs.gsel = 0; savePrefs(); } toast(dn + ' \uc138\ud2b8\ub97c \uc9c0\uc6e0\uc5b4\uc694'); }
      }
      else if (name === 'gsNew') { GS.push({ n: '\uc0c8 \uc138\ud2b8', on: 1, t: '' }); glossSave(GC, GS); gOpen = GS.length - 1; gDelAsk = -1; }
      openGloss(true);
      if (name === 'gsNew') { var ni2 = pn.querySelector('.gsn'); if (ni2) { ni2.focus(); ni2.select(); } }
      return;
    }
    if (name === 'glSet') {
      [].forEach.call(pn.querySelectorAll('[data-act=glSet]'), function (x) { x.classList.toggle('on', x === t); });
      var nn = pn.querySelector('.glnew'); if (nn) nn.hidden = t.dataset.v !== '-1';
      if (t.dataset.v === '-1' && nn) nn.focus();
      return;
    }
    if (name === 'srcOpen') { var sp = holdP; if (sp) openSrc(sp); return; }
    if (name === 'srcTok') {
      if (!srcSel) return; var ti = +t.dataset.i;
      if (srcSel.a < 0 || srcSel.a !== srcSel.b) { srcSel.a = srcSel.b = ti; } else srcSel.b = ti; // \ucc98\uc74c \ub204\ub978 \uacf3\uc774 \uc2dc\uc791, \ub450 \ubc88\uc9f8\uac00 \ub05d (\uc138 \ubc88\uc9f8\ub294 \uc0c8\ub85c \uc2dc\uc791)
      srcPaint(); return;
    }
    if (name === 'glAdd') {
      var gsv = (pn.querySelector('.glsrc') || {}).value || '', gkv = (pn.querySelector('.glko') || {}).value || '';
      gsv = gsv.trim(); gkv = gkv.trim();
      if (!gsv || !gkv) { toast(gsv ? '\uc5b4\ub5bb\uac8c \ubc88\uc5ed\ud560\uc9c0 \uc801\uc5b4 \uc8fc\uc138\uc694' : '\uc6d0\ubb38\uc5d0\uc11c \ub9d0\uc744 \uace8\ub77c \uc8fc\uc138\uc694'); return; }
      var selB = pn.querySelector('[data-act=glSet].on'), gsi = selB ? +selB.dataset.v : (glossSets(cfg() || {}).length ? 0 : -1);
      var gnn = ((pn.querySelector('.glnew') || {}).value || '').trim();
      var res = glossAdd(gsv, gkv, gsi, gnn);
      var rp = srcSel && srcSel.p;
      pn.innerHTML = '<div class="grab"></div><div class="hd"><h3>\ubc88\uc5ed \uc9c0\uce68\uc5d0 \ucd94\uac00\ud588\uc5b4\uc694</h3><button class="x" data-act="close" aria-label="\ub2eb\uae30">' + I.x + '</button></div>' +
        '<div class="quote">' + esc(gsv) + ' = ' + esc(gkv) + '</div><p class="hint">' + esc(res.name) + ' \uc138\ud2b8\uc5d0 \ub123\uc5c8\uc5b4\uc694' + (res.wasOff ? '. \uaebc\uc838 \uc788\ub358 \uc138\ud2b8\ub77c \ucf30\uc5b4\uc694' : '') + '. \ub2e4\uc74c \ubc88\uc5ed\ubd80\ud130 \uc774\ub300\ub85c \uc62e\uaca8\uc694. \ubcf4\uae30 \uba54\ub274\uc758 \uc6a9\uc5b4\uc9d1\uc5d0\uc11c \uace0\uce58\uac70\ub098 \ub04c \uc218 \uc788\uc5b4\uc694.</p>' +
        (rp ? '<button class="wide pri" data-act="srcRetr">' + I.redo + '\uc774 \ubb38\ub2e8 \uc9c0\uae08 \ub2e4\uc2dc \ubc88\uc5ed</button>' : '') + '<button class="wide" data-act="close">\ub2eb\uae30</button>';
      return;
    }
    if (name === 'srcRetr') { var rp2 = srcSel && srcSel.p; closeSheet(); if (rp2) retrParagraph(rp2); return; }
    if (name === 'paraDelAsk') { // \uc2e4\uc218 \ubc29\uc9c0: \ud55c \ubc88 \ub354 \ub20c\ub7ec\uc57c \uc9c0\uc6c0
      if (t.classList.contains('sure')) { var dp = holdP; holdP = null; closeSheet(); if (dp && delParagraph(dp)) toast('\ubb38\ub2e8\uc744 \uc9c0\uc6e0\uc5b4\uc694'); return; }
      t.classList.add('sure'); t.innerHTML = I.x + '\ud55c \ubc88 \ub354 \ub204\ub974\uba74 \uc9c0\uc6cc\uc694'; buzz(); return;
    }
    if (name === 'paraUndo') { var up = holdP, uit = itemOf(up); closeSheet(); if (up && up._hist && up._hist.length) { setPara(uit, up, up._hist.pop()); toast('\ub418\ub3cc\ub838\uc5b4\uc694'); } return; }
    if (name === 'paraCopy') {
      var txt = holdP ? holdP.textContent : ''; closeSheet();
      try { await navigator.clipboard.writeText(txt); toast('\ubcf5\uc0ac\ud588\uc5b4\uc694'); } catch (e) { toast('\ubcf5\uc0ac\ud558\uc9c0 \ubabb\ud588\uc5b4\uc694'); } return;
    }
    if (name === 'resume') { restartTranslate(t._item); toast('\uba48\ucd98 \ubd80\ubd84\ubd80\ud130 \ub2e4\uc2dc \ubc88\uc5ed\ud560\uac8c\uc694'); return; }
    if (name === 'retry') {
      var ri = t._item;
      if (ri.empty || /\ube44\uc5b4 \uc788\uc5b4\uc694/.test(ri.sec.textContent)) { act('refetch', t); return; }
      toast('\ub2e4\uc2dc \ubc88\uc5ed\ud560\uac8c\uc694'); restartTranslate(ri); return;
    }
    if (name === 'refetch') {
      var fi = t._item; toast('\ud398\uc774\uc9c0\ub97c \ub2e4\uc2dc \ubd88\ub7ec\uc624\ub294 \uc911');
      delete pending[fi.ch.url];
      var nf = await prefetch(fi.ch.url, null);
      if (nf.err) { toast(nf.err.message.slice(0, 50)); return; }
      show(nf, chapters.indexOf(fi) >= 0 ? fi : null); return;
    }
    if (name === 'skipNext') { // \ubcf8\ubb38 \uc5c6\ub294 \ud654\ub97c \uac74\ub108\ub6f0\uace0 \ub2e4\uc74c \ud654\ub85c
      var si = t._item; si.skipped = true; t.disabled = true;
      var sn = await appendNext(); if (sn) scrollToItem(sn); return;
    }
    if (name === 'openReal') { // \uc774 \ud0ed\uc5d0\uc11c \uc6d0\ubcf8 \ud398\uc774\uc9c0\ub97c \uc9c1\uc811 \uc5f4\uace0(\uc0ac\uc774\ud2b8 \uc2a4\ud06c\ub9bd\ud2b8\u00b7\uc778\uc99d \ud1b5\uacfc) \uac70\uae30\uc11c \ub2e4\uc2dc \ubc88\uc5ed
      location.href = String(t.dataset.u).split('#')[0] + '#nvtr' + Date.now(); return;
    }
    if (name === 'cfPass') { // \ubaa9\ucc28 \ud398\uc774\uc9c0\ub97c \uc0c8 \ud0ed\uc73c\ub85c \uc5f4\uc5b4 \uc0ac\ub78c\uc778\uc9c0 \ud655\uc778\uc744 \ud1b5\uacfc\ud558\uac8c \ud568. \ub3cc\uc544\uc624\uba74 \ubaa9\ucc28\ub97c \ub2e4\uc2dc \ubd88\ub7ec\uc634
      cfWait = true; var cw = window.open(String(t.dataset.u).split('#')[0], '_blank'); if (cw) { try { cw.opener = null; } catch (e) { } }
      return;
    }
    if (name === 'openSrc') { // \uc774 \ud654\uc758 \uc6d0\ubcf8 \ud398\uc774\uc9c0\ub97c \uc0c8 \ud0ed\uc5d0\uc11c \uadf8\ub300\ub85c (\uc77d\ub358 \ubc88\uc5ed \ud654\uba74\uc740 \uadf8\ub300\ub85c \ub460)
      var sw = window.open(String(t.dataset.u).split('#')[0], '_blank'); // 'noopener'\ub97c \uc8fc\uba74 \ud56d\uc0c1 null\uc774 \ub3cc\uc544\uc640 \ub9c9\ud798\uacfc \uad6c\ubd84\uc774 \uc548 \ub428
      if (sw) { try { sw.opener = null; } catch (e) { } } else location.href = String(t.dataset.u).split('#')[0]; // \uc0c8 \ud0ed\uc774 \ub9c9\ud788\uba74 \uc774 \ud0ed\uc5d0\uc11c
      return;
    }
    if (name === 'openPlain') { // \ubc88\uc5ed \ud654\uba74 \uc5c6\uc774 \uc6d0\ubcf8 \ud398\uc774\uc9c0 \uadf8\ub300\ub85c (\uac70\uae30 \uc788\ub294 \ub2e4\uc74c \ud654 \ubc84\ud2bc\uc744 \ub204\ub978 \ub4a4 '\ubc88\uc5ed'\uc73c\ub85c \ub2e4\uc2dc \ub4e4\uc5b4\uc624\uba74 \ub428)
      location.href = String(t.dataset.u).split('#')[0]; return;
    }
    if (name === 'search') { openSearch(); return; }
    if (name === 'sres') { openChapter(t.dataset.u, 'search', +t.dataset.i); return; }
    if (name === 'card') { var cp = holdP; if (cp) openCard(cp); return; }
    if (name === 'cardD') { prefs.cardD = t.dataset.v; savePrefs(); drawCard(); return; }
    if (name === 'cardAdd') { if (card) { if (+t.dataset.d < 0) card.a = Math.max(0, card.a - 1); else card.b = Math.min(card.ps.length - 1, card.b + 1); drawCard(); } return; }
    if (name === 'cardOne') { if (card) { var ci0 = card.ps.indexOf(holdP); card.a = card.b = ci0 < 0 ? card.a : ci0; drawCard(); } return; }
    if (name === 'cardSave' || name === 'cardShare') { if (card) saveCard(name === 'cardShare'); return; }
    if (name === 'subFind') { t.disabled = true; findSubtitles(); return; }
    if (name === 'fixNames') { fixNames(t._item, t); return; }
    if (name === 'namesOpen') { openNames(t.dataset.id); return; }
    if (name === 'namesBack') { openWork(t.dataset.id); return; }
    if (name === 'namesSave') {
      var nta = pn.querySelector('.namesin'), L5 = libAll(), wn = L5[t.dataset.id]; if (!wn) return;
      var nm = {}; String(nta.value).split(/\n/).forEach(function (l) { var m = l.split(/[=\uff1d]/); if (m.length === 2 && m[0].trim() && m[1].trim()) nm[m[0].trim()] = m[1].trim(); });
      wn.names = nm; gset('lib', L5); toast('\uc778\ubb3c \uc774\ub984 ' + Object.keys(nm).length + '\uac1c\ub97c \uc800\uc7a5\ud588\uc5b4\uc694'); openWork(t.dataset.id); return;
    }
    if (name === 'retrans') {
      var rit = t._item || chapters[curIndex()];
      if (!rit) return;
      if (!rit.done && !rit.failed) { closeSheet(); restartTranslate(rit); toast('\uba48\ucd98 \ubd80\ubd84\ubd80\ud130 \ub2e4\uc2dc \ubc88\uc5ed\ud560\uac8c\uc694'); return; }
      closeSheet(); cacheDel(rit.ch.url); delete pending[rit.ch.url];
      var ridx = chapters.indexOf(rit);
      rit.ch.retrans = (rit.ch.retrans || 0) + 1;
      // \uc6d0\ubcf8\uc744 \ub2e4\uc2dc \uc77d\uc5b4 \uc634: \uc608\uc804\uc5d0 \uc77d\uc740 \ub0b4\uc6a9\uc5d4 '\ub2e4\uc74c \ud398\uc774\uc9c0' \uc815\ubcf4\uac00 \uc5c6\uc744 \uc218 \uc788\uc74c (\ubabb \uc77d\uc73c\uba74 \uc788\ub358 \uac78\ub85c)
      var fresh = await prefetch(rit.ch.url, 0); if (fresh && !fresh.err && fresh.lines && fresh.lines.length) { fresh.retrans = rit.ch.retrans; rit.ch = fresh; }
      if (chapters.indexOf(rit) < 0) return;
      show(rit.ch, rit);
      if (chapters[ridx]) scrollToItem(chapters[ridx]);
      toast('\uc774 \ud654\ub97c \ub2e4\uc2dc \ubc88\uc5ed\ud558\uace0 \uc788\uc5b4\uc694');
      return;
    }
    if (name === 'pick') { openPicker(t.dataset.k, t.dataset.last ? lastItem() : (chapters[curIndex()] || lastItem())); return; }
    if (name === 'pickLink') {
      var k = t.dataset.k, c = pickItem.ch.links[+t.dataset.i];
      learn(k, c.t, pickItem.ch.url); pickItem.ch[k] = c.u; closeSheet();
      if (k === 'next') { pickItem.isLast = false; pickItem.forceNext = true; pickItem.nextP = null; pickItem.nextErr = null; toast('\uae30\uc5b5\ud588\uc5b4\uc694. \ub2e4\uc74c \ud654\ub97c \ubd88\ub7ec\uc62c\uac8c\uc694'); var nx2 = await appendNext(); if (nx2) scrollToItem(nx2); }
      else if (k === 'toc') { var Ltoc = libAll(); if (Ltoc[pickItem.ch.id]) { Ltoc[pickItem.ch.id].toc = c.u; gset('lib', Ltoc); } toast('\uae30\uc5b5\ud588\uc5b4\uc694'); renderToc(); }
      else { toast('\uae30\uc5b5\ud588\uc5b4\uc694. \uc774\uc804 \ud654\ub97c \ubd88\ub7ec\uc62c\uac8c\uc694'); act('prev', t); }
      return;
    }
    if (name === 'pickUrl') {
      var inp = pn.querySelector('.url'), uu = (inp && inp.value || '').trim(), kk = t.dataset.k;
      try { uu = new URL(uu, pickItem.ch.url).href; } catch (e) { uu = ''; }
      if (!/^https?:/.test(uu)) { toast('\uc8fc\uc18c\ub97c \ud655\uc778\ud574 \uc8fc\uc138\uc694'); return; }
      pickItem.ch[kk] = uu; pickItem.ch.guessed = 0; closeSheet();
      if (kk === 'next') { recordPattern(pickItem.ch.url, uu); pickItem.isLast = false; pickItem.forceNext = true; pickItem.nextP = null; pickItem.nextErr = null; var n2 = await appendNext(); if (n2) scrollToItem(n2); }
      else if (kk === 'toc') { var L4 = libAll(); if (L4[pickItem.ch.id]) { L4[pickItem.ch.id].toc = uu; gset('lib', L4); } renderToc(); }
      else act('prev', t);
      return;
    }
    if (name === 'nextRetry') {
      var LR = lastItem(); LR.nextP = null;
      if (LR.isLast) { // \uc9c0\uae08 \ud654 \ud398\uc774\uc9c0\ub97c \ub2e4\uc2dc \uc77d\uc5b4 \uc0c8\ub85c \uc0dd\uae34 \ub2e4\uc74c \ud654 \ub9c1\ud06c\uac00 \uc788\ub294\uc9c0 \ud655\uc778
        LR.isLast = false; toast('\uc0c8 \ud654\uac00 \uc788\ub294\uc9c0 \ud655\uc778\ud558\ub294 \uc911');
        try { var c2 = chapterFull(await getDoc(LR.ch.url), LR.ch.url); if (c2.next) LR.ch.next = c2.next; } catch (e) { }
      }
      appendNext(); return;
    }
    if (name === 'next') {
      setUI(false);
      var i = curIndex();
      if (chapters[i + 1]) { scrollToItem(chapters[i + 1]); return; }
      var Lt = lastItem();
      if (!Lt.done && !Lt.skipped) { toast(Lt.failed ? '\uc774\ubc88 \ud654 \ubc88\uc5ed\uc774 \uc2e4\ud328\ud588\uc5b4\uc694. \ub2e4\uc2dc \uc2dc\ub3c4\ub97c \ub20c\ub7ec \uc8fc\uc138\uc694' : '\uc774\ubc88 \ud654\ub97c \uc544\uc9c1 \ubc88\uc5ed\ud558\uace0 \uc788\uc5b4\uc694'); return; }
      if ((Lt.isLast || !Lt.ch.next) && !Lt._tocTried) { toast('\ubaa9\ucc28\uc5d0\uc11c \ub2e4\uc74c \ud654\ub97c \ucc3e\ub294 \uc911'); var n0 = await appendNext(); if (n0) { scrollToItem(n0); return; } }
      if (Lt.isLast) { toast('\ub9c8\uc9c0\ub9c9 \ud654\uae4c\uc9c0 \uc77d\uc5c8\uc5b4\uc694'); return; }
      if (!Lt.ch.next) { openPicker('next', Lt); return; }
      var n = await appendNext();
      if (n) scrollToItem(n);
      return;
    }
    if (name === 'prev') {
      setUI(false);
      var j = curIndex();
      if (chapters[j - 1]) { scrollToItem(chapters[j - 1]); return; }
      var C0 = chapters[j];
      if (!C0) return;
      if (!C0.ch.prev) { openPicker('prev', C0); return; }
      openChapter(C0.ch.prev, 'prev'); return;
    }
  }

  // ===================== \ud0ed \u00b7 \uae38\uac8c \ub204\ub974\uae30 \ucc98\ub9ac =====================
  // \uc0ac\uc774\ud2b8 \uc2a4\ud06c\ub9bd\ud2b8\uac00 \ud074\ub9ad\uc744 \uac00\ub85c\ucc44\ub3c4 \ub3d9\uc791\ud558\ub3c4\ub85d window \ub2e8\uacc4\uc5d0\uc11c \uc9c1\uc811 \ubc1b\uc74c
  function inUI(e) { var p = e.composedPath ? e.composedPath() : []; return p.indexOf(host) >= 0; }
  function pathOf(e) { var p = e.composedPath(), out = []; for (var i = 0; i < p.length; i++) { if (p[i] === host) break; out.push(p[i]); } return out; }
  function actTarget(e) { var p = pathOf(e); for (var i = 0; i < p.length; i++) if (p[i].dataset && p[i].dataset.act) return p[i]; return null; }
  function paraOf(e) {
    var p = pathOf(e);
    for (var i = 0; i < p.length; i++) {
      if (p[i].tagName === 'P' && p[i].parentNode && p[i].parentNode.classList && p[i].parentNode.classList.contains('grp')) return p[i];
      if (p[i].classList && p[i].classList.contains('grp')) { // \ubb38\ub2e8 \uc0ac\uc774 \uc5ec\ubc31\uc744 \ub20c\ub800\uc744 \ub54c: \uac00\uc7a5 \uac00\uae4c\uc6b4 \ubb38\ub2e8
        var best = null, bd = 1e9;
        [].forEach.call(p[i].children, function (c) { var r = c.getBoundingClientRect(), d = e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0; if (d < bd) { bd = d; best = c; } });
        return bd < 40 ? best : null;
      }
    }
    return null;
  }
  function onInput(e) { return pathOf(e).some(function (n) { return n.tagName === 'INPUT' || n.tagName === 'TEXTAREA'; }); }
  var down = null, lastPtr = 0, lpT = null, lpFired = false;
  // \uc790\ud310\uc774 \uc62c\ub77c\uc624\uba74 \uc544\ub798 \uc2dc\ud2b8\ub97c \uc790\ud310 \uc704\ub85c \uc62c\ub9bc (\ud30c\uc774\uc5b4\ud3ed\uc2a4\ub294 \uc790\ud310\uc774 \ud654\uba74\uc744 \ub36e\uae30\ub9cc \ud558\uace0 \ud654\uba74 \ud06c\uae30\ub97c \uc548 \uc904\uc5ec\uc11c)
  function fitKb() {
    var vv = window.visualViewport; if (!vv || !pn) return;
    var kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    if (kb > 60) { pn.style.bottom = kb + 'px'; pn.style.maxHeight = Math.max(200, vv.height - 16) + 'px'; pn.style.paddingBottom = '16px'; }
    else { pn.style.bottom = ''; pn.style.maxHeight = ''; pn.style.paddingBottom = ''; }
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fitKb); window.visualViewport.addEventListener('scroll', fitKb); }
  root.addEventListener('focusin', function (e) {
    var tg = e.composedPath && e.composedPath()[0];
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA') && pn.contains(tg)) [150, 400, 800].forEach(function (ms) { setTimeout(function () { fitKb(); try { tg.scrollIntoView({ block: 'nearest' }); } catch (x) { } }, ms); });
  }, true);
  root.addEventListener('focusout', function () { setTimeout(fitKb, 300); }, true);
  root.addEventListener('keydown', function (e) { // \ud0dc\uadf8 \uc785\ub825: \uc5d4\ud130\ub85c \ucd94\uac00
    var tg = e.composedPath && e.composedPath()[0];
    if (e.key === 'Enter' && tg && tg.classList && tg.classList.contains('tagin') && workId0) { e.preventDefault(); addTag(workId0, tg); }
    if (e.key === 'Enter' && tg && tg.classList && tg.classList.contains('namein') && workId0) { e.preventDefault(); tg._done = 1; renameWork(workId0, tg); }
    if (e.key === 'Escape' && tg && tg.classList && tg.classList.contains('namein') && workId0) { e.preventDefault(); tg._done = 1; openWork(workId0); }
  }, true);
  // ---- \uc804\uccb4\ud654\uba74: \uc8fc\uc18c\ucc3d\uacfc \uc704\ucabd \uc0c1\ud0dc \ub9c9\ub300\uae4c\uc9c0 \uc228\uae40 (Fullscreen API). \ubc88\uc5ed \ud654\uba74\uc740 <html> \uc548\uc758 \uace0\uc815 \ub808\uc774\uc5b4\ub77c \uc804\uccb4\ud654\uba74\uc5d0\uc11c\ub3c4 \uadf8\ub300\ub85c \ubcf4\uc784 ----
  function fsOn() { return !!(document.fullscreenElement || document.mozFullScreenElement); }
  function fsFail(e) { console.error('[novel-tr] \uc804\uccb4\ud654\uba74 \uc804\ud658 \uc2e4\ud328:', e); toast('\uc804\uccb4\ud654\uba74\uc744 \ubc14\uafb8\uc9c0 \ubabb\ud588\uc5b4\uc694'); }
  function toggleFs() {
    var de = document.documentElement, r;
    try {
      if (fsOn()) r = (document.exitFullscreen || document.mozCancelFullScreen).call(document);
      else r = (de.requestFullscreen || de.mozRequestFullScreen).call(de, { navigationUI: 'hide' });
      if (r && r.catch) r.catch(fsFail);
    } catch (e) { fsFail(e); }
  }
  function fsSync() { // \ubc84\ud2bc \ubaa8\uc591\uc744 \uc9c0\uae08 \uc0c1\ud0dc\ub300\ub85c (\ub4a4\ub85c \uac00\uae30 \ub4f1\uc73c\ub85c \ud480\ub838\uc744 \ub54c\ub3c4)
    var b = root.querySelector('.fsb'); if (!b) return;
    var on = fsOn(); b.innerHTML = (on ? I.fullx + '\uae30\ubcf8 \ud654\uba74' : I.full + '\uc804\uccb4\ud654\uba74'); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  document.addEventListener('fullscreenchange', fsSync); document.addEventListener('mozfullscreenchange', fsSync);
  if (!(document.documentElement.requestFullscreen || document.documentElement.mozRequestFullScreen)) { var fb0 = root.querySelector('.fsb'); if (fb0) fb0.disabled = true; }
  function unpress() { [].forEach.call(root.querySelectorAll('.press'), function (n) { n.classList.remove('press'); }); }
  function fire(e) {
    var t = actTarget(e);
    if (t) { act(t.dataset.act, t); return; }
    if (onInput(e) || app.classList.contains('sheet') || app.classList.contains('page')) return;
    if (tts.on) { var tp = paraOf(e); if (tp && tp.classList.contains('tr')) { ttsFrom(tp); return; } } // \ub4e3\ub294 \uc911: \ud0ed\ud55c \ubb38\ub2e8\ubd80\ud130 \ub2e4\uc2dc \uc77d\uae30
    var sel = String(window.getSelection ? getSelection() : '');
    if (!sel) setUI(!app.classList.contains('ui'));
  }
  // \uc544\ub798 \ucc3d \uc190\uc7a1\uc774(\ub610\ub294 \uc81c\ubaa9 \uc904)\ub97c \ub04c\uc5b4\uc11c: \uc544\ub798\ub85c \ub0b4\ub9ac\uba74 \ub2eb\uae30, \uc704\ub85c \uc62c\ub9ac\uba74 \ud06c\uac8c
  var sdrag = null;
  function sheetGrab(e) {
    if (!app.classList.contains('sheet')) return false;
    var ps = pathOf(e), hit = false;
    for (var i = 0; i < ps.length; i++) {
      var n = ps[i]; if (n === pn) break;
      if (n.tagName === 'BUTTON' || n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') return false;
      if (n.classList && (n.classList.contains('grab') || n.classList.contains('hd'))) hit = n.classList.contains('grab') ? 'grab' : hit || 'hd';
    }
    return ps.indexOf(pn) >= 0 ? hit : false;
  }
  window.addEventListener('pointerdown', function (e) {
    if (!inUI(e)) return;
    if (sheetGrab(e)) { e.stopImmediatePropagation(); sdrag = { y: e.clientY, t: Date.now(), h: pn.offsetHeight, dy: 0, grab: sheetGrab(e) === 'grab' }; if (e.cancelable) e.preventDefault(); pn.classList.add('drag'); try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (x) { } return; }
    e.stopImmediatePropagation();
    down = { x: e.clientX, y: e.clientY, t: Date.now() }; lpFired = false; clearTimeout(lpT);
    var p = paraOf(e), wk = pageMode === 'lib' && app.classList.contains('page') && !app.classList.contains('sheet') ? pathOf(e).filter(function (n) { return n.classList && (n.classList.contains('tile') || n.classList.contains('cont')) && n.dataset.id; })[0] : null;
    var swb = app.classList.contains('sheet') ? pathOf(e).filter(function (n) { return n.classList && n.classList.contains('tsw'); })[0] : null;
    if (swb) { lpT = setTimeout(function () { lpFired = true; buzz(); var k = swb.dataset.v, P = prefs.pins || (prefs.pins = []), at = P.indexOf(k); if (at >= 0) P.splice(at, 1); else P.unshift(k); savePrefs(); syncThemeRow(); toast(at >= 0 ? THEMES[k].n + ' \uace0\uc815\uc744 \ud480\uc5c8\uc5b4\uc694' : THEMES[k].n + '\uc744(\ub97c) \ub9e8 \uc55e\uc5d0 \uace0\uc815\ud588\uc5b4\uc694'); }, 480); }
    else if (wk) { wk.classList.add('press'); lpT = setTimeout(function () { lpFired = true; wk.classList.remove('press'); buzz(); openWork(wk.dataset.id); }, 480); }
    else if (p && !app.classList.contains('sheet')) lpT = setTimeout(function () { lpFired = true; buzz(); openPara(p); }, 480);
  }, true);
  window.addEventListener('pointermove', function (e) {
    if (sdrag) {
      e.stopImmediatePropagation(); var dy = e.clientY - sdrag.y; sdrag.dy = dy;
      if (dy >= 0) { pn.style.transform = 'translateY(' + dy + 'px)'; pn.style.maxHeight = ''; }
      else { pn.style.transform = ''; pn.style.maxHeight = Math.min(viewH() - 12, sdrag.h - dy) + 'px'; }
      return;
    }
    if (!down || !inUI(e)) return;
    if (Math.abs(e.clientX - down.x) > 10 || Math.abs(e.clientY - down.y) > 10) { clearTimeout(lpT); unpress(); }
  }, true);
  function viewH() { var vv = window.visualViewport; return Math.round(vv ? vv.height : window.innerHeight); } // \uc8fc\uc18c\ucc3d\u00b7\uc790\ud310\uc744 \ube80 \uc2e4\uc81c\ub85c \ubcf4\uc774\ub294 \ub192\uc774
  function endDrag(cancel) {
    var d = sdrag; sdrag = null; if (!d) return;
    pn.classList.remove('drag'); pn.style.transform = ''; pn.style.maxHeight = '';
    var v = d.dy / Math.max(1, Date.now() - d.t); lastPtr = Date.now();
    if (cancel) return;
    if (d.dy > 110 || (d.dy > 30 && v > 0.5)) { if (pn.classList.contains('full') && d.dy < 260 && v < 0.9) pn.classList.remove('full'); else closeSheet(); }
    else if (d.dy < -40) pn.classList.add('full');
    else if (Math.abs(d.dy) < 6 && d.grab) pn.classList.toggle('full'); // \uc190\uc7a1\uc774\ub97c \ud1a1 \uce58\uba74 \ud06c\uac8c/\uc6d0\ub798\ub300\ub85c
  }
  window.addEventListener('pointerup', function (e) {
    if (sdrag) { e.stopImmediatePropagation(); endDrag(); return; }
    if (!inUI(e)) return;
    e.stopImmediatePropagation(); clearTimeout(lpT); unpress();
    if (lpFired) { lpFired = false; down = null; lastPtr = Date.now(); return; }
    if (!down || Math.abs(e.clientX - down.x) > 12 || Math.abs(e.clientY - down.y) > 12 || Date.now() - down.t > 800) { down = null; return; }
    down = null; lastPtr = Date.now(); fire(e);
  }, true);
  window.addEventListener('pointercancel', function (e) { if (sdrag) { endDrag(); return; } if (inUI(e)) { clearTimeout(lpT); down = null; e.stopImmediatePropagation(); } }, true);
  ['click', 'touchend'].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (!inUI(e)) return;
      e.stopImmediatePropagation();
      var t0 = e.composedPath && e.composedPath()[0]; if (type === 'click' && t0 && t0.download) return; // \ud30c\uc77c \uc800\uc7a5 \ub9c1\ud06c
      if (type === 'click') { if (!onInput(e)) e.preventDefault(); if (Date.now() - lastPtr > 700) fire(e); }
    }, true);
  });
  ['touchstart', 'mousedown', 'mouseup'].forEach(function (type) {
    window.addEventListener(type, function (e) { if (inUI(e)) e.stopImmediatePropagation(); }, true);
  });
  window.addEventListener('contextmenu', function (e) { if (inUI(e)) { e.stopImmediatePropagation(); if (!onInput(e)) e.preventDefault(); } }, true); // \uc785\ub825\uce78\uc740 \uae38\uac8c \ub20c\ub7ec \uc120\ud0dd, \ubcf5\uc0ac, \ubd99\uc5ec\ub123\uae30\uac00 \ub418\uac8c

  // \uad11\uace0 \uc2a4\ud06c\ub9bd\ud2b8\uac00 \uc0c8\ub85c \ub07c\uc6cc \ub123\ub294 \uc694\uc18c \uc81c\uac70
  function sweep(n) {
    if (n.nodeType === 1 && n !== host && !n.__nvKeep && !/^(HEAD|BODY|META|TITLE|LINK)$/.test(n.tagName)) n.remove();
  }
  [].slice.call(document.body.children).forEach(sweep);
  [].slice.call(document.documentElement.children).forEach(sweep);
  var mo = new MutationObserver(function (ms) { ms.forEach(function (m) { [].slice.call(m.addedNodes).forEach(sweep); }); });
  mo.observe(document.body, { childList: true });
  mo.observe(document.documentElement, { childList: true });

  // \uc124\uc815 \ud398\uc774\uc9c0\uc5d0\uc11c \ub3cc\uc544\uc624\uba74 \ubc14\ub85c \ubc18\uc601
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (syncPrefs()) { applyPrefs(); if (!prefs.pre) stopPre(); else kickPre(); }
    if (cfWait) { cfWait = false; tocFail = {}; if (pageMode === 'toc') renderToc(); } // \uc0ac\uc774\ud2b8\uc5d0\uc11c \uc0ac\ub78c\uc778\uc9c0 \ud655\uc778\uc744 \ud1b5\uacfc\ud558\uace0 \ub3cc\uc544\uc634
    chapters.forEach(function (it) {
      if (it.failed && /\uc124\uc815|API 40[13]/.test(it.sec.textContent) && orReady(cfg())) { delete pending[it.ch.url]; show(it.ch, it); }
      // \ud654\uba74\uc774 \uaebc\uc84c\ub2e4 \ucf1c\uc9c4 \uacbd\uc6b0: 2\ubd84 \ub118\uac8c \uc9c4\ud589\uc774 \uc5c6\ub358 \ubc88\uc5ed\uc740 \ubc14\ub85c \uc774\uc5b4\uc11c \ub2e4\uc2dc \uc2dc\ub3c4
      else if (!it.done && !it.failed && it.P && Date.now() - Math.max(it.P.lastProg || 0, it.P.t0 || 0) > 120000) restartTranslate(it);
    });
  });
  applyPrefs();
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if ((prefs.mode || 'a') === 'a') applyPrefs(); }); } catch (e) { }
  if (first) show(first).then(function (it) { if (it && it.done) setTimeout(function () { restorePos(it); }, 50); else posReady = true; });
  else { posReady = true; document.title = '\uc11c\uc7ac'; renderLib(); if (LIB_MSG) toast(LIB_MSG); } // \ubc88\uc5ed\ud560 \ud398\uc774\uc9c0 \uc5c6\uc774: \uc11c\uc7ac\uc5d0\uc11c \ubc88\uc5ed\ud574 \ub454 \uae00 \uace0\ub974\uae30
  setTimeout(function () { try { packOld(); } catch (e) { } }, 8000);
  libAll(); if (gget('libRestore', 0)) setTimeout(function () { restoreLib(false); }, 3000);
  if (!gget('hintUI', 0)) { gset('hintUI', 1); setTimeout(function () { toast('\ud654\uba74\uc744 \ud0ed\ud558\uba74 \uba54\ub274\uac00, \ubb38\ub2e8\uc744 \uae38\uac8c \ub204\ub974\uba74 \ub2e4\uc2dc \ubc88\uc5ed\uc774 \ub098\uc640\uc694'); }, 1200); }

  // ===== \uc6d0\ubcf8 \ud398\uc774\uc9c0: \ub5a0 \uc788\ub294 '\ubc88\uc5ed' \ubc84\ud2bc =====
  // \uc0ac\uc774\ud2b8\ubcc4 \ubc84\ud2bc \ud45c\uc2dc: 'on'(\ud56d\uc0c1) \u00b7 'off'(\uc228\uae40) \u00b7 \uc5c6\uc74c(\uc790\ub3d9 \uac10\uc9c0)
  function siteKey() { return location.hostname.replace(/^www\./, ''); }
  function siteMode() { return (gget('sites', {}) || {})[siteKey()]; }
  function setSiteMode(m) { var S = gget('sites', {}) || {}; if (m) S[siteKey()] = m; else delete S[siteKey()]; gset('sites', S); }
  function hanCount(t) { var m = t.match(/[\u3400-\u9fff]/g); return m ? m.length : 0; }
  // \uc601\uc5b4 \ud398\uc774\uc9c0\ub294 \uae30\uc0ac\u00b7\ube14\ub85c\uadf8\uc640 \uad6c\ubcc4\ud558\ub824\uace0 '\ud654' \ud45c\uc2dc(\uc8fc\uc18c\ub098 \uc81c\ubaa9\uc758 chapter, ch.12, episode)\uac00 \uc788\uc744 \ub54c\ub9cc
  function looksLikeEnNovel(all) {
    if (latLen(all.slice(0, 60000)) < 2000) return null;
    var cue = /chapter|chap[-_.]?\d|\/ch[-_]?\d|episode|\/c\d+\b/i.test(location.pathname) ||
      /\b(chapter|ch\.?\s*\d|episode)\b/i.test((document.title || '') + ' ' + ((document.querySelector('h1,h2') || {}).textContent || ''));
    if (!cue) return null;
    var body = null; try { body = findBody(document); } catch (e) { }
    if (!body) return null;
    var t = body.textContent, la = latLen(t);
    return la >= 1500 && la / Math.max(1, t.replace(/\s/g, '').length) > 0.6 ? body : null;
  }
  function looksLikeNovel() {
    var all = (document.body && document.body.textContent || '').slice(0, 300000);
    if (hanCount(all) < 400) return looksLikeEnNovel(all); // \uc911\uad6d\uc5b4\uac00 \uac70\uc758 \uc5c6\uc73c\uba74 \uc601\uc5b4 \uc18c\uc124\uc778\uc9c0\ub9cc \ubd04
    var body = null; try { body = findBody(document); } catch (e) { }
    if (!body) return null;
    var t = body.textContent, hn = hanCount(t);
    return hn >= 250 && hn / Math.max(1, t.replace(/\s/g, '').length) > 0.3 ? body : null;
  }
  function openReader() { gset('launch', { h: location.hostname, t: Date.now() }); window.open(location.href.split('#')[0] + '#nvtr' + Date.now(), READER); }
  function openLibrary() { gset('launch', { h: location.hostname, t: Date.now(), lib: 1 }); window.open(location.href.split('#')[0] + '#nvtrlib', READER); } // \ubc88\uc5ed \ubc84\ud2bc\uc744 \uafb9 \ub204\ub974\uba74: \uc774 \ud398\uc774\uc9c0\ub294 \ub450\uace0 \uc11c\uc7ac\ub9cc
  function addMenus(shown, show) {
    if (typeof GM_registerMenuCommand !== 'function') return;
    try {
      GM_registerMenuCommand('\uc774 \ud398\uc774\uc9c0 \ubc88\uc5ed\ud558\uae30', openReader);
      GM_registerMenuCommand('\uc11c\uc7ac \uc5f4\uae30', openLibrary);
      var m = siteMode();
      if (m !== 'on') GM_registerMenuCommand('\uc774 \uc0ac\uc774\ud2b8\uc5d0\uc11c \ubc88\uc5ed \ubc84\ud2bc \ud56d\uc0c1 \ubcf4\uc774\uae30', function () { setSiteMode('on'); show(true); });
      if (m !== 'off') GM_registerMenuCommand('\uc774 \uc0ac\uc774\ud2b8\uc5d0\uc11c \ubc88\uc5ed \ubc84\ud2bc \uc228\uae30\uae30', function () { setSiteMode('off'); show(false); });
      if (m) GM_registerMenuCommand('\uc774 \uc0ac\uc774\ud2b8 \ubc84\ud2bc \ud45c\uc2dc\ub97c \uc790\ub3d9 \uac10\uc9c0\ub85c', function () { setSiteMode(null); location.reload(); });
    } catch (e) { }
  }
  function addLauncher() {
    var mode = siteMode(), h = null;
    function show(on) {
      if (!on) { if (h) h.remove(); h = null; return; }
      if (!h) h = makeLauncher();
    }
    addMenus(false, show);
    if (mode === 'off') return;
    if (mode === 'on') { show(true); return; }
    // \uc790\ub3d9 \uac10\uc9c0: \ub2a6\uac8c \uadf8\ub824\uc9c0\ub294 \uc0ac\uc774\ud2b8\ub3c4 \uc788\uc5b4\uc11c \uba87 \ubc88 \ub2e4\uc2dc \ud655\uc778
    var done = false, t0 = Date.now(), pend = null;
    function hanNow() { var b = document.body; return b ? hanCount((document.title || '') + (b.innerText || b.textContent || '').slice(0, 4000)) : 0; }
    function check() { pend = null; if (done) return; if (looksLikeNovel()) { done = true; mo3.disconnect(); show(true); } }
    var mo3 = new MutationObserver(function () {
      if (done || pend) return;
      if (Date.now() - t0 > 15000) { mo3.disconnect(); return; }
      pend = setTimeout(check, 600);
    });
    if (document.body) mo3.observe(document.body, { childList: true, subtree: true, characterData: true });
    check(); setTimeout(check, 2000); setTimeout(check, 6000); setTimeout(function () { mo3.disconnect(); }, 15500);
    // \uae00\uc740 \ub2e4 \ub5b4\ub294\ub370 \ud55c\uc790\uac00 \uac70\uc758 \uc5c6\ub294 \ud398\uc774\uc9c0(\ud55c\uad6d\uc5b4\u00b7\uc601\uc5b4 \uc0ac\uc774\ud2b8 \ub4f1)\ub294 3\ucd08 \ub4a4 \uac10\uc2dc\ub97c \uba48\ucda4
    setTimeout(function () { var b = document.body; if (!done && b && (b.innerText || '').length > 500 && hanNow() < 20 && !/chapter|chap[-_.]?\d|\/ch[-_]?\d|episode/i.test(location.pathname + ' ' + document.title)) { done = true; mo3.disconnect(); } }, 3000);
  }
  function makeLauncher() {
    // '\ubc88\uc5ed' \uc54c\uc57d \ubc84\ud2bc: \uc5b4\ub290 \uc0ac\uc774\ud2b8 \uc0c9\uc5d0\ub3c4 \ubb3b\ud788\uc9c0 \uc54a\uac8c \uc9d9\uc740 \uc720\ub9ac\uc0c9, \ub04c\uc5b4\uc11c \uc62e\uae30\uba74 \uac00\uae4c\uc6b4 \ucabd \uac00\uc7a5\uc790\ub9ac\uc5d0 \ubd99\uace0 \uc704\uce58\ub97c \uae30\uc5b5
    var h = document.createElement('div'), pos = gget('lpos', null) || { s: 'r', y: 0.72 };
    function place() {
      var vh = window.innerHeight, y = Math.max(70, Math.min(vh - 120, pos.y * vh));
      h.style.cssText = 'position:fixed;top:' + y + 'px;' + (pos.s === 'l' ? 'left' : 'right') + ':12px;z-index:2147483646;transition:opacity .25s,transform .25s';
    }
    place();
    var r = h.attachShadow({ mode: 'closed' });
    r.innerHTML = '<style>button{all:initial;box-sizing:border-box;display:flex;align-items:center;gap:7px;height:44px;padding:0 17px 0 14px;border-radius:999px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;' +
      'background:rgba(30,31,36,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.1);' +
      'box-shadow:0 6px 18px rgba(0,0,0,.22),0 1px 3px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.06);transition:transform .15s;' +
      'font:600 14.5px/1 -apple-system,"Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif;letter-spacing:-.01em;color:#f4f4f5}' +
      'button{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}button:active{transform:scale(.94)}svg{width:18px;height:18px;fill:none;stroke:#a9c4ff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}</style>' +
      '<button aria-label="\ubc88\uc5ed"><svg viewBox="0 0 24 24"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>\ubc88\uc5ed</button>';
    var b = r.querySelector('button'), down = null, drag = false, lpT = 0, lpDone = false;
    function go() { openReader(); }
    b.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY, t: h.getBoundingClientRect().top }; drag = false; lpDone = false;
      try { b.setPointerCapture(e.pointerId); } catch (x) { } e.stopPropagation();
      clearTimeout(lpT); lpT = setTimeout(function () { // \uafb9 \ub204\ub984(0.6\ucd08, \ub04c\uc9c0 \uc54a\uc74c): \uc11c\uc7ac
        if (!down || drag) return;
        lpDone = true; try { navigator.vibrate && navigator.vibrate(15); } catch (x) { }
        openLibrary();
      }, 600);
    }, true);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); e.stopPropagation(); }, true);
    b.addEventListener('pointermove', function (e) {
      if (!down) return;
      if (!drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { drag = true; clearTimeout(lpT); }
      if (drag) { h.style.transition = 'none'; h.style.top = Math.max(10, Math.min(window.innerHeight - 54, down.t + e.clientY - down.y)) + 'px'; h.style.left = (e.clientX - h.offsetWidth / 2) + 'px'; h.style.right = 'auto'; }
    }, true);
    b.addEventListener('pointerup', function (e) {
      e.stopPropagation(); e.preventDefault();
      clearTimeout(lpT);
      if (down && drag) { pos = { s: e.clientX < window.innerWidth / 2 ? 'l' : 'r', y: h.getBoundingClientRect().top / window.innerHeight }; gset('lpos', pos); place(); }
      else if (down && !lpDone) go();
      down = null; drag = false;
    }, true);
    b.addEventListener('pointercancel', function () { clearTimeout(lpT); if (drag) place(); down = null; drag = false; }, true);
    b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); }, true);
    // \uc77d\ub290\ub77c \uc544\ub798\ub85c \uc2a4\ud06c\ub864\ud558\ub294 \ub3d9\uc548\uc740 \uc605\uac8c, \uba48\ucd94\uac70\ub098 \uc704\ub85c \uc62c\ub9ac\uba74 \ub2e4\uc2dc \ub610\ub837\ud558\uac8c
    var lastY = window.scrollY, idle = 0;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y > lastY + 4) { h.style.opacity = '.35'; h.style.transform = 'scale(.9)'; } else if (y < lastY - 4) { h.style.opacity = ''; h.style.transform = ''; }
      lastY = y; clearTimeout(idle); idle = setTimeout(function () { h.style.opacity = ''; h.style.transform = ''; }, 1200);
    }, { passive: true });
    window.addEventListener('resize', function () { if (!drag) place(); });
    (document.body || document.documentElement).appendChild(h);
    // \uad11\uace0 \uc2a4\ud06c\ub9bd\ud2b8\uac00 \ubc84\ud2bc\uc744 \uc9c0\uc6b0\uba74 \ub2e4\uc2dc \ubd99\uc784
    // (\ud398\uc774\uc9c0 \uc804\uccb4\uac00 \uc544\ub2c8\ub77c html\uacfc body\uc758 \ubc14\ub85c \uc544\ub798\ub9cc \uc9c0\ucf1c\ubd04: \uad11\uace0\uac00 \ub9ce\uc740 \uc0ac\uc774\ud2b8\uc5d0\uc11c\ub3c4 \uac00\ubccd\uac8c)
    var mo2 = new MutationObserver(function () {
      if (document.body && ob !== document.body) { ob = document.body; mo2.observe(ob, { childList: true }); }
      if (!h.isConnected && h.__keep) (document.body || document.documentElement).appendChild(h);
    }), ob = document.body;
    h.__keep = 1; mo2.observe(document.documentElement, { childList: true }); if (ob) mo2.observe(ob, { childList: true });
    var rm = h.remove.bind(h); h.remove = function () { h.__keep = 0; mo2.disconnect(); rm(); };
    return h;
  }

  // ===== \uc124\uc815 \ud398\uc774\uc9c0 (github.io) =====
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
    document.title = '\ubc88\uc5ed \uc124\uc815';
    app.innerHTML = '<style>' + css + '</style><main><h1>\ubc88\uc5ed \uc124\uc815</h1>' +
      '<p class="s">\uc5ec\uae30 \ub123\uc740 \ub0b4\uc6a9\uc740 Violentmonkey \ud655\uc7a5 \ud504\ub85c\uadf8\ub7a8 \uc548\uc5d0\ub9cc \uc800\uc7a5\ub3fc\uc694. \uc18c\uc124 \uc0ac\uc774\ud2b8\ub294 \ubcfc \uc218 \uc5c6\uc5b4\uc694.</p>' +
      '<div class="state" id="state"></div>' +
      '<button id="lib" class="sec">\ubc88\uc5ed\ud574 \ub454 \uae00 \ubcf4\uae30</button>' +
      '<label for="key">OpenRouter API \ud0a4</label><input id="key" type="password" autocomplete="new-password" spellcheck="false" autocapitalize="off">' +
      '<div class="h">\uc800\uc7a5\ud55c \ud0a4\ub294 \uc774 \ud654\uba74\uc5d0 \ub2e4\uc2dc \ubcf4\uc5ec \uc8fc\uc9c0 \uc54a\uc544\uc694. \ubc14\uafc0 \ub54c\ub9cc \uc0c8 \ud0a4\ub97c \ub123\uc73c\uc138\uc694.</div>' +
      '<label for="url">\uc694\uccad \uc8fc\uc18c</label><input id="url" autocomplete="off" spellcheck="false" autocapitalize="off">' +
      '<label for="m">\ubaa8\ub378</label><input id="m" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="\uc608: google/gemini-2.5-flash">' +
      '<div class="h">OpenRouter \ubaa8\ub378 \uc774\ub984\uc744 \uadf8\ub300\ub85c \uc801\uac70\ub098, \uc544\ub798 \uc800\uc7a5\ud55c \ubaa8\ub378\uc744 \ub204\ub974\uc138\uc694. \uc800\uc7a5\ud558\uba74 \uc774 \ubaa9\ub85d\uc5d0 \ub4e4\uc5b4\uac00\uc694.</div><div id="ml" class="ml"></div>' +
      '<label for="alt">\ub9c9\ud614\uc744 \ub54c \uc4f8 \ubaa8\ub378 (\uc120\ud0dd)</label><input id="alt" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="\ube44\uc6cc\ub450\uba74 \uc0ac\uc6a9 \uc548 \ud568"><div class="h">\ubc88\uc5ed\uc774 \ub9c9\ud78c \ubd80\ubd84\ub9cc \uc774 \ubaa8\ub378\ub85c \ub2e4\uc2dc \uc2dc\ub3c4\ud574\uc694.</div>' +
      '<div class="h">\ubaa8\ub4e0 \uc694\uccad\uc740 \ub370\uc774\ud130\ub97c \ub0a8\uae30\uc9c0 \uc54a\ub294 \uc5c5\uccb4(ZDR, \ud559\uc2b5 \uc218\uc9d1 \uc548 \ud568)\ub85c\ub9cc \ubcf4\ub0b4\uc694. \uadf8\ub7f0 \uc5c5\uccb4\uac00 \uc5c6\ub294 \ubaa8\ub378\uc774\uba74 \ubc88\uc5ed\ud558\uc9c0 \uc54a\uace0 \uba48\ucdb0\uc694. \ucd94\ub860\uc740 \uaebc \ub450\uace0, \ub04c \uc218 \uc5c6\ub294 \ubaa8\ub378\uc774\uba74 \uac00\uc7a5 \ub0ae\uac8c \uc368\uc694.</div>' +
      '<label>\uc6a9\uc5b4\uc9d1 (\uc120\ud0dd)</label><div class="h">\ud55c \uc904\uc5d0 \ud558\ub098\uc529 \uc6d0\ubb38=\ubc88\uc5ed. \uc138\ud2b8\ub85c \ub098\ub220 \ucf1c\uace0 \ub04c \uc218 \uc788\uc5b4\uc694. \ucf20 \uc138\ud2b8\uc5d0\uc11c \uc6d0\ubb38\uc5d0 \ub098\uc624\ub294 \ub9d0\ub9cc \ubc88\uc5ed\uc5d0 \uc368\uc694. \uc6d0\ubb38 \ucabd \ub9d0\uc774 \ud55c\uc790\uc778 \uc138\ud2b8\ub294 \uc911\uad6d\uc5b4 \uc18c\uc124\uc5d0\ub9cc, \uc601\uc5b4\uc778 \uc138\ud2b8\ub294 \uc601\uc5b4 \uc18c\uc124\uc5d0\ub9cc \uc368\uc11c \ub458 \ub2e4 \ucf1c \ub46c\ub3c4 \uad1c\ucc2e\uc544\uc694.</div>' +
      '<div id="gsw"></div><button id="gadd" class="sec" type="button">+ \uc138\ud2b8 \ucd94\uac00</button>' +
      '<label for="rep">\ub300\uccb4\uc5b4 (\uc120\ud0dd)</label><textarea id="rep" placeholder="\ud669\ubd80/\ubd80\ud669, \uc601\ud76c/\ub839\ud76c"></textarea><div class="h">\ubc88\uc5ed\ub41c \ubcf8\ubb38\uc5d0\uc11c \uc55e\ub9d0\uc744 \ub4b7\ub9d0\ub85c \ubc14\uafd4 \ubcf4\uc5ec \uc918\uc694. \uc27c\ud45c\ub098 \uc904\ubc14\uafc8\uc73c\ub85c \uc5ec\ub7ec \uac1c. \uc774\ubbf8 \ubc88\uc5ed\ud55c \ud654\uc5d0\ub3c4 \ubc14\ub85c \uc801\uc6a9\ub418\uace0, \uc9c0\uc6b0\uba74 \uc6d0\ub798\ub300\ub85c \ub3cc\uc544\uac00\uc694.</div>' +
      '<button id="save">\uc800\uc7a5</button><button id="test" class="sec">\uc5f0\uacb0 \ud14c\uc2a4\ud2b8</button><button id="del" class="sec">\uc800\uc7a5\ub41c \ud0a4 \uc0ad\uc81c</button>' +
      '<label for="bk">\ubc31\uc5c5\uc5d0\uc11c \uc6a9\uc5b4\uc9d1 \ub418\uc0b4\ub9ac\uae30</label><input id="bk" type="file" accept=".zip,application/zip">' +
      '<div class="h">Violentmonkey\uc5d0\uc11c \ub0b4\ubcf4\ub0b8 \ubc31\uc5c5 zip\uc744 \uace0\ub974\uba74, \uadf8 \uc548\uc758 \uc6a9\uc5b4\uc9d1 \uc138\ud2b8\uc640 \ub300\uccb4\uc5b4\ub9cc \uc9c0\uae08 \uc124\uc815\uc5d0 \ub354\ud574\uc694. \ud0a4\uc640 \uc11c\uc7ac, \ubc88\uc5ed\ud574 \ub454 \ud654\ub294 \uac74\ub4dc\ub9ac\uc9c0 \uc54a\uc544\uc694. \ud30c\uc77c\uc740 \uc774 \ud3f0 \uc548\uc5d0\uc11c\ub9cc \uc77d\uc5b4\uc694.</div>' +
      '<div id="msg"></div></main>';
    var $ = function (id) { return document.getElementById(id); };
    var gsl = [], gDelI = -1, dirty = false;
    function gsRender() {
      $('gsw').innerHTML = gsl.map(function (S, i) {
        return '<div class="gs' + (S.on ? '' : ' off') + '" data-i="' + i + '"><div class="gsh"><input class="gn" value="' + esc(S.n || '') + '" placeholder="\uc138\ud2b8 \uc774\ub984" autocomplete="off">' +
          '<label class="sw"><input type="checkbox" class="go"' + (S.on ? ' checked' : '') + '>\uc0ac\uc6a9</label>' +
          '<button type="button" class="gx sec' + (gDelI === i ? ' warn' : '') + '">' + (gDelI === i ? '\ud55c \ubc88 \ub354' : '\uc9c0\uc6b0\uae30') + '</button></div>' +
          '<textarea class="gt" spellcheck="false" autocapitalize="off" placeholder="\u592a\u540e=\ud0dc\ud6c4&#10;Empress Dowager=\ud0dc\ud6c4">' + esc(S.t || '') + '</textarea>' +
          (glossLang(S) ? '<div class="h">' + (glossLang(S) === 'en' ? '\uc601\uc5b4' : '\uc911\uad6d\uc5b4') + ' \uc18c\uc124\uc5d0\ub9cc \uc368\uc694.</div>' : '') + '</div>';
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
    $('gadd').onclick = function () { gsl.push({ n: '\uc0c8 \uc138\ud2b8', on: 1, t: '' }); gDelI = -1; dirty = true; gsRender(); var ns = $('gsw').querySelectorAll('.gn'); ns[ns.length - 1].focus(); ns[ns.length - 1].select(); };
    document.querySelector('main').addEventListener('input', function () { dirty = true; });
    // \uc18c\uc124 \ud0ed\uc5d0\uc11c \uc6a9\uc5b4\ub97c \ub123\uace0 \ub3cc\uc544\uc654\uc744 \ub54c, \uace0\uce58\ub358 \uac8c \uc5c6\uc73c\uba74 \uc0c8\ub85c \ubd88\ub7ec\uc634 (\uc61b \ub0b4\uc6a9\uc73c\ub85c \ub36e\uc5b4\uc4f0\uc9c0 \uc54a\uac8c)
    function maybeReload() { if (!dirty && document.visibilityState === 'visible') refresh(); }
    window.addEventListener('focus', maybeReload); document.addEventListener('visibilitychange', maybeReload);
    function refresh() {
      C = gget('cfg', {}) || {};
      $('m').value = C.m || ''; $('url').value = C.url || OR_URL; $('key').value = ''; $('key').placeholder = C.key ? '\uc800\uc7a5\ub428' : 'sk-or-\ub85c \uc2dc\uc791\ud558\ub294 \ud0a4'; mlist = (C.models || []).slice(); mlRender(); gsl = glossSets(C).map(function (x) { return { n: x.n, on: x.on, t: x.t }; }); gDelI = -1; gsRender(); dirty = false; $('rep').value = C.rep || ''; $('alt').value = C.alt || '';
      $('state').textContent = orReady(C) ? '\u2713 OpenRouter \ud0a4 \uc800\uc7a5\ub428, \ubaa8\ub378 ' + C.m : C.key ? '\ud0a4\ub294 \uc800\uc7a5\ub410\uc5b4\uc694. \ubaa8\ub378\uc744 \ub123\uace0 \uc800\uc7a5\ud574 \uc8fc\uc138\uc694.' : '\uc544\uc9c1 OpenRouter \ud0a4\uac00 \uc5c6\uc5b4\uc694. \ud0a4\uc640 \ubaa8\ub378\uc744 \ub123\uace0 \uc800\uc7a5\ud574 \uc8fc\uc138\uc694.';
      $('state').style.color = orReady(C) ? '#2e8b57' : '';
    }
    var mlist = [];
    function mlRender() {
      var cur = $('m').value.trim();
      $('ml').innerHTML = mlist.map(function (m, i) { return '<span' + (m === cur ? ' class="on"' : '') + ' data-i="' + i + '"><b>' + esc(m) + '</b><i aria-label="\ubaa9\ub85d\uc5d0\uc11c \ube7c\uae30">\u2715</i></span>'; }).join('');
    }
    $('ml').addEventListener('click', function (e) {
      var sp = e.target.closest('span'); if (!sp) return; var i = +sp.dataset.i;
      if (e.target.tagName === 'I') { mlist.splice(i, 1); dirty = true; } else $('m').value = mlist[i];
      mlRender();
    });
    $('m').addEventListener('input', mlRender);
    function msg(t, ok) { $('msg').textContent = t; $('msg').style.color = ok ? '#2e8b57' : '#d9534f'; }
    $('lib').onclick = function () { window.open(SETTINGS_URL + '#nvtrlib', READER); }; // \ubc88\uc5ed\ud560 \ud398\uc774\uc9c0 \uc5c6\uc774 \uc11c\uc7ac\ub9cc \uc5f4\uae30
    $('save').onclick = function () {
      var C0 = gget('cfg', {}) || {}, m = $('m').value.trim(), k = $('key').value.trim(), u = $('url').value.trim() || OR_URL;
      if (!/^https:\/\/[^\s\/]+\.[^\s\/]+\//.test(u)) return msg('\uc694\uccad \uc8fc\uc18c\ub294 https://\ub85c \uc2dc\uc791\ud558\ub294 \uc8fc\uc18c\uc5ec\uc57c \ud574\uc694.');
      if (k && !/^[\x21-\x7e]{10,}$/.test(k)) return msg('API \ud0a4 \ubaa8\uc591\uc774 \uc774\uc0c1\ud574\uc694. \ub744\uc5b4\uc4f0\uae30 \uc5c6\uc774 \ud0a4\ub9cc \ubd99\uc5ec\ub123\uc5b4 \uc8fc\uc138\uc694.');
      if (!k && !C0.key) return msg('OpenRouter API \ud0a4\ub97c \ub123\uc5b4 \uc8fc\uc138\uc694.');
      if (!m) return msg('\ubaa8\ub378 \uc774\ub984\uc744 \ub123\uc5b4 \uc8fc\uc138\uc694.');
      if (mlist.indexOf(m) < 0) mlist.push(m);
      var n = Object.assign({}, C0, { url: u, m: m, models: mlist.slice(), gs: gsl.filter(function (S) { return (S.n || '').trim() || (S.t || '').trim(); }).map(function (S) { return { n: (S.n || '').trim() || '\uc774\ub984 \uc5c6\uc74c', on: S.on ? 1 : 0, t: glossRows(S.t).join('\n') }; }), rep: $('rep').value.trim(), alt: $('alt').value.trim() });
      if (k) n.key = k;
      delete n.g; ['loc', 'safe', 'noThink', 'thinkIdx', 'badLoc'].forEach(function (x) { delete n[x]; }); // \uc608\uc804 \uad6c\uae00 \uc5f0\uacb0\uc5d0\ub9cc \uc4f0\ub358 \uac12
      gset('cfg', n); gdel('tok'); refresh(); msg('\uc800\uc7a5\ud588\uc5b4\uc694. \uc18c\uc124 \ud0ed\uc73c\ub85c \ub3cc\uc544\uac00\uba74 \ubc14\ub85c \ubc88\uc5ed\uc744 \uc2dc\uc791\ud574\uc694.', true);
    };
    $('test').onclick = async function () {
      msg('\ud14c\uc2a4\ud2b8 \uc911\u2026', true);
      try { var o = await callApi('\u4f60\u597d\uff0c\u4e16\u754c\u3002', 0, '\uc785\ub825\uc744 \ud55c\uad6d\uc5b4\ub85c \ubc88\uc5ed\ud574 \ubc88\uc5ed\ubb38\ub9cc \ucd9c\ub825\ud55c\ub2e4.', null, null, null, { n: 1 }); msg('\uc5f0\uacb0 \uc131\uacf5! \uc608\uc2dc \ubc88\uc5ed: ' + o.split(/\n/)[0].slice(0, 40), true); }
      catch (e) { msg('\uc2e4\ud328: ' + e.message); }
    };
    // \ubc31\uc5c5 zip \uc77d\uae30: \uc555\ucd95\uc744 \uc774 \ud398\uc774\uc9c0 \uc548\uc5d0\uc11c \ud480\uace0(\ubc16\uc73c\ub85c \ubcf4\ub0b4\uc9c0 \uc54a\uc74c), \ub4e4\uc5b4 \uc788\ub294 JSON\uc5d0\uc11c \uc6a9\uc5b4\uc9d1(gs, \uc608\uc804 g)\uc774 \uc788\ub294 \uc124\uc815\uc744 \ucc3e\uc74c.
    // Violentmonkey\ub294 \uc800\uc7a5\uac12\uc744 'o{...}'\ucc98\ub7fc \uc55e\uc5d0 \uc885\ub958 \uae00\uc790\ub97c \ubd99\uc5ec \ub450\uae30\ub3c4 \ud574\uc11c, \uae00\uc790 \ud558\ub098\ub97c \ub5bc\uace0\ub3c4 \uc77d\uc5b4 \ubd04
    // \ud30c\uc77c \uc77d\uae30: \ud30c\uc774\uc5b4\ud3ed\uc2a4 \ud655\uc7a5 \uc548\uc5d0\uc11c\ub294 \ud398\uc774\uc9c0\uac00 \uc900 \ud30c\uc77c\uc758 ArrayBuffer\ub97c \uc9c1\uc811 \ub9cc\uc9c0\uba74 'Permission denied'\uac00 \ub098\uc11c,
    // \uae00\uc790\uc5f4(\ubc14\uc774\ud2b8\ub9c8\ub2e4 \ud55c \uae00\uc790)\ub85c \uc77d\uc5b4 \ud655\uc7a5 \ucabd\uc5d0\uc11c \uc0c8\ub85c \ubc14\uc774\ud2b8 \ubc30\uc5f4\uc744 \ub9cc\ub4e6
    function readBytes(f) {
      return new Promise(function (ok, no) {
        var fr = new FileReader();
        fr.onload = function () { var s = String(fr.result), n = s.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = s.charCodeAt(i) & 255; ok(u.buffer); };
        fr.onerror = function () { no(new Error('\ud30c\uc77c\uc744 \uc5f4\uc9c0 \ubabb\ud588\uc5b4\uc694')); };
        fr.readAsBinaryString(f);
      });
    }
    async function unzip(buf) {
      var dv = new DataView(buf), u8 = new Uint8Array(buf), out = {}, e = -1;
      for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
      if (e < 0) throw new Error('zip \ud30c\uc77c\uc774 \uc544\ub2c8\uc5d0\uc694');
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
      msg('\ubc31\uc5c5\uc744 \uc77d\ub294 \uc911\u2026', true);
      try {
        var cs = findCfgs(await unzip(await readBytes(f)));
        if (!cs.length) return msg('\ubc31\uc5c5\uc5d0\uc11c \uc6a9\uc5b4\uc9d1\uc744 \ucc3e\uc9c0 \ubabb\ud588\uc5b4\uc694. Violentmonkey\uc5d0\uc11c "\uac12 \ud3ec\ud568"\uc73c\ub85c \ub0b4\ubcf4\ub0b8 zip\uc778\uc9c0 \ud655\uc778\ud574 \uc8fc\uc138\uc694.');
        var C0 = gget('cfg', {}) || {}, cur = glossSets(C0), have = {}, add = 0, repAdd = false;
        cur = cur.slice(); cur.forEach(function (S) { have[glossRows(S.t || '').join('\n')] = 1; });
        cs.forEach(function (B) {
          glossSets(B).forEach(function (S) {
            var t = glossRows(S.t || '').join('\n'); if (!t || have[t]) return; have[t] = 1;
            cur.push({ n: (S.n || '\uc6a9\uc5b4\uc9d1') + (cur.some(function (x) { return x.n === S.n; }) ? ' (\ubc31\uc5c5)' : ''), on: S.on ? 1 : 0, t: t }); add++;
          });
          if (B.rep && !String(C0.rep || '').trim()) { C0.rep = B.rep; repAdd = true; }
        });
        if (!add && !repAdd) return msg('\ubc31\uc5c5\uc758 \uc6a9\uc5b4\uc9d1\uc740 \uc774\ubbf8 \uc9c0\uae08 \uc124\uc815\uc5d0 \ub2e4 \ub4e4\uc5b4 \uc788\uc5b4\uc694.', true);
        C0.gs = cur; delete C0.g; gset('cfg', C0); refresh();
        msg('\ub418\uc0b4\ub838\uc5b4\uc694: \uc6a9\uc5b4\uc9d1 \uc138\ud2b8 ' + add + '\uac1c' + (repAdd ? ', \ub300\uccb4\uc5b4' : '') + '. \uc544\ub798\uc5d0\uc11c \ud655\uc778\ud558\uace0 \ud544\uc694 \uc5c6\ub294 \uac74 \uc9c0\uc6b0\uc138\uc694.', true);
      } catch (e) { msg('\ubc31\uc5c5\uc744 \uc77d\uc9c0 \ubabb\ud588\uc5b4\uc694: ' + String(e.message || e).slice(0, 60)); }
    };
    $('del').onclick = function () { var C0 = gget('cfg', {}) || {}; delete C0.key; delete C0.sa; gset('cfg', C0); gdel('tok'); refresh(); msg('\ud0a4\ub97c \uc9c0\uc6e0\uc5b4\uc694. \uc6a9\uc5b4\uc9d1\uacfc \ub2e4\ub978 \uc124\uc815\uc740 \uadf8\ub300\ub85c\uc608\uc694.', true); }; // \ud0a4\ub9cc \uc9c0\uc6c0 (\uc608\uc804 \uad6c\uae00 \ud0a4\ub3c4)
    refresh();
  }
})();
