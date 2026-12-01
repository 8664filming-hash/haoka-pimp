/* 預覽專用：首頁「我的／全隊」、行程三層、人物檢閱。不進正式版、不接行事曆 API。 */
(function(){
if(!window.PIX_PREVIEW) return;
'use strict';

var TEAM=[
  {name:'石頭', aliases:['石頭','張佑維','同事 A'], role:'攝影'},
  {name:'巴西', aliases:['巴西','Louis','詹家維'], role:'企劃'},
  {name:'Bosen', aliases:['Bosen','蔡博森'], role:'編導'},
  {name:'CC', aliases:['CC','C.C.','C.C','林曦'], role:'企劃'},
  {name:'阿包', aliases:['阿包','包承益','承益'], role:'帳務'},
  {name:'Borry', aliases:['Borry','蘇尚珄'], role:'監製'}
];
var STAGES={bid:'標案',preprod:'前製',shoot:'拍攝',post:'後製',handover:'交片',release:'宣傳發行'};
var TITLE_STAGE={
  '地方文化影像徵件':'bid','南灣觀光推廣影片':'bid','南灣半島觀光推廣影片（示意）':'bid',
  '青田食堂形象片':'shoot','廠辦日常紀錄影片':'post','港口工地工程紀錄':'handover',
  '南風回來的那天':'release','產業故事影音案':'bid'
};
var CASE_COLOR={
  'demo-a3':'#C2410C','demo-a10':'#1D4ED8','demo-v1':'#0F766E','demo-v2':'#7C3AED',
  'demo-v3':'#B45309','demo-m1':'#9F1239','demo-a2':'#9A3412','demo-a4':'#1E3A8A',
  'demo-a6':'#3F6B4A','demo-a7':'#8A4A12'
};
var OWNER_AS={ 'Louis':'巴西','詹家維':'巴西','同事 A':'石頭','張佑維':'石頭','Company Claude':'示範操作','蘇尚珄':'Borry','蔡博森':'Bosen','包承益':'阿包','承益':'阿包','林曦':'CC','C.C.':'CC','C.C':'CC' };

var HS={ view:'mine', person:null, moreToday:false };

function A(){ return window.__haokaApp; }
function esc(s){ return A()&&A().esc?A().esc(s):String(s==null?'':s).replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);}); }
function now(){ return A()&&A().tnow?A().tnow():Date.now(); }
function snapHalf(ms){
  var d=new Date(ms), m=d.getMinutes();
  if(m<15) d.setMinutes(0,0,0);
  else if(m<45) d.setMinutes(30,0,0);
  else { d.setHours(d.getHours()+1); d.setMinutes(0,0,0); }
  return d.getTime();
}
function atDays(days,hh,mm){
  mm=mm||0;
  var d=new Date(snapHalf(now())+days*864e5);
  d.setHours(hh,mm,0,0);
  return d.getTime();
}
function dayStart(ms){
  var d=new Date(ms+8*3600e3);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())-8*3600e3;
}
function today0(){ return dayStart(now()); }
function fmtDay(ms){
  var d=new Date(ms+8*3600e3);
  return (d.getUTCMonth()+1)+'/'+d.getUTCDate();
}
function fmtHM(ms){
  var d=new Date(ms+8*3600e3);
  return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');
}
function fmtWhen(ms){
  if(!ms) return '';
  return fmtDay(snapHalf(ms))+' '+fmtHM(snapHalf(ms));
}
function wd(ms){
  return '日一二三四五六'[new Date(ms+8*3600e3).getUTCDay()];
}
function norm(s){ return String(s||'').replace(/[ \t\n\v\f\r]/g,'').toLowerCase(); }
function canon(name){ return OWNER_AS[name]||name||''; }

function teamOf(name){
  var n=canon(name), k=norm(n);
  for(var i=0;i<TEAM.length;i++){
    var p=TEAM[i];
    if(p.name===n||p.aliases.some(function(a){return norm(a)===k||a===name;})) return p;
  }
  return null;
}

