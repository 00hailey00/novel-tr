# 사용자가 준 半夏小說 목차, 화 페이지 소스로 가짜 사이트를 만듦 (주소만 바꿈). 화 페이지는 1화 소스를 제목과 이전/다음 링크만 바꿔 199개
import re, os, sys
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]
toc = open(os.path.join(here, 'toc.html'), encoding='utf-8').read(); ch = open(os.path.join(here, 'ch.html'), encoding='utf-8').read()
fix = lambda s: s.replace('http://www.xbanxia.cc', '').replace('https://www.xbanxia.cc', '')
os.makedirs(out + '/books/64656', exist_ok=True)
open(out + '/books/64656.html', 'w', encoding='utf-8').write(fix(toc))
items = re.findall(r'<li><a target="_blank" title="([^"]*)" href="(/books/64656/\d+\.html)"', toc)
for i, (t, u) in enumerate(items):
    s = fix(ch).replace('第001章 叉燒父子', t).replace('/books/64656/14452855.html', u)
    nav = ''
    if i > 0: nav += '<li class="prev">上一章︰<a href="%s" rel="prev" id="prev_url">%s</a></li>' % (items[i - 1][1], items[i - 1][0])
    if i + 1 < len(items): nav += '<li class="next">下一章︰<a href="%s" rel="next" id="next_url">%s</a></li>' % (items[i + 1][1], items[i + 1][0])
    s = re.sub(r'<ul>\s*<li class="next">.*?</li>\s*</ul>', '<ul>' + nav + '</ul>', s, flags=re.S)
    open(out + u, 'w', encoding='utf-8').write(s)
