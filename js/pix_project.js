/* 預覽專用：點進卡片後的專案頁。結構照《好咖卡片專案頁內容結構 v1》第 2 節。
   第 8 節五題先全部照建議 A。不進正式版、不寫正式資料庫。 */
(function(){
if(!window.PIX_PREVIEW) return;
'use strict';

var OPEN_ACTS={ 'open-card':1,'open-progress':1,'open-hot':1,'fu-card':1,'dive':1 };
var ST={pending:'還沒開始',current:'進行中',done:'完成',skipped:'略過',blocked:'卡住'};
var OUT={won:'得標／核定',lost:'未得標',submitted:'已送件結案',withdrawn:'作廢'};
var LANE={tender:'政府標案',grant:'補助徵件',pitch:'企劃提案',watch:'盯案後續'};
var STAGES={bid:'標案',preprod:'前製',shoot:'拍攝',post:'後製',handover:'交片',release:'宣傳發行'};
var STAGE_ORDER=['bid','preprod','shoot','post','handover','release'];
var TITLE_STAGE={
  '地方文化影像徵件':'bid','南灣觀光推廣影片':'bid','南灣半島觀光推廣影片（示意）':'bid',
  '城市觀光短影音標案':'bid','115 年度業務宣導影片':'bid','島嶼故事館形象影片':'bid',
  '社區營造成果影片':'release','品牌年度形象提案':'preprod','青田食堂形象片':'shoot',
  '廠辦日常紀錄影片':'post','港口工地工程紀錄':'handover','南風回來的那天':'release',
  '藝文季宣傳影片':'bid','115 年內容開發補助（紀實影像）':'bid','紀錄片創作補助':'bid',
  '2027 春季旅遊宣傳合作企劃':'preprod','簡介影片，公開徵求參考資料':'bid'
};
var CARD_META={
  'demo-a3':{phase:'bid',owner:'示範操作',past:[],stages:['bid','preprod','shoot','post','handover']},
  'demo-a10':{phase:'bid',owner:'巴西',past:[],stages:['bid','preprod','shoot','post','handover']},
  'demo-v1':{phase:'shoot',owner:'石頭',stages:['preprod','shoot','post','handover'],past:[{phase:'preprod',at:atDays(-3,18),who:'石頭',note:'開拍前確認完成'}]},
  'demo-v2':{phase:'post',owner:'巴西',stages:['preprod','shoot','post','handover'],past:[{phase:'preprod',at:atDays(-40,18),who:'巴西',note:'腳本通過'},{phase:'shoot',at:atDays(-20,18),who:'石頭',note:'拍完，無補拍'}]},
  'demo-v3':{phase:'handover',owner:'CC',stages:['preprod','shoot','post','handover'],past:[{phase:'preprod',at:atDays(-90,18),who:'CC',note:''},{phase:'shoot',at:atDays(-50,18),who:'石頭',note:''},{phase:'post',at:atDays(-14,18),who:'巴西',note:'定剪完成'}]},
  'demo-m1':{phase:'release',owner:'Borry',stages:['preprod','shoot','post','handover','release'],past:[{phase:'preprod',at:atDays(-300,18),who:'Borry',note:'不是標案，從前製開始'},{phase:'shoot',at:atDays(-200,18),who:'石頭',note:''},{phase:'post',at:atDays(-80,18),who:'巴西',note:''},{phase:'handover',at:atDays(-30,18),who:'CC',note:'已交片並上映'}]}
};
function phaseOf(it){ var m=CARD_META[it.id]; if(m&&m.phase) return m.phase; return TITLE_STAGE[it.title]||TITLE_STAGE[it.shortTitle]||((it.status==='new'||it.status==='snoozed')?'bid':'preprod'); }
function ownerOf(it){ var m=CARD_META[it.id]; return (m&&m.owner)||''; }
function pastOf(it){ var m=CARD_META[it.id]; return (m&&m.past)||[]; }
var LOCK_KEYS=['pay_approval','bid_fetch','seal_submit','seal_and_bid','submit','qualify','pitch_prep','pitch_present','await_opening','under_review','result'];
var state={id:null,chat:false,menu:false,edit:null,open:{},moreCmt:false,moreEv:false,draft:null,saved:null,cmtDraft:'',track:null,stuckKey:null};
var trackTimer=null;
function clearTrackTimer(){ if(trackTimer){ clearTimeout(trackTimer); trackTimer=null; } }

function A(){return window.__haokaApp;}
function esc(s){return A()&&A().esc?A().esc(s):String(s==null?'':s).replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);});}
function item(){var a=A();return (a&&state.id)?a.get(state.id):null;}
function nm(it){return (it.shortTitle||it.title||'未命名').slice(0,18);}
function kindOf(it){
  if(it.progressStatus==='done') return 'closed';
  if(it.status==='doing') return 'doing';
  return 'inbox';
}
function isExpanded(key, def){
  if(Object.prototype.hasOwnProperty.call(state.open,key)) return !!state.open[key];
  return !!def;
}
function setOpen(key, on){state.open[key]=on; paint();}
function fmtWhen(ms){
  if(!ms) return '';
  var d=new Date(snapHalf(ms)+8*3600e3);
  return (d.getUTCMonth()+1)+'/'+d.getUTCDate()+' '+String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');
}
function rel(ms){
  var a=A();
  if(a&&a.relTime) return a.relTime(ms);
  var n=Date.now()-ms, m=Math.round(n/60000);
  if(m<1) return '剛才';
  if(m<60) return m+' 分鐘前';
  if(m<1440) return Math.round(m/60)+' 小時前';
  return Math.round(m/1440)+' 天前';
}
function now(){return (A()&&A().tnow)?A().tnow():Date.now();}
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
function nick(name){
  if(window.__pixFaces&&window.__pixFaces.nick) return window.__pixFaces.nick(name);
  return name||'';
}
function avHtml(name, px){
  px=px||32;
  if(window.__pixFaces&&window.__pixFaces.faceHtml) return window.__pixFaces.faceHtml(name, px, 'pj-av');
  return '<span class="pj-av pj-av-empty" title="'+esc(nick(name)||'還沒指定')+'"></span>';
}

/* ---- 示意資料：同事留言、手動連結、交付日、額外追蹤（第 8 節 A：留言與肉咖分開、附件只存連結） ---- */
var MOCK={
  delivery:{
    'demo-a3': atDays(90,18),
    'demo-a5': atDays(20,18),
    'demo-t1': atDays(120,18)
  },
  comments:{
    'demo-a3':[
      {id:'c0',author:'示範操作',body:'資料夾裡已放計畫書草稿 v2，第三章還是空的。',at:atDays(-2,15),reply:null},
      {id:'c1',author:'巴西',body:'第三章我先看過大綱，數據那節要補來源。',at:atDays(-1,12),reply:null},
      {id:'c2',author:'示範操作',body:'來源我下午補，先放徵件辦法附件。',at:atDays(-1,15,30),reply:'c1'},
      {id:'c3',author:'CC',body:'用印要排星期三，計畫書先送到我這。',at:atDays(0,9,30),reply:null}
    ]
  },
  files:{
    'demo-a3':[
      {kind:'需求書',name:'徵件辦法（示意）',url:'https://example.com/demo/guide',who:'系統帶入',at:atDays(-10,18)},
      {kind:'提案檔',name:'計畫書草稿 v2',url:'https://example.com/demo/plan-v2',who:'示範操作',at:atDays(-2,18)}
    ]
  },
  events:{
    'demo-a3':[
      {at:atDays(-1,10),actor:'示範操作',action:'把這張卡排進進行中',detail:'入口：預覽示意'},
      {at:atDays(-1,12),actor:'巴西',action:'留言',detail:'談計畫書第三章'},
      {at:atDays(0,9),actor:'示範操作',action:'更新目前步驟備註',detail:'計畫書第三章還沒寫完'}
    ]
  },
  follow:{
    'demo-a3':[
      {id:'pf1',title:'內審',owner:'巴西',due_at:atDays(-1,18),status:'open',note:'第三章補完再審'}
    ]
  },
  milestones:{
    'demo-a3':[
      {name:'內審', at:atDays(-1,15)}
    ],
    'demo-m1':[
      {name:'內審', at:atDays(-90,15)},
      {name:'A copy', at:atDays(-50,14)},
      {name:'B copy', at:atDays(-30,18)},
      {name:'Final', at:atDays(-20,18)},
      {name:'上線', at:atDays(-10,19)}
    ]
  }
};

MOCK.trackHits={
  'demo-a3':{at:1, what:'計畫書草稿 v3', source:'Google Drive', when:atDays(-2,18)},
  'demo-m1':{at:2, what:'台北場座位表與流程 v2', source:'NAS', when:atDays(-1,16)}
};

function commentsOf(id){return (MOCK.comments[id]||[]).slice().sort(function(a,b){return a.at-b.at;});}
function filesOf(id){return MOCK.files[id]||[];}
function eventsOf(id){
  var a=A(), real=a&&a.eventsOf&&a.eventsOf(id);
  if(real&&real.list&&real.list.length) return real.list;
  return MOCK.events[id]||[];
}
function followOf(id){
  var a=A(), real=a&&a.fuOf&&a.fuOf(id);
  if(real&&real.length) return real;
  return MOCK.follow[id]||[];
}

