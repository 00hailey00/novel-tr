// 한자 → 한글 독음 표 만들기 (src/23-hanja.js). 자료: npm 'hanja' 패키지(MIT)의 hanjaeum.json (원 자료 suminb/hanja)
// 쓰는 법: node tools/gen_hanja.js path/to/hanjaeum.json > src/23-hanja.js
const t = require(require('path').resolve(process.argv[2]));
const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const R = [''], idx = {};
let s = '';
for (let c = 0x4e00; c <= 0x9fff; c++) {
  let v = t[String.fromCodePoint(c)]; if (Array.isArray(v)) v = v[0]; v = v ? String(v)[0] : '';
  if (v && !(v in idx)) { idx[v] = R.length; R.push(v); }
  const n = v ? idx[v] : 0; s += A[Math.floor(n / 62)] + A[n % 62];
}
process.stdout.write(`  // 한자 → 한글 독음 (U+4E00~U+9FFF, 한 글자에 두 글자 번호). 번역에 끝까지 남은 한자를 마지막으로 한글 독음으로 바꿀 때만 씀.
  // 자료: npm 'hanja' 패키지(MIT, 원 자료 suminb/hanja). tools/gen_hanja.js로 만듦
  var HJ_R = ${JSON.stringify(R.join(''))}, HJ_T = '${s}', HJ_A = '${A}';
  function hanjaRead(ch) {
    var c = ch.charCodeAt(0) - 0x4e00; if (c < 0 || c > 0x51ff) return ch;
    var n = HJ_A.indexOf(HJ_T[c * 2]) * 62 + HJ_A.indexOf(HJ_T[c * 2 + 1]);
    return n > 0 ? HJ_R[n - 1] : ch;
  }
  function hanjaToHangul(s) { return String(s || '').replace(/[\\u4e00-\\u9fff]/g, hanjaRead); }
`);