function meAliases(){
  var a=A(), out=[];
  if(a&&a.myName){ var n=a.myName(); if(n) out.push(n); }
  var who=a&&a.S&&a.S.who;
  if(who&&who.role) out.push(who.role);
  if(who&&who.aliases) out=out.concat(who.aliases);
  var hasDemo=out.some(function(x){return x==='示範操作'||x==='Company Claude';});
  if(hasDemo) out.push('示範操作','Company Claude');
  var seen={}, r=[];
  out.forEach(function(x){ var k=norm(x); if(x&&!seen[k]){ seen[k]=1; r.push(x); } });
  return r;
}
function isMeName(name){
  var als=meAliases().map(norm);
  return als.indexOf(norm(name))>=0 || als.indexOf(norm(canon(name)))>=0;
}
function aliasesOf(personName){
  if(!personName) return meAliases();
  if(personName==='__me__' || isMeName(personName) && !teamOf(personName)) return meAliases();
  var p=teamOf(personName);
  if(p) return [p.name].concat(p.aliases);
  return [personName, canon(personName)];
}
function nameMatch(owner, aliases){
  if(!owner) return false;
  var als=aliases.map(norm);
  return String(owner).split(/[、，,／/;；&＋+]+/).some(function(p){
    p=p.trim(); if(!p) return false;
    return als.indexOf(norm(p))>=0 || als.indexOf(norm(canon(p)))>=0;
  });
}

function parseAts(title){
  var who=[], re=/[@＠]([^\s@＠/｜|，,、]+)/g, m;
  while((m=re.exec(title||''))) who.push(m[1].replace(/[。．.]+$/,''));
  return who;
}
function eventWho(ev){
  var w=(ev.who||[]).slice();
  parseAts(ev.title).forEach(function(n){ if(w.indexOf(n)<0) w.push(n); });
  return w;
}
function evFor(ev, aliases){
  return eventWho(ev).some(function(n){ return nameMatch(n, aliases); });
}

function isDueEv(ev){
  var t=ev.title||'';
  return ev.tag==='due' || /【[^】]*(截止|繳交|交付)/.test(t) || /交付|繳交/.test(t);
}
function isCaseTimed(ev){
  var t=ev.title||'';
  return ev.tag==='case' || /拍攝|評選|簡報|圈讀/.test(t);
}
function isSideTimed(ev){
  var t=ev.title||'';
  return ev.tag==='side' || /開車|充電|對帳|帳務|行政雜務|取件|送件路上/.test(t);
}

/* 假資料：命名照公司行事曆慣例，不照抄真實事件，不放醫療／私人／外人全名。 */
function ev(title, opt){
  opt=opt||{};
  var who=opt.who||parseAts(title);
  return {
    id:opt.id||('e'+Math.random().toString(36).slice(2,8)),
    title:title, who:who,
    kind:opt.kind||'timed',
    start:opt.start, end:opt.end||opt.start,
    caseId:opt.caseId||null,
    tag:opt.tag||null
  };
}

