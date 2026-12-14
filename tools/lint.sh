#!/bin/bash
# 문법 검사: src 조각을 이어 붙여 eslint로 (모르는 변수, 안 쓰는 변수, 같은 이름 두 번 선언 등)
#   npm i -g eslint@8  이 필요
cd "$(dirname "$0")/.."
cat src/*.js > /tmp/nvtr-lint.js
eslint --no-eslintrc -c tools/eslintrc.json /tmp/nvtr-lint.js -f unix | sed 's#/tmp/nvtr-lint.js:#합친 줄 #'