function situation(it){
  var k=kindOf(it);
  if(k==='closed') return {k:k, expand:{head:1,now:0,due:0,steps:0,basic:0,files:0,cmt:0,bid:0,fu:0,judge:0,log:0,admin:0,close:1}};
  if(k==='doing') return {k:k, expand:{head:1,now:1,due:1,steps:1,basic:0,files:0,cmt:1,bid:0,fu:0,judge:0,log:0,admin:0}};
  return {k:k, expand:{head:1,now:0,due:1,steps:0,basic:0,files:0,cmt:0,bid:0,fu:0,judge:1,log:0,admin:0}};
}

function statusBits(it){
  var bits=[], k=kindOf(it), a=A();
  if(it.isDemo) bits.push(['示意資料','']);
  if(k==='inbox') bits.push([it.status==='snoozed'?'暫存中':'待看','']);
  else if(k==='closed') bits.push([OUT[it.progressOutcome]||'已完成','on']);
  else {
    var pv=a&&a.pv?a.pv(it):{k:it.progressStatus,badge:it.progressStatus};
    var lab=({active:'進行中',blocked:'卡住',overdue:'這步逾期',queued:'建立工作區中',failed:'流程失敗',done:'已完成'})[it.progressStatus]||'進行中';
    if(pv&&pv.badge) lab=pv.badge;
    bits.push([lab, it.progressStatus==='blocked'||it.progressStatus==='overdue'?'warn':(it.progressStatus==='failed'?'bad':'')]);
  }
  /* v2：頁首不放籃子或類型。階段改走階段條。 */
  if(a&&a.submitted&&a.submitted(it)&&k==='doing') bits.push(['已送件','']);
  return bits;
}
function statusLine(it){
  var k=kindOf(it), a=A();
  if(k==='closed') return '結案結果：'+(OUT[it.progressOutcome]||'已完成')+(it.progressNote?'。'+it.progressNote:'');
  if(it.progressStatus==='failed') return '資料夾或流程失敗。請找管理員處理。'+(it.folderError||it.progressBlocker||'');
  if(it.progressStatus==='blocked'||it.progressBlocker) return '卡住：'+(it.progressBlocker||it.progressNote||'還沒寫原因');
  var s=a&&a.curStep?a.curStep(it):null;
  if(k==='inbox') return it.firstStep?('建議的第一步：'+it.firstStep):'按「要做」之後才會建立步驟。';
  if(s){
    var you=a&&a.ownerIsMe&&a.ownerIsMe(s);
    var t='現在是第 '+( (a.curIdx?a.curIdx(it):0)+1 )+' 步，共 '+(a.stepTotal?a.stepTotal(it):(it.progressSteps||[]).length)+' 步：'+s.name;
    t+='。負責人：'+(s.owner?nick(s.owner):'還沒指定');
    if(you) t+='（輪到你）';
    if(s.due_at||s.dueAt){
      var due=s.due_at||s.dueAt;
      t+= due<=now()? '。這步已逾期。':'。這步期限 '+fmtWhen(due)+'。';
    }
    return t;
  }
  return it.progressNote||'進行中。';
}

function hd(key, title, summary, exp, req){
  var on=isExpanded(key, exp);
  return '<section class="pj-sec" data-sec="'+key+'"><button class="pj-hd" type="button" data-pj="tog" data-k="'+key+'" aria-expanded="'+(on?'true':'false')+'"><b>'+title+(req?'<span class="pj-req">'+esc(req)+'</span>':'')+'</b><i>'+summary+'</i></button><div class="pj-bd">';
}
function end(){return '</div></section>';}

function dueLeft(ms, quiet){
  if(!ms || quiet) return '';
  if(ms<=now()) return '已過';
  var left=ms-now(), a=A();
  return '剩 '+(a&&a.shortLeft?a.shortLeft(left):Math.round(left/864e5)+' 天');
}
function dueLine(name, dateTxt, extra){
  extra=extra||{};
  var meta=[];
  if(extra.tag) meta.push('<span class="pj-tag">'+esc(extra.tag)+'</span>');
  if(extra.left) meta.push('<span>'+esc(extra.left)+'</span>');
  if(extra.hot) meta.push('<span class="pj-mark">最近</span>');
  return '<div class="pj-row'+(extra.hot?' hot':'')+(extra.cls?' '+extra.cls:'')+'">'+
    '<div class="pj-rleft"><div class="pj-rname">'+esc(name)+'</div>'+(meta.length?'<div class="pj-rmeta">'+meta.join('')+'</div>':'')+'</div>'+
    '<div class="pj-rdate">'+esc(dateTxt||'還沒定期限')+'</div></div>';
}
function dueRows(it){
  var a=A(), rows=[], hottest=null, hotKey=null;
  function add(key,name,ms,empty,opt){
    opt=opt||{};
    rows.push({key:key,name:name,ms:ms||null,date:ms?fmtWhen(ms):(empty||'還沒定期限'),tag:opt.tag||'',quiet:!!opt.quiet});
  }
  var sent=a&&a.submitted&&a.submitted(it);
  var ph=phaseOf(it);
  if(ph==='bid') add('dl','截標或送件', it.deadline, it.deadlineText||'沒寫截止日', {quiet:!!sent});
  else if(it.deadline) add('dl','截標或送件', it.deadline, '', {tag:'已過標案階段', quiet:true});
  var deliv=it.deliveryAt||MOCK.delivery[it.id]||null;
  add('dv','交付', deliv, '還沒寫交付日', {});
  var stones=(MOCK.milestones[it.id]||[]).slice().sort(function(a,b){return (a.at||0)-(b.at||0);});
  stones.forEach(function(m,i){ add('ms'+i, m.name, m.at, '還沒定期限', {}); });
  (it.progressSteps||[]).forEach(function(s,i){
    var k=s.key||'', due=s.dueAt||s.due_at;
    if(!due) return;
    if(k.indexOf('screening_')===0 || k==='release_event') add('ev'+i, s.name, due, '', {});
  });
  rows.forEach(function(r){ if(r.ms && !r.quiet && (hottest==null || r.ms<hottest)){ hottest=r.ms; hotKey=r.key; } });
  return rows.map(function(r){
    return dueLine(r.name, r.date, {tag:r.tag, left:dueLeft(r.ms, r.quiet), hot:r.key===hotKey});
  }).join('');
}

