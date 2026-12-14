import http.server, random
random.seed(2)
W="the she he walked into room looked at letter on table and felt her heart sink because nobody knew who had left it there quietly window wind blew branches against glass while Arthur stood by door watching Elizabeth".split()
def para(): s=' '.join(random.choice(W) for _ in range(35)); return s[0].upper()+s[1:]+'.'
N=6
BASE='/novel/imprisoned-duke/'
def chapter(n):
    opts=''.join('<option class="short" data-limit="40" value="%d" data-redirect="https://localhost-x%schapter-%d/" %s>Chapter %d</option>'%(i,BASE,i,'selected' if i==n else '',i) for i in range(N,0,-1))
    opts=opts.replace('https://localhost-x','')
    body=''.join('<p>%s</p>'%para() for _ in range(13))+'<p>She smiled at him. If you are not reading this on foxaholic.com, it was stolen. Then she left the room.</p>'
    return ('<html><head><title>Imprisoned Duke - Chapter %d - Foxaholic</title></head><body class="wp-manga-template-default single-wp-manga"><div class="c-breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="%s">Imprisoned in Another World, I Am Showered with the Duke\'s Love</a></li><li class="active">Chapter %d</li></ol></div>'
     '<h1 id="chapter-heading">Imprisoned Duke - Chapter %d</h1><div class="select-view"><select class="selectpicker single-chapter-select">%s</select></div>'
     '<div class="reading-content"><div class="text-left">%s</div></div><div class="nav-links"><div class="nav-previous"><a href="%schapter-%d/" class="btn prev_page"><i class="icon ion-md-arrow-back"></i></a></div><div class="nav-next"><a href="%schapter-%d/" class="btn next_page"><i class="icon ion-md-arrow-forward"></i></a></div></div></body></html>')%(n,BASE,n,n,opts,body,BASE,n-1,BASE,n+1)
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def send(self,code,html):
        b=html.encode(); self.send_response(code); self.send_header('Content-Type','text/html; charset=UTF-8'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        p=self.path.split('?')[0]
        if p==BASE: return self.send(200,'<html><head><title>Imprisoned Duke - Foxaholic</title></head><body class="wp-manga-template-default"><h1>Imprisoned in Another World</h1><div id="manga-chapters-holder" data-id="777"><div class="c-blog__heading">LATEST CHAPTER RELEASES</div></div></body></html>')
        import re
        m=re.match(r'^%schapter-(\d+)/$'%BASE,p)
        if m and 1<=int(m.group(1))<=N: return self.send(200,chapter(int(m.group(1))))
        self.send(404,'nf')
    def do_POST(self):
        p=self.path.split('?')[0]
        ln=int(self.headers.get('Content-Length') or 0); self.rfile.read(ln)
        if p==BASE+'ajax/chapters/': return self.send(200,'<ul class="main version-chap">'+''.join('<li class="wp-manga-chapter"><a href="%schapter-%d/">Chapter %d</a><span class="chapter-release-date"><i>2 days ago</i></span></li>'%(BASE,i,i) for i in range(N,0,-1))+'</ul>')
        self.send(404,'nf')
http.server.ThreadingHTTPServer(('',8773),H).serve_forever()
