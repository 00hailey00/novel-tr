#!/bin/bash
# 시험 전부 돌리기:  tests/run.sh [결과 폴더] [이름 일부...]
#   예) tests/run.sh                  → tests/out/run 에 시험마다 결과 한 파일
#       tests/run.sh out/a t_md t_zh  → 이름에 t_md, t_zh가 든 시험만
#       JOBS=3 tests/run.sh           → 세 개씩 동시에 (대부분 기다리는 시간이라 빨라짐)
# 필요한 것: node, playwright (npm i -g playwright && npx playwright install chromium), python3
# 가짜 사이트: 8765(site 폴더), 8770~8774(md 폴더의 Madara 흉내 서버)
cd "$(dirname "$0")"
OUT=${1:-out/run}; shift
mkdir -p "$OUT"; : > "$OUT/_progress"
pkill -f "http.server 8765" 2>/dev/null; pkill -f "srv[0-9]*\.py" 2>/dev/null; sleep 0.5
python3 -m http.server 8765 --directory site >/dev/null 2>&1 &
(cd md && for s in srv*.py; do python3 "$s" >/dev/null 2>&1 & done)
sleep 1.5
export NODE_PATH=${NODE_PATH:-$(npm root -g)} OUT
one() {
  f=$1
  timeout 170 node "$f" 2>&1 | grep -v "agent-proxy\|proxy failed\|Allowed domains\|For details\|jsdelivr\|Use the Read\|While this\|cdn.js\|If you need\|officially serves\|Don't test\|^$" \
    | sed -E 's/[0-9]+(\.[0-9]+)? ?(secs|ms)//g' > "$OUT/${f%.js}.txt"
  echo "$f $(grep -c '^ERR' "$OUT/${f%.js}.txt") errors" >> "$OUT/_progress"
}
export -f one
list=()
for f in t_*.js; do
  if [ $# -gt 0 ]; then hit=; for p in "$@"; do [[ $f == *$p* ]] && hit=1; done; [ -z "$hit" ] && continue; fi
  list+=("$f")
done
printf '%s\n' "${list[@]}" | xargs -P "${JOBS:-1}" -I{} bash -c 'one {}'
pkill -f "http.server 8765" 2>/dev/null; pkill -f "srv[0-9]*\.py" 2>/dev/null
echo ALLDONE >> "$OUT/_progress"