function buildCal(){
  var E=[];
  /* 多天工作時段 */
  E.push(ev('地方文化計畫書修改＠示範操作',{kind:'block',start:atDays(-2,0),end:atDays(2,23),caseId:'demo-a3',who:['示範操作']}));
  E.push(ev('南灣簡報備料 @巴西 @示範操作',{kind:'block',start:atDays(0,0),end:atDays(1,23),caseId:'demo-a10',who:['巴西','示範操作']}));
  E.push(ev('南風宣發物料整理＠Borry',{kind:'block',start:atDays(0,0),end:atDays(3,23),caseId:'demo-m1',who:['Borry']}));
  E.push(ev('青田食堂場次確認＠石頭',{kind:'block',start:atDays(-1,0),end:atDays(1,23),caseId:'demo-v1',who:['石頭']}));
  E.push(ev('廠辦日常剪輯 @巴西',{kind:'block',start:atDays(0,0),end:atDays(3,23),caseId:'demo-v2',who:['巴西']}));
  E.push(ev('港口驗收文件整理＠CC',{kind:'block',start:atDays(0,0),end:atDays(2,23),caseId:'demo-v3',who:['CC']}));
  E.push(ev('十一月帳務結算＠阿包',{kind:'block',start:atDays(-2,0),end:atDays(1,23),who:['阿包']}));
  E.push(ev('產業故事用印追件＠CC',{kind:'block',start:atDays(-3,0),end:atDays(0,23),caseId:'demo-a2',who:['CC']}));
  E.push(ev('南灣評選題綱改寫＠巴西',{kind:'block',start:atDays(1,0),end:atDays(3,23),caseId:'demo-a10',who:['巴西']}));
  E.push(ev('南風映後逐字稿整理 @Borry @示範操作',{kind:'block',start:atDays(2,0),end:atDays(5,23),caseId:'demo-m1',who:['Borry','示範操作']}));

  /* 期限／交付／繳交 */
  E.push(ev('【繳交 18:00】地方文化計畫書第三章 @示範操作',{kind:'timed',start:atDays(0,18),caseId:'demo-a3',tag:'due',who:['示範操作']}));
  E.push(ev('【截止 12:00】南灣評選簡報資料 @巴西 @示範操作',{kind:'timed',start:atDays(1,12),caseId:'demo-a10',tag:'due',who:['巴西','示範操作']}));
  E.push(ev('【投標截止 17:00】城市觀光短影音標案 @Borry',{kind:'timed',start:atDays(2,17),caseId:'demo-a4',tag:'due',who:['Borry']}));
  E.push(ev('港口工地工程紀錄交付 @CC',{kind:'timed',start:atDays(3,18),caseId:'demo-v3',tag:'due',who:['CC']}));
  E.push(ev('廠辦內部看片繳交 @巴西',{kind:'timed',start:atDays(2,18),caseId:'demo-v2',tag:'due',who:['巴西']}));
  E.push(ev('【截止】青田食堂場地租借確認 @石頭',{kind:'timed',start:atDays(0,15),caseId:'demo-v1',tag:'due',who:['石頭']}));
  E.push(ev('南風宣傳物料交付 @Borry',{kind:'timed',start:atDays(3,18),caseId:'demo-m1',tag:'due',who:['Borry']}));

  /* 今天（尖峰 16～18 筆，含上面的區塊與期限）有時間的事件 */
  E.push(ev('開車去公司 @示範操作',{kind:'timed',start:atDays(0,9),tag:'side',who:['示範操作']}));
  E.push(ev('開車接帶子 @石頭',{kind:'timed',start:atDays(0,9,30),tag:'side',who:['石頭']}));
  E.push(ev('行政對帳 @CC @阿包',{kind:'timed',start:atDays(0,10),tag:'side',who:['CC','阿包']}));
  E.push(ev('充電 @示範操作',{kind:'timed',start:atDays(0,11),tag:'side',who:['示範操作']}));
  E.push(ev('地方文化圈讀 @示範操作',{kind:'timed',start:atDays(0,13),caseId:'demo-a3',tag:'case',who:['示範操作']}));
  E.push(ev('青田食堂拍攝行前 @石頭',{kind:'timed',start:atDays(0,14),caseId:'demo-v1',tag:'case',who:['石頭']}));
  E.push(ev('南灣評選簡報預演 @巴西 @示範操作',{kind:'timed',start:atDays(0,15),caseId:'demo-a10',tag:'case',who:['巴西','示範操作']}));
  E.push(ev('南風宣傳圈讀 @Borry',{kind:'timed',start:atDays(0,16,30),caseId:'demo-m1',tag:'case',who:['Borry']}));
  E.push(ev('取件 @CC',{kind:'timed',start:atDays(0,11,30),tag:'side',who:['CC']}));
  E.push(ev('充電 @石頭',{kind:'timed',start:atDays(0,12,30),tag:'side',who:['石頭']}));

  /* 後三天有時間的 */
  E.push(ev('南灣評選簡報 @巴西 @示範操作',{kind:'timed',start:atDays(1,14),caseId:'demo-a10',tag:'case',who:['巴西','示範操作']}));
  E.push(ev('青田食堂拍攝 @石頭',{kind:'timed',start:atDays(1,9),caseId:'demo-v1',tag:'case',who:['石頭']}));
  E.push(ev('開車去棚 @石頭',{kind:'timed',start:atDays(1,7,30),tag:'side',who:['石頭']}));
  E.push(ev('廠辦圈讀 @巴西',{kind:'timed',start:atDays(2,15),caseId:'demo-v2',tag:'case',who:['巴西']}));
  E.push(ev('南風宣傳簡報 @Borry @示範操作',{kind:'timed',start:atDays(2,16),caseId:'demo-m1',tag:'case',who:['Borry','示範操作']}));
  E.push(ev('港口驗收圈讀 @CC',{kind:'timed',start:atDays(3,10),caseId:'demo-v3',tag:'case',who:['CC']}));
  E.push(ev('開車送帶 @示範操作',{kind:'timed',start:atDays(2,9),tag:'side',who:['示範操作']}));

  /* Bosen、阿包：補齊全隊六人的行程與期限 */
  E.push(ev('原住民族語計畫書改寫＠Bosen',{kind:'block',start:atDays(-1,0),end:atDays(3,23),caseId:'demo-a6',who:['Bosen']}));
  E.push(ev('【截止 17:00】原住民族語計畫書大綱 @Bosen',{kind:'timed',start:atDays(2,17),caseId:'demo-a6',tag:'due',who:['Bosen']}));
  E.push(ev('原住民族語圈讀 @Bosen',{kind:'timed',start:atDays(0,16),caseId:'demo-a6',tag:'case',who:['Bosen']}));
  E.push(ev('防災投標文件整理＠阿包',{kind:'block',start:atDays(0,0),end:atDays(2,23),caseId:'demo-a7',who:['阿包']}));
  E.push(ev('【投標截止 17:00】防災教育宣導影片 @阿包',{kind:'timed',start:atDays(8,17),caseId:'demo-a7',tag:'due',who:['阿包']}));
  return E;
}
var CAL=null;
function cal(){ if(!CAL) CAL=buildCal(); return CAL; }

