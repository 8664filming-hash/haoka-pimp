/* 好咖皮條客 v92：從 11/26 作品冊帶進來的兩樣會動的設定。
   1. 按住手感：會刪掉、不做的按鈕要按住 0.8 秒才算數，放手就取消。
      不套用：付款、徹底刪除（本來就有輸入案名確認）。做完以後原本的復原提示照舊出現，留 10 秒。
   2. 跟著時間變的天空：依台北時間一分一分漸變英雄區與底色。
      網址加 ?sky=18.5 可指定時刻；localStorage haoka.sky=off 會停用。
   不碰 bot_face、後端、API。 */
(function(){
'use strict';
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');
var HOLD_ACTS={del:1,no:1};
var HOLD_MS=800;
function holdable(el){return !!(el&&!el.disabled&&HOLD_ACTS[el.dataset.act]&&el.getAttribute('data-bypass-hold')!=='1');}
var cur=null,timer=0,passing=null;
function mark(root){(root||document).querySelectorAll('[data-act]').forEach(function(el){if(holdable(el)&&!el.classList.contains('zh-hold')){el.classList.add('zh-hold');el.setAttribute('aria-description','按住 0.8 秒才會刪掉，放手就取消');}});}
function start(el){if(cur)return;cur=el;el.style.setProperty('--hold-ms',HOLD_MS+'ms');el.classList.add('zh-on');
  try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
  timer=setTimeout(function(){var t=cur;stop();if(!t||!t.isConnected)return;t.classList.add('zh-done');setTimeout(function(){t.classList.remove('zh-done')},400);
    try{navigator.vibrate&&navigator.vibrate([12,40,18])}catch(_){}
    passing=t;t.click();passing=null;},HOLD_MS);}
function stop(){clearTimeout(timer);if(cur)cur.classList.remove('zh-on');cur=null;}
function hint(el){el.classList.remove('zh-nudge');void el.offsetWidth;el.classList.add('zh-nudge');
  var t=document.getElementById('toast');
  if(t){t.className='show';t.hidden=false;t.innerHTML='<span class="sbp">要刪就按住 0.8 秒，放手就取消</span>';clearTimeout(hint.t);hint.t=setTimeout(function(){t.classList.remove('show');t.hidden=true;},2200);}}
document.addEventListener('pointerdown',function(e){if(e.button>0)return;var el=e.target.closest&&e.target.closest('[data-act]');if(!holdable(el))return;mark(el.parentNode);start(el);},true);
['pointerup','pointercancel','pointerleave'].forEach(function(t){document.addEventListener(t,function(e){if(cur&&(t!=='pointerleave'||e.target===cur))stop();},true);});
document.addEventListener('pointermove',function(e){if(!cur)return;var r=cur.getBoundingClientRect();if(e.clientX<r.left-12||e.clientX>r.right+12||e.clientY<r.top-12||e.clientY>r.bottom+12)stop();},true);
document.addEventListener('click',function(e){var el=e.target.closest&&e.target.closest('[data-act]');if(!holdable(el))return;if(passing===el)return;e.stopImmediatePropagation();e.preventDefault();hint(el);},true);
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&holdable(document.activeElement)){e.preventDefault();if(!e.repeat)start(document.activeElement);}},true);
document.addEventListener('keyup',function(e){if((e.key==='Enter'||e.key===' ')&&cur)stop();},true);
document.addEventListener('contextmenu',function(e){if(cur)e.preventDefault();},true);
new MutationObserver(function(){mark();}).observe(document.documentElement,{childList:true,subtree:true});

/* 天空：只當背景層。日炎改英雄區太陽色與斑點，暮光改夜空階；不改字色與 --bg。 */
var SKY_TW=[
 [0,  ['#33407e','#25306a','#18204f','#0d1438','#02041a']],
 [4.5,['#3c3f86','#2c3171','#1f2558','#121a40','#03061f']],
 [6,  ['#b0607a','#7a4a86','#4a3a7c','#24295e','#050c34']],
 [8,  ['#3f7cb8','#30639e','#244c84','#183868','#061a44']],
 [12, ['#3a86c4','#2c6eaa','#20568e','#163f72','#06204c']],
 [15.5,['#4a78b0','#3b5f98','#2e4880','#1d3264','#04123c']],
 [17, ['#c386ab','#855a92','#543c7b','#29285e','#00052e']],
 [18.5,['#c0604a','#8a3e66','#52306a','#28214f','#040826']],
 [20, ['#5c4596','#43367c','#2c2a64','#1a1a4a','#03051e']],
 [24, ['#33407e','#25306a','#18204f','#0d1438','#02041a']]];
