(function(){
window.GM_getValue=function(k,d){var v=localStorage.getItem('__gm_'+k);return v==null?d:JSON.parse(v)};
window.GM_setValue=function(k,v){localStorage.setItem('__gm_'+k,JSON.stringify(v))};
window.GM_deleteValue=function(k){localStorage.removeItem('__gm_'+k)};
window.GM_registerMenuCommand=function(){};
window.GM_xmlhttpRequest=function(o){var x=new XMLHttpRequest();x.open(o.method||'GET',o.url);if(o.responseType)x.responseType=o.responseType;
 for(var h in (o.headers||{})){try{x.setRequestHeader(h,o.headers[h])}catch(e){}}
 function R(){return {status:x.status,response:x.response,responseText:(x.responseType===''||x.responseType==='text')?x.responseText:'',responseHeaders:x.getAllResponseHeaders(),loaded:0}}
 x.onprogress=function(e){if(o.onprogress){var r=R();r.loaded=e.loaded;o.onprogress(r)}};
 x.onload=function(){o.onload&&o.onload(R())};x.onerror=function(){o.onerror&&o.onerror()};x.ontimeout=function(){o.ontimeout&&o.ontimeout()};x.onabort=function(){o.onabort&&o.onabort()};
 x.send(o.data||null);return {abort:function(){x.abort()}}};
})();