function windowDays(){
  var t=today0(), out=[], i;
  for(i=0;i<4;i++) out.push(t+i*864e5);
  return out;
}
function overlapsDay(ev, day0){
  var a=dayStart(ev.start), b=dayStart(ev.end||ev.start);
  if(b<a) b=a;
  return a<=day0 && day0<=b;
}
function overlapsWindow(ev, days){
  return days.some(function(d){ return overlapsDay(ev,d); });
}

function dueList(aliases){
  return cal().filter(function(ev){ return evFor(ev,aliases) && isDueEv(ev); })
    .sort(function(a,b){ return a.start-b.start; });
}
function blockList(aliases){
  var days=windowDays();
  return cal().filter(function(ev){ return ev.kind==='block' && evFor(ev,aliases) && overlapsWindow(ev,days); })
    .sort(function(a,b){ return a.start-b.start || a.title.localeCompare(b.title,'zh-Hant'); });
}
function todayTimed(aliases){
  var d0=today0();
  return cal().filter(function(ev){ return ev.kind==='timed' && evFor(ev,aliases) && dayStart(ev.start)===d0 && !isDueEv(ev); })
    .sort(function(a,b){ return a.start-b.start; });
}

function dueLeft(ms){
  var n=ms-now(), abs=Math.abs(n);
  if(n<=0){
    if(abs<3600e3) return '已過';
    if(abs<864e5) return '已過';
    return '已過 ' + Math.round(abs/864e5) + ' 天';
  }
  if(n<3600e3) return '不到 1 小時';
  if(n<864e5) return '剩 ' + Math.round(n/3600e3) + ' 小時';
  return '剩 ' + Math.round(n/864e5) + ' 天';
}

/* v99：截止大字（外觀 3 的「剩幾天」搬進共同結構，老大 12/01）。數字跟 dueLeft 同一套算法，首頁與人物卡不會對不起來 */
function dueBig(ms){
  var n=ms-now(), abs=Math.abs(n);
  if(n<=0) return abs<864e5 ? ['到','期'] : [String(Math.round(abs/864e5)),'天前'];
  if(n<3600e3) return ['<1','小時後'];
  if(n<864e5) return [String(Math.round(n/3600e3)),'小時後'];
  return [String(Math.round(n/864e5)),'天後'];
}
function dueBadge(ms){
  var b=dueBig(ms), left=ms-now();
  return '<span class="day hm-day'+(left<=0?' late':left<=3*864e5?' hot':'')+'" aria-hidden="true"><b class="num">'+esc(b[0])+'</b><span>'+b[1]+'</span></span>';
}

function evColor(ev){ return (ev.caseId&&CASE_COLOR[ev.caseId])||'#6B4E31'; }
function evLabel(title){ return String(title||'').replace(/[@＠][^\s@＠/｜|，,、]+/g,'').replace(/\s+/g,' ').trim(); }

function items(){ var a=A(); return (a&&a.items)?a.items():[]; }
function doingItems(){
  return items().filter(function(it){ return it.status==='doing' && it.progressStatus!=='done'; });
}

function casePhase(it){
  var t=it.shortTitle||it.title||'';
  return STAGES[TITLE_STAGE[t]]||STAGES[TITLE_STAGE[it.title]]||'進行中';
}
function caseStep(it){
  var a=A();
  return (a&&a.curStep)?a.curStep(it):null;
}
function caseProgress(it){
  var a=A(), tot=(a&&a.stepTotal)?a.stepTotal(it):((it.progressSteps||[]).length), idx=(a&&a.curIdx)?a.curIdx(it):0;
  var done=(it.progressSteps||[]).filter(function(s){return s.status==='done'||s.status==='skipped';}).length;
  if(tot) return done+'／'+tot;
  return '—';
}
function caseStuck(it){
  if(it.progressStatus==='blocked'||it.progressState==='blocked'||it.progressBlocker) return it.progressBlocker||it.progressNote||'卡住，原因沒寫';
  var s=caseStep(it);
  if(s&&s.status==='blocked') return s.note||it.progressBlocker||'卡住，原因沒寫';
  return '';
}
function ownerNames(it){
  var s=caseStep(it), out=[];
  if(it.owner) out.push(it.owner);
  if(s&&s.owner) out.push(s.owner);
  (it.progressSteps||[]).forEach(function(st){
    if(st.owner && (st.status==='current'||st.status==='blocked'||st.status==='pending')) out.push(st.owner);
  });
  return out;
}
function caseForPerson(it, aliases){
  if(ownerNames(it).some(function(n){ return nameMatch(n, aliases); })) return true;
  /* 卡片負責人（預覽 CARD 與步驟） */
  return nameMatch(it.progressUpdatedBy||'', aliases);
}
function myCases(aliases){
  return doingItems().filter(function(it){ return caseForPerson(it, aliases); });
}

