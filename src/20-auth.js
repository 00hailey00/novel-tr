  function cfg() { return gget('cfg', null); }
  // 설정의 일부만 고쳐 저장: 번역하는 동안 다른 창(설정 페이지, 용어 추가)에서 바뀐 내용을 옛 값으로 덮지 않게 늘 새로 읽어서
  function cfgPatch(o) { var C = cfg() || {}; Object.assign(C, o); gset('cfg', C); return C; }
  function b64u(s) { return btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
  async function token(force) {
    var C = cfg();
    if (!force) { var t = gget('tok', null); if (t && t.e === C.sa.client_email && t.x > Date.now() + 60000) return t.v; }
    var now = Math.floor(Date.now() / 1000);
    var hc = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({
      iss: C.sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
    var pem = C.sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    var der = Uint8Array.from(atob(pem), function (c) { return c.charCodeAt(0); });
    var key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    var sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(hc)));
    var bin = ''; for (var i = 0; i < sig.length; i++) bin += String.fromCharCode(sig[i]);
    var r = await gxhr({ method: 'POST', url: 'https://oauth2.googleapis.com/token', anonymous: true, timeout: 30000,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + hc + '.' + b64u(bin) });
    var j; try { j = JSON.parse(r.responseText); } catch (e) { j = {}; }
    if (!j.access_token) throw new Error('토큰 발급 실패: ' + (j.error_description || j.error || r.status));
    gset('tok', { v: j.access_token, x: Date.now() + (j.expires_in || 3600) * 1000, e: C.sa.client_email });
    return j.access_token;
  }
  // 작품별 인물 이름표: { 한자: 한글 } — 번역할 때 지시문에 넣어 같은 이름을 늘 같은 표기로
