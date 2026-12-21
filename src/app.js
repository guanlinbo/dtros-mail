(()=>{
'use strict';
window.__appVersion='__RELEASE__';
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={email:'',pass:'',google:false,hasMore:false,totalKnown:false,session:null,accountId:'',mailboxes:[],byRole:{},curBox:null,mails:[],sel:null,query:'',pos:0,total:0,identity:null,composeAtts:[],loadImages:false,checked:new Set(),draftId:null,draftTimer:null,draftSaving:false,contacts:[],settings:{name:'',signature:''},knownInboxIds:new Set(),esFails:0,focusIdx:-1,contactCards:[],addressBookId:null,calMonth:new Date(),calEvents:[],calEditId:null,calEditInvited:false,sieveScripts:[],view:'box',identities:[],fromEmail:'',labels:[],templates:[],accounts:[],deviceId:'',aiConfigured:false,passkey:false,trackMap:{},snoozeIds:new Set(),cat:'primary',catLoading:false,catGen:0,displayLimit:50,threadMode:false,expandedThreads:new Set(),groups:[],privacyStats:null,bimiCache:{},bimiPending:new Set()};
const COLORS=['#1a73e8','#e8710a','#188038','#7b1fa2','#c5221f','#00838f','#5f6368'];
function authH(){return S.google?'':'Basic '+btoa(unescape(encodeURIComponent(S.email+':'+S.pass)))}
function ah(extra){const h=Object.assign({},extra||{});if(!S.google)h.Authorization=authH();return h}
function clearToastTimers(t){clearTimeout(t._timer);clearInterval(t._countTimer)}
function toast(m,ms=3200){const t=$('#toast');clearToastTimers(t);t.textContent=m;t.classList.add('on');t._timer=setTimeout(()=>t.classList.remove('on'),ms)}
async function jmap(calls,retried){
  let r;
  try{
    const ctl=('AbortController' in window)?new AbortController():null;
    const timer=ctl?setTimeout(()=>ctl.abort(),30000):null;
    r=await fetch(S.session.apiUrl,{method:'POST',headers:ah({'Content-Type':'application/json'}),signal:ctl?ctl.signal:undefined,
      body:JSON.stringify({using:['urn:ietf:params:jmap:core','urn:ietf:params:jmap:mail','urn:ietf:params:jmap:submission','urn:ietf:params:jmap:contacts','urn:ietf:params:jmap:calendars','urn:ietf:params:jmap:vacationresponse','urn:ietf:params:jmap:sieve','urn:ietf:params:jmap:mdn','urn:stalwart:jmap'].filter(key=>Object.hasOwn(S.session.capabilities||{},key)),methodCalls:calls})});
    if(timer)clearTimeout(timer);
  }catch(e){
    const readOnly=calls.every(c=>/\/(get|query|changes)$/.test(c[0]));
    if(readOnly&&!retried){await new Promise(res=>setTimeout(res,600));return jmap(calls,true)}
    throw new Error(e&&e.name==='AbortError'?'请求超时，请检查网络后重试':'网络连接失败，请检查网络后重试');
  }
  if(r.status===401)throw new Error('登录已失效，请刷新重新登录');
  if(!r.ok)throw new Error('请求失败（'+r.status+'）');
  const j=await r.json();
  return j.methodResponses.map(m=>{if(m[0]==='error')throw new Error(m[1].description||m[1].type||'JMAP 错误');return m[1]});
}
function fmtTime(iso){if(!iso)return'';const d=new Date(iso),now=new Date();
  if(d.toDateString()===now.toDateString())return d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
  if(d.getFullYear()===now.getFullYear())return (d.getMonth()+1)+'月'+d.getDate()+'日';
  return d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()}
function fmtFull(iso){return iso?new Date(iso).toLocaleString('zh-CN',{hour12:false}):''}
function headerVal(m,name){const h=(m.headers||[]).find(x=>x.name&&x.name.toLowerCase()===name);return h?h.value:''}
function sentInstant(m){const raw=m.sentAt||headerVal(m,'date');if(!raw)return null;const d=new Date(raw);return isNaN(d)?null:d}
function fmtDuration(ms){if(ms==null||isNaN(ms)||ms<0)return'';const sec=Math.round(ms/1000);
  if(sec<60)return sec+' 秒';const min=Math.floor(sec/60);if(min<60)return min+' 分钟';
  const h=Math.floor(min/60),m=min%60;if(h<24)return h+' 小时'+(m?m+' 分钟':'');
  const d=Math.floor(h/24);return d+' 天'+(h%24?(h%24)+' 小时':'')}
function mailTimeDetail(m){const sent=sentInstant(m),recv=m.receivedAt?new Date(m.receivedAt):null;
  let h='';if(sent)h+='<br>发送：'+fmtFull(sent.toISOString());
  if(recv&&!isNaN(recv))h+='<br>收到：'+fmtFull(recv.toISOString());
  if(sent&&recv&&!isNaN(recv))h+='<br>投递耗时：'+fmtDuration(recv-sent);
  return h}
function fmtSize(n){if(!n&&n!==0)return'';if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';
  if(n<1073741824)return (n/1048576).toFixed(1)+' MB';return (n/1073741824).toFixed(2)+' GB'}
function addrName(a){return a&&a[0]?(a[0].name||a[0].email||''):''}
function addrText(a){return (a||[]).map(x=>x.name?(/[,;，；]/.test(x.name)?JSON.stringify(x.name):x.name)+' <'+x.email+'>':x.email).join(', ')}
function colorOf(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]}
const ICON_PATHS={
menu:'M4 7h16M4 12h16M4 17h16',
search:'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm4.5 10.5L20 20',
users:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c.6-3.2 3-5 6-5s5.4 1.8 6 5M16 5.2a3.5 3.5 0 0 1 0 6.3M17.5 15.4c2 .6 3.3 2.1 3.7 4.6',
megaphone:'M4 11v3l13 5V6L4 11Zm0 3v5a2 2 0 0 0 2 2h1v-7M17 8.5a4 4 0 0 1 0 7',
newspaper:'M5 5h13v14H5zM18 8h2v9a2 2 0 0 1-2 2M8 9h7M8 13h7M8 17h4',
calendar:'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm-1 4h16M8 3v4M16 3v4',
moon:'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z',
sun:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4',
gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.5 7.5 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-4L10 5.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.5 2.6h4l.5-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.06-.4.1-.8.1-1.2Z',
pen:'M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4L16.5 4.5Z',
x:'M6 6l12 12M18 6L6 18',
inbox:'M4 5h16v11h-5l-2 3h-2l-2-3H4V5Zm0 11 3-7h10l3 7',
send:'M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z',
draft:'M6 3h9l4 4v14H6V3Zm9 0v4h4M9 12h6M9 16h6',
junk:'M12 3 2.5 20h19L12 3Zm0 7v4m0 3.5v.5',
trash:'M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6',
archive:'M4 4h16v5H4zM6 9v11h12V9M10 13h4',
folder:'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
star:'m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z',
clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3.5 2',
snooze:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3.5 2M5 3 3 5m16-2 2 2',
clip:'m20 12.5-8.2 8.2a5 5 0 0 1-7-7L13 5.5a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.2-7.2',
eye:'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
link:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7',
cloud:'M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 12 3.5 3.5 0 0 0 7 18Z',
spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 11 .9 2.6L22.5 17.5l-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14Z',
globe:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z',
download:'M12 4v11m0 0 4.5-4.5M12 15 7.5 10.5M4 20h16',
mail:'M4 6h16v12H4zM4 7l8 6 8-6',
refresh:'M20 12a8 8 0 1 1-2.3-5.6M20 3v4h-4',
reply:'M9 8 4 12l5 4M4 12h9a7 7 0 0 1 7 7v1',
forward:'m15 8 5 4-5 4m5-4H11a7 7 0 0 0-7 7v1',
check:'m5 12.5 4.5 4.5L19 7.5',
key:'M14 10a4 4 0 1 0-4 4c.4 0 .8-.1 1.2-.2L13 15.6V18h2.5v2.5H18V18l-4.8-4.8c.5-.7.8-1.4.8-2.2Z',
bell:'M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15L6 16Zm4 6a2 2 0 0 0 4 0',
tag:'M3 12V4h8l9 9-8 8-9-9Zm4-4h.01',
back:'M15 5l-7 7 7 7',
report:'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
dots:'M12 5h.01M12 12h.01M12 19h.01',
print:'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2m-12-3h12v6H6v-6Z',
verified:'M12 2l2.4 2.1 3.1-.5 1.1 3 3 1.1-.5 3.1L23 13l-2 2.4.5 3.1-3 1.1-1.1 3-3.1-.5L12 24l-2.4-2-3.1.5-1.1-3-3-1.1.5-3.1L1 13l2-2.4-.5-3.1 3-1.1 1.1-3 3.1.5L12 2Zm-1.2 14.5 5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3Z',
shield:'M12 3 5 5.5v5c0 4.6 3 8.4 7 10 4-1.6 7-5.4 7-10v-5L12 3Zm-3.5 9 2.5 2.5 4.5-4.5'};
function ic(n,cls){return '<svg class="ic '+(cls||'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(ICON_PATHS[n]||ICON_PATHS.mail)+'"/></svg>'}
function starIc(on){return '<svg class="ic" viewBox="0 0 24 24" fill="'+(on?'#f9ab00':'none')+'" stroke="'+(on?'#f9ab00':'currentColor')+'" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="'+ICON_PATHS.star+'"/></svg>'}
function skeletonList(){return '<div class="skel-wrap" aria-label="加载中">'+Array.from({length:7},()=>'<div class="skel-row"><span class="skel skel-ava"></span><span class="skel-lines"><span class="skel skel-l1"></span><span class="skel skel-l2"></span></span></div>').join('')+'</div>'}
function skeletonReading(){return '<div class="skel-wrap reading-skel" aria-label="加载中"><span class="skel skel-title"></span><span class="skel skel-meta"></span><span class="skel skel-p"></span><span class="skel skel-p w90"></span><span class="skel skel-p w70"></span><span class="skel skel-p w95"></span><span class="skel skel-p w60"></span></div>'}
function emptyState(icon,title,sub){return '<div class="empty-state"><span class="empty-ic">'+ic(icon)+'</span><div class="empty-title">'+esc(title)+'</div>'+(sub?'<div class="empty-sub">'+esc(sub)+'</div>':'')+'</div>'}


function renderShell(){
  $('#app').innerHTML=`
  <div class="topbar"><button class="icon-btn" id="menu-btn" aria-label="文件夹">${ic('menu')}</button>
    <div class="logo"><span class="mark">D</span>DTROS Mail</div>
    <div class="search" style="position:relative">${ic('search')}<input id="q" autocomplete="off" placeholder="搜索：from: to: subject: has:attachment is:unread label: before:2026-01-01"></div>
    <div class="acct-wrap"><button class="avatar" id="avatar-btn" title="${esc(S.email)}（账号与头像）">${esc((S.email[0]||'D').toUpperCase())}</button><div class="account-menu" id="account-menu" hidden></div></div>
    ${S.session?.dtrosAdmin === true?`<button class="logout nav-btn" id="admin-open" title="管理员">${ic('shield')}<span>管理</span></button>`:''}<button class="logout nav-btn" id="contacts-open">${ic('users')}<span>联系人</span></button><button class="logout nav-btn" id="calendar-open">${ic('calendar')}<span>日历</span></button><button class="icon-btn" id="theme-toggle" title="深色模式" aria-label="深色模式">${ic('moon')}</button><button class="logout nav-btn" id="settings-open" title="设置">${ic('gear')}<span>设置</span></button><button class="logout" id="logout">退出</button></div>
  <div class="panes">
    <div class="drawer-overlay" id="drawer-overlay" hidden></div>
    <aside class="folders" id="folders"><div class="drawer-head"><span>DTROS Mail</span><button class="icon-btn" id="drawer-close" aria-label="关闭文件夹">${ic('x')}</button></div><button class="compose-btn" id="compose-open">${ic('pen')}<span>写邮件</span></button>
      <div id="folder-list"></div><div id="view-list"></div><div class="quota" id="quota"></div></aside>
    <div class="list"><div class="list-head"><span id="list-title" style="font-size:16px;color:#1f2328;font-weight:700">收件箱</span>
      <span class="list-head-actions"><span id="list-count"></span> <button class="refresh" id="thread-toggle" title="按会话分组">会话：关</button> <button class="refresh" id="empty-box" hidden>清空</button> <button class="refresh" id="refresh">${ic('refresh')} 刷新</button></span></div>
      <div id="cat-tabs" class="cat-tabs" hidden></div><div id="offline-bar" class="offline-bar" hidden></div>
      <div class="batch" id="batch" hidden><label><input type="checkbox" id="check-all"> 全选</label><span id="batch-n"></span>
      <button data-batch="read">标已读</button><button data-batch="unread">标未读</button><button data-batch="delete">删除</button>
      <select id="batch-move"><option value="">移动到…</option></select></div>
      <div id="mails"></div><button class="more" id="more" hidden>加载更多</button></div>
    <article class="reading" id="reading">${emptyState('mail','选择一封邮件查看','从左侧列表点开一封邮件，这里会显示正文')}</article>
  </div>
  <div class="modal" id="modal">
    <section class="compose-box" role="dialog" aria-labelledby="compose-title">
      <header class="head">
        <span id="compose-title">新邮件</span>
        <span id="draft-state" role="status" aria-live="polite"></span>
        ${writeBtn('c-min','最小化','minimize')}
        ${writeBtn('c-size','放大','expand')}
        ${writeBtn('compose-close','保存并关闭','x')}
      </header>
      <div class="write-fields">
        <div class="write-row from-line"><label for="c-from">发件人</label><select id="c-from" aria-label="发件人"></select></div>
        <button id="address-summary" hidden title="编辑收件人"></button>
        <div id="write-addresses">
          ${addressRow('to','收件人')}
          ${addressRow('cc','抄送')}
          ${addressRow('bcc','密送')}
        </div>
        <datalist id="contacts"></datalist>
        <input id="c-subj" placeholder="主题" aria-label="主题" autocomplete="off">
      </div>
      <div id="c-body" role="textbox" aria-label="邮件正文" aria-multiline="true" class="rich-body" contenteditable="true" data-ph=""></div>
      <div class="write-files"><div id="c-atts"></div><div id="up-progress"></div></div>
      <div class="drop-hint">松开鼠标添加附件</div>
      <div class="write-bottom">
        <div id="write-flags" hidden></div>
        <div class="rich-bar" id="write-format" role="toolbar" aria-label="文字格式">
          ${fmtBtn('undo','撤销')}${fmtBtn('redo','重做')}<i></i>
          <select id="write-font" aria-label="字体" title="字体">
            <option value="Arial, sans-serif">Sans Serif</option><option value="Microsoft YaHei">微软雅黑</option>
            <option value="SimSun">宋体</option><option value="Georgia">Georgia</option>
            <option value="Times New Roman">Times New Roman</option><option value="monospace">等宽字体</option>
          </select>
          <select id="write-size" aria-label="字号" title="字号">
            <option value="2">小</option><option value="3" selected>正常</option><option value="4">大</option><option value="5">特大</option>
          </select><i></i>
          ${fmtBtn('bold','粗体')}${fmtBtn('italic','斜体')}${fmtBtn('underline','下划线')}${fmtBtn('strikeThrough','删除线')}
          <label class="ink-pick" title="文字颜色">A<input id="write-ink" type="color" aria-label="文字颜色" value="#202124"></label><i></i>
          ${writeBtn('write-align','对齐方式','justifyLeft')}
          ${fmtBtn('insertOrderedList','编号列表')}${fmtBtn('insertUnorderedList','项目列表')}
          ${fmtBtn('outdent','减少缩进')}${fmtBtn('indent','增加缩进')}
          ${fmtBtn('removeFormat','清除格式')}
        </div>
        <div class="foot">
          <div class="send-pair"><button class="send" id="c-send" title="发送后 10 秒内可撤销">发送</button>${writeBtn('write-when','定时发送','down')}</div>
          <div class="write-actions">
            <button id="format-toggle" title="文字格式" aria-label="文字格式" aria-controls="write-format" aria-pressed="true">Aa</button>
            ${writeBtn('file-picker','添加附件','clip')}<input type="file" id="c-file" multiple hidden>
            ${writeBtn('rich-link','插入链接','link')}
            ${writeBtn('write-emoji','插入表情','smile')}
            ${writeBtn('cloud-picker','云链接附件','cloud')}<input type="file" id="c-cloud" hidden>
            ${writeBtn('write-privacy','机密模式','lock')}
            ${writeBtn('c-ai','AI 润色','spark')}
            ${writeBtn('write-more','更多选项','dots')}
          </div>
          ${writeBtn('write-discard','舍弃草稿','trash')}
        </div>
        <div class="write-pop" id="pop-when" hidden>
          <label for="c-schedule">定时发送</label>
          <input type="datetime-local" id="c-schedule">
          <div class="pop-line"><button id="unset-time">取消定时</button><button class="accept" id="set-time">确定</button></div>
        </div>
        <div class="write-pop" id="pop-privacy" hidden>
          <label><input type="checkbox" id="c-conf"> 机密模式</label>
          <p>仅发送限时链接，不发送附件。开启后不自动保存草稿。</p>
          <label id="c-conf-exp-wrap" hidden>到期<select id="c-conf-exp"><option value="1">1 小时</option><option value="24">1 天</option><option value="168" selected>7 天</option><option value="720">30 天</option></select></label>
        </div>
        <div class="write-pop" id="pop-more" hidden>
          <label><input type="checkbox" id="c-receipt"> 请求已读回执</label>
          <label title="通过追踪像素记录邮件打开情况"><input type="checkbox" id="c-track"> 打开追踪</label>
          <select id="c-template" aria-label="插入模板"><option value="">插入模板…</option></select>
          <button id="tpl-save">${ic('draft')} 存为模板</button>
        </div>
        <div class="write-pop" id="pop-align" hidden>
          ${fmtBtn('justifyLeft','左对齐')}${fmtBtn('justifyCenter','居中')}${fmtBtn('justifyRight','右对齐')}
        </div>
        <div class="write-pop" id="pop-emoji" hidden>
          ${Array.from('🙂😀😄😂😊😍🤔😉👍👏🙏🤝🎉✨💡✅📌💙').map(x=>'<button data-emoji="'+x+'">'+x+'</button>').join('')}
        </div>
      </div>
    </section>
  </div>
  <dialog id="profile-editor" aria-labelledby="photo-heading">
    <h2 id="photo-heading">个人头像</h2>
    <div id="photo-preview"></div>
    <input id="photo-zoom" type="range" min="1" max="3" value="1" step=".02" aria-label="缩放头像" hidden>
    <div class="photo-tools"><button id="photo-pick">选择图片</button><button id="photo-remove" hidden>移除头像</button></div>
    <input type="file" id="photo-file" accept="image/jpeg,image/png,image/webp" hidden>
    <p id="photo-note" role="status"></p>
    <label><input type="checkbox" id="photo-share"> 允许同域邮箱用户看到我的头像</label>
    <footer><button id="photo-cancel">取消</button><button id="photo-save">保存头像</button></footer>
  </dialog>

  <div class="modal" id="settings-modal"><div class="compose-box settings-box">
    <div class="head">设置 <button id="settings-close" class="icon-btn" aria-label="关闭">${ic('x')}</button></div>
    <div class="settings-body"><button id="photo-settings">更换个人头像</button><label>显示名称<input id="set-name" placeholder="发件人名称"></label>
    <label>签名<textarea id="set-sig" rows="4" placeholder="--\n你的签名"></textarea></label>
    <p class="hint">签名保存在本机浏览器，写邮件时自动带入；显示名称同步到邮箱身份。</p>
    <label>列表密度<select id="density-sel"><option value="comfortable">舒适</option><option value="compact">紧凑</option></select></label>
    <div class="hint">快捷键（非输入状态）：C 写邮件 · / 搜索 · J/K 上下 · Enter 打开 · R 回复 · A 回复全部 · F 转发 · # 删除 · U 标未读 · ? 快捷键帮助 · Esc 关闭</div>
    <button class="send" id="settings-save">保存设置</button>
    <hr><h3>推送通知（Web Push）</h3><p class="hint" id="push-status">加载中…</p>
    <div><button class="send" id="push-enable">开启推送通知</button> <button class="logout" id="push-test">发送测试推送</button> <button class="logout" id="push-disable">关闭推送</button></div>
    <p class="hint">新邮件到达时由服务器经浏览器推送服务提醒；iOS 需先添加到主屏幕。</p>
    <hr><h3>隐藏邮箱（随机别名）</h3><div id="alias-list" class="hint">加载中…</div>
    <label>用途备注（可选）<input id="alias-label" placeholder="例如：某购物网站"></label>
    <button class="send" id="alias-create">生成随机别名</button>
    <p class="hint">别名收信自动进你的收件箱，也可作为发件身份；停用后拒收。最多 50 个。</p>
    <hr><h3>机密邮件</h3><div id="conf-list" class="hint">加载中…</div>
    <button class="logout" id="conf-refresh">刷新列表</button>
    <hr><h3>垃圾邮件学习</h3><p class="hint" id="spam-stats">加载中…</p>
    <hr><h3>离线</h3><p class="hint" id="queue-status">加载中…</p>
    <button class="logout" id="queue-flush">立即同步离线队列</button>
    <hr><h3>邮件模板</h3><div id="template-list" class="hint"></div>
    <hr><h3>导入 / 导出</h3>
    <p class="hint">导入 .eml 到当前文件夹；读信页可导出单封 .eml。联系人可在联系人页导入/导出 vCard。</p>
    <label class="mini-btn opt-link">${ic('download')} 导入 .eml<input type="file" id="import-eml" accept=".eml,message/rfc822" multiple hidden></label>
    <hr><h3>云链接文件</h3><div id="file-list" class="hint"></div>
    <hr><h3>AI</h3><p class="hint" id="ai-status">检测中…</p>
    <hr><h3>安全邮箱（密码恢复）</h3><div id="recovery-box" class="hint">加载中…</div>
    <hr><h3>两步验证（TOTP）</h3><div id="security-box"></div>
    <hr><h3>登录设备</h3><div id="device-list" class="hint"></div>
    <p class="hint">下线只对网页版生效（对方 1 分钟内退出）；IMAP/SMTP 客户端需改密码才能踢掉。</p>
    <hr><h3>登录历史</h3><div id="login-history" class="hint">加载中…</div>
    <hr><h3>Passkey（无密码登录）</h3><div id="passkey-list" class="hint"></div>
    <p class="hint">注册需先用邮箱密码登录；注册后可在登录页点「使用 Passkey 登录」。密码加密保存在服务器用于代理 JMAP，撤销 Passkey 即删除该份保存。</p>
    <button class="send" id="pk-register">注册 Passkey</button>
    <hr><h3>应用专用密码</h3><div id="apppw-list" class="hint"></div>
    <p class="hint">给 IMAP/SMTP/JMAP 客户端用的独立密码，可单独撤销，不影响主密码。创建后只显示一次。由 Stalwart 用户自助接口管理。</p>
    <label>名称<input id="apppw-name" placeholder="例如：手机邮件 App"></label>
    <button class="send" id="apppw-create">创建应用密码</button><div id="apppw-new"></div>
    <hr><h3>黑名单 / 白名单</h3><div id="bw-list" class="hint">加载中…</div>
    <label>类型<select id="bw-kind"><option value="black">黑名单</option><option value="white">白名单</option></select></label>
    <label>匹配<select id="bw-match"><option value="is">发件人邮箱等于</option><option value="domain">发件人域名等于</option><option value="contains">发件人包含</option></select></label>
    <label>邮箱或域名<input id="bw-value" placeholder="spam@example.com 或 example.com"></label>
    <label>黑名单动作<select id="bw-action"><option value="junk">移到垃圾邮件</option><option value="trash">移到已删除</option><option value="discard">直接丢弃</option></select></label>
    <button class="send" id="bw-add">添加黑/白名单</button>
    <p class="hint">白名单优先于黑名单与过滤规则：直接进收件箱并停止后续规则。保存在服务器 Sieve 脚本 dtros-rules。</p>
    <hr><h3>假期自动回复</h3>
    <label><span><input type="checkbox" id="vac-on"> 开启自动回复</span></label>
    <label>开始<input type="datetime-local" id="vac-from"></label>
    <label>结束<input type="datetime-local" id="vac-to"></label>
    <label>主题<input id="vac-subj" placeholder="我正在休假"></label>
    <label>内容<textarea id="vac-body" rows="3" placeholder="收到你的邮件，我会在假期结束后回复。"></textarea></label>
    <button class="send" id="vac-save">保存假期回复</button>
    <hr><h3>过滤规则（Sieve）</h3>
    <div id="rule-list" class="hint">加载中…</div>
    <label>规则名称<input id="rule-name" placeholder="例如：账单归档"></label>
    <label>发件人包含<input id="rule-from" placeholder="billing@example.com"></label>
    <label>主题包含<input id="rule-subj" placeholder="可选"></label>
    <label>动作<select id="rule-action"><option value="archive">移到归档</option><option value="trash">移到已删除</option><option value="junk">移到垃圾邮件</option><option value="read">标为已读</option><option value="discard">直接丢弃</option></select></label>
    <button class="send" id="rule-add">添加规则</button>
    <p class="hint">规则保存在服务器 Sieve 脚本 dtros-rules，收信时自动执行。</p>
    </div></div></div>
  <div class="modal" id="contacts-modal"><div class="compose-box settings-box wide-box">
    <div class="head">联系人 <button id="contacts-close" class="icon-btn" aria-label="关闭">${ic('x')}</button></div>
    <div class="settings-body"><input id="contact-q" placeholder="搜索联系人">
    <div><button class="mini-btn" id="ct-export">导出 vCard</button>
    <label style="cursor:pointer" class="mini-btn">导入 vCard<input type="file" id="ct-import" accept=".vcf,text/vcard" hidden></label></div>
    <div id="contact-list"></div>
    <hr><h3>联系人分组</h3><div id="group-list" class="hint">加载中…</div>
    <label>分组名<input id="group-name" placeholder="例如：家人"></label>
    <label>成员邮箱（逗号分隔）<input id="group-members" placeholder="a@example.com, b@example.com"></label>
    <div><button class="send" id="group-save">保存分组</button></div>
    <p class="hint">写信时收件人填 group:组名（输入框有提示），发送时自动展开为全部成员。</p>
    <hr><h3 id="contact-form-title">新建联系人</h3>
    <label>姓名<input id="ct-name"></label><label>邮箱<input id="ct-email" type="email"></label>
    <label>电话<input id="ct-phone"></label><label>备注<input id="ct-note"></label>
    <div><button class="send" id="ct-save">保存联系人</button> <button class="logout" id="ct-reset">清空表单</button></div>
    </div></div></div>
  <div class="modal" id="calendar-modal"><div class="compose-box settings-box wide-box">
    <div class="head">日历 <button id="calendar-close" class="icon-btn" aria-label="关闭">${ic('x')}</button></div>
    <div class="settings-body"><div class="cal-head"><button class="logout" id="cal-prev">← 上月</button><b id="cal-title"></b><button class="logout" id="cal-next">下月 →</button></div>
    <div id="cal-grid" class="cal-grid"></div><div id="cal-events"></div>
    <hr><h3 id="ev-form-title">新建日程</h3>
    <label>标题<input id="ev-title"></label><label>开始<input type="datetime-local" id="ev-start"></label>
    <label>时长（分钟）<input id="ev-dur" type="number" value="60" min="5"></label>
    <label>地点<input id="ev-loc"></label><label>描述<input id="ev-desc"></label>
    <label>邀请参与者（邮箱，多个用逗号分隔）<input id="ev-participants" placeholder="name@example.com" list="contacts"></label>
    <div class="cal-form-grid"><label>重复<select id="ev-recur"><option value="">不重复</option><option value="daily">每天</option><option value="weekly">每周</option><option value="monthly">每月</option><option value="yearly">每年</option></select></label>
    <label>间隔<input id="ev-recur-interval" type="number" value="1" min="1" max="99"></label>
    <label>重复次数<input id="ev-recur-count" type="number" placeholder="不限" min="1" max="999"></label>
    <label>截止日期<input id="ev-recur-until" type="date"></label></div>
    <label>提醒<select id="ev-alert"><option value="-1">不提醒</option><option value="0">开始时</option><option value="5">提前 5 分钟</option><option value="15" selected>提前 15 分钟</option><option value="30">提前 30 分钟</option><option value="60">提前 1 小时</option><option value="1440">提前 1 天</option></select></label>
    <hr><h3>日历分享 / 订阅链接（ICS）</h3><p class="hint" id="cal-share-status">加载中…</p>
    <input id="cal-share-url" readonly hidden style="width:100%">
    <div><button class="send" id="cal-share-gen">生成 / 重新生成订阅链接</button> <button class="logout" id="cal-share-revoke">撤销链接</button></div>
    <p class="hint">把链接加到 Google / Apple 日历的「通过网址订阅」即可同步；拿到链接的人能看到日程。</p>
    <p class="hint" id="ev-hint">填参与者后保存会自动发送邀请邮件；对方可在邀请邮件或日历里接受/拒绝。</p>
    <div><button class="send" id="ev-save">保存日程</button> <button class="logout" id="ev-cancel" hidden>取消编辑</button></div>
    </div></div></div>
  <div class="modal" id="admin-modal"><div class="compose-box settings-box">
    <div class="head">管理员后台 <button id="admin-close" class="icon-btn" aria-label="关闭">${ic('x')}</button></div>
    <div class="settings-body" id="admin-body"><div class="empty">加载中…</div></div>
  </div></div>
  <div class="toast" id="toast"></div>`;
  $('#logout').onclick=async ev=>{if(ev.currentTarget.disabled)return;ev.currentTarget.disabled=true;try{localStorage.removeItem('dtros-app2-auth');sessionStorage.removeItem('dtros-app2-auth');localStorage.removeItem('dtros-has-session')}catch(e){}if(S.passkey)try{await fetch('/extra/passkey/logout',{method:'POST'})}catch(e){}if(S.google)try{await fetch('/dtros-google/logout',{method:'POST'})}catch(e){}location.reload()};
  const setDrawer=open=>{const f=$('#folders'),ov=$('#drawer-overlay');if(!f)return;f.classList.toggle('open',open);if(ov)ov.hidden=!open;$('#menu-btn')?.setAttribute('aria-expanded',open?'true':'false');document.body.classList.toggle('drawer-open',open)};
  window.__closeDrawer=()=>setDrawer(false);
  $('#menu-btn').onclick=()=>setDrawer(!$('#folders').classList.contains('open'));
  $('#drawer-overlay').onclick=()=>setDrawer(false);
  $('#drawer-close').onclick=()=>setDrawer(false);
  let __touchX=null,__touchY=null;
  $('#folders').addEventListener('touchstart',e=>{const t=e.changedTouches[0];__touchX=t.clientX;__touchY=t.clientY},{passive:true});
  $('#folders').addEventListener('touchend',e=>{if(__touchX==null)return;const t=e.changedTouches[0];if(t.clientX-__touchX<-50&&Math.abs(t.clientY-__touchY)<80)setDrawer(false);__touchX=__touchY=null},{passive:true});
  $('#refresh').onclick=()=>loadMails(true);
  $('#more').onclick=()=>loadMails(false);
  let qt;const runSearch=v=>{S.query=v.trim();closeReading();loadMails(true)};
  $('#q').addEventListener('input',e=>{clearTimeout(qt);qt=setTimeout(()=>runSearch(e.target.value),450)});
  $('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(qt);saveRecentSearch(e.target.value);hideSuggest();runSearch(e.target.value)}
    else if(e.key==='Escape'&&e.target.value){e.target.value='';clearTimeout(qt);hideSuggest();runSearch('')}});
  initSuggest(runSearch);applyDensity();
  const dsel=$('#density-sel');if(dsel){dsel.value=localStorage.getItem('dtros-density')||'comfortable';
    dsel.onchange=()=>{try{localStorage.setItem('dtros-density',dsel.value)}catch(e){}applyDensity()}}
  $('#compose-open').onclick=()=>{window.__closeDrawer&&window.__closeDrawer();openCompose()};
  bindComposer();
  $('#c-file').addEventListener('change',onFiles);

  $('#settings-open').onclick=openSettings;
  $('#settings-close').onclick=()=>$('#settings-modal').classList.remove('on');
  $('#photo-settings').onclick=editProfilePhoto;
  loadProfile();
  $('#settings-save').onclick=saveSettings;
  const admBtn=$('#admin-open');if(admBtn)admBtn.onclick=openAdmin;$('#admin-close').onclick=()=>$('#admin-modal').classList.remove('on');
  $('#contacts-open').onclick=openContacts;$('#contacts-close').onclick=()=>$('#contacts-modal').classList.remove('on');
  $('#calendar-open').onclick=openCalendar;$('#calendar-close').onclick=()=>$('#calendar-modal').classList.remove('on');
  $('#theme-toggle').onclick=toggleTheme;applyTheme();
  $('#ct-save').onclick=saveContact;$('#ct-reset').onclick=resetContactForm;
  $('#contact-q').addEventListener('input',renderContacts);
  $('#cal-prev').onclick=()=>{S.calMonth.setMonth(S.calMonth.getMonth()-1);renderCalendar()};
  $('#cal-next').onclick=()=>{S.calMonth.setMonth(S.calMonth.getMonth()+1);renderCalendar()};
  $('#ev-save').onclick=saveEvent;$('#ev-cancel').onclick=()=>resetEventForm();
  $('#vac-save').onclick=saveVacation;$('#rule-add').onclick=addRule;$('#bw-add').onclick=addBlockWhiteForm;$('#pk-register').onclick=registerPasskey;$('#apppw-create').onclick=createAppPassword;
  $('#avatar-btn').onclick=e=>{e.stopPropagation();const m=$('#account-menu');m.hidden=!m.hidden;renderAccountMenu()};
  document.addEventListener('click',e=>{const m=$('#account-menu');if(m&&!m.hidden&&!e.target.closest('.acct-wrap'))m.hidden=true});
  $('#c-from').onchange=e=>{S.fromEmail=e.target.value};
  $('#c-template').onchange=e=>{if(e.target.value==='')return;const t=S.templates[+e.target.value];if(!t)return;
    if(t.subj)$('#c-subj').value=t.subj;$('#c-body').innerHTML=t.html||esc(t.body||'').replace(/\n/g,'<br>');scheduleDraft();e.target.value=''};
  $('#tpl-save').onclick=()=>{const name=prompt('模板名称');if(!name)return;
    S.templates.push({name,subj:$('#c-subj').value,body:richText(),html:$('#c-body').innerHTML});
    lsSet('dtros-templates-'+S.email,S.templates);renderTemplateOptions();toast('模板已保存')};
  $('#c-cloud').addEventListener('change',async e=>{for(const f of e.target.files){try{await composeJob(()=>cloudUpload(f))}catch(err){toast(err.message,5000)}}e.target.value=''});
  $('#c-ai').onclick=async()=>{const r=await composeJob(()=>aiAction('polish',richText()));if(r){$('#c-body').innerHTML=esc(r).replace(/\n/g,'<br>');scheduleDraft()}};
  $('#import-eml').addEventListener('change',e=>{importEmlFiles([...e.target.files]);e.target.value=''});
  $('#ct-export').onclick=exportVCard;
  $('#ct-import').addEventListener('change',e=>{if(e.target.files[0])importVCard(e.target.files[0]);e.target.value=''});

  $('#empty-box').onclick=emptyBox;
  $('#check-all').onchange=e=>{const pool=S.threadMode?(S.visibleRows||[]):catActive()?S.mails.filter(m=>classifyMail(m)===S.cat):S.mails;S.checked=new Set(e.target.checked?pool.map(m=>m.id):[]);renderList()};
  $$('#batch [data-batch]').forEach(b=>b.onclick=()=>batchAction(b.dataset.batch));
  $('#batch-move').onchange=e=>{if(e.target.value)batchMove(e.target.value);e.target.value=''};
  const box=$('.compose-box');
  ['dragenter','dragover'].forEach(ev=>box.addEventListener(ev,e=>{e.preventDefault();box.classList.add('dragging')}));
  ['dragleave','drop'].forEach(ev=>box.addEventListener(ev,e=>{e.preventDefault();box.classList.remove('dragging')}));
  box.addEventListener('drop',e=>uploadFiles([...e.dataTransfer.files]));
  ['c-subj','c-body'].forEach(id=>$('#'+id).addEventListener('input',scheduleDraft));
  document.addEventListener('keydown',onKeys);
  try{bindRoundU()}catch(e){}
}
const ROLE_ORDER=['inbox','sent','drafts','junk','trash'];
const ROLE_NAME={inbox:'收件箱',sent:'已发送',drafts:'草稿',junk:'垃圾邮件',trash:'已删除',archive:'归档'};
function listTitle(){const inbox=S.byRole.inbox,n=inbox?inbox.unreadEmails||0:0;
  return n?`收件箱 (${n>99?'99+':n}) - DTROS Mail`:'收件箱 - DTROS Mail'}
function updateTitle(){const app=$('#app');
  if(app&&app.classList.contains('reading-open')&&S.sel)
    document.title=`${(S.trSubject&&S.trSubjectId===S.sel.id?S.trSubject:(S.sel.subject||'')).trim()||'(无主题)'} - DTROS Mail`;
  else document.title=listTitle()}
function closeReading(){readSequence++;const app=$('#app');if(app)app.classList.remove('reading-open');updateTitle()}
function updateBadge(){const inbox=S.byRole.inbox,n=inbox?inbox.unreadEmails||0:0;
  updateTitle();
  let link=document.querySelector('link[rel="icon"]');if(!link){link=document.createElement('link');link.rel='icon';document.head.appendChild(link)}
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.fillStyle='#1a73e8';x.beginPath();x.roundRect(0,0,64,64,14);x.fill();x.fillStyle='#fff';x.font='bold 36px Arial';x.textAlign='center';x.fillText('D',32,45);
  if(n){x.fillStyle='#d93025';x.beginPath();x.arc(50,14,13,0,7);x.fill();x.fillStyle='#fff';x.font='bold 15px Arial';x.fillText(n>9?'9+':String(n),50,19)}
  link.href=c.toDataURL();}
function renderFolders(){
  const sorted=S.mailboxes.filter(m=>m.name!=='Snoozed').sort((a,b)=>{
    const ia=ROLE_ORDER.indexOf(a.role),ib=ROLE_ORDER.indexOf(b.role);
    return (ia<0?99:ia)-(ib<0?99:ib)||a.name.localeCompare(b.name)});
  const FIC={inbox:'inbox',sent:'send',drafts:'draft',junk:'junk',trash:'trash',archive:'archive'};
  $('#folder-list').innerHTML=sorted.map(m=>
    `<button class="folder ${S.curBox&&m.id===S.curBox.id?'on':''}" data-id="${m.id}"><span class="folder-l">${ic(FIC[m.role]||'folder')}<span>${esc(ROLE_NAME[m.role]||m.name)}</span></span>${m.unreadEmails?`<span class="n">${m.unreadEmails>99?'99+':m.unreadEmails}</span>`:''}</button>`).join('');
  $$('#folder-list .folder').forEach(b=>b.onclick=()=>{
    S.curBox=S.mailboxes.find(m=>m.id===b.dataset.id);S.view='box';S.query='';$('#q').value='';S.checked.clear();
    closeReading();window.__closeDrawer&&window.__closeDrawer();const ob=$('#offline-bar');if(ob)ob.hidden=true;renderFolders();renderViews();loadMails(true)});
  const bm=$('#batch-move');if(bm)bm.innerHTML='<option value="">移动到…</option>'+sorted.map(m=>`<option value="${m.id}">${esc(ROLE_NAME[m.role]||m.name)}</option>`).join('');
  const eb=$('#empty-box');if(eb)eb.hidden=!(S.curBox&&['junk','trash'].includes(S.curBox.role));
  updateBadge();
}
async function loadMailboxes(){
  const [res]=await jmap([['Mailbox/get',{accountId:S.accountId,properties:['id','name','role','totalEmails','unreadEmails']},'0']]);
  S.mailboxes=res.list||[];S.byRole={};
  for(const m of S.mailboxes)if(m.role)S.byRole[m.role]=m;
  if(!S.curBox)S.curBox=S.byRole.inbox||S.mailboxes[0];
  renderFolders();
}
async function loadQuota(){
  try{
    const r=await fetch(S.session.apiUrl,{method:'POST',headers:ah({'Content-Type':'application/json'}),
      body:JSON.stringify({using:['urn:ietf:params:jmap:core','urn:ietf:params:jmap:quota'],
        methodCalls:[['Quota/get',{accountId:S.accountId},'0']]})});
    const j=await r.json();const q=j.methodResponses[0][1].list?.find(x=>x.resourceType==='octets')||j.methodResponses[0][1].list?.[0];
    if(q&&q.hardLimit){const pct=Math.min(100,q.used/q.hardLimit*100);
      $('#quota').innerHTML=`${fmtSize(q.used)} / ${fmtSize(q.hardLimit)}<div class="bar"><i style="width:${pct}%"></i></div>邮箱空间`;return}
  }catch(e){}
  $('#quota').textContent='';
}
async function loadCategoryMails(reset){
  $('#list-title').textContent=ROLE_NAME[S.curBox?.role]||S.curBox?.name||'收件箱';
  if(!reset){S.displayLimit+=50;renderList();return}
  const gen=++S.catGen;S.displayLimit=50;S.catLoading=true;S.pos=0;S.hasMore=false;
  if(!S.mails.length)$('#mails').innerHTML=skeletonList();
  renderCatTabs();
  const props=['id','threadId','mailboxIds','keywords','receivedAt','from','to','cc','subject','preview','hasAttachment','attachments','bodyStructure','header:List-Unsubscribe','header:Authentication-Results:asText','header:BIMI-Selector:asText'];
  const fetchPage=async position=>{
    const [q,g]=await jmap([
      ['Email/query',{accountId:S.accountId,filter:{inMailbox:S.curBox.id},sort:[{property:'receivedAt',isAscending:false}],position,limit:200,calculateTotal:true},'0'],
      ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},properties:props},'1']]);
    const byId={};for(const m of g.list||[])byId[m.id]=m;
    return{total:q.total,ids:q.ids||[],mails:(q.ids||[]).map(id=>byId[id]).filter(Boolean)};
  };
  try{
    const first=await fetchPage(0);
    if(gen!==S.catGen)return;
    let all=first.mails;const seen=new Set(all.map(m=>m.id));
    S.totalKnown=first.total!=null;S.total=first.total??all.length;S.mails=all;S.pos=all.length;
    renderList();
    const positions=[];for(let p=200;p<S.total;p+=200)positions.push(p);
    let idx=0;
    const worker=async()=>{while(idx<positions.length){
      const page=await fetchPage(positions[idx++]);
      if(gen!==S.catGen)return;
      for(const m of page.mails)if(!seen.has(m.id)){seen.add(m.id);all.push(m)}
      all.sort((a,b)=>String(b.receivedAt||'').localeCompare(String(a.receivedAt||'')));
      S.mails=all;S.pos=all.length;renderList();
    }};
    await Promise.all(Array.from({length:Math.min(4,positions.length)},worker));
    if(gen!==S.catGen)return;
    S.catLoading=false;S.total=all.length;S.totalKnown=true;S.pos=all.length;S.hasMore=false;
    const ob=$('#offline-bar');if(ob)ob.hidden=true;
    renderList();cacheListSnapshot();
  }catch(e){
    if(gen!==S.catGen)return;
    S.catLoading=false;
    if(await loadCachedList())return;
    renderCatTabs();$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>';
  }
}
async function loadMails(reset){
  if(catActive())return loadCategoryMails(reset);
  S.catGen++;S.catLoading=false;
  if(reset){S.pos=0;S.mails=[];S.displayLimit=50}
  $('#list-title').textContent=S.query?'搜索结果':S.view==='star'?'星标邮件':S.view.startsWith('label:')?('标签：'+(S.labels.find(l=>l.slug===S.view.slice(6))?.name||'')):(ROLE_NAME[S.curBox?.role]||S.curBox?.name||'');
  if(!S.mails.length)$('#mails').innerHTML=skeletonList();
  const filter=S.query?parseSearch(S.query):S.view==='star'?{hasKeyword:'$flagged'}:S.view.startsWith('label:')?{hasKeyword:'label-'+S.view.slice(6)}:{inMailbox:S.curBox.id};
  try{
    const [q,g]=await jmap([
      ['Email/query',{accountId:S.accountId,filter,sort:[{property:'receivedAt',isAscending:false}],
        position:S.pos,limit:50,calculateTotal:true},'0'],
      ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},
        properties:['id','threadId','mailboxIds','keywords','receivedAt','from','to','cc','subject','preview','hasAttachment','attachments','bodyStructure','header:List-Unsubscribe','header:Authentication-Results:asText','header:BIMI-Selector:asText']},'1']]);
    S.totalKnown=q.total!=null;S.total=q.total??(S.pos+(q.ids||[]).length);S.pos+=(q.ids||[]).length;S.hasMore=S.totalKnown?S.pos<S.total:(q.ids||[]).length>=50;
    const byId={};for(const m of g.list||[])byId[m.id]=m;
    S.mails=S.mails.concat((q.ids||[]).map(id=>byId[id]).filter(Boolean));
    const ob=$('#offline-bar');if(ob)ob.hidden=true;
    renderList();cacheListSnapshot();
    if(S.curBox&&S.curBox.role==='sent')extra('/extra/track/list').then(j=>{S.trackMap=j.items||{};renderList()}).catch(()=>{});
  }catch(e){if(reset&&await loadCachedList())return;$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}
}
// Single source for both the mailbox row and the reading pane. Never mutate S.mails.
function conversationGroups(messages){
  const seen=new Set(),threads=new Map(),result=new Map();
  for(const m of messages){
    if(seen.has(m.id))continue;
    seen.add(m.id);
    const id=m.threadId&&!m.keywords?.$draft?'server:'+m.threadId:'mail:'+m.id;
    if(!threads.has(id))threads.set(id,[]);
    threads.get(id).push(m);
  }
  const participants=list=>(list||[]).map(a=>String(a.email||'').trim().toLowerCase()).filter(Boolean).sort();
  function noticeKey(m){
    const title=(m.subject||'').trim().replace(/\s+/g,' ').toLowerCase();
    const from=participants(m.from),to=participants(m.to);
    if(!title||!from.length||!to.length||m.keywords?.$draft)return null;
    return JSON.stringify([title,from,to,participants(m.cc)]);
  }
  for(const [id,list] of threads){
    const fallback=noticeKey(list[0]);
    const key=fallback&&list.every(m=>noticeKey(m)===fallback)?fallback:id;
    if(!result.has(key))result.set(key,[]);
    for(const m of list)result.get(key).push(m);
  }
  const newest=(a,b)=>String(b.receivedAt||'').localeCompare(String(a.receivedAt||''));
  return [...result.values()].map(g=>g.sort(newest)).sort((a,b)=>newest(a[0],b[0]));
}
function conversationDefault(setting){return setting!=='0'}
function conversationHistory(members){
  const older=members.slice(1).reverse();
  return members.length>5?{start:older.slice(0,1),middle:older.slice(1,-1),end:older.slice(-1)}
    :{start:older,middle:[],end:[]};
}
function syncConversationButton(){
  const button=$('#thread-toggle');if(!button)return;
  button.textContent=S.threadMode?'会话：开':'会话：关';
  button.setAttribute('aria-pressed',String(!!S.threadMode));
  button.title=S.threadMode?'关闭会话分组，逐封显示':'按会话分组';
  button.classList.toggle('on',!!S.threadMode);
}
function conversationRows(groups){
  let html='';
  for(const list of groups){
    const head=list[0],key=head.id,expanded=S.expandedThreads.has(key);
    if(list.length===1){html+=mailRowHtml(head);continue}
    S.conversations.set(head.id,list);
    const unreadN=list.filter(m=>!m.keywords?.$seen).length;
    html+=mailRowHtml(head,{key,expanded,unreadN,count:list.length});
    if(expanded)html+=list.slice(1).map(m=>mailRowHtml(m,{sub:true})).join('');
  }
  return html;
}
function conversationPeek(m){
  const label=addrName(m.from)||'(无发件人)';
  const preview=trClean(m.preview||'')||(m.hasAttachment?'含附件':'(无正文)');
  const wrapper=document.createElement('div');
  wrapper.className='cv-summary';
  wrapper.innerHTML='<button type="button" class="cv-peek" aria-expanded="false">'+
    '<span class="ava" style="background:'+colorOf(label)+'">'+esc(Array.from(label)[0].toUpperCase())+'</span>'+
    '<span class="cv-text"><span class="cv-top"><b>'+esc(label)+'</b><time title="'+esc(fmtFull(m.receivedAt))+'">'+esc(fmtRel(m.receivedAt))+'</time></span>'+
    '<span class="cv-snippet" dir="auto">'+esc(preview)+'</span></span></button>'+
    '<button type="button" class="tool-btn cv-star"></button>';
  contactPhoto(wrapper.querySelector('.ava'),m.from?.[0]?.email);
  return wrapper;
}
function conversationFlag(el,m){
  const icon=el.querySelector('.cv-star');
  function refresh(){
    const active=!!m.keywords?.$flagged;
    icon.title=active?'取消星标':'加星标';icon.setAttribute('aria-label',icon.title);
    icon.innerHTML=starIc(active);
  }
  refresh();
  icon.onclick=async()=>{
    icon.disabled=true;
    try{await toggleStar(m);refresh()}catch{toast('星标更新失败')}finally{icon.disabled=false}
  };
}
function conversationHistoryBody(target,m){
  const raw=bodyHtml(m),plain=bodyText(m);
  if(raw&&!htmlIsPlainConverted(raw,plain)){
    const safe=sanitizeHtml(raw,false);
    const frame=document.createElement('iframe');
    frame.title='较早的邮件正文';frame.setAttribute('sandbox','allow-popups allow-popups-to-escape-sandbox');
    frame.referrerPolicy='no-referrer';
    frame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">'+
      '<style>body{margin:0;font:15px/1.75 system-ui,sans-serif;overflow-wrap:anywhere;background:white;color:#202124}img,table{max-width:100%}img:not([src]){display:none}a{color:#1a73e8}</style></head><body>'+safe.html+'</body></html>';
    target.append(frame);
    if(safe.blocked||safe.trackers){
      const note=document.createElement('small');note.textContent='已拦截远程图片和追踪内容';target.prepend(note);
    }
  }else{
    const content=document.createElement('div');
    content.innerHTML=plainToHtml(plain||'(无正文)');target.append(content);
  }
  if(collectAttachments(m).length){
    const container=document.createElement('div');container.className='cv-attachments';
    container.innerHTML=attachmentsHtml(m).replace('id="att-download-all"','data-cv-all');
    target.append(container);bindAttachments(m,container);
  }
}
function mountConversation(m){
  const members=S.threadMode&&S.conversations?.get(m.id);
  if(!members||members.length<2)return;
  const root=$('#reading'),subject=root.querySelector('.read-subject');
  const stack=document.createElement('div');stack.className='cv-stack';
  const control=document.createElement('button');
  control.className='tool-btn cv-toggle-all';control.type='button';
  subject.append(control);
  const latest=document.createElement('section');latest.className='cv-item cv-latest';
  const current=document.createElement('div');current.className='cv-content';
  while(subject.nextElementSibling)current.append(subject.nextElementSibling);
  root.append(stack);
  const items=[],queue=[];
  let loading=0;
  function pump(){
    while(loading<3&&queue.length&&stack.isConnected){
      const item=queue.shift();
      if(item.content.hidden){item.loading=false;continue}
      loading++;loadPrevious(item).finally(()=>{loading--;item.loading=false;pump()});
    }
  }
  async function loadPrevious(item){
    const {summary,content,mail}=item,area=content.querySelector('.cv-body');
    try{
      const value=await fetchMailBody(mail.id).catch(()=>idbGet('body:'+S.email+':'+mail.id));
      if(!value)throw new Error('unavailable');
      if(!stack.isConnected||content.hidden)return;
      area.replaceChildren();conversationHistoryBody(area,value);item.loaded=true;
      const reply=content.querySelector('.cv-reply');reply.disabled=false;
      reply.onclick=()=>openCompose({to:addrText(value.from),subj:'Re: '+(value.subject||''),
        body:'\n\n--- 原邮件 ---\n'+(bodyText(value)||mailPlainText(value)||'')});
      if(!mail.keywords?.$seen){
        try{
          const [res]=await jmap([['Email/set',{accountId:S.accountId,update:{[mail.id]:{'keywords/$seen':true}}},'0']]);
          if(!Object.hasOwn(res.updated||{},mail.id))return;
          for(const msg of [mail,value,S.mails.find(x=>x.id===mail.id)])if(msg)msg.keywords={...msg.keywords,$seen:true};
          summary.classList.remove('cv-unread');renderList();loadMailboxes();
        }catch{}
      }
    }catch{
      if(!stack.isConnected)return;
      area.innerHTML='<span>暂时无法打开这封邮件。</span> <button class="cv-retry">重试</button>';
      area.querySelector('button').onclick=()=>request(item);
    }
  }
  function request(item){
    if(item.loading||item.loaded)return;
    item.content.querySelector('.cv-body').textContent='正在加载邮件…';
    item.loading=true;queue.push(item);pump();
  }
  function syncAll(){
    const all=!divider&&items.every(x=>!x.content.hidden);
    control.title=all?'全部收起':'全部展开';control.setAttribute('aria-label',control.title);
    control.innerHTML='<svg class="ic" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+
      (all?'M7 5l5 5 5-5M7 19l5-5 5 5':'M7 9l5-5 5 5M7 15l5 5 5-5')+'"/></svg>';
  }
  function reveal(item,on){
    item.content.hidden=!on;item.summary.hidden=on;
    if(on)request(item);
    else if(item.loaded&&item.mail===m)conversationFlag(item.summary,m);
  }
  function add(mail,section,content,isLatest){
    const summary=conversationPeek(isLatest?members[0]:mail);
    if(!isLatest&&!mail.keywords?.$seen)summary.classList.add('cv-unread');
    conversationFlag(summary,mail);
    const item={summary,content,mail,loaded:isLatest};items.push(item);
    section.append(summary,content);stack.insertBefore(section,insertAt);
    const peek=summary.querySelector('.cv-peek');
    const collapse=document.createElement('button');
    collapse.type='button';collapse.className='cv-collapse tool-btn';collapse.title='收起此邮件';
    collapse.setAttribute('aria-label',collapse.title);collapse.setAttribute('aria-expanded','true');
    collapse.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 15l6-6 6 6"/></svg>';
    const meta=content.querySelector('.meta');meta.append(collapse);
    function fold(){reveal(item,false);syncAll();peek.focus({preventScroll:true})}
    collapse.onclick=fold;
    meta.addEventListener('click',e=>{if(!e.target.closest('button,a,input,.addr-detail,.pop-menu')&&!window.getSelection()?.toString())fold()});
    peek.onclick=()=>{reveal(item,true);syncAll();collapse.focus({preventScroll:true})};
    reveal(item,isLatest);
  }
  function addHistory(mail){
    const section=document.createElement('section');section.className='cv-item';
    const content=document.createElement('div');content.className='cv-content';
    const label=addrName(mail.from)||'(无发件人)',email=mail.from?.[0]?.email||'';
    content.innerHTML='<div class="meta"><div class="ava" style="background:'+colorOf(label)+'">'+esc(Array.from(label)[0].toUpperCase())+'</div>'+
      '<div class="meta-main"><div class="who">'+esc(label)+' <span class="from-email">&lt;'+esc(email)+'&gt;</span></div>'+
      '<div class="addr">发送至 '+esc(addrText(mail.to)||'我')+'</div></div>'+
      '<div class="when">'+esc(fmtRel(mail.receivedAt))+'</div>'+
      '<button class="tool-btn cv-reply" aria-label="回复此邮件" title="回复此邮件" disabled>'+ic('reply')+'</button>'+
      '<button class="cv-open" title="单独打开此邮件，使用完整工具栏">单独打开</button></div><div class="cv-body"></div>';
    contactPhoto(content.querySelector('.ava'),email);
    content.querySelector('.cv-open').onclick=()=>openMail(mail.id);
    add(mail,section,content,false);
  }
  let divider=null,insertAt=null;
  const {start,middle,end}=conversationHistory(members);
  function showMiddle(){
    if(!divider)return;
    insertAt=divider;
    middle.forEach(addHistory);
    insertAt=null;
    divider.remove();divider=null;
  }
  start.forEach(addHistory);
  if(middle.length){
    divider=document.createElement('button');
    divider.type='button';divider.className='cv-middle';
    const unread=middle.filter(mail=>!mail.keywords?.$seen).length;
    divider.textContent='另有 '+middle.length+' 封邮件'+(unread?' · '+unread+' 封未读':'');
    divider.onclick=()=>{
      const first=items.length;
      showMiddle();syncAll();
      items[first].summary.querySelector('.cv-peek').focus({preventScroll:true});
    };
    stack.append(divider);
  }
  end.forEach(addHistory);
  add(m,latest,current,true);
  control.onclick=()=>{
    const on=!!divider||items.some(x=>x.content.hidden);
    if(on)showMiddle();
    for(const item of items)reveal(item,on);
    syncAll();
  };
  syncAll();
  root.scrollTop=0;
}


