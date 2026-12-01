/* 預覽專用：成員小臉與暱稱。檔案在 faces/，透明底，不包圓底。不進正式版。 */
(function(){
if(!window.PIX_PREVIEW) return;
'use strict';

var NICK={
  'Louis':'巴西','詹家維':'巴西',
  '同事 A':'石頭','張佑維':'石頭',
  '蘇尚珄':'Borry',
  '蔡博森':'Bosen',
  '包承益':'阿包','承益':'阿包',
  '林曦':'CC','C.C.':'CC','C.C':'CC',
  'Company Claude':'示範操作'
};
var HAS={ '巴西':1,'石頭':1,'Bosen':1,'CC':1,'阿包':1,'Borry':1 };

function esc(s){
  return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);
  });
}
function nick(name){
  var n=String(name==null?'':name).trim();
  return NICK[n]||n;
}
function hasFace(name){ return !!HAS[nick(name)]; }
function faceSrc(name, px){
  var n=nick(name);
  if(!HAS[n]) return '';
  var file=n + (px<=32?'-32.png':px<=48?'-48.png':'-64.png');
  return 'faces/'+encodeURIComponent(file);
}
/* px：顯示尺寸。房間頭 52 用 -64；列內 32 用 -32。 */
function faceHtml(name, px, cls){
  px=px||32;
  var n=nick(name), src=faceSrc(name, px);
  var klass='xl-face'+(cls?' '+cls:'');
  if(!src){
    return '<span class="'+klass+' xl-empty" style="width:'+px+'px;height:'+px+'px" title="'+esc(n||'還沒指定')+'" aria-hidden="true"></span>';
  }
  return '<img class="'+klass+'" src="'+src+'" width="'+px+'" height="'+px+'" alt="'+esc(n)+'">';
}

window.__pixFaces={ nick:nick, hasFace:hasFace, faceSrc:faceSrc, faceHtml:faceHtml };
})();