function stepDue(s){return s.dueAt||s.due_at||null;}
function stepDone(s){return s.doneAt||s.done_at||null;}
function locked(s,it){
  if(!s) return false;
  if(s.key==='create_workspace' && it.folderStatus!=='done') return true;
  return LOCK_KEYS.indexOf(s.key)>=0;
}
function stepsView(it, sit){
  var steps=it.progressSteps||[], k=kindOf(it);
  if(k==='inbox'){
    return hd('steps','步驟與負責人','按「要做」後建立步驟', false, '可收起')+
      '<p class="pj-empty">待看卡還沒有步驟。第 8 節先照建議 A：按「要做」之後才建立，現在不能先排步驟和負責人。</p>'+end();
  }
  var open=steps.filter(function(s){return s.status==='current'||s.status==='blocked'||s.status==='pending';});
  var done=steps.filter(function(s){return s.status==='done'||s.status==='skipped';});
  var def=!!sit.expand.steps;
  var sum=done.length?('已處理 '+done.length+' 步 · 進行 '+(open.length)+' 步'):(steps.length+' 步');
  var html=hd('steps','步驟與負責人',sum, def, '進行中預設展開');
  if(state.edit==='steps'){
    html+=stepsEdit(it,steps);
  } else {
    html+=open.map(function(s,i){return stepCard(it,s,i,false);}).join('')||'<p class="pj-empty">沒有進行中的步驟。</p>';
    if(done.length){
      html+='<p class="pj-empty">已處理 '+done.length+' 步</p>'+done.map(function(s,i){return stepCard(it,s,i,true);}).join('');
    }
    if(k==='doing' && it.progressStatus!=='done'){
      html+='<button class="pj-editbtn" type="button" data-pj="edit-steps">編輯步驟</button>';
    }
  }
  return html+end();
}
function stepCard(it,s,i,done){
  var due=stepDue(s), key=s.key||('i'+i);
  var open=isExpanded('step-'+key, false);
  var cur=s.status==='current'||s.status==='blocked';
  var checked=s.status==='done'||s.status==='skipped';
  var you=canReport(it,s);
  var html='<article class="pj-srow'+(cur?' cur':'')+(checked?' did':'')+(s.status==='blocked'?' stuck':'')+'">';
  html+='<div class="pj-sline">';
  html+='<button class="pj-check" type="button" data-pj="'+(you&&!checked?'step-done':'tog')+'" data-k="step-'+esc(key)+'" data-sk="'+esc(key)+'" aria-pressed="'+(checked?'true':'false')+'" aria-label="'+(checked?'已完成':(s.status==='blocked'?'卡住':'標成做好了'))+'：'+esc(s.name||'未命名步驟')+'"'+(checked?' disabled':'')+'><i aria-hidden="true"></i></button>';
  html+='<button class="pj-smain" type="button" data-pj="tog" data-k="step-'+esc(key)+'" aria-expanded="'+(open?'true':'false')+'">';
  html+='<span class="pj-sname">'+esc(s.name||'未命名步驟')+'</span>'+(s.status==='blocked'&&!checked?'<span class="pj-stuck-tag">卡住</span>':'');   // v94：卡住不只靠紅色，加文字章（皮皮 v93 第一輪 #1）
  html+=(s.owner?avHtml(s.owner,32):'<span class="pj-av pj-av-empty" title="還沒指定"></span>');
  html+='<span class="pj-sdue">'+(due?esc(fmtWhen(due)):'沒定期限')+'</span>';
  html+='</button></div>';
  if(you){
    html+='<div class="pj-report">';
    html+='<button type="button" class="pj-ok" data-pj="step-done" data-sk="'+esc(key)+'">做好了</button>';
    html+='<button type="button" class="pj-stuck" data-pj="step-stuck" data-sk="'+esc(key)+'">卡住了</button>';
    if(state.stuckKey===key){
      html+='<label class="pj-field pj-stuckbox">一句原因（可以留白）<input id="pj-stuck" maxlength="80" placeholder="例如：等用印"></label>';
      html+='<div class="pj-sacts"><button type="button" class="pj-save" data-pj="stuck-send" data-sk="'+esc(key)+'">記下卡住</button><button type="button" class="pj-cancel" data-pj="stuck-cancel">取消</button></div>';
    }
    html+='</div>';
  }
  if(open){
    html+='<div class="pj-sdet">';
    html+='<p class="pj-rmeta">'+esc(ST[s.status]||s.status)+(s.owner?' · 負責人 '+esc(nick(s.owner)):'')+(stepDone(s)?' · 完成 '+esc(fmtWhen(stepDone(s))):'')+'</p>';
    if(s.note) html+='<p class="pj-note">'+esc(s.note)+'</p>';
    html+=stepFiles(it,s);
    html+='</div>';
  }
  return html+'</article>';
}
function stepsEdit(it,steps){
  var rows=(state.draft&&state.draft.steps)||steps;
  var html='<p class="pj-ro">示意編輯：存檔只留在這次預覽，不會寫入正式資料庫。只有步驟名稱必填。特殊步驟不能刪也不能移。</p>';
  rows.forEach(function(s,i){
    var lk=locked(s,it)||(rows.length===1);
    html+='<article class="pj-step" data-i="'+i+'">'+
      '<label class="pj-field">步驟名<input data-pjf="name" data-i="'+i+'" maxlength="60" value="'+esc(s.name||'')+'"></label>'+
      '<label class="pj-field">負責人<input data-pjf="owner" data-i="'+i+'" maxlength="40" value="'+esc(s.owner?nick(s.owner):'')+'" placeholder="還沒指定" list="pj-owners"></label>'+
      '<label class="pj-field">期限<input data-pjf="due" data-i="'+i+'" type="datetime-local" value="'+esc(toLocal(stepDue(s)))+'"></label>'+
      '<label class="pj-field">備註<textarea data-pjf="note" data-i="'+i+'" maxlength="200">'+esc(s.note||'')+'</textarea></label>'+
      '<div class="pj-sacts">'+
        (i>0&&!lk?'<button type="button" data-pj="step-up" data-i="'+i+'">往上移</button>':'')+
        (i<rows.length-1&&!lk?'<button type="button" data-pj="step-down" data-i="'+i+'">往下移</button>':'')+
        (!lk?'<button type="button" data-pj="step-del" data-i="'+i+'" data-act="pj-step-del" data-bypass-hold="1">刪這一步</button>':'')+
        (lk?'<span class="pj-req">這一步不能刪也不能移</span>':'')+
      '</div></article>';
  });
  html+='<datalist id="pj-owners"></datalist>';
  html+='<div class="pj-acts">'+
    (rows.length<30?'<button class="pj-add" type="button" data-pj="step-add">加一步</button>':'')+
    '<button class="pj-save" type="button" data-pj="save-steps">存好步驟</button>'+
    '<button class="pj-cancel" type="button" data-pj="cancel-edit">取消</button></div>';
  return html;
}
function toLocal(ms){
  if(!ms) return '';
  var d=new Date(ms), p=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());
}
function fromLocal(v){ if(!v) return null; var t=Date.parse(v); return isNaN(t)?null:t; }

function nowBlock(it,sit){
  var a=A(), k=kindOf(it);
  if(k==='closed'){
    return hd('close','結案結果', OUT[it.progressOutcome]||'已完成', true, '已結案預設展開')+
      '<p class="pj-say">'+esc(OUT[it.progressOutcome]||'已完成')+(it.progressNote?'。'+esc(it.progressNote):'')+'</p>'+
      (it.progressArchiveAt?'<p class="pj-note">封存預計 '+esc(fmtWhen(it.progressArchiveAt))+'</p>':'')+
      end();
  }
  if(k==='inbox'){
    return hd('now','建議的第一步', it.firstStep?'有建議':'還沒寫', false, '待看收起')+
      '<p class="pj-say">'+(it.firstStep?esc(it.firstStep):'還沒有建議的第一步。')+'</p>'+end();
  }
  return '';
}
function folderRow(path){
  if(!path) return '';
  return '<div class="pj-path"><span class="pj-path-t" title="'+esc(path)+'">'+esc(path)+'</span>'+
    '<button type="button" class="pj-copy" data-pj="copy-path" data-path="'+esc(path)+'" aria-label="複製工作資料夾路徑">複製</button></div>';
}
function stepFiles(it,s){
  var links=(it.links||[]).filter(function(l){return l.step_key===s.key||l.stepKey===s.key;});
  if(!links.length) return '';
  var h='';
  links.forEach(function(l){ h+='<div class="pj-file"><a href="'+esc(l.url)+'" target="_blank" rel="noopener">'+esc(l.label||l.kind||'開啟')+'</a><small>'+esc(l.kind||'')+'</small></div>'; });
  return h;
}
function mainFiles(it){
  var out=[], seen={};
  function add(name,url,kind){
    var k=url||('p:'+name);
    if(seen[k]||!name) return;
    seen[k]=1; out.push({name:name,url:url,kind:kind||''});
  }
  (filesOf(it.id)||[]).forEach(function(f){ if(f.kind==='提案檔'||f.kind==='需求書') add(f.name,f.url,f.kind); });
  (it.links||[]).forEach(function(l){
    var k=l.kind||l.kind;
    if(k==='pool'||k==='review'||k==='提案檔'||k==='需求書') add(l.label||l.kind,l.url,l.kind);
  });
  (filesOf(it.id)||[]).forEach(function(f){ add(f.name,f.url,f.kind); });
  (it.attachments||[]).slice(0,2).forEach(function(a){ add(a.name||'公告附件',a.url,'公告'); });
  return out.slice(0,4);
}
function filesRack(it){
  var files=mainFiles(it), path=it.folderPath||'';
  if(!files.length && !path) return '<section class="pj-where"><p class="pj-kicker">檔案在哪</p><p class="pj-empty">還沒有工作資料夾或主要檔案連結。</p></section>';
  var h='<section class="pj-where"><p class="pj-kicker">檔案在哪</p>';
  if(path) h+=folderRow(path);
  files.forEach(function(f){
    // v94：有連結就整列可點、高 44（皮皮 v93 第一輪 #6）
    if(f.url) h+='<a class="pj-file pj-file-a" href="'+esc(f.url)+'" target="_blank" rel="noopener"><span>'+esc(f.name)+'</span><small>'+esc(f.kind)+'</small></a>';
    else h+='<div class="pj-file"><span>'+esc(f.name)+'</span><small>'+esc(f.kind)+'</small></div>';
  });
  return h+'</section>';
}
function canReport(it,s){
  if(!s||kindOf(it)!=='doing'||it.progressStatus==='done'||it.progressStatus==='failed') return false;
  if(s.status!=='current'&&s.status!=='blocked') return false;
  var a=A();
  if(a&&a.canMarkStep) return !!a.canMarkStep(s,it) || !!(a.can&&a.can('act'));
  return true;
}