function renderList(){
  const listEl=document.querySelector('.list'),keepScroll=listEl?listEl.scrollTop:0;
  renderCatTabs();
  let mails=S.mails;
  if(catActive())mails=mails.filter(m=>classifyMail(m)===S.cat);
  S.conversations=new Map();
  const groups=S.threadMode?conversationGroups(mails):null;
  const pool=groups||mails;
  const page=catActive()?pool.slice(0,S.displayLimit):pool;
  const shown=groups?page.flatMap(g=>S.expandedThreads.has(g[0].id)?g:[g[0]]):page;
  if(groups){
    S.visibleRows=shown;
    const visible=new Set(shown.map(m=>m.id));
    for(const id of S.checked)if(!visible.has(id))S.checked.delete(id);
  }
  hydrateAttNames(shown);
  $('#list-count').textContent=catActive()
    ?('共 '+(S.catLoading?S.total:S.mails.length)+' 封 · 本类 '+mails.length+' 封'+(S.catLoading?' · 统计中…':''))
    :((S.totalKnown?'共 '+S.total+' 封':'已加载 '+S.mails.length+' 封'))
    +(S.threadMode?' · 会话模式':'');
  const moreBtn=$('#more');
  moreBtn.hidden=catActive()?page.length>=pool.length:!S.hasMore;
  moreBtn.textContent=catActive()?('加载更多（已显示 '+page.length+' / '+pool.length+'）'):'加载更多';
  if(!mails.length){$('#mails').innerHTML=S.query?emptyState('search','没有找到相关邮件','试试 from:发件人 subject:主题 is:unread has:attachment 等搜索语法')
    :catActive()?(S.catLoading?emptyState('inbox','正在统计分类…','正在读取全部收件箱邮件'):emptyState('inbox','这一类暂时没有邮件','切换到「主要」或其他分类看看'))
    :emptyState('inbox','这里没有邮件','新邮件到达后会出现在这里');renderBatch();return}
  $('#mails').innerHTML=groups?conversationRows(page):shown.map(m=>mailRowHtml(m)).join('');
  insertDateGroups();bindMailRows();hydrateVerifiedBadges();
  renderBatch();
  if(listEl&&keepScroll)listEl.scrollTop=keepScroll;
}
function renderBatch(){const bar=$('#batch');if(!bar)return;const pool=S.threadMode?(S.visibleRows||[]):catActive()?S.mails.filter(m=>classifyMail(m)===S.cat):S.mails;bar.hidden=!pool.length;
  $('#batch-n').textContent=S.checked.size?('已选 '+S.checked.size+' 封'):'';
  const ca=$('#check-all');if(ca)ca.checked=pool.length&&pool.every(m=>S.checked.has(m.id));}
async function batchPatch(ids,patch){const update={};ids.forEach(id=>update[id]=patch);
  await jmap([['Email/set',{accountId:S.accountId,update},'0']]);}
async function batchAction(kind){const ids=[...S.checked];if(!ids.length){toast('先勾选邮件');return}
  try{
    if(kind==='read'||kind==='unread'){await batchPatch(ids,{'keywords/$seen':kind==='read'?true:null});
      S.mails.forEach(m=>{if(S.checked.has(m.id)){m.keywords=m.keywords||{};kind==='read'?m.keywords.$seen=true:delete m.keywords.$seen}});}
    else if(kind==='delete'){const trash=S.byRole.trash,inTrash=trash&&S.curBox.id===trash.id;
      const prevMap={};ids.forEach(id=>{const m=S.mails.find(x=>x.id===id);prevMap[id]={...(m?.mailboxIds||{[S.curBox.id]:true})}});
      if(inTrash||!trash)await jmap([['Email/set',{accountId:S.accountId,destroy:ids},'0']]);
      else{const update={};ids.forEach(id=>{const m=S.mails.find(x=>x.id===id),patch={};
        Object.keys(m?.mailboxIds||{[S.curBox.id]:true}).forEach(b=>patch['mailboxIds/'+b]=null);
        patch['mailboxIds/'+trash.id]=true;update[id]=patch});
        await jmap([['Email/set',{accountId:S.accountId,update},'0']]);}
      S.mails=S.mails.filter(m=>!S.checked.has(m.id));
      S.checked.clear();renderList();loadMailboxes();
      if(inTrash||!trash)toast('已永久删除 '+ids.length+' 封');else undoToast('已删除 '+ids.length+' 封',ids,prevMap);
      return}
    S.checked.clear();renderList();loadMailboxes();toast('批量操作完成');
  }catch(e){toast(e.message,5000)}}
async function batchMove(boxId){const ids=[...S.checked];if(!ids.length){toast('先勾选邮件');return}
  try{const prevMap={};ids.forEach(id=>{const m=S.mails.find(x=>x.id===id);prevMap[id]={...(m?.mailboxIds||{[S.curBox.id]:true})}});
    const update={};ids.forEach(id=>{const m=S.mails.find(x=>x.id===id),patch={};
      Object.keys(m?.mailboxIds||{[S.curBox.id]:true}).forEach(b=>patch['mailboxIds/'+b]=null);
      patch['mailboxIds/'+boxId]=true;update[id]=patch});
    await jmap([['Email/set',{accountId:S.accountId,update},'0']]);
    S.mails=S.mails.filter(m=>!S.checked.has(m.id));S.checked.clear();renderList();loadMailboxes();
    undoToast('已移动 '+ids.length+' 封',ids,prevMap);
  }catch(e){toast(e.message,5000)}}
async function emptyBox(){if(!S.curBox||!confirm('确定永久清空「'+(ROLE_NAME[S.curBox.role]||S.curBox.name)+'」吗？'))return;
  try{let n=0;while(true){const [q]=await jmap([['Email/query',{accountId:S.accountId,filter:{inMailbox:S.curBox.id},limit:200},'0']]);
      const ids=q.ids||[];if(!ids.length)break;
      await jmap([['Email/set',{accountId:S.accountId,destroy:ids},'0']]);n+=ids.length;if(ids.length<200)break;}
    S.mails=[];S.checked.clear();renderList();loadMailboxes();toast('已清空 '+n+' 封');
  }catch(e){toast(e.message,5000)}}
function sanitizeHtml(html,loadImages,translation=false){
  const doc=new DOMParser().parseFromString(html,'text/html');
  doc.querySelectorAll('script,iframe,object,embed,form,base,link,meta,title').forEach(e=>e.remove());
  let blocked=0,trackers=0;const remoteUrls=[];
  const trackerRe=/(track|pixel|beacon|analytics|open\.|\/open|\/o\/|mailtrack|sendgrid|mailchimp|list-manage|hubspot|marketo|pardot|mixpanel|amplitude|segment|doubleclick|google-analytics|facebook\.com\/tr)/i;
  doc.querySelectorAll('*').forEach(el=>{
    for(const a of [...el.attributes]){
      const n=a.name.toLowerCase(),v=a.value.trim().toLowerCase();
      if(n.startsWith('on')||((n==='href'||n==='src'||n==='xlink:href')&&(v.startsWith('javascript:')||v.startsWith('vbscript:'))))
        el.removeAttribute(a.name);
      if(n==='style'&&/url\s*\(\s*['"]?https?:/i.test(a.value)){
        if(!loadImages){el.removeAttribute('style');blocked++}
      }
    }
    if(el.tagName==='A'){el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer')}
    if(el.tagName==='IMG'){
      const src=el.getAttribute('src')||'';
      if(translation){
        el.removeAttribute('data-src');el.removeAttribute('srcset');
        if(el.alt)el.dataset.originalAlt=el.alt;
      }
      const w=parseInt(el.getAttribute('width')||'',10),h=parseInt(el.getAttribute('height')||'',10);
      const style=(el.getAttribute('style')||'').toLowerCase();
      const tiny=(w>=0&&w<=2)||(h>=0&&h<=2)||/width\s*:\s*[01]px|height\s*:\s*[01]px|display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0/.test(style);
      const isTracker=src&&!src.startsWith('data:')&&(tiny||trackerRe.test(src));
      if(isTracker){el.remove();trackers++;return}
      if(src&&!src.startsWith('data:')&&!src.startsWith('cid:')){
        if(!loadImages){el.dataset.src=src;el.removeAttribute('src');el.setAttribute('alt','[远程图片已拦截]');blocked++}
        else{el.dataset.src=src;el.removeAttribute('src');el.setAttribute('alt','[图片加载中]');remoteUrls.push(src)}
      }
    }
  });
  if(translation)return doc;
  return{html:doc.body.innerHTML,blocked,trackers,remoteUrls};
}
const bodyPrefetch=new Map();
function fetchMailBody(id){
  if(bodyPrefetch.has(id))return bodyPrefetch.get(id);
  const p=jmap([['Email/get',{accountId:S.accountId,ids:[id],
      properties:['id','blobId','mailboxIds','keywords','headers','receivedAt','sentAt','from','to','cc','bcc','subject','hasAttachment','bodyValues','htmlBody','textBody','attachments','bodyStructure'],
      fetchHTMLBodyValues:true,fetchTextBodyValues:true,maxBodyValueBytes:2097152},'0']])
    .then(([g])=>{const m=(g.list||[])[0];if(!m)throw new Error('邮件不存在或已被删除');return m});
  bodyPrefetch.set(id,p);
  if(bodyPrefetch.size>12)bodyPrefetch.delete(bodyPrefetch.keys().next().value);
  p.catch(()=>bodyPrefetch.delete(id));
  return p;
}
let readSequence=0;
async function openMail(id){
  const request=++readSequence;
  const known=S.mails.find(x=>x.id===id);
  if(known)document.title=`${(known.subject||'').trim()||'(无主题)'} - DTROS Mail`;
  S.loadImages=false;
  $('#reading').innerHTML=skeletonReading();
  $('#app').classList.add('reading-open');
  try{
    const m=await fetchMailBody(id);
    if(request!==readSequence)return;
    S.sel=m;renderList();renderReading(m);cacheBody(m);
    if(!(m.keywords&&m.keywords.$seen)){
      jmap([['Email/set',{accountId:S.accountId,update:{[id]:{'keywords/$seen':true}}},'0']])
        .then(()=>{m.keywords={...m.keywords,$seen:true};const s=S.mails.find(x=>x.id===id);if(s){s.keywords={...s.keywords,$seen:true};renderList()}loadMailboxes()}).catch(()=>{});
    }
  }catch(e){const cached=await idbGet('body:'+S.email+':'+id);
    if(request!==readSequence)return;
    if(cached){S.sel=cached;renderList();renderReading(cached);toast('离线：显示缓存正文');return}
    $('#reading').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}
}
function bodyHtml(m){
  const part=(m.htmlBody||[]).find(x=>!x.type||x.type==='text/html');
  if(part&&m.bodyValues&&m.bodyValues[part.partId])return m.bodyValues[part.partId].value;
  return null;
}
function bodyText(m){
  const part=(m.textBody||[])[0];
  if(part&&m.bodyValues&&m.bodyValues[part.partId])return m.bodyValues[part.partId].value;
  return '';
}
function fmtRel(iso){if(!iso)return'';const d=new Date(iso),now=new Date(),diff=now-d;
  const hm=d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
  if(diff<36e5)return hm+' ('+Math.max(1,Math.round(diff/6e4))+'分钟前)';
  if(d.toDateString()===now.toDateString())return hm+' ('+Math.round(diff/36e5)+'小时前)';
  if(d.getFullYear()===now.getFullYear())return (d.getMonth()+1)+'月'+d.getDate()+'日 '+hm;
  return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日 '+hm}
function orgDomain(d){d=String(d||'').toLowerCase();const p=d.split('.');if(p.length<=2)return d;
  const s2=['co.uk','org.uk','ac.uk','com.cn','net.cn','org.cn','com.hk','com.tw','com.au','net.au','co.jp','co.kr','com.br','com.mx','co.in','com.sg','co.nz','co.za'];
  return s2.includes(p.slice(-2).join('.'))?p.slice(-3).join('.'):p.slice(-2).join('.')}
function authResultsText(m){
  if(m['header:Authentication-Results:asText'])return String(m['header:Authentication-Results:asText']);
  return (m.headers||[]).filter(h=>/authentication-results/i.test(h.name||'')).map(h=>h.value||'').join(' ')}
function senderAuth(m){
  const hs=authResultsText(m).toLowerCase();
  const fromEmail=((m.from&&m.from[0]&&m.from[0].email)||'').toLowerCase();
  const fromDom=fromEmail.split('@')[1]||'';
  const dmarcFrom=(hs.match(/header\.from=([a-z0-9.-]+)/)||[])[1]||'';
  const aligned=!dmarcFrom||orgDomain(dmarcFrom)===orgDomain(fromDom);
  return{spf:/\bspf=pass\b/.test(hs),dkim:/\bdkim=pass\b/.test(hs),dmarc:/\bdmarc=pass\b/.test(hs),aligned,fromEmail}}
function senderAuthPass(m){const a=senderAuth(m);return a.spf&&a.dkim&&a.dmarc&&a.aligned&&!!a.fromEmail}
function bimiSelectorOf(m){
  const raw=m['header:BIMI-Selector:asText']||headerVal(m,'bimi-selector')||'';
  const sel=(String(raw).match(/s=([a-z0-9-]{1,63})/i)||[])[1]||'';
  return sel.toLowerCase()}
function verifiedBadgeHtml(m){
  if(!senderAuthPass(m))return'';
  const email=((m.from&&m.from[0]&&m.from[0].email)||'').toLowerCase();
  return `<span class="verified verified-badge" data-bimi-email="${esc(email)}" data-bimi-selector="${esc(bimiSelectorOf(m))}" hidden></span>`}
function applyBimiBadges(){
  $$('.verified-badge[data-bimi-email]').forEach(el=>{
    const info=S.bimiCache[el.dataset.bimiEmail+'|'+(el.dataset.bimiSelector||'')];
    if(!info||!info.present){el.hidden=true;return}
    const vmc=info.cert&&info.cert.valid&&info.cert.type==='VMC';
    el.innerHTML=ic('verified');el.hidden=false;
    el.title=vmc?'已验证发件人：域名与品牌标志已通过 VMC 验证（SPF/DKIM/DMARC 全部通过）'
      :'已验证发件人：SPF/DKIM/DMARC 全部通过，且域名已发布 BIMI 品牌标志';
    el.setAttribute('aria-label',el.title);
  })}
async function hydrateVerifiedBadges(){
  applyBimiBadges();
  const want=new Map();
  $$('.verified-badge[data-bimi-email]').forEach(el=>{
    const key=el.dataset.bimiEmail+'|'+(el.dataset.bimiSelector||'');
    if(!(key in S.bimiCache)&&!S.bimiPending.has(key))want.set(key,{email:el.dataset.bimiEmail,selector:el.dataset.bimiSelector||''})});
  if(!want.size)return;
  const items=[...want.values()].slice(0,60);
  items.forEach(x=>S.bimiPending.add(x.email+'|'+x.selector));
  try{
    const j=await extra('/extra/bimi',{method:'POST',body:{senders:items}});
    for(const x of items){
      const key=x.email+'|'+x.selector;
      S.bimiCache[key]=(j.results&&j.results[x.email])||{present:false};
      S.bimiPending.delete(key);
    }
  }catch(e){items.forEach(x=>S.bimiPending.delete(x.email+'|'+x.selector));return}
  applyBimiBadges()}
async function moveMailTo(m,box,msg){if(!box){toast('没有这个文件夹');return}
  try{const prev={...m.mailboxIds};const patch={};for(const id of Object.keys(m.mailboxIds))patch['mailboxIds/'+id]=null;
    patch['mailboxIds/'+box.id]=true;
    await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:patch}},'0']]);
    undoToast(msg||'已移动',[m.id],{[m.id]:prev});S.mails=S.mails.filter(x=>x.id!==m.id);renderList();loadMailboxes();
    $('#reading').innerHTML=emptyState('mail','选择一封邮件查看','从左侧列表点开一封邮件，这里会显示正文');closeReading();
  }catch(e){toast(e.message)}}
