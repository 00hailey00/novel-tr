# 실제 foxaholic 작품 페이지(사용자가 준 소스, 주소만 localhost로)와 그 화들. 목차가 페이지에 처음부터 들어 있고 잠긴 화는 href="#"
import http.server, random, re, os
random.seed(6)
W="the she he walked into room looked at letter on table and felt her heart sink because nobody knew who had left it there quietly window wind blew branches against glass".split()
def para(): s=' '.join(random.choice(W) for _ in range(35)); return s[0].upper()+s[1:]+'.'
BASE='/novel/second-gen-immortal-tiger-parenting-his-dad-live/'
NOVEL=open(os.path.join(os.path.dirname(__file__),'fox_novel.html'),encoding='utf-8').read()
SL=['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18-1','18-2','19-1','19-2','20','21-1','21-2','22','23','24','25','26','27','28','29','30']
def chapter(i):
    s=SL[i]; t=s.replace('-','.')
    prev=('<a href="%s%s/" class="btn prev_page">Prev</a>'%(BASE,SL[i-1])) if i>0 else ''
    nxt=('<a href="%s%s/" class="btn next_page">Next</a>'%(BASE,SL[i+1])) if i+1<len(SL) else ''
    body=''.join('<p>%s</p>'%para() for _ in range(12))
    return ('<html><head><title>Second-Gen Immortal Tiger-Parenting His Dad Live - %s - Foxaholic</title></head><body class="wp-manga-template-default single-wp-manga reading-manga">'
      '<div class="c-breadcrumb"><ol class="breadcrumb"><li><a href="/">Home</a></li><li><a href="%s">Second-Gen Immortal Tiger-Parenting His Dad Live</a></li><li class="active">%s</li></ol></div>'
      '<h1 id="chapter-heading">Second-Gen Immortal Tiger-Parenting His Dad Live - %s</h1><div class="reading-content"><div class="text-left">%s</div></div>'
      '<div class="nav-links"><div class="nav-previous">%s</div><div class="nav-next">%s</div></div></body></html>')%(t,BASE,t,t,body,prev,nxt)
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def send(self,code,html):
        b=html.encode(); self.send_response(code); self.send_header('Content-Type','text/html; charset=UTF-8'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        p=self.path.split('?')[0]
        if p==BASE: return self.send(200,NOVEL)
        m=re.match(r'^%s([\d-]+)/$'%BASE,p)
        if m and m.group(1) in SL: return self.send(200,chapter(SL.index(m.group(1))))
        self.send(404,'nf')
    def do_POST(self): self.send(404,'nf')
http.server.ThreadingHTTPServer(('',8776),H).serve_forever()
