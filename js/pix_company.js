/* 預覽專用：首頁「每個人在忙什麼」。照卡片專案頁內容結構 v2 第 1.5 節。不進正式版、不動資料庫。
   第 8 節先照建議 A：手上幾張＝自己負責的，加上下一步輪到自己的，同一張只算一次。 */
(function(){
if(!window.PIX_PREVIEW) return;
'use strict';
function snapHalf(ms){ var d=new Date(ms), m=d.getMinutes(); if(m<15) d.setMinutes(0,0,0); else if(m<45) d.setMinutes(30,0,0); else { d.setHours(d.getHours()+1); d.setMinutes(0,0,0);} return d.getTime(); }
function atDays(days,hh,mm){ mm=mm||0; var d=new Date(snapHalf(Date.now())+days*864e5); d.setHours(hh,mm,0,0); return d.getTime(); }


var STAGES=[
  {id:'bid',name:'標案',skip:'可略過'},
  {id:'preprod',name:'前製'},
  {id:'shoot',name:'拍攝'},
  {id:'post',name:'後製'},
  {id:'handover',name:'交片'},
  {id:'release',name:'宣傳發行'}
];
var COLORS={示範操作:'#C2410C',Louis:'#1D4ED8',CC:'#0F766E','同事 A':'#7C3AED',Borry:'#9F1239',肉咖:'#B45309'};
var PEOPLE=[
  {name:'示範操作',role:'製作'},
  {name:'Louis',role:'企劃'},
  {name:'同事 A',role:'攝影'},
  {name:'CC',role:'行政'},
  {name:'Borry',role:'監製'},
  {name:'肉咖',role:'助手'}
];
/* 進行中的示範案。預覽全部是示意資料，正式版總覽會排除 is_demo。 */
var CASES=[
  {id:'demo-a3',name:'地方文化影像徵件',phase:'bid',owner:'示範操作',nextOwner:'示範操作',next:'撰寫計畫書',nextDue:atDays(-1,15),stuck:'',done:2,total:7,fromTender:true,updated:snapHalf(Date.now()-30*3600e3)},
  {id:'demo-a10',name:'南灣觀光推廣影片',phase:'bid',owner:'Louis',nextOwner:'Louis',next:'準備評選簡報',nextDue:atDays(2,18),stuck:'',done:5,total:7,fromTender:true,updated:snapHalf(Date.now()-3*3600e3)},
  {id:'demo-v1',name:'青田食堂形象片',phase:'shoot',owner:'同事 A',nextOwner:'同事 A',next:'現場拍攝',nextDue:atDays(1,14),stuck:'明天場地還沒收文',done:1,total:4,fromTender:false,updated:snapHalf(Date.now()-4*3600e3)},
  {id:'demo-v2',name:'廠辦日常紀錄影片',phase:'post',owner:'Louis',nextOwner:'Louis',next:'內部看片',nextDue:atDays(2,18),stuck:'',done:2,total:6,fromTender:false,updated:snapHalf(Date.now()-8*3600e3)},
  {id:'demo-v3',name:'港口工地工程紀錄',phase:'handover',owner:'CC',nextOwner:'CC',next:'確認客戶驗收',nextDue:atDays(5,18),stuck:'',done:4,total:5,fromTender:false,updated:snapHalf(Date.now()-6*3600e3)},
  {id:'demo-m1',name:'南風回來的那天',phase:'release',owner:'Borry',nextOwner:'Borry',next:'宣傳活動',nextDue:atDays(3,18),nearestDue:atDays(3,18),stuck:'',done:3,total:7,fromTender:false,updated:snapHalf(Date.now()-2*3600e3),events:['週六 14:00 華山光點映後座談','下週六 19:00 高雄電影館映後座談']}
];
var TITLE_STAGE={};
CASES.forEach(function(c){TITLE_STAGE[c.name]=c.phase;});
TITLE_STAGE['南灣半島觀光推廣影片（示意）']='bid';
TITLE_STAGE['115 年度業務宣導影片']='bid';
TITLE_STAGE['島嶼故事館形象影片']='bid';
TITLE_STAGE['城市觀光短影音標案']='bid';
TITLE_STAGE['品牌年度形象提案']='preprod';

var filt={phases:[], people:[], stuck:'all', due7:false};
var openPeople={};
var DUE7=168*3600e3;

function stg(id){return STAGES.filter(function(s){return s.id===id})[0]||STAGES[0];}
function chip(id){var s=stg(id);return '<span class="stg stg-'+id+'">'+s.name+(s.skip?' · '+s.skip:'')+'</span>';}
function av(name){var c=COLORS[name]||'#6B4E31';var ch=/^[A-Za-z]/.test(name)?name[0].toUpperCase():name[0]; return '<span class="pix-av" style="background:'+c+'">'+ch+'</span>';}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);});}
function fmtDue(ms){
  if(!ms) return '還沒定期限';
  var d=new Date(ms+8*3600e3), now=Date.now();
  var lab=(d.getUTCMonth()+1)+'/'+d.getUTCDate();
  if(ms<=now) return lab+'（逾期）';
  var days=Math.round((ms-now)/864e5);
  return lab+'（剩 '+days+' 天）';
}
function nearest(c){return c.nearestDue||c.nextDue||null;}
function isStuck(c){return !!c.stuck;}
function isOverdue(c){var n=nearest(c); return !!(n&&n<=Date.now());}
function inDue7(c){var n=nearest(c); if(!n) return false; return n<=Date.now()+DUE7;}
function involved(c, name){
  var tags=[];
  if(c.owner===name) tags.push('負責');
  if(c.nextOwner===name) tags.push('輪到');
  return tags;
}
function passCase(c){
  if(filt.phases.length && filt.phases.indexOf(c.phase)<0) return false;
  if(filt.stuck==='yes' && !isStuck(c)) return false;
  if(filt.stuck==='no' && isStuck(c)) return false;
  if(filt.due7 && !inDue7(c)) return false;
  if(filt.people.length){
    var hit=filt.people.some(function(n){return involved(c,n).length;});
    if(!hit) return false;
  }
  return true;
}
function casesOf(name, list){
  return list.filter(function(c){return involved(c,name).length;});
}
function clock(){
  var d=new Date(Date.now()+8*3600e3);
  return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');
}