function renderReading(m){
  S.trSubject=null;S.trSubjectId=null;
  document.title=`${(m.subject||'').trim()||'(无主题)'} - DTROS Mail`;
  const name=addrName(m.from)||'(无发件人)';
  const fromEmail=(m.from&&m.from[0]&&m.from[0].email)||'';
  const others=S.mailboxes.filter(b=>!m.mailboxIds[b.id]&&b.name!=='Snoozed');
  const chips=S.mailboxes.filter(b=>m.mailboxIds[b.id]&&b.name!=='Snoozed')
    .map(b=>`<span class="folder-chip">${esc(ROLE_NAME[b.role]||b.name)}</span>`).join('');
  const inJunk=S.byRole.junk&&m.mailboxIds[S.byRole.junk.id];
  const inArchive=S.byRole.archive&&m.mailboxIds[S.byRole.archive.id];
  const isDraft=S.byRole.drafts&&m.mailboxIds[S.byRole.drafts.id];
  const starred=!!(m.keywords&&m.keywords.$flagged);
  const tool=(id,icon,label)=>`<button class="tool-btn" id="${id}" title="${label}" aria-label="${label}">${ic(icon)}</button>`;
  const menuBtn=(id,icon,label,items)=>`<span class="menu-wrap"><button class="tool-btn" id="${id}" title="${label}" aria-label="${label}" aria-haspopup="menu">${ic(icon)}</button><span class="pop-menu" id="${id}-menu" hidden role="menu">${items}</span></span>`;
  $('#reading').innerHTML=`
    <div class="read-toolbar">
      ${tool('back','back','返回到“'+esc(ROLE_NAME[S.curBox?.role]||S.curBox?.name||'收件箱')+'”')}
      <span class="tool-sep"></span>
      ${inArchive?tool('a-unarchive','inbox','移回收件箱'):tool('a-archive','archive','归档')}
      ${inJunk?tool('a-notspam','check','不是垃圾邮件'):tool('a-spam','report','举报垃圾邮件')}
      ${tool('a-del','trash','删除')}
      <span class="tool-sep"></span>
      ${tool('a-unread','mail','标为未读')}
      ${menuBtn('a-snooze-btn','clock','稍后处理',[['600','10 分钟后'],['3600','1 小时后'],['tonight','今晚 20:00'],['tomorrow','明天 09:00'],['nextweek','下周一 09:00']].map(x=>`<button data-snooze="${x[0]}">${x[1]}</button>`).join(''))}
      <span class="tool-sep"></span>
      ${menuBtn('a-move-btn','folder','移动到',others.map(b=>`<button data-move="${b.id}">${esc(ROLE_NAME[b.role]||b.name)}</button>`).join('')||'<span class="pop-empty">无其他文件夹</span>')}
      ${menuBtn('a-label-btn','tag','标签',S.labels.length?S.labels.map(l=>`<button data-label="${esc(l.slug)}"><span class="label-dot" style="background:${esc(l.color)}"></span>${esc(l.name)}${m.keywords&&m.keywords['label-'+l.slug]?'<span class="pop-check">✓</span>':''}</button>`).join(''):'<span class="pop-empty">还没有标签，在左侧栏添加</span>')}
      ${menuBtn('a-more-btn','dots','更多',`
        ${isDraft?'<button id="a-edit-draft">继续编辑</button>':''}
        <button id="a-reply-all">回复全部</button><button id="a-fwd">转发</button>
        <span class="pop-sep"></span>
        <button id="a-translate">翻译</button><button id="a-ai">AI 摘要</button><button id="a-export">导出 .eml</button>
        <span class="pop-sep"></span>
        <button id="a-white">加入白名单</button><button id="a-black">拉黑发件人</button>`)}
      <span class="tool-right">${tool('a-print','print','打印')}</span>
    </div>
    <div class="read-subject"><h2>${esc(m.subject||'(无主题)')}</h2>${chips}</div>
    <div class="meta"><div class="ava" style="background:${colorOf(name)}">${esc(name[0].toUpperCase())}</div>
      <div class="meta-main"><div class="who">${esc(name)}${verifiedBadgeHtml(m)} <span class="from-email">&lt;${esc(fromEmail)}&gt;</span></div>
      <div class="addr"><button class="addr-toggle" id="addr-toggle">发送至 ${esc(addrText(m.to)||'我')} <span aria-hidden="true">▾</span></button>
      <div class="addr-detail" id="addr-detail" hidden>发件人：${esc(addrText(m.from))}<br>收件人：${esc(addrText(m.to))}${m.cc&&m.cc.length?'<br>抄送：'+esc(addrText(m.cc)):''}${mailTimeDetail(m)}</div></div></div>
      <div class="when" title="${fmtFull(m.receivedAt)}">${fmtRel(m.receivedAt)}</div>
      <button class="tool-btn" id="a-star" title="${starred?'取消星标':'加星标'}" aria-label="${starred?'取消星标':'加星标'}">${starIc(starred)}</button>
      <button class="tool-btn" id="a-reply" title="回复" aria-label="回复">${ic('reply')}</button>
      ${menuBtn('a-head-more','dots','更多',`<button id="h-reply-all">回复全部</button><button id="h-fwd">转发</button><button id="h-translate">翻译</button><button id="h-ai">AI 摘要</button><button id="h-export">导出 .eml</button><span class="pop-sep"></span><button id="h-white">加入白名单</button><button id="h-black">拉黑发件人</button>`)}
    </div>
    <div class="imgbar" id="imgbar"><span>远程图片已拦截，防追踪。</span><button id="load-imgs">加载图片</button></div>
    <div id="translate-bar"></div><div id="invite-bar"></div><div id="mdn-bar"></div><div id="unsub-bar"></div><div id="track-bar"></div><div id="mail-body"></div>
    <div id="mail-atts">${attachmentsHtml(m)}</div>
    <div class="read-foot"><button class="foot-btn" id="f-reply">${ic('reply')} 回复</button><button class="foot-btn" id="f-fwd">${ic('forward')} 转发</button></div>`;
  contactPhoto($('#reading .meta .ava'),fromEmail);
  const closeMenus=()=>$$('#reading .pop-menu').forEach(x=>x.hidden=true);
  $$('#reading .menu-wrap > .tool-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();
    const menu=b.parentElement.querySelector('.pop-menu'),was=menu.hidden;closeMenus();menu.hidden=!was});
  $$('#reading .pop-menu').forEach(x=>x.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('button'))closeMenus()}));
  document.addEventListener('click',closeMenus,{once:true});
  $('#back').onclick=()=>closeReading();
  $('#addr-toggle').onclick=()=>{const d=$('#addr-detail');d.hidden=!d.hidden};
  const doReply=()=>openCompose({to:addrText(m.from),subj:'Re: '+(m.subject||''),
    body:'\n\n--- 原邮件 ---\n'+(bodyText(m)||'')});
  const doReplyAll=()=>{const all=[...(m.from||[]),...(m.to||[]),...(m.cc||[])]
      .filter(a=>a.email&&a.email.toLowerCase()!==S.email.toLowerCase());
    const seen=new Set(),uniq=all.filter(a=>!seen.has(a.email.toLowerCase())&&seen.add(a.email.toLowerCase()));
    openCompose({to:addrText(uniq),subj:'Re: '+(m.subject||''),body:'\n\n--- 原邮件 ---\n'+(bodyText(m)||'')})};
  const doFwd=()=>openCompose({subj:'Fwd: '+(m.subject||''),body:'\n\n--- 转发邮件 ---\n'+(bodyText(m)||'')});
  const doTranslate=()=>translateMail(m,{force:true});
  const doAi=async()=>{const r=await aiAction('summary',(m.subject||'')+'\n'+(bodyText(m)||''));if(r)showTranslated('AI 摘要\n'+r)};
  const doWhite=()=>addBlockWhite('white',fromEmail,'is','junk');
  const doBlack=()=>{if(fromEmail&&confirm('拉黑 '+fromEmail+'？以后该发件人的邮件直接进垃圾邮件。'))addBlockWhite('black',fromEmail,'is','junk')};
  $('#a-reply').onclick=doReply;$('#f-reply').onclick=doReply;
  $('#a-reply-all').onclick=doReplyAll;$('#h-reply-all').onclick=doReplyAll;
  $('#a-fwd').onclick=doFwd;$('#h-fwd').onclick=doFwd;$('#f-fwd').onclick=doFwd;
  const ed=$('#a-edit-draft');if(ed)ed.onclick=()=>openCompose({to:addrText(m.to),cc:addrText(m.cc),bcc:addrText(m.bcc),
    subj:m.subject||'',body:bodyText(m)||'',html:bodyHtml(m)?sanitizeHtml(bodyHtml(m),false).html:null,draftId:m.id,from:m.from?.[0]?.email,atts:(m.attachments||[]).map(a=>({blobId:a.blobId,name:a.name,type:a.type,size:a.size}))});
  $('#a-del').onclick=()=>deleteMail(m);
  const arc=$('#a-archive');if(arc)arc.onclick=()=>moveMailTo(m,S.byRole.archive,'已归档');
  const unarc=$('#a-unarchive');if(unarc)unarc.onclick=()=>moveMailTo(m,S.byRole.inbox,'已移回收件箱');
  const spam=$('#a-spam');if(spam)spam.onclick=()=>trainSpam(m,true);
  const notspam=$('#a-notspam');if(notspam)notspam.onclick=()=>trainSpam(m,false);
  $('#a-unread').onclick=async()=>{
    await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{'keywords/$seen':null}}},'0']]);
    const s=S.mails.find(x=>x.id===m.id);if(s&&s.keywords)delete s.keywords.$seen;
    renderList();loadMailboxes();toast('已标为未读')};
  $$('#reading [data-move]').forEach(b=>b.onclick=()=>moveMailTo(m,S.mailboxes.find(x=>x.id===b.dataset.move)));
  $$('#reading [data-label]').forEach(b=>b.onclick=async()=>{await applyLabel(m,b.dataset.label);renderReading(m)});
  $$('#reading [data-snooze]').forEach(b=>b.onclick=()=>snoozeMail(m,b.dataset.snooze));
  bindAttachments(m);
  $('#a-star').onclick=()=>toggleStar(m);
  $('#a-translate').onclick=doTranslate;$('#h-translate').onclick=doTranslate;
  $('#a-ai').onclick=doAi;$('#h-ai').onclick=doAi;
  $('#a-export').onclick=()=>exportEml(m);$('#h-export').onclick=()=>exportEml(m);
  $('#a-white').onclick=doWhite;$('#h-white').onclick=doWhite;
  $('#a-black').onclick=doBlack;$('#h-black').onclick=doBlack;
  $('#a-print').onclick=()=>window.print();
  const mdnTo=mdnRequester(m);
  if(mdnTo&&mdnTo.toLowerCase()!==S.email.toLowerCase())
    $('#mdn-bar').innerHTML='<div class="invite-bar">发件人请求已读回执 <button id="mdn-send">发送回执</button> <button id="mdn-ignore">忽略</button></div>',
    $('#mdn-send').onclick=()=>sendMdn(m),$('#mdn-ignore').onclick=()=>{$('#mdn-bar').innerHTML=''};
  renderBody(m);checkInviteMail(m);renderUnsub(m);renderTrackStatus(m);hydrateVerifiedBadges();maybeTranslateBanner(m);mountConversation(m);
}

function linkifyEscaped(s){
  return s.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]}'"。，；：、）】》」』]|www\.[^\s<]+[^\s<.,;:!?)\]}'"。，；：、）】》」』]|[\w.+-]+@[\w-]+\.[\w.-]+)/g,tok=>{
    if(tok.includes('@')&&!tok.startsWith('http')&&!tok.startsWith('www.'))
      return '<a href="mailto:'+tok+'">'+tok+'</a>';
    const href=tok.startsWith('www.')?'https://'+tok:tok;
    return '<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+tok+'</a>';
  });
}
function plainParas(text){
  const paras=String(text||'').replace(/\r\n?/g,'\n').split(/\n{2,}/);
  return paras.map(p=>'<p>'+p.split('\n').map(l=>linkifyEscaped(esc(l))||'&nbsp;').join('<br>')+'</p>').join('');
}
function plainToHtml(text){
  const lines=String(text||'').replace(/\r\n?/g,'\n').split('\n');
  let cut=lines.length;
  for(let i=0;i<lines.length;i++){
    const l=lines[i].trim();
    if(/^---\s*(原邮件|转发邮件|Original Message|Forwarded message)/i.test(l)
       ||/^On .+ wrote:$/i.test(l)||/^在.+写道[：:]$/.test(l)
       ||/^--\s*$/.test(l)||/^_{10,}$/.test(l)){cut=i;break}
    if(/^>/.test(l)&&lines.slice(i).filter(x=>x.trim()).every(x=>/^>/.test(x.trim()))){cut=i;break}
  }
  const main=lines.slice(0,cut).join('\n').trim();
  const quoted=lines.slice(cut).join('\n').replace(/^>\s?/gm,'').trim();
  let h='<div class="plain-body">'+(main?plainParas(main):'<p>(无正文)</p>')+'</div>';
  if(quoted)h+='<details class="quote-fold"><summary title="显示引用内容">···</summary><blockquote class="plain-body">'+plainParas(quoted)+'</blockquote></details>';
  return h;
}
function htmlIsPlainConverted(html,text){
  if(!text)return false;
  if(/<(br|p|div|table|a|img|ul|ol|h[1-6]|blockquote)[\s>]/i.test(html))return false;
  return true;
}
function renderBody(m){
  const html=bodyHtml(m),box=$('#mail-body');
  if(html&&!htmlIsPlainConverted(html,bodyText(m))){
    const{html:safe,blocked,trackers,remoteUrls}=sanitizeHtml(html,S.loadImages);
    S.privacyStats={blocked,trackers};
    const bar=$('#imgbar');
    bar.classList.toggle('on',blocked>0||trackers>0);
    bar.innerHTML='<span>隐私保护：'+(trackers?'已拦截 '+trackers+' 个追踪像素':'未发现追踪像素')
      +(blocked?' · '+blocked+' 张远程图片已拦截（防打开追踪/IP 泄露）':'')
      +(S.loadImages&&remoteUrls.length?' · 图片经服务器代理加载，不暴露你的 IP':'')+'。</span>'
      +(blocked?'<button id="load-imgs">经代理加载图片</button>':'');
    const btn=$('#load-imgs');if(btn)btn.onclick=()=>{
      S.loadImages=true;
      if(trCurrent?.result&&trLive(trCurrent)&&trPlan(m).doc)trLayout(trCurrent,trPlan(m));
      else renderBody(m);
    };
    const f=document.createElement('iframe');
    f.setAttribute('sandbox','allow-popups allow-popups-to-escape-sandbox');
    f.srcdoc='<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;font-size:15px;line-height:1.8;color:#2b3138;margin:0;word-break:break-word}img{max-width:100%;height:auto}a{color:#1a73e8}p{margin:0 0 1em}blockquote{margin:0 0 1em;padding-left:12px;border-left:3px solid #dadce0;color:#5f6368}</style></head><body>'+safe+'</body></html>';
    f.onload=()=>{try{f.style.height=Math.min(4000,f.contentDocument.body.scrollHeight+30)+'px'}catch(e){f.style.height='600px'}if(S.loadImages&&remoteUrls.length)proxyRemoteImages(f,remoteUrls)};
    box.innerHTML='';box.appendChild(f);
  }else{
    $('#imgbar').classList.remove('on');
    box.innerHTML=plainToHtml(bodyText(m)||'(无正文)');
  }
}

/* --- Proton-style attachments --- */
function collectAttachments(m){
  const out=[],seen=new Set();
  const add=(a,embedded)=>{if(!a||!a.blobId||seen.has(a.blobId))return;seen.add(a.blobId);
    out.push({blobId:a.blobId,name:a.name||(embedded?'内嵌图片':'附件'),type:a.type||'application/octet-stream',size:a.size||0,embedded:!!embedded,cid:a.cid||''})};
  (m.attachments||[]).forEach(a=>add(a,!!(a.cid||a.disposition==='inline')));
  const walk=part=>{if(!part)return;
    if(part.blobId&&(part.cid||part.disposition==='inline'))add(part,true);
    (part.subParts||[]).forEach(walk)};
  walk(m.bodyStructure);
  return out;
}
function attExt(a){const n=a.name||'';return n.includes('.')?n.split('.').pop().slice(0,5).toUpperCase():'文件'}
function attachmentsHtml(m){
  const atts=collectAttachments(m);if(!atts.length)return'';
  const total=atts.reduce((n,a)=>n+(a.size||0),0);
  return `<section class="att-section" aria-label="附件">
    <div class="att-head"><div class="att-title">${ic('clip')} 附件 <span>${atts.length} 个文件 · 共 ${fmtSize(total)}</span></div>
    <button class="att-all" id="att-download-all">${ic('download')} 全部下载</button></div>
    <div class="att-grid">${atts.map((a,i)=>`
      <div class="att-card" data-att-card="${i}" tabindex="0" role="button" title="预览 ${esc(a.name)}">
        <div class="att-thumb" data-att-thumb="${i}">${/^image\//.test(a.type)?'<span class="att-thumb-loading">图片</span>':`<span class="att-ext">${esc(attExt(a))}</span>`}</div>
        <div class="att-info"><div class="att-name" title="${esc(a.name)}">${esc(a.name)}</div>
        <div class="att-meta">${fmtSize(a.size)}${a.embedded?' · 内嵌图片':''}</div></div>
        <button class="att-dl" data-att="${i}" title="下载 ${esc(a.name)}" aria-label="下载 ${esc(a.name)}">${ic('download')}</button>
      </div>`).join('')}</div></section>`;
}
const pdfCache=new Map();
const pdfLimit=32*1024*1024;
const pdfBlock=256*1024;
function pdfAttachment(a){return a.type==='application/pdf'}
function attachmentUrl(a){
  return S.session.downloadUrl.replace('{accountId}',encodeURIComponent(S.accountId))
    .replace('{blobId}',encodeURIComponent(a.blobId))
    .replace('{name}',encodeURIComponent(a.name||'attachment'))
    .replace('{type}',encodeURIComponent(a.type||'application/octet-stream'));
}
async function attachmentResponse(url,range,signal){
  const headers=ah();
  if(range)headers.Range=range;
  const response=await fetch(url,{headers,signal});
  if(!response.ok)throw Object.assign(new Error('下载失败（'+response.status+'）'),{status:response.status});
  return response;
}

// A PDF index is usually at the end. Stream the body while fetching its tail once.
class PdfBytes{
  constructor(size,split,notify){
    this.size=size;this.split=split;this.notify=notify;
    this.bytes=new Uint8Array(size);this.front=0;this.tail=split;
    this.waiting=new Set();
  }
  available(start,end){
    return end<=this.front || (start>=this.split && end<=this.tail) ||
      (this.front===this.split && end<=this.tail);
  }
  read(start,end){
    if(this.error)return Promise.reject(this.error);
    if(this.available(start,end))return Promise.resolve(this.bytes.slice(start,end));
    return new Promise((resolve,reject)=>this.waiting.add({start,end,resolve,reject}));
  }
  fail(error){
    this.error=error;
    for(const w of this.waiting)w.reject(error);
    this.waiting.clear();
  }
  async consume(response,start,end,side){
    if(response.status!==206 || response.headers.get('Content-Range')!==
       'bytes '+start+'-'+(end-1)+'/'+this.size)throw new Error('分段响应不匹配');
    const reader=response.body.getReader();
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      if(this[side]+value.length>end)throw new Error('分段过长');
      this.bytes.set(value,this[side]);this[side]+=value.length;
      for(const w of this.waiting)if(this.available(w.start,w.end)){
        this.waiting.delete(w);w.resolve(this.bytes.slice(w.start,w.end));
      }
      this.notify(this.front+this.tail-this.split,this.size,this);
    }
    if(this[side]!==end)throw new Error('分段未完成');
  }
}
async function pdfTransfer(a,url,notify){
  const size=a.size,split=size-pdfBlock;
  let response;
  if(size>=pdfBlock*3 && size<=pdfLimit){
    const controller=new AbortController();
    let bytes;
    try{
      response=await attachmentResponse(url,'bytes=0-'+(split-1),controller.signal);
      if(response.status===206){
        bytes=new PdfBytes(size,split,notify);
        await Promise.all([
          bytes.consume(response,0,split,'front'),
          attachmentResponse(url,'bytes='+split+'-'+(size-1),controller.signal)
            .then(r=>bytes.consume(r,split,size,'tail'))
        ]);
        return new Blob([bytes.bytes],{type:'application/pdf'});
      }
    }catch(e){
      controller.abort();bytes?.fail(e);
      if(e.status && ![400,416].includes(e.status))throw e;
      response=null;notify(0,size,null);
    }
  }
  if(!response)response=await attachmentResponse(url);
  if(response.status!==200)throw new Error('文件未完整返回');
  if(!response.body)return response.blob();
  const total=Number(response.headers.get('Content-Length'))||size;
  const reader=response.body.getReader(),parts=[];let received=0;
  while(true){
    const {value,done}=await reader.read();if(done)break;
    parts.push(value);received+=value.length;notify(received,total,null);
  }
  return new Blob(parts,{type:'application/pdf'});
}
async function fetchAttBlob(a,progress,signal){
  const url=attachmentUrl(a);
  if(!pdfAttachment(a))return (await attachmentResponse(url)).blob();
  const key=JSON.stringify([S.email,S.accountId,url]);
  let entry=pdfCache.get(key);
  if(!entry){
    entry={listeners:new Set(),last:[0,a.size,null],size:a.size};
    const evict=()=>{if(pdfCache.get(key)===entry)pdfCache.delete(key)};
    const notify=(...args)=>{
      entry.last=args;
      for(const listener of entry.listeners)listener(...args);
    };
    pdfCache.set(key,entry);
    entry.promise=pdfTransfer(a,url,notify).then(blob=>{
      notify(blob.size,blob.size,null);
      entry.size=blob.size;entry.done=true;
      if(!blob.size || blob.size>pdfLimit)evict();
      let used=0,count=0;
      for(const [id,item] of [...pdfCache].reverse()){
        if(!item.done)continue;
        used+=item.size;
        if(used>pdfLimit || ++count>4){clearTimeout(item.timer);pdfCache.delete(id)}
      }
      if(pdfCache.get(key)===entry){
        entry.timer=setTimeout(evict,300000);entry.timer.unref?.();
      }
      return blob;
    },error=>{evict();throw error});
  }
  const detach=()=>entry.listeners.delete(progress);
  if(progress && !signal?.aborted){
    entry.listeners.add(progress);signal?.addEventListener('abort',detach,{once:true});
    progress(...entry.last);
  }
  try{return await entry.promise}
  finally{detach();signal?.removeEventListener('abort',detach)}
}
function saveBlob(blob,name){const url=URL.createObjectURL(blob);const link=document.createElement('a');
  link.href=url;link.download=name||'attachment';link.click();setTimeout(()=>URL.revokeObjectURL(url),4000)}