function nick(name){
  if(window.__pixFaces&&window.__pixFaces.nick) return window.__pixFaces.nick(name);
  return OWNER_AS[name]||name||'';
}
function faceHtml(name, cls){
  var px=(cls&&cls.indexOf('lg')>=0)?52:52;
  if(window.__pixFaces&&window.__pixFaces.faceHtml) return window.__pixFaces.faceHtml(name, px, 'hm-face'+(cls?' '+cls:''));
  return '<span class="hm-face'+(cls?' '+cls:'')+'" aria-hidden="true"></span>';
}
function toggleHTML(sel){
  return '<div class="hm-switch" role="tablist" aria-label="首頁範圍">'+
    '<button type="button" role="tab" class="hm-sw" data-hm="view" data-v="mine" aria-selected="'+(sel==='mine'?'true':'false')+'">我的</button>'+
    '<button type="button" role="tab" class="hm-sw" data-hm="view" data-v="team" aria-selected="'+(sel==='team'?'true':'false')+'">全隊</button>'+
    '</div>';
}

function dueBox(aliases){
  var list=dueList(aliases);
  var h='<section class="hm-sec" aria-label="要交"><div class="hm-h"><h2>要交</h2><small>'+(list.length?list.length+' 件，近的在上':'這幾天沒有要交的')+'</small></div>';
  if(!list.length){ return h+'<p class="hm-empty">沒有寫在你名下的截止或交付。</p></section>'; }
  h+='<ul class="hm-due">';
  list.forEach(function(ev){
    var late=ev.start<=now();
    h+='<li class="hm-due-i'+(late?' late':'')+'" style="--ev:'+evColor(ev)+'">';
    if(ev.caseId) h+='<button type="button" class="hm-go" data-hm="open" data-id="'+esc(ev.caseId)+'">';
    else h+='<div class="hm-go">';
    h+=dueBadge(ev.start);
    h+='<span class="hm-due-x"><span class="hm-due-t">'+esc(evLabel(ev.title))+'</span>';
    /* 沒過期的「剩 N 天」已經是左邊大字，這裡只留給讀屏；過期的照樣寫出來 */
    h+='<span class="hm-due-d"><b>'+esc(fmtWhen(ev.start))+'</b><i'+(late?'':' class="vh"')+'>'+esc(dueLeft(ev.start))+'</i></span></span>';
    h+=(ev.caseId?'</button>':'</div>')+'</li>';
  });
  return h+'</ul></section>';
}

function ganttBox(aliases){
  var days=windowDays(), list=blockList(aliases);
  var h='<section class="hm-sec" aria-label="這幾天在做"><div class="hm-h"><h2>這幾天在做</h2><small>今天起四天，一件一行</small></div>';
  if(!list.length) return h+'<p class="hm-empty">這四天沒有你名下的工作時段。</p></section>';
  h+='<div class="hm-gantt">';
  h+='<div class="hm-gantt-head"><span class="hm-gantt-lab"></span>';
  days.forEach(function(d,i){
    h+='<span class="hm-gantt-d'+(i===0?' on':'')+'">'+(i===0?'今天':fmtDay(d))+'<small>週'+wd(d)+'</small></span>';
  });
  h+='</div>';
  var w0=days[0], w1=days[3]+864e5;
  var span=w1-w0;
  list.forEach(function(ev){
    var a=Math.max(dayStart(ev.start), w0), b=Math.min(dayStart(ev.end)+864e5, w1);
    var left=((a-w0)/span)*100, width=Math.max(8, ((b-a)/span)*100);
    h+='<div class="hm-gantt-row">';
    h+='<div class="hm-gantt-lab" title="'+esc(ev.title)+'">'+esc(evLabel(ev.title))+'</div>';
    h+='<div class="hm-gantt-track">';
    if(ev.caseId) h+='<button type="button" class="hm-bar" data-hm="open" data-id="'+esc(ev.caseId)+'" style="left:'+left+'%;width:'+width+'%;background:'+evColor(ev)+'" aria-label="'+esc(evLabel(ev.title))+'，'+esc(fmtDay(ev.start))+'到'+esc(fmtDay(ev.end))+'"></button>';
    else h+='<span class="hm-bar" style="left:'+left+'%;width:'+width+'%;background:'+evColor(ev)+'"></span>';
    h+='</div></div>';
  });
  return h+'</div></section>';
}