function basicView(it){
  var k=kindOf(it), ro=k==='doing'||k==='closed'||it.status==='dropped'||it.status==='expired';
  var sum=((k==='doing'||k==='closed'||it.status==='dropped'||it.status==='expired')?'唯讀 · ':'')+([it.org,it.amountDisplay||it.amountLabel].filter(Boolean).join(' · ')||'還沒填機關和金額');
  var html=hd('basic','基本資料',sum,false,'預設收起；只有案名必填');
  if(ro){
    html+='<p class="pj-hints">基本資料唯讀</p><p class="pj-ro-note">進行中或已結案的卡，現有後端不能改基本資料。畫面只顯示，不開放編輯。</p>';
  }
  if(state.edit==='basic' && !ro){
    html+=basicEdit(it);
  } else {
    html+='<dl class="pj-kv">'+
      kv('案名',it.title)+kv('短案名',it.shortTitle||'沒有短案名')+kv('機關或客戶',it.org||'還沒填')+
      kv('金額', (it.amountLabel?it.amountLabel+' ':'')+(it.amountDisplay||'沒寫金額'))+
      kv('截標或送件', it.deadline?fmtWhen(it.deadline)+(it.deadlineApprox?'（約）':'')+(it.deadlineText?' · '+it.deadlineText:''): (it.deadlineText||'沒寫截止日'))+
      kv('交付日', fmtWhen(it.deliveryAt||MOCK.delivery[it.id])||'還沒寫')+
      '</dl>';
    html+='<details style="margin-top:8px"><summary style="min-height:44px;font-weight:800;cursor:pointer">看全部欄位</summary><dl class="pj-kv">'+
      kv('案號',it.caseNo||'沒有')+kv('招標方式',it.tenderMethod||'沒有')+kv('押標金',it.bidBond||'沒有')+
      kv('履約期限',it.performancePeriod||'沒有')+kv('資格門檻',it.qualification||'沒有')+
      '</dl></details>';
    if(!ro && k==='inbox'){
      html+='<button class="pj-editbtn" type="button" data-pj="edit-basic">編輯基本資料</button>';
      if(it.status==='snoozed') html+='<p class="pj-note">暫存卡要先按「放回面板」才能改截止日，其他欄位可以直接改。</p>';
    }
  }
  return html+end();
}
function kv(k,v){return '<dt>'+esc(k)+'</dt><dd>'+esc(v||'沒有')+'</dd>';} // avoid emdash
function basicEdit(it){
  var d=state.draft&&state.draft.basic||{};
  function v(k,f){return d[k]!=null?d[k]:f;}
  var html='<p class="pj-ro">示意編輯：存檔只留在這次預覽。只有案名必填。'+(it.status!=='snoozed'?'改截止日會影響收走時間。':'截止日要先放回面板才能改。')+'</p>';
  html+='<label class="pj-field">案名（必填）<input data-pjf="title" maxlength="300" value="'+esc(v('title',it.title))+'"></label>';
  html+='<label class="pj-field">短案名<input data-pjf="shortTitle" maxlength="80" value="'+esc(v('shortTitle',it.shortTitle))+'"></label>';
  html+='<label class="pj-field">機關或客戶<input data-pjf="org" value="'+esc(v('org',it.org))+'"></label>';
  html+='<label class="pj-field">金額（顯示）<input data-pjf="amountDisplay" value="'+esc(v('amountDisplay',it.amountDisplay))+'"></label>';
  if(it.status!=='snoozed'){
    html+='<label class="pj-field">截標或送件<input data-pjf="deadline" type="datetime-local" value="'+esc(toLocal(it.deadline))+'"></label>';
    html+='<p class="pj-note">改截止日會影響待看卡的收走時間。</p>';
  }
  html+='<label class="pj-field">交付日<input data-pjf="delivery" type="datetime-local" value="'+esc(toLocal(it.deliveryAt||MOCK.delivery[it.id]))+'"></label>';
  html+='<div class="pj-acts"><button class="pj-save" type="button" data-pj="save-basic">存好基本資料</button><button class="pj-cancel" type="button" data-pj="cancel-edit">取消</button></div>';
  return html;
}

function filesView(it){
  var atts=it.attachments||[], manual=filesOf(it.id), links=it.links||[];
  var n=atts.length+manual.length+links.length+(it.folderPath?1:0);
  var html=hd('files','附件與連結', n?'附件 '+n+' 個':'還沒有附件', false, '預設收起；這版只存連結');
  html+='<p class="pj-note">第 8 節先照建議 A：只存連結，不上傳檔案本體。公告自動抓到的放在「公告」，不另外猜測是不是需求書。</p>';
  function group(title, arr){
    if(!arr.length) return '';
    return '<p class="pj-kicker">'+title+'</p>'+arr.join('');
  }
  html+=group('公告', atts.map(function(a){return '<div class="pj-file"><a href="'+esc(a.url)+'" target="_blank" rel="noopener">'+esc(a.name||'公告附件')+'</a><small>系統帶入</small></div>';}));
  var kinds={'需求書':[],'提案檔':[],'其他':[]};
  manual.forEach(function(f){ (kinds[f.kind]||kinds['其他']).push('<div class="pj-file"><a href="'+esc(f.url)+'" target="_blank" rel="noopener">'+esc(f.name)+'</a><small>'+esc((f.who||'')+(f.at?' · '+rel(f.at):''))+'</small></div>'); });
  Object.keys(kinds).forEach(function(k){ html+=group(k, kinds[k]); });
  var special=links.map(function(l){return '<div class="pj-file"><a href="'+esc(l.url)+'" target="_blank" rel="noopener">'+esc(l.label||l.kind)+'</a><small>'+esc({pool:'Pool',review:'內審',pay:'領標付款',session:'場次',other:'其他'}[l.kind]||l.kind)+'</small></div>';});
  html+=group('Pool、內審與其他連結', special);
  if(it.folderPath) html+=group('工作資料夾', [folderRow(it.folderPath)]);
  if(!n) html+='<p class="pj-empty">還沒有附件。</p>';
  return html+end();
}

function commentsView(it,sit){
  var list=commentsOf(it.id), k=kindOf(it), def=!!sit.expand.cmt;
  var shown=def&&!state.moreCmt&&list.length>3?list.slice(-3):list;
  var hidden=list.length-shown.length;
  var html=hd('cmt','留言（同事都看得到）', list.length?('共 '+list.length+' 則'):'還沒有留言', def, '進行中展開最近 3 則');
  html+='<p class="pj-note">第 8 節先照建議 A：留言只給同事看，不會變成交辦。跟「跟肉咖說」分開，右下角頭像進去。</p>';
  if(!list.length) html+='<p class="pj-empty">還沒有留言。</p>';
  shown.forEach(function(c){
    html+='<article class="pj-cmt'+(c.reply?' reply':'')+'"><div class="who">'+esc(nick(c.author))+'<time>'+esc(rel(c.at))+'</time></div><p>'+esc(c.body)+'</p></article>';
  });
  if(hidden>0) html+='<button class="pj-morebtn" type="button" data-pj="more-cmt">看更早的留言（還有 '+hidden+' 則）</button>';
  if(k!=='closed'){
    html+='<label class="pj-field" style="margin-top:10px">留言給同事<textarea data-pjf="cmt" maxlength="1000" placeholder="寫給同事看的留言">'+esc(state.cmtDraft||'')+'</textarea></label>';
    html+='<button class="pj-save" type="button" data-pj="add-cmt">留言給同事</button>';
  } else html+='<p class="pj-empty">結案後只能看，不再新增。</p>';
  return html+end();
}

function bidView(it,sit){
  var a=A();
  if(!(a&&a.bidOk&&a.bidOk(it))) return '';
  var hot=a.bidHot&&a.bidHot(it);
  var lab=({none:'沒申請',requested:'已申請',paid:'已付款',fetched:'已領到文件'})[it.bidState]||it.bidState;
  var html=hd('bid','領標',lab, !!hot||!!sit.expand.bid, '只有政府標案；急件會移到最上面');
  html+='<dl class="pj-kv">'+kv('狀態',lab)+kv('誰申請',it.bidRequestedBy||'還沒有')+kv('誰付款',it.bidPaidBy||'還沒有')+
    kv('付款時間',it.bidPaidAt?fmtWhen(it.bidPaidAt):'還沒有')+kv('付款金額',it.bidPaidAmount!=null?String(it.bidPaidAmount):'還沒有')+
    kv('領到文件',it.bidFetchedAt?fmtWhen(it.bidFetchedAt):'還沒有')+kv('領取結果',it.bidFetchNote||'還沒有')+
    kv('有沒有憑據',it.bidHasReceipt?'有':'沒有')+'</dl>';
  html+='<p class="pj-note">沿用現有領標流程，不在專案頁重做付款。</p>';
  return html+end();
}

function fuView(it){
  var list=followOf(it.id), overdue=list.some(function(f){var d=f.due_at||f.dueAt; return f.status==='open'&&d&&d<=now();});
  var open=list.filter(function(f){return f.status==='open';});
  var html=hd('fu','追蹤事項', open.length?(open.length+' 件未完成'):'沒有未完成', overdue, '預設收起，逾期時展開');
  if(!list.length) html+='<p class="pj-empty">沒有追蹤事項。這版不新增追蹤事項。</p>';
  list.forEach(function(f){
    var d=f.due_at||f.dueAt, late=f.status==='open'&&d&&d<=now();
    html+='<article class="pj-step'+(late?' cur':'')+'"><div class="st">'+esc({open:'未完成',done:'完成',dropped:'取消'}[f.status]||f.status)+(late?' · 逾期':'')+'</div>'+
      '<h4>'+esc(f.title)+'</h4>'+
      dueLine('負責人：'+(f.owner?nick(f.owner):'還沒指定'), d?fmtWhen(d):'還沒定期限', {left:dueLeft(d,f.status!=='open'), cls:'pj-stepmeta'})+
      (f.note?'<p>'+esc(f.note)+'</p>':'')+'</article>';
  });
  return html+end();
}