const CRC_TABLE=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(bytes){let c=0xFFFFFFFF;for(const b of bytes)c=CRC_TABLE[(c^b)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function downloadAllAtts(m){
  const atts=collectAttachments(m);if(!atts.length)return;
  if(atts.length===1)return downloadAtt(atts[0]);
  try{toast('正在打包 '+atts.length+' 个附件…',60000);
    const enc=new TextEncoder(),chunks=[],central=[];let offset=0;const used=new Map();
    for(const a of atts){
      const blob=await fetchAttBlob(a),data=new Uint8Array(await blob.arrayBuffer());
      let name=(a.name||'attachment').replace(/[\\/:*?"<>|]/g,'_');
      const n=(used.get(name)||0)+1;used.set(name,n);
      if(n>1){const dot=name.lastIndexOf('.');name=dot>0?name.slice(0,dot)+' ('+n+')'+name.slice(dot):name+' ('+n+')'}
      const nameBytes=enc.encode(name),crc=crc32(data);
      const local=new DataView(new ArrayBuffer(30));
      local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(6,0x0800,true);
      local.setUint32(14,crc,true);local.setUint32(18,data.length,true);local.setUint32(22,data.length,true);
      local.setUint16(26,nameBytes.length,true);
      chunks.push(new Uint8Array(local.buffer),nameBytes,data);
      const cen=new DataView(new ArrayBuffer(46));
      cen.setUint32(0,0x02014b50,true);cen.setUint16(4,20,true);cen.setUint16(6,20,true);cen.setUint16(8,0x0800,true);
      cen.setUint32(16,crc,true);cen.setUint32(20,data.length,true);cen.setUint32(24,data.length,true);
      cen.setUint16(28,nameBytes.length,true);cen.setUint32(42,offset,true);
      central.push(new Uint8Array(cen.buffer),nameBytes);
      offset+=30+nameBytes.length+data.length;
    }
    const centralSize=central.reduce((n,x)=>n+x.length,0);
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);end.setUint16(8,atts.length,true);end.setUint16(10,atts.length,true);
    end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
    saveBlob(new Blob([...chunks,...central,new Uint8Array(end.buffer)],{type:'application/zip'}),
      ((m.subject||'邮件附件').replace(/[\\/:*?"<>|]/g,'_').slice(0,60)||'邮件附件')+'-附件.zip');
    toast('附件已打包下载');
  }catch(e){toast(e.message)}
}
const pdfRoot='/pdfjs-6.5.438/';
let pdfModule;
function loadPreviewEngine(){
  if(!pdfModule)pdfModule=import(pdfRoot+'pdf.js').then(lib=>{
    lib.GlobalWorkerOptions.workerSrc=pdfRoot+'pdf.worker.js';
    return lib;
  }).catch(error=>{pdfModule=null;throw error});
  return pdfModule;
}
function warmPdf(card,a){
  if(!pdfAttachment(a) || !a.size || a.size>8*1024*1024 ||
     navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType||''))return;
  let timer;
  const cancel=()=>clearTimeout(timer);
  const plan=()=>{
    cancel();timer=setTimeout(()=>{
      if(card.isConnected && (card.matches(':hover') || document.activeElement===card)){
        fetchAttBlob(a).catch(()=>{});
      }
    },250);
  };
  card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')plan()});
  card.addEventListener('pointerleave',cancel);
  card.addEventListener('focus',plan);
  card.addEventListener('blur',cancel);
}
async function showFirstPage(source,container,signal){
  const lib=await loadPreviewEngine();
  if(signal.aborted)return;
  const initial=await source.read(0,65536);
  if(signal.aborted)return;
  let stopped=false;
  class Transport extends lib.PDFDataRangeTransport{
    requestDataRange(start,end){
      source.read(start,end).then(bytes=>{
        if(!stopped)this.onDataRange(start,bytes);
      }).catch(stop);
    }
    abort(){stopped=true}
  }
  const task=lib.getDocument({
    range:new Transport(source.size,initial,true),rangeChunkSize:65536,
    disableAutoFetch:true,disableStream:true,isEvalSupported:false,useWasm:false,
    cMapUrl:pdfRoot+'cmaps/',cMapPacked:true,standardFontDataUrl:pdfRoot+'standard_fonts/',
    maxImageSize:16000000
  });
  function stop(){
    if(stopped)return;
    stopped=true;task.destroy().catch(()=>{});
  }
  signal.addEventListener('abort',stop,{once:true});
  try{
    const doc=await task.promise;
    const first=await doc.getPage(1);
    if(stopped)return;
    const view=first.getViewport({scale:1});
    const scale=Math.min(1800/view.width,1800/view.height,2);
    const viewport=first.getViewport({scale});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    canvas.setAttribute('aria-label','PDF 第 1 页');
    await first.render({canvas,viewport}).promise;
    if(!stopped)container.replaceChildren(canvas);
  }finally{
    signal.removeEventListener('abort',stop);
    stop();
  }
}
function previewProgress(body,signal){
  body.innerHTML='<div class="pdf-loading"><div class="pdf-sheet"></div><div class="pdf-status"><span role="status">正在获取 PDF…</span><progress max="100" aria-label="PDF 下载进度"></progress></div></div>';
  const status=body.querySelector('[role=status]'),bar=body.querySelector('progress');
  const stage=body.querySelector('.pdf-sheet');
  let started=false,last=-1;
  return (n,total,source)=>{
    if(signal.aborted)return;
    if(source && !started && source.front>=65536 && n<total){
      started=true;
      showFirstPage(source,stage,signal).catch(()=>{});
    }
    const percent=total?Math.min(100,Math.floor(n*100/total)):-1;
    if(percent===last && total)return;
    last=percent;
    if(total)bar.value=percent;
    status.textContent=total?'正在加载 PDF · '+percent+'% · '+fmtSize(n)+' / '+fmtSize(total):'已下载 '+fmtSize(n);
  };
}

let activePreview;
async function previewAtt(m,index){
  const atts=collectAttachments(m),a=atts[index];if(!a)return;
  activePreview?.();
  const ov=document.createElement('div');ov.className='att-preview';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','附件预览');
  ov.innerHTML=`<div class="att-preview-head"><div><b>${esc(a.name)}</b><small>${fmtSize(a.size)}${a.embedded?' · 内嵌图片':''}</small></div>
    <span><button id="att-prev" ${index<=0?'disabled':''}>‹</button><span class="att-count">${index+1} / ${atts.length}</span><button id="att-next" ${index>=atts.length-1?'disabled':''}>›</button>
    <button id="att-preview-dl">${ic('download')} 下载</button><button id="att-preview-x" aria-label="关闭">${ic('x')}</button></span></div>
    <div class="att-preview-body">加载中…</div>`;
  document.body.appendChild(ov);
  const controller=new AbortController();
  let previewUrl;
  const close=()=>{
    controller.abort();ov.remove();document.removeEventListener('keydown',onKey);
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    if(activePreview===close)activePreview=null;
  };
  activePreview=close;
  const onKey=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;if(e.key==='Escape')close();if(e.key==='ArrowLeft'&&index>0){close();previewAtt(m,index-1)}
    if(e.key==='ArrowRight'&&index<atts.length-1){close();previewAtt(m,index+1)}};
  document.addEventListener('keydown',onKey);
  ov.onclick=e=>{if(e.target===ov)close()};
  ov.querySelector('#att-preview-x').onclick=close;
  ov.querySelector('#att-preview-dl').onclick=()=>downloadAtt(a);
  const prev=ov.querySelector('#att-prev'),next=ov.querySelector('#att-next');
  if(prev)prev.onclick=()=>{close();previewAtt(m,index-1)};
  if(next)next.onclick=()=>{close();previewAtt(m,index+1)};
  try{
    const body=ov.querySelector('.att-preview-body');
    const progress=pdfAttachment(a)?previewProgress(body,controller.signal):null;
    const blob=await fetchAttBlob(a,progress,controller.signal);
    if(!document.body.contains(ov))return;
    controller.abort();
    const url=previewUrl=URL.createObjectURL(blob);
    if(/^image\//.test(a.type))body.innerHTML=`<img src="${url}" alt="${esc(a.name)}">`;
    else if(a.type==='application/pdf')body.innerHTML=`<iframe src="${url}" title="${esc(a.name)}"></iframe>`;
    else if(/^video\//.test(a.type))body.innerHTML=`<video src="${url}" controls></video>`;
    else if(/^audio\//.test(a.type))body.innerHTML=`<audio src="${url}" controls></audio>`;
    else if(/^text\//.test(a.type)||/\.(txt|md|csv|json|log)$/i.test(a.name||''))
      body.innerHTML='<pre>'+esc((await blob.text()).slice(0,200000))+'</pre>';
    else body.innerHTML=`<div class="att-no-preview"><span class="att-ext big">${esc(attExt(a))}</span><p>此类型不支持在线预览</p><button class="send" id="att-no-dl">下载文件</button></div>`,
      body.querySelector('#att-no-dl').onclick=()=>downloadAtt(a);
  }catch(e){
    controller.abort();
    const body=ov.querySelector('.att-preview-body');body.textContent=e.message;
    if(pdfAttachment(a)){
      const retry=document.createElement('button');retry.className='pdf-retry';
      retry.textContent='重试';retry.onclick=()=>previewAtt(m,index);body.appendChild(retry);
    }
  }
}
function bindAttachments(m,container=$('#mail-atts')){
  const atts=collectAttachments(m);if(!atts.length)return;
  container.querySelectorAll('[data-att]').forEach(b=>b.onclick=e=>{e.stopPropagation();downloadAtt(atts[+b.dataset.att])});
  container.querySelectorAll('[data-att-card]').forEach(card=>{
    const a=atts[+card.dataset.attCard];
    warmPdf(card,a);
    if(pdfAttachment(a) && a.size>=pdfBlock*3 && a.size<=pdfLimit && !navigator.connection?.saveData &&
       !/2g/.test(navigator.connection?.effectiveType||''))loadPreviewEngine().catch(()=>{});
    const open=()=>previewAtt(m,+card.dataset.attCard);
    card.onclick=open;card.onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
  const all=container.querySelector('#att-download-all,[data-cv-all]');if(all)all.onclick=()=>downloadAllAtts(m);
  atts.forEach(async(a,i)=>{
    if(!/^image\//.test(a.type)||a.size>15*1048576)return;
    try{const blob=await fetchAttBlob(a),url=URL.createObjectURL(blob);
      const thumb=container.querySelector(`[data-att-thumb="${i}"]`);
      if(thumb)thumb.innerHTML=`<img src="${url}" alt="${esc(a.name)}" loading="lazy">`;
    }catch(e){}
  });
}

async function downloadAtt(a){
  try{toast('下载中…');saveBlob(await fetchAttBlob(a),a.name||'attachment')}
  catch(e){toast(e.message)}
}
async function deleteMail(m){
  const prevBox={...m.mailboxIds};const trash=S.byRole.trash,inTrash=trash&&m.mailboxIds[trash.id];
  try{
    if(inTrash||!trash){
      await jmap([['Email/set',{accountId:S.accountId,destroy:[m.id]},'0']]);
    }else{
      const patch={};for(const id of Object.keys(m.mailboxIds))patch['mailboxIds/'+id]=null;
      patch['mailboxIds/'+trash.id]=true;
      await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:patch}},'0']]);
    }
    if(inTrash||!trash)toast('已永久删除');else undoToast('已移到已删除',[m.id],{[m.id]:prevBox});
    S.mails=S.mails.filter(x=>x.id!==m.id);S.total--;renderList();loadMailboxes();
    $('#reading').innerHTML=emptyState('mail','选择一封邮件查看','从左侧列表点开一封邮件，这里会显示正文');closeReading();
  }catch(e){toast(e.message)}
}
// Compose controls are scoped to the mail editor and share its existing message fields.
const writeIcons={
  dots:'M12 5h.1M12 12h.1M12 19h.1',
  person:'M12 2a5 5 0 1 0 0 10 5 5 0 1 0 0-10M2 23v-2c0-10 20-10 20 0v2Z',
  minimize:'M5 17h14', expand:'M14 5h5v5m0-5L5 19m0-5v5h5',shrink:'M19 5l-6 6m0-5v5h5M5 19l6-6m-5 0h5v5',
  down:'M7 10l5 5 5-5',lock:'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
  smile:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8.8 9.5h.1m6.2 0h.1M8 14a4.5 4.5 0 0 0 8 0',
  undo:'M9 6l-5 5 5 5M4 11h10a5 5 0 0 1 5 5v2',redo:'M15 6l5 5-5 5m5-5H10a5 5 0 0 0-5 5v2',
  bold:'M7 4h6a4 4 0 0 1 0 8H7zm6 8h1a4 4 0 0 1 0 8H7v-8',
  italic:'M11 4h8M5 20h8M15 4 9 20',underline:'M6 4v7a6 6 0 0 0 12 0V4M5 21h14',
  strikeThrough:'M17 7c0-4-10-5-10 0 0 2 2 3 5 4m4 3c4 6-8 9-10 2M3 12h18',
  justifyLeft:'M3 5h18M3 10h11M3 15h18M3 20h11',justifyCenter:'M3 5h18M7 10h10M3 15h18M7 20h10',
  justifyRight:'M3 5h18M10 10h11M3 15h18M10 20h11',
  insertOrderedList:'M10 5h11M10 12h11M10 19h11M3 4l1-1v4M3 10h2l-2 4h2M3 17h2v4H3m1-2h1',
  insertUnorderedList:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  indent:'M3 4h18M3 20h18M11 9h10M11 15h10M4 9l3 3-3 3',
  outdent:'M3 4h18M3 20h18M11 9h10M11 15h10M7 9l-3 3 3 3',
  removeFormat:'M4 5h15m-7 0L8 19M14 14l6 6m0-6-6 6'
};
function writeIcon(name){
  return writeIcons[name]?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+writeIcons[name]+'"/></svg>':ic(name);
}
function writeBtn(id,label,icon){
  return '<button type="button" id="'+id+'" aria-label="'+label+'" title="'+label+'">'+writeIcon(icon)+'</button>';
}
function fmtBtn(command,label){
  return '<button type="button" data-format="'+command+'" aria-label="'+label+'" title="'+label+'">'+writeIcon(command)+'</button>';
}
function addressRow(kind,label){
  return '<div class="write-row address-row" data-kind="'+kind+'" '+(kind==='to'?'':'hidden')+'>'+
    '<label for="entry-'+kind+'">'+label+'</label><div class="address-list">'+
    '<input id="entry-'+kind+'" aria-label="'+label+'" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="suggest-'+kind+'">'+
    '</div><input type="hidden" id="c-'+kind+'">'+(kind==='to'?
      '<button data-add="cc">抄送</button><button data-add="bcc">密送</button>':
      '<button data-fold="'+kind+'" title="收起'+label+'" aria-label="收起'+label+'">'+ic('x')+'</button>')+'</div>';
}
const addressKinds=['to','cc','bcc'];
function recipientValid(s){
  const entries=parseAddrs(expandGroupAddrs(s));
  return entries.length && entries.every(x=>/^[^\s@<>;,]+@[^\s@<>;,]+$/u.test(x.email));
}
function contactMatches(text,selected){
  const q=text.trim().toLowerCase(),out=[];
  if(!q)return out;
  const seen=new Set(selected);
  const groups=(S.groups||[]).map(g=>({name:g.name,email:'group:'+g.name,detail:'联系人分组 · '+g.members.length+' 人'}));
  for(const c of [...S.contacts,...groups]){
    const email=c.email?.trim(),key=email?.toLowerCase(),name=typeof c.name==='string'?c.name.trim():'';
    if(!key||seen.has(key)||/[\r\n<>;,，；]/.test(email))continue;
    const a=name.toLowerCase(),b=key;
    if(!a.includes(q)&&!b.includes(q))continue;
    const rank=a===q||b===q?0:a.startsWith(q)||b.startsWith(q)?1:2;
    seen.add(key);out.push({name,email,detail:c.detail,rank});
  }
  return out.sort((a,b)=>a.rank-b.rank).slice(0,8);
}
function recipientBadge(who,known){
  const badge=document.createElement('span');badge.className='address-badge';
  badge.setAttribute('aria-hidden','true');
  if(!who.name&&!known){
    badge.classList.add('anonymous');badge.innerHTML=writeIcon('person');contactPhoto(badge,who.email);return badge;
  }
  badge.textContent=Array.from(who.name||who.email)[0]?.toUpperCase()||'?';
  const colors=['#177c70','#3564c9','#c43871','#754bb5','#327833','#da4767','#19608d','#a95022'];
  const h=[...who.email.toLowerCase()].reduce((n,c)=>(31*n+c.codePointAt(0))>>>0,0);
  badge.style.background=colors[h%colors.length];contactPhoto(badge,who.email);return badge;
}
function setupAddressRow(row){
  const kind=row.dataset.kind, list=row.querySelector('.address-list');
  const hidden=$('#c-'+kind), input=$('#entry-'+kind), fold=row.querySelector('[data-fold]');
  const add=$('#modal [data-add="'+kind+'"]');
  let values=[];
  const menu=document.createElement('div'),box=row.closest('.compose-box');
  menu.id='suggest-'+kind;menu.className='address-menu';menu.hidden=true;
  menu.setAttribute('role','listbox');menu.setAttribute('aria-label','推荐联系人');box.append(menu);
  let matches=[],active=-1;
  function dismiss(){
    menu.hidden=true;active=-1;matches=[];menu.replaceChildren();
    input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
  }
  function position(){
    if(menu.hidden)return;
    const b=box.getBoundingClientRect(),r=input.getBoundingClientRect(),f=row.closest('.write-fields').getBoundingClientRect();
    if(r.bottom<f.top||r.top>f.bottom)return dismiss();
    const width=Math.min(420,b.width-24);
    menu.style.width=width+'px';
    menu.style.left=Math.max(12,Math.min(r.left-b.left-4,b.width-width-12))+'px';
    menu.style.top=r.bottom-b.top+5+'px';
    menu.style.maxHeight=Math.min(322,b.bottom-r.bottom-14)+'px';
  }
  function highlight(i,scroll=true){
    active=i;
    Array.from(menu.children).forEach((item,j)=>item.setAttribute('aria-selected',String(i===j)));
    const item=menu.children[i];input.setAttribute('aria-activedescendant',item.id);
    if(scroll)item.scrollIntoView({block:'nearest'});
  }
  function choose(i){
    input.value=matches[i].email;commit();input.focus();
  }
  function suggest(){
    dismiss();
    if(document.activeElement!==input)return;
    const used=addressKinds.flatMap(k=>k===kind?values:splitRecipients($('#c-'+k).value));
    matches=contactMatches(input.value,new Set(parseAddrs(used.join(',')).map(a=>a.email.toLowerCase())));
    if(!matches.length)return;
    matches.forEach((m,i)=>{
      const item=document.createElement('div'),lines=document.createElement('div');
      item.id=menu.id+'-'+i;item.setAttribute('role','option');
      const name=document.createElement('strong'),mail=document.createElement('small');
      name.textContent=m.name||m.email;mail.textContent=m.detail||m.email;
      lines.append(name,mail);item.append(recipientBadge(m,true),lines);
      item.onmousedown=e=>e.preventDefault();
      item.onmousemove=()=>{if(active!==i)highlight(i,false)};
      item.onclick=()=>choose(i);menu.append(item);
    });
    menu.hidden=false;input.setAttribute('aria-expanded','true');position();
    if(!menu.hidden)highlight(0,false);
  }
  row.closest('.write-fields').addEventListener('scroll',position);
  new ResizeObserver(position).observe(box);
  row.refreshSuggestions=suggest;
  function reveal(yes){
    row.hidden=!yes;
    if(add)add.hidden=yes;
  }
  function sync(changed=true){
    input.style.flexBasis=Math.min(260,Math.max(26,input.value.length*8+14))+'px';
    hidden.value=[...values,input.value.trim()].filter(Boolean).join(', ');
    if(fold)fold.hidden=!!hidden.value;
    if(changed)scheduleDraft();
  }
  function draw(){
    list.querySelectorAll('.address-tag').forEach(el=>el.remove());
    values.forEach((value,i)=>{
      const who=parseAddrs(value)[0];
      const tag=document.createElement('span');tag.className='address-tag';
      tag.classList.toggle('bad',!recipientValid(value));tag.title=value;
      const contact=S.contacts.find(c=>c.email.toLowerCase()===who.email.toLowerCase());
      const group=(S.groups||[]).find(g=>'group:'+g.name===value);
      const badge=recipientBadge({email:who.email,name:group?.name||contact?.name||who.name},!!contact);
      const name=document.createElement('span');name.textContent=who.name||who.email;
      const remove=document.createElement('button');remove.type='button';remove.innerHTML=ic('x');
      remove.setAttribute('aria-label','移除 '+value);
      if(group)name.textContent=group.name;
      remove.onmousedown=e=>e.preventDefault();
      remove.onclick=()=>{values.splice(i,1);draw();sync();input.focus();suggest()};
      tag.ondblclick=e=>{
        if(e.target.closest('button'))return;
        if(input.value.trim())commit();
        values.splice(i,1);input.value=value;draw();sync();input.focus();input.select();
      };
      tag.append(badge,name,remove);list.insertBefore(tag,input);
    });
  }
  function commit(){
    dismiss();
    if(!input.value.trim()){input.value='';sync(false);return}
    const items=splitRecipients(input.value);
    for(const item of items)if(!values.includes(item))values.push(item);
    input.value='';draw();sync();
  }
  row.resetRecipients=()=>{
    dismiss();
    values=splitRecipients(hidden.value);input.value='';reveal(kind==='to'||values.length>0);draw();sync(false);
  };
  row.finishRecipients=commit;
  if(add)add.onclick=()=>{reveal(true);input.focus()};
  if(fold)fold.onclick=()=>{if(!hidden.value){reveal(false);$('#entry-to').focus()}};
  list.onclick=e=>{if(e.target===list)input.focus()};
  input.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    if(!menu.hidden&&['ArrowUp','ArrowDown','Escape','Enter'].includes(e.key)){
      e.preventDefault();e.stopPropagation();
      if(e.key==='Escape')return dismiss();
      if(e.key==='Enter'){
        if(recipientValid(input.value)&&active===0&&input.value.trim().toLowerCase()!==matches[0].email.toLowerCase())return commit();
        return choose(active);
      }
      return highlight((active+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length);
    }
    if(menu.hidden&&e.key==='ArrowDown'&&input.value){e.preventDefault();suggest();return}
    if(e.key==='Enter'||(/^[,;，；]$/.test(e.key)&&!(input.value.split('"').length%2===0))){
      e.preventDefault();commit();
    }else if(e.key==='Backspace'&&!input.value&&values.length){
      e.preventDefault();input.value=values.pop();draw();sync();input.select();
    }
  };
  input.oninput=e=>{
    if(!e.isComposing&&/[,;，；]\s*$/.test(input.value)&&input.value.split('"').length%2===1)commit();
    else{sync();if(!e.isComposing)suggest();else dismiss()}
  };
  input.oncompositionend=suggest;
  input.onpaste=e=>{
    const text=e.clipboardData?.getData('text/plain');
    if(!text||!/[,\n\r;，；]/.test(text))return;
    e.preventDefault();input.setRangeText(text.replace(/\r?\n|\r/g,','),input.selectionStart,input.selectionEnd,'end');commit();
  };
  input.onblur=commit;
  input.onfocus=()=>{if(input.value)suggest()};
}
function addressMode(edit){
  const fields=$('#write-addresses'),summary=$('#address-summary');
  const text=addressKinds.map((k,i)=>{
    const val=$('#c-'+k).value;
    return val?['','抄送 ','密送 '][i]+val:'';
  }).filter(Boolean).join(' · ');
  summary.textContent=text;summary.hidden=edit||!text;fields.hidden=!summary.hidden;
}
function syncWriteFlags(){
  const time=$('#c-schedule').value,flags=$('#write-flags');
  const active=[];
  if(time)active.push('定时 '+time.replace('T',' '));
  if($('#c-conf').checked)active.push('机密模式');
  if($('#c-track').checked)active.push('打开追踪');
  if($('#c-receipt').checked)active.push('已读回执');
  flags.hidden=!active.length;flags.textContent=active.join('  ·  ');
  $('#write-privacy').classList.toggle('chosen',$('#c-conf').checked);
  $('#write-when').classList.toggle('chosen',!!time);
  if(!$('#c-send').disabled)$('#c-send').textContent=time?'定时发送':'发送';
}
function writePopup(id){
  $$('#modal .write-pop').forEach(pop=>{
    pop.hidden=pop.id!==id;
    $('#modal [aria-controls="'+pop.id+'"]').setAttribute('aria-expanded',String(!pop.hidden));
  });
}
function writeMode(mode){
  const modal=$('#modal');
  if(mode==='mini'&&modal.dataset.mode!=='mini')S.miniText=richText();
  writePopup();
  modal.dataset.mode=mode;
  const mini=mode==='mini',large=mode==='large';
  const name=(id,title,icon)=>{
    const el=$('#'+id);el.title=title;el.setAttribute('aria-label',title);el.innerHTML=writeIcon(icon);
  };
  name('c-min',mini?'还原':'最小化',mini?'expand':'minimize');
  name('c-size',large?'还原大小':'放大',large?'shrink':'expand');
  $('#c-size').hidden=mini;
  $('#compose-title').textContent=mini?($('#c-subj').value||'新邮件'):'新邮件';
  modal.querySelector('.compose-box').setAttribute('aria-modal',String(large));
}
function resetComposer(){
  S.savedDraftBody=null;
  $$('#modal .address-row').forEach(row=>row.resetRecipients());
  addressMode(true);writeMode('small');syncWriteFlags();savedSelection=null;
  $('#draft-state').classList.remove('failed');
  $('#write-format').hidden=false;$('#format-toggle').setAttribute('aria-pressed','true');
  $('#write-font').selectedIndex=0;$('#write-size').value='3';
}
let savedSelection=null;
function bindWriteTools(){
  const body=$('#c-body'),box=$('#modal .compose-box');
  document.addEventListener('selectionchange',()=>{
    const sel=window.getSelection();
    if(!sel.rangeCount||!body.contains(sel.anchorNode)||!body.contains(sel.focusNode))return;
    savedSelection=sel.getRangeAt(0).cloneRange();
    for(const cmd of ['bold','italic','underline','strikeThrough']){
      const button=box.querySelector('[data-format="'+cmd+'"]');
      button.setAttribute('aria-pressed',String(document.queryCommandState(cmd)));
    }
  });
  function format(cmd,value){
    body.focus();
    if(savedSelection&&body.contains(savedSelection.commonAncestorContainer)){
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(savedSelection);
    }
    document.execCommand(cmd,false,value);scheduleDraft();writePopup();
  }
  box.querySelectorAll('[data-format],[data-emoji],#rich-link').forEach(el=>{
    el.onmousedown=e=>e.preventDefault();
    el.onclick=()=>{
      if(el.dataset.format)return format(el.dataset.format);
      if(el.dataset.emoji)return format('insertText',el.dataset.emoji);
      const link=prompt('链接地址','https://')?.trim();
      if(!link)return;
      if(!/^(https?:\/\/|mailto:)/i.test(link))return toast('请输入 http、https 或 mailto 链接');
      if(!savedSelection||savedSelection.collapsed)return format('insertHTML','<a href="'+esc(link)+'">'+esc(link)+'</a>');
      format('createLink',link);
    };
  });
  $('#write-font').onchange=e=>format('fontName',e.target.value);
  $('#write-size').onchange=e=>format('fontSize',e.target.value);
  $('#write-ink').onchange=e=>format('foreColor',e.target.value);
  $('#format-toggle').onclick=e=>{
    const bar=$('#write-format');bar.hidden=!bar.hidden;
    e.currentTarget.setAttribute('aria-pressed',String(!bar.hidden));
  };
  $('#file-picker').onclick=()=>$('#c-file').click();
  $('#cloud-picker').onclick=()=>$('#c-cloud').click();
}

function bindComposer(){
  const modal=$('#modal'),box=modal.querySelector('.compose-box');
  $$('#modal .address-row').forEach(setupAddressRow);
  bindWriteTools();
  $('#address-summary').onclick=()=>{addressMode(true);$('#entry-to').focus()};
  for(const el of [$('#c-body'),$('#c-subj')])el.addEventListener('focus',()=>addressMode(false));
  let previous='small';
  const minimize=()=>{
    if(modal.dataset.mode==='mini')writeMode(previous);
    else{previous=modal.dataset.mode;writeMode('mini')}
  };
  $('#c-min').onclick=minimize;
  $('#compose-title').onclick=()=>{if(modal.dataset.mode==='mini')minimize()};
  $('#c-size').onclick=()=>writeMode(modal.dataset.mode==='large'?'small':'large');
  for(const key of ['when','privacy','more','align','emoji']){
    const button=$('#write-'+key),popup=$('#pop-'+key);
    button.setAttribute('aria-controls',popup.id);button.setAttribute('aria-expanded','false');
    button.onclick=()=>writePopup(popup.hidden?popup.id:null);
  }
  document.addEventListener('click',e=>{
    if(modal.classList.contains('on')&&!e.target.closest('.write-pop,#modal [aria-controls^="pop-"]'))writePopup();
  });
  $('#set-time').onclick=()=>{
    const t=$('#c-schedule');
    if(!t.value||!t.checkValidity()||new Date(t.value).getTime()<Date.now()+30000){
      toast('请选择至少 30 秒以后的发送时间');return;
    }
    syncWriteFlags();writePopup();
  };
  $('#unset-time').onclick=()=>{$('#c-schedule').value='';syncWriteFlags();writePopup()};
  for(const id of ['c-conf','c-track','c-receipt','c-schedule']){
    $('#'+id).addEventListener('change',()=>{
      syncWriteFlags();
      if(id==='c-conf'||id==='c-receipt')scheduleDraft();
    });
  }
  $('#c-from').addEventListener('change',scheduleDraft);
  $('#c-template').addEventListener('change',()=>writePopup());
  let busy=false;
  async function finish(action){
    if(busy)return;
    if($('#up-progress').childElementCount||S.composerJobs){toast('请等待附件上传或正文处理完成');return}
    $$('#modal .address-row').forEach(row=>row.finishRecipients());
    if(action==='send'){
      for(const k of addressKinds){
        const val=$('#c-'+k).value;
        if((!val&&k==='to')||(val&&!recipientValid(val))){
          addressMode(true);$('#entry-'+k).focus();
          toast(val?'请检查标红的邮箱地址':'请填写收件人');return;
        }
      }
    }
    if(action==='discard'&&!confirm('舍弃这封邮件？已保存的草稿会移到已删除。'))return;
    busy=true;clearTimeout(S.draftTimer);box.inert=true;
    try{
      if(S.draftSaving)await S.draftSaving;
      if(action==='send'){
        await sendMail();return;
      }
      if(action==='discard'&&S.draftId){
        if(!S.byRole.trash)throw new Error('没有已删除文件夹，已保留草稿');
        const id=S.draftId;
        const [result]=await jmap([['Email/set',{accountId:S.accountId,update:{[id]:{mailboxIds:{[S.byRole.trash.id]:true}}}},'0']]);
        if(!Object.hasOwn(result.updated||{},id))throw new Error('未能移动草稿');
        loadMailboxes();if(S.curBox?.role==='drafts')loadMails(true);
      }
      if(action==='close'){
        if($('#c-conf').checked){
          if(!confirm('机密模式无法自动保存本次编辑，仍要关闭吗？'))return;
        }else if(!await saveDraft())return;
        else if(S.draftId)toast('草稿已保存');
      }
      S.draftId=null;modal.classList.remove('on');
    }catch(e){toast(e.message,5000)}
    finally{box.inert=false;busy=false;syncWriteFlags()}
  }
  $('#compose-close').onclick=()=>finish('close');
  $('#write-discard').onclick=()=>finish('discard');
  $('#c-send').onclick=()=>finish('send');
  modal.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&modal.dataset.mode==='large'){
      const focusable=[...box.querySelectorAll('button,input,select,[contenteditable]')].filter(el=>!el.disabled&&el.getClientRects().length);
      if(e.shiftKey&&e.target===focusable[0]){e.preventDefault();focusable.at(-1).focus()}
      else if(!e.shiftKey&&e.target===focusable.at(-1)){e.preventDefault();focusable[0].focus()}
    }
  });
}
function composeKey(e){
  const modal=$('#modal');
  if(!modal.classList.contains('on')||$('.att-preview')||$('.modal.on:not(#modal)'))return false;
  if(e.key==='Escape'&&!e.isComposing&&!modal.querySelector('.compose-box').inert){
    if($('#modal .write-pop:not([hidden])'))writePopup();
    else if(modal.dataset.mode==='large')writeMode('small');
    else if(modal.dataset.mode!=='mini')$('#c-min').click();
    else return false;
    return true;
  }
  return modal.contains(e.target)||modal.dataset.mode==='large';
}
async function composeJob(fn){
  S.composerJobs=(S.composerJobs||0)+1;
  try{return await fn()}finally{S.composerJobs--}
}

function openCompose(prefill={}){
  if($('#modal').classList.contains('on')){
    if($('#modal').dataset.mode==='mini')$('#c-min').click();
    if(Object.keys(prefill).length)toast('请先保存并关闭当前邮件，再打开另一封');
    $('#c-body').focus();return;
  }
  clearTimeout(S.draftTimer);
  $('#c-to').value=prefill.to||'';$('#c-cc').value=prefill.cc||'';$('#c-bcc').value=prefill.bcc||'';
  $('#c-subj').value=prefill.subj||'';
  let body=prefill.body||'';
  if(!prefill.draftId&&S.settings.signature&&!body.includes(S.settings.signature))
    body=(body?body+'\n':'')+'\n'+S.settings.signature;
  $('#c-body').innerHTML=prefill.html||esc(body).replace(/\n/g,'<br>');S.composeAtts=prefill.atts||[];S.draftId=prefill.draftId||null;
  $('#draft-state').textContent=S.draftId?'草稿已载入，修改会自动保存':'';
  const fs=$('#c-from');if(fs){fs.innerHTML=(S.identities.length?S.identities:[{email:S.email,name:''}])
    .map(i=>`<option value="${esc(i.email)}">${esc(i.name?i.name+' <'+i.email+'>':i.email)}</option>`).join('');
    fs.value=prefill.from||S.fromEmail||S.email;
    if(!fs.value)fs.selectedIndex=0;
    S.fromEmail=fs.value||S.email;}
  renderTemplateOptions();
  const sc=$('#c-schedule');if(sc)sc.value='';const rc=$('#c-receipt');if(rc)rc.checked=false;const tc=$('#c-track');if(tc)tc.checked=false;const cf=$('#c-conf');if(cf){cf.checked=false;const w=$('#c-conf-exp-wrap');if(w)w.hidden=true}
  renderAtts();resetComposer();$('#modal').classList.add('on');$('#entry-to').focus();
}
function draftObj(){const drafts=S.byRole.drafts;
  const [to,cc,bcc]=addressKinds.map(k=>parseAddrs(expandGroupAddrs($('#c-'+k).value)));
  return{mailboxIds:drafts?{[drafts.id]:true}:{},keywords:{$draft:true,$seen:true},
    from:[{name:(curIdentity()&&curIdentity().email===S.email?S.settings.name:curIdentity()?.name)||undefined,email:S.fromEmail||S.email}],to,cc:cc.length?cc:undefined,bcc:bcc.length?bcc:undefined,
    ...($('#c-receipt')&&$('#c-receipt').checked?{'header:Disposition-Notification-To:asText':S.fromEmail||S.email,'header:Return-Receipt-To:asText':S.fromEmail||S.email}:{}),
    subject:$('#c-subj').value,
    textBody:[{partId:'text',type:'text/plain'}],htmlBody:[{partId:'html',type:'text/html'}],
    bodyValues:{text:{value:richText(),charset:'utf-8'},html:{value:richHtml(),charset:'utf-8'}},
    attachments:S.composeAtts.length?S.composeAtts.map(a=>({blobId:a.blobId,name:a.name,type:a.type})):undefined};}
function scheduleDraft(){
  clearTimeout(S.draftTimer);
  $('#draft-state').textContent=$('#c-conf').checked?'机密模式 · 不保存草稿':'未保存';
  S.draftTimer=setTimeout(saveDraft,2500);
}
async function saveDraft(){
  if(!$('#modal').classList.contains('on'))return false;
  if(S.draftSaving){await S.draftSaving;return saveDraft()}
  const status=$('#draft-state');
  status.classList?.remove('failed');
  if($('#c-conf').checked){status.textContent='机密模式 · 不保存草稿';return false}
  if(!S.draftId&&!['to','cc','bcc','subj'].some(k=>$('#c-'+k).value.trim())&&!richText().trim()&&!S.composeAtts.length){
    status.textContent='';return true;
  }
  const draft=draftObj(),snapshot=JSON.stringify(draft);
  if(S.draftId&&snapshot===S.savedDraftBody){status.textContent='草稿已保存';return true}
  status.textContent='正在保存…';
  const previous=S.draftId;
  S.draftSaving=(async()=>{
    try{
      const [r]=await jmap([['Email/set',{accountId:S.accountId,create:{d:draft}},'0']]);
      const id=r.created?.d?.id;
      if(!id)throw new Error(r.notCreated?.d?.description||'服务器未确认草稿');
      S.draftId=id;S.savedDraftBody=snapshot;
      if(previous&&previous!==id){
        const [del]=await jmap([['Email/set',{accountId:S.accountId,destroy:[previous]},'0']]);
        if(del.notDestroyed?.[previous])toast('新草稿已保存，旧版仍保留');
      }
      if(status.textContent==='正在保存…')status.textContent='草稿已保存';
      loadMailboxes();return true;
    }catch(e){
      status.textContent='保存失败';status.classList?.add('failed');
      if(typeof toast==='function')toast('草稿保存失败：'+e.message,5000);
      return false;
    }
  })();
  try{return await S.draftSaving}finally{S.draftSaving=null}
}

function loadSettings(){try{S.settings=JSON.parse(localStorage.getItem('dtros-settings-'+S.email)||'{}')}catch(e){S.settings={}}
  if(!S.settings||typeof S.settings!=='object'||Array.isArray(S.settings))S.settings={};
  S.settings.name=typeof S.settings.name==='string'?S.settings.name:'';S.settings.signature=typeof S.settings.signature==='string'?S.settings.signature:'';}
async function openSettings(){try{renderRoundUSettings()}catch(e){}loadVacation();loadRules().then(renderBlockWhite);renderTemplatesSettings();renderFileLinks();renderAiStatus();renderRecoveryEmail();renderSecurity();renderPasskeys();renderAppPasswords();renderLoginHistory();$('#set-name').value=S.settings.name;$('#set-sig').value=S.settings.signature;
  $('#settings-modal').classList.add('on');
  try{if(!S.identity){const [idn]=await jmap([['Identity/get',{accountId:S.accountId},'0']]);
    S.identity=(idn.list||[]).find(i=>i.email===S.email)||(idn.list||[])[0];}
    if(S.identity&&!S.settings.name)$('#set-name').value=S.identity.name||'';
    if(S.identity&&S.identity.textSignature&&!S.settings.signature)$('#set-sig').value=S.identity.textSignature;
  }catch(e){}}
async function saveSettings(){S.settings={name:$('#set-name').value.trim(),signature:$('#set-sig').value};
  localStorage.setItem('dtros-settings-'+S.email,JSON.stringify(S.settings));
  try{if(!S.identity){const [idn]=await jmap([['Identity/get',{accountId:S.accountId},'0']]);
      S.identity=(idn.list||[]).find(i=>i.email===S.email)||(idn.list||[])[0];}
    if(S.identity)await jmap([['Identity/set',{accountId:S.accountId,
      update:{[S.identity.id]:{name:S.settings.name,textSignature:S.settings.signature}}},'0']]);
  }catch(e){}
  $('#settings-modal').classList.remove('on');toast('设置已保存');}
async function loadContacts(){const set=new Map();
  const add=(name,email)=>{if(email&&email.toLowerCase()!==S.email.toLowerCase())set.set(email.toLowerCase(),{name,email})};
  try{const [ab]=await jmap([['AddressBook/get',{accountId:S.accountId},'0']]);
    const [cc]=await jmap([['ContactCard/get',{accountId:S.accountId},'0']]);
    for(const c of cc.list||[]){const em=Object.values(c.emails||{})[0]?.address||c.email;
      add(c.name?.full||Object.values(c.name||{})[0]||'',em);}
  }catch(e){}
  try{const [q,g]=await jmap([
    ['Email/query',{accountId:S.accountId,filter:{},sort:[{property:'receivedAt',isAscending:false}],limit:200},'0'],
    ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},properties:['from','to','cc']},'1']]);
    for(const m of g.list||[])for(const a of [...(m.from||[]),...(m.to||[]),...(m.cc||[])])add(a.name,a.email);
  }catch(e){}
  S.contacts=[...set.values()];
  refreshGroupDatalist();}
function isTypingEl(el){
  if(!el||!(el instanceof Element))return false;
  if(el.isContentEditable)return true;
  return !!el.closest('input,textarea,select,[contenteditable],[role="textbox"],[role="searchbox"]')}
function onKeys(e){
  if(e.key==='Escape'&&!e.isComposing&&$('#tr-settings-box:not([hidden])')){
    $('#tr-settings').click();$('#tr-settings').focus();return;
  }
  if(e.defaultPrevented||e.isComposing||e.keyCode===229)return;
  if($('#profile-editor')?.open)return;
  const composeOpen=$('#modal')?.classList.contains('on');
  const composeMini=composeOpen&&$('#modal').dataset.mode==='mini';
  const otherModal=!!document.querySelector('.modal.on:not(#modal)');
  const previewOpen=!!document.querySelector('.att-preview');
  if(e.key==='Escape'){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(previewOpen)return; /* attachment preview handles its own Escape */
    if(composeOpen&&composeKey(e))return; /* popup / large->small / minimize */
    const menu=$('#account-menu');
    if(menu&&!menu.hidden){menu.hidden=true;return}
    if(otherModal){$$('.modal.on:not(#modal)').forEach(m=>m.classList.remove('on'));
      window.__closeDrawer&&window.__closeDrawer();$('#folders').classList.remove('open');return}
    if(isTypingEl(e.target)||isTypingEl(document.activeElement)){
      const ae=document.activeElement;if(ae&&ae.blur)ae.blur();return}
    window.__closeDrawer&&window.__closeDrawer();
    closeReading();$('#folders').classList.remove('open');return}
  /* Other shortcuts: never while typing (input/textarea/select/contenteditable/search),
     never with Ctrl/Cmd/Alt (Ctrl+C copy, Ctrl+R reload stay native),
     never while a modal/preview is open; compose already open -> c/r/a/f ignored. */
  if(otherModal||previewOpen)return;
  if(composeOpen&&!composeMini)return;
  if(isTypingEl(e.target)||isTypingEl(document.activeElement))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const menu=$('#account-menu');if(menu&&!menu.hidden)return;
  const k=e.key.toLowerCase();
  /* Letter shortcuts need the plain lowercase key (Shift+C / CapsLock C won't fire);
     '/' and '#' may need Shift on some layouts, so they are exempt. */
  if(/^[a-z]$/.test(k)&&e.key!==k)return;
  if(e.repeat&&k!=='j'&&k!=='k')return;
  if(e.key==='?'){e.preventDefault();showShortcutHelp();return}
  if(composeMini&&['c','r','a','f'].includes(k))return;
  if(k==='c'){e.preventDefault();window.__closeDrawer&&window.__closeDrawer();openCompose()}
  else if(k==='/'){e.preventDefault();$('#q').focus()}
  else if(k==='j'||k==='k'){e.preventDefault();
    if($('#app').classList.contains('reading-open')&&S.sel){
      const shown=$$('#mails .mail').map(row=>row.dataset.id);
      const i=shown.indexOf(S.sel.id),id=shown[i+(k==='j'?1:-1)],n=id&&{id};
      if(n){S.focusIdx=i+(k==='j'?1:-1);openMail(n.id)}return}
    S.focusIdx=Math.max(0,Math.min($$('#mails .mail').length-1,S.focusIdx+(k==='j'?1:-1)));
    $$('#mails .mail')[S.focusIdx]?.focus()}
  else if(k==='enter'){const id=document.activeElement?.dataset?.id;if(id)openMail(id)}
  else if(k==='r'&&S.sel)$('#a-reply')?.click();
  else if(k==='a'&&S.sel)$('#a-reply-all')?.click();
  else if(k==='f'&&S.sel)$('#a-fwd')?.click();
  else if(k==='#'&&S.sel)deleteMail(S.sel);
  else if(k==='u'&&S.sel)$('#a-unread')?.click();}
async function startEventSource(){let url=S.session.eventSourceUrl;
  if(url){url=url.replace('{types}','*').replace('{closeafter}','no').replace('{ping}','30');
    if(S.google)url='/dtros-google/jmap'+url.replace(/^\/jmap/,'');
    if(S.passkey)url='/extra/jmap'+url.replace(/^\/jmap/,'');}
  if(!url){pollNewMail();return}
  while(S.esFails<3){try{const r=await fetch(url,{headers:ah({Accept:'text/event-stream'})});
      if(!r.ok||!r.body)throw new Error('es '+r.status);
      S.esFails=0;const reader=r.body.getReader(),dec=new TextDecoder();let buf='';
      while(true){const{done,value}=await reader.read();if(done)break;
        buf+=dec.decode(value,{stream:true});let i;
        while((i=buf.indexOf('\n\n'))>=0){const chunk=buf.slice(0,i);buf=buf.slice(i+2);
          if(chunk.includes('Email')||chunk.includes('Mailbox'))checkNewMail();}}
    }catch(e){S.esFails++;await new Promise(r=>setTimeout(r,3000*S.esFails));}}
  pollNewMail();}
let checkingNew=false;
async function checkNewMail(){if(checkingNew)return;checkingNew=true;
  try{const inbox=S.byRole.inbox;if(!inbox)return;
    const [q]=await jmap([['Email/query',{accountId:S.accountId,filter:{inMailbox:inbox.id},
      sort:[{property:'receivedAt',isAscending:false}],limit:5},'0']]);
    const fresh=(q.ids||[]).filter(id=>S.knownInboxIds.size&&!S.knownInboxIds.has(id));
    (q.ids||[]).forEach(id=>S.knownInboxIds.add(id));
    await loadMailboxes();
    if(fresh.length){toast('有新邮件',5000);try{if(document.hidden&&'Notification' in window&&Notification.permission==='granted')new Notification('DTROS Mail',{body:'有新邮件',icon:'/icon.svg'})}catch(e){}
      if(S.curBox&&S.curBox.id===inbox.id&&!S.query)loadMails(true);}
  }catch(e){}checkingNew=false;}
function pollNewMail(){setInterval(checkNewMail,30000)}
function renderAtts(){
  $('#c-atts').innerHTML=S.composeAtts.map((a,i)=>
    `<span class="att-chip">${ic('clip')} ${esc(a.name)} ${fmtSize(a.size)}<button data-rm="${i}">✕</button></span>`).join('');
  $$('#c-atts [data-rm]').forEach(b=>b.onclick=()=>{S.composeAtts.splice(+b.dataset.rm,1);renderAtts();scheduleDraft()});
}
async function onFiles(e){await uploadFiles([...e.target.files]);e.target.value=''}
function uploadOne(file){return new Promise((resolve,reject)=>{
  const u=S.session.uploadUrl.replace('{accountId}',encodeURIComponent(S.accountId));
  const xhr=new XMLHttpRequest();xhr.open('POST',u);
  if(!S.google)xhr.setRequestHeader('Authorization',authH());
  xhr.setRequestHeader('Content-Type',file.type||'application/octet-stream');
  const row=document.createElement('div');row.className='up-row';
  row.innerHTML=`<span>${esc(file.name)}</span><div class="bar"><i></i></div><b>0%</b>`;
  $('#up-progress').appendChild(row);
  xhr.upload.onprogress=e=>{if(e.lengthComputable){const pct=Math.round(e.loaded/e.total*100);
    row.querySelector('i').style.width=pct+'%';row.querySelector('b').textContent=pct+'%'}};
  xhr.onload=()=>{row.remove();if(xhr.status>=200&&xhr.status<300){try{resolve(JSON.parse(xhr.responseText))}catch(e){reject(new Error('上传响应异常'))}}
    else reject(new Error('附件上传失败（'+xhr.status+'）'))};
  xhr.onerror=()=>{row.remove();reject(new Error('附件上传失败'))};
  xhr.send(file);});}
function uploadFiles(files){return composeJob(()=>attachFiles(files))}
async function attachFiles(files){for(const file of files){
    if(file.size>25*1048576&&confirm(file.name+' 有 '+fmtSize(file.size)+'，外部邮箱多半拒收。改用云链接发送？')){
      try{await cloudUpload(file)}catch(e){toast(e.message,5000)}continue}
    try{const j=await uploadOne(file);
      S.composeAtts.push({blobId:j.blobId,name:file.name,type:file.type||'application/octet-stream',size:file.size});
      renderAtts();scheduleDraft();toast('附件已添加');
    }catch(err){toast(err.message,5000)}}}
function parseAddrs(s){
  return splitRecipients(s).map(x=>{
    const m=x.match(/^(.*?)<([^>]+)>$/);
    return m?{name:m[1].trim().replace(/^"(.*)"$/,'$1')||undefined,email:m[2].trim()}:{email:x};
  });
}
function splitRecipients(s){
  const parts=[];let token='',quoted=false;
  for(const c of s||''){
    if(c==='"'&&!token.endsWith('\\'))quoted=!quoted;
    if(!quoted&&/[,;，；\n\r]/.test(c)){
      if(token.trim())parts.push(token.trim());token='';
    }else token+=c;
  }
  if(token.trim())parts.push(token.trim());
  return parts;
}

async function sendMail(){
  const to=parseAddrs(expandGroupAddrs($('#c-to').value)),cc=parseAddrs(expandGroupAddrs($('#c-cc').value)),bcc=parseAddrs(expandGroupAddrs($('#c-bcc').value));
  if(!to.length){toast('请填写收件人');return}
  const schedVal=$('#c-schedule')?$('#c-schedule').value:'';
  const maxDelay=S.session.accounts?.[S.accountId]?.accountCapabilities?.['urn:ietf:params:jmap:submission']?.maxDelayedSend||0;
  let holdUntil=null,scheduled=false;
  if(schedVal){const d=new Date(schedVal);
    if(isNaN(d)||d.getTime()<Date.now()+30000){toast('定时时间需在 30 秒以后',5000);return}
    if(d.getTime()-Date.now()>maxDelay*1000){toast('服务器不支持该延迟发送时间');return}
    holdUntil=d.toISOString().replace(/\.\d+Z$/,'Z');scheduled=true;}
  else if(maxDelay>=10)holdUntil=new Date(Date.now()+10000).toISOString().replace(/\.\d+Z$/,'Z');
  const confOn=$('#c-conf')&&$('#c-conf').checked;
  const confHours=confOn?+($('#c-conf-exp').value||168):0;
  if(confOn&&S.composeAtts.length&&!confirm('机密模式不会发送附件（'+S.composeAtts.length+' 个），继续？'))return;
  if(!navigator.onLine){
    queueSend({to,cc,bcc,subj:$('#c-subj').value,text:richText(),html:richHtml(),from:S.fromEmail||S.email,
      atts:confOn?[]:S.composeAtts.map(a=>({blobId:a.blobId,name:a.name,type:a.type})),
      holdUntil:scheduled?holdUntil:null,confidential:!!confOn,confHours});
    S.draftId=null;$('#modal').classList.remove('on');return;
  }
  const btn=$('#c-send');btn.disabled=true;btn.textContent='发送中…';
  try{
    if(!S.identities.length)await loadIdentities();
    const ident=curIdentity();
    const drafts=S.byRole.drafts,sent=S.byRole.sent;
    clearTimeout(S.draftTimer);
    const obj=draftObj();obj.to=to;obj.cc=cc.length?cc:undefined;obj.bcc=bcc.length?bcc:undefined;
    if(confOn){
      const cj=await extra('/extra/conf/create',{method:'POST',body:{subject:$('#c-subj').value,
        to:to.map(a=>a.email).join(','),text:richText(),html:richHtml(),expires_hours:confHours}});
      const notice=confNoticeText(cj);
      obj.bodyValues.text.value=notice;
      obj.bodyValues.html.value='<!DOCTYPE html><html><body style="font-family:sans-serif;font-size:15px;line-height:1.8"><p>'
        +esc(notice).replace(/\n/g,'<br>')+'</p></body></html>';
      obj.attachments=undefined;
    }
    let trackToken=null;
    if($('#c-track')&&$('#c-track').checked){
      const tj=await extra('/extra/track/create',{method:'POST',body:{subject:$('#c-subj').value,to:to.map(a=>a.email).join(',')}});
      trackToken=tj.token;
      obj.bodyValues.html.value=obj.bodyValues.html.value.replace(/<\/body>/i,'<img src="'+tj.url+'" width="1" height="1" alt="" style="display:none"></body>');
    }
    const createCall=S.draftId?['Email/set',{accountId:S.accountId,create:{draft:obj},destroy:[S.draftId]},'0']
      :['Email/set',{accountId:S.accountId,create:{draft:obj}},'0'];
    const [created]=await jmap([createCall]);
    if(!created.created||!created.created.draft)
      throw new Error('创建邮件失败：'+((created.notCreated?.draft?.description)||'未知错误'));
    const draftId=created.created.draft.id;
    if(trackToken)extra('/extra/track/link',{method:'POST',body:{token:trackToken,email_id:draftId,subject:$('#c-subj').value}}).catch(()=>{});
    const patch={'keywords/$draft':null,'keywords/$sent':true};
    if(sent)patch['mailboxIds/'+sent.id]=true;
    if(drafts)patch['mailboxIds/'+drafts.id]=null;
    const [res]=await jmap([['EmailSubmission/set',{accountId:S.accountId,
      create:{sub:{identityId:ident?ident.id:undefined,emailId:draftId,
        envelope:{mailFrom:{email:S.fromEmail||S.email,parameters:holdUntil?{HOLDUNTIL:holdUntil}:undefined},rcptTo:[...to,...cc,...bcc].map(a=>({email:a.email}))}}},
      onSuccessUpdateEmail:{'#sub':patch}},'0']]);
    if(!res.created||!res.created.sub)
      throw new Error('发送失败：'+((res.notCreated?.sub?.description)||'未知错误'));
    const subId=res.created.sub.id;
    S.draftId=null;$('#modal').classList.remove('on');
    if(scheduled)toast('已定时 '+fmtFull(holdUntil)+' 发送，可在「定时发送」取消',6000);
    else if(!holdUntil)toast('已发送');
    else toastCountdown(holdUntil,'撤销',async()=>{
      try{await cancelSubmission(subId,draftId,false)}catch(e){toast(e.message,5000)}});
    loadMailboxes();
    if(S.curBox&&S.byRole.sent&&S.curBox.id===S.byRole.sent.id)loadMails(true);
  }catch(e){
    if(!navigator.onLine||/failed to fetch|network|load failed/i.test(e.message||'')){
      queueSend({to,cc,bcc,subj:$('#c-subj').value,text:richText(),html:richHtml(),from:S.fromEmail||S.email,
        atts:confOn?[]:S.composeAtts.map(a=>({blobId:a.blobId,name:a.name,type:a.type})),
        holdUntil:scheduled?holdUntil:null,confidential:!!confOn,confHours});
      $('#modal').classList.remove('on');
    }else toast(e.message,5000);
  }
  btn.disabled=false;btn.textContent='发送';
}

function richHtml(){const el=$('#c-body');if(!el)return'';
  const{html}=sanitizeHtml(el.innerHTML,false);
  return '<!DOCTYPE html><html><body style="font-family:-apple-system,\'PingFang SC\',sans-serif;font-size:15px;line-height:1.8">'+html+'</body></html>'}
function richText(){if($('#modal')?.dataset.mode==='mini')return S.miniText||'';const el=$('#c-body');return el?el.innerText.replace(/\u00a0/g,' '):''}
function applyTheme(){const t=localStorage.getItem('dtros-theme')||'light';
  document.body.classList.toggle('dark',t==='dark');
  const b=$('#theme-toggle');if(b){b.innerHTML=ic(t==='dark'?'sun':'moon');b.title=t==='dark'?'浅色模式':'深色模式';}}
function toggleTheme(){const t=document.body.classList.contains('dark')?'light':'dark';
  localStorage.setItem('dtros-theme',t);applyTheme();toast(t==='dark'?'深色模式':'浅色模式')}
/* contacts: lazy chunk */
function openContacts(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.openContacts;if(r)return r(...args);return loadChunk('contacts').then(()=>window.__dtrosCtx.__real.openContacts(...args))}
function loadContactCards(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.loadContactCards;if(r)return r(...args);return loadChunk('contacts').then(()=>window.__dtrosCtx.__real.loadContactCards(...args))}
function cardEmail(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.cardEmail;if(r)return r(...args);return loadChunk('contacts').then(()=>window.__dtrosCtx.__real.cardEmail(...args))}
function cardPhone(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.cardPhone;if(r)return r(...args);return loadChunk('contacts').then(()=>window.__dtrosCtx.__real.cardPhone(...args))}
function renderContacts(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.renderContacts;if(r)return r(...args);return loadChunk('contacts').then(()=>window.__dtrosCtx.__real.renderContacts(...args))}
function resetContactForm(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.resetContactForm;if(r)return r(...args);return loadChunk('contacts').then(()=>window.__dtrosCtx.__real.resetContactForm(...args))}
function saveContact(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.saveContact;if(r)return r(...args);return loadChunk('contacts').then(()=>window.__dtrosCtx.__real.saveContact(...args))}
/* vacation */
async function loadVacation(){try{
  const [r]=await jmap([['VacationResponse/get',{accountId:S.accountId,ids:null},'0']]);
  const v=(r.list||[])[0];if(!v)return;
  $('#vac-on').checked=!!v.isEnabled;$('#vac-subj').value=v.subject||'';
  $('#vac-body').value=v.textBody||'';
  const fmt=d=>{if(!d)return'';const x=new Date(d),pad=n=>String(n).padStart(2,'0');return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())+'T'+pad(x.getHours())+':'+pad(x.getMinutes())};
  $('#vac-from').value=fmt(v.fromDate);$('#vac-to').value=fmt(v.toDate);
}catch(e){}}
async function saveVacation(){try{
  const [r]=await jmap([['VacationResponse/get',{accountId:S.accountId,ids:null},'0']]);
  const v=(r.list||[])[0];const id=v?v.id:'singleton';
  const patch={isEnabled:$('#vac-on').checked,subject:$('#vac-subj').value||null,
    textBody:$('#vac-body').value||null,
    fromDate:$('#vac-from').value?new Date($('#vac-from').value).toISOString():null,
    toDate:$('#vac-to').value?new Date($('#vac-to').value).toISOString():null};
  await jmap([['VacationResponse/set',{accountId:S.accountId,update:{[id]:patch}},'0']]);
  toast('假期回复已保存');
}catch(e){toast('假期回复保存失败：'+e.message,5000)}}
/* sieve rules: one script dtros-rules, rules stored as comments */
function sieveEsc(s){return s.replace(/\\/g,'\\\\').replace(/"/g,'\\"')}
function parseRules(content){const rules=[];const re=/# rule:(\{.*\})/g;let m;
  while((m=re.exec(content||''))){try{rules.push(JSON.parse(m[1]))}catch(e){}}return rules}
function sieveCond(r){const conds=[];
  if(r.from){if(r.match==='is')conds.push(`address :is "from" "${sieveEsc(r.from)}"`);
    else if(r.match==='domain')conds.push(`address :domain :is "from" "${sieveEsc(r.from.replace(/^@/,'').toLowerCase())}"`);
    else conds.push(`header :contains "from" "${sieveEsc(r.from)}"`);}
  if(r.subj)conds.push(`header :contains "subject" "${sieveEsc(r.subj)}"`);
  return conds}
function buildSieve(rules){let out='require ["fileinto","imap4flags","mailbox"];\n';
  const ordered=[...rules.filter(r=>r.kind==='white'),...rules.filter(r=>r.kind==='black'),...rules.filter(r=>r.kind!=='white'&&r.kind!=='black')];
  for(const r of ordered){out+='# rule:'+JSON.stringify(r)+'\n';
    const conds=sieveCond(r);if(!conds.length)continue;
    const act=r.kind==='white'?'fileinto "Inbox"; stop;':
      {archive:'fileinto :create "Archive";',trash:'fileinto "Deleted Items";',junk:'fileinto "Junk Mail";',
      read:'addflag "\\Seen";',discard:'discard; stop;'}[r.action]||'keep;';
    out+=`if ${conds.length>1?'allof ('+conds.join(', ')+')':conds[0]} { ${act} }\n`;}
  return out}
async function loadRules(){try{
  const [r]=await jmap([['SieveScript/get',{accountId:S.accountId,ids:null},'0']]);
  S.sieveScripts=r.list||[];renderRules();
}catch(e){const el=$('#rule-list');if(el)el.textContent='规则加载失败：'+e.message}}
async function sieveContent(){if(!S.sieveScripts.length)await loadRules();const sc=S.sieveScripts.find(x=>x.name==='dtros-rules');
  if(!sc||!sc.blobId)return{script:null,content:'',rules:[]};
  const u=S.session.downloadUrl.replace('{accountId}',encodeURIComponent(S.accountId))
    .replace('{blobId}',encodeURIComponent(sc.blobId)).replace('{name}','dtros-rules.sieve')
    .replace('{type}',encodeURIComponent('application/sieve'));
  const resp=await fetch(u,{headers:ah()});const content=resp.ok?await resp.text():'';
  return{script:sc,content,rules:parseRules(content)}}
async function renderRules(){const el=$('#rule-list');if(!el)return;
  try{const{rules}=await sieveContent();
    const normal=rules.map((r,i)=>({r,i})).filter(x=>x.r.kind!=='white'&&x.r.kind!=='black');
    el.innerHTML=normal.length?normal.map(({r,i})=>`<div class="contact-row"><span class="grow"><b>${esc(r.name)}</b>
      <small>${esc([r.from?'发件人含 '+r.from:'',r.subj?'主题含 '+r.subj:''].filter(Boolean).join('，'))} → ${esc({archive:'归档',trash:'已删除',junk:'垃圾邮件',read:'标已读',discard:'丢弃'}[r.action]||r.action)}</small></span>
      <button data-rule-del="${i}">删除</button></div>`).join(''):'暂无规则';
    $$('#rule-list [data-rule-del]').forEach(b=>b.onclick=()=>deleteRule(+b.dataset.ruleDel));
  }catch(e){el.textContent='规则读取失败：'+e.message}}
async function saveRules(rules){const content=buildSieve(rules);
  const up=S.session.uploadUrl.replace('{accountId}',encodeURIComponent(S.accountId));
  const resp=await fetch(up,{method:'POST',headers:ah({'Content-Type':'application/sieve'}),body:content});
  if(!resp.ok)throw new Error('脚本上传失败（'+resp.status+'）');
  const blob=await resp.json();
  const sc=S.sieveScripts.find(x=>x.name==='dtros-rules');
  if(sc){await jmap([['SieveScript/set',{accountId:S.accountId,
    update:{[sc.id]:{blobId:blob.blobId,isActive:true}}},'0']]);}
  else{const [r]=await jmap([['SieveScript/set',{accountId:S.accountId,
    create:{s:{name:'dtros-rules',blobId:blob.blobId,isActive:true}}},'0']]);
    if(!r.created?.s)throw new Error(r.notCreated?.s?.description||'规则创建失败');}
  await loadRules();}
async function addRule(){const name=$('#rule-name').value.trim()||'未命名规则';
  const from=$('#rule-from').value.trim(),subj=$('#rule-subj').value.trim();
  if(!from&&!subj){toast('发件人或主题至少填一个');return}
  try{const{rules}=await sieveContent();
    rules.push({name,from,subj,action:$('#rule-action').value});
    await saveRules(rules);toast('规则已添加并启用');
    $('#rule-name').value=$('#rule-from').value=$('#rule-subj').value='';
  }catch(e){toast(e.message,5000)}}
async function deleteRule(i){try{const{rules}=await sieveContent();rules.splice(i,1);
    await saveRules(rules);toast('规则已删除');}catch(e){toast(e.message,5000)}}
/* calendar: lazy chunk */
function openCalendar(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.openCalendar;if(r)return r(...args);return loadChunk('calendar').then(()=>window.__dtrosCtx.__real.openCalendar(...args))}
function renderCalendar(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.renderCalendar;if(r)return r(...args);return loadChunk('calendar').then(()=>window.__dtrosCtx.__real.renderCalendar(...args))}
function resetEventForm(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.resetEventForm;if(r)return r(...args);return loadChunk('calendar').then(()=>window.__dtrosCtx.__real.resetEventForm(...args))}
function saveEvent(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.saveEvent;if(r)return r(...args);return loadChunk('calendar').then(()=>window.__dtrosCtx.__real.saveEvent(...args))}
function checkInviteMail(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.checkInviteMail;if(r)return r(...args);return loadChunk('calendar').then(()=>window.__dtrosCtx.__real.checkInviteMail(...args))}

window.__startApp=async()=>{
  S.email=normEmail(window.__auth.email);S.pass=window.__auth.pass;S.google=!!window.__auth.google;S.passkey=!!window.__auth.passkey;S.session=window.__session;
  if(S.passkey){S.session.apiUrl='/extra/jmap/';
    if(S.session.downloadUrl)S.session.downloadUrl='/extra/jmap/download/{accountId}/{blobId}/{name}?type={type}';
    if(S.session.uploadUrl)S.session.uploadUrl='/extra/jmap/upload/{accountId}/';}
  if(S.google){S.session.apiUrl='/dtros-google/jmap/';
    if(S.session.downloadUrl)S.session.downloadUrl='/dtros-google/jmap/download/{accountId}/{blobId}/{name}?type={type}';
    if(S.session.uploadUrl)S.session.uploadUrl='/dtros-google/jmap/upload/{accountId}/';}
  S.accountId=S.session.primaryAccounts?.['urn:ietf:params:jmap:mail']||Object.keys(S.session.accounts||{})[0];
  try{renderShell()}catch(e){document.querySelector('#app').innerHTML='<div style="padding:40px;font-family:sans-serif">界面加载出错：'+esc(e.message)+'<br><br><button id="app-reload" style="padding:10px 18px;border-radius:10px;background:#1a73e8;color:#fff;border:none;cursor:pointer">刷新重试</button></div>';const b=document.querySelector('#app-reload');if(b)b.onclick=()=>location.reload();return}
  try{loadSettings()}catch(e){S.settings={name:'',signature:''}}
  try{loadLocalFeatures()}catch(e){S.labels=[];S.templates=[];S.accounts=[]}
  try{initRoundU()}catch(e){}
  try{renderViews()}catch(e){}
  try{await loadIdentities();await loadMailboxes();renderViews();loadQuota();loadContacts();await loadMails(true);deviceHeartbeat();
    const inbox=S.byRole.inbox;
    if(inbox){const [q]=await jmap([['Email/query',{accountId:S.accountId,filter:{inMailbox:inbox.id},
      sort:[{property:'receivedAt',isAscending:false}],limit:20},'0']]);
      (q.ids||[]).forEach(id=>S.knownInboxIds.add(id));}
    startEventSource();pollSnooze();resubscribePush();}
  catch(e){$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}
};
/* ===== round: scheduled/undo/star/labels/accounts/alias/templates/receipt/cloud/translate/ai/import-export/totp/devices ===== */
function toastAction(msg,label,fn,ms=11000){const t=$('#toast');clearToastTimers(t);t.innerHTML=esc(msg)+' <button id="toast-act" style="color:#8ab4f8;font-weight:700;margin-left:8px">'+esc(label)+'</button>';
  t.classList.add('on');const b=$('#toast-act');if(b)b.onclick=async()=>{clearToastTimers(t);t.classList.remove('on');await fn()};
  t._timer=setTimeout(()=>t.classList.remove('on'),ms)}
function toastCountdown(deadline,label,fn){const t=$('#toast');clearToastTimers(t);
  const end=new Date(deadline).getTime(),start=Date.now(),total=Math.max(1000,end-start);
  t.innerHTML='<span id="toast-count"></span> <button id="toast-act" style="color:#8ab4f8;font-weight:700;margin-left:8px">'+esc(label)+'</button><span class="toast-progress"><i id="toast-progress-bar"></i></span>';
  t.classList.add('on');
  const count=$('#toast-count'),bar=$('#toast-progress-bar'),b=$('#toast-act');
  const render=()=>{const remain=end-Date.now();
    if(remain<=0){clearInterval(t._countTimer);if(count)count.textContent='邮件发送中…';if(bar)bar.style.width='0%';if(b)b.disabled=true;
      clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove('on'),900);return}
    if(count)count.textContent='邮件将在 '+Math.ceil(remain/1000)+' 秒后发送';
    if(bar)bar.style.width=Math.max(0,Math.min(100,remain/total*100))+'%'};
  render();t._countTimer=setInterval(render,100);
  if(b)b.onclick=async()=>{clearToastTimers(t);b.disabled=true;t.classList.remove('on');await fn()}}
async function extra(path,opts={}){
  if(S.session?.dtrosExtras!==true)throw new Error('此功能需要配置扩展服务');
  const r=await fetch(path,{method:opts.method||'GET',
  headers:ah(opts.body?{'Content-Type':'application/json'}:{}),body:opts.body?JSON.stringify(opts.body):undefined});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('请求失败 '+r.status));return j}