function todayBox(aliases, canExpand){
  var all=todayTimed(aliases);
  var main=all.filter(isCaseTimed);
  var side=all.filter(function(ev){ return !isCaseTimed(ev); });
  var h='<section class="hm-sec" aria-label="今天有時間的"><div class="hm-h"><h2>今天有時間的</h2><small>只列拍攝、評選、簡報、圈讀</small></div>';
  if(!main.length && !side.length) return h+'<p class="hm-empty">今天沒有寫在你名下、跟案子有關的時段。</p></section>';
  if(main.length){
    h+='<ul class="hm-time">';
    main.forEach(function(ev){
      h+='<li class="hm-time-i" style="--ev:'+evColor(ev)+'">';
      if(ev.caseId) h+='<button type="button" class="hm-go" data-hm="open" data-id="'+esc(ev.caseId)+'">';
      else h+='<div class="hm-go">';
      h+='<b>'+esc(fmtHM(ev.start))+'</b><span>'+esc(evLabel(ev.title))+'</span>';
      h+=(ev.caseId?'</button>':'</div>')+'</li>';
    });
    h+='</ul>';
  } else h+='<p class="hm-empty">今天沒有拍攝、評選、簡報或圈讀。</p>';
  if(side.length){
    if(canExpand && HS.moreToday){
      h+='<ul class="hm-time side">';
      side.forEach(function(ev){
        h+='<li class="hm-time-i side"><div class="hm-go"><b>'+esc(fmtHM(ev.start))+'</b><span>'+esc(evLabel(ev.title))+'</span></div></li>';
      });
      h+='</ul>';
      h+='<button type="button" class="hm-more" data-hm="more-today" aria-expanded="true">收起另外 '+side.length+' 件</button>';
    } else {
      h+='<button type="button" class="hm-more" data-hm="more-today" aria-expanded="false">另有 '+side.length+' 件</button>';
    }
  }
  return h+'</section>';
}

function casesBox(aliases, title){
  var list=myCases(aliases).slice().sort(function(a,b){
    var sa=caseStep(a), sb=caseStep(b);
    var da=(sa&&(sa.dueAt||sa.due_at))||a.deadline||Infinity;
    var db=(sb&&(sb.dueAt||sb.due_at))||b.deadline||Infinity;
    return da-db;
  });
  var h='<section class="hm-sec" aria-label="負責的案子"><div class="hm-h"><h2>'+esc(title||'我負責的')+'</h2><small>'+(list.length?list.length+' 案':'這陣子沒有輪到的案子')+'</small></div>';
  if(!list.length) return h+'<p class="hm-empty">現在沒有你負責、還在進行的案子。</p></section>';
  h+='<ul class="hm-cases">';
  list.forEach(function(it){
    var s=caseStep(it), due=s&&(s.dueAt||s.due_at), stuck=caseStuck(it);
    h+='<li><button type="button" class="hm-case" data-hm="open" data-id="'+esc(it.id)+'">';
    h+='<span class="hm-case-t">'+esc(it.shortTitle||it.title)+'</span>';
    h+='<span class="hm-case-m">'+esc(casePhase(it))+' · '+esc(caseProgress(it))+'</span>';
    h+='<span class="hm-case-n">下一步：'+esc((s&&s.name)||'還沒有進行中的步驟')+(due?' · '+esc(fmtWhen(due)):'')+'</span>';
    if(stuck) h+='<span class="hm-case-s">卡住：'+esc(stuck)+'</span>';
    h+='</button></li>';
  });
  return h+'</ul></section>';
}

function stuckBox(aliases){
  var list=myCases(aliases).filter(function(it){ return !!caseStuck(it); });
  var h='<section class="hm-sec" aria-label="卡住的事"><div class="hm-h"><h2>我卡住的</h2><small>'+(list.length?list.length+' 件':'目前沒有')+'</small></div>';
  // v94：沒事收成一行（原則 12，高度不超過 46px）
  if(!list.length) return '<section class="hm-sec hm-sec-line" aria-label="卡住的事"><h2>我卡住的</h2><small>目前沒有</small></section>';
  h+='<ul class="hm-cases">';
  list.forEach(function(it){
    var s=caseStep(it);
    h+='<li><button type="button" class="hm-case stuck" data-hm="open" data-id="'+esc(it.id)+'">';
    h+='<span class="hm-case-t">'+esc(it.shortTitle||it.title)+'</span>';
    h+='<span class="hm-case-s">'+esc(caseStuck(it))+'</span>';
    h+='<span class="hm-case-n">下一步：'+esc((s&&s.name)||'還沒有進行中的步驟')+'</span>';
    h+='</button></li>';
  });
  return h+'</ul></section>';
}