function renderOv(){
  var box=document.getElementById('pix-ov'); if(!box) return;
  var list=CASES.filter(passCase);
  var allDoing=CASES; // 總結列在沒篩選時用全部；有篩選時依篩選後重算
  var pool=list;
  var stuckN=pool.filter(isStuck).length;
  var dueN=pool.filter(inDue7).length;
  var overN=pool.filter(isOverdue).length;
  var me='示範操作';

  var stageBtns=STAGES.map(function(s){
    var on=filt.phases.indexOf(s.id)>=0;
    var n=CASES.filter(function(c){return c.phase===s.id && passCase(Object.assign({},c,{phase:c.phase}));}).length;
    // count in current other filters but this phase
    var n2=CASES.filter(function(c){
      var save=filt.phases; filt.phases=[s.id]; var ok=passCase(c); filt.phases=save; return ok;
    }).length;
    return '<button type="button" data-f="phase" data-v="'+s.id+'" aria-pressed="'+on+'">'+s.name+(n2?' '+n2:'')+'</button>';
  }).join('');
  var peopleBtns=PEOPLE.map(function(p){
    var on=filt.people.indexOf(p.name)>=0;
    return '<button type="button" data-f="people" data-v="'+esc(p.name)+'" aria-pressed="'+on+'">'+esc(p.name)+'</button>';
  }).join('');

  var people=PEOPLE.map(function(p){
    var mine=casesOf(p.name, pool);
    var allMine=casesOf(p.name, CASES);
    var own=mine.filter(function(c){return c.owner===p.name;}).length;
    var turn=mine.filter(function(c){return c.nextOwner===p.name;}).length;
    var phases={};
    mine.forEach(function(c){phases[c.phase]=(phases[c.phase]||0)+1;});
    var phaseTxt=STAGES.filter(function(s){return phases[s.id];}).map(function(s){return s.name+' '+phases[s.id];}).join('・');
    var dues=mine.map(nearest).filter(Boolean).sort(function(a,b){return a-b;});
    var near=dues[0]||null;
    var nearC=mine.filter(function(c){return nearest(c)===near;})[0];
    var stucks=mine.filter(isStuck);
    var overdue=mine.some(isOverdue);
    var sort={
      stuck:stucks.length?0:1,
      over:overdue?0:1,
      due:near||Infinity,
      empty:mine.length?0:1,
      name:p.name
    };
    return {p:p, mine:mine, own:own, turn:turn, phaseTxt:phaseTxt, near:near, nearC:nearC, stucks:stucks, overdue:overdue, sort:sort, allMine:allMine};
  });
  people.sort(function(a,b){
    return a.sort.stuck-b.sort.stuck || a.sort.over-b.sort.over || (a.sort.due-b.sort.due) || a.sort.empty-b.sort.empty || a.sort.name.localeCompare(b.sort.name,'zh-Hant');
  });

  // default expand stuck/overdue people once
  people.forEach(function(x){
    if(openPeople[x.p.name]==null && (x.stucks.length||x.overdue)) openPeople[x.p.name]=true;
  });

  var summary='<div class="pix-sum">'+
    '<button type="button" data-f="sum" data-v="all">進行中 '+pool.length+' 案</button>・'+
    '<button type="button" data-f="sum" data-v="stuck">卡住 '+stuckN+'</button>・'+
    '<button type="button" data-f="sum" data-v="due7">7 天內到期 '+dueN+(overN?'（含逾期 '+overN+'）':'')+'</button>'+
    '<span class="pix-upd">'+clock()+' 更新</span>'+
    '<button type="button" class="pix-new" data-f="new">＋ 新案子</button></div>';

  var filters='<div class="pix-filters" aria-label="總覽篩選">'+
    '<div class="pix-fg"><span>階段</span>'+stageBtns+'</div>'+
    '<div class="pix-fg"><span>人</span>'+peopleBtns+'</div>'+
    '<div class="pix-fg"><span>卡住</span>'+
      '<button type="button" data-f="stuck" data-v="all" aria-pressed="'+(filt.stuck==='all')+'">全部</button>'+
      '<button type="button" data-f="stuck" data-v="yes" aria-pressed="'+(filt.stuck==='yes')+'">只看卡住</button>'+
      '<button type="button" data-f="stuck" data-v="no" aria-pressed="'+(filt.stuck==='no')+'">只看沒卡住</button></div>'+
    '<div class="pix-fg"><span>期限</span>'+
      '<button type="button" data-f="due7" data-v="1" aria-pressed="'+!!filt.due7+'">7 天內到期（含逾期）</button></div>'+
    ((filt.phases.length||filt.people.length||filt.stuck!=='all'||filt.due7)?'<button type="button" class="pix-clear" data-f="clear">清除篩選</button>':'')+
    '</div>';

  function personCard(x){
    var you=x.p.name===me?'（你）':'';
    var open=!!openPeople[x.p.name];
    var how='';
    if(!x.mine.length) how='<p class="pix-empty">手上沒有進行中的案子。這只代表面板上沒有，不代表這個人沒在忙。</p>';
    else {
      how='<p class="pix-stat">手上 '+x.mine.length+' 案（負責 '+x.own+'・輪到 '+x.turn+'）'+(x.phaseTxt?'　'+x.phaseTxt:'')+'</p>';
      how+='<p class="pix-stat">最近期限：'+(x.near? (fmtDue(x.near)+(x.nearC?' · '+esc(x.nearC.next||'')+' · '+esc(x.nearC.name):'')) :'都還沒定期限')+'</p>';
      if(x.stucks.length){
        how+='<p class="pix-stuck">卡住 '+x.stucks.length+'：'+esc(x.stucks[0].name)+'，'+esc(x.stucks[0].stuck)+(x.stucks.length>1?'　另 '+(x.stucks.length-1)+' 案卡住':'')+'</p>';
      }
    }
    var cases='';
    if(open && x.mine.length){
      cases='<ul class="pix-cases">'+x.mine.map(function(c){
        var tags=involved(c,x.p.name);
        var due=c.nextDue?fmtDue(c.nextDue):'還沒定期限';
        return '<li><button type="button" data-act="open-progress" data-id="'+esc(c.id)+'">'+
          '<b>'+esc(c.name)+'</b>'+chip(c.phase)+
          '<span class="pix-role">'+esc(tags.join('・'))+'</span>'+
          '<span class="pix-pg">'+esc(stg(c.phase).name)+' '+c.done+'／'+c.total+' 步</span>'+
          '<span>下一步：'+esc(c.next)+'（'+(c.nextOwner||c.owner||'還沒指定')+'） · '+esc(due)+'</span>'+
          (c.stuck?'<em>卡住：'+esc(c.stuck)+'</em>':'')+
          (c.events&&c.events.length?'<ul class="pix-events">'+c.events.map(function(e){return '<li>'+esc(e)+'</li>';}).join('')+'</ul>':'')+
          '</button></li>';
      }).join('')+'</ul>';
    }
    return '<article class="pix-person'+(x.stucks.length?' is-stuck':'')+'" data-name="'+esc(x.p.name)+'">'+av(x.p.name)+
      '<div><button type="button" class="pix-who" data-f="tog" data-v="'+esc(x.p.name)+'" aria-expanded="'+open+'">'+
      '<span class="who"><b>'+esc(x.p.name)+you+'</b><i>'+esc(x.p.role)+'</i></span></button>'+
      how+cases+'</div></article>';
  }

  var body;
  if(!CASES.length) body='<p class="sub">沒有進行中的案子。</p>';
  else if(!people.some(function(x){return x.mine.length;}) && (filt.phases.length||filt.people.length||filt.stuck!=='all'||filt.due7))
    body='<p class="sub">篩選後沒有結果。</p><button type="button" class="pix-clear" data-f="clear">清除篩選</button>';
  else body='<div class="pix-grid">'+people.map(personCard).join('')+'</div>';

  box.innerHTML='<h2>每個人在忙什麼</h2>'+
    '<p class="sub">同一張卡從標案走到宣傳發行；標案可略過。不是標案來的案從前製開始。預覽示意資料也列入，方便查看。</p>'+
    summary+filters+body;

  box.querySelectorAll('[data-f]').forEach(function(b){
    b.addEventListener('click',function(e){
      e.preventDefault(); e.stopPropagation();
      var f=b.getAttribute('data-f'), v=b.getAttribute('data-v');
      if(f==='phase'){
        var i=filt.phases.indexOf(v); if(i>=0) filt.phases.splice(i,1); else filt.phases.push(v);
      } else if(f==='people'){
        var j=filt.people.indexOf(v); if(j>=0) filt.people.splice(j,1); else filt.people.push(v);
      } else if(f==='stuck'){ filt.stuck=v; }
      else if(f==='due7'){ filt.due7=!filt.due7; }
      else if(f==='clear'){ filt={phases:[], people:[], stuck:'all', due7:false}; }
      else if(f==='sum'){
        if(v==='stuck'){ filt.stuck='yes'; filt.due7=false; }
        else if(v==='due7'){ filt.due7=true; filt.stuck='all'; }
        else { filt={phases:[], people:[], stuck:'all', due7:false}; }
      } else if(f==='tog'){ openPeople[v]=!openPeople[v]; }
      else if(f==='new'){ var t=document.getElementById('toast'); if(window.__haokaApp&&window.__haokaApp.toast) window.__haokaApp.toast('這個功能還沒開通，不能假裝存好了',{bad:true}); else if(t){ t.hidden=false;t.className='show';t.innerHTML='<span class="sbp">這個功能還沒開通</span>'; } }
      renderOv();
    });
  });
}