function lsGet(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}
function lsSet(k,v){localStorage.setItem(k,JSON.stringify(v))}
function normEmail(e){return String(e||'').trim().toLowerCase()}
function dedupeAccounts(list){const seen=new Set(),out=[];for(const a of (Array.isArray(list)?list:[])){if(!a||!a.email)continue;const email=normEmail(a.email);if(!email||seen.has(email))continue;seen.add(email);out.push({...a,email})}return out.slice(0,8)}
function labelSlug(n){return n.trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g,'-').replace(/^-|-$/g,'')||'label'}
function loadLocalFeatures(){S.labels=lsGet('dtros-labels-'+S.email,[]);if(!Array.isArray(S.labels))S.labels=[];S.labels=S.labels.filter(l=>l&&typeof l==='object'&&l.slug&&l.name);
  S.templates=lsGet('dtros-templates-'+S.email,[]);if(!Array.isArray(S.templates))S.templates=[];
  S.accounts=[];S.deviceId=localStorage.getItem('dtros-device-id');
  if(!S.deviceId){S.deviceId='dev-'+Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('dtros-device-id',S.deviceId)}}
async function loadIdentities(){try{const [idn]=await jmap([['Identity/get',{accountId:S.accountId},'0']]);
  S.identities=idn.list||[];S.identity=S.identities.find(i=>normEmail(i.email)===S.email)||S.identities[0];
  if(!S.fromEmail)S.fromEmail=S.email;}catch(e){S.identities=[]}}
function curIdentity(){return S.identities.find(i=>i.email===(S.fromEmail||S.email))||S.identity}
function renderViews(){const el=$('#view-list');if(!el)return;
  el.innerHTML=`<button class="folder ${S.view==='star'?'on':''}" data-view="star"><span class="folder-l">${ic('star')}<span>星标邮件</span></span></button>
  <button class="folder ${S.view==='scheduled'?'on':''}" data-view="scheduled"><span class="folder-l">${ic('clock')}<span>定时发送</span></span></button>
  <button class="folder ${S.view==='snoozed'?'on':''}" data-view="snoozed"><span class="folder-l">${ic('snooze')}<span>稍后处理</span></span></button>
  <div class="side-h">标签 <button id="label-new" title="新建标签">＋</button></div>`+
  S.labels.map(l=>`<button class="folder ${S.view==='label:'+l.slug?'on':''}" data-view="label:${esc(l.slug)}"><span class="label-dot" style="background:${esc(l.color)}"></span>${esc(l.name)}</button>`).join('');
  $$('#view-list [data-view]').forEach(b=>b.onclick=()=>{S.view=b.dataset.view;S.query='';$('#q').value='';S.checked.clear();
    closeReading();window.__closeDrawer&&window.__closeDrawer();renderFolders();renderViews();
    if(S.view==='scheduled')loadScheduled();else if(S.view==='snoozed')loadSnoozed();else loadMails(true)});
  const nb=$('#label-new');if(nb)nb.onclick=()=>{const name=prompt('标签名称');if(!name||!name.trim())return;
    const slug=labelSlug(name);if(S.labels.some(l=>l.slug===slug)){toast('标签已存在');return}
    S.labels.push({name:name.trim(),slug,color:COLORS[S.labels.length%COLORS.length]});
    lsSet('dtros-labels-'+S.email,S.labels);renderViews();toast('标签已创建，在邮件里点「标签」打上')}}
async function loadScheduled(){$('#list-title').textContent='定时发送';$('#mails').innerHTML=skeletonList();
  try{const [q]=await jmap([['EmailSubmission/query',{accountId:S.accountId,limit:100,
      sort:[{property:'sendAt',isAscending:true}]},'0']]);
    let subs=[];
    if((q.ids||[]).length){const [g]=await jmap([['EmailSubmission/get',{accountId:S.accountId,ids:q.ids,
      properties:['id','emailId','sendAt','undoStatus']},'0']]);subs=(g.list||[]).filter(s=>s.undoStatus==='pending')}
    S.mails=[];S.total=subs.length;S.totalKnown=true;S.hasMore=false;
    if(!subs.length){$('#list-count').textContent='';$('#more').hidden=true;
      $('#mails').innerHTML=emptyState('clock','没有待发送的定时邮件','写邮件时选择发送时间，即可定时发送');return}
    const [g]=await jmap([['Email/get',{accountId:S.accountId,ids:subs.map(s=>s.emailId),
      properties:['id','subject','to','preview']},'0']]);
    const byId={};(g.list||[]).forEach(m=>byId[m.id]=m);
    $('#list-count').textContent='共 '+subs.length+' 封';$('#more').hidden=true;
    $('#mails').innerHTML=subs.map(s=>{const m=byId[s.emailId]||{};
      return `<div class="mail"><span class="body"><span class="r1"><span class="from sched-from">${ic('clock')} ${esc(fmtFull(s.sendAt))}</span></span>
      <div class="subj">${esc(m.subject||'(无主题)')}</div><div class="snip">收件人：${esc(addrText(m.to))}</div>
      <button class="mini-btn" data-cancel-sub="${s.id}" data-email="${s.emailId}">取消发送（转草稿）</button></span></div>`}).join('');
    $$('#mails [data-cancel-sub]').forEach(b=>b.onclick=()=>cancelSubmission(b.dataset.cancelSub,b.dataset.email,true));
  }catch(e){$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}}
async function cancelSubmission(subId,emailId,refresh){
  const [r]=await jmap([['EmailSubmission/set',{accountId:S.accountId,update:{[subId]:{'undoStatus':'canceled'}}},'0']]);
  if(r.notUpdated&&r.notUpdated[subId])throw new Error('已发送，无法撤销');
  const drafts=S.byRole.drafts,sent=S.byRole.sent,patch={'keywords/$draft':true,'keywords/$sent':null};
  if(drafts)patch['mailboxIds/'+drafts.id]=true;if(sent)patch['mailboxIds/'+sent.id]=null;
  await jmap([['Email/set',{accountId:S.accountId,update:{[emailId]:patch}},'0']]).catch(()=>{});
  toast('已取消发送，邮件回到草稿');loadMailboxes();
  if(refresh&&S.view==='scheduled')loadScheduled();}
async function toggleStar(m){const on=!(m.keywords&&m.keywords.$flagged);
  await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{'keywords/$flagged':on?true:null}}},'0']]);
  m.keywords=m.keywords||{};on?m.keywords.$flagged=true:delete m.keywords.$flagged;
  const s=S.mails.find(x=>x.id===m.id);if(s)s.keywords={...m.keywords};
  if(S.view==='star'&&!on)S.mails=S.mails.filter(x=>x.id!==m.id);
  renderList();const b=$('#a-star');if(b&&S.sel?.id===m.id){b.innerHTML=starIc(on);b.title=on?'取消星标':'加星标';b.setAttribute('aria-label',b.title)}}
async function applyLabel(m,slug){if(!slug)return;const kw='label-'+slug;
  const on=!(m.keywords&&m.keywords[kw]);
  await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{['keywords/'+kw]:on?true:null}}},'0']]);
  m.keywords=m.keywords||{};on?m.keywords[kw]=true:delete m.keywords[kw];
  const s=S.mails.find(x=>x.id===m.id);if(s)s.keywords={...m.keywords};
  renderList();toast(on?'已打标签':'已移除标签');}
function labelChips(m){return S.labels.filter(l=>m.keywords&&m.keywords['label-'+l.slug])
  .map(l=>`<span class="label-chip" style="background:${esc(l.color)}">${esc(l.name)}</span>`).join('')}
/* accounts */
// Photo bytes are fixed-size RGB. Neither original files nor remote image URLs are used.
const profileImages=new Map(),pendingImages=new Set();
let photoBatch,profileReady,profileValue;
function profileCall(action,params={}){
  return extra('/extra/profile/avatar',{method:'POST',body:{action,...params}});
}
function profileURL(rgb,side){
  if(!rgb||rgb.length!==side*side*4)return '';
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=side;
  const pixels=ctx.createImageData(side,side),bytes=atob(rgb);
  for(let j=0,k=0;j<bytes.length;){
    for(let n=0;n<3;n++)pixels.data[k++]=bytes.charCodeAt(j++);
    pixels.data[k++]=255;
  }
  ctx.putImageData(pixels,0,0);return canvas.toDataURL();
}
function showPhoto(el,url){
  if(!el)return;
  if(url){
    const picture=new Image();picture.alt='';picture.src=url;picture.className='profile-image';
    el.replaceChildren(picture);
  }else if(el.dataset.initial)el.textContent=el.dataset.initial;
}
async function fetchProfileBatch(){
  const emails=Array.from(pendingImages).slice(0,16);
  emails.forEach(email=>pendingImages.delete(email));
  try{
    const {photos}=await profileCall('lookup',{emails});
    for(const email of emails)profileImages.set(email,profileURL(photos[email],48));
    document.querySelectorAll('[data-photo-mail]').forEach(el=>{
      const key=el.dataset.photoMail;
      if(emails.includes(key)&&profileImages.get(key))showPhoto(el,profileImages.get(key));
    });
  }catch{emails.forEach(email=>profileImages.delete(email))}
  photoBatch=pendingImages.size?setTimeout(fetchProfileBatch,100):null;
}
function contactPhoto(el,mail){
  if(!el)return;
  const email=normEmail(mail);
  if(!email||!email.endsWith('@'+S.email.split('@')[1]))return;
  el.dataset.photoMail=email;
  if(email===S.email){
    el.dataset.initial=el.textContent||email[0].toUpperCase();
    if(profileValue?.url)showPhoto(el,profileValue.url);
  }else if(profileImages.has(email)){
    if(profileImages.get(email))showPhoto(el,profileImages.get(email));
  }else{
    pendingImages.add(email);profileImages.set(email,'');
    if(!photoBatch)photoBatch=setTimeout(fetchProfileBatch,70);
  }
}
function displayProfile(data){
  profileValue={...data,url:profileURL(data.rgb,144)};
  const button=$('#avatar-btn');
  button.dataset.initial=S.email[0].toUpperCase();
  button.setAttribute('aria-label',S.email+'，账号与头像');
  showPhoto(button,profileValue.url);
  document.querySelectorAll('[data-photo-mail]').forEach(el=>{
    if(el.dataset.photoMail===S.email)showPhoto(el,profileValue.url);
  });
}
function loadProfile(){
  profileReady=profileCall('get').then(displayProfile).catch(()=>{profileReady=null});
  return profileReady;
}
async function editProfilePhoto(){
  $('#account-menu').hidden=true;
  const dlg=$('#profile-editor');
  if(dlg.open)return;
  dlg.showModal();
  const preview=$('#photo-preview'),pick=$('#photo-pick'),file=$('#photo-file'),remove=$('#photo-remove');
  const share=$('#photo-share'),save=$('#photo-save'),zoom=$('#photo-zoom'),msg=$('#photo-note');
  let bitmap,working=false,sequence=0;
  const unlock=()=>{
    pick.disabled=false;remove.hidden=!profileValue.rgb;
    save.disabled=!(bitmap||profileValue.rgb);share.disabled=save.disabled;
  };
  function draw(){
    const side=144;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#fff';ctx.fillRect(0,0,side,side);
    ctx.imageSmoothingQuality='high';
    const w=bitmap.width,h=bitmap.height,s=Math.min(w,h)/Number(zoom.value);
    ctx.drawImage(bitmap,(w-s)/2,(h-s)/2,s,s,0,0,side,side);
    preview.replaceChildren(canvas);return ctx;
  }
  async function apply(action){
    if(working)return;
    if(action==='remove'&&!confirm('移除当前账号的头像？'))return;
    working=true;save.disabled=remove.disabled=pick.disabled=share.disabled=zoom.disabled=true;
    $('#photo-cancel').disabled=true;
    try{
      let rgb=profileValue.rgb;
      if(action==='remove')rgb='';
      else if(bitmap){
        const pixels=draw().getImageData(0,0,144,144).data;
        let bytes='';
        for(let i=0;i<pixels.length;i+=4)bytes+=String.fromCharCode(pixels[i],pixels[i+1],pixels[i+2]);
        rgb=btoa(bytes);
      }
      const shared=!!rgb&&share.checked;
      const result=await profileCall(action,action==='remove'?{}:{rgb,shared});
      if(!result.ok)throw new Error('服务器未确认更改');
      displayProfile({rgb,shared});dlg.close();toast(rgb?'头像已保存':'头像已移除');
    }catch(e){msg.textContent='保存失败，请重试。'+e.message}
    finally{working=false;remove.disabled=zoom.disabled=$('#photo-cancel').disabled=false;unlock()}
  }
  dlg.oncancel=e=>{if(working)e.preventDefault()};
  dlg.onclose=()=>{sequence++;bitmap?.close();bitmap=null;file.value='';preview.replaceChildren()};
  $('#photo-cancel').onclick=()=>dlg.close();
  save.onclick=()=>apply('save');remove.onclick=()=>apply('remove');
  zoom.oninput=()=>{if(bitmap)draw()};
  pick.onclick=()=>file.click();
  file.onchange=async()=>{
    const image=file.files[0];file.value='';if(!image)return;
    if(!['image/png','image/jpeg','image/webp'].includes(image.type)||image.size>8*1024*1024){
      msg.textContent='请选择不超过 8 MB 的 JPG、PNG 或 WebP 图片';return;
    }
    const id=++sequence;
    save.disabled=remove.disabled=pick.disabled=true;
    try{
      const next=await createImageBitmap(image);
      if(!dlg.open||sequence!==id){next.close();return}
      bitmap?.close();bitmap=next;zoom.value='1';zoom.hidden=false;draw();
      msg.textContent='拖动滑块调整大小，保存后同步到其他设备。';
    }catch{msg.textContent='无法读取这张图片，请重新选择。'}
    finally{if(id===sequence){remove.disabled=false;unlock()}}
  };
  preview.textContent=S.email[0].toUpperCase();msg.textContent='正在读取头像…';
  pick.disabled=save.disabled=share.disabled=true;share.checked=false;remove.hidden=zoom.hidden=true;
  await (profileReady||loadProfile());
  if(!dlg.open)return;
  if(!profileValue){msg.textContent='读取失败，请关闭后重试。';return}
  showPhoto(preview,profileValue.url);share.checked=profileValue.shared;
  msg.textContent='支持 JPG、PNG、WebP，最大 8 MB。图片将居中裁剪。';
  unlock();
}

function renderAccountMenu(){
  const el=$('#account-menu');if(!el)return;
  el.innerHTML='<div class="am-head"><b>'+esc(S.email)+'</b><small>当前账号</small></div><button id="am-photo">更换个人头像</button>';
  $('#am-photo').onclick=editProfilePhoto;
}
/* templates */
function renderTemplateOptions(){const sel=$('#c-template');if(!sel)return;
  sel.innerHTML='<option value="">插入模板…</option>'+S.templates.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join('')}