/* 日炎：英雄區太陽色、頁面米色微調、斑點色。[sun, sun2, bg, spot, heroInk] */
var SKY_SUN=[
 [0,  ['#3A2A68','#1C1438','#1A1428','#FF4F9A','#F3EFE0']],
 [5.5,['#E07A8A','#F0A060','#F6D7B0','#C24A0A','#2A1608']],
 [7,  ['#FFC738','#FF9A3A','#FFF1CF','#E07A1C','#2A1608']],
 [11, ['#FFD24A','#FFB000','#FFF6DC','#E07A1C','#2A1608']],
 [15, ['#FFC738','#FF8A1F','#FFF1CF','#E07A1C','#2A1608']],
 [17.5,['#FF9A3A','#E85A2A','#FFE0B0','#C24A0A','#2A1608']],
 [19, ['#C0604A','#7A3A68','#2A1838','#FF4F9A','#F3EFE0']],
 [21, ['#4A2A68','#241838','#161022','#FF4F9A','#F3EFE0']],
 [24, ['#3A2A68','#1C1438','#1A1428','#FF4F9A','#F3EFE0']]];
function hx(c){return [1,3,5].map(function(i){return parseInt(c.substr(i,2),16);});}
function lin(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}
function lum(rgb){return .2126*lin(rgb[0])+.7152*lin(rgb[1])+.0722*lin(rgb[2]);}
function clampL(rgb,max){var k=1;while(lum(rgb.map(function(v){return v*k;}))>max&&k>.2)k-=.02;return rgb.map(function(v){return Math.round(v*k)});}
function mix(a,b,t){var A=hx(a),B=hx(b);return A.map(function(v,i){return v+(B[i]-v)*t});}
function hex(rgb){return '#'+rgb.map(function(v){v=Math.max(0,Math.min(255,Math.round(v)));return (v+256).toString(16).slice(-2);}).join('');}
function hourNow(){var q=new URLSearchParams(location.search).get('sky');if(q!=null&&q!==''&&!isNaN(+q))return ((+q)%24+24)%24;
  try{var p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());var h=0,m=0;p.forEach(function(x){if(x.type==='hour')h=+x.value;if(x.type==='minute')m=+x.value});return h+m/60;}catch(_){var d=new Date();return d.getHours()+d.getMinutes()/60;}}
function phase(h){return h<4.5?'深夜':h<7?'清晨':h<11?'早上':h<15.5?'白天':h<18?'黃昏':h<20?'傍晚':'晚上';}
function pick(table,h){var i=0;while(i<table.length-2&&h>=table[i+1][0])i++;var a=table[i],b=table[i+1],t=(h-a[0])/(b[0]-a[0]);return a[1].map(function(c,k){return mix(c,b[1][k],t);});}
function paint(){
  var R=document.documentElement,off=false;
  try{off=localStorage.getItem('haoka.sky')==='off';}catch(_){}
  /* 前景與頁面底色只跟外觀走，絕不寫進 inline，免得換皮膚時舊字色蓋住新皮。天空只寫太陽色／斑點。 */
  ['bg','ink','ink-2','ink-3','hero-ink','surface','surface-2','bar-bg','sheet-bg','panel','panel2','ink2','next-bg','next-ink'].forEach(function(k){R.style.removeProperty('--'+k);});
  if(off){['sun','sun2','spot'].forEach(function(k){R.style.removeProperty('--'+k);});for(var i=0;i<5;i++)R.style.removeProperty('--sky'+i);delete R.dataset.sky;return;}
  var h=hourNow(),skin=R.getAttribute('data-skin')||'2',ph=phase(h);
  R.dataset.sky=ph;
  if(skin==='3'){['sun','sun2','spot'].forEach(function(k){R.style.removeProperty('--'+k);});for(var i=0;i<5;i++)R.style.removeProperty('--sky'+i);return;}
  if(skin==='1'){
    var tw=pick(SKY_TW,h);
    tw.forEach(function(rgb,k){R.style.setProperty('--sky'+k,'rgb('+clampL(rgb,.18).join(',')+')');});
    R.style.setProperty('--sun',hex(tw[2]));
    R.style.setProperty('--sun2',hex(tw[1]));
    return;
  }
  var su=pick(SKY_SUN,h);
  R.style.setProperty('--sun',hex(su[0]));
  R.style.setProperty('--sun2',hex(su[1]));
  R.style.setProperty('--spot',hex(su[3]));
}
paint();setInterval(paint,60000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)paint();});
new MutationObserver(function(){paint();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin']});
window.__haokaFeel={paint:paint,holdActs:Object.keys(HOLD_ACTS),reduced:function(){return !!(RM&&RM.matches);}};
})();