function judgeView(it,sit){
  var k=kindOf(it), def=k==='inbox';
  var html=hd('judge','判讀與公告', it.fit?('契合度 '+it.fit):'可收起', def, k==='inbox'?'待看展開判讀':'進行中整塊收起');
  function blk(t,c){ if(!c) return ''; return '<p class="pj-kicker">'+t+'</p><p class="pj-note">'+c+'</p>'; }
  html+=blk('為什麼適合',esc(it.why||'還沒寫'));
  html+=blk('契合度',esc(it.fit||'還沒寫'));
  if(it.quick&&it.quick.length) html+='<p class="pj-kicker">先知道這幾件</p><ul>'+it.quick.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
  if(it.warn&&it.warn.length) html+='<p class="pj-kicker">要注意</p><p class="pj-note">'+esc(it.warn[0])+'</p>';
  html+=blk('第一步',esc(it.firstStep||'還沒寫'));
  if(it.facts&&it.facts.length) html+='<p class="pj-kicker">完整條件</p><ul>'+it.facts.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
  html+='<details style="margin-top:8px"><summary style="min-height:44px;font-weight:800;cursor:pointer">公告全文</summary><p class="pj-note">'+(it.detailText?esc(it.detailText):'還沒讀到全文。來源：'+esc(it.sourceSite||'')+' '+(it.sourceUrl||''))+'</p></details>';
  html+='<p class="pj-note">來源：'+esc(it.sourceSite||'未知')+(it.foundBy?' · 發現：'+esc(it.foundBy):'')+(it.foundAt?' · '+esc(rel(it.foundAt)):'')+'</p>';
  html+='<p class="pj-empty">內容只讀。why 不當備註欄。</p>';
  return html+end();
}


function pastView(it){
  var past=pastOf(it), n=past.length;
  var html=hd('past','過去階段', n?('走過 '+n+' 個階段'):'還沒換過階段', false, '預設收起');
  if(!n) html+='<p class="pj-empty">還沒有過去的階段紀錄。</p>';
  past.forEach(function(p){
    html+='<div class="pj-ev"><time>'+esc(p.at?rel(p.at):'')+'</time><div><b>'+esc(STAGES[p.phase]||p.phase)+'</b>　'+esc(p.who||'')+(p.note?'<br>'+esc(p.note):'')+'</div></div>';
  });
  return html+end();
}
function logView(it){
  var ev=eventsOf(it.id), shown=state.moreEv?ev:ev.slice(0,30);
  var latest=ev.length?(ev[ev.length-1].action||ev[ev.length-1].detail||'有紀錄'):'還沒有紀錄';
  var html=hd('log','活動紀錄', latest, false, '預設收起');
  if(!ev.length) html+='<p class="pj-empty">還沒有活動紀錄。</p>';
  shown.slice().reverse().forEach(function(e){
    var at=e.at||e.createdAt||e.created_at;
    html+='<div class="pj-ev"><time>'+esc(at?rel(at):'')+'</time><div><b>'+esc(nick(e.actor||e.who||''))+'</b> '+esc(e.action||'')+(e.detail?'<br>'+esc(e.detail):'')+'</div></div>';
  });
  if(ev.length>30 && !state.moreEv) html+='<button class="pj-morebtn" type="button" data-pj="more-ev">看更早的紀錄</button>';
  if(ev.length>=500) html+='<p class="pj-empty">只顯示最近 500 筆。</p>';
  return html+end();
}
function adminView(it){
  var k=kindOf(it);
  var html=hd('admin','管理這一案', '結案、放回、徹底刪除', false, '永遠收起');
  html+='<p class="pj-note">徹底刪除要輸入短案名或完整案名，不用按住代替。新留言和附件資料會隨卡片刪除，雲端原檔不會刪。</p>';
  if(k==='doing') html+='<div class="pj-acts"><button type="button" data-pj="arch">結案（示意，尚未開通）</button></div><p class="pj-empty">這個功能還沒開通，不能假裝存好了。</p>';
  if(k==='closed') html+='<div class="pj-acts"><button type="button" data-pj="reopen">放回進行中（示意，管理員）</button></div><p class="pj-empty">這個功能還沒開通。</p>';
  html+='<div class="pj-acts"><button type="button" class="pj-danger" data-pj="purge">徹底刪除（示意，尚未開通）</button></div>';
  return html+end();
}

function stagesOf(it){
  var m=CARD_META[it.id];
  if(m&&m.stages&&m.stages.length) return m.stages.slice();
  var cur=phaseOf(it), i=STAGE_ORDER.indexOf(cur);
  return i<0?STAGE_ORDER.slice():STAGE_ORDER.slice(0,i+1);
}
function phaseBar(it){
  var cur=phaseOf(it), list=stagesOf(it);
  return '<ol class="pj-phases" aria-label="目前階段">'+list.map(function(id){
    var on=id===cur, done=list.indexOf(id)<list.indexOf(cur);
    return '<li class="'+(on?'on':'')+(done?' did':'')+'">'+(on?'<b>'+esc(STAGES[id])+'</b>':esc(STAGES[id]))+'</li>';
  }).join('')+'</ol>';
}
function progressLabel(it){
  var steps=it.progressSteps||[], tot=steps.length, done=steps.filter(function(s){return s.status==='done'||s.status==='skipped';}).length;
  var skip=steps.filter(function(s){return s.status==='skipped';}).length;
  var ph=STAGES[phaseOf(it)]||'';
  if(!tot) return '還沒有步驟';
  if(kindOf(it)==='closed') return (OUT[it.progressOutcome]||'已完成');
  return done+'／'+tot+' 步'+(skip?'（含略過 '+skip+'）':'');
}
function progressPct(it){
  var steps=it.progressSteps||[], tot=steps.length, done=steps.filter(function(s){return s.status==='done'||s.status==='skipped';}).length;
  return tot?Math.round(done*100/tot):0;
}
function alertBar(it){
  var parts=[], a=A(), s=a&&a.curStep?a.curStep(it):null;
  var blocker=it.progressBlocker||((it.progressStatus==='blocked'||it.progressState==='blocked')?'卡住，原因沒寫':'');
  if(it.progressStatus==='failed'||it.progressState==='failed'||it.folderStatus==='failed'){
    blocker=it.progressBlocker||it.folderError||'流程失敗。請找管理員處理。';
  }
  if(blocker) parts.push('<div class="pj-alert is-stuck" role="status"><strong>卡住</strong><span>'+esc(blocker)+'</span></div>');
  var overdue=it.progressStatus==='overdue'||(s&&stepDue(s)&&stepDue(s)<=now()&&s.status!=='done');
  if(overdue){
    var msg=(s&&s.name)?(s.name+'，期限 '+(stepDue(s)?fmtWhen(stepDue(s)):'已過')):'這步期限已過';
    parts.push('<div class="pj-alert is-overdue" role="status"><strong>這步逾期</strong><span>'+esc(msg)+'</span></div>');
  }
  return parts.join('');
}
// v94：摘要卡負責人有小臉才放，沒有就只寫字，不留 32px 空位（皮皮 v93 第一輪 #11）
function ownerFace(name){ var h=avHtml(name); return /xl-empty|pj-av-empty/.test(h)?'':h; }
function ownerRow(it, ownerTxt){
  var lab=progressLabel(it), pct=progressPct(it);
  var canTrack=kindOf(it)!=='inbox';
  return '<div class="pj-ownerrow">'+
    '<div class="pj-who">'+ownerFace(ownerOf(it)||ownerTxt)+'<div><b>'+esc(ownerTxt)+'</b><small>負責人</small></div></div>'+
    '<div class="pj-prog"><b>'+esc(lab)+'</b><span class="pj-bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="進度 '+esc(lab)+'"><i style="width:'+pct+'%"></i></span>'+
    (canTrack?'<button type="button" class="pj-trackbtn" data-pj="track">一鍵追蹤</button>':'')+
    '</div>'+
  '</div>';
}
function header(it){
  var k=kindOf(it);
  var owner=nick(ownerOf(it)||'');
  var ownerTxt=owner|| (k==='inbox'?'待看階段還沒指定負責人':'還沒指定負責人');
  var hints=[];
  if(it.isDemo) hints.push('示意資料');
  if(k==='inbox') hints.push(it.status==='snoozed'?'暫存中':'待看');
  else if(k==='closed') hints.push(OUT[it.progressOutcome]||'已完成');
  else hints.push('進行中');
  return '<header class="pj-head">'+
    '<h2>'+esc(it.shortTitle||it.title)+'</h2>'+
    (it.shortTitle&&it.title!==it.shortTitle?'<p class="pj-meta">'+esc(it.title)+'</p>':'')+
    '<p class="pj-meta">'+esc([it.org, it.amountDisplay?((it.amountLabel?it.amountLabel+' ':'')+it.amountDisplay):''].filter(Boolean).join(' · ')||'還沒填機關與金額')+'</p>'+
    alertBar(it)+
    phaseBar(it)+
    ownerRow(it, ownerTxt)+
    (hints.length?'<p class="pj-hints">'+hints.map(esc).join(' · ')+'</p>':'')+
    '</header>';
}