function renderTemplatesSettings(){const el=$('#template-list');if(!el)return;
  el.innerHTML=S.templates.length?S.templates.map((t,i)=>`<div class="contact-row"><span class="grow"><b>${esc(t.name)}</b><small>${esc(t.subj||'')}</small></span><button data-tpl-del="${i}">删除</button></div>`).join(''):'暂无模板，在写信窗口点「存为模板」';
  $$('#template-list [data-tpl-del]').forEach(b=>b.onclick=()=>{S.templates.splice(+b.dataset.tplDel,1);
    lsSet('dtros-templates-'+S.email,S.templates);renderTemplatesSettings();renderTemplateOptions()})}
/* cloud file link */
async function cloudUpload(file){toast('上传云链接文件…');
  const r=await fetch('/extra/files/upload?name='+encodeURIComponent(file.name)+'&days=30',
    {method:'POST',headers:ah({'Content-Type':file.type||'application/octet-stream'}),body:file});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'上传失败 '+r.status);
  const exp=new Date(j.expires*1000).toLocaleDateString('zh-CN');
  const html=`<p>大附件下载：<a href="${esc(j.url)}">${esc(j.name)}</a>（${fmtSize(j.size)}，链接有效期至 ${exp}）</p>`;
  $('#c-body').innerHTML+=html;scheduleDraft();toast('云链接已插入正文（30 天有效）');return j}
async function renderFileLinks(){const el=$('#file-list');if(!el)return;
  try{const j=await extra('/extra/files');
    el.innerHTML=j.files.length?j.files.map(f=>`<div class="contact-row"><span class="grow"><b>${esc(f.name)}</b><small>${fmtSize(f.size)} · 到期 ${new Date(f.expires*1000).toLocaleDateString('zh-CN')}</small></span><button data-file-copy="${esc(f.token)}/${encodeURIComponent(f.name)}">复制链接</button><button data-file-del="${esc(f.token)}">删除</button></div>`).join(''):'暂无云链接文件';
    $$('#file-list [data-file-copy]').forEach(b=>b.onclick=()=>{navigator.clipboard?.writeText(location.origin+'/f/'+b.dataset.fileCopy);toast('链接已复制')});
    $$('#file-list [data-file-del]').forEach(b=>b.onclick=async()=>{await extra('/extra/files/delete',{method:'POST',body:{token:b.dataset.fileDel}});renderFileLinks()});
  }catch(e){el.textContent='加载失败：'+e.message}}
/* translate + AI */
const TR_LANG={en:'英语',de:'德语',fr:'法语',es:'西班牙语',pt:'葡萄牙语',it:'意大利语',nl:'荷兰语',ja:'日语',ko:'韩语',ru:'俄语',uk:'乌克兰语',ar:'阿拉伯语',fa:'波斯语',ur:'乌尔都语',he:'希伯来语',hi:'印地语',th:'泰语',vi:'越南语',id:'印度尼西亚语',tr:'土耳其语',pl:'波兰语',sv:'瑞典语',da:'丹麦语',no:'挪威语',fi:'芬兰语',cs:'捷克语',zh:'中文'};
// Keep the sanitized template inert. Only its sandboxed copy is displayed.
const trMemos=new WeakMap();
function trLooksHTML(raw){
  return /<!doctype\s+html|<(?:html|head|body|style|meta|table|tbody|div|p|br|span|td|ul|li|a|img|blockquote|h[1-6])(?:\s|\/?>)/i.test(raw);
}
function trHref(raw){
  try{const u=new URL(raw);return /^(https?:|mailto:)$/.test(u.protocol)?u.href:null}catch{return null}
}
function trClean(s){return String(s||'').replace(/[\u200b\u00ad\ufeff]/g,'').replace(/\s+/g,' ').trim()}
function trPlan(m){
  let plan=trMemos.get(m);
  if(plan&&plan.owner===S.email)return plan;
  const plain=bodyText(m)||'',html=bodyHtml(m)||'';
  const raw=html||plain;
  let doc,forwarded=[];
  const lines=[];
  let budget=12000,shortened=false;
  function add(text,marks=[],kind='p',runs){
    text=trClean(text);
    if(!text)return;
    if(text.length>budget){
      shortened=true;
      if(runs&&lines.length){budget=0;return}
      text=text.slice(0,budget).replace(/[\ud800-\udbff]$/,'');
      if(runs)runs=null;
    }
    if(!text)return;
    budget-=text.length;
    lines.push({text,marks,kind,runs});
  }
  function fromHtml(value){
    doc=sanitizeHtml(value,false,true);
    doc.querySelectorAll('source,track,video,audio,svg,math,noscript,template,textarea,xmp,plaintext').forEach(el=>el.remove());
    doc.querySelectorAll('a').forEach(a=>{
      const url=trHref(a.getAttribute('href'));
      if(url)a.setAttribute('href',url);else a.removeAttribute('href');
      a.removeAttribute('ping');a.removeAttribute('download');
    });
    doc.querySelectorAll('.gmail_attr,.gmail_quote > .gmail_attr').forEach(node=>{
      if(!/(?:-{3,}\s*(?:Forwarded message|转发邮件|转发的邮件|转发消息|轉寄郵件|转发的信息)|^From:\s)/i.test(trClean(node.textContent)))return;
      if(node.querySelector('table,p,section')||node.textContent.length>1800)return;
      node.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
      forwarded.push(node.textContent.trim());
      while(node.nextSibling&&(node.nextSibling.nodeName==='BR'||(node.nextSibling.nodeType===3&&!node.nextSibling.data.trim())))node.nextSibling.remove();
      node.remove();
    });
    const index=new Map(),walker=doc.createTreeWalker(doc.body,4);
    while(walker.nextNode())index.set(walker.currentNode,index.size);
    const block=/^(P|DIV|H[1-6]|TR|TD|TH|TABLE|UL|OL|LI|MAIN|SECTION|ARTICLE|HEADER|FOOTER|BLOCKQUOTE|ADDRESS|HR|BR|PRE|DL|DT|DD|CENTER)$/;
    const skip=/^(HEAD|SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OBJECT|SVG|MATH|TITLE|META|LINK|IFRAME|FORM|INPUT|BUTTON|SELECT|TEXTAREA|CANVAS|VIDEO|AUDIO|IMG)$/;
    let buf='',marks=[],kind='p',runs=[];
    function flush(){add(buf,marks,kind,runs);buf='';marks=[];runs=[]}
    function visit(n,depth){
      if(!budget){shortened=true;return}
      if(n.nodeType===3){
        buf+=n.data;
        const text=trClean(n.data);
        if(text)runs.push({id:index.get(n),text});
        return;
      }
      if(n.nodeType!==1||depth>100)return;
      const tag=n.tagName.toUpperCase(),style=n.style;
      if(skip.test(tag)||n.hidden||n.getAttribute('aria-hidden')==='true'||style?.display==='none'||n.getAttribute('translate')==='no'||
         style?.visibility==='hidden'||style?.opacity==='0'||style?.fontSize==='0px'||
         (style?.maxHeight==='0px'&&style?.overflow==='hidden')||/\bpreheader\b/i.test(n.getAttribute('class')||''))return;
      const prev=kind;
      if(block.test(tag)){
        flush();
        if(/^H[1-6]$/.test(tag)||tag==='TH')kind='h3';
        else if(tag==='LI')kind='li';
        else if(tag==='BLOCKQUOTE')kind='blockquote';
      }
      const start=buf.length;
      for(const child of n.childNodes)visit(child,depth+1);
      if(/^(A|B|STRONG|EM|I|CODE)$/.test(tag)){
        const label=trClean(buf.slice(start)),href=tag==='A'?trHref(n.getAttribute('href')):null;
        if(label&&(tag!=='A'||href))marks.push({label,href,strong:tag==='B'||tag==='STRONG',code:tag==='CODE'});
      }
      if(block.test(tag)){flush();kind=prev}
    }
    for(const child of doc.body.childNodes)visit(child,0);
    flush();
    if(!lines.length||lines.some(line=>!line.runs?.length))doc=null;
  }
  if(html||trLooksHTML(raw))fromHtml(raw);
  if(!lines.length&&plain&&!trLooksHTML(plain)){
    for(const row of plain.split(/\r?\n/)){
      if(!budget){shortened=true;break}
      const marks=[];
      for(const match of row.matchAll(/https?:\/\/[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/ig)){
        const label=match[0].replace(/[.,;!?，。]+$/,'');
        marks.push({label,href:trHref(/^https?:/i.test(label)?label:'mailto:'+label)});
      }
      add(row,marks,row.startsWith('>')?'blockquote':'p');
    }
  }
  plan={lines,doc,forwarded,shortened,results:new Map(),owner:S.email};
  trMemos.set(m,plan);return plan;
}
function mailPlainText(m){return trPlan(m).lines.map(r=>r.text).join('\n\n')}


function detectLangHeuristic(raw){
  const text=String(raw||'').replace(/https?:\/\/\S+|www\.\S+|[\w.+-]+@[\w-]+\.[\w.-]+/g,' ').slice(0,6000);
  const count=re=>(text.match(re)||[]).length;
  const han=count(/[\u4e00-\u9fff]/g),kana=count(/[\u3040-\u30ff]/g),hangul=count(/[\uac00-\ud7a3]/g);
  const cyr=count(/[\u0400-\u04ff]/g),arab=count(/[\u0600-\u06ff]/g),heb=count(/[\u0590-\u05ff]/g);
  const deva=count(/[\u0900-\u097f]/g),thai=count(/[\u0e00-\u0e7f]/g),latin=count(/[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]/g);
  if(kana>=8)return'ja';if(hangul>=8)return'ko';
  if(cyr>=15)return/[іїєґІЇЄҐ]/.test(text)?'uk':'ru';
  if(arab>=15)return/[ٹڈڑے]/.test(text)?'ur':/[پچگژ]/.test(text)?'fa':'ar';
  if(heb>=15)return'he';if(deva>=15)return'hi';if(thai>=15)return'th';
  if(han>=10&&han/(han+latin+1)>0.12)return'zh';
  if(latin<25)return han?'zh':null;
  const words=' '+text.toLowerCase().replace(/[^a-zà-öø-ÿā-ž\s]/g,' ')+' ';
  const STOP={
    en:' the and you your this that with for are have from will please thank thanks hello dear account update security ',
    de:' der die das und ist für mit nicht ihre ihrem diese von den bei einer einem bitte danke konto ',
    fr:' le la les des est pour avec vous votre merci bonjour compte cette dans une aux sur par ',
    es:' el la los las una para con su gracias hola cuenta este esta por del que los ',
    pt:' o a os as uma para com seu sua obrigado conta este esta por do da que ',
    it:' il lo la gli le una per con grazie buongiorno account questo questa di che del ',
    nl:' de het een van voor met uw dank account deze dit aan bij niet ',
    id:' yang dan untuk dengan anda terima kasih akun ini dari pada tidak ',
    tr:' bir ve için ile teşekkür hesap bu da de ne çok ',
    pl:' i w z na do nie jest dziękuję konto ten ta proszę ',
    sv:' och det att för med tack konto denna detta inte ',
    da:' og det at for med tak konto denne dette ikke ',
    no:' og det at for med takk konto denne dette ikke ',
    fi:' ja on että kiitos tili tämä ei kanssa ',
    cs:' a je pro s děkuji účet tento tato ne ',
    vi:' và của bạn cảm ơn tài khoản này không cho '};
  let best=null,bestScore=0;
  for(const[code,list]of Object.entries(STOP)){
    let score=0;for(const w of list.trim().split(/\s+/))if(words.includes(' '+w+' '))score++;
    if(score>bestScore){bestScore=score;best=code}}
  if(bestScore>=2)return best;
  if(/[àâçéèêëîïôûùüÿæœ]/i.test(text))return'fr';
  if(/[ñ¡¿]/i.test(text))return'es';
  if(/[ãõ]/i.test(text))return'pt';
  if(/[äöüß]/i.test(text))return'de';
  if(/[åøæ]/i.test(text))return'da';
  return'en'}
let trDetector,trCurrent;
const trEngines=new Map();
function trLive(job){return trCurrent===job&&S.sel?.id===job.m.id&&job.bar===$('#translate-bar')&&job.owner===S.email}
function detectMailLang(m){
  const plan=trPlan(m);
  if(!plan.language)plan.language=(async()=>{
    const sample=((m.subject||'')+'\n'+mailPlainText(m)).slice(0,4000);
    const guess=detectLangHeuristic(sample);
    if(!window.LanguageDetector||sample.trim().length<15)return guess;
    try{
      trDetector??=window.LanguageDetector.create();
      const detection=Promise.resolve(trDetector).then(det=>det.detect(sample));
      const res=await Promise.race([detection,new Promise(resolve=>setTimeout(()=>resolve(null),350))]);
      const code=res?.[0]?.detectedLanguage?.split('-')[0];
      if(res?.[0]?.confidence>=.5&&Object.hasOwn(TR_LANG,code))return code;
    }catch{trDetector=null}
    return guess;
  })();
  return plan.language;
}
function trPieces(text,max){
  const out=[];
  let s='',bytes=0;
  for(const c of text){
    const n=c.codePointAt(0),size=n<128?1:n<2048?2:n<65536?3:4;
    if(bytes+size>max&&s){
      const split=Math.max(s.lastIndexOf(' '),s.lastIndexOf('。'),s.lastIndexOf('！'),s.lastIndexOf('？'))+1;
      if(split>s.length*.55){
        out.push(s.slice(0,split));s=s.slice(split);bytes=new TextEncoder().encode(s).length;
      }else{out.push(s);s='';bytes=0}
    }
    s+=c;bytes+=size;
  }
  if(s)out.push(s);return out;
}
async function trEngine(src){
  if(!window.Translator)throw new Error('local unavailable');
  if(!trEngines.has(src)){
    const spec={sourceLanguage:src,targetLanguage:'zh'};
    const request=(async()=>{
      if(await window.Translator.availability?.(spec)==='unavailable')throw new Error('local unavailable');
      const model=await window.Translator.create(spec);
      return {max:1450,run:input=>model.translate(input),model};
    })();
    trEngines.set(src,request);
    request.catch(()=>trEngines.delete(src));
    if(trEngines.size>3)trEngines.delete(trEngines.keys().next().value);
  }
  return trEngines.get(src);
}
function trParseBatch(value,count){
  if(!value||typeof value!=='string')return null;
  if(count===1)return trClean(value)?[trClean(value)]:null;
  // Several engines flatten list items and localize their numbering.
  const rows=value.trim().replace(/[０-９]/g,n=>n.normalize('NFKC'))
    .split(/\s+(?=\d{1,2}[.。．、:：)）](?!\d))/);
  if(rows.length!==count)return null;
  const result=[];
  for(const [i,row] of rows.entries()){
    const match=row.match(/^\s*(\d+)[.。．、:：)）]\s*([\s\S]+)$/);
    if(!match||+match[1]!==i+1||!trClean(match[2]))return null;
    result.push(trClean(match[2]));
  }
  return result;
}
async function trTranslateRows(rows,engine,progress,live){
  const encoder=new TextEncoder(),keys=new Map(),units=[],batches=[];
  let batch=[],size=0;
  const parts=rows.map(text=>trPieces(text,engine.max-12).map(piece=>{
    const s=piece.trim();
    if(!s||!/\p{L}/u.test(s)||/^(?:https?:\/\/\S+|[^\s@]+@[^\s@]+)$/i.test(s))return {value:piece};
    if(!keys.has(s)){
      const item={text:s};keys.set(s,item);units.push(item);
      const len=encoder.encode(s).length+6;
      if(batch.length&&(size+len>engine.max||batch.length>=16)){batches.push(batch);batch=[];size=0}
      batch.push(item);size+=len;
    }
    return keys.get(s);
  }));
  if(batch.length)batches.push(batch);
  let done=0,cursor=0;
  async function request(items){
    if(!live())throw new Error('cancelled');
    const text=items.length===1?items[0].text:items.map((u,i)=>(i+1)+'. '+u.text).join('\n');
    const value=await engine.run(text);
    if(!live())throw new Error('cancelled');
    const result=trParseBatch(value,items.length);
    if(!result){
      if(items.length===1||!value)throw new Error('翻译服务无结果');
      // Coalesced lines cannot safely be aligned. Translate each unit on its own.
      for(let i=0;i<items.length;i+=2)await Promise.all(items.slice(i,i+2).map(u=>request([u])));
      return;
    }
    items.forEach((u,i)=>u.value=result[i]);done+=items.length;
    progress(done,units.length);
  }
  async function worker(){
    while(cursor<batches.length)await request(batches[cursor++]);
  }
  await Promise.all([worker(),worker()]);
  return parts.map(row=>row.map(u=>u.value).join(' ').trim());
}
function trPrepare(line){
  const fixed=[];
  if(/【\d+】/.test(line.text))return {text:line.text,fixed};
  const text=line.text.replace(/https?:\/\/[^\s<>"，。]+|(?:[\w.+-]+@)?(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}\b/gi,raw=>{
    const token=raw.replace(/[.,!?;)]+$/,'');
    fixed.push(token);return '【'+fixed.length+'】'+raw.slice(token.length);
  });
  return {text,fixed};
}
function trRestore(value,prepared){
  if(!prepared.fixed.length)return value;
  const found=new Set();
  const out=value.replace(/[【［\[]\s*([0-9０-９]+)\s*[】］\]]/g,(token,n)=>{
    const i=Number(n.normalize('NFKC'))-1;
    if(i<0||i>=prepared.fixed.length||found.has(i))return token;
    found.add(i);return prepared.fixed[i];
  });
  return found.size===prepared.fixed.length&&!/【\s*\d+\s*】/.test(out)?out:null;
}
async function trConvert(m,plan,engine,progress,live){
  let prefix='';
  const subject=trClean(m.subject).replace(/^(?:(?:fwd?|re):\s*)+/i,s=>{
    prefix=/fw/i.test(s)?'转发：':'回复：';return '';
  }).replace(/^heads up(?:\s*[!,:：—–-]+\s*|\s+|$)/i,()=>{
    prefix=prefix?prefix.slice(0,-1)+' · 提醒：':'提醒：';return '';
  });
  const rows=[{text:subject},...plan.lines],prepared=rows.map(trPrepare);
  const results=await trTranslateRows(prepared.map(x=>x.text),engine,progress,live);
  const restored=results.map((v,i)=>trRestore(v,prepared[i]));
  const retry=restored.flatMap((v,i)=>v===null?[i]:[]);
  if(retry.length){
    const parts=retry.map(i=>prepared[i].text.split(/(【\d+】)/));
    const missing=parts.flatMap(p=>p.filter((_,i)=>i%2===0));
    const fixed=await trTranslateRows(missing,engine,()=>{},live);
    let next=0;
    retry.forEach((index,k)=>{
      restored[index]=parts[k].map((s,i)=>i%2?prepared[index].fixed[(i-1)/2]:fixed[next++]).join(' ').trim();
    });
  }
  const result={subject:prefix+restored[0],rows:restored.slice(1),remote:!!engine.remote};
  if(plan.doc){
    const unmatched=[];
    result.layout=plan.lines.map((line,i)=>{
      const runs=line.runs.map(r=>r.text);
      const aligned=trAlign(runs,result.rows[i]);
      if(aligned)return aligned;
      unmatched.push(i);
      return [];
    });
    if(unmatched.length){
      // Only split inline runs if their positions cannot be recovered from the full sentence.
      const lines=unmatched.flatMap(i=>plan.lines[i].runs);
      const pieces=await trConvert({subject:''},{lines},engine,()=>{},live);
      let offset=0;
      for(const i of unmatched){
        const n=plan.lines[i].runs.length;
        result.layout[i]=pieces.rows.slice(offset,offset+n);
        offset+=n;
      }
    }
  }
  return result;
}


function trPrefs(key){const v=lsGet(key,[]);return Array.isArray(v)?v:[]}
function trSetPref(key,code,on){
  const set=new Set(trPrefs(key));if(on)set.add(code);else set.delete(code);lsSet(key,[...set])}
// Keep a whole sentence together when its inline anchors can be located unambiguously.
function trAlign(parts,translated){
  if(parts.length===1)return [translated];
  const out=[],total=parts.length;
  let cursor=0;
  for(let i=0;i<total;i++){
    if(i===total-1){
      const end=translated.slice(cursor);
      if(!end.trim())return null;
      out.push(end);break;
    }
    const matchAt=(part,from)=>{
      const labels=[part];
      if(/^here$/i.test(part))labels.push('此处','这里');
      for(const label of labels){
        const at=translated.indexOf(label,from);
        if(at>=0&&translated.indexOf(label,at+label.length)===-1)return {at,label};
      }
    };
    const match=matchAt(parts[i],cursor);
    if(match&&match.at===cursor){
      out.push(match.label);cursor+=match.label.length;continue;
    }
    const next=matchAt(parts[i+1],cursor);
    if(!next||next.at===cursor)return null;
    out.push(translated.slice(cursor,next.at),next.label);
    cursor=next.at+next.label.length;
    i++;
  }
  if(out.join('')!==translated||out.length!==parts.length)return null;
  return out;
}
function trLayout(job,plan){
  const {doc,lines}=plan,result=job.result,body=doc.body.cloneNode(true);
  const walker=doc.createTreeWalker(body,4),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  lines.forEach((line,i)=>{
    const translated=result.layout[i];
    line.runs.forEach((run,j)=>{
      const node=nodes[run.id],data=node.data;
      const left=j>0&&/[\u3400-\u9fff]$/u.test(translated[j-1].trim())&&/^[\u3400-\u9fff，。]/u.test(translated[j].trim());
      const right=j+1<translated.length&&/[\u3400-\u9fff]$/u.test(translated[j].trim())&&/^[\u3400-\u9fff，。]/u.test(translated[j+1].trim());
      node.data=(left?'':data.match(/^\s*/)[0])+translated[j].trim()+(right?'':data.match(/\s*$/)[0]);
    });
    if(job.both&&line.text!==result.rows[i]){
      const last=nodes[line.runs.at(-1).id],original=doc.createElement('span');
      original.textContent=line.text;original.lang=job.src;original.dir='auto';
      original.setAttribute('style','display:block;margin:5px 0 9px;font:normal .88em/1.55 system-ui,sans-serif;letter-spacing:normal;opacity:.78;overflow-wrap:anywhere;text-align:start');
      let root=last;
      while(root.parentElement!==body&&/^(A|B|STRONG|U|EM|I|SPAN|SMALL|FONT|CODE|S)$/i.test(root.parentElement.tagName))root=root.parentElement;
      root.after(original);
    }
  });
  const urls=[],images=[];
  // A fixed-width newsletter inside a percent-width table can otherwise force the whole frame wider.
  body.querySelectorAll('table,td,div,center').forEach(el=>{
    const width=el.style.width||el.getAttribute('width')||'';
    if(/^\d+(px)?$/i.test(width)&&parseInt(width)>=300){
      el.style.setProperty('width','min(100%, '+parseInt(width)+'px)','important');
      el.style.setProperty('box-sizing','border-box');
    }
  });
  body.querySelectorAll('img').forEach(el=>{
    const src=el.getAttribute('data-src');
    el.removeAttribute('srcset');
    if(!src)return;
    el.removeAttribute('src');
    const alt=el.getAttribute('data-original-alt')||'';
    el.alt=alt;
    const placeholder=doc.createElement('span');
    if(alt){
      placeholder.textContent=alt;
      placeholder.style.fontSize=el.style.fontSize;
      placeholder.style.fontWeight=el.style.fontWeight||'600';
    }else placeholder.hidden=true;
    el.replaceWith(placeholder);
    if(/^https?:\/\//i.test(src)&&src.length<=2000){
      urls.push(src);images.push({el,placeholder});
    }
  });
  const box=$('#mail-body'),frame=document.createElement('iframe');
  frame.className='tr-mail-frame';frame.title=job.both?'双语邮件':'翻译后的邮件';
  frame.setAttribute('sandbox','allow-popups allow-popups-to-escape-sandbox');
  frame.referrerPolicy='no-referrer';
  const base='body{margin:0;font:15px/1.75 system-ui,"Microsoft YaHei",sans-serif;overflow-wrap:anywhere} img{max-width:100%;height:auto}p{margin:0 0 1em}table{max-width:100%}a{color:#1769d2}'+
    '@media(max-width:650px){html,body,table,td,div,center{min-width:0!important;max-width:100%!important}body{width:auto!important}td{overflow-wrap:anywhere;white-space:normal!important}img{max-width:100%!important}}';
  const styles=[...doc.head.querySelectorAll('style')].map(s=>s.outerHTML).join('');
  const display=allowImages=>{
    const csp="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; img-src data:"+
      (allowImages?' '+location.origin+'/extra/imgproxy':'');
    frame.srcdoc='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="referrer" content="no-referrer"><style>'+base+'</style>'+styles+'</head>'+body.outerHTML+'</html>';
  };
  display(false);box.replaceChildren();
  if(plan.forwarded.length){
    const details=document.createElement('details'),summary=document.createElement('summary'),value=document.createElement('div');
    details.className='tr-forward';summary.textContent='转发信息';
    value.textContent=plan.forwarded.join('\n\n');
    details.append(summary,value);box.append(details);
  }
  box.append(frame);
  if(plan.shortened){
    const note=document.createElement('p');note.className='tr-limit';
    note.textContent='正文较长，后续段落保留原文。';box.append(note);
  }
  if(!S.loadImages||!urls.length)return;
  job.signatures??=extra('/extra/imgproxy/sign',{method:'POST',body:{urls:[...new Set(urls)]}});
  job.signatures.then(({signed})=>{
    if(!trLive(job)||!frame.isConnected||!S.loadImages)return;
    images.forEach(({el,placeholder},i)=>{
      const path=signed?.[urls[i]];
      if(typeof path==='string'&&path.startsWith('/extra/imgproxy?')){
        el.src=location.origin+path;placeholder.replaceWith(el);
      }
    });
    display(true);
    const banner=$('#imgbar');
    banner.replaceChildren();
    const note=document.createElement('span');note.textContent='图片已通过代理请求，追踪像素仍被拦截。';banner.append(note);
  }).catch(()=>{
    if(trLive(job)&&frame.isConnected){job.signatures=null;toast('图片暂时无法加载，请重试')}
  });
}


function trPaintText(el,text,marks){
  const spans=[];
  for(const m of [...marks].sort((a,b)=>Number(!!b.href)-Number(!!a.href))){
    const labels=[m.label];
    if(m.href){
      if(/^(click\s+)?here$/i.test(m.label))labels.push('点击此处','此处','这里','此链接');
      if(/^learn more$/i.test(m.label))labels.push('了解更多','了解详情');
    }
    let placed=false;
    for(const label of labels){
      if(!label)continue;
      let pos=text.indexOf(label);
      while(pos!==-1&&spans.some(s=>s.start<pos+label.length&&s.end>pos))pos=text.indexOf(label,pos+1);
      if(pos!==-1){spans.push({start:pos,end:pos+label.length,m,label});placed=true;break}
    }
    if(!placed&&m.href)spans.push({start:text.length,end:text.length,m,label:m.label,extra:true});
  }
  let p=0;
  for(const item of spans.sort((a,b)=>a.start-b.start)){
    const {m,label,start,end,extra}=item;
    el.append(text.slice(p,start));p=end;
    const node=document.createElement(m.href?'a':m.strong?'strong':m.code?'code':'em');
    if(m.href){node.href=m.href;node.rel='noopener noreferrer';node.target='_blank'}
    if(extra)node.className='tr-link';
    node.textContent=label;el.append(node);
  }
  el.append(text.slice(p));
}
function trShow(job,result){
  if(!trLive(job))return;
  const {m}=job,plan=trPlan(m);
  job.result=result;
  if(plan.doc)trLayout(job,plan);
  else trShowPlain(job,plan,result);
  if(result.subject){
    const h=$('.read-subject h2');if(h)h.textContent=result.subject;
    S.trSubject=result.subject;S.trSubjectId=m.id;updateTitle();
  }
  trBar(job,'done');
}
function trShowPlain(job,plan,result){
  const {src}=job,body=document.createElement('article');
  body.className='tr-reader';body.lang='zh-CN';
  let ul;
  plan.lines.forEach((line,i)=>{
    const row=document.createElement(line.kind);
    if(line.kind==='li'){
      if(!ul){ul=document.createElement('ul');body.append(ul)}
      ul.append(row);
    }else{ul=null;body.append(row)}
    const target=document.createElement('span');trPaintText(target,result.rows[i],line.marks);row.append(target);
    if(result.rows[i]!==line.text){
      const original=document.createElement('span');original.className='tr-parallel';original.lang=src;
      original.dir='auto';original.textContent=line.text;row.append(original);
    }
  });
  if(plan.shortened){
    const note=document.createElement('small');note.textContent='正文较长，已翻译前 12,000 字。可切换原文查看全文。';body.append(note);
  }
  $('#mail-body').replaceChildren(body);
}
document.addEventListener('click',event=>{
  if(!event.target.closest('#translate-bar')&&$('#tr-settings-box:not([hidden])')){
    $('#tr-settings-box').hidden=true;$('#tr-settings').setAttribute('aria-expanded','false');
  }
});
function trBegin(m,src){
  const job={bar:$('#translate-bar'),owner:S.email,m,src};
  trCurrent=job;return job;
}
function trOriginal(job){
  S.trSubject=null;S.trSubjectId=null;
  const h=$('.read-subject h2');if(h)h.textContent=job.m.subject||'(无主题)';
  updateTitle();renderBody(job.m);renderTranslateOffer(job.m,job.src);
}
function trBar(job,state){
  if(!trLive(job))return;
  const {bar,m,src}=job,name=esc(TR_LANG[src]||src),done=state==='done',busy=state==='busy';
  const always=trPrefs('dtros-translate-always').includes(src);
  const remote=job.result?.remote;
  const info='浏览器本地翻译，内容未发送至翻译服务';
  const glyph='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h12M9 3v2m4 0c-1.4 5.6-4.6 9-10 11m2-8c1.2 2.7 3.2 5 6 6.5M12 21l5-12 5 12m-8.6-3.5h7.2"/></svg>';
  const gear='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><circle cx="12" cy="12" r="3.3"/><path d="M10 2h4l.6 2.6 2.3 1.3 2.6-.7 2 3.5-2 1.9v2.8l2 1.9-2 3.5-2.6-.7-2.3 1.3L14 22h-4l-.6-2.6-2.3-1.3-2.6.7-2-3.5 2-1.9v-2.8l-2-1.9 2-3.5 2.6.7 2.3-1.3z"/></svg>';
  bar.innerHTML='<div class="tr-bar '+state+'"><span class="tr-symbol">'+glyph+'</span><div class="tr-main">'+
    '<div class="tr-pair">'+(done?'已翻译：':'')+name+'<span aria-hidden="true">→</span>中文</div>'+
    (busy?'<div class="tr-status" role="status">正在翻译…</div>':
     done?'<div class="tr-source" title="'+info+'">'+'本地翻译'+'可能有误，请核对原文</div>':'')+
    '<div class="tr-actions">'+
    (busy?'<button id="tr-cancel" class="tr-btn">取消</button>':
     done?'<button id="tr-orig" class="tr-btn tr-primary">显示原始邮件内容</button><button class="tr-btn" id="tr-both" aria-pressed="false">双语对照</button>':
     '<button id="tr-go" class="tr-btn tr-primary">'+(state==='error'?'重试':'翻译邮件')+'</button>')+
    '</div></div>'+
    (busy?'':'<button id="tr-settings" title="翻译设置" aria-label="翻译设置" aria-expanded="false" aria-controls="tr-settings-box">'+gear+'</button>')+
    '</div>';
  if(busy){
    $('#tr-cancel').onclick=()=>renderTranslateOffer(m,src);
    return;
  }
  if(done){
    $('#tr-orig').onclick=()=>trOriginal(job);
    $('#tr-both').onclick=e=>{
      job.both=!job.both;
      const plan=trPlan(m);
      if(plan.doc)trLayout(job,plan);
      else $('#mail-body .tr-reader')?.classList.toggle('parallel',job.both);
      e.currentTarget.setAttribute('aria-pressed',String(job.both));
      e.currentTarget.textContent=job.both?'仅显示译文':'双语对照';
    };
  }else $('#tr-go').onclick=()=>translateMail(m,{lang:src});
  const prefs=document.createElement('div');prefs.id='tr-settings-box';prefs.hidden=true;
  prefs.innerHTML='<label><input type="checkbox" id="tr-always-cb" '+(always?'checked':'')+'>始终翻译'+name+'</label>'+
    '<button id="tr-never">不再提示'+name+'</button><button id="tr-clear">重置翻译偏好</button><button id="tr-x">关闭翻译栏</button>'+
    '<small>'+(done?info:'仅使用浏览器内置翻译，需浏览器支持相应语言。')+'</small>';
  bar.firstElementChild.append(prefs);
  $('#tr-settings').onclick=e=>{
    prefs.hidden=!prefs.hidden;e.currentTarget.setAttribute('aria-expanded',String(!prefs.hidden));
  };
  $('#tr-always-cb').onchange=e=>{
    trSetPref('dtros-translate-always',src,e.target.checked);
    if(e.target.checked){
      trSetPref('dtros-translate-never',src,false);
      if(!done)translateMail(m,{lang:src});
    }
  };
  $('#tr-never').onclick=()=>{
    trSetPref('dtros-translate-never',src,true);trSetPref('dtros-translate-always',src,false);
    if(done)trOriginal(job);bar.replaceChildren();toast('不再提示翻译'+name);
  };
  $('#tr-clear').onclick=()=>{
    lsSet('dtros-translate-always',[]);lsSet('dtros-translate-never',[]);
    $('#tr-always-cb').checked=false;toast('翻译偏好已重置');
  };
  $('#tr-x').onclick=()=>{
    if(done)trOriginal(job);
    S.trDismissed??=new Set();S.trDismissed.add(m.id);bar.replaceChildren();
  };
}
function renderTranslateOffer(m,src){trBar(trBegin(m,src),'offer')}
async function translateMail(m,opts={}){
  const job=trBegin(m,opts.lang);
  const src=job.src=opts.lang||await detectMailLang(m);
  if(!trLive(job))return;
  if(!src||src==='zh'){
    if(opts.force)toast(src?'这封邮件已是中文，无需翻译':'未能识别邮件语言');
    job.bar.replaceChildren();return;
  }
  const plan=trPlan(m);
  if(!plan.lines.length){toast('无正文可翻译');return}
  if(plan.results.has(src))return trShow(job,plan.results.get(src));
  trBar(job,'busy');
  const live=()=>trLive(job);
  const status=text=>{if(live())$('#tr-cancel')?.closest('.tr-bar')?.querySelector('.tr-status')?.replaceChildren(text)};
  const progress=(done,total)=>status('正在翻译 '+Math.round(done/total*100)+'%');
  const timer=setTimeout(()=>status('正在准备翻译…'),1100);
  try{
    const engine=await trEngine(src);
    clearTimeout(timer);
    if(!live())return;
    status('本地翻译中…');
    const result=await trConvert(m,plan,engine,progress,live);
    if(!live())return;
    plan.results.set(src,result);trShow(job,result);
  }catch(e){
    if(live()){trBar(job,'error');toast('本地翻译未完成，请检查浏览器的语言模型支持',4000)}
  }finally{clearTimeout(timer)}
}
async function maybeTranslateBanner(m){
  const job=trBegin(m);
  const src=await detectMailLang(m);
  if(!trLive(job)||S.trDismissed?.has(m.id)||!src||src==='zh'||trPrefs('dtros-translate-never').includes(src))return;
  if(trPrefs('dtros-translate-always').includes(src))return translateMail(m,{lang:src});
  renderTranslateOffer(m,src);
}


function showTranslated(t){const box=$('#mail-body');box.innerHTML='<div class="translated"><b>译文</b><pre>'+esc(t)+'</pre></div>'+box.innerHTML}
async function aiAction(mode,text){try{const j=await extra('/extra/ai',{method:'POST',body:{mode,text}});
    return j.result}catch(e){toast(e.message,6000);return null}}
/* import/export */
async function exportEml(m){try{let blobId=m.blobId;
    if(!blobId){const [g]=await jmap([['Email/get',{accountId:S.accountId,ids:[m.id],properties:['blobId']},'0']]);
      blobId=g.list[0].blobId}
    const u=S.session.downloadUrl.replace('{accountId}',encodeURIComponent(S.accountId))
      .replace('{blobId}',encodeURIComponent(blobId)).replace('{name}','mail.eml')
      .replace('{type}',encodeURIComponent('message/rfc822'));
    const r=await fetch(u,{headers:ah()});if(!r.ok)throw new Error('导出失败 '+r.status);
    const blob=await r.blob(),url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=(m.subject||'mail')+'.eml';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);toast('已导出 .eml');
  }catch(e){toast(e.message,5000)}}