/* v99：肉咖說話列（外觀 1 的說話列搬進共同結構，老大 12/01「說話列看肉咖回覆」）。
   只放跟登入者有關的回覆：回他問的，或他負責的案子。未讀的先；已讀的留 3 天；都沒有就整列不放。 */
var SAY_KEEP=3*864e5, sayTarget=null;
function sayPick(){
  var a=A(); if(!a||!a.replies) return null;
  var als=meAliases(), mine={};
  myCases(als).forEach(function(it){ mine[it.id]=1; });
  var list=a.replies().filter(function(r){
    if(r.itemId && !a.get(r.itemId)) return false;
    if(!(r.asker?nameMatch(r.asker,als):(r.itemId&&mine[r.itemId]))) return false;
    return r.unread || now()-(r.createdAt||0)<SAY_KEEP;
  });
  list.sort(function(x,y){ return (y.unread-x.unread) || ((y.createdAt||0)-(x.createdAt||0)); });
  return list.length?{m:list[0],n:list.filter(function(r){return r.unread;}).length}:null;
}
function sayInner(){
  var p=sayPick(), a=A();
  sayTarget=p?p.m.itemId:null;
  if(!p) return '';
  var m=p.m, it=m.itemId?a.get(m.itemId):null, from=it?(it.shortTitle||it.title):'大聊天';
  return '<button type="button" class="hm-say" data-hm="say">'+a.rkFace('',40)+
    '<span class="hm-say-x"><span class="hm-say-h"><b>肉咖</b>'+(p.n?'<em>'+p.n+' 則新回覆</em>':'')+
    '<small data-rel="'+Number(m.createdAt||0)+'">'+esc(a.relTime(m.createdAt,now()))+'</small></span>'+
    '<span class="hm-say-t">'+esc(m.body)+'</span><span class="hm-say-f">'+esc(from)+'</span></span></button>';
}
function sayBox(){ return '<div id="hm-say">'+sayInner()+'</div>'; }
/* 訊息到了或讀過了，只換這一列，不重畫整頁；正在按這一列時焦點要留住 */
function sayRefresh(){
  var box=document.getElementById('hm-say'), a=A(); if(!box||!a||!a.mountFaces) return;
  var had=box.contains(document.activeElement);
  box.innerHTML=sayInner(); a.mountFaces(box);
  if(had){ var b=box.querySelector('button'); if(b) b.focus({preventScroll:true}); }
}

function scheduleStack(aliases, opts){
  opts=opts||{};
  return dueBox(aliases)+ganttBox(aliases)+todayBox(aliases, opts.expandToday!==false);
}

function foot(){
  var a=A(), hn=0, archN='';
  try{
    if(a&&a.S){
      hn=(a.S.items?items().filter(function(i){return i.status==='snoozed';}).length:0);
      archN=a.S.arch&&a.S.arch.list?a.S.arch.list.length:'';
    }
  }catch(e){}
  var skin=(a&&a.S&&a.S.skin)||2;
  var names={1:'暮光',2:'日炎豹紋',3:'標案時刻表'};
  return '<div class="home-foot">'+
    '<button class="skl" type="button" data-act="open-hold">待決區<b>'+hn+'</b></button>'+
    '<button class="skl" type="button" data-tab="archive">封存'+(archN!==''?'<b>'+archN+'</b>':'')+'</button>'+
    '<button class="skl" type="button" data-act="open-skin"><span>外觀</span><b>'+esc(names[skin]||'')+'</b></button>'+
    '</div>'+
    '<div class="foot"><img alt="好咖 BUDDY PLUS!" src="icons/logo.png?v99"><span>好咖皮條客・示範資料，不會寫入正式資料庫</span></div>';
}

