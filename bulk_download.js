/* 한 번에 저장 (2026-12-02): 장소별 + 페이지 전체 zip. 숨겨진(로드 실패) 카드는 제외. */
(function(){
  var css=document.createElement('style');
  css.textContent='.bulk-btn{display:inline-block;margin:0 0 12px;padding:7px 14px;border:1px solid #111;border-radius:6px;background:#fff;color:#111;font-size:13px;font-weight:600;cursor:pointer}.bulk-btn:hover{background:#111;color:#fff}.bulk-btn[disabled]{opacity:.5;cursor:wait}.bulk-all{background:#111;color:#fff;margin-bottom:28px}';
  document.head.appendChild(css);
  function collect(root){
    var out=[];
    root.querySelectorAll('.card .dl-btn').forEach(function(a){
      var card=a.closest('.card');
      if(card&&card.style.display==='none')return;
      var q=new URL(a.href,location.href).searchParams;
      if(q.get('url'))out.push({url:q.get('url'),filename:q.get('filename')||'image'});
    });
    return out;
  }
  function loadZip(){
    if(window.JSZip)return Promise.resolve(window.JSZip);
    return new Promise(function(ok,no){var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';s.onload=function(){ok(window.JSZip)};s.onerror=no;document.head.appendChild(s);});
  }
  function run(btn,root,name){
    var items=collect(root);
    if(!items.length){alert('받을 사진이 없어요');return;}
    var label=btn.textContent;btn.disabled=true;
    var done=0,used={},fail=0;
    function tick(){btn.textContent='모으는 중… '+done+'/'+items.length;}
    tick();
    loadZip().then(function(JSZip){
      var zip=new JSZip(),i=0;
      function worker(){
        if(i>=items.length)return Promise.resolve();
        var it=items[i++];
        var u='/api/download?url='+encodeURIComponent(it.url)+'&filename='+encodeURIComponent(it.filename);
        return fetch(u).then(function(r){if(!r.ok)throw 0;return r.blob();})
          .then(function(b){var base=it.filename.replace(/[\\/:*?"<>|]/g,'_');used[base]=(used[base]||0)+1;zip.file((used[base]>1?base+' '+used[base]:base)+'.jpg',b);})
          .catch(function(){fail++;})
          .then(function(){done++;tick();return worker();});
      }
      return Promise.all([worker(),worker(),worker(),worker()]).then(function(){
        btn.textContent='압축 중…';
        return zip.generateAsync({type:'blob'});
      });
    }).then(function(b){var u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name+'.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},10000);if(fail)alert(fail+'장은 못 받았어요');})
      .catch(function(e){alert('저장 실패');})
      .then(function(){btn.disabled=false;btn.textContent=label;});
  }
  function mk(text,cls){var b=document.createElement('button');b.className='bulk-btn '+(cls||'');b.textContent=text;return b;}
  var secs=document.querySelectorAll('section');
  secs.forEach(function(sec){
    var h=sec.querySelector('h2');if(!h)return;
    if(!collect(sec).length)return;
    var name=h.textContent.replace(/\s*\(.*?\)\s*/g,'').trim();
    var b=mk('⬇ 이 장소 사진 전부 저장');b.onclick=function(){run(b,sec,name)};
    var addr=h.nextElementSibling;(addr||h).after(b);
  });
  var h1=document.querySelector('h1');
  if(h1&&secs.length>1){
    var title=h1.textContent.replace(/\s*\(.*?\)\s*/g,'').trim();
    var all=mk('⬇ 전체 한 번에 저장 (장소별 이름으로)','bulk-all');all.onclick=function(){run(all,document,title)};
    h1.after(all);
  }
})();