var painting=false;
function ensureOv(){
  var main=document.getElementById('main'); if(!main) return;
  var home=main.querySelector('.hero');
  var exists=document.getElementById('pix-ov');
  if(!home){ if(exists) exists.remove(); return; }
  if(!exists){
    exists=document.createElement('section');
    exists.id='pix-ov'; exists.className='pix-ov';
    exists.setAttribute('aria-label','每個人在忙什麼');
    var next=main.querySelector('.next');
    var hero=main.querySelector('.hero');
    var ref=null;
    if(next && next.parentNode===main) ref=next.nextSibling;
    else if(hero && hero.parentNode===main) ref=hero.nextSibling;
    if(ref && ref.parentNode===main) main.insertBefore(exists, ref);
    else main.appendChild(exists);
  }
  if(!exists.dataset.ready){ exists.dataset.ready='1'; renderOv(); }
}
function decorate(){
  var map=TITLE_STAGE;
  document.querySelectorAll('.it b, .itcard .ttl, .card .ttl, .next b').forEach(function(el){
    if(el.querySelector('.stagechip')) return;
    var raw=(el.textContent||'').trim();
    var key=Object.keys(map).filter(function(k){return raw.indexOf(k)!==-1;})[0];
    if(!key) return;
    var s=document.createElement('span');
    s.className='stagechip';
    s.innerHTML=chip(map[key]).replace(' · 可略過','');
    el.appendChild(s);
  });
}
function tick(){ if(painting) return; painting=true; try{ /* 首頁改由 pix_home 承接，不再插入舊總覽 */ decorate(); } finally{ painting=false; } }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',tick);
else tick();
new MutationObserver(function(){ tick(); }).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
var n=0, it=setInterval(function(){ tick(); if(++n>20) clearInterval(it); }, 400);
window.__pixOverview={render:renderOv, CASES:CASES};
})();