function menu(it){
  if(!state.menu) return '';
  var a=A(), can=a&&a.can&&a.can('act'), k=kindOf(it), h='<div class="pj-menu" role="menu">';
  if(k==='inbox'&&can){
    if(it.status==='snoozed') h+='<button type="button" data-pj="do" data-act="unstash" data-id="'+esc(it.id)+'">放回面板</button>';
    else h+='<button type="button" data-pj="do" data-act="hold" data-id="'+esc(it.id)+'">暫存</button>';
    h+='<button type="button" class="zh-hold" data-pj="do" data-act="del" data-id="'+esc(it.id)+'">按住刪掉</button>';
    h+='<button type="button" class="pj-danger" data-pj="do" data-act="del" data-id="'+esc(it.id)+'" data-bypass-hold="1">直接刪掉</button>';
    h+='<button type="button" class="zh-hold" data-pj="do" data-act="no" data-id="'+esc(it.id)+'">按住不做</button>';
    h+='<button type="button" data-pj="do" data-act="no" data-id="'+esc(it.id)+'" data-bypass-hold="1">直接不做</button>';
  }
  h+='<button type="button" data-pj="close-menu">關閉選單</button></div>';
  return h;
}

function fab(it){
  if(state.chat) return '';
  var a=A(), unread=a&&a.unreadOf?a.unreadOf(it.id):0;
  var label='跟肉咖說，這一案'+(unread?'，有未讀':'');
  return '<button class="pj-fab" type="button" data-pj="chat" aria-label="'+esc(label)+'">'+
    '<span class="rk facehost" data-face="roukaB" data-size="52" data-mood="idle" aria-hidden="true"></span>'+
    (unread?'<i class="pj-fab-dot" aria-hidden="true"></i>':'')+
  '</button>';
}
function footer(it){
  var a=A(), k=kindOf(it), can=a&&a.can&&a.can('act'), h='';
  if(k==='inbox'&&can){
    h+='<footer class="pj-foot pj-foot-acts">'+
      '<button class="pj-no zh-hold" type="button" data-pj="do" data-act="no" data-id="'+esc(it.id)+'">不做</button>'+
      '<button class="pj-yes" type="button" data-pj="do" data-act="yes" data-id="'+esc(it.id)+'">要做</button>'+
    '</footer>';
  }
  return h+fab(it);
}

function chatLayer(it){
  if(!state.chat) return '';
  var a=A();
  if(a&&a.ensureMsgs) a.ensureMsgs(it.id);
  var th=(a&&a.threadOf&&a.threadOf(it.id))||[];
  var opener=a&&a.cardOpener?a.cardOpener(it):('這張是「'+nm(it)+'」。你想先問哪一件？');
  var msgs=th.map(function(m){
    var who=m.author||'';
    return '<div class="pj-cmt"><div class="who">'+esc(who)+'<time>'+esc(m.createdAt?rel(m.createdAt):'')+'</time></div><p>'+esc(m.body||'')+'</p></div>';
  }).join('')||'<p class="pj-empty">還沒有對話。想到什麼直接講，例如「這案幫我問窗口簡報幾點」。</p>';
  return '<div class="pj-chat" role="dialog" aria-label="這一案跟肉咖說">'+
    '<div class="pj-top"><button class="pj-back" type="button" data-pj="chat-back">返回</button><div class="pj-ttl">這一案 · '+esc(nm(it))+'<small>同事都看得到這串對話（第 8 節建議 A）</small></div></div>'+
    '<div class="msgs"><div class="pj-ro">跟肉咖說會當成交辦。同事之間的討論請寫在「留言」。</div><p class="pj-say">'+esc(opener)+'</p>'+msgs+'</div>'+
    '<div class="cmp"><label class="vh" for="pj-chat-input">要跟肉咖說的話</label><textarea id="pj-chat-input" maxlength="1000" placeholder="例：這案幫我盯截止時間"></textarea><button type="button" data-pj="chat-send">傳給肉咖</button></div>'+
    '</div>';
}

function topbar(it){
  return '<div class="pj-top">'+
    '<button class="pj-back" type="button" data-pj="back">返回</button>'+
    '<div class="pj-ttl">'+esc(nm(it))+'<small>專案頁</small></div>'+
    '<button class="pj-more" type="button" data-pj="menu" aria-expanded="'+(state.menu?'true':'false')+'" aria-label="更多動作">⋯</button>'+
    menu(it)+
    '</div>';
}

var SCAN_STEPS=['群組訊息','Google Drive','NAS 有沒有新版本檔案','問負責人'];
function trackHit(it){ return (MOCK.trackHits||{})[it.id]||null; }
function trackPanel(it){
  var tr=state.track;
  if(!tr||tr.id!==it.id) return '';
  if(tr.status==='scanning'||tr.status==='confirm'){
    var h='<section class="pj-scan" aria-live="polite"><p class="pj-kicker">肉咖在查</p><ol class="pj-scan-list">';
    SCAN_STEPS.forEach(function(name,i){
      var st=tr.marks[i]||'';
      var lab=st==='run'?'正在看':st==='miss'?'沒有新的':st==='hit'?'找到了':st==='wait'?'還沒查':'';
      h+='<li class="'+st+'"><span>'+esc(name)+'</span><small>'+esc(lab)+'</small></li>';
    });
    h+='</ol>';
    if(tr.status==='confirm'){
      h+='<div class="pj-ask"><p>前三處沒查到新進度。要讓肉咖問負責人嗎？</p>'+
        '<div class="pj-acts"><button type="button" class="pj-save" data-pj="track-ask">要問</button>'+
        '<button type="button" class="pj-cancel" data-pj="track-skip">先不要</button></div></div>';
    }
    return h+'</section>';
  }
  if(tr.status==='found'||tr.status==='applied'||tr.status==='rejected'){
    var hit=tr.hit||trackHit(it);
    if(!hit) return '';
    var h='<section class="pj-found" aria-label="肉咖查到"><p class="pj-kicker">肉咖查到</p>'+
      '<p class="pj-say">找到「'+esc(hit.what)+'」</p>'+
      '<p class="pj-note">來源：'+esc(hit.source)+'　時間：'+esc(fmtWhen(hit.when))+'</p>';
    if(tr.status==='found'){
      h+='<div class="pj-acts"><button type="button" class="pj-save" data-pj="track-apply">套用到進度</button>'+
        '<button type="button" class="pj-cancel" data-pj="track-no">不對</button></div>';
    } else if(tr.status==='applied'){
      h+='<p class="pj-note">已套用到這一案的進度（只留在這次預覽）。</p>';
    } else {
      h+='<p class="pj-note">已記下，不會套用。</p>';
    }
    return h+'</section>';
  }
  return '';
}
function startTrack(it){
  clearTrackTimer();
  state.track={id:it.id,status:'scanning',i:0,marks:['run','','',''],hit:null};
  paint();
  function tick(){
    var tr=state.track, hit=trackHit(it);
    if(!tr||tr.id!==it.id||tr.status!=='scanning') return;
    var i=tr.i, found=hit&&hit.at===i;
    tr.marks[i]=found?'hit':'miss';
    if(found){
      tr.status='found'; tr.hit=hit; paint(); return;
    }
    if(i>=2){
      tr.status='confirm'; tr.marks[3]='wait'; paint(); return;
    }
    tr.i=i+1; tr.marks[tr.i]='run'; paint();
    trackTimer=setTimeout(tick, 700);
  }
  trackTimer=setTimeout(tick, 700);
}
function body(it){
  var sit=situation(it);
  var a=A(), hot=a&&a.bidHot&&a.bidHot(it);
  var parts=[];
  if(it.isDemo||true) parts.push('<p class="pj-demo">預覽示意，不會寫入正式資料庫。</p>');
  parts.push(header(it));
  parts.push(filesRack(it));
  parts.push(trackPanel(it));
  if(hot) parts.push(bidView(it,sit));
  parts.push(nowBlock(it,sit));
  parts.push(stepsView(it,sit));
  parts.push(hd('due','期限','截標、交付、里程碑', !!sit.expand.due, '可空白；預設展開')+dueRows(it)+end());
  parts.push(basicView(it));
  parts.push(filesView(it));
  parts.push(commentsView(it,sit));
  if(!hot) parts.push(bidView(it,sit));
  parts.push(fuView(it));
  parts.push(judgeView(it,sit));
  parts.push(logView(it));
  parts.push(pastView(it));
  parts.push(adminView(it));
  return '<div class="pj-body">'+parts.join('')+'</div>';
}

function paint(){
  var root=document.getElementById('pix-proj');
  if(!root) return;
  var keep=root.querySelector('.pj-body');
  var y=keep?keep.scrollTop:0;
  var it=item();
  if(!it){ root.innerHTML='<div class="pj-top"><button class="pj-back" type="button" data-pj="back">返回</button><div class="pj-ttl">找不到這張卡</div></div><div class="pj-body"><p class="pj-empty">這張卡已經不在看板上。</p></div>'; return; }
  root.innerHTML=topbar(it)+body(it)+footer(it)+chatLayer(it);
  fillOwners(it);
  if(state.edit==='steps'||state.edit==='basic') bindFields();
  mountFabFace(root);
  var b2=root.querySelector('.pj-body');
  if(b2) b2.scrollTop=y;
}
function mountFabFace(root){
  if(!window.BotFace||!root) return;
  root.querySelectorAll('.pj-fab [data-face]').forEach(function(el){
    if(el.__f) return;
    try{ el.__f=BotFace.mount(el,{preset:el.dataset.face,size:+el.dataset.size||52,mood:el.dataset.mood||'idle',calm:1}); }catch(e){}
  });
}