async function importEmlFiles(files){let ok=0;
  for(const f of files){try{const up=S.session.uploadUrl.replace('{accountId}',encodeURIComponent(S.accountId));
      const r=await fetch(up,{method:'POST',headers:ah({'Content-Type':'message/rfc822'}),body:f});
      if(!r.ok)throw new Error('上传失败 '+r.status);const j=await r.json();
      const box=S.curBox&&S.curBox.role!=='drafts'?S.curBox:S.byRole.inbox;
      const [res]=await jmap([['Email/import',{accountId:S.accountId,
        emails:{i:{blobId:j.blobId,mailboxIds:{[box.id]:true},keywords:{'$seen':true}}}},'0']]);
      if(res.created?.i)ok++;else throw new Error(res.notCreated?.i?.description||'导入失败');
    }catch(e){toast(f.name+'：'+e.message,5000)}}
  if(ok){toast('已导入 '+ok+' 封邮件');loadMailboxes();loadMails(true)}}
function exportVCard(){const cards=S.contactCards.map(c=>{
    const lines=['BEGIN:VCARD','VERSION:3.0','FN:'+(c.name?.full||''),'EMAIL:'+cardEmail(c)];
    if(cardPhone(c))lines.push('TEL:'+cardPhone(c));
    const note=Object.values(c.notes||{})[0]?.note;if(note)lines.push('NOTE:'+note);
    lines.push('END:VCARD');return lines.join('\r\n')}).join('\r\n');
  const url=URL.createObjectURL(new Blob([cards],{type:'text/vcard'}));
  const a=document.createElement('a');a.href=url;a.download='dtros-contacts.vcf';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);toast('联系人已导出 vCard')}
async function importVCard(file){const text=await file.text();
  const blocks=text.split(/BEGIN:VCARD/i).slice(1);let ok=0;
  if(!S.addressBookId)await loadContactCards();
  for(const b of blocks){const get=k=>{const m=b.match(new RegExp('^'+k+'[^:]*:(.+)$','im'));return m?m[1].trim():''};
    const name=get('FN'),email=get('EMAIL');if(!email)continue;
    const obj={'@type':'Card',version:'1.0',kind:'individual',name:{full:name||email},emails:{e1:{address:email}}};
    if(get('TEL'))obj.phones={p1:{number:get('TEL')}};
    if(S.addressBookId)obj.addressBookIds={[S.addressBookId]:true};
    try{const [r]=await jmap([['ContactCard/set',{accountId:S.accountId,create:{c:obj}},'0']]);
      if(r.created?.c)ok++}catch(e){}}
  toast('已导入 '+ok+' 个联系人');await loadContactCards();renderContacts();loadContacts()}
/* MDN read receipt */
function mdnRequester(m){const h=(m.headers||[]).find(x=>/^disposition-notification-to$/i.test(x.name));
  return h?h.value.trim():''}
async function sendMdn(m){try{const ident=curIdentity();
    const [r]=await jmap([['MDN/send',{accountId:S.accountId,identityId:ident?ident.id:undefined,
      send:{m1:{forEmailId:m.id,subject:'已读：'+(m.subject||''),textBody:'你的邮件已被阅读。',
        disposition:{actionMode:'manual-action',sendingMode:'mdn-sent-manually',type:'displayed'}}},
      onSuccessUpdateEmail:{'#m1':{'keywords/$mdnsent':true}}},'0']]);
    if(r.notSent&&r.notSent.m1)throw new Error(r.notSent.m1.description||'回执发送失败');
    toast('已读回执已发送');const bar=$('#mdn-bar');if(bar)bar.innerHTML='';
  }catch(e){toast('回执发送失败：'+e.message,5000)}}
/* TOTP + devices settings */
async function renderRecoveryEmail(){const el=$('#recovery-box');if(!el)return;
  try{const st=await extra('/extra/recovery/status');
    el.innerHTML=(st.bound?'<p class="hint">已绑定安全邮箱：<b>'+esc(st.recovery_email)+'</b>。忘记密码时重置码只发送到这个邮箱。</p>'
      :'<p class="hint">尚未绑定安全邮箱。绑定后，忘记密码时可通过该邮箱接收重置码。</p>')
      +'<label>'+(st.bound?'更换为新的安全邮箱':'安全邮箱')+'<input id="recovery-email" type="email" autocomplete="email" placeholder="例如：you@example.org" value="'+esc(st.pending_email||'')+'"></label>'
      +'<button class="send" id="recovery-send">发送绑定验证码</button>'
      +'<label>邮箱验证码<input id="recovery-code" inputmode="numeric" autocomplete="one-time-code" placeholder="6 位数字"></label>'
      +'<button class="send" id="recovery-confirm">确认绑定</button>'
      +(st.bound?' <button class="mini-btn" id="recovery-remove">解除绑定</button>':'')
      +'<p class="hint">验证码 10 分钟有效；更换绑定需先验证新邮箱，验证成功前旧邮箱继续有效。</p>';
    $('#recovery-send').onclick=async()=>{const email=$('#recovery-email').value.trim();
      if(!email){toast('请先填写安全邮箱',4000);return}
      try{await extra('/extra/recovery/send',{method:'POST',body:{recovery_email:email}});
        toast('验证码已发送到 '+email);$('#recovery-code').focus()}catch(e){toast(e.message,5000)}};
    $('#recovery-confirm').onclick=async()=>{const email=$('#recovery-email').value.trim(),code=$('#recovery-code').value.trim();
      try{await extra('/extra/recovery/confirm',{method:'POST',body:{recovery_email:email,code}});
        toast('安全邮箱绑定成功');renderRecoveryEmail()}catch(e){toast(e.message,5000)}};
    const rm=$('#recovery-remove');if(rm)rm.onclick=async()=>{
      if(!confirm('解除安全邮箱绑定？解除后将不能通过邮箱重置密码。'))return;
      try{await extra('/extra/recovery/remove',{method:'POST',body:{}});toast('已解除安全邮箱绑定');renderRecoveryEmail()}catch(e){toast(e.message,5000)}};
  }catch(e){el.textContent='安全邮箱加载失败：'+e.message}}
async function renderSecurity(){const el=$('#security-box');if(!el)return;
  try{const st=await extra('/extra/totp/status');
    el.innerHTML=st.enabled
      ?'<p class="hint">两步验证已开启：网页登录需输入动态码。注意 IMAP/SMTP 等客户端不受此限制。</p><label>关闭需输入动态码<input id="totp-off-code" inputmode="numeric" placeholder="6 位动态码"></label><button class="send" id="totp-disable">关闭两步验证</button>'
      :'<p class="hint">开启后网页登录需密码+动态码（验证器 App）。IMAP/SMTP 客户端不受限制。</p><button class="send" id="totp-enroll">开启两步验证</button><div id="totp-enroll-box"></div>';
    const en=$('#totp-enroll');if(en)en.onclick=async()=>{
      const j=await extra('/extra/totp/enroll',{method:'POST',body:{}});
      $('#totp-enroll-box').innerHTML='<p class="hint">在验证器 App 手动添加密钥（SHA1/6位/30秒）：<br><b style="word-break:break-all">'+esc(j.secret)+'</b></p><label>输入动态码确认<input id="totp-confirm-code" inputmode="numeric"></label><button class="send" id="totp-confirm">确认开启</button>';
      $('#totp-confirm').onclick=async()=>{try{await extra('/extra/totp/confirm',{method:'POST',body:{code:$('#totp-confirm-code').value}});
        toast('两步验证已开启');renderSecurity()}catch(e){toast(e.message,5000)}}};
    const dis=$('#totp-disable');if(dis)dis.onclick=async()=>{
      try{await extra('/extra/totp/disable',{method:'POST',body:{code:$('#totp-off-code').value}});
        toast('两步验证已关闭');renderSecurity()}catch(e){toast(e.message,5000)}};
  }catch(e){el.textContent='安全设置加载失败：'+e.message}
  renderDevices();}
async function renderDevices(){const el=$('#device-list');if(!el)return;
  try{const j=await extra('/extra/devices');
    el.innerHTML=j.devices.length?j.devices.map(d=>`<div class="contact-row"><span class="grow"><b>${d.device_id===S.deviceId?'本设备':'设备'} ${d.revoked?'（已下线）':''}</b><small>${esc(d.ua||'')} · ${esc(d.ip||'')} · 最近 ${new Date(d.last_seen*1000).toLocaleString('zh-CN',{hour12:false})}</small></span>${d.revoked?'':`<button data-revoke="${esc(d.device_id)}">下线</button>`}</div>`).join(''):'暂无登录设备记录';
    $$('#device-list [data-revoke]').forEach(b=>b.onclick=async()=>{
      await extra('/extra/devices/revoke',{method:'POST',body:{device_id:b.dataset.revoke}});
      if(b.dataset.revoke===S.deviceId){toast('本设备已下线');setTimeout(()=>$('#logout').click(),800)}
      else{toast('设备已下线（对方刷新/1分钟内退出网页版）');renderDevices()}});
  }catch(e){el.textContent='设备加载失败：'+e.message}}
async function deviceHeartbeat(){try{await extra('/extra/devices/register',{method:'POST',
    body:{device_id:S.deviceId,ua:navigator.userAgent}})}catch(e){
    if(/revoked/.test(e.message)){toast('本设备已被下线',5000);setTimeout(()=>$('#logout').click(),1000);return}}
  setInterval(async()=>{try{await extra('/extra/devices/check',{method:'POST',body:{device_id:S.deviceId}})}
    catch(e){if(/revoked/.test(e.message)){toast('本设备已被下线',5000);$('#logout').click()}}},60000)}
async function renderAiStatus(){const el=$('#ai-status');if(!el)return;
  try{const j=await extra('/extra/ai/status');
    S.aiConfigured=!!j.configured;
    el.textContent=j.configured?('AI 已配置（'+j.model+'）：读信可 AI 摘要，写信可 AI 润色。')
      :'AI 未配置：服务器没有 AI 服务密钥，AI 摘要/润色按钮暂不可用。配置 DTROS_AI_API_KEY 后自动启用。';
  }catch(e){el.textContent='AI 状态未知'}}

/* ===== round g: block/white, passkey, app passwords, login history, tracking, unsubscribe, snooze ===== */
async function addBlockWhite(kind,value,match,action){
  value=String(value||'').trim().toLowerCase();if(!value){toast('请填写邮箱或域名');return}
  try{const{rules}=await sieveContent();
    if(rules.some(r=>r.kind===kind&&r.from===value&&r.match===match)){toast('已在'+(kind==='white'?'白名单':'黑名单'));return}
    rules.push({name:(kind==='white'?'白名单 ':'黑名单 ')+value,from:value,subj:'',action:action||'junk',kind,match:match||'is'});
    await saveRules(rules);renderBlockWhite();
    toast(kind==='white'?'已加入白名单：该发件人直接进收件箱':'已拉黑：该发件人邮件将进垃圾邮件');
  }catch(e){toast('保存失败：'+e.message,5000)}}
function addBlockWhiteForm(){addBlockWhite($('#bw-kind').value,$('#bw-value').value,$('#bw-match').value,$('#bw-action').value).then(()=>{$('#bw-value').value=''})}
async function renderBlockWhite(){const el=$('#bw-list');if(!el)return;
  try{const{rules}=await sieveContent();
    const bw=rules.map((r,i)=>({r,i})).filter(x=>x.r.kind==='white'||x.r.kind==='black');
    el.innerHTML=bw.length?bw.map(({r,i})=>`<div class="contact-row"><span class="grow"><b>${r.kind==='white'?'白名单':'黑名单'} ${esc(r.from)}</b>
      <small>${{is:'邮箱等于',domain:'域名等于',contains:'包含'}[r.match]||'包含'} → ${r.kind==='white'?'收件箱':({junk:'垃圾邮件',trash:'已删除',discard:'丢弃'}[r.action]||r.action)}</small></span>
      <button data-bw-del="${i}">删除</button></div>`).join(''):'暂无黑/白名单';
    $$('#bw-list [data-bw-del]').forEach(b=>b.onclick=async()=>{const{rules}=await sieveContent();rules.splice(+b.dataset.bwDel,1);await saveRules(rules);renderBlockWhite();toast('已删除')});
  }catch(e){el.textContent='黑/白名单读取失败：'+e.message}}
function b64uToBuf(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s),buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);return buf.buffer}
function bufToB64u(buf){const b=new Uint8Array(buf);let s='';b.forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function renderPasskeys(){const el=$('#passkey-list');if(!el)return;
  try{const j=await extra('/extra/passkey/list');
    el.innerHTML=j.passkeys.length?j.passkeys.map(k=>`<div class="contact-row"><span class="grow"><b>${esc(k.name)}</b>
      <small>注册 ${new Date(k.created*1000).toLocaleString('zh-CN',{hour12:false})}${k.last_used?' · 最近使用 '+new Date(k.last_used*1000).toLocaleString('zh-CN',{hour12:false}):''}</small></span>
      <button data-pk-revoke="${esc(k.cred_id)}">撤销</button></div>`).join(''):'暂无 Passkey';
    $$('#passkey-list [data-pk-revoke]').forEach(b=>b.onclick=async()=>{if(!confirm('撤销这个 Passkey？撤销后不能再用它登录，服务器保存的凭据也会删除。'))return;
      await extra('/extra/passkey/revoke',{method:'POST',body:{cred_id:b.dataset.pkRevoke}});renderPasskeys();toast('Passkey 已撤销')});
  }catch(e){el.textContent='Passkey 加载失败：'+e.message}}
async function registerPasskey(){
  if(!window.PublicKeyCredential){toast('此浏览器不支持 Passkey',5000);return}
  try{const j=await extra('/extra/passkey/register/options',{method:'POST',body:{}});
    const pk=j.publicKey;pk.challenge=b64uToBuf(pk.challenge);pk.user.id=b64uToBuf(pk.user.id);
    pk.excludeCredentials=(pk.excludeCredentials||[]).map(c=>({type:c.type,id:b64uToBuf(c.id)}));
    const cred=await navigator.credentials.create({publicKey:pk});
    const name=prompt('给这个 Passkey 起个名字','我的设备')||'Passkey';
    await extra('/extra/passkey/register/verify',{method:'POST',body:{chal_id:j.chal_id,name,id:cred.id,
      response:{clientDataJSON:bufToB64u(cred.response.clientDataJSON),attestationObject:bufToB64u(cred.response.attestationObject)}}});
    toast('Passkey 注册成功，可在登录页使用');renderPasskeys();
  }catch(e){toast('Passkey 注册失败：'+e.message,6000)}}
async function renderAppPasswords(){const el=$('#apppw-list');if(!el)return;
  try{const[q]=await jmap([['x:AppPassword/query',{accountId:S.accountId},'0']]);
    const ids=q.ids||[];
    if(!ids.length){el.innerHTML='暂无应用密码';return}
    const[g]=await jmap([['x:AppPassword/get',{accountId:S.accountId,ids,properties:['id','description','createdAt','expiresAt']},'0']]);
    el.innerHTML=(g.list||[]).map(a=>`<div class="contact-row"><span class="grow"><b>${esc(a.description||'应用密码')}</b>
      <small>创建 ${fmtFull(a.createdAt)}${a.expiresAt?' · 到期 '+fmtFull(a.expiresAt):''}</small></span>
      <button data-apppw-revoke="${esc(a.id)}">撤销</button></div>`).join('');
    $$('#apppw-list [data-apppw-revoke]').forEach(b=>b.onclick=async()=>{if(!confirm('撤销这个应用密码？使用它的客户端将立即无法登录。'))return;
      await jmap([['x:AppPassword/set',{accountId:S.accountId,destroy:[b.dataset.apppwRevoke]},'0']]);renderAppPasswords();toast('应用密码已撤销')});
  }catch(e){el.textContent='应用密码加载失败：'+e.message}}
async function createAppPassword(){
  const name=$('#apppw-name').value.trim()||'应用密码';
  try{const[r]=await jmap([['x:AppPassword/set',{accountId:S.accountId,create:{a:{description:name,permissions:{'@type':'Inherit'}}}},'0']]);
    const c=r.created&&r.created.a;
    if(!c)throw new Error((r.notCreated&&r.notCreated.a&&r.notCreated.a.description)||'创建失败（可能已达数量上限）');
    $('#apppw-new').innerHTML='<p class="hint">已创建，只显示这一次，请立即保存：<br><b style="word-break:break-all">'+esc(c.secret)+'</b> <button class="mini-btn" id="apppw-copy">复制</button><br>客户端用户名填完整邮箱，密码填上面这串。</p>';
    $('#apppw-copy').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(c.secret);toast('已复制')};
    $('#apppw-name').value='';renderAppPasswords();
  }catch(e){toast('创建失败：'+e.message,6000)}}
async function renderLoginHistory(){const el=$('#login-history');if(!el)return;
  try{const j=await extra('/extra/login-history');
    el.innerHTML=j.history.length?j.history.map(h=>`<div class="contact-row"><span class="grow">
      <b>${h.success?'成功':'失败'} · ${{password:'密码',passkey:'Passkey',google:'Google',totp:'两步验证'}[h.method]||esc(h.method)}</b>
      <small>${new Date(h.ts*1000).toLocaleString('zh-CN',{hour12:false})} · ${esc(h.ip||'')} · ${esc((h.ua||'').slice(0,90))}</small></span></div>`).join('')
      :'暂无登录记录（从现在开始记录）';
  }catch(e){el.textContent='登录历史加载失败：'+e.message}}
async function renderTrackStatus(m){const bar=$('#track-bar');if(!bar)return;
  if(!(S.byRole.sent&&m.mailboxIds[S.byRole.sent.id]))return;
  try{const j=await extra('/extra/track/status?email_id='+encodeURIComponent(m.id));
    if(j.tracked)bar.innerHTML='<div class="invite-bar">打开追踪：'+(j.opens?('已打开 '+j.opens+' 次，首次 '+new Date(j.first_open*1000).toLocaleString('zh-CN',{hour12:false})+'，最近 '+new Date(j.last_open*1000).toLocaleString('zh-CN',{hour12:false})):'尚未打开（对方拦截图片时不会有记录）')+'</div>';
  }catch(e){}}
function parseUnsub(m){
  const hs=m.headers||[];const get=n=>{const h=hs.find(x=>x.name&&x.name.toLowerCase()===n);return h?h.value:''};
  const raw=get('list-unsubscribe');if(!raw)return null;
  const urls=[...raw.matchAll(/<([^>]+)>/g)].map(x=>x[1].trim());
  if(!urls.length)urls.push(raw.trim());
  return{urls,oneClick:/list-unsubscribe=one-click/i.test(get('list-unsubscribe-post'))}}
function renderUnsub(m){const bar=$('#unsub-bar');if(!bar)return;
  const u=parseUnsub(m);if(!u)return;
  const https=u.urls.find(x=>/^https:/i.test(x)),mailto=u.urls.find(x=>/^mailto:/i.test(x));
  bar.innerHTML='<div class="invite-bar">这封邮件提供退订：'+
    (https?'<button id="unsub-https">'+(u.oneClick?'一键退订':'打开退订页')+'</button> ':'')+
    (mailto?'<button id="unsub-mailto">发邮件退订</button>':'')+'</div>';
  const hb=$('#unsub-https');
  if(hb)hb.onclick=async()=>{
    if(u.oneClick){if(!confirm('向发件方发送一键退订请求？'))return;
      try{const j=await extra('/extra/unsub',{method:'POST',body:{url:https}});
        toast(j.ok?'退订请求已发送':'退订失败：'+(j.error||j.status),6000);if(j.ok)bar.innerHTML='<div class="invite-bar">已退订（对方处理可能需要几天）</div>';
      }catch(e){toast('退订失败：'+e.message,6000)}}
    else if(confirm('打开退订页面？\n'+https))window.open(https,'_blank','noopener')};
  const mb=$('#unsub-mailto');
  if(mb)mb.onclick=()=>{const addr=mailto.replace(/^mailto:/i,'').split('?')[0];
    const q=new URLSearchParams(mailto.split('?')[1]||'');
    openCompose({to:addr,subj:q.get('subject')||'unsubscribe',body:q.get('body')||'unsubscribe'})};}
function snoozeWake(preset){
  const now=new Date();
  if(/^\d+$/.test(preset))return Math.floor(Date.now()/1000)+(+preset);
  const d=new Date(now);
  if(preset==='tonight'){d.setHours(20,0,0,0);if(d<=now)d.setDate(d.getDate()+1)}
  else if(preset==='tomorrow'){d.setDate(d.getDate()+1);d.setHours(9,0,0,0)}
  else if(preset==='nextweek'){const add=((8-d.getDay())%7)||7;d.setDate(d.getDate()+add);d.setHours(9,0,0,0)}
  return Math.floor(d.getTime()/1000)}
async function snoozeMail(m,preset){
  const wake=snoozeWake(preset);
  try{await extra('/extra/snooze',{method:'POST',body:{email_id:m.id,wake,subject:m.subject||'',sender:addrText(m.from)}});
    toast('⏰ 已稍后处理，'+new Date(wake*1000).toLocaleString('zh-CN',{hour12:false})+' 回到收件箱并标未读',5000);
    S.mails=S.mails.filter(x=>x.id!==m.id);renderList();loadMailboxes();
    $('#reading').innerHTML=emptyState('mail','选择一封邮件查看','从左侧列表点开一封邮件，这里会显示正文');closeReading();
  }catch(e){toast('稍后处理失败：'+e.message,6000)}}
async function loadSnoozed(){$('#list-title').textContent='稍后处理';$('#mails').innerHTML=skeletonList();
  try{const j=await extra('/extra/snooze/list');S.snoozeIds=new Set(j.snoozed.map(x=>x.email_id));
    S.mails=[];S.total=j.snoozed.length;S.totalKnown=true;S.hasMore=false;$('#more').hidden=true;
    $('#list-count').textContent='共 '+j.snoozed.length+' 封';
    $('#mails').innerHTML=j.snoozed.length?j.snoozed.map(x=>`<div class="mail"><span class="body">
      <span class="r1"><span class="from">⏰ ${esc(new Date(x.wake*1000).toLocaleString('zh-CN',{hour12:false}))} 回来</span></span>
      <div class="subj">${esc(x.subject||'(无主题)')}</div><div class="snip">${esc(x.sender||'')}</div>
      <button class="mini-btn" data-unsnooze="${esc(x.email_id)}">立即拿回</button>
      <button class="mini-btn" data-open-snoozed="${esc(x.email_id)}">查看</button></span></div>`).join('')
      :emptyState('snooze','没有稍后处理的邮件','读信时点「稍后处理」，邮件会到点回到收件箱');
    $$('#mails [data-unsnooze]').forEach(b=>b.onclick=async()=>{try{await extra('/extra/snooze/unsnooze',{method:'POST',body:{email_id:b.dataset.unsnooze}});
      toast('已拿回收件箱');loadSnoozed();loadMailboxes()}catch(e){toast(e.message,5000)}});
    $$('#mails [data-open-snoozed]').forEach(b=>b.onclick=()=>openMail(b.dataset.openSnoozed));
  }catch(e){$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}}
function pollSnooze(){
  const tick=async()=>{try{const j=await extra('/extra/snooze/list');
    const ids=new Set(j.snoozed.map(x=>x.email_id));
    const woken=[...S.snoozeIds].filter(id=>!ids.has(id));
    if(woken.length&&S.view!=='snoozed'){toast('⏰ '+woken.length+' 封稍后处理的邮件已回到收件箱',6000);loadMailboxes();
      if(S.curBox&&S.byRole.inbox&&S.curBox.id===S.byRole.inbox.id&&!S.query)loadMails(true)}
    S.snoozeIds=ids;
  }catch(e){}};
  tick();setInterval(tick,30000)}

