#!/usr/bin/env python3
"""novel-tr.user.js 만들기.

src/header.txt(유저스크립트 머리말) 뒤에 src/*.js를 파일 이름 순서대로 이어 붙인다.
src의 파일들은 하나의 async 함수 안에 들어가는 조각이라 따로는 실행되지 않는다
(00-start.js가 함수를 열고 99-end.js가 닫는다). 순서가 곧 실행 순서다.

  python3 tools/build.py            # 머리말의 버전 그대로
  python3 tools/build.py 2.3.0      # 버전을 바꿔서 (머리말 파일도 고침)

한글 등 ASCII 밖의 글자는 \\uXXXX로 바꿔 쓴다 (설치 환경마다 인코딩이 달라도 깨지지 않게).
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'novel-tr.user.js')


def esc(s):
    out = []
    for ch in s:
        o = ord(ch)
        if o < 0x80:
            out.append(ch)
        elif o < 0x10000:
            out.append('\\u%04x' % o)
        else:
            o -= 0x10000
            out.append('\\u%04x\\u%04x' % (0xd800 + (o >> 10), 0xdc00 + (o & 0x3ff)))
    return ''.join(out)


def main():
    hp = os.path.join(SRC, 'header.txt')
    head = open(hp, encoding='utf-8').read()
    if len(sys.argv) > 1:
        head = re.sub(r'(// @version\s+)\S+', r'\g<1>' + sys.argv[1], head)
        open(hp, 'w', encoding='utf-8').write(head)
    parts = sorted(glob.glob(os.path.join(SRC, '*.js')))
    body = ''.join(open(p, encoding='utf-8').read() for p in parts)
    open(OUT, 'w', encoding='utf-8').write(head + esc(body))
    ver = re.search(r'// @version\s+(\S+)', head).group(1)
    print('built', ver, '(%d files, %d lines)' % (len(parts), body.count('\n')))


if __name__ == '__main__':
    main()