function helloLine(){
  var d=new Date(now()+8*3600e3), hr=d.getUTCHours();
  var name='';
  try{ name=A()&&A().myName?A().myName():''; }catch(e){}
  var hi=hr<11?'早安':hr<18?'午安':'晚安';
  return '<p class="hm-hello">'+(d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日 週'+wd(now())+'・'+hi+(name?'，'+esc(nick(name)):'')+'</p>';
}

function personStats(p){
  var als=aliasesOf(p.name);
  var cases=myCases(als);
  var stuck=cases.filter(function(it){ return !!caseStuck(it); });
  var dues=dueList(als);
  var nearest=null;
  cases.forEach(function(it){
    var s=caseStep(it), t=(s&&(s.dueAt||s.due_at))||it.deadline||null;
    if(t&&(nearest==null||t<nearest)) nearest=t;
  });
  dues.forEach(function(ev){ if(nearest==null||ev.start<nearest) nearest=ev.start; });
  return { n:cases.length, stuck:stuck.length, nearest:nearest };
}

function teamPage(){
  var h=toggleHTML('team')+helloLine();
  h+='<section class="hm-sec" aria-label="全隊"><div class="hm-h"><h2>全隊</h2><small>點一個人看他的行程與案子</small></div>';
  h+='<ul class="hm-people">';
  TEAM.forEach(function(p){
    var st=personStats(p);
    h+='<li><button type="button" class="hm-person" data-hm="person" data-name="'+esc(p.name)+'">';
    h+=faceHtml(p.name);
    h+='<span class="hm-person-t"><b>'+esc(p.name)+'</b><small>'+esc(p.role)+'</small></span>';
    h+='<span class="hm-person-n">進行中 '+st.n+' 案</span>';
    h+='<span class="hm-person-k">卡住 '+st.stuck+' 件</span>';
    h+='<span class="hm-person-d">'+(st.nearest?('最近 '+esc(fmtWhen(st.nearest))+'・'+esc(dueLeft(st.nearest))):'最近沒有期限')+'</span>';
    h+='</button></li>';
  });
  return h+'</ul></section>'+foot();
}

function personPage(name){
  var p=teamOf(name)||{name:name, aliases:[name], face:'', role:''};
  var als=aliasesOf(p.name);
  var h='<div class="hm-top"><button type="button" class="hm-back" data-hm="back-team">返回全隊</button><div class="hm-ttl">'+esc(p.name)+'<small>檢閱頁</small></div></div>';
  h+='<header class="hm-ph">';
  h+=faceHtml(p.name,'lg');
  var st=personStats(p);
  h+='<div><h2>'+esc(p.name)+'</h2><p>'+esc(p.role||'')+'・進行中 '+st.n+' 案・卡住 '+st.stuck+' 件</p></div></header>';
  HS.moreToday=!!HS.moreToday && HS.person===name;
  h+=scheduleStack(als, {expandToday:true});
  h+=casesBox(als, esc(p.name)+'的案子');
  return h+foot();
}

function minePage(){
  var als=meAliases();
  return toggleHTML('mine')+helloLine()+sayBox()+scheduleStack(als, {expandToday:true})+casesBox(als,'我負責的')+stuckBox(als)+foot();
}

function page(){
  var a=A();
  if(a&&a.S&&!a.S.hadData && a.S.net==='loading'){
    return toggleHTML(HS.view)+helloLine()+'<div class="sk"></div><div class="sk"></div><p class="vh" role="status">載入中</p>';
  }
  if(HS.view==='person' && HS.person) return personPage(HS.person);
  if(HS.view==='team') return teamPage();
  return minePage();
}

function render(){
  var a=A();
  if(a&&a.renderAll) a.renderAll();
  else {
    var main=document.getElementById('main');
    if(main) main.innerHTML=page();
  }
}

function onHm(e){
  var el=e.target.closest&&e.target.closest('[data-hm]');
  if(!el) return;
  var act=el.dataset.hm;
  if(act==='view'){
    HS.view=el.dataset.v==='team'?'team':'mine';
    HS.person=null; HS.moreToday=false;
    e.preventDefault(); render(); return;
  }
  if(act==='person'){
    HS.view='person'; HS.person=el.dataset.name; HS.moreToday=false;
    e.preventDefault(); render(); return;
  }
  if(act==='back-team'){
    HS.view='team'; HS.person=null; HS.moreToday=false;
    e.preventDefault(); render(); return;
  }
  if(act==='more-today'){
    HS.moreToday=!HS.moreToday;
    e.preventDefault(); render(); return;
  }
  if(act==='say'){
    e.preventDefault();
    if(sayTarget&&window.__pixProj&&window.__pixProj.openChat) window.__pixProj.openChat(sayTarget);
    else if(A()&&A().openChat) A().openChat();
    return;
  }
  if(act==='open'){
    var id=el.dataset.id;
    e.preventDefault();
    if(window.__pixProj&&window.__pixProj.open) window.__pixProj.open(id);
    else if(A()&&A().openProj) A().openProj(id);
    return;
  }
}

document.addEventListener('click', onHm);
window.__pixHome={
  page:page, state:function(){return HS;}, set:function(p){ Object.assign(HS,p||{}); },
  cal:cal, meAliases:meAliases, say:sayRefresh
};
})();