function fillOwners(it){
  var dl=document.getElementById('pj-owners'); if(!dl) return;
  var set={}, a=A(), me=a&&a.myName&&a.myName();
  if(me) set[nick(me)]=1;
  (it.progressSteps||[]).forEach(function(s){ if(s.owner) set[nick(s.owner)]=1; });
  ['石頭','巴西','Bosen','CC','阿包','Borry'].forEach(function(n){ set[n]=1; });
  dl.innerHTML=Object.keys(set).map(function(n){return '<option value="'+esc(n)+'">';}).join('');
}
function bindFields(){
  document.querySelectorAll('#pix-proj [data-pjf]').forEach(function(el){
    el.addEventListener('input', function(){
      if(el.dataset.pjf==='cmt'){ state.cmtDraft=el.value; return; }
      if(state.edit==='steps'){
        if(!state.draft) state.draft={steps:cloneSteps(item())};
        var i=+el.dataset.i, s=state.draft.steps[i]; if(!s) return;
        var f=el.dataset.pjf;
        if(f==='due') s.dueAt=fromLocal(el.value);
        else s[f]=el.value;
      } else if(state.edit==='basic'){
        if(!state.draft) state.draft={basic:{}};
        state.draft.basic[el.dataset.pjf]=el.value;
      }
    });
  });
}
function cloneSteps(it){
  return (it.progressSteps||[]).map(function(s){ return Object.assign({},s,{dueAt:stepDue(s),doneAt:stepDone(s)}); });
}

function toast(msg, opt){ var a=A(); if(a&&a.toast) a.toast(msg, opt||{}); }

function openProj(id, fromPop){
  var a=A();
  if(!a||!a.get||!a.get(id)){
    openProj._r=(openProj._r||0)+1;
    if(openProj._r<50){ setTimeout(function(){ openProj(id,fromPop); },100); return; }
    openProj._r=0;
    toast('這張卡已經不在看板上，可以到封存找',{bad:true}); return;
  }
  openProj._r=0;
  if(a.closeDrawer) a.closeDrawer(true);
  if(a.closeSheet) a.closeSheet();
  if(a.ensureMsgs) a.ensureMsgs(id);
  if(a.ensureEvents) a.ensureEvents(id,true);
  if(a.loadItemFu) a.loadItemFu(id);
  if(a.ensureProgress) Promise.resolve(a.ensureProgress(id,true)).then(function(){ if(state.id===id) paint(); });
  state={id:id,chat:false,menu:false,edit:null,open:{},moreCmt:false,moreEv:false,draft:null,saved:null,cmtDraft:''};
  document.body.classList.add('pix-proj-on');
  if(!document.getElementById('pix-proj')){
    var el=document.createElement('div'); el.id='pix-proj'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','專案頁');
    document.body.appendChild(el);
  }
  if(!fromPop){
    var u=new URL(location.href); u.searchParams.set('proj', id);
    if(history.state&&history.state.pixProj===id) history.replaceState({pixProj:id},'',u);
    else history.pushState({pixProj:id},'',u);
  }
  paint();
  var n=0, timer=setInterval(function(){
    if(state.id!==id){ clearInterval(timer); return; }
    paint();
    var it=item();
    if((it&&it.progressSteps&&it.progressSteps.length) || ++n>20) clearInterval(timer);
  }, 200);
  var bodyEl=document.querySelector('#pix-proj .pj-body');
  if(bodyEl) bodyEl.scrollTop=0;
}
function closeProj(fromPop){
  clearTrackTimer(); state.track=null; state.stuckKey=null;

  state.id=null; state.chat=false; state.menu=false; state.edit=null; state.draft=null;
  document.body.classList.remove('pix-proj-on');
  if(!fromPop){
    var u=new URL(location.href); u.searchParams.delete('proj');
    if(history.state&&history.state.pixProj) history.replaceState({pixProj:null},'',u);
    else history.pushState({pixProj:null},'',u);
  }
}

function readStepDraftFromDom(){
  var it=item(); if(!it) return;
  if(!state.draft) state.draft={steps:cloneSteps(it)};
  document.querySelectorAll('#pix-proj [data-pjf][data-i]').forEach(function(el){
    var i=+el.dataset.i, s=state.draft.steps[i]; if(!s) return;
    var f=el.dataset.pjf;
    if(f==='due') s.dueAt=fromLocal(el.value);
    else s[f]=el.value;
  });
}