/* admin: lazy chunk */
function openAdmin(...args){const r=window.__dtrosCtx&&window.__dtrosCtx.__real&&window.__dtrosCtx.__real.openAdmin;if(r)return r(...args);return loadChunk('admin').then(()=>window.__dtrosCtx.__real.openAdmin(...args))}
/* ===== round u: threading/categories/search-ops/confidential/offline/push/alias/privacy/groups/calendar-ics/spam-learning ===== */
function initRoundU(){
  S.cat=localStorage.getItem('dtros-cat-'+S.email)||'primary';
  S.threadMode=conversationDefault(localStorage.getItem('dtros-thread-'+S.email));syncConversationButton();
  S.expandedThreads=new Set();S.groups=[];S.privacyStats=null;
  loadGroups().catch(()=>{});
  window.addEventListener('online',()=>{toast('已恢复联网，同步离线队列…');flushQueue().catch(()=>{});loadMails(true).catch(()=>{})});
  window.addEventListener('offline',()=>toast('已离线：可看已缓存邮件，发送将排队',5000));
  if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data&&e.data.type==='dtros-flush-queue')flushQueue().catch(()=>{})});
  flushQueue().catch(()=>{});
}
function bindRoundU(){
  const tt=$('#thread-toggle');if(tt){
    tt.onclick=()=>{
      S.threadMode=!S.threadMode;localStorage.setItem('dtros-thread-'+S.email,S.threadMode?'1':'0');
      S.expandedThreads.clear();S.checked.clear();syncConversationButton();renderList();
    };syncConversationButton();
  }
  const conf=$('#c-conf');if(conf)conf.onchange=()=>{const w=$('#c-conf-exp-wrap');if(w)w.hidden=!conf.checked;
    if(conf.checked)toast('机密模式：正文只存服务器链接，邮件里只有链接；附件不会发送',5000)};
  const b=(id,fn)=>{const el=$(id);if(el)el.onclick=fn};
  b('#push-enable',enablePush);b('#push-test',testPush);b('#push-disable',disablePush);
  b('#alias-create',createAlias);
  b('#cal-share-gen',genCalShare);b('#cal-share-revoke',revokeCalShare);
  b('#group-save',saveGroup);
  b('#queue-flush',()=>flushQueue(true));
  b('#conf-refresh',renderConfList);
}
function renderRoundUSettings(){renderPushStatus();renderAliases();renderConfList();renderSpamStats();renderQueueStatus()}
/* --- search operators --- */
function parseSearch(q){
  const ops=[];let rest=' '+String(q||'')+' ';
  const re=/(-)?(from|to|cc|bcc|subject|body|label|in|is|has|before|after):(?:"([^"]+)"|(\S+))/gi;
  let m,found=false;
  while((m=re.exec(rest))){found=true;
    const neg=!!m[1],key=m[2].toLowerCase(),val=(m[3]||m[4]||'').trim();
    let cond=null;
    if(key==='from')cond={from:val};else if(key==='to')cond={to:val};
    else if(key==='cc')cond={cc:val};else if(key==='bcc')cond={bcc:val};
    else if(key==='subject')cond={subject:val};else if(key==='body')cond={body:val};
    else if(key==='label')cond={hasKeyword:'label-'+labelSlug(val)};
    else if(key==='has'&&/attach/i.test(val))cond={hasAttachment:true};
    else if(key==='is'){
      const v=val.toLowerCase();
      if(v==='unread')cond={notKeyword:'$seen'};
      else if(v==='read')cond={hasKeyword:'$seen'};
      else if(v==='starred'||v==='flagged')cond={hasKeyword:'$flagged'};
      else if(v==='draft')cond={hasKeyword:'$draft'};
    }
    else if(key==='before'||key==='after'){
      const dm=val.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
      const d=dm?new Date(+dm[1],+dm[2]-1,+dm[3]):new Date(val);
      if(!isNaN(d))cond=key==='before'?{before:d.toISOString()}:{after:d.toISOString()};
    }
    else if(key==='in'){
      const role={inbox:'inbox',sent:'sent',drafts:'drafts',draft:'drafts',junk:'junk',spam:'junk',trash:'trash',archive:'archive'}[val.toLowerCase()];
      const box=role&&S.byRole[role];if(box)cond={inMailbox:box.id};
    }
    if(cond)ops.push(neg?{operator:'NOT',conditions:[cond]}:cond);
  }
  const text=rest.replace(re,' ').replace(/\s+/g,' ').trim();
  if(!found)return{text:String(q||'')};
  const conds=[...ops];if(text)conds.push({text});
  if(!conds.length)return{text:String(q||'')};
  return conds.length===1?conds[0]:{operator:'AND',conditions:conds};
}
/* --- smart categories --- */
const CAT_DEFS=[['primary','主要','inbox'],['promotions','推广','tag'],['social','社交','users'],['updates','动态','bell']];
const SOCIAL_DOMAINS=['facebook.com','instagram.com','twitter.com','x.com','linkedin.com','youtube.com','tiktok.com','weibo.com','bilibili.com','zhihu.com','reddit.com','discord.com','telegram.org','pinterest.com','snapchat.com','threads.net','github.com','gitlab.com'];
function classifyMail(m){
  const from=(m.from&&m.from[0]&&m.from[0].email||'').toLowerCase();
  const domain=from.split('@')[1]||'';
  const subj=(m.subject||'')+' '+(m.preview||'');
  const unsub=!!(m['header:List-Unsubscribe']||m['header:list-unsubscribe:asText']);
  if(SOCIAL_DOMAINS.some(d=>domain===d||domain.endsWith('.'+d)))return'social';
  if(/好友|关注|点赞|评论了|mentioned you|new follower|friend request|invited you/i.test(subj))return'social';
  if(/newsletter|新闻通讯|通讯|周刊|月刊|weekly digest|daily digest/i.test(subj))return'updates';
  if(/促销|优惠|折扣|秒杀|限时|特价|sale|discount|% off|coupon|deal of|shop now|buy now/i.test(subj))return'promotions';
  if(unsub&&/no-?reply|noreply|newsletter|marketing|promo|offers?@|news@/i.test(from))return'promotions';
  if(unsub)return'updates';
  if(/no-?reply|noreply|notification|alerts?@|notify|验证码|账单|订单|发货|物流|receipt|invoice|statement|security alert|登录提醒|password|verify|confirmation|booking|itinerary/i.test(from+' '+subj))return'updates';
  return'primary';
}
function catActive(){return S.view==='box'&&S.curBox&&S.curBox.role==='inbox'&&!S.query}
function renderCatTabs(){
  const el=$('#cat-tabs');if(!el)return;
  if(!catActive()){el.innerHTML='';el.hidden=true;return}
  el.hidden=false;
  const counts={primary:0,social:0,promotions:0,updates:0},unread={primary:0,social:0,promotions:0,updates:0};
  for(const m of S.mails){const c=classifyMail(m);counts[c]++;if(!(m.keywords&&m.keywords.$seen))unread[c]++}
  el.innerHTML=CAT_DEFS.map(([k,label,icon])=>`<button class="cat-tab ${S.cat===k?'on':''}" data-cat="${k}" aria-pressed="${S.cat===k}" title="${S.catLoading?'正在统计全部收件箱':label+'共 '+counts[k]+' 封'}">${ic(icon,'cat-ic')}<span>${label}</span>${unread[k]?` <span class="cat-n">${unread[k]}</span>`:''}<small>${counts[k]}${S.catLoading?'…':''}</small></button>`).join('');
  $$('#cat-tabs [data-cat]').forEach(b=>b.onclick=()=>{S.cat=b.dataset.cat;S.displayLimit=50;S.checked.clear();localStorage.setItem('dtros-cat-'+S.email,S.cat);renderList()});
}
/* --- threading --- */
function threadKey(m){
  if(m.threadId)return't:'+m.threadId;
  const subj=(m.subject||'').replace(/^(\s*(re|fwd?|回复|转发)\s*[:：]\s*)+/i,'').trim().toLowerCase();
  return's:'+(subj||m.id);
}
function rowUnsub(m){
  let raw=m['header:List-Unsubscribe']||m['header:list-unsubscribe:asText']||'';
  if(Array.isArray(raw))raw=raw.join(' ');
  raw=String(raw||'');if(!raw)return null;
  const urls=[...raw.matchAll(/<([^>]+)>/g)].map(x=>x[1].trim());
  if(!urls.length&&/^https?:|^mailto:/i.test(raw.trim()))urls.push(raw.trim());
  return{https:urls.find(x=>/^https:/i.test(x)),mailto:urls.find(x=>/^mailto:/i.test(x))};
}
function listAtts(m){
  let atts=(m.attachments||[]).filter(a=>a&&(a.name||a.blobId));
  if(!atts.length&&m.bodyStructure){const out=[];const walk=part=>{if(!part)return;
    if(part.name&&(part.disposition==='attachment'||part.blobId))out.push({name:part.name,type:part.type,blobId:part.blobId,size:part.size});
    (part.subParts||[]).forEach(walk)};walk(m.bodyStructure);atts=out}
  return atts.map(a=>({...a,name:a.name||'附件'}));
}
function hydrateAttNames(mails){
  const missing=(mails||[]).filter(m=>m.hasAttachment&&!listAtts(m).length&&!m._attHydrated);
  if(!missing.length)return;
  missing.forEach(m=>m._attHydrated=true);
  (async()=>{let changed=false;
    for(let i=0;i<missing.length;i+=50){
      try{const [g]=await jmap([['Email/get',{accountId:S.accountId,ids:missing.slice(i,i+50).map(m=>m.id),properties:['id','attachments','bodyStructure']},'0']]);
        for(const got of g.list||[]){const m=missing.find(x=>x.id===got.id);if(m&&(got.attachments||got.bodyStructure)){m.attachments=got.attachments;m.bodyStructure=got.bodyStructure;changed=true}}
      }catch(e){}
    }
    if(changed)renderList();
  })();
}
function attChips(m){
  const atts=listAtts(m);
  const wrap='style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px"';
  const chipStyle='style="display:inline-flex;align-items:center;height:28px;max-height:28px;max-width:240px;padding:2px 12px 2px 4px;border:1px solid #dadce0;border-radius:14px;font-size:13px;line-height:1;gap:7px;background:#fff;color:#3c4043;box-sizing:border-box;overflow:hidden"';
  if(!atts.length)return m.hasAttachment?`<span class="att-chips-list" ${wrap}><span class="att-chip-list" ${chipStyle}>${ic('clip')}<span>附件</span></span></span>`:'';
  const chip=a=>{const ext=(String(a.name).split('.').pop()||'').toUpperCase().slice(0,4);
    const cls=/pdf/i.test(a.type||'')||ext==='PDF'?'pdf':/image/i.test(a.type||'')?'img':/zip|rar|7z|gz/i.test(a.type||'')||ext==='GZ'?'zip':'file';
    const bg=cls==='pdf'?'#d93025':cls==='img'?'#1e8e3e':cls==='zip'?'#e37400':'#5f6368';
    return `<span class="att-chip-list" ${chipStyle} title="${esc(a.name)}"><span class="att-ext-list ${cls}" style="display:inline-grid;place-items:center;min-width:28px;width:auto;height:20px;max-height:20px;padding:0 6px;border-radius:10px;font-size:10px;font-weight:800;line-height:20px;color:#fff;background:${bg};flex:none;box-sizing:border-box">${esc(ext||'FILE')}</span><span class="att-name-list" style="font-size:13px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.name)}</span></span>`};
  return `<span class="att-chips-list" ${wrap}>`+atts.slice(0,3).map(chip).join('')+(atts.length>3?`<span class="att-chip-list att-more-list" ${chipStyle}>+${atts.length-3}</span>`:'')+'</span>';
}
function mailRowHtml(m,extra){
  const unread=!!extra?.unreadN||!(m.keywords&&m.keywords.$seen),name=addrName(m.from)||'(无发件人)';
  const unsub=rowUnsub(m);
  const act=(a,icon,label)=>`<button class="row-act" data-row-act="${a}" data-id="${m.id}" title="${label}" aria-label="${label}">${ic(icon)}</button>`;
  return `<div class="mail gmail-row ${unread?'unread':''} ${S.sel&&m.id===S.sel.id?'sel':''} ${extra&&extra.sub?'mail-sub':''}" data-id="${m.id}" data-date="${esc(m.receivedAt||'')}" tabindex="0">
    <input type="checkbox" class="mail-check" data-check="${m.id}" ${S.checked.has(m.id)?'checked':''} aria-label="${extra?.count>1?'选择最新一封':'选择'}">
    <button class="star-btn" data-star="${m.id}" title="星标">${starIc(!!(m.keywords&&m.keywords.$flagged))}</button>
    <span class="g-from"><span class="cv-name">${esc(name)}</span>${verifiedBadgeHtml(m)}${extra?.count>1?`<button class="thread-n" data-thread="${esc(extra.key)}" aria-label="会话共 ${extra.count} 封，${extra.expanded?'收起':'展开'}邮件列表" aria-expanded="${extra.expanded}" title="共 ${extra.count} 封，${extra.unreadN} 封未读">${extra.count}</button>`:''}</span>
    <span class="g-main"><span class="g-line"><span class="g-subj">${esc(m.subject||'(无主题)')}</span>${m.preview?`<span class="g-snip"> - ${esc(m.preview)}</span>`:''} ${labelChips(m)}${S.trackMap[m.id]?` <span class="label-chip" style="background:#5f6368" title="打开追踪">${ic('eye')} ${S.trackMap[m.id].opens?('已打开 '+S.trackMap[m.id].opens+' 次'):'未打开'}</span>`:''}</span>${attChips(m)}</span>
    <span class="g-right"><span class="time">${fmtTime(m.receivedAt)}</span>
    <span class="row-actions">${unsub&&(unsub.https||unsub.mailto)?`<button class="row-unsub" data-row-act="unsub" data-id="${m.id}" title="退订">退订</button>`:''}${act('archive','archive','归档')}${act('delete','trash','删除')}${act('unread','mail','标为未读')}${act('snooze','clock','稍后处理（明天 09:00）')}</span></span>
    </div>`;
}
async function rowAction(act,m){
  try{
    if(act==='archive'||act==='delete'){
      const box=act==='archive'?S.byRole.archive:S.byRole.trash;
      if(act==='delete'&&(!box||m.mailboxIds[box.id])){
        await jmap([['Email/set',{accountId:S.accountId,destroy:[m.id]},'0']]);toast('已永久删除');
      }else{
        if(!box){toast('没有这个文件夹');return}
        const prev={...(m.mailboxIds||{})};const patch={};for(const id of Object.keys(m.mailboxIds||{}))patch['mailboxIds/'+id]=null;
        patch['mailboxIds/'+box.id]=true;
        await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:patch}},'0']]);
        undoToast(act==='archive'?'已归档':'已移到已删除',[m.id],{[m.id]:prev});
      }
      S.mails=S.mails.filter(x=>x.id!==m.id);S.checked.delete(m.id);renderList();loadMailboxes();
    }else if(act==='unread'){
      await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{'keywords/$seen':null}}},'0']]);
      m.keywords=m.keywords||{};delete m.keywords.$seen;renderList();loadMailboxes();toast('已标为未读');
    }else if(act==='snooze'){
      const wake=snoozeWake('tomorrow');
      await extra('/extra/snooze',{method:'POST',body:{email_id:m.id,wake,subject:m.subject||'',sender:addrText(m.from)}});
      S.mails=S.mails.filter(x=>x.id!==m.id);renderList();loadMailboxes();
      toast('⏰ 已稍后处理，明天 09:00 回到收件箱',5000);
    }else if(act==='unsub'){
      const u=rowUnsub(m);if(!u)return;
      if(u.https){
        if(!confirm('退订这封邮件的订阅？'))return;
        try{const j=await extra('/extra/unsub',{method:'POST',body:{url:u.https}});
          toast(j.ok?'退订请求已发送':'退订失败：'+(j.error||j.status),6000);
        }catch(e){if(confirm('自动退订失败，打开退订页面？'))window.open(u.https,'_blank','noopener')}
      }else if(u.mailto){
        const addr=u.mailto.replace(/^mailto:/i,'').split('?')[0];
        const q=new URLSearchParams(u.mailto.split('?')[1]||'');
        openCompose({to:addr,subj:q.get('subject')||'unsubscribe',body:q.get('body')||'unsubscribe'});
      }
    }
  }catch(e){toast(e.message,5000)}
}
function bindMailRows(){
  $$('#mails .mail').forEach(b=>{bindSwipe(b);let ht;b.onmouseenter=()=>{ht=setTimeout(()=>fetchMailBody(b.dataset.id).catch(()=>{}),160)};b.onmouseleave=()=>clearTimeout(ht);b.onclick=e=>{
    if(e.target.classList.contains('mail-check')||e.target.closest('.star-btn')||e.target.closest('[data-thread]')||e.target.closest('[data-row-act]'))return;
    openMail(b.dataset.id)}});
  $$('#mails [data-star]').forEach(b=>b.onclick=e=>{e.stopPropagation();const m=S.mails.find(x=>x.id===b.dataset.star);if(m)toggleStar(m)});
  $$('#mails [data-row-act]').forEach(b=>b.onclick=e=>{e.stopPropagation();const m=S.mails.find(x=>x.id===b.dataset.id);if(m)rowAction(b.dataset.rowAct,m)});
  $$('#mails .mail-check').forEach(c=>c.onchange=()=>{c.checked?S.checked.add(c.dataset.check):S.checked.delete(c.dataset.check);renderBatch()});
  $$('#mails [data-thread]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.thread;
    S.expandedThreads.has(k)?S.expandedThreads.delete(k):S.expandedThreads.add(k);renderList()});
}
/* --- offline cache (IndexedDB) + queued send (localStorage) --- */
function idbOpen(){return new Promise((res,rej)=>{
  if(!window.indexedDB)return rej(new Error('no idb'));
  const r=indexedDB.open('dtros-offline',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('kv')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function idbSet(k,v){try{const db=await idbOpen();await new Promise((res,rej)=>{
  const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);
  tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}catch(e){}}
async function idbGet(k){try{const db=await idbOpen();return await new Promise((res,rej)=>{
  const rq=db.transaction('kv').objectStore('kv').get(k);
  rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)})}catch(e){return null}}
function cacheListSnapshot(){
  const snap={email:S.email,box:S.curBox?S.curBox.id:'',role:S.curBox?S.curBox.role:'',view:S.view,query:S.query,
    mails:S.mails.slice(0,100),total:S.total,ts:Date.now()};
  idbSet('list:'+S.email,snap);
}
async function loadCachedList(){
  const snap=await idbGet('list:'+S.email);
  if(!snap||!snap.mails||!snap.mails.length)return false;
  S.mails=snap.mails;S.total=snap.total||snap.mails.length;S.totalKnown=true;S.hasMore=false;
  renderList();
  const bar=$('#offline-bar');if(bar){bar.hidden=false;
    bar.innerHTML='离线模式：显示 '+new Date(snap.ts).toLocaleString('zh-CN',{hour12:false})+' 缓存的最近邮件；新发送会排队，联网后自动发出。'}
  return true;
}
function cacheBody(m){
  try{const slim={...m};const bv={};
    for(const k of Object.keys(m.bodyValues||{})){
      const v=m.bodyValues[k];if(v&&v.value&&v.value.length<400000)bv[k]=v}
    slim.bodyValues=bv;idbSet('body:'+S.email+':'+m.id,slim)}catch(e){}
}
function queueKey(){return'dtros-send-queue-'+S.email}
function getQueue(){try{return JSON.parse(localStorage.getItem(queueKey())||'[]')}catch(e){return[]}}
function setQueue(q){localStorage.setItem(queueKey(),JSON.stringify(q));renderQueueStatus()}
function queueSend(item){
  const q=getQueue();q.push({...item,queuedAt:Date.now()});setQueue(q);
  if(navigator.serviceWorker&&navigator.serviceWorker.ready)
    navigator.serviceWorker.ready.then(r=>{if(r.sync)r.sync.register('dtros-send-queue').catch(()=>{})}).catch(()=>{});
  toast('已离线排队（共 '+q.length+' 封），联网后自动发送',5000);
}
function renderQueueStatus(){
  const el=$('#queue-status');if(!el)return;
  const q=getQueue();
  el.innerHTML=q.length?('离线发件队列：'+q.length+' 封待发（'+q.map(x=>esc(x.subj||'(无主题)')).join('、')+'）')
    :'离线发件队列为空。离线时点发送会自动排队，联网后发出；最近邮件列表与已打开正文会缓存在本机（IndexedDB）。';
}
async function flushQueue(manual){
  if(!navigator.onLine){if(manual)toast('仍处于离线状态');return}
  let q=getQueue();if(!q.length){if(manual)toast('队列为空');return}
  const left=[];
  for(const item of q){
    try{await sendQueued(item)}catch(e){left.push(item)}
  }
  setQueue(left);
  if(q.length-left.length)toast('离线队列已发送 '+(q.length-left.length)+' 封'+(left.length?'，'+left.length+' 封失败保留':''));
  loadMailboxes().catch(()=>{});
}
async function sendQueued(item){
  if(!S.identities.length)await loadIdentities();
  const ident=S.identities.find(i=>i.email===item.from)||curIdentity();
  let text=item.text,html=item.html;
  if(item.confidential){
    const cj=await extra('/extra/conf/create',{method:'POST',body:{subject:item.subj,to:item.to.map(a=>a.email).join(','),
      text,html,expires_hours:item.confHours||168}});
    const notice=confNoticeText(cj);text=notice;html='<p>'+esc(notice).replace(/\n/g,'<br>')+'</p>';
  }
  const drafts=S.byRole.drafts,sent=S.byRole.sent;
  const obj={mailboxIds:drafts?{[drafts.id]:true}:{},keywords:{$draft:true,$seen:true},
    from:[{email:item.from||S.email}],to:item.to,cc:item.cc&&item.cc.length?item.cc:undefined,
    bcc:item.bcc&&item.bcc.length?item.bcc:undefined,subject:item.subj,
    textBody:[{partId:'text',type:'text/plain'}],htmlBody:[{partId:'html',type:'text/html'}],
    bodyValues:{text:{value:text,charset:'utf-8'},html:{value:html,charset:'utf-8'}},
    attachments:item.atts&&item.atts.length?item.atts:undefined};
  const [created]=await jmap([['Email/set',{accountId:S.accountId,create:{draft:obj}},'0']]);
  if(!created.created||!created.created.draft)throw new Error('创建邮件失败');
  const draftId=created.created.draft.id;
  const patch={'keywords/$draft':null,'keywords/$sent':true};
  if(sent)patch['mailboxIds/'+sent.id]=true;
  if(drafts)patch['mailboxIds/'+drafts.id]=null;
  const hold=item.holdUntil&&new Date(item.holdUntil)>new Date(Date.now()+30000)?item.holdUntil
    :null;
  const [res]=await jmap([['EmailSubmission/set',{accountId:S.accountId,
    create:{sub:{identityId:ident?ident.id:undefined,emailId:draftId,
      envelope:{mailFrom:{email:item.from||S.email,parameters:hold?{HOLDUNTIL:hold}:undefined},
        rcptTo:[...item.to,...(item.cc||[]),...(item.bcc||[])].map(a=>({email:a.email}))}}},
    onSuccessUpdateEmail:{'#sub':patch}},'0']]);
  if(!res.created||!res.created.sub)throw new Error('发送失败');
}
function confNoticeText(cj){
  return '这是一封机密邮件，正文未随邮件发送。\n请通过以下链接查看（到期 '+new Date(cj.expires*1000).toLocaleString('zh-CN',{hour12:false})+' 自动失效，发件人也可提前撤销）：\n'+cj.url+'\n\n请勿转发此链接。';
}
/* --- contact groups --- */
async function loadGroups(){
  try{const j=await extra('/extra/groups');S.groups=j.groups||[]}catch(e){S.groups=[]}
  refreshGroupDatalist();renderGroups();
}
function refreshGroupDatalist(){
  const dl=$('#contacts');if(!dl)return;
  const base=S.contacts.map(c=>`<option value="${esc(c.email)}">${esc(c.name||'')}</option>`).join('');
  const grp=(S.groups||[]).map(g=>`<option value="group:${esc(g.name)}">联系人分组（${g.members.length} 人）</option>`).join('');
  dl.innerHTML=grp+base;
  document.activeElement?.closest('#modal .address-row')?.refreshSuggestions?.();
}
function expandGroupAddrs(s){
  if(!s)return s;
  return splitRecipients(s).map(x=>{
    const t=x.trim();const m=t.match(/^group:(.+)$/i);
    if(m){const g=(S.groups||[]).find(g=>g.name.toLowerCase()===m[1].trim().toLowerCase());
      if(g)return g.members.join(',');}
    const g2=(S.groups||[]).find(g=>g.name===t);
    return g2?g2.members.join(','):t;
  }).join(',');
}
function renderGroups(){
  const el=$('#group-list');if(!el)return;
  el.innerHTML=(S.groups&&S.groups.length)?S.groups.map(g=>`<div class="contact-row"><span class="grow"><b>${esc(g.name)}</b>
    <small>${g.members.length} 人：${esc(g.members.join('、'))}</small></span>
    <button data-group-mail="${esc(g.name)}">写邮件</button><button data-group-edit="${esc(g.name)}">编辑</button><button data-group-del="${esc(g.name)}">删除</button></div>`).join('')
    :'<div class="empty">暂无分组。建组后写信收件人填 group:组名 即可群发。</div>';
  $$('#group-list [data-group-mail]').forEach(b=>b.onclick=()=>{$('#contacts-modal').classList.remove('on');openCompose({to:'group:'+b.dataset.groupMail})});
  $$('#group-list [data-group-edit]').forEach(b=>b.onclick=()=>{const g=S.groups.find(x=>x.name===b.dataset.groupEdit);
    if(g){$('#group-name').value=g.name;$('#group-members').value=g.members.join(', ')}});
  $$('#group-list [data-group-del]').forEach(b=>b.onclick=async()=>{
    if(!confirm('删除分组「'+b.dataset.groupDel+'」？'))return;
    await extra('/extra/groups/delete',{method:'POST',body:{name:b.dataset.groupDel}});loadGroups();toast('分组已删除')});
}
async function saveGroup(){
  try{await extra('/extra/groups/save',{method:'POST',body:{name:$('#group-name').value,members:$('#group-members').value}});
    $('#group-name').value=$('#group-members').value='';await loadGroups();toast('分组已保存');
  }catch(e){toast(e.message,5000)}
}
/* --- push --- */
function urlB64ToU8(s){const pad='='.repeat((4-s.length%4)%4);const b=atob((s+pad).replace(/-/g,'+').replace(/_/g,'/'));
  const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function resubscribePush(){try{
    if(!('serviceWorker' in navigator)||!('PushManager' in window))return;
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();
    if(sub)await extra('/extra/push/subscribe',{method:'POST',body:{subscription:sub.toJSON(),ua:navigator.userAgent}});
  }catch(e){}}
async function renderPushStatus(){
  const el=$('#push-status');if(!el)return;
  if(!('serviceWorker' in navigator)||!('PushManager' in window)){
    el.textContent='此浏览器不支持 Web Push（iOS 需先把本站添加到主屏幕再开启）。';return}
  try{const j=await extra('/extra/push/status');
    const perm=('Notification' in window)?Notification.permission:'unknown';
    el.innerHTML='浏览器通知权限：'+esc(perm)+' · 服务器已登记订阅 '+(j.subscriptions||[]).length+' 个 · 新邮件由服务器每分钟内推送'
      +((j.subscriptions||[]).map(s=>'<br><small>'+esc(s.endpoint_host)+' · 登记于 '+new Date(s.created*1000).toLocaleString('zh-CN',{hour12:false})+(s.last_ok?' · 最近推送成功 '+new Date(s.last_ok*1000).toLocaleString('zh-CN',{hour12:false}):'')+(s.last_err?' · 最近错误 '+esc(s.last_err):'')+'</small>').join(''));
  }catch(e){el.textContent='推送状态加载失败：'+e.message}
}
async function enablePush(){
  try{
    if(!('serviceWorker' in navigator)||!('PushManager' in window))throw new Error('此浏览器不支持 Web Push');
    const perm=await Notification.requestPermission();
    if(perm!=='granted')throw new Error('通知权限未授予');
    const reg=await navigator.serviceWorker.ready;
    const {publicKey}=await extra('/extra/push/vapid');
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64ToU8(publicKey)});
    await extra('/extra/push/subscribe',{method:'POST',body:{subscription:sub.toJSON(),ua:navigator.userAgent}});
    toast('推送已开启');renderPushStatus();
  }catch(e){toast(e.message,6000)}
}
async function disablePush(){
  try{const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();
    if(sub){await extra('/extra/push/unsubscribe',{method:'POST',body:{endpoint:sub.endpoint}});await sub.unsubscribe()}
    toast('推送已关闭');renderPushStatus();
  }catch(e){toast(e.message,5000)}
}
async function testPush(){
  try{const j=await extra('/extra/push/test',{method:'POST',body:{}});
    toast(j.ok?'测试推送已发出':'推送失败：'+JSON.stringify(j.results),6000);renderPushStatus();
  }catch(e){toast(e.message,6000)}
}
/* --- hide-my-email aliases --- */
async function renderAliases(){
  const el=$('#alias-list');if(!el)return;
  try{const j=await extra('/extra/alias/list');
    el.innerHTML=(j.aliases&&j.aliases.length)?j.aliases.map(a=>`<div class="contact-row"><span class="grow"><b>${esc(a.email)}</b>
      <small>${a.enabled?'已启用，收信转发到你的收件箱':'已停用，拒收新邮件'}${a.description?' · '+esc(a.description):''}</small></span>
      <button data-alias-copy="${esc(a.email)}">复制</button>
      ${a.enabled?`<button data-alias-off="${esc(a.name)}">停用</button>`:`<button data-alias-on="${esc(a.name)}">启用</button>`}</div>`).join('')
      :'暂无隐藏邮箱别名。点下方按钮生成随机别名，注册网站时用它，垃圾多了就停用。';
    $$('#alias-list [data-alias-copy]').forEach(b=>b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(b.dataset.aliasCopy);toast('已复制 '+b.dataset.aliasCopy)});
    $$('#alias-list [data-alias-off]').forEach(b=>b.onclick=async()=>{
      if(!confirm('停用 '+b.dataset.aliasOff+'@'+S.email.split('@')[1]+'？之后发到该别名的邮件将被拒收。'))return;
      await extra('/extra/alias/disable',{method:'POST',body:{name:b.dataset.aliasOff}});
      renderAliases();loadIdentities();toast('别名已停用')});
    $$('#alias-list [data-alias-on]').forEach(b=>b.onclick=async()=>{
      await extra('/extra/alias/enable',{method:'POST',body:{name:b.dataset.aliasOn}});
      renderAliases();loadIdentities();toast('别名已启用')});
  }catch(e){el.textContent='别名加载失败：'+e.message}
}
async function createAlias(){
  try{const label=($('#alias-label')&&$('#alias-label').value)||'';
    const j=await extra('/extra/alias/create',{method:'POST',body:{label}});
    if($('#alias-label'))$('#alias-label').value='';
    toast('已生成隐藏邮箱：'+j.alias.email,6000);
    if(navigator.clipboard)navigator.clipboard.writeText(j.alias.email).catch(()=>{});
    renderAliases();loadIdentities();
  }catch(e){toast(e.message,6000)}
}
/* --- confidential list --- */
async function renderConfList(){
  const el=$('#conf-list');if(!el)return;
  try{const j=await extra('/extra/conf/list');const now=Date.now()/1000;
    el.innerHTML=(j.items&&j.items.length)?j.items.map(x=>{
      const dead=x.revoked||x.expires<now;
      return `<div class="contact-row"><span class="grow"><b>${esc(x.subject||'(无主题)')}</b>
      <small>收件人 ${esc(x.rcpt||'')} · ${x.revoked?'已撤销':x.expires<now?'已过期':'到期 '+new Date(x.expires*1000).toLocaleString('zh-CN',{hour12:false})} · 查看 ${x.views} 次</small></span>
      ${dead?'':`<button data-conf-revoke="${esc(x.id)}">撤销链接</button>`}</div>`}).join('')
      :'暂无机密邮件。写信时勾「机密模式」即可发送到期失效的链接。';
    $$('#conf-list [data-conf-revoke]').forEach(b=>b.onclick=async()=>{
      if(!confirm('撤销后收件人将无法再打开链接，确定？'))return;
      await extra('/extra/conf/revoke',{method:'POST',body:{id:b.dataset.confRevoke}});
      renderConfList();toast('机密链接已撤销')});
  }catch(e){el.textContent='机密邮件列表加载失败：'+e.message}
}
/* --- calendar share --- */
async function renderCalShare(){
  const el=$('#cal-share-status');if(!el)return;
  try{const j=await extra('/extra/cal/status');
    el.textContent=j.enabled?('订阅链接已启用（生成于 '+new Date(j.created*1000).toLocaleString('zh-CN',{hour12:false})
      +(j.last_fetch?'，最近拉取 '+new Date(j.last_fetch*1000).toLocaleString('zh-CN',{hour12:false}):'，尚未被拉取')
      +'）。链接只在生成时显示一次；重新生成会使旧链接失效。')
      :'未启用。生成后可把 ICS 链接加到 Google/Apple 日历订阅；拿到链接的人能看到你的日程，泄露时重新生成或撤销即可。';
  }catch(e){el.textContent='日历分享状态加载失败：'+e.message}
}
async function genCalShare(){
  try{const j=await extra('/extra/cal/regenerate',{method:'POST',body:{}});
    const box=$('#cal-share-url');if(box){box.hidden=false;box.value=j.url;box.select()}
    if(navigator.clipboard)navigator.clipboard.writeText(j.url).catch(()=>{});
    toast('日历订阅链接已生成并复制（旧链接已失效）',6000);renderCalShare();
  }catch(e){toast(e.message,6000)}
}
async function revokeCalShare(){
  if(!confirm('撤销后订阅链接立即失效，确定？'))return;
  try{await extra('/extra/cal/revoke',{method:'POST',body:{}});
    const box=$('#cal-share-url');if(box){box.hidden=true;box.value=''}
    toast('日历订阅链接已撤销');renderCalShare();
  }catch(e){toast(e.message,5000)}
}
/* --- spam learning --- */
async function trainSpam(m,isSpam){
  const fromEmail=(m.from&&m.from[0]&&m.from[0].email||'').toLowerCase();
  try{
    if(fromEmail)await extra('/extra/spam/train',{method:'POST',body:{sender:fromEmail,verdict:isSpam?'spam':'ham'}}).catch(()=>{});
    if(fromEmail)await addBlockWhite(isSpam?'black':'white',fromEmail,'is','junk');
    try{await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{'keywords/$junk':isSpam?true:null,'keywords/$notjunk':isSpam?null:true}}},'0']])}catch(e){}
    await moveMailTo(m,isSpam?S.byRole.junk:S.byRole.inbox,
      isSpam?'已移到垃圾邮件，样本已加入分类器训练':'已移回收件箱，样本已加入分类器训练');
  }catch(e){toast(e.message,5000)}
}
async function renderSpamStats(){
  const el=$('#spam-stats');if(!el)return;
  try{const j=await extra('/extra/spam/stats');
    let own='';try{const q=await jmap([['x:SpamTrainingSample/query',{accountId:S.accountId,calculateTotal:true,limit:1},'0']]);own='我的训练样本 '+(q[0][1].total||0)+' 个。'}catch(e){}
    const clf=j.classifier||{};
    el.innerHTML=(clf.trained?'统计分类器：已训练（种子样本 垃圾 '+clf.seedSpam+' / 正常 '+clf.seedHam+'，阈值各 '+clf.threshold+'，每 '+clf.trainIntervalHours+' 小时再训练）。':'统计分类器：未训练。')
      +own+'已标记：垃圾 '+(j.total.spam||0)+' 次 · 可信 '+(j.total.ham||0)+' 次。'+esc(j.note||'')
      +((j.recent||[]).slice(0,8).map(r=>'<br><small>'+esc(r.sender)+' → '+(r.verdict==='spam'?'垃圾':'可信')+' ×'+r.n+'</small>').join(''));
  }catch(e){el.textContent='垃圾学习统计加载失败：'+e.message}
}
/* --- privacy: proxy remote images after opt-in --- */
async function proxyRemoteImages(iframe,urls){
  if(!urls||!urls.length)return;
  try{const j=await extra('/extra/imgproxy/sign',{method:'POST',body:{urls}});
    const doc=iframe.contentDocument;if(!doc)return;
    doc.querySelectorAll('img[data-src]').forEach(img=>{
      const signed=j.signed[img.dataset.src];if(signed)img.src=signed});
  }catch(e){}
}


/* ===== aq: date groups / density / undo / swipe / search suggest / help / lazy chunks ===== */
function dateBucket(iso){const d=new Date(iso);if(isNaN(d))return '更早';
  const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const day=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  const diff=Math.round((start-day)/86400000);
  if(diff<=0)return '今天';if(diff===1)return '昨天';if(diff<7)return '本周';return '更早'}
function insertDateGroups(){const box=$('#mails');if(!box)return;
  let last='';
  $$('#mails .mail:not(.mail-sub)').forEach(row=>{
    const b=dateBucket(row.dataset.date);
    if(b!==last){last=b;const h=document.createElement('div');h.className='date-group';h.textContent=b;
      box.insertBefore(h,row)}})}
function applyDensity(){const v=(()=>{try{return localStorage.getItem('dtros-density')}catch(e){return null}})();
  document.body.classList.toggle('density-compact',v==='compact');
  document.body.classList.toggle('density-comfortable',v!=='compact')}
function undoToast(msg,ids,prevMap){
  toastAction(msg,'撤销',async()=>{
    try{const update={};
      ids.forEach(id=>{const prev=prevMap[id]||{};const patch={};
        const all=new Set([...S.mailboxes.map(b=>b.id),...Object.keys(prev)]);
        all.forEach(b=>patch['mailboxIds/'+b]=prev[b]?true:null);
        update[id]=patch});
      await jmap([['Email/set',{accountId:S.accountId,update},'0']]);
      toast('已撤销');loadMails(true);loadMailboxes();
    }catch(e){toast('撤销失败：'+e.message,5000)}
  },10000)}
function bindSwipe(row){
  let x0=null,y0=null,dx=0,swiped=false;
  row.addEventListener('touchstart',e=>{const t=e.changedTouches[0];x0=t.clientX;y0=t.clientY;dx=0;swiped=false},{passive:true});
  row.addEventListener('touchmove',e=>{if(x0==null)return;const t=e.changedTouches[0];
    dx=t.clientX-x0;const dy=t.clientY-y0;
    if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.4){
      row.style.transform='translateX('+Math.max(-110,Math.min(110,dx))+'px)';
      row.classList.toggle('swipe-archive',dx<-40);row.classList.toggle('swipe-read',dx>40)}},{passive:true});
  row.addEventListener('touchend',()=>{
    const m=S.mails.find(x=>x.id===row.dataset.id);
    row.style.transform='';row.classList.remove('swipe-archive','swipe-read');
    if(x0!=null&&m&&Math.abs(dx)>72){
      swiped=true;
      if(dx<0)rowAction('archive',m);
      else{const seen=!!(m.keywords&&m.keywords.$seen);
        jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{'keywords/$seen':seen?null:true}}},'0']])
          .then(()=>{m.keywords=m.keywords||{};seen?delete m.keywords.$seen:m.keywords.$seen=true;
            renderList();loadMailboxes();toast(seen?'已标为未读':'已标为已读')}).catch(e=>toast(e.message,5000))}}
    x0=y0=null;dx=0;
    if(swiped)setTimeout(()=>swiped=false,350);
  },{passive:true});
  row.addEventListener('click',e=>{if(swiped){e.stopPropagation();e.preventDefault()}},true);
}
function recentSearches(){try{return JSON.parse(localStorage.getItem('dtros-recent-search-'+S.email)||'[]')}catch(e){return[]}}
function saveRecentSearch(v){v=(v||'').trim();if(!v)return;
  try{const list=[v,...recentSearches().filter(x=>x!==v)].slice(0,8);
    localStorage.setItem('dtros-recent-search-'+S.email,JSON.stringify(list))}catch(e){}}
function hideSuggest(){const d=$('#search-suggest');if(d)d.hidden=true}
function initSuggest(runSearch){
  const input=$('#q');if(!input)return;
  let drop=$('#search-suggest');
  if(!drop){drop=document.createElement('div');drop.id='search-suggest';drop.className='search-suggest';drop.hidden=true;
    input.parentElement.appendChild(drop)}
  const OPS=['from:','to:','subject:','has:attachment','is:unread','is:starred','label:','before:','after:'];
  function show(){
    const v=input.value.trim().toLowerCase();let items=[];
    if(!v){items=recentSearches().map(x=>({label:x,kind:'最近搜索'}))}
    else{
      items=OPS.filter(o=>o.startsWith(v)||v.startsWith(o.slice(0,3))).map(o=>({label:o,kind:'搜索语法',fill:o}));
      const seen=new Set();
      for(const c of S.contacts){const em=(c.email||'').toLowerCase(),nm=(c.name||'').toLowerCase();
        if((em.includes(v)||nm.includes(v))&&!seen.has(em)){seen.add(em);
          items.push({label:'from:'+em,kind:c.name||'联系人'})}
        if(items.length>=10)break}
      items.push(...recentSearches().filter(x=>x.toLowerCase().includes(v)&&x.toLowerCase()!==v)
        .map(x=>({label:x,kind:'最近搜索'})));
    }
    items=items.slice(0,10);
    if(!items.length){drop.hidden=true;return}
    drop.innerHTML=items.map((it,i)=>'<button type="button" class="suggest-item" data-i="'+i+'"><span>'+esc(it.label)+'</span><small>'+esc(it.kind)+'</small></button>').join('');
    drop.hidden=false;
    $$('#search-suggest .suggest-item').forEach((b,i)=>b.onmousedown=e=>{e.preventDefault();
      const it=items[i];
      if(it.fill){input.value=it.fill;input.focus();show()}
      else{input.value=it.label;saveRecentSearch(it.label);drop.hidden=true;runSearch(it.label)}});
  }
  input.addEventListener('focus',show);
  input.addEventListener('input',show);
  input.addEventListener('blur',()=>setTimeout(hideSuggest,150));
}
function showShortcutHelp(){
  let m=$('#shortcut-help');
  if(!m){m=document.createElement('div');m.id='shortcut-help';m.className='modal';
    m.innerHTML='<div class="compose-box settings-box"><div class="head">键盘快捷键 <button class="icon-btn" id="shortcut-help-close" aria-label="关闭">✕</button></div>'
      +'<div class="settings-body"><table class="shortcut-table">'
      +[['C','写邮件'],['/','搜索'],['J / K','下一封 / 上一封'],['Enter','打开选中邮件'],
        ['R','回复'],['A','回复全部'],['F','转发'],['#','删除'],['U','标为未读'],
        ['?','快捷键帮助'],['Esc','关闭 / 返回列表']]
        .map(r=>'<tr><td><kbd>'+r[0]+'</kbd></td><td>'+r[1]+'</td></tr>').join('')
      +'</table><p class="hint">在输入框打字时快捷键不会触发；Ctrl/Cmd 组合键保持浏览器原生功能。移动端：邮件左滑归档，右滑标已读/未读。</p></div></div>';
    document.body.appendChild(m);
    m.querySelector('#shortcut-help-close').onclick=()=>m.classList.remove('on');
    m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on')});}
  m.classList.add('on');
}
const __chunks={};
function loadChunk(name){
  if(__chunks[name])return __chunks[name];
  __chunks[name]=new Promise((res,rej)=>{
    const s=document.createElement('script');
    s.src='chunk-'+name+'.'+window.__appVersion+'.js';
    s.onload=()=>res();s.onerror=()=>{delete __chunks[name];rej(new Error('模块加载失败，请刷新重试'))};
    document.head.appendChild(s)});
  return __chunks[name];
}

window.__dtrosCtx={__real:{},$,esc,S,COLORS,authH,ah,clearToastTimers,toast,jmap,fmtTime,fmtFull,headerVal,sentInstant,fmtDuration,mailTimeDetail,fmtSize,addrName,addrText,colorOf,ICON_PATHS,ic,starIc,skeletonList,skeletonReading,emptyState,renderShell,ROLE_ORDER,ROLE_NAME,listTitle,updateTitle,closeReading,updateBadge,renderFolders,loadMailboxes,loadQuota,loadCategoryMails,loadMails,renderList,renderBatch,batchPatch,batchAction,batchMove,emptyBox,sanitizeHtml,bodyPrefetch,fetchMailBody,openMail,bodyHtml,bodyText,fmtRel,orgDomain,authResultsText,senderAuth,senderAuthPass,bimiSelectorOf,verifiedBadgeHtml,applyBimiBadges,hydrateVerifiedBadges,moveMailTo,renderReading,linkifyEscaped,plainParas,plainToHtml,htmlIsPlainConverted,renderBody,collectAttachments,attExt,attachmentsHtml,pdfCache,pdfLimit,pdfBlock,pdfAttachment,attachmentUrl,attachmentResponse,pdfTransfer,fetchAttBlob,saveBlob,CRC_TABLE,crc32,downloadAllAtts,pdfRoot,pdfModule,loadPreviewEngine,warmPdf,showFirstPage,previewProgress,activePreview,previewAtt,bindAttachments,downloadAtt,deleteMail,writeIcons,writeIcon,writeBtn,fmtBtn,addressRow,addressKinds,recipientValid,contactMatches,recipientBadge,setupAddressRow,addressMode,syncWriteFlags,writePopup,writeMode,resetComposer,savedSelection,bindWriteTools,bindComposer,composeKey,composeJob,openCompose,draftObj,scheduleDraft,saveDraft,loadSettings,openSettings,saveSettings,loadContacts,isTypingEl,onKeys,startEventSource,checkingNew,checkNewMail,pollNewMail,renderAtts,onFiles,uploadOne,uploadFiles,attachFiles,parseAddrs,splitRecipients,sendMail,richHtml,richText,applyTheme,toggleTheme,loadVacation,saveVacation,sieveEsc,parseRules,sieveCond,buildSieve,loadRules,sieveContent,renderRules,saveRules,addRule,deleteRule,toastAction,toastCountdown,extra,lsGet,lsSet,normEmail,dedupeAccounts,labelSlug,loadLocalFeatures,loadIdentities,curIdentity,renderViews,loadScheduled,cancelSubmission,toggleStar,applyLabel,labelChips,profileImages,photoBatch,profileCall,profileURL,showPhoto,fetchProfileBatch,contactPhoto,displayProfile,loadProfile,editProfilePhoto,renderAccountMenu,renderTemplateOptions,renderTemplatesSettings,cloudUpload,renderFileLinks,TR_LANG,mailPlainText,detectLangHeuristic,detectMailLang,trPrefs,trSetPref,translateMail,renderTranslateOffer,maybeTranslateBanner,showTranslated,aiAction,exportEml,importEmlFiles,exportVCard,importVCard,mdnRequester,sendMdn,renderRecoveryEmail,renderSecurity,renderDevices,deviceHeartbeat,renderAiStatus,addBlockWhite,addBlockWhiteForm,renderBlockWhite,b64uToBuf,bufToB64u,renderPasskeys,registerPasskey,renderAppPasswords,createAppPassword,renderLoginHistory,renderTrackStatus,parseUnsub,renderUnsub,snoozeWake,snoozeMail,loadSnoozed,pollSnooze,initRoundU,bindRoundU,renderRoundUSettings,parseSearch,CAT_DEFS,SOCIAL_DOMAINS,classifyMail,catActive,renderCatTabs,threadKey,rowUnsub,listAtts,hydrateAttNames,attChips,mailRowHtml,rowAction,bindMailRows,idbOpen,idbSet,idbGet,cacheListSnapshot,loadCachedList,cacheBody,queueKey,getQueue,setQueue,queueSend,renderQueueStatus,flushQueue,sendQueued,confNoticeText,loadGroups,refreshGroupDatalist,expandGroupAddrs,renderGroups,saveGroup,urlB64ToU8,renderPushStatus,enablePush,disablePush,testPush,renderAliases,createAlias,renderConfList,renderCalShare,genCalShare,revokeCalShare,trainSpam,renderSpamStats,proxyRemoteImages,$$,pendingImages};

})();