function onPj(e){
  var el=e.target.closest&&e.target.closest('[data-pj]');
  if(!el||!document.getElementById('pix-proj')||!document.getElementById('pix-proj').contains(el)) return;
  var act=el.dataset.pj, it=item();
  if(act==='copy-path'){
    e.preventDefault();
    var path=el.getAttribute('data-path')||'';
    if(!path) return;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(path).then(function(){ toast('已複製資料夾路徑'); }).catch(function(){ toast('複製沒成功',{bad:true}); });
    } else toast('這台裝置不能複製',{bad:true});
    return;
  }
  if(act==='back'){ closeProj(); return; }
  if(act==='menu'){ state.menu=!state.menu; paint(); return; }
  if(act==='close-menu'){ state.menu=false; paint(); return; }
  if(act==='tog'){ setOpen(el.dataset.k, el.getAttribute('aria-expanded')!=='true'); return; }
  if(act==='edit-steps'){ state.edit='steps'; state.draft={steps:cloneSteps(it)}; state.open.steps=true; paint(); return; }
  if(act==='edit-basic'){ state.edit='basic'; state.draft={basic:{}}; state.open.basic=true; paint(); return; }
  if(act==='cancel-edit'){ state.edit=null; state.draft=null; paint(); return; }
  if(act==='step-up'||act==='step-down'||act==='step-del'||act==='step-add'){
    readStepDraftFromDom();
    var rows=state.draft.steps, i=+el.dataset.i;
    if(act==='step-up'&&i>0){ var t=rows[i-1]; rows[i-1]=rows[i]; rows[i]=t; }
    if(act==='step-down'&&i<rows.length-1){ var t2=rows[i+1]; rows[i+1]=rows[i]; rows[i]=t2; }
    if(act==='step-del'){
      if(rows.length<=1){ toast('最後一步不能刪',{bad:true}); return; }
      if(locked(rows[i],it)){ toast('這一步不能刪',{bad:true}); return; }
      rows.splice(i,1);
    }
    if(act==='step-add'){
      if(rows.length>=30){ toast('一案最多 30 步',{bad:true}); return; }
      rows.push({key:'step_'+Math.random().toString(36).slice(2,8), name:'新步驟', status:'pending', owner:'', dueAt:null, note:''});
    }
    paint(); return;
  }
  if(act==='save-steps'){
    readStepDraftFromDom();
    var rows=state.draft.steps||[];
    if(!rows.length){ toast('至少要有一步',{bad:true}); return; }
    if(rows.some(function(s){return !(s.name||'').trim();})){ toast('步驟名稱必填',{bad:true}); return; }
    var prev=cloneSteps(it);
    if(A()&&A().patchItem){
      A().patchItem(it.id, {progressSteps: rows.map(function(s){ return Object.assign({},s,{due_at:s.dueAt||s.due_at||null, dueAt:s.dueAt||s.due_at||null}); })});
    }
    state.saved={kind:'steps', prev:prev, id:it.id};
    state.edit=null; state.draft=null;
    toast('步驟已存好（只留在這次預覽）',{undo:function(){
      if(A()&&A().patchItem&&state.saved&&state.saved.kind==='steps'){ A().patchItem(state.saved.id,{progressSteps:state.saved.prev}); state.saved=null; paint(); }
    }});
    paint(); return;
  }
  if(act==='save-basic'){
    var title=(document.querySelector('#pix-proj [data-pjf="title"]')||{}).value||'';
    if(!title.trim()){ toast('案名必填',{bad:true}); return; }
    var prev={title:it.title,shortTitle:it.shortTitle,org:it.org,amountDisplay:it.amountDisplay,deadline:it.deadline};
    var patch={title:title.trim(), shortTitle:(document.querySelector('#pix-proj [data-pjf="shortTitle"]')||{}).value||'', org:(document.querySelector('#pix-proj [data-pjf="org"]')||{}).value||'', amountDisplay:(document.querySelector('#pix-proj [data-pjf="amountDisplay"]')||{}).value||''};
    var dl=document.querySelector('#pix-proj [data-pjf="deadline"]');
    if(dl) patch.deadline=fromLocal(dl.value);
    var dv=document.querySelector('#pix-proj [data-pjf="delivery"]');
    if(dv) MOCK.delivery[it.id]=fromLocal(dv.value);
    if(A()&&A().patchItem) A().patchItem(it.id, patch);
    state.saved={kind:'basic', prev:prev, id:it.id};
    state.edit=null; state.draft=null;
    toast('基本資料已存好（只留在這次預覽）',{undo:function(){
      if(A()&&A().patchItem&&state.saved&&state.saved.kind==='basic'){ A().patchItem(state.saved.id,state.saved.prev); state.saved=null; paint(); }
    }});
    paint(); return;
  }
  if(act==='more-cmt'){ state.moreCmt=true; paint(); return; }
  if(act==='more-ev'){ state.moreEv=true; paint(); return; }
  if(act==='add-cmt'){
    var box=document.querySelector('#pix-proj [data-pjf="cmt"]');
    var body=(box&&box.value||'').trim();
    if(!body){ toast('留言內容必填',{bad:true}); return; }
    if(body.length>1000){ toast('留言最多 1000 字',{bad:true}); return; }
    var list=MOCK.comments[it.id]||(MOCK.comments[it.id]=[]);
    var me=(A()&&A().myName&&A().myName())||'示範操作';
    list.push({id:'c'+Date.now(),author:me,body:body,at:Date.now(),reply:null});
    state.cmtDraft='';
    toast('已留言給同事（只留在這次預覽）');
    paint(); return;
  }
  if(act==='chat'){ state.chat=true; state.menu=false; if(A()&&A().ensureMsgs) A().ensureMsgs(it.id);
    if(A()&&A().markSeen) A().markSeen(it.id);   /* v99：打開就算讀過，首頁說話列與紅點才會收掉 */
    paint();
    setTimeout(function(){ var t=document.getElementById('pj-chat-input'); if(t) t.focus(); },30); return; }
  if(act==='chat-back'){ state.chat=false; paint(); return; }
  if(act==='chat-send'){
    var t=document.getElementById('pj-chat-input'), body=(t&&t.value||'').trim();
    if(!body){ toast('請先寫要跟肉咖說的話',{bad:true}); return; }
    if(A()&&A().sendMsg) A().sendMsg(it.id, body);
    else toast('這個功能還沒開通',{bad:true});
    paint(); return;
  }
  if(act==='track'){
    if(kindOf(it)==='inbox'){ toast('待看卡還沒有進度可追',{bad:true}); return; }
    startTrack(it); return;
  }
  if(act==='track-ask'){
    var tr=state.track;
    if(tr){ tr.status='scanning'; tr.i=3; tr.marks[3]='run'; paint();
      trackTimer=setTimeout(function(){
        if(!state.track||state.track.id!==it.id) return;
        /* 預覽：問了也用示意結果，不發訊 */
        state.track.status='found';
        state.track.hit={what:'負責人回：這步還在等內部檔', source:'問負責人', when:now()};
        paint();
      }, 700);
    }
    return;
  }
  if(act==='track-skip'){
    if(state.track){ state.track.status='idle'; }
    toast('好，沒有發訊'); paint(); return;
  }
  if(act==='track-apply'){
    if(state.track&&state.track.hit){
      var hit=state.track.hit;
      var note=(it.progressNote?it.progressNote+'；':'')+'肉咖查到：'+hit.what+'（'+hit.source+'，'+fmtWhen(hit.when)+'）';
      if(A()&&A().patchItem) A().patchItem(it.id,{progressNote:note});
      state.track.status='applied';
      toast('已套用到進度（只留在這次預覽）');
    }
    paint(); return;
  }
  if(act==='track-no'){
    if(state.track) state.track.status='rejected';
    toast('已記下，不會套用'); paint(); return;
  }
  if(act==='step-done'){
    var sk=el.dataset.sk, steps=cloneSteps(it);
    var s=steps.filter(function(x){return x.key===sk;})[0];
    if(!s){ toast('找不到這一步',{bad:true}); return; }
    s.status='done'; s.doneAt=now();
    var next=steps.filter(function(x){return x.status==='pending';})[0];
    if(next) next.status='current';
    if(A()&&A().patchItem) A().patchItem(it.id,{progressSteps:steps, progressStatus:'active', progressBlocker:''});
    state.stuckKey=null;
    toast('已標成做好了（只留在這次預覽）');
    paint(); return;
  }
  if(act==='step-stuck'){ state.stuckKey=el.dataset.sk; state.open['step-'+el.dataset.sk]=true; paint();
    setTimeout(function(){ var i=document.getElementById('pj-stuck'); if(i) i.focus(); },30);
    return;
  }
  if(act==='stuck-cancel'){ state.stuckKey=null; paint(); return; }
  if(act==='stuck-send'){
    var sk=el.dataset.sk, box=document.getElementById('pj-stuck');
    var reason=((box&&box.value)||'').trim();
    var steps=cloneSteps(it);
    var s=steps.filter(function(x){return x.key===sk;})[0];
    if(s) s.status='blocked';
    if(A()&&A().patchItem) A().patchItem(it.id,{progressSteps:steps, progressStatus:'blocked', progressBlocker:reason||'卡住，原因沒寫'});
    state.stuckKey=null;
    toast(reason?'已記下卡住原因（只留在這次預覽）':'已標成卡住（沒寫原因，只留在這次預覽）');
    paint(); return;
  }
  if(act==='do'){
    /* 讓官方 handler 處理 hold / unstash / yes / del / no。專案頁在動作後關掉或重畫。 */
    state.menu=false;
    if(el.dataset.act==='yes'||el.dataset.act==='del'||el.dataset.act==='no'||el.dataset.act==='hold'||el.dataset.act==='unstash'){
      /* click will also bubble to official app if we don't stop it. Our listener is on pix-proj click; official is document click. Let it propagate unless we already handled. */
    }
    return;
  }
  if(act==='arch'||act==='reopen'||act==='purge'){ toast('這個功能還沒開通，不能假裝存好了',{bad:true}); return; }
}

function enhanceActs(){
  document.querySelectorAll('.acts [data-act="del"]:not([data-bypass-hold])').forEach(function(btn){
    if(btn.parentNode.querySelector('[data-act="del"][data-bypass-hold]')) return;
    var n=document.createElement('button');
    n.className=btn.className;
    n.type='button';
    n.dataset.act='del';
    n.dataset.id=btn.dataset.id;
    n.setAttribute('data-bypass-hold','1');
    n.setAttribute('aria-label','直接刪掉，不用按住');
    n.textContent='直接刪掉';
    btn.after(n);
  });
  document.querySelectorAll('.acts [data-act="no"]:not([data-bypass-hold]), #drawer [data-act="no"]:not([data-bypass-hold]), #drawer [data-act="del"]:not([data-bypass-hold])').forEach(function(btn){
    if(btn.dataset.act==='no' && btn.parentNode.querySelector('[data-act="no"][data-bypass-hold]')) return;
    if(btn.dataset.act==='del' && btn.parentNode.querySelector('[data-act="del"][data-bypass-hold]')) return;
    if(btn.closest('.acts')&&btn.dataset.act==='del') return; /* already handled */
    var n=document.createElement('button');
    n.className=btn.className;
    n.type='button';
    n.dataset.act=btn.dataset.act;
    n.dataset.id=btn.dataset.id;
    n.setAttribute('data-bypass-hold','1');
    n.textContent=btn.dataset.act==='del'?'直接刪掉':'直接不做';
    n.setAttribute('aria-label', n.textContent+'，不用按住');
    btn.after(n);
  });
}

function intercept(e){
  var el=e.target.closest&&e.target.closest('[data-act]');
  if(!el) return;
  var act=el.dataset.act, id=el.dataset.id;
  if(OPEN_ACTS[act]&&id){
    e.preventDefault(); e.stopImmediatePropagation();
    openProj(id); return;
  }
}

function onPop(e){
  var id=(e.state&&e.state.pixProj)||new URL(location.href).searchParams.get('proj');
  if(id) openProj(id,true);
  else if(state.id) closeProj(true);
}

function onKey(e){
  if(e.key!=='Escape'||!state.id) return;
  if(state.chat){ state.chat=false; paint(); e.preventDefault(); return; }
  if(state.menu){ state.menu=false; paint(); e.preventDefault(); return; }
  if(state.edit){ state.edit=null; state.draft=null; paint(); e.preventDefault(); return; }
  closeProj(); e.preventDefault();
}

function bind(){
  document.addEventListener('click', intercept, true);
  document.addEventListener('click', onPj);
  window.addEventListener('popstate', onPop);
  document.addEventListener('keydown', onKey);
  new MutationObserver(function(){ enhanceActs(); }).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
  enhanceActs();
  var q=new URL(location.href).searchParams.get('proj');
  if(q) setTimeout(function(){ openProj(q,true); }, 50);
}

var tries=0, itv=setInterval(function(){
  if(window.__haokaApp){ clearInterval(itv); bind(); return; }
  if(++tries>80) clearInterval(itv);
}, 100);

/* v99：從首頁說話列直接進這一案的對話 */
function openChatOf(id){
  openProj(id); if(state.id!==id) return;
  state.chat=true; if(A()&&A().markSeen) A().markSeen(id); paint();
}
window.__pixProj={ open:openProj, openChat:openChatOf, close:closeProj, refresh:paint, state:function(){return state;} };
})();
