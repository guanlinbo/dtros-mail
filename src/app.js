(()=>{
'use strict';
window.__appVersion='20261227cf';
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={email:'',pass:'',google:false,hasMore:false,totalKnown:false,session:null,accountId:'',mailboxes:[],byRole:{},curBox:null,mails:[],sel:null,query:'',pos:0,total:0,identity:null,composeAtts:[],loadImages:true,checked:new Set(),draftId:null,draftTimer:null,draftSaving:false,contacts:[],settings:{name:'',signature:''},knownInboxIds:new Set(),esFails:0,focusIdx:-1,contactCards:[],addressBookId:null,calMonth:new Date(),calEvents:[],calEditId:null,calEditInvited:false,sieveScripts:[],view:'box',identities:[],fromEmail:'',labels:[],templates:[],accounts:[],deviceId:'',aiConfigured:false,passkey:false,trackMap:{},snoozeIds:new Set(),cat:'primary',catLoading:false,catGen:0,displayLimit:50,catCounts:null,catUnread:null,catTotal:0,listLoading:false,threadMode:false,expandedThreads:new Set(),groups:[],privacyStats:null,bimiCache:{},bimiPending:new Set()};
const COLORS=['#1a73e8','#e8710a','#188038','#7b1fa2','#c5221f','#00838f','#5f6368'];
function authH(){return S.google?'':'Basic '+btoa(unescape(encodeURIComponent(S.email+':'+S.pass)))}
function ah(extra){const h=Object.assign({},extra||{});if(!S.google&&S.pass)h.Authorization=authH();return h}
function clearToastTimers(t){clearTimeout(t._timer);clearInterval(t._countTimer)}
function toast(m,ms=3200){const t=$('#toast');clearToastTimers(t);t.textContent=m;t.classList.add('on');t._timer=setTimeout(()=>t.classList.remove('on'),ms)}
async function jmap(calls,retried){
  let r;
  try{
    const ctl=('AbortController' in window)?new AbortController():null;
    const timer=ctl?setTimeout(()=>ctl.abort(),30000):null;
    r=await fetch(S.session.apiUrl,{method:'POST',headers:ah({'Content-Type':'application/json'}),signal:ctl?ctl.signal:undefined,
      body:JSON.stringify({using:['urn:ietf:params:jmap:core','urn:ietf:params:jmap:mail','urn:ietf:params:jmap:submission','urn:ietf:params:jmap:contacts','urn:ietf:params:jmap:calendars','urn:ietf:params:jmap:vacationresponse','urn:ietf:params:jmap:sieve','urn:ietf:params:jmap:mdn','urn:stalwart:jmap'],methodCalls:calls})});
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
/* ---- message details popover (Gmail-style: mailed-by / signed-by / TLS / on-behalf) ---- */
function hdrAll(m,name){name=name.toLowerCase();return (m.headers||[]).filter(h=>(h.name||'').toLowerCase()===name).map(h=>String(h.value||'').trim())}
function domOf(e){return String(e||'').toLowerCase().replace(/^.*@/,'').replace(/[>\s].*$/,'').replace(/\.$/,'')}
function mailOrigin(m){
  const ar=authResultsText(m).toLowerCase();
  const rp=(hdrAll(m,'return-path')[0]||'').replace(/[<>\s]/g,'');
  let mailedBy=rp&&rp.includes('@')?domOf(rp):'';
  if(!mailedBy){const mf=ar.match(/smtp\.mailfrom=(?:[^@\s;]*@)?([a-z0-9.-]+)/);if(mf)mailedBy=mf[1]}
  const signed=[];for(const x of ar.matchAll(/dkim=pass[^;]*?header\.(?:d|i)=@?([a-z0-9.-]+)/g)){const d=domOf(x[1]);if(d&&!signed.includes(d))signed.push(d)}
  /* the newest Received header is the one our own server added on arrival */
  const rcv=hdrAll(m,'received');let tls=null;
  const ext=rcv.find(r=>/\bwith\s+[a-z0-9]*smtp/i.test(r)&&!/\bwith\s+(esmtpsa|esmtpa|http)/i.test(r));
  if(ext){const v=(ext.match(/TLS ?v?1[._]?[0-3]/i)||[])[0];
    tls=/\bwith\s+(esmtps|utf8smtps|lmtps)\b/i.test(ext)||/\btls/i.test(ext)?{on:true,ver:v?v.toUpperCase().replace(/^TLS ?V?/,'TLS ').replace('_','.'):''}:{on:false}}
  const fromE=((m.from&&m.from[0]&&m.from[0].email)||'').toLowerCase(),fromOrg=orgDomain(domOf(fromE));
  const sender=(m.sender&&m.sender[0])||null;
  const behalf=sender&&sender.email&&sender.email.toLowerCase()!==fromE?sender:null;
  let via='';
  if(!behalf&&fromOrg){
    if(signed.length){if(!signed.some(d=>orgDomain(d)===fromOrg))via=signed[0]}
    else if(mailedBy&&orgDomain(mailedBy)!==fromOrg)via=mailedBy}
  return{mailedBy,signed,tls,behalf,via}}
function addrShort(a){const me=(S.email||'').toLowerCase();return (a||[]).map(x=>(x.email||'').toLowerCase()===me?'我':(x.name||x.email)).join('、')}
function fmtCnDate(iso){const d=new Date(iso);if(isNaN(d))return'';const p=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日 '+p(d.getHours())+':'+p(d.getMinutes())}
function mailDetailHtml(m){const o=mailOrigin(m),rows=[];
  const row=(k,v)=>{if(v)rows.push('<dt>'+k+'：</dt><dd>'+v+'</dd>')};
  const fmtA=a=>(a||[]).map(x=>x.name?'<b>'+esc(x.name)+'</b> <span class="md-e">&lt;'+esc(x.email)+'&gt;</span>':esc(x.email)).join('，<br>');
  row('发件人',fmtA(m.from));
  if(o.behalf)row('代发人',fmtA([o.behalf]));
  const rt=(m.replyTo||[]).filter(x=>x.email&&!(m.from||[]).some(f=>f.email===x.email));
  if(rt.length)row('回复',fmtA(rt));
  row('收件人',fmtA(m.to));row('抄送',fmtA(m.cc));row('密送',fmtA(m.bcc));
  const sent=sentInstant(m);row('日期',esc(fmtCnDate((sent||new Date(m.receivedAt)).toISOString())));
  row('主题',esc(m.subject||'(无主题)'));
  row('邮送域',esc(o.mailedBy));row('署域',esc(o.signed.join('，')));
  if(o.tls)row('安全性',o.tls.on?'<span class="md-sec on">'+ic('key')+' 标准加密 ('+esc(o.tls.ver||'TLS')+')</span>':'<span class="md-sec off">未加密：此邮件在传输到本服务器的途中没有使用 TLS</span>');
  const recv=m.receivedAt?new Date(m.receivedAt):null;
  if(sent&&recv&&!isNaN(recv)&&recv-sent>60000)row('投递耗时',esc(fmtDuration(recv-sent)));
  return '<dl class="md-grid">'+rows.join('')+'</dl>'}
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
const ICON_PATHS={pin:'M12 17v5M8 3h8l-1.5 6 3.5 4H6l3.5-4z',followup:'M9 7 4 12l5 5M4 12h9a7 7 0 0 1 7 7',userCheck:'M15 20c0-3-2.7-4.5-6-4.5S3 17 3 20M9 12.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM16 11l2 2 4-4',chevUp:'m6 15 6-6 6 6',chevDown:'m6 9 6 6 6-6',chevLeft:'m15 6-6 6 6 6',chevRight:'m9 6 6 6-6 6',columns:'M4 4h16v6H4zM4 14h16v6H4z',bag:'M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2',unsub:'M3 6h14v11H3zM3 7l7 5 7-5M17 15l4 4M21 15l-4 4',bookmark:'M6 3h12v18l-6-4-6 4z',copy:'M9 9h11v11H9zM5 15H4V4h11v1',
tune:'M4 7h9M17 7h3M13 5v4M4 12h3M11 12h9M7 10v4M4 17h11M19 17h1M15 15v4',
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


async function entBoot(){try{
  const me=await extra('/extra/policy/me');
  if(me.announcement&&!sessionStorage.getItem('dtros-announce-seen')){
    sessionStorage.setItem('dtros-announce-seen','1');toast('公告：'+me.announcement,10000)}
  if(me.pw_days_left!=null&&me.pw_days_left<=7)toast('密码将在 '+me.pw_days_left+' 天后到期，请尽快修改',8000);
  if(me.shared&&me.shared.length)toast('共享邮箱：'+me.shared.join('、')+'（来信会抄送到你邮箱）',6000);
  const who=await extra('/extra/admin/whoami').catch(()=>null);
  if(who&&who.admin&&!$('#admin-open')){
    const b=document.createElement('button');b.className='logout nav-btn';b.id='admin-open';b.title='管理员';
    b.innerHTML=ic('shield')+'<span>管理</span>';
    const cb=$('#contacts-open');if(cb)cb.parentNode.insertBefore(b,cb);
    b.onclick=()=>openAdmin();
  }
}catch(e){}}
function renderShell(){
  $('#app').innerHTML=`
  <div class="topbar"><button class="icon-btn" id="menu-btn" aria-label="文件夹">${ic('menu')}</button>
    <div class="logo"><span class="mark">D</span>DTROS Mail</div>
    <div class="search" style="position:relative">${ic('search')}<input id="q" autocomplete="off" placeholder="搜索邮件" aria-label="搜索邮件" title="支持 from: to: subject: has:attachment is:unread label: before: larger: newer_than: in:"><button type="button" class="icon-btn q-clear" id="q-clear" aria-label="清除搜索" title="清除搜索" hidden>${ic('x')}</button><button type="button" class="icon-btn q-tune" id="q-tune" aria-label="显示搜索选项" title="显示搜索选项" aria-expanded="false">${ic('tune')}</button></div>
    <div class="acct-wrap"><button class="avatar" id="avatar-btn" title="${esc(S.email)}（切换账号）">${esc((S.email[0]||'D').toUpperCase())}</button><div class="account-menu" id="account-menu" hidden></div></div>
    ${S.session?.dtrosAdmin===true?`<button class="logout nav-btn" id="admin-open" title="管理员">${ic('shield')}<span>管理</span></button>`:''}<button class="logout nav-btn" id="contacts-open">${ic('users')}<span>联系人</span></button><button class="logout nav-btn" id="calendar-open">${ic('calendar')}<span>日历</span></button><button class="icon-btn" id="theme-toggle" title="深色模式" aria-label="深色模式">${ic('moon')}</button><button class="logout nav-btn" id="settings-open" title="设置">${ic('gear')}<span>设置</span></button><button class="logout" id="logout">退出</button><button class="icon-btn" id="nav-more" aria-label="更多" title="更多" aria-haspopup="menu" aria-expanded="false">${ic('dots')}</button><div class="nav-menu" id="nav-menu" role="menu" hidden></div></div>
  <div class="panes">
    <div class="drawer-overlay" id="drawer-overlay" hidden></div>
    <aside class="folders" id="folders"><div class="drawer-head"><span>DTROS Mail</span><button class="icon-btn" id="drawer-close" aria-label="关闭文件夹">${ic('x')}</button></div><button class="compose-btn" id="compose-open">${ic('pen')}<span>写邮件</span></button>
      <div id="folder-list"></div><div id="view-list"></div><div class="quota" id="quota"></div></aside>
    <div class="list"><div class="list-head"><span id="list-title" style="font-size:16px;color:#1f2328;font-weight:700">收件箱</span>
      <span class="list-head-actions"><span id="list-count"></span> <button class="refresh" id="thread-toggle" title="按会话分组">会话：关</button> <button class="refresh" id="mark-all-read" title="把当前列表的未读邮件全部标为已读">全部已读</button> <button class="refresh" id="empty-box" hidden>清空</button> <span class="pager"><span class="pager-label" id="pager-label"></span><button id="pager-prev" title="上一页">‹</button><button id="pager-next" title="下一页">›</button></span> <button class="refresh" id="refresh">${ic('refresh')} 刷新</button></span></div>
      <div id="cat-tabs" class="cat-tabs" hidden></div><div id="offline-bar" class="offline-bar" hidden></div>
      <div class="batch" id="batch" hidden><span class="check-wrap"><input type="checkbox" id="check-all" title="全选"><button type="button" id="check-menu-btn" class="check-menu-btn" title="选择" aria-label="选择">▾</button><span class="check-menu" id="check-menu" hidden><button type="button" data-check="all">全部</button><button type="button" data-check="none">无</button><button type="button" data-check="read">已读</button><button type="button" data-check="unread">未读</button></span></span><span id="batch-n"></span>
      <button data-batch="read">标已读</button><button data-batch="unread">标未读</button><button data-batch="delete">删除</button>
      <select id="batch-move"><option value="">移动到…</option></select></div>
      <div id="mails"></div><button class="more" id="more" hidden>加载更多</button></div>
    <article class="reading" id="reading">${emptyState('mail','选择一封邮件查看','从左侧列表点开一封邮件，这里会显示正文')}</article>
  </div>
  <button class="compose-btn fab-compose" id="fab-compose" aria-label="写邮件">${ic('pen')}<span>写邮件</span></button>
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
          <label for="c-follow" class="pop-sub">如果没有收到回复，提醒我</label>
          <select id="c-follow"><option value="0">不提醒</option><option value="1">1 天后</option><option value="2">2 天后</option><option value="3">3 天后</option><option value="7">7 天后</option></select>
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

  <div class="modal st-modal" id="settings-modal"><div class="st-page" role="dialog" aria-modal="true" aria-label="设置">
    <header class="st-head"><button id="settings-close" class="icon-btn st-back" aria-label="返回邮箱" title="返回邮箱">${ic('back')}</button><h1>设置</h1></header>
    <nav class="st-tabs" role="tablist" aria-label="设置分类">
      <button role="tab" data-st-tab="general" class="on">常规</button><button role="tab" data-st-tab="labels">标签</button><button role="tab" data-st-tab="client">客户端设置</button><button role="tab" data-st-tab="filters">收件与过滤</button><button role="tab" data-st-tab="privacy">别名与隐私</button><button role="tab" data-st-tab="security">账号安全</button><button role="tab" data-st-tab="notify">通知与离线</button><button role="tab" data-st-tab="advanced">高级</button>
    </nav>
    <div class="st-body settings-body">

    <section class="st-panel on" data-st-panel="general" role="tabpanel">
      <div class="st-row"><div class="st-l"><b>个人头像</b><small>显示在邮箱右上角和联系人里</small></div><div class="st-c"><button class="mini-btn" id="photo-settings">${ic('users')} 更换个人头像</button></div></div>
      <div class="st-row"><div class="st-l"><b>显示名称</b><small>收件人看到的发件人名称，会同步到邮箱身份</small></div><div class="st-c"><input id="set-name" class="st-in" placeholder="发件人名称"></div></div>
      <div class="st-row"><div class="st-l"><b>签名</b><small>写邮件时自动带入；保存在本机浏览器并同步为身份签名</small></div><div class="st-c"><textarea id="set-sig" class="st-in" rows="5" placeholder="--&#10;你的签名"></textarea></div></div>
      <div class="st-row"><div class="st-l"><b>列表密度</b><small>修改后立即生效</small></div><div class="st-c"><select id="density-sel" class="st-in st-sel"><option value="comfortable">舒适</option><option value="compact">紧凑</option></select></div></div>
      <div class="st-row"><div class="st-l"><b>撤销发送</b><small>点「发送」后，可在这段时间内撤回</small></div><div class="st-c"><select id="set-undo" class="st-in st-sel"><option value="5">5 秒</option><option value="10">10 秒</option><option value="20">20 秒</option><option value="30">30 秒</option></select></div></div>
      <div class="st-row"><div class="st-l"><b>外观</b><small>浅色或深色界面</small></div><div class="st-c"><div class="st-seg" id="st-theme"><button data-theme="light">${ic('sun')} 浅色</button><button data-theme="dark">${ic('moon')} 深色</button></div></div></div>
      <div class="st-row"><div class="st-l"><b>键盘快捷键</b><small>不在输入框里时可用</small></div><div class="st-c"><div class="st-keys">
        <span><kbd>C</kbd>写邮件</span><span><kbd>/</kbd>搜索</span><span><kbd>J</kbd><kbd>K</kbd>下一封 / 上一封</span><span><kbd>Enter</kbd>打开</span><span><kbd>R</kbd>回复</span><span><kbd>A</kbd>回复全部</span><span><kbd>F</kbd>转发</span><span><kbd>#</kbd>删除</span><span><kbd>U</kbd>标为未读</span><span><kbd>?</kbd>快捷键帮助</span><span><kbd>Esc</kbd>关闭</span></div></div></div>
      <div class="st-foot"><button class="send" id="settings-save">保存更改</button><button class="logout" id="st-cancel">取消</button></div>
    </section>

    <section class="st-panel st-wide" data-st-panel="labels" role="tabpanel" hidden><div id="st-labels"><p class="st-empty">加载中…</p></div></section>

    <section class="st-panel" data-st-panel="client" role="tabpanel" hidden>
      <div class="st-hero">${ic('mail')}<div><b>用邮件客户端收发 DTROS Mail</b><small>支持 Outlook、Apple 邮件、Thunderbird、Foxmail、手机自带邮件 App 等任何 IMAP / SMTP 客户端。建议为每个客户端单独创建专用密码，不要直接填写登录密码。</small></div></div>
      <div class="st-row"><div class="st-l"><b>配置帮助</b><small>在客户端里手动配置时填写以下信息</small></div><div class="st-c">
        <div class="st-tw"><table class="st-table"><thead><tr><th>服务</th><th>服务器地址</th><th>SSL/TLS 端口</th><th>STARTTLS 端口</th></tr></thead><tbody>
          <tr><td><b>IMAP</b>（收信）</td><td><code>mail.example.org</code></td><td>993</td><td>143</td></tr>
          <tr><td><b>SMTP</b>（发信）</td><td><code>mail.example.org</code></td><td>465</td><td>587</td></tr>
          <tr><td><b>ManageSieve</b>（过滤规则）</td><td><code>mail.example.org</code></td><td>—</td><td>4190</td></tr>
          <tr><td><b>POP3</b></td><td colspan="3" class="st-muted">暂不提供，请使用 IMAP</td></tr>
        </tbody></table></div>
        <dl class="st-dl"><dt>用户名</dt><dd>完整邮箱地址，如 <code id="st-user-email">name@example.org</code> <button class="mini-btn" id="st-copy-user">复制</button></dd>
          <dt>密码</dt><dd>下方创建的专用密码（推荐），或邮箱登录密码</dd>
          <dt>JMAP</dt><dd><code>https://mail.example.com/.well-known/jmap</code></dd>
          <dt>安全</dt><dd>所有端口都使用 *.example.org 证书加密（Let's Encrypt），不支持明文登录</dd></dl>
      </div></div>
      <div class="st-row"><div class="st-l"><b>专用密码</b><small>专门给第三方客户端用的独立密码，可以单独撤销，不影响登录密码。创建后只显示一次。</small></div><div class="st-c">
        <div id="apppw-list" class="hint">加载中…</div>
        <button class="st-add" id="st-apppw-toggle">+ 新建专用密码</button>
        <div class="st-inline" id="st-apppw-form" hidden><input id="apppw-name" class="st-in" placeholder="名称，例如：手机邮件 App"><button class="send" id="apppw-create">创建</button><button class="logout" id="st-apppw-cancel">取消</button></div>
        <div id="apppw-new"></div>
      </div></div>
    </section>

    <section class="st-panel" data-st-panel="filters" role="tabpanel" hidden>
      <div class="st-row"><div class="st-l"><b>过滤规则</b><small>保存在服务器 Sieve 脚本 dtros-rules，收信时自动执行</small></div><div class="st-c">
        <div id="rule-list" class="hint">加载中…</div>
        <div class="st-form"><label>规则名称<input id="rule-name" placeholder="例如：账单归档"></label><label>发件人包含<input id="rule-from" placeholder="billing@example.com"></label>
          <label>主题包含<input id="rule-subj" placeholder="可选"></label><label>动作<select id="rule-action"><option value="archive">移到归档</option><option value="trash">移到已删除</option><option value="junk">移到垃圾邮件</option><option value="read">标为已读</option><option value="discard">直接丢弃</option></select></label></div>
        <button class="send" id="rule-add">添加规则</button></div></div>
      <div class="st-row"><div class="st-l"><b>黑名单 / 白名单</b><small>白名单优先：直接进收件箱，并跳过后续规则</small></div><div class="st-c">
        <div id="bw-list" class="hint">加载中…</div>
        <div class="st-form"><label>类型<select id="bw-kind"><option value="black">黑名单</option><option value="white">白名单</option></select></label>
          <label>匹配方式<select id="bw-match"><option value="is">发件人邮箱等于</option><option value="domain">发件人域名等于</option><option value="contains">发件人包含</option></select></label>
          <label>邮箱或域名<input id="bw-value" placeholder="spam@example.com 或 example.com"></label>
          <label>黑名单动作<select id="bw-action"><option value="junk">移到垃圾邮件</option><option value="trash">移到已删除</option><option value="discard">直接丢弃</option></select></label></div>
        <button class="send" id="bw-add">添加</button></div></div>
      <div class="st-row"><div class="st-l"><b>假期自动回复</b><small>在设定时间内自动回复来信</small></div><div class="st-c">
        <label class="st-check"><input type="checkbox" id="vac-on"> 开启自动回复</label>
        <div class="st-form"><label>开始<input type="datetime-local" id="vac-from"></label><label>结束<input type="datetime-local" id="vac-to"></label></div>
        <div class="st-form one"><label>主题<input id="vac-subj" placeholder="我正在休假"></label><label>内容<textarea id="vac-body" rows="4" placeholder="收到你的邮件，我会在假期结束后回复。"></textarea></label></div>
        <button class="send" id="vac-save">保存自动回复</button></div></div>
      <div class="st-row"><div class="st-l"><b>垃圾邮件学习</b><small>标记垃圾 / 非垃圾会训练分类器</small></div><div class="st-c"><p class="hint" id="spam-stats">加载中…</p></div></div>
    </section>

    <section class="st-panel" data-st-panel="privacy" role="tabpanel" hidden>
      <div class="st-row"><div class="st-l"><b>隐藏邮箱</b><small>随机别名收信会进你的收件箱，也能作为发件身份；停用后拒收。最多 50 个。</small></div><div class="st-c">
        <div id="alias-list" class="hint">加载中…</div>
        <div class="st-inline"><input id="alias-label" class="st-in" placeholder="用途备注（可选），例如：某购物网站"><button class="send" id="alias-create">生成随机别名</button></div></div></div>
      <div class="st-row"><div class="st-l"><b>机密邮件</b><small>你发出的机密邮件，可随时撤销</small></div><div class="st-c"><div id="conf-list" class="hint">加载中…</div><button class="mini-btn" id="conf-refresh">${ic('refresh')} 刷新列表</button></div></div>
      <div class="st-row"><div class="st-l"><b>云链接文件</b><small>以链接形式发送的大附件</small></div><div class="st-c"><div id="file-list" class="hint"></div></div></div>
    </section>

    <section class="st-panel" data-st-panel="security" role="tabpanel" hidden>
      <div class="st-row"><div class="st-l"><b>登录密码</b><small>修改后，其他设备上的网页登录会全部下线；当前设备保持登录。邮件客户端请改用专用密码。</small></div><div class="st-c">
        <button class="mini-btn" id="st-pw-toggle">${ic('key')} 修改密码</button>
        <form class="st-form one" id="st-pw-form" autocomplete="on" hidden>
          <input type="text" name="username" id="st-pw-user" autocomplete="username" tabindex="-1" aria-hidden="true" readonly style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none">
          <label>当前密码<input type="password" id="st-pw-cur" autocomplete="current-password"></label>
          <label>新密码<input type="password" id="st-pw-new" autocomplete="new-password" minlength="12" placeholder="至少 12 位"></label>
          <label>确认新密码<input type="password" id="st-pw-new2" autocomplete="new-password"></label>
          <div class="st-btns"><button type="button" class="send" id="st-pw-save">确认修改</button><button type="button" class="logout" id="st-pw-cancel">取消</button><span class="st-muted" id="st-pw-msg" role="status"></span></div>
        </form></div></div>
      <div class="st-row"><div class="st-l"><b>安全邮箱</b><small>忘记密码时，重置码只发到这个邮箱</small></div><div class="st-c"><div id="recovery-box" class="hint">加载中…</div></div></div>
      <div class="st-row"><div class="st-l"><b>两步验证（TOTP）</b><small>网页登录需要密码 + 验证器动态码</small></div><div class="st-c"><div id="security-box"></div></div></div>
      <div class="st-row"><div class="st-l"><b>Passkey</b><small>用指纹、面容或安全密钥无密码登录。需要先用密码登录后注册。</small></div><div class="st-c"><div id="passkey-list" class="hint"></div><button class="send" id="pk-register">注册 Passkey</button></div></div>
      <div class="st-row"><div class="st-l"><b>登录设备</b><small>下线后该设备的网页登录立即失效；IMAP/SMTP 客户端需改密码或撤销专用密码</small></div><div class="st-c"><div id="device-list" class="hint"></div></div></div>
      <div class="st-row"><div class="st-l"><b>登录历史</b><small>最近的登录记录</small></div><div class="st-c"><div id="login-history" class="hint">加载中…</div></div></div>
    </section>

    <section class="st-panel" data-st-panel="notify" role="tabpanel" hidden>
      <div class="st-row"><div class="st-l"><b>新邮件推送</b><small>新邮件到达时由服务器通过浏览器推送提醒；iPhone 需先把本站添加到主屏幕</small></div><div class="st-c">
        <p class="hint" id="push-status">加载中…</p>
        <div class="st-btns"><button class="send" id="push-enable">开启推送通知</button><button class="mini-btn" id="push-test">发送测试推送</button><button class="mini-btn" id="push-disable">关闭推送</button></div></div></div>
      <div class="st-row"><div class="st-l"><b>离线</b><small>离线时发送的邮件会排队，联网后自动发出</small></div><div class="st-c"><p class="hint" id="queue-status">加载中…</p><button class="mini-btn" id="queue-flush">${ic('refresh')} 立即同步离线队列</button></div></div>
    </section>

    <section class="st-panel" data-st-panel="advanced" role="tabpanel" hidden>
      <div class="st-row"><div class="st-l"><b>邮件模板</b><small>在写信窗口点「存为模板」添加</small></div><div class="st-c"><div id="template-list" class="hint"></div></div></div>
      <div class="st-row"><div class="st-l"><b>导入 / 导出</b><small>导入 .eml 到当前文件夹；读信页可导出单封 .eml；联系人可在联系人页导入导出 vCard</small></div><div class="st-c"><label class="mini-btn opt-link">${ic('download')} 导入 .eml<input type="file" id="import-eml" accept=".eml,message/rfc822" multiple hidden></label></div></div>
      <div class="st-row"><div class="st-l"><b>AI</b><small>AI 摘要与写信润色</small></div><div class="st-c"><p class="hint" id="ai-status">检测中…</p></div></div>
    </section>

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
  $('#logout').onclick=async ev=>{if(ev.currentTarget.disabled)return;ev.currentTarget.disabled=true;try{localStorage.removeItem('dtros-app2-auth');sessionStorage.removeItem('dtros-app2-auth');localStorage.removeItem('dtros-has-session')}catch(e){}try{await fetch('/extra/auth/logout',{method:'POST',credentials:'same-origin'})}catch(e){}if(S.google)try{await fetch('/google-oauth/logout',{method:'POST'})}catch(e){}location.reload()};
  const setDrawer=open=>{const f=$('#folders'),ov=$('#drawer-overlay');if(!f)return;f.classList.toggle('open',open);if(ov)ov.hidden=!open;$('#menu-btn')?.setAttribute('aria-expanded',open?'true':'false');document.body.classList.toggle('drawer-open',open)};
  window.__closeDrawer=()=>setDrawer(false);
  $('#menu-btn').onclick=()=>setDrawer(!$('#folders').classList.contains('open'));
  $('#drawer-overlay').onclick=()=>setDrawer(false);
  $('#drawer-close').onclick=()=>setDrawer(false);
  let __touchX=null,__touchY=null;
  $('#folders').addEventListener('touchstart',e=>{const t=e.changedTouches[0];__touchX=t.clientX;__touchY=t.clientY},{passive:true});
  $('#folders').addEventListener('touchend',e=>{if(__touchX==null)return;const t=e.changedTouches[0];if(t.clientX-__touchX<-50&&Math.abs(t.clientY-__touchY)<80)setDrawer(false);__touchX=__touchY=null},{passive:true});
  $('#refresh').onclick=async()=>{try{localStorage.removeItem('dtros-catcounts-'+S.email)}catch(e){}
    await loadMailboxes().catch(()=>{});loadMails(true)};
  $('#more').onclick=()=>loadMails(false);
  const listScrollEl=document.querySelector('.list');
  if(listScrollEl)listScrollEl.addEventListener('scroll',()=>{
    if(S.hasMore&&!S.listLoading&&listScrollEl.scrollTop+listScrollEl.clientHeight>listScrollEl.scrollHeight-600)
      loadMails(false)},{passive:true});
  let qt;const runSearch=v=>{S.query=v.trim();closeReading();syncSearchUi();loadMails(true)};
  $('#q-tune').onclick=e=>{e.stopPropagation();const p=$('#adv-search');if(p&&!p.hidden)closeAdvSearch();else openAdvSearch()};
  $('#q-clear').onclick=()=>{$('#q').value='';clearTimeout(qt);doSearch('');$('#q').focus()};
  document.addEventListener('mousedown',e=>{const p=$('#adv-search');if(p&&!p.hidden&&!p.contains(e.target)&&!e.target.closest('#q-tune'))closeAdvSearch()});
  initSearchChips();
  const autofilled=el=>{try{return el.matches(':autofill')}catch(e){try{return el.matches(':-webkit-autofill')}catch(e2){return false}}};
  $('#q').addEventListener('input',e=>{clearTimeout(qt);
    if(autofilled(e.target)||(e.inputType===undefined&&document.activeElement!==e.target)){e.target.value='';syncSearchUi();return}
    qt=setTimeout(()=>runSearch(e.target.value),450)});
  $('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(qt);saveRecentSearch(e.target.value);hideSuggest();runSearch(e.target.value)}
    else if(e.key==='Escape'&&e.target.value){e.target.value='';clearTimeout(qt);hideSuggest();runSearch('')}});
  initSuggest(runSearch);applyDensity();
  const dsel=$('#density-sel');if(dsel){dsel.value=localStorage.getItem('dtros-density')||'comfortable';
    dsel.onchange=()=>{try{localStorage.setItem('dtros-density',dsel.value)}catch(e){}applyDensity()}}
  $('#compose-open').onclick=()=>{window.__closeDrawer&&window.__closeDrawer();openCompose()};
  $('#fab-compose').onclick=()=>openCompose();
  {const L=$('.list'),F=$('#fab-compose');let y0=0;if(L&&F)L.addEventListener('scroll',()=>{const y=L.scrollTop;if(Math.abs(y-y0)<8)return;F.classList.toggle('mini',y>y0&&y>40);y0=y},{passive:true})}
  bindComposer();
  $('#c-file').addEventListener('change',onFiles);

  $('#settings-open').onclick=openSettings;
  $('#settings-close').onclick=()=>$('#settings-modal').classList.remove('on');initSettingsPage();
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
  $('#check-all').onchange=e=>{const pool=S.mails;S.checked=new Set(e.target.checked?pool.map(m=>m.id):[]);renderList()};
   const cmb=$('#check-menu-btn'),cm=$('#check-menu');
   if(cmb&&cm){cmb.onclick=e=>{e.stopPropagation();cm.hidden=!cm.hidden};
     document.addEventListener('click',()=>{cm.hidden=true});
     cm.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>{
       const pool=S.mails,k=b.dataset.check;
       S.checked=new Set(k==='all'?pool.map(m=>m.id):k==='none'?[]:pool.filter(m=>k==='read'?!!(m.keywords&&m.keywords.$seen):!(m.keywords&&m.keywords.$seen)).map(m=>m.id));
       cm.hidden=true;renderList()});}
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
function closeReading(){const app=$('#app');if(app)app.classList.remove('reading-open');updateTitle()}
function updateBadge(){const inbox=S.byRole.inbox,n=inbox?inbox.unreadEmails||0:0;
  updateTitle();
  let link=document.querySelector('link[rel="icon"]');if(!link){link=document.createElement('link');link.rel='icon';document.head.appendChild(link)}
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.fillStyle='#1a73e8';x.beginPath();x.roundRect(0,0,64,64,14);x.fill();x.fillStyle='#fff';x.font='bold 36px Arial';x.textAlign='center';x.fillText('D',32,45);
  if(n){x.fillStyle='#d93025';x.beginPath();x.arc(50,14,13,0,7);x.fill();x.fillStyle='#fff';x.font='bold 15px Arial';x.fillText(n>9?'9+':String(n),50,19)}
  link.href=c.toDataURL();}
/* ---- sidebar / category visibility (settings > 标签) ---- */
function visPrefs(){if(!S.vis||S.vis._for!==S.email){const v=lsGet('dtros-vis-'+S.email,{})||{};
  S.vis={_for:S.email,box:v.box||{},view:v.view||{},cat:v.cat||{},label:v.label||{}}}return S.vis}
function visSave(){const v=visPrefs();lsSet('dtros-vis-'+S.email,{box:v.box,view:v.view,cat:v.cat,label:v.label})}
function boxShown(m){if(m.role==='inbox'||(S.view==='box'&&S.curBox&&S.curBox.id===m.id))return true;
  const md=visPrefs().box[m.id]||'show';return md==='show'||(md==='unread'&&(m.unreadEmails||0)>0)}
function viewShown(k){return S.view===k||(visPrefs().view[k]||'show')==='show'}
function labelShown(l){return S.view==='label:'+l.slug||(visPrefs().label[l.slug]||'show')==='show'}
function catOn(c){return c==='primary'||(visPrefs().cat[c]||'show')==='show'}
function renderFolders(){
  const sorted=S.mailboxes.filter(m=>m.name!=='Snoozed').sort((a,b)=>{
    const ia=ROLE_ORDER.indexOf(a.role),ib=ROLE_ORDER.indexOf(b.role);
    return (ia<0?99:ia)-(ib<0?99:ib)||a.name.localeCompare(b.name)});
  const FIC={inbox:'inbox',sent:'send',drafts:'draft',junk:'junk',trash:'trash',archive:'archive'};
  $('#folder-list').innerHTML=sorted.filter(boxShown).map(m=>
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
/* accounts created without an Archive folder: make one on first archive instead of failing */
async function ensureArchive(){
  if(S.byRole.archive)return S.byRole.archive;
  const named=S.mailboxes.find(b=>!b.role&&/^(archive|archives|归档)$/i.test((b.name||'').trim()));if(named)return named;
  const [r]=await jmap([['Mailbox/set',{accountId:S.accountId,create:{a:{name:'Archive',role:'archive'}}},'0']]);
  const id=r.created&&r.created.a&&r.created.a.id;
  if(!id)throw new Error('无法创建归档文件夹：'+((r.notCreated&&r.notCreated.a&&r.notCreated.a.description)||'未知错误'));
  await loadMailboxes();return S.byRole.archive||S.mailboxes.find(b=>b.id===id)}
async function loadQuota(){
  try{
    const r=await fetch(S.session.apiUrl,{method:'POST',headers:ah({'Content-Type':'application/json'}),
      body:JSON.stringify({using:['urn:ietf:params:jmap:core','urn:ietf:params:jmap:quota'],
        methodCalls:[['Quota/get',{accountId:S.accountId},'0']]})});
    const j=await r.json();const q=j.methodResponses[0][1].list?.find(x=>x.resourceType==='octets')||j.methodResponses[0][1].list?.[0];
    if(q&&q.hardLimit){const pct=Math.min(100,q.used/q.hardLimit*100);
      $('#quota').innerHTML=`${fmtSize(q.used)} / ${fmtSize(q.hardLimit)}<div class="bar"><i style="width:${pct}%"></i></div>邮箱空间`;return}
  }catch(e){}
  try{
    const [,q]=await jmap([['Email/query',{accountId:S.accountId,filter:{},limit:1,calculateTotal:true},'0']]);
    if((q.total??0)<=2000&&q.total){
      const [qq]=await jmap([['Email/query',{accountId:S.accountId,filter:{},limit:2000},'0']]);
      const ids=qq.ids||[];
      let used=0;
      for(let i=0;i<ids.length;i+=200){
        const [g]=await jmap([['Email/get',{accountId:S.accountId,ids:ids.slice(i,i+200),properties:['size']},'0']]);
        for(const m of g.list||[])used+=m.size||0;
      }
      const hard=20*1073741824,pct=Math.min(100,used/hard*100);
      $('#quota').innerHTML=`${fmtSize(used)} / 20 GB<div class="bar"><i style="width:${pct}%"></i></div>邮箱空间`;return;
    }
  }catch(e){}
  $('#quota').innerHTML='20 GB 邮箱空间';
}
/* Category predicates pushed to the server (JMAP from/subject search).
   Stalwart does not index arbitrary headers by default, so List-Unsubscribe
   cannot be a filter condition; sender/subject patterns stand in for it.
   The four category filters are disjoint and sum to the inbox total. */
function catFilter(cat){
  if(cat==='primary'&&!['social','promotions','updates'].every(catOn)){
    const vis=['social','promotions','updates'].filter(catOn);
    return {operator:'NOT',conditions:[{operator:'OR',conditions:vis.map(catFilter)}]}}
  const OR=cs=>({operator:'OR',conditions:cs});
  const AND=cs=>({operator:'AND',conditions:cs});
  const NOT=c=>({operator:'NOT',conditions:[c]});
  const subj=ts=>OR(ts.map(t=>({subject:t})));
  const frm=ts=>OR(ts.map(t=>({from:t})));
  const SOC=OR([frm(SOCIAL_DOMAINS),subj(['好友','关注','点赞','评论了','mentioned you','new follower','friend request','invited you'])]);
  const U1=subj(['newsletter','新闻通讯','周刊','月刊','weekly digest','daily digest']);
  const P=OR([subj(['促销','优惠','折扣','秒杀','限时','特价','sale','discount','coupon','shop now','buy now']),frm(['marketing@','promo@','offers@','news@'])]);
  const U2=OR([frm(['no-reply','noreply','notification','alerts@','notify']),subj(['验证码','账单','订单','发货','物流','receipt','invoice','statement','security alert','登录提醒','verify','confirmation','booking','itinerary'])]);
  if(cat==='social')return SOC;
  if(cat==='promotions')return AND([NOT(SOC),NOT(U1),P]);
  if(cat==='updates')return AND([NOT(SOC),OR([U1,AND([NOT(P),U2])])]);
  return AND([NOT(SOC),NOT(U1),NOT(P),NOT(U2)]);
}
function catCountsCache(){
  try{const c=JSON.parse(localStorage.getItem('dtros-catcounts-'+S.email)||'null');
    if(c&&c.total===(S.curBox.totalEmails||0)&&Date.now()-c.ts<600000)return c}catch(e){}
  return null;
}
function applyCatCounts(res,total,unreadTotal){
  const cats=['social','promotions','updates'],counts={},unread={};
  cats.forEach((c,i)=>{counts[c]=res[i].total||0;unread[c]=res[i+3].total||0});
  const on=cats.filter(catOn);counts.primary=Math.max(0,total-on.reduce((n,c)=>n+counts[c],0));
  unread.primary=Math.max(0,unreadTotal-on.reduce((n,c)=>n+unread[c],0));
  S.catCounts=counts;S.catUnread=unread;
  try{localStorage.setItem('dtros-catcounts-'+S.email,JSON.stringify({total,ts:Date.now(),counts,unread}))}catch(e){}
}
async function loadCategoryMails(reset){if(!catOn(S.cat))S.cat='primary';
  $('#list-title').textContent=ROLE_NAME[S.curBox?.role]||S.curBox?.name||'收件箱';
  if(S.listLoading&&!reset)return;
  const gen=reset?++S.catGen:S.catGen;
  if(reset){S.pos=0;S.mails=[];S.displayLimit=50;S.hasMore=false;
    if(!S.mails.length)$('#mails').innerHTML=skeletonList();}
  S.listLoading=true;S.catLoading=true;renderCatTabs();
  const props=['id','threadId','mailboxIds','keywords','receivedAt','from','to','subject','preview','hasAttachment','attachments','bodyStructure','header:List-Unsubscribe','header:Authentication-Results:asText','header:BIMI-Selector:asText'];
  const boxId=S.curBox.id,total=S.curBox.totalEmails||0,unreadTotal=S.curBox.unreadEmails||0;
  const calls=[];let countCalls=0;
  if(reset){
    const cached=catCountsCache();
    if(cached){S.catCounts=cached.counts;S.catUnread=cached.unread}
    else{for(const c of['social','promotions','updates'])
        calls.push(['Email/query',{accountId:S.accountId,filter:{operator:'AND',conditions:[{inMailbox:boxId},catFilter(c)]},limit:1,calculateTotal:true},'c'+countCalls++]);
      for(const c of['social','promotions','updates'])
        calls.push(['Email/query',{accountId:S.accountId,filter:{operator:'AND',conditions:[{inMailbox:boxId},{notKeyword:'$seen'},catFilter(c)]},limit:1,calculateTotal:true},'c'+countCalls++]);}
  }
  const listIdx=String(countCalls);
  calls.push(['Email/query',{accountId:S.accountId,filter:{operator:'AND',conditions:[{inMailbox:boxId},catFilter(S.cat)]},sort:[{property:'receivedAt',isAscending:false}],position:S.pos,limit:50,calculateTotal:true},listIdx]);
  calls.push(['Email/get',{accountId:S.accountId,'#ids':{resultOf:listIdx,name:'Email/query',path:'/ids'},properties:props},'g']);
  try{
    const res=await jmap(calls);
    if(gen!==S.catGen)return;
    if(countCalls)applyCatCounts(res.slice(0,6),total,unreadTotal);
    const q=res[countCalls],g=res[countCalls+1];
    S.totalKnown=q.total!=null;S.catTotal=q.total??(S.pos+(q.ids||[]).length);S.total=S.catTotal;
    const byId={};for(const m of g.list||[])byId[m.id]=m;
    const seen=new Set(S.mails.map(m=>m.id));
    for(const id of q.ids||[]){const m=byId[id];if(m&&!seen.has(id)){seen.add(id);S.mails.push(m)}}
    S.pos+=(q.ids||[]).length;
    S.hasMore=S.totalKnown?S.pos<S.catTotal:(q.ids||[]).length>=50;
    S.catLoading=false;S.listLoading=false;
    const ob=$('#offline-bar');if(ob)ob.hidden=true;
    renderList();cacheListSnapshot();
  }catch(e){
    if(gen!==S.catGen)return;
    S.catLoading=false;S.listLoading=false;
    if(reset&&await loadCachedList())return;
    renderCatTabs();$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>';
  }
}
async function loadMails(reset){
  if(reset)S.pinned=undefined;
  if(!S.query&&SPECIAL_VIEWS.includes(S.view)){S.listLoading=false;S.checked.clear();
    return S.view==='split'?loadSplit():S.view==='followup'?loadFollowups():S.view==='subs'?loadSubs():loadScreen()}
  if(catActive())return loadCategoryMails(reset);
  if(S.listLoading&&!reset)return;S.listLoading=true;
  S.catGen++;S.catLoading=false;
  if(reset){S.pos=0;S.mails=[];S.displayLimit=50}
  $('#list-title').textContent=S.query?'搜索结果':S.view==='purchases'?'购物与账单':S.view==='star'?'星标邮件':S.view.startsWith('label:')?('标签：'+(S.labels.find(l=>l.slug===S.view.slice(6))?.name||'')):(ROLE_NAME[S.curBox?.role]||S.curBox?.name||'');
  if(!S.mails.length)$('#mails').innerHTML=skeletonList();
  const filter=S.query?parseSearch(S.query):S.view==='purchases'?purchasesFilter():S.view==='star'?{hasKeyword:'$flagged'}:S.view.startsWith('label:')?{hasKeyword:labelKw(S.view.slice(6))}:{inMailbox:S.curBox.id};
  try{
    const [q,g]=await jmap([
      ['Email/query',{accountId:S.accountId,filter,sort:[{property:'receivedAt',isAscending:false}],
        position:S.pos,limit:50,calculateTotal:true},'0'],
      ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},
        properties:['id','threadId','mailboxIds','keywords','receivedAt','size','from','to','subject','preview','hasAttachment','attachments','bodyStructure','header:List-Unsubscribe','header:Authentication-Results:asText','header:BIMI-Selector:asText']},'1']]);
    S.totalKnown=q.total!=null;S.total=q.total??(S.pos+(q.ids||[]).length);S.pos+=(q.ids||[]).length;S.hasMore=S.totalKnown?S.pos<S.total:(q.ids||[]).length>=50;
    const byId={};for(const m of g.list||[])byId[m.id]=m;
    S.mails=S.mails.concat((q.ids||[]).map(id=>byId[id]).filter(Boolean));
    const ob=$('#offline-bar');if(ob)ob.hidden=true;
    S.listLoading=false;renderList();cacheListSnapshot();
    if(S.curBox&&S.curBox.role==='sent')extra('/extra/track/list').then(j=>{S.trackMap=j.items||{};renderList()}).catch(()=>{});
  }catch(e){S.listLoading=false;if(reset&&await loadCachedList())return;$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}
}
function renderList(){
  const listEl=document.querySelector('.list'),keepScroll=listEl?listEl.scrollTop:0;
  renderCatTabs();renderSearchChips();
  {const mar=$('#mark-all-read');if(mar)mar.hidden=!curListFilter()}
  if(!S.query&&['split','subs','screen'].includes(S.view)){$('#more').hidden=true;renderBatch();
    if(S.view==='split')renderSplit();else if(S.view==='subs')renderSubs();else renderScreen();return}
  if(!S.query&&S.view==='followup'&&!S.mails.length){$('#list-count').textContent='';$('#more').hidden=true;
    $('#mails').innerHTML=emptyState('followup','没有需要跟进的邮件','写邮件时点「定时发送」旁的时钟，选「如果没有收到回复，提醒我」');renderBatch();return}
  const pinIds=applyPinned();
  const mails=S.mails;
  const shown=mails;
  hydrateAttNames(shown);
  $('#list-count').textContent=catActive()
    ?('共 '+(S.curBox.totalEmails||0)+' 封 · 本类 '+(S.totalKnown?S.catTotal:mails.length)+' 封')
    :(S.totalKnown?'共 '+S.total+' 封':'已加载 '+S.mails.length+' 封');
  if(S.threadMode)$('#list-count').textContent+=' · 会话模式';
  const moreBtn=$('#more');
  moreBtn.hidden=!S.hasMore;
  moreBtn.textContent=S.listLoading?'加载中…':('加载更多（已显示 '+mails.length+' / '+(catActive()?S.catTotal:S.total)+'）');
  if(!mails.length){$('#mails').innerHTML=S.query?emptyState('search','没有找到相关邮件','试试 from:发件人 subject:主题 is:unread has:attachment 等搜索语法')
    :catActive()&&(S.curBox.totalEmails||0)>0?emptyState('inbox','这一类暂时没有邮件',S.cat&&S.cat!=='primary'?'切换到「主要」或其他分类看看':'其他分类里还有邮件')
    :emptyState('inbox','这里没有邮件','新邮件到达后会出现在这里');renderBatch();return}
  if(S.threadMode){
    const tidCount={};for(const m of shown)if(m.threadId)tidCount[m.threadId]=(tidCount[m.threadId]||0)+1;
    const effKey=m=>(m.threadId&&tidCount[m.threadId]>1)?'t:'+m.threadId:threadKey({...m,threadId:null});
    const groups=new Map();
    for(const m of shown){const k=effKey(m);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
    let html='';
    for(const [k,list] of groups){
      const head=list[0],unreadN=list.filter(m=>!(m.keywords&&m.keywords.$seen)).length;
      const expanded=S.expandedThreads.has(k);
      html+=mailRowHtml(head,{count:list.length,unreadN,key:k,expanded});
      if(expanded&&list.length>1)html+=list.slice(1).map(m=>mailRowHtml(m,{sub:true})).join('');
    }
    $('#mails').innerHTML=html;
  }else{
    $('#mails').innerHTML=shown.map(m=>mailRowHtml(m)).join('');
  }
  markPinnedRows(pinIds);insertDateGroups();bindMailRows();hydrateVerifiedBadges();
  if(!S.query&&S.view==='followup'){$('#more').hidden=true;$('#list-count').textContent='共 '+S.mails.length+' 封';decorateFollowups()}
  renderBatch();
  if(listEl&&keepScroll)listEl.scrollTop=keepScroll;
  schedulePrefetch();
}
function renderBatch(){const bar=$('#batch');if(!bar)return;const pool=S.mails;bar.hidden=!pool.length;bar.classList.toggle('idle',!S.checked.size);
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
/* every link in a mail opens through our jump page (/extra/go), which shows the real destination.
   w=1 flags a link whose visible text names a different site than it really goes to (phishing pattern). */
function goUrl(href,text){let warn=0;
  try{const h=new URL(href).hostname.toLowerCase().replace(/^www\./,'');
    const t=String(text||'').trim().match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?=[\/:?#\s]|$)/i);
    if(t){const th=t[1].toLowerCase().replace(/^www\./,'');if(th!==h&&!h.endsWith('.'+th)&&!th.endsWith('.'+h))warn=1}}catch(e){}
  return location.origin+'/extra/go?url='+encodeURIComponent(href)+(warn?'&w=1':'')}
function sanitizeHtml(html,loadImages){
  const doc=new DOMParser().parseFromString(html,'text/html');
  doc.querySelectorAll('script,iframe,object,embed,form,base,link,meta,title').forEach(e=>e.remove());
  let blocked=0,trackers=0;const remoteUrls=[];
  const trackerRe=/(track|pixel|beacon|analytics|open\.|\/open|\/o\/|mailtrack|sendgrid|mailchimp|list-manage|hubspot|marketo|pardot|mixpanel|amplitude|segment|doubleclick|google-analytics|facebook\.com\/tr)/i;
  doc.querySelectorAll('*').forEach(el=>{
    for(const a of [...el.attributes]){
      const n=a.name.toLowerCase(),v=a.value.trim().toLowerCase();
      if(n.startsWith('on')||((n==='href'||n==='src'||n==='xlink:href')&&(v.startsWith('javascript:')||v.startsWith('vbscript:'))))
        el.removeAttribute(a.name);
      // remote images/backgrounds load directly (user setting)
    }
    if(el.tagName==='A'){el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer');
      const href=(el.getAttribute('href')||'').trim();
      /* only for display (loadImages=true): compose/draft HTML must keep the sender's real links */
      if(loadImages&&/^https?:\/\//i.test(href)){if(!el.getAttribute('title'))el.setAttribute('title',href);el.setAttribute('href',goUrl(href,el.textContent))}}
    if(el.tagName==='IMG'){
      const src=el.getAttribute('src')||'';
      const w=parseInt(el.getAttribute('width')||'',10),h=parseInt(el.getAttribute('height')||'',10);
      const style=(el.getAttribute('style')||'').toLowerCase();
      const tiny=(w>=0&&w<=2)||(h>=0&&h<=2)||/width\s*:\s*[01]px|height\s*:\s*[01]px|display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0/.test(style);
      /* remote images go through our server (like Gmail's image proxy): the sender's CDN never sees the
         reader's IP, http:// images aren't blocked as mixed content, and the browser caches them 7 days.
         If the proxy can't fetch one, the iframe falls back to the original URL (see wire()). */
      /* inline (cid:) images point at the message's own attachment */
      if(loadImages&&/^cid:/i.test(src)&&S.viewCids){const u=S.viewCids[src.slice(4).replace(/^<|>$/g,'')];if(u)el.setAttribute('src',u)}
      if(loadImages&&/^https?:\/\//i.test(src)&&src.length<2000){el.setAttribute('data-orig',src);
        el.setAttribute('src',location.origin+'/extra/imgproxy?url='+encodeURIComponent(src));el.removeAttribute('srcset')}
    }
  });
  const headStyles=[...doc.head.querySelectorAll('style')].map(e=>e.textContent.replace(/<\/style/gi,'<\\/style')).join('\n');
  const bodyAttrs={};for(const a of doc.body.attributes){if(!/^on/i.test(a.name))bodyAttrs[a.name]=a.value}
  return{html:doc.body.innerHTML,headStyles,bodyAttrs,blocked,trackers,remoteUrls};
}
const bodyPrefetch=new Map();const bodyResolved=new Map(); /* Gmail-style: resolved bodies render with zero wait */
const BODY_GET={properties:['id','threadId','preview','blobId','mailboxIds','keywords','headers','receivedAt','sentAt','from','to','cc','bcc','sender','replyTo','subject','hasAttachment','bodyValues','htmlBody','textBody','attachments','bodyStructure'],
  fetchHTMLBodyValues:true,fetchTextBodyValues:true,maxBodyValueBytes:2097152};
function bodyCacheTrim(){while(bodyPrefetch.size>40)bodyPrefetch.delete(bodyPrefetch.keys().next().value);
  while(bodyResolved.size>60)bodyResolved.delete(bodyResolved.keys().next().value)}
function rememberBody(m){if(m&&m.id){bodyResolved.set(m.id,m);bodyCacheTrim();try{cacheBody(m)}catch(e){}}}
function fetchMailBody(id){
  if(bodyPrefetch.has(id))return bodyPrefetch.get(id);
  const p=jmap([['Email/get',{accountId:S.accountId,ids:[id],...BODY_GET},'0']])
    .then(([g])=>{const m=(g.list||[])[0];if(!m)throw new Error('邮件不存在或已被删除');rememberBody(m);return m});
  bodyPrefetch.set(id,p);bodyCacheTrim();
  p.catch(()=>bodyPrefetch.delete(id));
  return p;
}
/* open feels instant: once the list settles, fetch the top rows' bodies in ONE request (Gmail-style
   prefetch). Skipped on data-saver connections and for large messages; hover prefetch still covers the rest. */
let prefetchTimer=0;
function schedulePrefetch(){clearTimeout(prefetchTimer);prefetchTimer=setTimeout(()=>{
  if(document.hidden||S.listLoading)return;
  const c=navigator.connection;if(c&&(c.saveData||/(^|-)2g$/.test(c.effectiveType||'')))return;
  const ids=[...document.querySelectorAll('#mails .mail[data-id]')].slice(0,10).map(r=>r.dataset.id)
    .filter(id=>{if(bodyPrefetch.has(id))return false;const m=S.mails.find(x=>x.id===id);return !m||!m.size||m.size<600000});
  if(!ids.length)return;
  const all=jmap([['Email/get',{accountId:S.accountId,ids,...BODY_GET},'0']]).then(([g])=>{const mp=new Map((g.list||[]).map(m=>[m.id,m]));mp.forEach(rememberBody);return mp});
  for(const id of ids){const q=all.then(mp=>{const m=mp.get(id);if(!m)throw new Error('邮件不存在或已被删除');return m});
    q.catch(()=>bodyPrefetch.delete(id));bodyPrefetch.set(id,q)}
  bodyCacheTrim()},350)}
function instantShell(row){
  /* Gmail: list row already has subject/from/preview -> paint reading view NOW, body fills in behind */
  const name=addrName(row.from)||'(无发件人)';
  const fromEmail=(row.from&&row.from[0]&&row.from[0].email)||'';
  $('#reading').innerHTML=`<div class="read-toolbar"><button class="tool-btn" id="back" title="返回" aria-label="返回">${ic('back')}</button></div>
    <div class="read-subject"><h2>${esc(row.subject||'(无主题)')}</h2></div>
    <div class="meta"><div class="ava" style="background:${colorOf(name)}">${esc(name[0].toUpperCase())}</div>
      <div class="meta-main"><div class="who"><span class="who-name">${esc(name)}</span> <span class="from-email">&lt;${esc(fromEmail)}&gt;</span></div>
      <div class="addr">发送至 ${esc(addrShort([...(row.to||[]),...(row.cc||[])])||'我')}</div></div>
      <div class="when">${row.receivedAt?fmtRel(row.receivedAt):''}</div></div>
    ${row.preview?`<div class="instant-preview">${esc(row.preview)}</div>`:''}
    <div class="skel-wrap" aria-label="加载中"><span class="skel skel-p"></span><span class="skel skel-p w90"></span><span class="skel skel-p w70"></span></div>`;
  const b=$('#back');if(b)b.onclick=()=>closeReading();
}
async function openMail(id){
  const known=S.mails.find(x=>x.id===id);
  if(known)document.title=`${(known.subject||'').trim()||'(无主题)'} - DTROS Mail`;
  S.loadImages=true;
  $('#app').classList.add('reading-open');
  /* parallel: body + conversation siblings start together, neither blocks first paint */
  const bodyP=fetchMailBody(id);
  if(known)prefetchThread(known);
  const hit=bodyResolved.get(id);
  if(hit){S.sel=hit;renderReading(hit);requestAnimationFrame(()=>renderList())}
  else if(known)instantShell(known);
  else $('#reading').innerHTML=skeletonReading();
  try{
    const m=await bodyP;
    if(hit&&m===hit){/* already painted */}
    else if(!S.sel||S.sel.id===id||true){}
    /* a prefetched copy may predate a flag/move made from the list: the list row is fresher */
    const row=S.mails.find(x=>x.id===id);if(row){if(row.keywords)m.keywords={...row.keywords};if(row.mailboxIds)m.mailboxIds={...row.mailboxIds}}
    if(!(hit&&m===hit)){S.sel=m;renderReading(m);requestAnimationFrame(()=>renderList())}cacheBody(m);
    if(!(m.keywords&&m.keywords.$seen)){
      jmap([['Email/set',{accountId:S.accountId,update:{[id]:{'keywords/$seen':true}}},'0']])
        .then(()=>{const s=S.mails.find(x=>x.id===id);if(s){s.keywords={...s.keywords,$seen:true};renderList()}loadMailboxes()}).catch(()=>{});
    }
  }catch(e){const cached=await idbGet('body:'+S.email+':'+id);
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
  const wk='周'+'日一二三四五六'[d.getDay()];
  const days=Math.round((new Date(now.toDateString())-new Date(d.toDateString()))/864e5);
  const rel=days===1?' (昨天)':days<=30?' ('+days+'天前)':'';
  if(d.getFullYear()===now.getFullYear())return (d.getMonth()+1)+'月'+d.getDate()+'日'+wk+' '+hm+rel;
  return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日 '+hm+rel}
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
/* ---- Gmail-style reply / forward: keep the original HTML instead of its (often garbled) text part ---- */
function cidUrls(m){const o={};collectAttachments(m).forEach(a=>{if(a.cid)o[a.cid.replace(/^<|>$/g,'')]=attachmentUrl(a)});return o}
function addrHtml(list){return (list||[]).map(a=>a.name?`<b>${esc(a.name)}</b> &lt;${esc(a.email||'')}&gt;`:`&lt;${esc(a.email||'')}&gt;`).join(', ')}
/* original body as editable HTML: <style> blocks dropped (they would restyle the whole app; mail
   templates inline their styles anyway), cid: images shown from the attachment and restored on send */
function origBodyForCompose(m){
  const h=bodyHtml(m);
  if(!h||htmlIsPlainConverted(h,bodyText(m)))return '<div>'+esc(bodyText(m)||'').replace(/\n/g,'<br>')+'</div>';
  const doc=new DOMParser().parseFromString(h,'text/html');doc.querySelectorAll('style').forEach(x=>x.remove());
  const cids=cidUrls(m);
  doc.querySelectorAll('img[src^="cid:" i]').forEach(i=>{const c=i.getAttribute('src').slice(4).replace(/^<|>$/g,'');
    if(cids[c]){i.setAttribute('data-cid',c);i.setAttribute('src',cids[c])}});
  return '<div class="orig-mail">'+sanitizeHtml(doc.body.innerHTML,false).html+'</div>'}
function sigHtml(){const sig=S.settings&&S.settings.signature;return sig?'<div><br></div><div class="sig">-- <br>'+esc(sig).replace(/\n/g,'<br>')+'</div>':''}
function forwardHtml(m){
  const row=(k,v)=>v?k+'：'+v+'<br>':'';
  return '<div><br></div>'+sigHtml()+'<div><br></div><div class="fwd-head">---------- 转发的邮件 ----------<br>'
    +row('发件人',addrHtml(m.from))+row('日期',esc(fmtFull(m.receivedAt)))+row('主题',esc(m.subject||'(无主题)'))
    +row('收件人',addrHtml(m.to))+row('抄送',addrHtml(m.cc))+'</div><br>'+origBodyForCompose(m)}
function replyHtml(m){const f=(m.from||[])[0]||{};
  return '<div><br></div>'+sigHtml()+'<div><br></div><div class="quote-head">在 '+esc(fmtFull(m.receivedAt))+'，'
    +(f.name?esc(f.name)+' ':'')+'&lt;'+esc(f.email||'')+'&gt; 写道：</div>'
    +'<blockquote style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex">'+origBodyForCompose(m)+'</blockquote>'}
function fwdAtts(m){return collectAttachments(m).map(a=>({blobId:a.blobId,name:a.name,type:a.type,size:a.size,
  ...(a.embedded&&a.cid?{cid:a.cid.replace(/^<|>$/g,''),inline:true}:{})}))}
/* reopen a draft in the composer: inline (cid) images stay inline, the HTML is kept, no second signature */
function draftHtmlForCompose(m){const h=bodyHtml(m);if(!h||htmlIsPlainConverted(h,bodyText(m)))return null;
  const doc=new DOMParser().parseFromString(h,'text/html');doc.querySelectorAll('style').forEach(x=>x.remove());
  const cids=cidUrls(m);
  doc.querySelectorAll('img[src^="cid:" i]').forEach(i=>{const c=i.getAttribute('src').slice(4).replace(/^<|>$/g,'');
    if(cids[c]){i.setAttribute('data-cid',c);i.setAttribute('src',cids[c])}});
  return sanitizeHtml(doc.body.innerHTML,false).html}
async function editDraft(idOrMail){
  try{const m=typeof idOrMail==='string'?await fetchMailBody(idOrMail):idOrMail;
    openCompose({to:addrText(m.to),cc:addrText(m.cc),bcc:addrText(m.bcc),subj:m.subject||'',body:bodyText(m)||'',
      html:draftHtmlForCompose(m),draftId:m.id,from:m.from?.[0]?.email,atts:fwdAtts(m)})}
  catch(e){toast('打开草稿失败：'+e.message,5000)}}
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
      ${menuBtn('a-label-btn','tag','标签',S.labels.length?S.labels.map(l=>`<button data-label="${esc(l.slug)}"><span class="label-dot" style="background:${esc(l.color)}"></span>${esc(l.name)}${m.keywords&&m.keywords[labelKw(l.slug)]?'<span class="pop-check">✓</span>':''}</button>`).join(''):'<span class="pop-empty">还没有标签，在左侧栏添加</span>')}
      ${menuBtn('a-more-btn','dots','更多',`
        ${isDraft?'<button id="a-edit-draft">继续编辑</button>':''}
        <button id="a-reply-all">回复全部</button><button id="a-fwd">转发</button>
        <span class="pop-sep"></span>
        <button id="a-translate">翻译</button><button id="a-ai">AI 摘要</button><button id="a-export">导出 .eml</button>
        <span class="pop-sep"></span>
        <button id="a-pin">${isPinned(m)?'取消置顶':'置顶'}</button><button id="a-white">加入白名单</button><button id="a-black">拉黑发件人</button>`)}
      <span class="tool-right">${navMailBtns(m)}${tool('a-print','print','打印')}</span>
    </div>
    <div class="read-subject"><h2>${esc(m.subject||'(无主题)')}</h2>${chips}</div>
    <div id="thread-mails" class="thread-mails"></div>
    <div class="meta"><div class="ava" data-card="${esc(fromEmail)}" data-name="${esc(name)}" style="background:${colorOf(name)}">${esc(name[0].toUpperCase())}</div>
      <div class="meta-main"><div class="who"><span class="who-name" data-card="${esc(fromEmail)}" data-name="${esc(name)}" tabindex="0" title="查看联系人">${esc(name)}</span>${verifiedBadgeHtml(m)} <span class="from-email">&lt;${esc(fromEmail)}&gt;</span>${(()=>{const o=mailOrigin(m);
        return o.behalf?`<span class="via" title="Sender 邮件头与发件人不同">由 ${esc(o.behalf.email)} 代发</span>`:o.via?`<span class="via" title="邮件由其他域名发送或签名，并非发件人域名本身">通过 ${esc(o.via)} 发送</span>`:''})()}</div>
      <div class="addr"><button class="addr-toggle" id="addr-toggle" aria-expanded="false" aria-controls="addr-detail">发送至 ${esc(addrShort([...(m.to||[]),...(m.cc||[])])||'我')} <span aria-hidden="true">▾</span></button>
      <div class="addr-detail md-pop" id="addr-detail" role="dialog" aria-label="邮件详细信息" hidden>${mailDetailHtml(m)}</div></div></div>
      <div class="when" title="${fmtFull(m.receivedAt)}">${fmtRel(m.receivedAt)}</div>
      <button class="tool-btn" id="a-star" title="${starred?'取消星标':'加星标'}" aria-label="${starred?'取消星标':'加星标'}">${starIc(starred)}</button>
      <button class="tool-btn" id="a-reply" title="回复" aria-label="回复">${ic('reply')}</button>
      ${menuBtn('a-head-more','dots','更多',`<button id="h-reply-all">回复全部</button><button id="h-fwd">转发</button><button id="h-translate">翻译</button><button id="h-ai">AI 摘要</button><button id="h-export">导出 .eml</button><span class="pop-sep"></span><button id="h-white">加入白名单</button><button id="h-black">拉黑发件人</button>`)}
    </div>
    <div id="translate-bar"></div><div id="invite-bar"></div><div id="mdn-bar"></div><div id="unsub-bar"></div><div id="track-bar"></div><div id="mail-body"></div>
    <div id="mail-atts">${attachmentsHtml(m)}</div>
    <div class="read-foot"><button class="foot-btn" id="f-reply">${ic('reply')} 回复</button><button class="foot-btn" id="f-fwd">${ic('forward')} 转发</button></div>`;
  contactPhoto($('#reading .meta .ava'),fromEmail);
  const closeMenus=()=>$$('#reading .pop-menu').forEach(x=>x.hidden=true);
  $$('#reading .menu-wrap > .tool-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();
    const menu=b.parentElement.querySelector('.pop-menu'),was=menu.hidden;closeMenus();menu.hidden=!was;
    if(was){ // clamp inside viewport: right-aligned to the button, never clipped
      const r=b.getBoundingClientRect();
      menu.style.cssText='position:fixed;right:auto;width:max-content;top:'+(r.bottom+4)+'px;left:0';
      const w=menu.offsetWidth;
      menu.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';
      addEventListener('resize',closeMenus,{once:true});
    }});
  $$('#reading .pop-menu').forEach(x=>x.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('button'))closeMenus()}));
  document.addEventListener('click',closeMenus,{once:true});
  $('#back').onclick=()=>closeReading();
  $('#addr-toggle').onclick=ev=>{ev.stopPropagation();const d=$('#addr-detail'),t=ev.currentTarget;d.hidden=!d.hidden;t.setAttribute('aria-expanded',String(!d.hidden));
    if(!d.hidden){const off=e=>{if(e.type==='keydown'&&e.key!=='Escape')return;if(e.type==='click'&&d.contains(e.target))return;
      if(e.type==='keydown'){e.stopPropagation();e.preventDefault()}d.hidden=true;t.setAttribute('aria-expanded','false');
      document.removeEventListener('click',off,true);document.removeEventListener('keydown',off,true)};
      setTimeout(()=>{document.addEventListener('click',off,true);document.addEventListener('keydown',off,true)},0)}};
  const reSubj='Re: '+(m.subject||'').replace(/^(\s*(re|回复)\s*[:：]\s*)+/i,'');
  const doReply=()=>openCompose({to:addrText(m.replyTo&&m.replyTo.length?m.replyTo:m.from),subj:reSubj,html:replyHtml(m)});
  const doReplyAll=()=>{const all=[...(m.from||[]),...(m.to||[]),...(m.cc||[])]
      .filter(a=>a.email&&a.email.toLowerCase()!==S.email.toLowerCase());
    const seen=new Set(),uniq=all.filter(a=>!seen.has(a.email.toLowerCase())&&seen.add(a.email.toLowerCase()));
    openCompose({to:addrText(uniq),subj:reSubj,html:replyHtml(m)})};
  const doFwd=()=>openCompose({subj:'Fwd: '+(m.subject||'').replace(/^(\s*(fwd?|转发)\s*[:：]\s*)+/i,''),html:forwardHtml(m),atts:fwdAtts(m)});
  const doTranslate=()=>translateMail(m,{force:true});
  const doAi=async()=>{const r=await aiAction('summary',(m.subject||'')+'\n'+(bodyText(m)||''));if(r)showTranslated('AI 摘要\n'+r)};
  const doWhite=()=>addBlockWhite('white',fromEmail,'is','junk');
  const doBlack=()=>{if(fromEmail&&confirm('拉黑 '+fromEmail+'？以后该发件人的邮件直接进垃圾邮件。'))addBlockWhite('black',fromEmail,'is','junk')};
  {const ap=$('#a-pin');if(ap)ap.onclick=()=>togglePin(m)}
  $('#a-reply').onclick=doReply;$('#f-reply').onclick=doReply;
  $('#a-reply-all').onclick=doReplyAll;$('#h-reply-all').onclick=doReplyAll;
  $('#a-fwd').onclick=doFwd;$('#h-fwd').onclick=doFwd;$('#f-fwd').onclick=doFwd;
  const ed=$('#a-edit-draft');if(ed)ed.onclick=()=>editDraft(m);
  $('#a-del').onclick=()=>deleteMail(m);
  const arc=$('#a-archive');if(arc)arc.onclick=async()=>{try{moveMailTo(m,await ensureArchive(),'已归档')}catch(e){toast(e.message,5000)}};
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
  $('#a-print').onclick=()=>window.print();bindNavMail();
  const mdnTo=mdnRequester(m);
  if(mdnTo&&mdnTo.toLowerCase()!==S.email.toLowerCase())
    $('#mdn-bar').innerHTML='<div class="invite-bar">发件人请求已读回执 <button id="mdn-send">发送回执</button> <button id="mdn-ignore">忽略</button></div>',
    $('#mdn-send').onclick=()=>sendMdn(m),$('#mdn-ignore').onclick=()=>{$('#mdn-bar').innerHTML=''};
  renderBody(m);checkInviteMail(m);renderUnsub(m);renderTrackStatus(m);hydrateVerifiedBadges();maybeTranslateBanner(m);loadThreadMails(m);
}


/* --- Gmail-style conversation: older mails folded to one line, circular count badge
   for the hidden middle, latest (the opened mail) expanded below --- */
function normSubj(s){return (s||'').replace(/^(\s*(re|fwd?|回复|转发)\s*[:：]\s*)+/i,'').trim().toLowerCase()}
const threadPrefetch=new Map();
function prefetchThread(row){
  if(!row||threadPrefetch.has(row.id))return;
  const p=(async()=>{
    const fromEmail=((row.from&&row.from[0]&&row.from[0].email)||'').toLowerCase();
    const subj=normSubj(row.subject);
    const [q]=await jmap([['Email/query',{accountId:S.accountId,filter:{subject:subj},sort:[{property:'receivedAt',isAscending:false}],limit:100},'0'],
      ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},
        properties:['id','threadId','mailboxIds','keywords','receivedAt','from','to','subject','preview','hasAttachment']},'1']]);
    return ((q&&q.list)||[]).filter(x=>x.id!==row.id&&((row.threadId&&x.threadId===row.threadId)||(normSubj(x.subject)===subj&&((x.from&&x.from[0]&&x.from[0].email)||'').toLowerCase()===fromEmail)));
  })().catch(()=>[]);
  threadPrefetch.set(row.id,p);
  while(threadPrefetch.size>30)threadPrefetch.delete(threadPrefetch.keys().next().value);
  /* warm sibling bodies too (folded rows expand instantly) */
  p.then(list=>list.slice(0,6).forEach(x=>fetchMailBody(x.id).catch(()=>{})));
}
async function loadThreadMails(m){
  const box=$('#thread-mails');if(!box)return;
  const fromEmail=((m.from&&m.from[0]&&m.from[0].email)||'').toLowerCase();
  const byId=new Map();
  const add=x=>{if(x&&x.id&&x.id!==m.id)byId.set(x.id,x)};
  /* siblings already in the loaded list (same grouping as renderList) */
  const tidCount={};for(const x of S.mails)if(x.threadId)tidCount[x.threadId]=(tidCount[x.threadId]||0)+1;
  const effKey=x=>(x.threadId&&tidCount[x.threadId]>1)?'t:'+x.threadId:threadKey({...x,threadId:null});
  const row=S.mails.find(x=>x.id===m.id);
  const myKey=row?effKey(row):threadKey(m);
  for(const x of S.mails)if(effKey(x)===myKey)add(x);
  /* server: same thread, or exact same subject from same sender (notifications) */
  /* paint list-known siblings first (zero wait), server result merges in when it lands */
  const paint=()=>{
    if(!box.isConnected||!S.sel||S.sel.id!==m.id)return false;
    const others=[...byId.values()].sort((a,b)=>new Date(a.receivedAt)-new Date(b.receivedAt));
    renderThreadBox(box,m,others);return true;
  };
  if(byId.size)paint();
  try{
    if(!threadPrefetch.has(m.id))prefetchThread(m);
    const list=await threadPrefetch.get(m.id);
    let added=false;
    for(const x of list){if(!byId.has(x.id)){add(x);added=true}}
    if(!added&&byId.size)return;
  }catch(e){if(byId.size)return}
  if(!box.isConnected||!S.sel||S.sel.id!==m.id)return;
  const others=[...byId.values()].sort((a,b)=>new Date(a.receivedAt)-new Date(b.receivedAt));
  renderThreadBox(box,m,others);
}
function renderThreadBox(box,m,others){
  if(!others.length){box.innerHTML='';return}
  const rowHtml=x=>{
    const nm=addrName(x.from)||'(无发件人)';
    const unread=!(x.keywords&&x.keywords.$seen);
    return `<div class="tm-item" data-tm="${x.id}">
      <button class="tm-row ${unread?'unread':''}" data-tm-toggle="${x.id}" aria-expanded="false">
        <span class="tm-ava" style="background:${colorOf(nm)}">${esc(nm[0].toUpperCase())}</span>
        <span class="tm-name">${esc(nm)}</span>
        <span class="tm-snip">${esc(x.preview||'')}</span>
        ${x.hasAttachment?`<span class="tm-clip">${ic('clip')}</span>`:''}
        <span class="tm-time" title="${fmtFull(x.receivedAt)}">${fmtRel(x.receivedAt)}</span>
      </button>
      <div class="tm-body" hidden></div>
    </div>`};
  let head=others,hidden=[];
  if(others.length>3){head=[others[0],...others.slice(-2)];hidden=others.slice(1,-2)}
  box.innerHTML=(hidden.length
    ?rowHtml(head[0])+`<div class="tm-badge-wrap"><button class="tm-badge" id="tm-badge" title="显示其余 ${hidden.length} 封" aria-label="显示其余 ${hidden.length} 封邮件">${hidden.length}</button></div><div id="tm-hidden" hidden>${hidden.map(rowHtml).join('')}</div>`+head.slice(1).map(rowHtml).join('')
    :others.map(rowHtml).join(''));
  const badge=$('#tm-badge');
  if(badge)badge.onclick=()=>{const h=$('#tm-hidden');h.hidden=false;badge.parentElement.remove();bindTmRows(box)};
  bindTmRows(box);
  /* Gmail marks the whole conversation read on open */
  const unseen=others.filter(x=>!(x.keywords&&x.keywords.$seen)).map(x=>x.id);
  if(unseen.length){
    const update={};unseen.forEach(id=>update[id]={'keywords/$seen':true});
    jmap([['Email/set',{accountId:S.accountId,update},'0']]).then(()=>{
      S.mails.forEach(x=>{if(unseen.includes(x.id)){x.keywords={...x.keywords,$seen:true}}});
      renderList();loadMailboxes()}).catch(()=>{});
  }
}
function bindTmRows(box){
  box.querySelectorAll('[data-tm-toggle]').forEach(b=>{
    if(b._tmBound)return;b._tmBound=true;
    b.onclick=async()=>{
      const item=b.closest('.tm-item'),body=item.querySelector('.tm-body');
      const open=body.hidden;
      body.hidden=!open;b.setAttribute('aria-expanded',String(open));
      item.classList.toggle('open',open);
      if(!open||body.dataset.loaded)return;
      body.dataset.loaded='1';body.innerHTML='<div class="tm-loading">加载中…</div>';
      try{
        const full=await fetchMailBody(b.dataset.tmToggle);
        if(!body.isConnected)return;
        body.innerHTML='<div class="tm-full"></div><div class="tm-atts"></div>';
        renderBody(full,body.querySelector('.tm-full'));
        const atts=collectAttachments(full);
        if(atts.length){
          const aw=body.querySelector('.tm-atts');
          aw.innerHTML=atts.map((a,i)=>`<button class="tm-att" data-tm-att="${i}">${ic('clip')} ${esc(a.name)} <span>${fmtSize(a.size)}</span></button>`).join('');
          aw.querySelectorAll('[data-tm-att]').forEach(x=>x.onclick=()=>downloadAtt(atts[+x.dataset.tmAtt]));
        }
      }catch(e){body.innerHTML='<div class="tm-loading">'+esc(e.message)+'</div>';delete body.dataset.loaded}
    };
  });
}
function linkifyEscaped(s){
  return s.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]}'"。，；：、）】》」』]|www\.[^\s<]+[^\s<.,;:!?)\]}'"。，；：、）】》」』]|[\w.+-]+@[\w-]+\.[\w.-]+)/g,tok=>{
    if(tok.includes('@')&&!tok.startsWith('http')&&!tok.startsWith('www.'))
      return '<a class="notranslate" translate="no" href="mailto:'+tok+'">'+tok+'</a>';
    const href=tok.startsWith('www.')?'https://'+tok:tok;
    const raw=href.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
    return '<a class="notranslate" translate="no" href="'+esc(goUrl(raw))+'" title="'+href+'" target="_blank" rel="noopener noreferrer">'+tok+'</a>';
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
function renderBody(m,boxEl){
  const html=bodyHtml(m),box=boxEl||$('#mail-body');
  if(html&&!htmlIsPlainConverted(html,bodyText(m))){
    S.viewCids=cidUrls(m);
    const{html:safe,headStyles,bodyAttrs,blocked,trackers,remoteUrls}=sanitizeHtml(html,true);
    S.privacyStats={blocked:0,trackers:0};
    const f=document.createElement('iframe');
    /* no allow-scripts: mail content can never run JS. allow-same-origin only lets us measure
       the document so the frame grows to the full message (no inner scrollbar, like Gmail). */
    f.setAttribute('sandbox','allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    f.setAttribute('scrolling','no');f.className='mail-frame';f.title='邮件正文';
    f.srcdoc='<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;font-size:15px;line-height:1.8;color:#2b3138;margin:0;word-break:break-word;overflow-wrap:anywhere;max-width:100%}img{max-width:100%;height:auto}a{color:#1a73e8;overflow-wrap:anywhere;word-break:break-all}pre,code{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-all}table{max-width:100%}p{margin:0 0 1em}blockquote{margin:0 0 1em;padding-left:12px;border-left:3px solid #dadce0;color:#5f6368}</style>'+(headStyles?'<style>'+headStyles+'</style>':'')+'</head><body'+Object.entries(bodyAttrs||{}).map(([k,v])=>' '+k+'="'+String(v).replace(/"/g,'&quot;')+'"').join('')+'>'+safe+'</body></html>';
    /* size the frame as soon as the srcdoc is parsed: the load event waits for every remote image,
       so fitting only on load left the body clipped at min-height until the slowest image arrived */
    let fit=null;
    const wire=loaded=>{if(fit)return true;let d;try{d=f.contentDocument}catch(e){d=null}
      if(!d||!d.body||(!loaded&&d.URL!=='about:srcdoc'))return false;
      /* documentElement.scrollHeight catches mails that pin body to height:100% (body then never resizes);
         it can't feed back: it only exceeds the frame height when content really overflows */
      let last=0;fit=()=>{if(!d.body)return;const r=d.body.getBoundingClientRect();
        const h=Math.ceil(Math.max(r.bottom+(parseFloat(getComputedStyle(d.body).marginBottom)||0),d.body.scrollHeight,d.documentElement.scrollHeight));
        if(h&&Math.abs(h-last)>1){last=h;f.style.height=Math.min(60000,h)+'px'}};
      /* load/error don't bubble, but capture sees every image, including ones shown later via "显示图片" */
      d.addEventListener('load',fit,true);
      d.addEventListener('error',e=>{const im=e.target;
        if(im&&im.tagName==='IMG'&&im.dataset.orig&&!im.dataset.fell){im.dataset.fell='1';im.src=im.dataset.orig}fit()},true);
      try{const ro=new ResizeObserver(fit);ro.observe(d.body);ro.observe(d.documentElement)}catch(e){}
      try{new MutationObserver(()=>{fit();d.querySelectorAll('img[loading]').forEach(im=>im.loading='eager')})
        .observe(d.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','style','class','width','height']})}catch(e){}
      d.querySelectorAll('img[loading]').forEach(im=>im.loading='eager');
      try{d.fonts&&d.fonts.ready.then(fit)}catch(e){}
      fit();[100,400,1500,4000].forEach(t=>setTimeout(fit,t));return true};
    const poll=()=>{if(!f.isConnected||wire())return;requestAnimationFrame(poll)};
    requestAnimationFrame(poll);
    f.onload=()=>{if(!wire(true)){let d;try{d=f.contentDocument}catch(e){d=null}
        if(!d||!d.documentElement){f.style.height='600px';f.setAttribute('scrolling','yes')}return}
      try{f.contentDocument.querySelectorAll('img[data-orig]:not([data-fell])').forEach(im=>{
        if(im.complete&&!im.naturalWidth){im.dataset.fell='1';im.src=im.dataset.orig}})}catch(e){}
      fit()};
    box.innerHTML='';box.appendChild(f);
  }else{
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

// Parallel range download: tail (xref) + head first, then segments 4-way.
// pdf.js range reads resolve as soon as their segment lands, and a read
// bumps its segment to the front of the queue.
class PdfBytes{
  constructor(size,notify){
    this.size=size;this.notify=notify;
    this.bytes=new Uint8Array(size);this.received=0;
    this.segments=[];this.queue=[];this.waiting=new Set();
  }
  addSegment(start,end){
    const seg={start,end,got:0};this.segments.push(seg);return seg;
  }
  available(start,end){
    let cur=start;
    for(const seg of this.segments){
      const segEnd=seg.start+seg.got;
      if(seg.start<=cur && segEnd>cur)cur=segEnd;
      if(cur>=end)return true;
    }
    return cur>=end;
  }
  headReady(){return this.available(0,Math.min(65536,this.size))}
  prioritize(start){
    const i=this.queue.findIndex(seg=>start>=seg.start && start<seg.end);
    if(i>0)this.queue.unshift(this.queue.splice(i,1)[0]);
  }
  read(start,end){
    if(this.error)return Promise.reject(this.error);
    end=Math.min(end,this.size);
    if(this.available(start,end))return Promise.resolve(this.bytes.slice(start,end));
    this.prioritize(start);
    return new Promise((resolve,reject)=>this.waiting.add({start,end,resolve,reject}));
  }
  fail(error){
    this.error=error;
    for(const w of this.waiting)w.reject(error);
    this.waiting.clear();
  }
  wake(){
    for(const w of this.waiting)if(this.available(w.start,w.end)){
      this.waiting.delete(w);w.resolve(this.bytes.slice(w.start,w.end));
    }
  }
  async consume(response,seg){
    if(response.status!==206 || response.headers.get('Content-Range')!==
       'bytes '+seg.start+'-'+(seg.end-1)+'/'+this.size)throw new Error('分段响应不匹配');
    const reader=response.body.getReader();
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      if(seg.got+value.length>seg.end-seg.start)throw new Error('分段过长');
      this.bytes.set(value,seg.start+seg.got);seg.got+=value.length;
      this.received+=value.length;
      this.wake();
      this.notify(this.received,this.size,this);
    }
    if(seg.start+seg.got!==seg.end)throw new Error('分段未完成');
  }
}
async function pdfWhole(response,size,notify){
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
const pdfRangeLimit=64*1024*1024;
async function pdfTransfer(a,url,notify){
  const size=a.size;
  if(size>=pdfBlock && size<=pdfRangeLimit){
    const controller=new AbortController();
    let bytes;
    try{
      const segSize=size<=8*1024*1024?pdfBlock:512*1024;
      bytes=new PdfBytes(size,notify);
      const all=[];
      for(let start=0;start<size;start+=segSize)
        all.push(bytes.addSegment(start,Math.min(size,start+segSize)));
      const head=all[0],tail=all[all.length-1];
      bytes.queue=all.slice(1,-1);
      const range=seg=>'bytes='+seg.start+'-'+(seg.end-1);
      const [headRes,tailRes]=await Promise.all([
        attachmentResponse(url,range(head),controller.signal),
        tail===head?null:attachmentResponse(url,range(tail),controller.signal)
      ]);
      if(headRes.status!==206 || (tailRes && tailRes.status!==206)){
        const whole=headRes.status===200?headRes:tailRes?.status===200?tailRes:null;
        if(whole){
          bytes.fail(new Error('不支持分段'));
          (whole===headRes?tailRes:headRes)?.body?.cancel().catch(()=>{});
          return await pdfWhole(whole,size,notify);
        }
        throw Object.assign(new Error('分段响应不匹配'),{status:400});
      }
      const worker=async()=>{
        while(bytes.queue.length){
          const seg=bytes.queue.shift();
          const res=await attachmentResponse(url,range(seg),controller.signal);
          await bytes.consume(res,seg);
        }
      };
      // 4 streams total: head + tail first, each slot then drains the queue.
      const jobs=[bytes.consume(headRes,head).then(worker),worker(),worker()];
      if(tailRes)jobs.push(bytes.consume(tailRes,tail).then(worker));
      await Promise.all(jobs);
      return new Blob([bytes.bytes],{type:'application/pdf'});
    }catch(e){
      controller.abort();bytes?.fail(e);
      if(e.status && ![400,416].includes(e.status))throw e;
      notify(0,size,null);
    }
  }
  return pdfWhole(await attachmentResponse(url),size,notify);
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
    range:new Transport(source.size,initial,true),rangeChunkSize:262144,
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
    if(source && !started && source.headReady() && n<total){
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
    if(/^image\//.test(a.type))body.innerHTML=`<img src="${url}" alt="${esc(a.name)}" loading="lazy" decoding="async">`;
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
function bindAttachments(m){
  const atts=collectAttachments(m);if(!atts.length)return;
  $$('#mail-atts [data-att]').forEach(b=>b.onclick=e=>{e.stopPropagation();downloadAtt(atts[+b.dataset.att])});
  $$('#mail-atts [data-att-card]').forEach(card=>{
    const a=atts[+card.dataset.attCard];
    warmPdf(card,a);
    if(pdfAttachment(a) && a.size>=pdfBlock && a.size<=pdfRangeLimit && !navigator.connection?.saveData &&
       !/2g/.test(navigator.connection?.effectiveType||''))loadPreviewEngine().catch(()=>{});
    const open=()=>previewAtt(m,+card.dataset.attCard);
    card.onclick=open;card.onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
  const all=$('#att-download-all');if(all)all.onclick=()=>downloadAllAtts(m);
  atts.forEach(async(a,i)=>{
    if(!/^image\//.test(a.type)||a.size>15*1048576)return;
    try{const blob=await fetchAttBlob(a),url=URL.createObjectURL(blob);
      const thumb=document.querySelector(`[data-att-thumb="${i}"]`);
      if(thumb)thumb.innerHTML=`<img src="${url}" alt="${esc(a.name)}" loading="lazy" decoding="async">`;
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
  {const cf=$('#c-follow');if(cf)cf.value='0'}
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
    attachments:S.composeAtts.length?S.composeAtts.map(a=>({blobId:a.blobId,name:a.name,type:a.type,...(a.inline&&a.cid?{cid:a.cid,disposition:'inline'}:{})})):undefined};}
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
/* ===== settings page (tabs, theme, client) ===== */
async function renderLabelSettings(){const el=$('#st-labels');if(!el)return;
  let boxes=[],counts={};
  try{const calls=[['Mailbox/get',{accountId:S.accountId,properties:['id','name','role','parentId','totalEmails','unreadEmails','isSubscribed']},'m']];
    S.labels.forEach((l,i)=>calls.push(['Email/query',{accountId:S.accountId,filter:{hasKeyword:labelKw(l.slug)},limit:1,calculateTotal:true},'l'+i]));
    const res=await jmap(calls);boxes=(res[0].list||[]).filter(b=>b.name!=='Snoozed');S.labels.forEach((l,i)=>counts[l.slug]=res[i+1].total||0);
  }catch(e){el.innerHTML='<p class="st-empty">加载失败：'+esc(e.message)+'</p>';return}
  const v=visPrefs();
  const opts=(kind,key,cur,modes)=>modes.map(([md,label])=>(cur===md?'<b class="st-opt on">'+label+'</b>':'<button class="st-opt" data-vis="'+kind+'" data-key="'+esc(key)+'" data-mode="'+md+'">'+label+'</button>')).join('');
  const SH=[['show','显示'],['hide','隐藏']],SHU=[['show','显示'],['hide','隐藏'],['unread','有未读邮件时显示']];
  const imap=b=>'<label class="st-imap"><input type="checkbox" data-imap="'+esc(b.id)+'"'+(b.isSubscribed!==false?' checked':'')+(b.role==='inbox'?' disabled':'')+'> 在 IMAP 中显示</label>';
  const n=b=>'<small>'+(b.totalEmails||0)+' 封'+(b.unreadEmails?' · '+b.unreadEmails+' 未读':'')+'</small>';
  const ORDER=['inbox','sent','drafts','archive','junk','trash'];
  const sys=boxes.filter(b=>b.role).sort((a,b)=>(ORDER.indexOf(a.role)+99)%99-(ORDER.indexOf(b.role)+99)%99);
  const custom=boxes.filter(b=>!b.role).sort((a,b)=>a.name.localeCompare(b.name));
  const row=(name,show,mid,act,end)=>'<tr><td class="st-ln">'+name+'</td><td>'+show+'</td><td>'+(mid||'')+'</td><td class="st-la">'+(act||'')+'</td><td class="st-r">'+(end||'')+'</td></tr>';
  const VIEWS=[['star','星标邮件'],['scheduled','定时发送'],['snoozed','稍后处理'],['followup','需跟进'],['screen','新发件人'],['split','分区收件箱'],['purchases','购物与账单'],['subs','管理订阅']];
  let h='<div class="st-tw"><table class="st-table st-ltable"><thead><tr><th>系统文件夹</th><th>是否在左侧列表中显示</th><th></th><th></th><th></th></tr></thead><tbody>';
  sys.filter(b=>b.role==='inbox').forEach(b=>h+=row(esc(ROLE_NAME[b.role]||b.name)+n(b),'<span class="st-muted">始终显示</span>','','',imap(b)));
  VIEWS.forEach(([k,label])=>h+=row(esc(label),opts('view',k,v.view[k]||'show',SH)));
  sys.filter(b=>b.role!=='inbox').forEach(b=>h+=row(esc(ROLE_NAME[b.role]||b.name)+n(b),opts('box',b.id,v.box[b.id]||'show',SHU),'','',imap(b)));
  h+='</tbody><thead><tr><th>类别</th><th>是否在邮件列表中显示</th><th></th><th></th><th></th></tr></thead><tbody>';
  h+=row('主要','<span class="st-muted">始终显示</span>');
  CAT_DEFS.filter(([k])=>k!=='primary').forEach(([k,label])=>h+=row(esc(label),opts('cat',k,v.cat[k]||'show',SH),'<span class="st-muted">关闭后这类邮件显示在「主要」里</span>'));
  h+='</tbody><thead><tr><th>文件夹 <button class="st-add" id="st-folder-new">+ 新建</button></th><th>是否在左侧列表中显示</th><th></th><th>操作</th><th></th></tr></thead><tbody>';
  h+=custom.length?custom.map(b=>row(esc(b.name)+n(b),opts('box',b.id,v.box[b.id]||'show',SHU),'','<button class="st-opt" data-fact="rename" data-id="'+esc(b.id)+'">改名</button><button class="st-opt" data-fact="delete" data-id="'+esc(b.id)+'">删除</button>',imap(b))).join(''):row('<span class="st-muted">还没有自定义文件夹</span>','');
  h+='</tbody><thead><tr><th>标签 <button class="st-add" id="st-label-new">+ 创建新标签</button></th><th>是否在左侧列表中显示</th><th></th><th>操作</th><th></th></tr></thead><tbody>';
  h+=S.labels.length?S.labels.map(l=>row('<span class="label-dot" style="background:'+esc(l.color)+'"></span>'+esc(l.name)+'<small>'+(counts[l.slug]||0)+' 封</small>',opts('label',l.slug,v.label[l.slug]||'show',SH),'','<button class="st-opt" data-lact="rename" data-slug="'+esc(l.slug)+'">修改</button><button class="st-opt" data-lact="delete" data-slug="'+esc(l.slug)+'">删除</button>')).join(''):row('<span class="st-muted">还没有标签</span>','');
  h+='</tbody></table></div><p class="st-note"><b>注意：</b>删除标签不会删除邮件；文件夹里还有邮件时不能删除，请先移走。「在 IMAP 中显示」决定 Outlook、手机邮件等客户端里能否看到该文件夹。标签与显示设置保存在本浏览器。</p>';
  el.innerHTML=h}
async function labelSettingsAction(e){const t=e.target.closest('button,input');if(!t||!$('#st-labels').contains(t))return;
  const refreshSide=()=>{try{renderFolders();renderViews()}catch(_){}};
  try{
  if(t.dataset.vis){const v=visPrefs();v[t.dataset.vis][t.dataset.key]=t.dataset.mode;if(t.dataset.mode==='show')delete v[t.dataset.vis][t.dataset.key];visSave();
    if(t.dataset.vis==='cat'){S.catCounts=null;try{localStorage.removeItem('dtros-catcounts-'+S.email)}catch(_){}if(catActive()||(S.view==='box'&&S.curBox&&S.curBox.role==='inbox'))loadMails(true)}
    refreshSide();renderLabelSettings();return}
  if(t.id==='st-folder-new'){const name=(prompt('新文件夹名称')||'').trim();if(!name)return;
    const [r]=await jmap([['Mailbox/set',{accountId:S.accountId,create:{n:{name,parentId:null,isSubscribed:true}}},'0']]);
    if(!r.created||!r.created.n)throw new Error((r.notCreated&&r.notCreated.n&&(r.notCreated.n.description||r.notCreated.n.type))||'创建失败');
    await loadMailboxes();renderLabelSettings();toast('文件夹已创建');return}
  if(t.dataset.fact){const id=t.dataset.id,b=S.mailboxes.find(x=>x.id===id);if(!b)return;
    if(t.dataset.fact==='rename'){const name=(prompt('新的文件夹名称',b.name)||'').trim();if(!name||name===b.name)return;
      const [r]=await jmap([['Mailbox/set',{accountId:S.accountId,update:{[id]:{name}}},'0']]);
      if(!r.updated||!(id in r.updated))throw new Error((r.notUpdated&&r.notUpdated[id]&&(r.notUpdated[id].description||r.notUpdated[id].type))||'改名失败')}
    else{if(b.totalEmails){toast('「'+b.name+'」里还有 '+b.totalEmails+' 封邮件，请先移走再删除',5000);return}
      if(!confirm('删除文件夹「'+b.name+'」？'))return;
      const [r]=await jmap([['Mailbox/set',{accountId:S.accountId,destroy:[id],onDestroyRemoveEmails:false},'0']]);
      if(!(r.destroyed||[]).includes(id))throw new Error((r.notDestroyed&&r.notDestroyed[id]&&(r.notDestroyed[id].description||r.notDestroyed[id].type))||'删除失败');
      if(S.curBox&&S.curBox.id===id){S.curBox=S.byRole.inbox}const v=visPrefs();delete v.box[id];visSave()}
    await loadMailboxes();renderLabelSettings();toast(t.dataset.fact==='rename'?'已改名':'文件夹已删除');return}
  if(t.id==='st-label-new'){const name=(prompt('新标签名称')||'').trim();if(!name)return;const slug=labelSlug(name);
    if(S.labels.some(l=>l.slug===slug)){toast('标签已存在');return}
    S.labels.push({name,slug,color:COLORS[S.labels.length%COLORS.length]});lsSet('dtros-labels-'+S.email,S.labels);refreshSide();renderLabelSettings();toast('标签已创建');return}
  if(t.dataset.lact){const l=S.labels.find(x=>x.slug===t.dataset.slug);if(!l)return;
    if(t.dataset.lact==='rename'){const name=(prompt('标签名称',l.name)||'').trim();if(!name||name===l.name)return;l.name=name}
    else{if(!confirm('删除标签「'+l.name+'」？邮件不会被删除，只会去掉这个标签。'))return;
      const kw=labelKw(l.slug);let done=0;
      for(let round=0;round<50;round++){const [q]=await jmap([['Email/query',{accountId:S.accountId,filter:{hasKeyword:kw},limit:200},'0']]);
        const ids=q.ids||[];if(!ids.length)break;const update={};ids.forEach(id=>update[id]={['keywords/'+kw]:null});
        await jmap([['Email/set',{accountId:S.accountId,update},'0']]);done+=ids.length;if(ids.length<200)break}
      S.labels=S.labels.filter(x=>x!==l);const v=visPrefs();delete v.label[l.slug];visSave();
      if(S.view==='label:'+l.slug){S.view='box';loadMails(true)}
      toast(done?'标签已删除，已从 '+done+' 封邮件上移除':'标签已删除')}
    lsSet('dtros-labels-'+S.email,S.labels);refreshSide();renderLabelSettings();return}
  }catch(err){toast('操作失败：'+err.message,5000)}}
function stShowTab(t){const m=$('#settings-modal');if(!m)return;if(!m.querySelector('[data-st-panel="'+t+'"]'))t='general';
  $$('#settings-modal [data-st-tab]').forEach(b=>{const on=b.dataset.stTab===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))});
  $$('#settings-modal [data-st-panel]').forEach(p=>{const on=p.dataset.stPanel===t;p.hidden=!on;p.classList.toggle('on',on)});
  if(t==='labels')renderLabelSettings();
  try{sessionStorage.setItem('dtros-st-tab',t)}catch(e){}const b=$('#settings-modal .st-body');if(b)b.scrollTop=0;
  const ab=$('#settings-modal [data-st-tab="'+t+'"]');if(ab&&ab.scrollIntoView)ab.scrollIntoView({block:'nearest',inline:'nearest'})}
function stSyncPage(){const u=$('#st-user-email');if(u)u.textContent=S.email||'name@example.org';
  const dark=document.body.classList.contains('dark');$$('#st-theme [data-theme]').forEach(b=>b.classList.toggle('on',(b.dataset.theme==='dark')===dark));
  let t='general';try{t=sessionStorage.getItem('dtros-st-tab')||'general'}catch(e){}stShowTab(t)}
function initSettingsPage(){
  const m=$('#settings-modal');if(!m||m.dataset.stInit)return;m.dataset.stInit='1';
  const panes=$('.panes');if(panes&&m.parentNode!==panes)panes.appendChild(m);
  const leave=()=>m.classList.remove('on');
  const fl=$('#folders');if(fl)fl.addEventListener('click',e=>{if(e.target.closest('.folder,[data-view],[data-id]'))leave()});
  const q=$('#q');if(q)q.addEventListener('keydown',e=>{if(e.key==='Enter')leave()});
  $$('#settings-modal [data-st-tab]').forEach(b=>b.onclick=()=>stShowTab(b.dataset.stTab));
  const tl=m.querySelector('.st-tabs');if(tl)tl.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const bs=[...tl.querySelectorAll('[data-st-tab]')];
    let i=bs.findIndex(x=>x.classList.contains('on'));i=(i+(e.key==='ArrowRight'?1:-1)+bs.length)%bs.length;stShowTab(bs[i].dataset.stTab);bs[i].focus()});
  $$('#st-theme [data-theme]').forEach(b=>b.onclick=()=>{const want=b.dataset.theme==='dark';if(document.body.classList.contains('dark')!==want){const t=$('#theme-toggle');if(t)t.click()}stSyncPage()});
  const cancel=$('#st-cancel');if(cancel)cancel.onclick=()=>{$('#set-name').value=S.settings.name||(S.identity&&S.identity.name)||'';$('#set-sig').value=S.settings.signature||'';toast('已撤销未保存的修改')};
  const pt=$('#st-pw-toggle'),pf=$('#st-pw-form');
  if(pt&&pf){const reset=()=>{['#st-pw-cur','#st-pw-new','#st-pw-new2'].forEach(x=>$(x).value='');$('#st-pw-msg').textContent=''};
    pf.addEventListener('submit',e=>{e.preventDefault();$('#st-pw-save').click()});
    {const u=$('#st-pw-user');if(u)u.value=S.email||''}
    pt.onclick=()=>{pf.hidden=false;pt.hidden=true;$('#st-pw-cur').focus()};
    $('#st-pw-cancel').onclick=()=>{pf.hidden=true;pt.hidden=false;reset()};
    $('#st-pw-save').onclick=async ev=>{const btn=ev.currentTarget,msg=$('#st-pw-msg');
      const cur=$('#st-pw-cur').value,nw=$('#st-pw-new').value,nw2=$('#st-pw-new2').value;
      if(!cur){msg.textContent='请输入当前密码';return}
      if(nw.length<12){msg.textContent='新密码至少 12 位';return}
      if(nw!==nw2){msg.textContent='两次输入的新密码不一致';return}
      btn.disabled=true;msg.textContent='正在修改…';
      try{const r=await pwSeal.post('/extra/account/password','pw',{},{current:cur,new:nw},ah({'Content-Type':'application/json'}));
        const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('修改失败 '+r.status));
        if(S.pass)S.pass=nw;
        pf.hidden=true;pt.hidden=false;reset();toast('密码已修改，其他设备的网页登录已下线',5000);
        try{renderDevices()}catch(e){}
      }catch(e){msg.textContent=e.message}finally{btn.disabled=false}}}
  const ls=$('#st-labels');if(ls){ls.addEventListener('click',labelSettingsAction);
    ls.addEventListener('change',async e=>{const c=e.target.closest('[data-imap]');if(!c)return;const id=c.dataset.imap,on=c.checked;c.disabled=true;
      try{const [r]=await jmap([['Mailbox/set',{accountId:S.accountId,update:{[id]:{isSubscribed:on}}},'0']]);
        if(!r.updated||!(id in r.updated))throw new Error((r.notUpdated&&r.notUpdated[id]&&(r.notUpdated[id].description||r.notUpdated[id].type))||'保存失败');
        toast(on?'已在 IMAP 中显示':'已在 IMAP 中隐藏')}catch(err){c.checked=!on;toast('操作失败：'+err.message,5000)}finally{c.disabled=false}})}
  const cu=$('#st-copy-user');if(cu)cu.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(S.email||'');toast('已复制')};
  const tg=$('#st-apppw-toggle'),fm=$('#st-apppw-form');
  if(tg&&fm){tg.onclick=()=>{fm.hidden=false;tg.hidden=true;$('#apppw-name').focus()};
    $('#st-apppw-cancel').onclick=()=>{fm.hidden=true;tg.hidden=false;$('#apppw-name').value=''};
    $('#apppw-name').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#apppw-create').click()}})}
}
async function openSettings(){try{renderRoundUSettings()}catch(e){}loadVacation();loadRules().then(renderBlockWhite);renderTemplatesSettings();renderFileLinks();renderAiStatus();renderRecoveryEmail();renderSecurity();renderPasskeys();renderAppPasswords();renderLoginHistory();$('#set-name').value=S.settings.name;$('#set-sig').value=S.settings.signature;
  $('#settings-modal').classList.add('on');stSyncPage();
  try{if(!S.identity){const [idn]=await jmap([['Identity/get',{accountId:S.accountId},'0']]);
    S.identity=(idn.list||[]).find(i=>i.email===S.email)||(idn.list||[])[0];}
    if(S.identity&&!S.settings.name)$('#set-name').value=S.identity.name||'';
    if(S.identity&&S.identity.textSignature&&!S.settings.signature)$('#set-sig').value=S.identity.textSignature;
  }catch(e){}}
async function saveSettings(){S.settings={...S.settings,name:$('#set-name').value.trim(),signature:$('#set-sig').value};
  localStorage.setItem('dtros-settings-'+S.email,JSON.stringify(S.settings));
  try{if(!S.identity){const [idn]=await jmap([['Identity/get',{accountId:S.accountId},'0']]);
      S.identity=(idn.list||[]).find(i=>i.email===S.email)||(idn.list||[])[0];}
    if(S.identity)await jmap([['Identity/set',{accountId:S.accountId,
      update:{[S.identity.id]:{name:S.settings.name,textSignature:S.settings.signature}}},'0']]);
  }catch(e){}
  toast('设置已保存');}
async function loadContacts(){const set=new Map();
  const add=(name,email)=>{if(email&&email.toLowerCase()!==S.email.toLowerCase())set.set(email.toLowerCase(),{name,email})};
  try{const [ab]=await jmap([['AddressBook/get',{accountId:S.accountId},'0']]);
    const [cc]=await jmap([['ContactCard/get',{accountId:S.accountId},'0']]);
    for(const c of cc.list||[]){const em=Object.values(c.emails||{})[0]?.address||c.email;
      add(c.name?.full||Object.values(c.name||{})[0]||'',em);}
  }catch(e){}
  try{const [q,g]=await jmap([
    ['Email/query',{accountId:S.accountId,filter:{},sort:[{property:'receivedAt',isAscending:false}],limit:50},'0'],
    ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},properties:['from','to','cc']},'1']]);
    for(const m of g.list||[])for(const a of [...(m.from||[]),...(m.to||[]),...(m.cc||[])])add(a.name,a.email);
  }catch(e){}
  S.contacts=[...set.values()];
  refreshGroupDatalist();}
function isTypingEl(el){
  if(!el||!(el instanceof Element))return false;
  if(el.isContentEditable)return true;
  return !!el.closest('input,textarea,select,[contenteditable],[role="textbox"],[role="searchbox"]')}

function navMail(dir){
  if(!S.sel)return false;
  const i=S.mails.findIndex(x=>x.id===S.sel.id);
  const n=i>=0?S.mails[i+dir]:null;
  if(!n)return false;
  S.focusIdx=i+dir;openMail(n.id);return true;
}
function navMailBtns(m){
  const i=S.mails.findIndex(x=>x.id===m.id);
  const dis=d=>(i<0||!S.mails[i+d])?' disabled':'';
  return `<button class="tool-btn nav-mail" id="a-prev-mail" title="上一封 (k)" aria-label="上一封"${dis(-1)}>${ic('chevLeft')}</button>`
       + `<button class="tool-btn nav-mail" id="a-next-mail" title="下一封 (j)" aria-label="下一封"${dis(1)}>${ic('chevRight')}</button>`;
}
function bindNavMail(){
  const p=$('#a-prev-mail'),n=$('#a-next-mail');
  if(p)p.onclick=()=>navMail(-1);
  if(n)n.onclick=()=>navMail(1);
}
function onKeys(e){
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
    if($('#app').classList.contains('reading-open')&&S.sel){navMail(k==='j'?1:-1);return}
    S.focusIdx=Math.max(0,Math.min(S.mails.length-1,S.focusIdx+(k==='j'?1:-1)));
    $$('#mails .mail')[S.focusIdx]?.focus()}
  else if(k==='enter'){const id=document.activeElement?.dataset?.id;if(id)openMail(id)}
  else if(k==='r'&&S.sel)$('#a-reply')?.click();
  else if(k==='a'&&S.sel)$('#a-reply-all')?.click();
  else if(k==='f'&&S.sel)$('#a-fwd')?.click();
  else if(k==='#'&&S.sel)deleteMail(S.sel);
  else if(k==='u'&&S.sel)$('#a-unread')?.click();}
async function startEventSource(){let url=S.session.eventSourceUrl;
  if(url){url=url.replace('https://mail.example.com','').replace('{types}','*').replace('{closeafter}','no').replace('{ping}','30');
    if(S.google)url='/google-oauth/jmap'+url.replace(/^\/jmap/,'');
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
  $('#c-atts').innerHTML=S.composeAtts.map((a,i)=>a.inline?'':
    `<span class="att-chip">${ic('clip')} ${esc(a.name)} ${fmtSize(a.size)}<button data-rm="${i}">✕</button></span>`).join('');
  $$('#c-atts [data-rm]').forEach(b=>b.onclick=()=>{S.composeAtts.splice(+b.dataset.rm,1);renderAtts();scheduleDraft()});
}
async function onFiles(e){await uploadFiles([...e.target.files]);e.target.value=''}
function uploadOne(file){return new Promise((resolve,reject)=>{
  const u=S.session.uploadUrl.replace('{accountId}',encodeURIComponent(S.accountId));
  const xhr=new XMLHttpRequest();xhr.open('POST',u);
  if(!S.google&&S.pass)xhr.setRequestHeader('Authorization',authH());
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
  let holdUntil=null,scheduled=false;
  if(schedVal){const d=new Date(schedVal);
    if(isNaN(d)||d.getTime()<Date.now()+30000){toast('定时时间需在 30 秒以后',5000);return}
    holdUntil=d.toISOString().replace(/\.\d+Z$/,'Z');scheduled=true;}
  else holdUntil=new Date(Date.now()+undoMs()).toISOString().replace(/\.\d+Z$/,'Z');
  const confOn=$('#c-conf')&&$('#c-conf').checked;
  const confHours=confOn?+($('#c-conf-exp').value||168):0;
  if(confOn&&S.composeAtts.length&&!confirm('机密模式不会发送附件（'+S.composeAtts.length+' 个），继续？'))return;
  if(!navigator.onLine){
    queueSend({to,cc,bcc,subj:$('#c-subj').value,text:richText(),html:richHtml(),from:S.fromEmail||S.email,
      atts:confOn?[]:S.composeAtts.map(a=>({blobId:a.blobId,name:a.name,type:a.type,...(a.inline&&a.cid?{cid:a.cid,disposition:'inline'}:{})})),
      holdUntil:scheduled?holdUntil:null,confidential:!!confOn,confHours});
    S.draftId=null;$('#modal').classList.remove('on');return;
  }
  const btn=$('#c-send');btn.disabled=true;btn.textContent='发送中…';
  try{
    const pol=await extra('/extra/policy/check-send',{method:'POST',body:{rcpts:[...to,...cc,...bcc].map(a=>a.email),
      subject:$('#c-subj').value,text:richText(),att_names:S.composeAtts.map(a=>a.name)}}).catch(()=>({action:'allow',append:[]}));
    if(pol.action==='block'){toast(pol.reason,7000);btn.disabled=false;btn.textContent='发送';return}
    if(pol.action==='hold'){toast(pol.reason,8000);S.draftId=null;$('#modal').classList.remove('on');
      btn.disabled=false;btn.textContent='发送';return}
    if(pol.action==='warn'&&!confirm(pol.reason)){btn.disabled=false;btn.textContent='发送';return}
    if(pol.append&&pol.append.length){const el=$('#c-body');
      if(el&&!el.dataset.entAppend){el.dataset.entAppend='1';
        el.innerHTML+=pol.append.map(x=>'<div><br>'+esc(x).replace(/\n/g,'<br>')+'</div>').join('')}}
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
        envelope:{mailFrom:{email:S.fromEmail||S.email,parameters:{HOLDUNTIL:holdUntil}},rcptTo:[...to,...cc,...bcc].map(a=>({email:a.email}))}}},
      onSuccessUpdateEmail:{'#sub':patch}},'0']]);
    if(!res.created||!res.created.sub)
      throw new Error('发送失败：'+((res.notCreated?.sub?.description)||'未知错误'));
    const subId=res.created.sub.id;
    {const rcptN=new Set([...to,...cc,...bcc].map(a=>(a.email||'').toLowerCase())).size,subj=$('#c-subj').value,hold=holdUntil,sch=scheduled;
      rejectedRcpts(subId).then(async bad=>{if(!bad.length)return;
        const allFailed=bad.length>=rcptN;
        if(allFailed){
          const back={'keywords/$draft':true,'keywords/$sent':null};if(sent)back['mailboxIds/'+sent.id]=null;if(drafts)back['mailboxIds/'+drafts.id]=true;
          await jmap([['Email/set',{accountId:S.accountId,update:{[draftId]:back}},'0']]).catch(()=>{});
          bounceNotice(bad,subj,true,true);loadMailboxes();
          toast('发送失败：收件人不存在 —— '+rejectText(bad),8000);
          if(!$('#modal').classList.contains('on'))editDraft(draftId);
        }else{bounceNotice(bad,subj,false,false);
          setTimeout(()=>toast('部分收件人被拒收：'+rejectText(bad)+'。邮件已发给其他人，退信通知在收件箱。',8000),sch?3500:Math.min(120000,Math.max(0,new Date(hold).getTime()-Date.now()))+800)}})}
    try{const fd=+(($('#c-follow')||{}).value||0);if(fd>0){const t0=new Date(holdUntil).getTime();addFollowup({eid:draftId,subj:$('#c-subj').value,to:to.map(a=>a.email),sent:t0,due:t0+fd*86400000})}}catch(e){}
    S.draftId=null;$('#modal').classList.remove('on');
    if(scheduled)toast('已定时 '+fmtFull(holdUntil)+' 发送，可在「定时发送」取消',6000);
    else toastCountdown(holdUntil,'撤销',async()=>{
      try{await cancelSubmission(subId,draftId,false);editDraft(draftId)}catch(e){toast(e.message,5000)}});
    extra('/extra/policy/after-send',{method:'POST',body:{rcpts:[...to,...cc,...bcc].map(a=>a.email),
      subject:$('#c-subj').value,text:richText()}}).catch(()=>{});
    loadMailboxes();
    if(S.curBox&&S.byRole.sent&&S.curBox.id===S.byRole.sent.id)loadMails(true);
  }catch(e){
    if(!navigator.onLine||/failed to fetch|network|load failed/i.test(e.message||'')){
      queueSend({to,cc,bcc,subj:$('#c-subj').value,text:richText(),html:richHtml(),from:S.fromEmail||S.email,
        atts:confOn?[]:S.composeAtts.map(a=>({blobId:a.blobId,name:a.name,type:a.type,...(a.inline&&a.cid?{cid:a.cid,disposition:'inline'}:{})})),
        holdUntil:scheduled?holdUntil:null,confidential:!!confOn,confHours});
      $('#modal').classList.remove('on');
    }else toast(e.message,5000);
  }
  btn.disabled=false;btn.textContent='发送';
}

/* Stalwart refuses a local recipient that does not exist (550 5.1.1) while it accepts the submission:
   the submission is still "created", the refusal is only in deliveryStatus, and no bounce is generated.
   Read it back so the sender learns about it, and leave a bounce-style notice in the inbox. */
async function rejectedRcpts(subId){
  try{const [g]=await jmap([['EmailSubmission/get',{accountId:S.accountId,ids:[subId],properties:['deliveryStatus']},'0']]);
    const ds=(g.list&&g.list[0]&&g.list[0].deliveryStatus)||{};
    return Object.entries(ds).filter(([,v])=>v&&v.delivered==='no').map(([email,v])=>({email,reply:String(v.smtpReply||'').trim()}))}
  catch(e){return[]}}
function rejectText(bad){return bad.map(b=>b.email+(b.reply?'（'+b.reply+'）':'')).join('；')}
async function bounceNotice(bad,subj,allFailed,restored){
  const inbox=S.byRole.inbox;if(!inbox||!bad.length)return;
  const lines=['这是 DTROS Mail 根据发信服务器的回复生成的退信通知。','',
    allFailed?'你的邮件没有发送给任何人：收件人被服务器拒收。':'你的邮件已发给其他收件人，但以下收件人被服务器拒收：','',
    ...bad.map(b=>'  '+b.email+'\n    服务器回复：'+(b.reply||'无')),'',
    '主题：'+(subj||'(无主题)'),'',
    '最常见的原因是地址拼写错误，或这个邮箱不存在。请核对地址后重新发送。'+(restored?'原邮件已放回「草稿」。':'')];
  try{await jmap([['Email/set',{accountId:S.accountId,create:{b:{mailboxIds:{[inbox.id]:true},keywords:{},
    from:[{name:'Mail Delivery System',email:'mailer-daemon@'+((S.email||'').split('@')[1]||'example.org')}],to:[{email:S.fromEmail||S.email}],
    subject:'退信：邮件未能送达'+(subj?' - '+subj:''),receivedAt:new Date().toISOString(),
    bodyValues:{t:{value:lines.join('\n'),charset:'utf-8'}},textBody:[{partId:'t',type:'text/plain'}]}}},'0']]);
    loadMailboxes();if(S.curBox&&S.curBox.id===inbox.id&&!S.query)loadMails(true)}catch(e){}}
function richHtml(){const el=$('#c-body');if(!el)return'';
  const c=el.cloneNode(true);c.querySelectorAll('img[data-cid]').forEach(i=>i.setAttribute('src','cid:'+i.dataset.cid));
  const{html}=sanitizeHtml(c.innerHTML,false);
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
  if(S.google){S.session.apiUrl='/google-oauth/jmap/';
    if(S.session.downloadUrl)S.session.downloadUrl='/google-oauth/jmap/download/{accountId}/{blobId}/{name}?type={type}';
    if(S.session.uploadUrl)S.session.uploadUrl='/google-oauth/jmap/upload/{accountId}/';}
  S.accountId=S.session.primaryAccounts?.['urn:ietf:params:jmap:mail']||Object.keys(S.session.accounts||{})[0];
  try{renderShell();entBoot()}catch(e){document.querySelector('#app').innerHTML='<div style="padding:40px;font-family:sans-serif">界面加载出错：'+esc(e.message)+'<br><br><button id="app-reload" style="padding:10px 18px;border-radius:10px;background:#1a73e8;color:#fff;border:none;cursor:pointer">刷新重试</button></div>';const b=document.querySelector('#app-reload');if(b)b.onclick=()=>location.reload();return}
  try{await prefInit()}catch(e){PS.ready=true}
  try{loadSettings()}catch(e){S.settings={name:'',signature:''}}
  try{loadLocalFeatures()}catch(e){S.labels=[];S.templates=[];S.accounts=[]}
  try{loadV()}catch(e){S.saved=[];S.followups=[];S.screen={ok:[],no:[]};S.unsubbed=[];S.fuDue=[]}
  try{initRoundU()}catch(e){}
  try{initV()}catch(e){}
  try{saveAccount(S.email)}catch(e){}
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
async function extra(path,opts={}){const r=await fetch(path,{method:opts.method||'GET',
  headers:ah(opts.body?{'Content-Type':'application/json'}:{}),body:opts.body?JSON.stringify(opts.body):undefined});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('请求失败 '+r.status));return j}
function lsGet(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}
function lsSet(k,v){localStorage.setItem(k,JSON.stringify(v))}
function normEmail(e){return String(e||'').trim().toLowerCase()}
function dedupeAccounts(list){const seen=new Set(),out=[];for(const a of (Array.isArray(list)?list:[])){if(!a||!a.email)continue;const email=normEmail(a.email);if(!email||seen.has(email))continue;seen.add(email);out.push({...a,email})}return out.slice(0,8)}
function labelKw(slug){slug=String(slug||'');return 'label-'+(/^[a-z0-9-]+$/.test(slug)?slug:'_'+[...new TextEncoder().encode(slug)].map(b=>b.toString(16).padStart(2,'0')).join(''))}
function labelSlug(n){return n.trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g,'-').replace(/^-|-$/g,'')||'label'}
function loadLocalFeatures(){S.labels=lsGet('dtros-labels-'+S.email,[]);if(!Array.isArray(S.labels))S.labels=[];S.labels=S.labels.filter(l=>l&&typeof l==='object'&&l.slug&&l.name);
  S.templates=lsGet('dtros-templates-'+S.email,[]);if(!Array.isArray(S.templates))S.templates=[];
  S.accounts=dedupeAccounts(lsGet('dtros-accounts',[])).map(a=>({email:a.email}));lsSet('dtros-accounts',S.accounts);S.deviceId=localStorage.getItem('dtros-device-id');
  if(!S.deviceId){S.deviceId='dev-'+Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('dtros-device-id',S.deviceId)}}
async function loadIdentities(){try{const [idn]=await jmap([['Identity/get',{accountId:S.accountId},'0']]);
  S.identities=idn.list||[];S.identity=S.identities.find(i=>normEmail(i.email)===S.email)||S.identities[0];
  if(!S.fromEmail)S.fromEmail=S.email;}catch(e){S.identities=[]}}
function curIdentity(){return S.identities.find(i=>i.email===(S.fromEmail||S.email))||S.identity}
function renderViews(){const el=$('#view-list');if(!el)return;
  el.innerHTML=`${viewShown('star')?`<button class="folder ${S.view==='star'?'on':''}" data-view="star"><span class="folder-l">${ic('star')}<span>星标邮件</span></span></button>`:''}
  ${viewShown('scheduled')?`<button class="folder ${S.view==='scheduled'?'on':''}" data-view="scheduled"><span class="folder-l">${ic('clock')}<span>定时发送</span></span></button>`:''}
  ${viewShown('snoozed')?`<button class="folder ${S.view==='snoozed'?'on':''}" data-view="snoozed"><span class="folder-l">${ic('snooze')}<span>稍后处理</span></span></button>`:''}
  ${viewsExtraHtml()}
  <div class="side-h">标签 <button id="label-new" title="新建标签">＋</button></div>`+
  S.labels.filter(labelShown).map(l=>`<button class="folder ${S.view==='label:'+l.slug?'on':''}" data-view="label:${esc(l.slug)}"><span class="label-dot" style="background:${esc(l.color)}"></span>${esc(l.name)}</button>`).join('');
  $$('#view-list [data-view]').forEach(b=>b.onclick=()=>{S.view=b.dataset.view;S.query='';$('#q').value='';S.checked.clear();
    {const mar=$('#mark-all-read');if(mar)mar.hidden=['scheduled','snoozed'].includes(S.view)}
    closeReading();window.__closeDrawer&&window.__closeDrawer();renderFolders();renderViews();
    if(S.view==='scheduled')loadScheduled();else if(S.view==='snoozed')loadSnoozed();else loadMails(true)});
  el.insertAdjacentHTML('beforeend',savedHtml());bindViewsExtra();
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
  renderList();const b=$('#a-star');if(b){b.innerHTML=starIc(on);b.title=on?'取消星标':'加星标';b.setAttribute('aria-label',b.title)}}
async function applyLabel(m,slug){if(!slug)return;const kw=labelKw(slug);
  const on=!(m.keywords&&m.keywords[kw]);
  await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{['keywords/'+kw]:on?true:null}}},'0']]);
  m.keywords=m.keywords||{};on?m.keywords[kw]=true:delete m.keywords[kw];
  const s=S.mails.find(x=>x.id===m.id);if(s)s.keywords={...m.keywords};
  renderList();toast(on?'已打标签':'已移除标签');}
function labelChips(m){return S.labels.filter(l=>m.keywords&&m.keywords[labelKw(l.slug)])
  .map(l=>`<span class="label-chip" style="background:${esc(l.color)}">${esc(l.name)}</span>`).join('')}
/* accounts */
function saveAccount(email){email=normEmail(email);let list=dedupeAccounts(lsGet('dtros-accounts',[])).filter(a=>a.email!==email).map(a=>({email:a.email}));
  list.unshift({email});list=list.slice(0,8);lsSet('dtros-accounts',list);S.accounts=list}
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

function renderAccountMenu(){const el=$('#account-menu');if(!el)return;
  S.accounts=dedupeAccounts(S.accounts);const others=S.accounts.filter(a=>a.email!==normEmail(S.email));
  el.innerHTML=`<div class="am-head"><b>${esc(S.email)}</b><small>当前账号</small></div><button id="am-photo">更换个人头像</button>`+
    others.map(a=>`<button data-switch="${esc(a.email)}">切换到 ${esc(a.email)}</button>`).join('')+
    `<button id="am-add">＋ 添加账号</button>`+
    others.map(a=>`<button data-remove-acct="${esc(a.email)}" class="am-danger">移除 ${esc(a.email)}</button>`).join('');
  $$('#account-menu [data-switch]').forEach(b=>b.onclick=()=>switchAccount(b.dataset.switch));
  $$('#account-menu [data-remove-acct]').forEach(b=>b.onclick=()=>{
    const em=normEmail(b.dataset.removeAcct);fetch('/extra/auth/forget',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:em})}).catch(()=>{});
    S.accounts=dedupeAccounts(S.accounts).filter(a=>a.email!==em);lsSet('dtros-accounts',S.accounts);renderAccountMenu()});
  $('#am-photo').onclick=editProfilePhoto;
  const add=$('#am-add');if(add)add.onclick=addAccount;}
/* password transport encryption: each submit seals the password with a one-time AES-256-GCM key,
   wrapped with the server's RSA-OAEP-256 public key. The request body carries no plaintext password. */
const pwSeal=(()=>{let pk=null;const te=new TextEncoder();
  const b64=u=>{const a=new Uint8Array(u);let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)};
  async function key(force){if(pk&&!force&&Date.now()-pk.at<1800000)return pk;
    const r=await fetch('/extra/auth/pubkey',{credentials:'same-origin',cache:'no-store'});
    if(!r.ok)throw new Error('无法获取加密公钥，请刷新后重试');const j=await r.json();
    const der=Uint8Array.from(atob(j.spki),c=>c.charCodeAt(0));
    pk={kid:j.kid,skew:(j.now||Date.now())-Date.now(),at:Date.now(),
      key:await crypto.subtle.importKey('spki',der,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt'])};return pk}
  async function seal(purpose,fields,force){const k=await key(force);
    const ck=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
    const aes=await crypto.subtle.importKey('raw',ck,'AES-GCM',false,['encrypt']);
    const pt=te.encode(JSON.stringify({ts:Date.now()+k.skew,n:b64(crypto.getRandomValues(new Uint8Array(18))),f:fields}));
    const c=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(purpose)},aes,pt);
    const wk=await crypto.subtle.encrypt({name:'RSA-OAEP'},k.key,ck);
    return {kid:k.kid,k:b64(wk),iv:b64(iv),c:b64(c)}}
  /* POST body plus sealed secret fields; retries once with a fresh key if the server asks */
  async function post(url,purpose,body,secret,headers){let r;
    for(let i=0;i<2;i++){
      r=await fetch(url,{method:'POST',credentials:'same-origin',headers:headers||{'Content-Type':'application/json'},
        body:JSON.stringify({...body,enc:await seal(purpose,secret,i>0)})});
      if(i===0&&r.status===400){const j=await r.clone().json().catch(()=>({}));if(j.reseal)continue}
      break}
    return r}
  return {post}})();
async function authPost(path,body,secret){const r=secret?await pwSeal.post(path,'login',body,secret):await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||('请求失败 '+r.status));e.status=r.status;e.totp=!!j.totp_required;e.need=!!j.need_password;throw e}return j}
async function loginWithPrompt(email,mode){
  const pass=prompt('输入 '+email+' 的密码');if(!pass)return false;
  try{await authPost('/extra/auth/login',{email,mode,remember:true},{password:pass})}
  catch(e){if(!e.totp)throw e;const code=prompt('该账号已开启两步验证，输入 6 位动态码');if(!code)return false;
    await authPost('/extra/auth/login',{email,code,mode,remember:true},{password:pass})}
  return true}
async function switchAccount(email){email=normEmail(email);
  try{
    try{await authPost('/extra/auth/switch',{email})}
    catch(e){if(!e.need)throw e;toast(e.message,4000);if(!await loginWithPrompt(email,'add'))return}
    try{localStorage.setItem('dtros-has-session','1')}catch(e){}
    location.reload();
  }catch(e){toast('切换失败：'+e.message,5000)}}
async function addAccount(){const raw=prompt('邮箱地址');if(!raw)return;const email=normEmail(raw);
  if(email===normEmail(S.email)){toast('这就是当前账号');return}
  try{if(!await loginWithPrompt(email,'alt'))return;
    let list=dedupeAccounts(lsGet('dtros-accounts',[])).filter(a=>a.email!==email).map(a=>({email:a.email}));
    list.splice(1,0,{email});lsSet('dtros-accounts',list.slice(0,8));S.accounts=list.slice(0,8);
    toast('账号已添加，点击头像切换');renderAccountMenu();
  }catch(e){toast(e.message,5000)}}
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
    $$('#file-list [data-file-copy]').forEach(b=>b.onclick=()=>{navigator.clipboard?.writeText('https://webmail.example.com/f/'+b.dataset.fileCopy);toast('链接已复制')});
    $$('#file-list [data-file-del]').forEach(b=>b.onclick=async()=>{await extra('/extra/files/delete',{method:'POST',body:{token:b.dataset.fileDel}});renderFileLinks()});
  }catch(e){el.textContent='加载失败：'+e.message}}
/* translate + AI */
const TR_LANG={en:'英语',de:'德语',fr:'法语',es:'西班牙语',pt:'葡萄牙语',it:'意大利语',nl:'荷兰语',ja:'日语',ko:'韩语',ru:'俄语',uk:'乌克兰语',ar:'阿拉伯语',fa:'波斯语',ur:'乌尔都语',he:'希伯来语',hi:'印地语',th:'泰语',vi:'越南语',id:'印度尼西亚语',tr:'土耳其语',pl:'波兰语',sv:'瑞典语',da:'丹麦语',no:'挪威语',fi:'芬兰语',cs:'捷克语',zh:'中文'};
function mailPlainText(m){
  let t=bodyText(m)||'';
  if(!t.trim()){const h=bodyHtml(m);if(h){try{t=new DOMParser().parseFromString(h,'text/html').body.textContent||''}catch(e){}}}
  return t.replace(/\s+\n/g,'\n').trim()}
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
  /* compare Han characters with Latin *words*: a product name, a code block or a long token must not outvote the Chinese text */
  const latinWords=count(/[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]{2,}/g);
  if(han>=10&&han>=latinWords*0.6)return'zh';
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
  if(han>=10)return'zh';
  if(/[àâçéèêëîïôûùüÿæœ]/i.test(text))return'fr';
  if(/[ñ¡¿]/i.test(text))return'es';
  if(/[ãõ]/i.test(text))return'pt';
  if(/[äöüß]/i.test(text))return'de';
  if(/[åøæ]/i.test(text))return'da';
  return'en'}
async function detectMailLang(m){
  const sample=((m.subject||'')+'\n'+mailPlainText(m)).slice(0,4000);
  if(sample.trim().length<15)return null;
  try{if(window.LanguageDetector){
    const det=await LanguageDetector.create();
    const res=await det.detect(sample);
    const top=(res||[])[0];
    if(top&&top.detectedLanguage&&top.confidence>=0.5){
      const code=top.detectedLanguage.split('-')[0];
      if(code==='zh')return'zh';
      if(TR_LANG[code])return code;
    }}}catch(e){}
  return detectLangHeuristic(sample)}
function trPrefs(key){const v=lsGet(key,[]);return Array.isArray(v)?v:[]}
function trSetPref(key,code,on){
  const set=new Set(trPrefs(key));if(on)set.add(code);else set.delete(code);lsSet(key,[...set])}
function chunkText(text,max){
  const out=[];let cur='';
  for(const para of String(text).split(/\n{2,}/)){
    if((cur+'\n\n'+para).length<=max){cur=cur?cur+'\n\n'+para:para;continue}
    if(cur)out.push(cur);cur='';
    let rest=para;
    while(rest.length>max){let cut=rest.lastIndexOf(' ',max);if(cut<max*0.5)cut=max;
      out.push(rest.slice(0,cut));rest=rest.slice(cut).trimStart()}
    cur=rest}
  if(cur)out.push(cur);return out.filter(x=>x.trim())}
async function translateTextLocal(text,src){
  if(!window.Translator)throw new Error('no Translator API');
  if(Translator.availability){
    const av=await Translator.availability({sourceLanguage:src,targetLanguage:'zh'});
    if(av==='unavailable')throw new Error('local pair unavailable')}
  const tr=await Translator.create({sourceLanguage:src,targetLanguage:'zh'});
  const parts=[];
  for(const c of chunkText(text,1500))parts.push(await tr.translate(c));
  return parts.join('\n\n')}
async function translateTextFallback(text){
  const parts=[];
  for(const c of chunkText(text,450)){
    const j=await extra('/extra/translate',{method:'POST',body:{text:c,target:'zh-CN'}});
    if(!j.translated)throw new Error('翻译服务无结果');
    parts.push(j.translated)}
  return parts.join('\n\n')}

function protectForTranslate(text){
  const keep=[];
  const stash=v=>{keep.push(v);return 'DTROSKEEP'+(keep.length-1)+'TOKEN'};
  let t=String(text||'');
  t=t.replace(/```[\s\S]*?```|`[^`\n]+`/g,m=>stash(m));
  t=t.replace(/https?:\/\/[^\s<>\[\](){}'"]+|www\.[^\s<>\[\](){}'"]+/g,m=>{
    const trail=m.match(/[.,;:!?]+$/);const core=trail?m.slice(0,-trail[0].length):m;
    return stash(core)+(trail?trail[0]:'')});
  t=t.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g,m=>stash(m));
  const restore=s=>{
    let out=String(s||'');
    out=out.replace(/DTROS\s*KEEP\s*(\d+)\s*TOKEN/gi,(m,i)=>keep[+i]!=null?keep[+i]:m);
    /* translator dropped a placeholder: append the kept token so the link is not lost */
    keep.forEach((v,i)=>{if(!out.includes(v))out+='\n'+v});
    return out};
  return {text:t,restore};
}
/* Translate only text nodes inside the mail iframe: HTML structure, styles,
   links and buttons stay exactly as the sender made them. */
async function translateFrameInPlace(frame,src){
  const doc=frame.contentDocument;if(!doc||!doc.body)return false;
  const walker=doc.createTreeWalker(doc.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
    const p=n.parentElement;if(!p)return NodeFilter.FILTER_REJECT;
    if(/^(SCRIPT|STYLE|CODE|PRE)$/.test(p.tagName))return NodeFilter.FILTER_REJECT;
    const t=n.nodeValue.trim();if(!t||t.length<2)return NodeFilter.FILTER_REJECT;
    if(/^(https?:\/\/|www\.)\S+$/.test(t))return NodeFilter.FILTER_REJECT;
    if(/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(t))return NodeFilter.FILTER_REJECT;
    if(!/[A-Za-z\u00c0-\u024f\u0400-\u04ff\u3040-\u30ff\uac00-\ud7a3]/.test(t))return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT}});
  const nodes=[];let n;while((n=walker.nextNode())&&nodes.length<400)nodes.push(n);
  if(!nodes.length)return false;
  const SEP='\n@@DTROSSEP@@\n';
  const texts=nodes.map(x=>x.nodeValue.trim());
  let joined=texts.join(SEP),out=null;
  try{out=await translateTextLocal(joined,src)}catch(e){
    try{out=await translateTextFallback(joined)}catch(e2){return false}}
  let parts=String(out).split(/@@\s*DTROSSEP\s*@@/);
  if(parts.length!==texts.length){
    /* separator mangled: fall back to per-node translation */
    parts=[];
    for(const t of texts){
      let r=t;
      try{r=await translateTextLocal(t,src)}catch(e){try{r=await translateTextFallback(t)}catch(e2){}}
      parts.push(r);
    }
  }
  nodes.forEach((node,i)=>{
    const v=(parts[i]||'').trim();if(!v)return;
    const lead=(node.nodeValue.match(/^\s*/)||[''])[0];
    const tail=(node.nodeValue.match(/\s*$/)||[''])[0];
    node.nodeValue=lead+v+tail;
  });
  /* refit frame height after text length changes */
  try{frame.dispatchEvent(new Event('load'))}catch(e){}
  return true;
}
async function translateMail(m,opts={}){
  const bar=$('#translate-bar');
  const src=opts.lang||await detectMailLang(m);
  if(!src||src==='zh'){if(opts.force)toast('这封邮件已是中文，无需翻译');if(bar)bar.innerHTML='';return}
  const rawText=mailPlainText(m).slice(0,12000);
  const prot=protectForTranslate(rawText);const text=prot.text;
  if(!text.trim()){toast('无正文可翻译');return}
  if(bar)bar.innerHTML=`<div class="tr-bar"><span class="tr-globe">🌐</span><span>${esc(TR_LANG[src]||src)}→中文(简体)</span><span class="tr-status">翻译中…</span></div>`;
  let translated=null,source='';
  try{translated=await translateTextLocal(text,src);source='Chrome 本地翻译（免费，内容不离开设备）'}
  catch(e){try{translated=await translateTextFallback(text);source='MyMemory 翻译（正文已发送至该服务）'}
    catch(e2){toast('翻译失败：'+e2.message,5000);renderTranslateOffer(m,src);return}}
  if(!S.sel||S.sel.id!==m.id)return; /* user moved on */
  let subjTr='';
  if((m.subject||'').trim()){
    try{subjTr=await translateTextLocal(m.subject,src)}
    catch(e){try{subjTr=await translateTextFallback(m.subject)}catch(e2){}}}
  if(!S.sel||S.sel.id!==m.id)return;
  translated=prot.restore(translated);
  const box=$('#mail-body');
  const frame=box.querySelector('iframe.mail-frame');
  let inPlace=false;
  if(frame&&frame.contentDocument&&frame.contentDocument.body){
    try{inPlace=await translateFrameInPlace(frame,src)}catch(e){inPlace=false}
  }
  if(!inPlace){
    /* plain-text mail (or frame unavailable): keep paragraphs + clickable links */
    box.innerHTML='<div class="plain-body tr-body">'+plainParas(translated)+'</div>'
      +(mailPlainText(m).length>12000?'<p class="tr-note">正文较长，仅翻译前 12000 字。</p>':'');
  }
  if(subjTr){const h=document.querySelector('.read-subject h2');if(h)h.textContent=subjTr;
    S.trSubject=subjTr;S.trSubjectId=m.id;updateTitle()}
  renderTranslateDone(m,src,source)}
function renderTranslateOffer(m,src){
  const bar=$('#translate-bar');if(!bar||!S.sel||S.sel.id!==m.id)return;
  const name=TR_LANG[src]||src;
  bar.innerHTML=`<div class="tr-bar"><span class="tr-globe">🌐</span><span class="tr-pair">${esc(name)}→中文(简体)</span>
    <button id="tr-go" class="tr-btn tr-primary">翻译邮件</button>
    <button id="tr-always" class="tr-btn">始终翻译${esc(name)}</button>
    <button id="tr-x" class="tr-x" aria-label="关闭">×</button></div>`;
  $('#tr-go').onclick=()=>translateMail(m,{lang:src});
  $('#tr-always').onclick=()=>{trSetPref('dtros-translate-always',src,true);
    trSetPref('dtros-translate-never',src,false);toast('以后'+name+'邮件将自动翻译');translateMail(m,{lang:src})};
  $('#tr-x').onclick=()=>{S.trDismissed=S.trDismissed||new Set();S.trDismissed.add(m.id);bar.innerHTML=''}}
function renderTranslateDone(m,src,source){
  const bar=$('#translate-bar');if(!bar)return;
  const name=TR_LANG[src]||src,always=trPrefs('dtros-translate-always').includes(src);
  bar.innerHTML=`<div class="tr-bar"><span class="tr-globe">🌐</span><span class="tr-pair">已翻译为中文(简体)</span>
    <span class="tr-source">${esc(source||'')}</span>
    <button id="tr-orig" class="tr-btn">显示原文</button>
    <button id="tr-settings" class="tr-btn">翻译设置</button>
    <button id="tr-x" class="tr-x" aria-label="关闭">×</button>
    <div id="tr-settings-box" class="tr-settings" hidden>
      <label><input type="checkbox" id="tr-always-cb" ${always?'checked':''}> 始终翻译${esc(name)}</label>
      <button id="tr-never" class="tr-btn">不再提示${esc(name)}</button>
      <button id="tr-clear" class="tr-btn">清除全部翻译偏好</button>
    </div></div>`;
  $('#tr-orig').onclick=()=>{S.trSubject=null;S.trSubjectId=null;
    const h=document.querySelector('.read-subject h2');if(h)h.textContent=m.subject||'(无主题)';
    updateTitle();renderBody(m);renderTranslateOffer(m,src)};
  $('#tr-settings').onclick=()=>{const b=$('#tr-settings-box');b.hidden=!b.hidden};
  $('#tr-always-cb').onchange=e=>{trSetPref('dtros-translate-always',src,e.target.checked);
    if(e.target.checked)trSetPref('dtros-translate-never',src,false);
    toast(e.target.checked?'以后'+name+'邮件将自动翻译':'已取消始终翻译'+name)};
  $('#tr-never').onclick=()=>{trSetPref('dtros-translate-never',src,true);
    trSetPref('dtros-translate-always',src,false);bar.innerHTML='';toast('不再提示翻译'+name)};
  $('#tr-clear').onclick=()=>{lsSet('dtros-translate-always',[]);lsSet('dtros-translate-never',[]);
    const cb=$('#tr-always-cb');if(cb)cb.checked=false;toast('翻译偏好已清除')};
  $('#tr-x').onclick=()=>{bar.innerHTML=''}}
async function maybeTranslateBanner(m){
  const bar=$('#translate-bar');if(!bar)return;bar.innerHTML='';
  if(S.trDismissed&&S.trDismissed.has(m.id))return;
  const src=await detectMailLang(m);
  if(!S.sel||S.sel.id!==m.id||!src||src==='zh')return;
  if(trPrefs('dtros-translate-never').includes(src))return;
  if(trPrefs('dtros-translate-always').includes(src)){translateMail(m,{lang:src});return}
  renderTranslateOffer(m,src)}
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
      +'<label>'+(st.bound?'更换为新的安全邮箱':'安全邮箱')+'<input id="recovery-email" type="email" autocomplete="email" placeholder="例如：you@gmail.com" value="'+esc(st.pending_email||'')+'"></label>'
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
    if(!ids.length){el.innerHTML='<p class="st-empty">还没有专用密码</p>';return}
    const[g]=await jmap([['x:AppPassword/get',{accountId:S.accountId,ids,properties:['id','description','createdAt','expiresAt']},'0']]);
    el.innerHTML='<div class="st-tw"><table class="st-table"><thead><tr><th>名称</th><th>创建时间</th><th>到期</th><th></th></tr></thead><tbody>'+(g.list||[]).map(a=>`<tr><td><b>${esc(a.description||'应用密码')}</b></td>
      <td>${fmtFull(a.createdAt)}</td><td>${a.expiresAt?fmtFull(a.expiresAt):'永不过期'}</td>
      <td class="st-r"><button class="st-link-danger" data-apppw-revoke="${esc(a.id)}">撤销</button></td></tr>`).join('')+'</tbody></table></div>';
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
  S.threadMode=localStorage.getItem('dtros-thread-'+S.email)==='1';
  S.expandedThreads=new Set();S.groups=[];S.privacyStats=null;
  loadGroups().catch(()=>{});
  window.addEventListener('online',()=>{toast('已恢复联网，同步离线队列…');flushQueue().catch(()=>{});loadMails(true).catch(()=>{})});
  window.addEventListener('offline',()=>toast('已离线：可看已缓存邮件，发送将排队',5000));
  if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data&&e.data.type==='dtros-flush-queue')flushQueue().catch(()=>{})});
  flushQueue().catch(()=>{});
}
function bindRoundU(){
  const tt=$('#thread-toggle');if(tt){const sync=()=>{tt.textContent=S.threadMode?'会话：开':'会话：关';tt.classList.toggle('on',!!S.threadMode)};
    tt.onclick=()=>{S.threadMode=!S.threadMode;localStorage.setItem('dtros-thread-'+S.email,S.threadMode?'1':'0');sync();renderList()};sync()}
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
function parseSizeQ(v){const m=String(v).trim().match(/^(\d+(?:\.\d+)?)\s*([kmg]?)b?$/i);if(!m)return 0;
  return Math.round(+m[1]*({'':1,k:1024,m:1048576,g:1073741824}[m[2].toLowerCase()]))}
function parseAgeQ(v){const m=String(v).trim().match(/^(\d+)([dwmy])$/i);if(!m)return 0;
  return +m[1]*({d:864e5,w:6048e5,m:2592e6,y:31536e6}[m[2].toLowerCase()])}
/* query-string helpers used by the filter chips / advanced search */
const Q_RE=k=>new RegExp('(^|\\s)-?'+k+':(?:"[^"]*"|\\S+)','gi');
function qGet(q,k){const m=String(q||'').match(new RegExp('(?:^|\\s)'+k+':(?:"([^"]*)"|(\\S+))','i'));return m?(m[1]??m[2]):null}
function qSet(q,k,v){q=String(q||'').replace(Q_RE(k),' ').replace(/\s+/g,' ').trim();
  if(v!=null&&v!=='')q=(q+' '+k+':'+(/\s/.test(v)?'"'+v+'"':v)).trim();return q}
function qWords(q){return String(q||'').replace(/(^|\s)-?[a-z_]+:(?:"[^"]*"|\S+)/gi,' ').replace(/(^|\s)-(?:"[^"]*"|\S+)/g,' ')
  .match(/"[^"]+"|\S+/g)?.map(w=>w.replace(/"/g,'')).filter(w=>w.length>0)||[]}
function hlText(str){const ws=S.query?qWords(S.query).filter(w=>w.length>=1).sort((a,b)=>b.length-a.length):[];
  const t=String(str??'');if(!ws.length)return esc(t);
  const re=new RegExp('('+ws.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return t.split(re).map((p,i)=>i%2?'<mark class="q-hl">'+esc(p)+'</mark>':esc(p)).join('')}
function doSearch(q){q=String(q||'').trim();const i=$('#q');if(i)i.value=q;saveRecentSearch(q);hideSuggest();closeAdvSearch();
  const sm=$('#settings-modal');if(sm)sm.classList.remove('on');
  S.query=q;S.checked.clear();closeReading();syncSearchUi();loadMails(true)}
function syncSearchUi(){const c=$('#q-clear');if(c)c.hidden=!($('#q')&&$('#q').value);renderSearchChips()}
function renderSearchChips(){let bar=$('#search-chips');
  if(!bar){const tabs=$('#cat-tabs');if(!tabs)return;bar=document.createElement('div');bar.id='search-chips';bar.className='search-chips';tabs.parentNode.insertBefore(bar,tabs)}
  if(!S.query){bar.hidden=true;bar.innerHTML='';return}bar.hidden=false;
  const q=S.query,from=qGet(q,'from'),to=qGet(q,'to'),nt=qGet(q,'newer_than'),att=/(^|\s)has:attachment\b/i.test(q),unread=/(^|\s)is:unread\b/i.test(q);
  const AGE={'1d':'过去 1 天','7d':'过去 7 天','30d':'过去 30 天','1y':'过去 1 年'};
  const chip=(id,label,on,menu)=>'<button class="q-chip'+(on?' on':'')+'" data-qchip="'+id+'"'+(menu?' aria-haspopup="menu"':' aria-pressed="'+on+'"')+'>'+esc(label)+(menu?' <span aria-hidden="true">▾</span>':'')+'</button>';
  bar.innerHTML=chip('from',from?'发件人：'+(from==='me'?'我':from):'发件人',!!from,1)+chip('time',nt?(AGE[nt]||'过去 '+nt):'不限时间',!!nt,1)
    +chip('att','包含附件',att)+chip('to',to?'收件人：'+(to==='me'?'我':to):'收件人',!!to,1)+chip('unread','未读邮件',unread)
    +'<button class="q-adv" data-qchip="adv">高级搜索</button>'
    +((S.saved||[]).some(x=>x.q===S.query.trim())?'<span class="q-saved">'+ic('bookmark')+'已保存</span>':'<button class="q-adv q-save" id="q-save">'+ic('bookmark')+'保存搜索</button>')
    +'<div class="q-menu" id="q-menu" role="menu" hidden></div>';
  const sv=$('#q-save');if(sv)sv.onclick=saveCurrentSearch}
function chipMenu(btn,kind){const menu=$('#q-menu');if(!menu)return;
  let items=[];const q=S.query;
  if(kind==='time')items=[['','不限时间'],['1d','过去 1 天'],['7d','过去 7 天'],['30d','过去 30 天'],['1y','过去 1 年']];
  else{const seen=new Set(),list=[];const me=(S.email||'').toLowerCase();
    for(const m of S.mails){for(const a of (kind==='from'?m.from:[...(m.to||[]),...(m.cc||[])])||[]){const e=(a.email||'').toLowerCase();
      if(e&&!seen.has(e)){seen.add(e);list.push([e,a.name?a.name+' <'+e+'>':e])}}if(list.length>=8)break}
    items=[['','不限'],['me','我']].concat(list.filter(x=>x[0]!==me))}
  const key=kind==='time'?'newer_than':kind,cur=qGet(q,key)||'';
  menu.innerHTML=items.map(([v,l])=>'<button role="menuitem" data-qv="'+esc(v)+'"'+(v===cur?' class="on"':'')+'>'+esc(l)+'</button>').join('')
    +(kind!=='time'?'<div class="q-menu-in"><input placeholder="输入邮箱或名字，回车"></div>':'');
  menu.style.left=btn.offsetLeft+'px';menu.hidden=false;
  menu.onclick=e=>{const b=e.target.closest('[data-qv]');if(!b)return;menu.hidden=true;doSearch(qSet(S.query,key,b.dataset.qv||null))};
  const inp=menu.querySelector('input');if(inp){inp.focus();inp.onkeydown=e=>{if(e.key==='Enter'&&inp.value.trim()){menu.hidden=true;doSearch(qSet(S.query,key,inp.value.trim()))}if(e.key==='Escape')menu.hidden=true}}
  setTimeout(()=>document.addEventListener('click',function off(e){if(!menu.contains(e.target)){menu.hidden=true;document.removeEventListener('click',off)}}),0)}
function initSearchChips(){document.addEventListener('click',e=>{const b=e.target.closest('[data-qchip]');if(!b)return;const k=b.dataset.qchip;
  const tog=tok=>{const re=new RegExp('(^|\\s)'+tok+'(?=\\s|$)','i');return re.test(S.query)?S.query.replace(re,' ').replace(/\s+/g,' ').trim():(S.query+' '+tok).trim()};
  if(k==='att')doSearch(tog('has:attachment'));
  else if(k==='unread')doSearch(tog('is:unread'));
  else if(k==='adv')openAdvSearch();
  else{e.stopPropagation();chipMenu(b,k)}})}
/* ---- advanced search panel (Gmail-style) ---- */
function closeAdvSearch(){const p=$('#adv-search');if(p)p.hidden=true;const t=$('#q-tune');if(t)t.setAttribute('aria-expanded','false')}
function openAdvSearch(){let p=$('#adv-search');const box=$('#q')&&$('#q').parentElement;if(!box)return;hideSuggest();
  if(!p){p=document.createElement('div');p.id='adv-search';p.className='adv-search';p.setAttribute('role','dialog');p.setAttribute('aria-label','高级搜索');box.appendChild(p)}
  const q=($('#q').value||'').trim();
  const custom=S.mailboxes.filter(b=>!b.role&&b.name!=='Snoozed');
  const scopes=[['','所有邮件'],['in:inbox','收件箱'],['is:starred','星标邮件'],['in:sent','已发送'],['in:drafts','草稿'],['in:archive','归档'],['in:junk','垃圾邮件'],['in:trash','已删除'],['is:unread','未读邮件'],['is:read','已读邮件']]
    .concat(custom.map(b=>['in:'+(/\s/.test(b.name)?'"'+b.name+'"':b.name),b.name]),S.labels.map(l=>['label:'+l.slug,'标签：'+l.name]));
  const curScope=(scopes.find(([v])=>v&&new RegExp('(^|\\s)'+v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(\\s|$)','i').test(q))||[''])[0];
  const lg=qGet(q,'larger'),sm=qGet(q,'smaller'),sz=lg||sm||'';const szm=String(sz).match(/^(\d+(?:\.\d+)?)([kmg]?)/i)||[];
  const words=qWords(q).join(' '),neg=(q.match(/(^|\s)-(?!\w+:)(?:"[^"]*"|\S+)/g)||[]).map(x=>x.trim().slice(1).replace(/"/g,'')).join(' ');
  const f=(id,label,val,ph)=>'<label class="as-row"><span>'+label+'</span><input id="'+id+'" value="'+esc(val||'')+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+'></label>';
  p.innerHTML='<form id="as-form" autocomplete="off">'+f('as-from','发件人',qGet(q,'from'))+f('as-to','收件人',qGet(q,'to'))+f('as-subj','主题',qGet(q,'subject'))
    +f('as-has','包含字词',words)+f('as-not','不包含',neg)
    +'<div class="as-row"><span>大小</span><div class="as-line"><select id="as-szop"><option value="larger"'+(sm?'':' selected')+'>大于</option><option value="smaller"'+(sm?' selected':'')+'>小于</option></select><input id="as-sz" inputmode="decimal" value="'+esc(szm[1]||'')+'"><select id="as-szu"><option value="m"'+(!szm[2]||/m/i.test(szm[2])?' selected':'')+'>MB</option><option value="k"'+(/k/i.test(szm[2]||'')?' selected':'')+'>KB</option><option value=""'+(szm[1]&&!szm[2]?' selected':'')+'>字节</option></select></div></div>'
    +'<div class="as-row"><span>日期范围</span><div class="as-line"><select id="as-within"><option value="1">1 天</option><option value="3">3 天</option><option value="7">1 周</option><option value="14">2 周</option><option value="30">1 个月</option><option value="60">2 个月</option><option value="180">6 个月</option><option value="365">1 年</option></select><span class="as-mid">以内，日期</span><input type="date" id="as-date"></div></div>'
    +'<label class="as-row"><span>搜索</span><select id="as-scope">'+scopes.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===curScope?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>'
    +'<div class="as-checks"><label><input type="checkbox" id="as-att"'+(/(^|\s)has:attachment\b/i.test(q)?' checked':'')+'> 带有附件</label></div>'
    +'<div class="as-foot"><button type="button" class="as-filter" id="as-filter" title="用发件人/主题条件创建服务器过滤规则">创建过滤器</button><button type="submit" class="send" id="as-go">搜索</button></div></form>';
  p.hidden=false;const t=$('#q-tune');if(t)t.setAttribute('aria-expanded','true');$('#as-from').focus();
  const build=()=>{const v=id=>($(id).value||'').trim();let out=[];
    const put=(k,val)=>{if(val)out.push(k+':'+(/\s/.test(val)?'"'+val+'"':val))};
    put('from',v('#as-from'));put('to',v('#as-to'));put('subject',v('#as-subj'));
    if(v('#as-has'))out.push(v('#as-has'));
    v('#as-not').split(/\s+/).filter(Boolean).forEach(w=>out.push('-'+w));
    if(v('#as-sz')&&+v('#as-sz')>0)out.push($('#as-szop').value+':'+v('#as-sz')+($('#as-szu').value?$('#as-szu').value.toUpperCase():''));
    if(v('#as-date')){const d=new Date(v('#as-date')+'T00:00:00'),n=+$('#as-within').value,pad=x=>String(x).padStart(2,'0'),fmt=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
      out.push('after:'+fmt(new Date(d.getTime()-n*864e5)),'before:'+fmt(new Date(d.getTime()+(n+1)*864e5)))}
    if($('#as-scope').value)out.push($('#as-scope').value);
    if($('#as-att').checked)out.push('has:attachment');
    return out.join(' ')};
  const sync=()=>{$('#as-filter').disabled=!(($('#as-from').value||'').trim()||($('#as-subj').value||'').trim())};sync();
  p.addEventListener('input',sync);
  $('#as-form').onsubmit=e=>{e.preventDefault();const q2=build();if(!q2){toast('请至少填写一个搜索条件');return}doSearch(q2)};
  $('#as-filter').onclick=()=>{const from=($('#as-from').value||'').trim(),subj=($('#as-subj').value||'').trim();closeAdvSearch();
    $('#settings-open').click();setTimeout(()=>{try{stShowTab('filters');$('#rule-name').value=(from||subj).slice(0,40);$('#rule-from').value=from;$('#rule-subj').value=subj;$('#rule-name').focus();toast('已填好条件，选择动作后点「添加规则」')}catch(e){}},300)};
  p.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();closeAdvSearch();$('#q').focus()}}}
function parseSearch(q){
  const ops=[];let rest=' '+String(q||'')+' ';
  const re=/(-)?(from|to|cc|bcc|subject|body|label|in|is|has|before|after|larger|smaller|newer_than|older_than):(?:"([^"]+)"|(\S+))/gi;
  let m,found=false;
  while((m=re.exec(rest))){found=true;
    const neg=!!m[1],key=m[2].toLowerCase(),val=(m[3]||m[4]||'').trim();
    let cond=null;
    const meV=v=>v.toLowerCase()==='me'?S.email:v;
    if(key==='from')cond={from:meV(val)};else if(key==='to')cond={to:meV(val)};
    else if(key==='larger'||key==='smaller'){const b=parseSizeQ(val);if(b)cond=key==='larger'?{minSize:b}:{maxSize:b}}
    else if(key==='newer_than'||key==='older_than'){const ms=parseAgeQ(val);if(ms){const iso=new Date(Date.now()-ms).toISOString();cond=key==='newer_than'?{after:iso}:{before:iso}}}
    else if(key==='cc')cond={cc:val};else if(key==='bcc')cond={bcc:val};
    else if(key==='subject')cond={subject:val};else if(key==='body')cond={body:val};
    else if(key==='label')cond={hasKeyword:labelKw(labelSlug(val))};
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
      const lv=val.toLowerCase();
      const role={inbox:'inbox',sent:'sent',drafts:'drafts',draft:'drafts',junk:'junk',spam:'junk',trash:'trash',archive:'archive'}[lv];
      if(lv==='anywhere'||lv==='all'){/* whole account */}
      else{const box=(role&&S.byRole[role])||S.mailboxes.find(b=>b.name.toLowerCase()===lv||(ROLE_NAME[b.role]||'')===val);if(box)cond={inMailbox:box.id}}
    }
    if(cond)ops.push(neg?{operator:'NOT',conditions:[cond]}:cond);
  }
  let text=rest.replace(re,' ').replace(/\s+/g,' ').trim();
  /* -word / -"two words": exclude */
  text=text.replace(/(^|\s)-(?:"([^"]+)"|([^\s"]+))/g,(_,sp,a,b)=>{found=true;ops.push({operator:'NOT',conditions:[{text:a||b}]});return ' '}).replace(/\s+/g,' ').trim();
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
function catActive(){return S.view==='box'&&S.curBox&&S.curBox.role==='inbox'&&!S.query&&['social','promotions','updates'].some(catOn)}
function renderCatTabs(){
  const el=$('#cat-tabs');if(!el)return;
  if(!catActive()){el.innerHTML='';el.hidden=true;return}
  el.hidden=false;
  const counts=S.catCounts||{primary:S.curBox.totalEmails||0,social:0,promotions:0,updates:0};
  const unread=S.catUnread||{primary:S.curBox.unreadEmails||0,social:0,promotions:0,updates:0};
  if(!catOn(S.cat))S.cat='primary';
  el.innerHTML=CAT_DEFS.filter(([k])=>catOn(k)).map(([k,label,icon])=>`<button class="cat-tab ${S.cat===k?'on':''}" data-cat="${k}" aria-pressed="${S.cat===k}" title="${label}共 ${counts[k]} 封">${ic(icon,'cat-ic')}<span>${label}</span>${unread[k]?` <span class="cat-n">${unread[k]>99?'99+':unread[k]}</span>`:''}<small>${counts[k]}</small></button>`).join('');
  $$('#cat-tabs [data-cat]').forEach(b=>b.onclick=()=>{if(S.cat===b.dataset.cat)return;
    S.cat=b.dataset.cat;S.checked.clear();closeReading();
    try{localStorage.setItem('dtros-cat-'+S.email,S.cat)}catch(e){}
    loadMails(true)});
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
function boxChips(m){return S.mailboxes.filter(b=>m.mailboxIds&&m.mailboxIds[b.id]&&b.name!=='Snoozed').map(b=>'<span class="box-chip">'+esc(ROLE_NAME[b.role]||b.name)+'</span>').join('')}
function mailRowHtml(m,extra){
  const unread=!(m.keywords&&m.keywords.$seen),name=addrName(m.from)||'(无发件人)';
  const unsub=rowUnsub(m);
  const act=(a,icon,label)=>`<button class="row-act" data-row-act="${a}" data-id="${m.id}" title="${label}" aria-label="${label}">${ic(icon)}</button>`;
  return `<div class="mail gmail-row ${unread?'unread':''} ${S.sel&&m.id===S.sel.id?'sel':''} ${extra&&extra.sub?'mail-sub':''}" data-id="${m.id}" data-date="${esc(m.receivedAt||'')}" tabindex="0">
    <input type="checkbox" class="mail-check" data-check="${m.id}" ${S.checked.has(m.id)?'checked':''} aria-label="选择">
    <button class="star-btn" data-star="${m.id}" title="星标">${starIc(!!(m.keywords&&m.keywords.$flagged))}</button>
    <span class="g-from">${S.query?hlText(name):esc(name)}${verifiedBadgeHtml(m)}${extra&&extra.count>1?` <span class="thread-n" title="会话共 ${extra.count} 封">${extra.count}</span>`:''}${extra&&extra.unreadN>1?` <span class="thread-unread">${extra.unreadN} 未读</span>`:''}</span>
    <span class="g-main"><span class="g-line">${S.query?boxChips(m):''}<span class="g-subj">${S.query?hlText(m.subject||'(无主题)'):esc(m.subject||'(无主题)')}</span>${m.preview?`<span class="g-snip"><span class="g-dash"> - </span>${S.query?hlText(m.preview):esc(m.preview)}</span>`:''} ${labelChips(m)}${S.trackMap[m.id]?` <span class="label-chip" style="background:#5f6368" title="打开追踪">${ic('eye')} ${S.trackMap[m.id].opens?('已打开 '+S.trackMap[m.id].opens+' 次'):'未打开'}</span>`:''}</span>${attChips(m)}</span>
    <span class="g-right">${isPinned(m)?`<span class="pin-ic" title="已置顶">${ic('pin')}</span>`:''}<span class="time">${fmtTime(m.receivedAt)}</span>
    <span class="row-actions">${unsub&&(unsub.https||unsub.mailto)?`<button class="row-unsub" data-row-act="unsub" data-id="${m.id}" title="退订">退订</button>`:''}${act('archive','archive','归档')}${act('delete','trash','删除')}${act('unread','mail','标为未读')}${act('snooze','clock','稍后处理（明天 09:00）')}${act('pin','pin',isPinned(m)?'取消置顶':'置顶')}</span></span>
    ${extra&&extra.count>1?`<button class="thread-expand" data-thread="${esc(extra.key)}" title="${extra.expanded?'收起会话':'展开会话'}">${extra.expanded?'▾':'▸'}</button>`:''}</div>`;
}
async function rowAction(act,m){
  if(act==='pin')return togglePin(m);
  try{
    if(act==='archive'||act==='delete'){
      const box=act==='archive'?await ensureArchive():S.byRole.trash;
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
  $$('#mails .mail').forEach(b=>{bindSwipe(b);let ht;b.onmouseenter=()=>{ht=setTimeout(()=>{fetchMailBody(b.dataset.id).catch(()=>{});const r=S.mails.find(x=>x.id===b.dataset.id);if(r)prefetchThread(r)},60)};b.onmouseleave=()=>clearTimeout(ht);b.onfocus=()=>{fetchMailBody(b.dataset.id).catch(()=>{})};b.onpointerdown=()=>{fetchMailBody(b.dataset.id).catch(()=>{})};b.onclick=e=>{
    if(e.target.classList.contains('mail-check')||e.target.closest('.star-btn')||e.target.closest('.thread-expand')||e.target.closest('[data-row-act]'))return;
    const dr=S.byRole.drafts,row=S.mails.find(x=>x.id===b.dataset.id);
    if(dr&&row&&row.mailboxIds&&row.mailboxIds[dr.id]&&!S.query){editDraft(b.dataset.id);return}
    openMail(b.dataset.id)}});
  bindDrag();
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
    :new Date(Date.now()+2000).toISOString().replace(/\.\d+Z$/,'Z');
  const [res]=await jmap([['EmailSubmission/set',{accountId:S.accountId,
    create:{sub:{identityId:ident?ident.id:undefined,emailId:draftId,
      envelope:{mailFrom:{email:item.from||S.email,parameters:{HOLDUNTIL:hold}},
        rcptTo:[...item.to,...(item.cc||[]),...(item.bcc||[])].map(a=>({email:a.email}))}}},
    onSuccessUpdateEmail:{'#sub':patch}},'0']]);
  if(!res.created||!res.created.sub)throw new Error('发送失败');
  const bad=await rejectedRcpts(res.created.sub.id);
  if(bad.length){const n=new Set([...item.to,...(item.cc||[]),...(item.bcc||[])].map(a=>(a.email||'').toLowerCase())).size;
    bounceNotice(bad,item.subj,bad.length>=n);toast('有收件人被拒收：'+rejectText(bad),8000)}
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
      if(!confirm('停用 '+b.dataset.aliasOff+'@example.org？之后发到该别名的邮件将被拒收。'))return;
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
  $$('#mails .mail:not(.mail-sub):not(.pinned-row)').forEach(row=>{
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
    if(!v){items=recentSearches().map(x=>({label:x,kind:'',recent:true}))}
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
    const quick=!v?'<div class="q-quick"><button type="button" data-quick="has:attachment">包含附件</button><button type="button" data-quick="newer_than:7d">过去 7 天</button><button type="button" data-quick="from:me">由我发送的邮件</button></div>':'';
    if(!items.length&&!quick){drop.hidden=true;return}
    drop.innerHTML=quick+items.map((it,i)=>'<button type="button" class="suggest-item'+(it.recent?' recent':'')+'" data-i="'+i+'">'+(it.recent?ic('clock'):'')+'<span>'+esc(it.label)+'</span><small>'+esc(it.kind)+'</small></button>').join('');
    $$('#search-suggest [data-quick]').forEach(b=>b.onmousedown=e=>{e.preventDefault();doSearch(b.dataset.quick)});
    drop.hidden=false;
    $$('#search-suggest .suggest-item').forEach((b,i)=>b.onmousedown=e=>{e.preventDefault();
      const it=items[i];
      if(it.fill){input.value=it.fill;input.focus();show()}
      else{drop.hidden=true;doSearch(it.label)}});
  }
  input.addEventListener('focus',()=>{closeAdvSearch();show()});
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

/* ===== round V: synced prefs, saved searches, split inbox, follow-ups, subscriptions, screener, purchases, pin, drag & drop, mark-all-read, contact card, mobile nav ===== */
const PINKW='dtros-pinned';
const LIST_PROPS=['id','threadId','mailboxIds','keywords','receivedAt','from','to','subject','preview','hasAttachment','attachments','bodyStructure','header:List-Unsubscribe','header:Authentication-Results:asText','header:BIMI-Selector:asText'];
/* ---- per-account settings synced through /extra/prefs ---- */
function prefMap(){const e=S.email;return{labels:'dtros-labels-'+e,templates:'dtros-templates-'+e,settings:'dtros-settings-'+e,vis:'dtros-vis-'+e,
  cat:'dtros-cat-'+e,thread:'dtros-thread-'+e,recent:'dtros-recent-search-'+e,saved:'dtros-saved-'+e,followups:'dtros-followups-'+e,
  screen:'dtros-screen-'+e,unsubbed:'dtros-unsubbed-'+e,density:'dtros-density',theme:'dtros-theme','tr-always':'dtros-translate-always','tr-never':'dtros-translate-never'}}
const PS={applying:false,ready:false,timer:null};
const _lsSetItem=Storage.prototype.setItem,_lsRemoveItem=Storage.prototype.removeItem;
function isLS(st){try{return st===window.localStorage}catch(e){return false}}
Storage.prototype.setItem=function(k,v){_lsSetItem.call(this,k,v);if(isLS(this))prefTouched(k)};
Storage.prototype.removeItem=function(k){_lsRemoveItem.call(this,k);if(isLS(this))prefTouched(k)};
function prefKeyOf(local){if(!S.email)return null;const m=prefMap();for(const k in m)if(m[k]===local)return k;return null}
function prefJ(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}}
function prefDirty(){return new Set(prefJ('dtros-prefs-dirty-'+S.email,[]))}
function prefDirtySave(d){_lsSetItem.call(localStorage,'dtros-prefs-dirty-'+S.email,JSON.stringify([...d]))}
function prefMeta(){const m=prefJ('dtros-prefs-t-'+S.email,{});return m&&typeof m==='object'?m:{}}
function prefMetaSave(m){_lsSetItem.call(localStorage,'dtros-prefs-t-'+S.email,JSON.stringify(m))}
function prefTouched(local){if(PS.applying||!PS.ready)return;const k=prefKeyOf(local);if(!k)return;
  const d=prefDirty();d.add(k);prefDirtySave(d);clearTimeout(PS.timer);PS.timer=setTimeout(()=>{PS.timer=null;prefPush().catch(()=>{})},1200)}
function prefItems(d){const m=prefMap(),items={};for(const k of d)if(m[k])items[k]=localStorage.getItem(m[k]);return items}
async function prefPush(){if(!S.email)return;const d=prefDirty();if(!d.size)return;const items=prefItems(d);
  const j=await extra('/extra/prefs',{method:'POST',body:{items}});
  const meta=prefMeta(),nd=prefDirty(),m=prefMap();
  for(const k in (j.t||{})){meta[k]=j.t[k]||0;if(localStorage.getItem(m[k])===items[k])nd.delete(k)}
  prefMetaSave(meta);prefDirtySave(nd)}
function prefMerge(k,a,b){if(!['labels','templates','saved','followups','recent'].includes(k))return null;
  try{const A=JSON.parse(a),B=JSON.parse(b);if(!Array.isArray(A)||!Array.isArray(B))return null;
    const id=x=>typeof x==='string'?x:k==='labels'?x&&x.slug:k==='saved'?x&&x.q:k==='followups'?x&&x.eid:JSON.stringify(x);
    const seen=new Set(),out=[];for(const x of [...B,...A]){const i=id(x);if(i==null||seen.has(i))continue;seen.add(i);out.push(x)}
    return JSON.stringify(k==='recent'?out.slice(0,10):out)}catch(e){return null}}
async function prefPull(){if(!S.email)return[];
  const j=await extra('/extra/prefs');const items=j.items||{},m=prefMap(),meta=prefMeta(),d=prefDirty(),changed=[];
  PS.applying=true;
  try{for(const k in m){const sv=items[k],cur=localStorage.getItem(m[k]);
      if(d.has(k))continue;
      if(sv){if(!(k in meta)&&cur!=null&&cur!==sv.v){const mg=prefMerge(k,cur,sv.v);
          if(mg!=null){if(mg!==cur){localStorage.setItem(m[k],mg);changed.push(k)}meta[k]=sv.t;if(mg!==sv.v)d.add(k);continue}}
        if((meta[k]||0)<sv.t){if(cur!==sv.v){localStorage.setItem(m[k],sv.v);changed.push(k)}meta[k]=sv.t}}
      else if(!(k in meta)){if(cur!=null)d.add(k)}
      else if(meta[k]&&cur!=null){localStorage.removeItem(m[k]);delete meta[k];changed.push(k)}}
  }finally{PS.applying=false}
  prefMetaSave(meta);prefDirtySave(d);if(d.size)prefPush().catch(()=>{});return changed}
async function prefInit(){PS.ready=false;
  const p=prefPull().catch(()=>[]);let timedOut=false;
  await Promise.race([p,new Promise(r=>setTimeout(()=>{timedOut=true;r()},2500))]);
  PS.ready=true;try{applyTheme();applyDensity()}catch(e){}
  if(timedOut)p.then(ch=>prefApplyLive(ch));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)prefSync()});
  setInterval(prefSync,5*60000);
  window.addEventListener('pagehide',()=>{if(!PS.timer)return;const d=prefDirty();if(!d.size)return;
    try{navigator.sendBeacon('/extra/prefs',new Blob([JSON.stringify({items:prefItems(d)})],{type:'application/json'}))}catch(e){}})}
async function prefSync(){try{prefApplyLive(await prefPull())}catch(e){}}
function prefApplyLive(ch){if(!ch||!ch.length)return;
  try{loadSettings()}catch(e){}try{loadLocalFeatures()}catch(e){}try{loadV()}catch(e){}
  S.vis=null;S.threadMode=localStorage.getItem('dtros-thread-'+S.email)==='1';
  try{applyTheme();applyDensity();syncUndoSel();renderFolders();renderViews()}catch(e){}
  if(ch.some(k=>['labels','vis','thread','saved','followups'].includes(k)))try{renderList()}catch(e){}}
/* ---- local state for the features below ---- */
function loadV(){const arr=k=>{const v=lsGet(k+S.email,[]);return Array.isArray(v)?v:[]};
  S.saved=arr('dtros-saved-').filter(x=>x&&typeof x.q==='string'&&x.q.trim());
  S.followups=arr('dtros-followups-').filter(x=>x&&x.eid&&x.due);
  const sc=lsGet('dtros-screen-'+S.email,{})||{};S.screen={ok:Array.isArray(sc.ok)?sc.ok:[],no:Array.isArray(sc.no)?sc.no:[]};
  S.unsubbed=arr('dtros-unsubbed-');S.fuDue=S.followups.filter(f=>f.due<=Date.now())}
function undoMs(){const v=+(S.settings&&S.settings.undoSec)||10;return Math.min(30,Math.max(5,v))*1000}
function syncUndoSel(){const u=$('#set-undo');if(u)u.value=String(undoMs()/1000)}
function setListHead(title,count){$('#list-title').textContent=title;$('#list-count').textContent=count||'';$('#more').hidden=true}
function openView(v){S.view=v;S.query='';const q=$('#q');if(q)q.value='';S.checked.clear();
  const sm=$('#settings-modal');if(sm)sm.classList.remove('on');
  closeReading();window.__closeDrawer&&window.__closeDrawer();renderFolders();renderViews();loadMails(true)}
const SPECIAL_VIEWS=['split','followup','subs','screen'];
function sideMoreOpen(){return localStorage.getItem('dtros-side-more')!=='0'}
function viewsExtraHtml(){const item=(k,icon,label,n)=>viewShown(k)?`<button class="folder ${S.view===k?'on':''}" data-view="${k}"><span class="folder-l">${ic(icon)}<span>${label}</span></span>${n?`<span class="n">${n>99?'99+':n}</span>`:''}</button>`:'';
  let h='';
  if(S.followups&&S.followups.length||S.view==='followup')h+=item('followup','followup','需跟进',(S.fuDue||[]).length);
  if(S.screenN||S.view==='screen')h+=item('screen','userCheck','新发件人',S.screenN||0);
  const open=sideMoreOpen()||['split','purchases','subs'].includes(S.view);
  h+=`<button class="side-more" id="side-more" aria-expanded="${open}">${ic(open?'chevUp':'chevDown')}<span>${open?'收起':'更多'}</span></button>`;
  if(open)h+=item('split','columns','分区收件箱')+item('purchases','bag','购物与账单')+item('subs','unsub','管理订阅');
  return h}
function savedHtml(){if(!S.saved||!S.saved.length)return'';
  return '<div class="side-h">已保存的搜索</div>'+S.saved.map((x,i)=>`<div class="folder saved-item ${S.query===x.q?'on':''}" role="button" tabindex="0" data-saved="${i}" title="${esc(x.q)}"><span class="folder-l">${ic('bookmark')}<span>${esc(x.name||x.q)}</span></span><button class="saved-x" data-saved-x="${i}" title="删除这个已保存的搜索" aria-label="删除已保存的搜索">${ic('x')}</button></div>`).join('')}
function bindViewsExtra(){const sm=$('#side-more');if(sm)sm.onclick=()=>{localStorage.setItem('dtros-side-more',sideMoreOpen()?'0':'1');renderViews()};
  $$('#view-list [data-saved]').forEach(el=>{const go=()=>{const x=S.saved[+el.dataset.saved];if(x){window.__closeDrawer&&window.__closeDrawer();doSearch(x.q)}};
    el.onclick=e=>{if(e.target.closest('[data-saved-x]'))return;go()};el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
  $$('#view-list [data-saved-x]').forEach(b=>b.onclick=e=>{e.stopPropagation();const i=+b.dataset.savedX,x=S.saved[i];if(!x)return;
    S.saved.splice(i,1);lsSet('dtros-saved-'+S.email,S.saved);renderViews();renderSearchChips();
    toastAction('已删除「'+(x.name||x.q)+'」','撤销',async()=>{S.saved.splice(i,0,x);lsSet('dtros-saved-'+S.email,S.saved);renderViews();renderSearchChips()},6000)})}
function saveCurrentSearch(){const q=(S.query||'').trim();if(!q)return;
  if(S.saved.some(x=>x.q===q)){toast('这个搜索已经保存过了');return}
  const name=prompt('给这个搜索起个名字（显示在左侧「已保存的搜索」里）',q.length>24?q.slice(0,24)+'…':q);if(name==null)return;
  S.saved.push({q,name:name.trim().slice(0,40)||q});lsSet('dtros-saved-'+S.email,S.saved);renderViews();renderSearchChips();
  toast('已保存，左侧点一下即可再次搜索，也会出现在「分区收件箱」')}
/* ---- purchases view ---- */
const BUY_WORDS=['订单','发货','快递','物流','收据','发票','账单','付款','支付','退款','order','receipt','invoice','shipped','shipping','delivery','payment','refund'];
function purchasesFilter(){const ex=[S.byRole.junk,S.byRole.trash,S.byRole.sent,S.byRole.drafts].filter(Boolean).map(b=>b.id);
  const f={operator:'OR',conditions:BUY_WORDS.map(w=>({subject:w}))};return ex.length?{operator:'AND',conditions:[f,{inMailboxOtherThan:ex}]}:f}
/* ---- mark all as read ---- */
function curListFilter(){if(S.query)return parseSearch(S.query);
  if(S.view==='star')return{hasKeyword:'$flagged'};if(S.view==='purchases')return purchasesFilter();
  if(S.view.startsWith('label:'))return{hasKeyword:labelKw(S.view.slice(6))};
  if(S.view==='box'&&S.curBox)return catActive()?{operator:'AND',conditions:[{inMailbox:S.curBox.id},catFilter(S.cat)]}:{inMailbox:S.curBox.id};
  return null}
async function markAllRead(){const f=curListFilter();if(!f){toast('这个视图不支持全部已读');return}
  const filter={operator:'AND',conditions:[f,{notKeyword:'$seen'}]};
  try{const [q]=await jmap([['Email/query',{accountId:S.accountId,filter,limit:1,calculateTotal:true},'0']]);const n=q.total||0;
    if(!n){toast('当前列表没有未读邮件');return}
    if(n>1&&!confirm('将当前列表中的 '+n+' 封未读邮件全部标为已读？'))return;
    let done=0;for(let i=0;i<60;i++){const [r]=await jmap([['Email/query',{accountId:S.accountId,filter,limit:500},'0']]);
      const ids=r.ids||[];if(!ids.length)break;await batchPatch(ids,{'keywords/$seen':true});done+=ids.length;if(ids.length<500)break}
    toast('已将 '+done+' 封标为已读');loadMailboxes();loadMails(true);
  }catch(e){toast('操作失败：'+e.message,5000)}}
/* ---- pin to top (keyword dtros-pinned, so it follows the mail to every device) ---- */
function isPinned(m){return!!(m&&m.keywords&&m.keywords[PINKW])}
function pinApplicable(){const ib=S.byRole.inbox;return S.view==='box'&&ib&&S.curBox&&S.curBox.id===ib.id&&!S.query&&(!catActive()||S.cat==='primary')&&!S.threadMode}
async function loadPinned(){const ib=S.byRole.inbox;if(!ib){S.pinned=[];return}
  try{const [q,g]=await jmap([['Email/query',{accountId:S.accountId,filter:{operator:'AND',conditions:[{inMailbox:ib.id},{hasKeyword:PINKW}]},sort:[{property:'receivedAt',isAscending:false}],limit:30},'0'],
      ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},properties:LIST_PROPS},'1']]);
    const by={};(g.list||[]).forEach(m=>by[m.id]=m);S.pinned=(q.ids||[]).map(id=>by[id]).filter(Boolean)}catch(e){S.pinned=[]}}
async function togglePin(m){if(!m)return;const on=!isPinned(m);
  try{const [r]=await jmap([['Email/set',{accountId:S.accountId,update:{[m.id]:{['keywords/'+PINKW]:on?true:null}}},'0']]);
    if(r.notUpdated&&r.notUpdated[m.id])throw new Error(r.notUpdated[m.id].description||'更新失败');
    for(const x of [m,S.mails.find(y=>y.id===m.id),S.sel&&S.sel.id===m.id?S.sel:null])if(x){x.keywords={...(x.keywords||{})};on?x.keywords[PINKW]=true:delete x.keywords[PINKW]}
    S.pinned=undefined;renderList();const ap=$('#a-pin');if(ap)ap.textContent=on?'取消置顶':'置顶';
    toast(on?'已置顶，会固定显示在收件箱最上面':'已取消置顶')}catch(e){toast('置顶失败：'+e.message,5000)}}
function applyPinned(){if(!pinApplicable())return null;
  if(S.pinned===undefined){if(!S.pinLoading){S.pinLoading=true;loadPinned().then(()=>{S.pinLoading=false;if(pinApplicable())renderList()})}return null}
  if(!S.pinned.length)return null;const ids=new Set(S.pinned.map(m=>m.id));
  S.mails=[...S.pinned,...S.mails.filter(m=>!ids.has(m.id))];return ids}
function markPinnedRows(ids){if(!ids)return;$$('#mails .mail').forEach(r=>{if(ids.has(r.dataset.id))r.classList.add('pinned-row')});
  const f=$('#mails .pinned-row');if(f){const h=document.createElement('div');h.className='date-group pin-group';h.innerHTML=ic('pin')+'<span>已置顶</span>';f.parentNode.insertBefore(h,f)}}
/* ---- drag mails onto folders / labels / star ---- */
function bindDrag(){$$('#mails .mail[data-id]').forEach(r=>{if(S.view==='scheduled')return;r.draggable=true;
  r.ondragstart=e=>{const id=r.dataset.id,ids=S.checked.has(id)?[...S.checked]:[id];
    e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-dtros-mail',ids.join(','));
    const g=document.createElement('div');g.className='drag-ghost';g.textContent=ids.length>1?'移动 '+ids.length+' 封邮件':'移动 1 封邮件';
    document.body.appendChild(g);try{e.dataTransfer.setDragImage(g,12,12)}catch(x){}setTimeout(()=>g.remove(),0);document.body.classList.add('dragging-mail')};
  r.ondragend=()=>{document.body.classList.remove('dragging-mail');$$('.drop-on').forEach(x=>x.classList.remove('drop-on'))}})}
function dropTarget(el){return el&&el.closest?el.closest('#folder-list .folder[data-id],#view-list .folder[data-view^="label:"],#view-list .folder[data-view="star"]'):null}
function initDrop(){const side=$('#folders');if(!side||side._drop)return;side._drop=1;
  const ok=e=>[...(e.dataTransfer&&e.dataTransfer.types||[])].includes('application/x-dtros-mail');
  side.addEventListener('dragover',e=>{const t=dropTarget(e.target);if(!t||!ok(e))return;e.preventDefault();e.dataTransfer.dropEffect='move';
    $$('.drop-on').forEach(x=>{if(x!==t)x.classList.remove('drop-on')});t.classList.add('drop-on')});
  side.addEventListener('dragleave',e=>{const t=dropTarget(e.target);if(t&&!t.contains(e.relatedTarget))t.classList.remove('drop-on')});
  side.addEventListener('drop',e=>{const t=dropTarget(e.target);if(!t||!ok(e))return;e.preventDefault();t.classList.remove('drop-on');document.body.classList.remove('dragging-mail');
    const ids=(e.dataTransfer.getData('application/x-dtros-mail')||'').split(',').filter(Boolean);if(ids.length)dropMails(t,ids)})}
async function moveIds(ids,boxId,msg){const prevMap={},update={};
  ids.forEach(id=>{const m=S.mails.find(x=>x.id===id),prev=(m&&m.mailboxIds)||(S.curBox?{[S.curBox.id]:true}:{});prevMap[id]={...prev};
    const patch={};Object.keys(prev).forEach(b=>{if(b!==boxId)patch['mailboxIds/'+b]=null});patch['mailboxIds/'+boxId]=true;update[id]=patch});
  const [r]=await jmap([['Email/set',{accountId:S.accountId,update},'0']]);
  const bad=Object.keys(r.notUpdated||{});if(bad.length&&bad.length===ids.length)throw new Error(r.notUpdated[bad[0]].description||'移动失败');
  const stays=S.query||S.view==='star'||S.view.startsWith('label:')||S.view==='purchases';
  if(stays)ids.forEach(id=>{const m=S.mails.find(x=>x.id===id);if(m)m.mailboxIds={[boxId]:true}});
  else S.mails=S.mails.filter(m=>!ids.includes(m.id));
  if(S.pinned)S.pinned=S.pinned.filter(m=>!ids.includes(m.id));
  ids.forEach(id=>S.checked.delete(id));renderList();loadMailboxes();undoToast(msg,ids,prevMap)}
async function dropMails(t,ids){try{
    if(t.dataset.id){const box=S.mailboxes.find(b=>b.id===t.dataset.id);if(!box)return;
      if(S.view==='box'&&!S.query&&S.curBox&&S.curBox.id===box.id)return;
      await moveIds(ids,box.id,'已将 '+ids.length+' 封移到「'+(ROLE_NAME[box.role]||box.name)+'」')}
    else if(t.dataset.view==='star'){await batchPatch(ids,{'keywords/$flagged':true});
      ids.forEach(id=>{const m=S.mails.find(x=>x.id===id);if(m)m.keywords={...(m.keywords||{}),$flagged:true}});renderList();toast('已加星标 '+ids.length+' 封')}
    else{const slug=t.dataset.view.slice(6),l=S.labels.find(x=>x.slug===slug);await batchPatch(ids,{['keywords/'+labelKw(slug)]:true});
      ids.forEach(id=>{const m=S.mails.find(x=>x.id===id);if(m)m.keywords={...(m.keywords||{}),[labelKw(slug)]:true}});renderList();
      toast('已给 '+ids.length+' 封加上标签「'+(l?l.name:slug)+'」')}
  }catch(e){toast(e.message,5000)}}
/* ---- follow-up reminders ---- */
function fuSave(){lsSet('dtros-followups-'+S.email,S.followups)}
function addFollowup(f){S.followups=(S.followups||[]).filter(x=>x.eid!==f.eid);S.followups.push(f);if(S.followups.length>300)S.followups=S.followups.slice(-300);fuSave();renderViews()}
function myAddrs(){return new Set([S.email,...(S.identities||[]).map(i=>i.email)].filter(Boolean).map(x=>String(x).toLowerCase()))}
async function checkFollowups(notify){if(!S.followups||!S.followups.length){S.fuDue=[];return}
  const due=S.followups.filter(f=>f.due<=Date.now());
  if(due.length){const [g]=await jmap([['Email/get',{accountId:S.accountId,ids:due.map(f=>f.eid),properties:['id','threadId','mailboxIds']},'0']]);
    const found=g.list||[],gone=new Set(g.notFound||[]),trash=S.byRole.trash;
    found.forEach(m=>{if(trash&&m.mailboxIds&&m.mailboxIds[trash.id])gone.add(m.id)});
    const replied=new Set(),tids=[...new Set(found.map(m=>m.threadId).filter(Boolean))];
    if(tids.length){const [t]=await jmap([['Thread/get',{accountId:S.accountId,ids:tids},'0']]);
      const all=(t.list||[]).flatMap(x=>x.emailIds||[]).slice(0,500);
      if(all.length){const [e]=await jmap([['Email/get',{accountId:S.accountId,ids:all,properties:['id','threadId','from','receivedAt','keywords']},'0']]);
        const mine=myAddrs();
        for(const f of due){const m=found.find(x=>x.id===f.eid);if(!m)continue;
          if((e.list||[]).some(x=>x.threadId===m.threadId&&x.id!==m.id&&!(x.keywords&&x.keywords.$draft)&&new Date(x.receivedAt).getTime()>f.sent-60000
            &&!(x.from||[]).some(a=>mine.has(String(a.email||'').toLowerCase()))))replied.add(f.eid)}}}
    const n0=S.followups.length;S.followups=S.followups.filter(f=>!gone.has(f.eid)&&!replied.has(f.eid));
    if(S.followups.length!==n0){fuSave();if(replied.size&&notify)toast(replied.size+' 封邮件已收到回复，已移出「需跟进」',5000)}}
  S.fuDue=S.followups.filter(f=>f.due<=Date.now());renderViews();
  if(notify){const fresh=S.fuDue.filter(f=>!f.notified);
    if(fresh.length){fresh.forEach(f=>f.notified=1);fuSave();toastAction(fresh.length+' 封已发送的邮件到了提醒时间仍未收到回复','查看',async()=>openView('followup'),12000)}}}
async function loadFollowups(){setListHead('需跟进');S.mails=[];S.hasMore=false;S.totalKnown=true;$('#mails').innerHTML=skeletonList();
  try{await checkFollowups(false)}catch(e){}
  const items=(S.followups||[]).slice().sort((a,b)=>a.due-b.due);
  if(items.length){try{const [g]=await jmap([['Email/get',{accountId:S.accountId,ids:items.map(f=>f.eid),properties:LIST_PROPS},'0']]);
      const by={};(g.list||[]).forEach(m=>by[m.id]=m);S.mails=items.map(f=>by[f.eid]).filter(Boolean)}catch(e){$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>';return}}
  S.total=S.mails.length;S.listLoading=false;renderList()}
function decorateFollowups(){$$('#mails .mail[data-id]').forEach(r=>{const f=(S.followups||[]).find(x=>x.eid===r.dataset.id);if(!f)return;
  const days=Math.floor((Date.now()-f.sent)/86400000),due=f.due<=Date.now();
  const line=r.querySelector('.g-line');if(line)line.insertAdjacentHTML('afterbegin',`<span class="fu-chip ${due?'due':''}">${due?(days>0?'已 '+days+' 天未回复':'今天到期'):'提醒：'+esc(fmtFull(new Date(f.due).toISOString()))}</span>`);
  const acts=r.querySelector('.row-actions');if(acts)acts.insertAdjacentHTML('afterbegin',`<button class="row-unsub" data-fu-done="${esc(f.eid)}" title="不再提醒">完成</button><button class="row-unsub" data-fu-later="${esc(f.eid)}" title="推迟 2 天提醒">推迟</button>`)});
  $$('#mails [data-fu-done]').forEach(b=>b.onclick=e=>{e.stopPropagation();S.followups=S.followups.filter(x=>x.eid!==b.dataset.fuDone);fuSave();
    S.mails=S.mails.filter(m=>m.id!==b.dataset.fuDone);S.fuDue=S.followups.filter(f=>f.due<=Date.now());renderViews();renderList();toast('已完成，不再提醒')});
  $$('#mails [data-fu-later]').forEach(b=>b.onclick=e=>{e.stopPropagation();const f=S.followups.find(x=>x.eid===b.dataset.fuLater);if(!f)return;
    f.due=Date.now()+2*86400000;delete f.notified;fuSave();S.fuDue=S.followups.filter(x=>x.due<=Date.now());renderViews();renderList();toast('2 天后仍未回复会再提醒')})}
/* ---- manage subscriptions ---- */
async function loadSubs(){setListHead('管理订阅','正在统计…');S.mails=[];S.hasMore=false;S.subs=null;$('#mails').innerHTML=skeletonList();
  const ex=[S.byRole.trash,S.byRole.sent,S.byRole.drafts].filter(Boolean).map(b=>b.id),props=['id','from','receivedAt','header:List-Unsubscribe'];
  const q=filter=>jmap([['Email/query',{accountId:S.accountId,filter,sort:[{property:'receivedAt',isAscending:false}],limit:500},'0'],
    ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},properties:props},'1']]);
  let list=[],scanned=0;
  try{const conds=[{header:['List-Unsubscribe']}];if(ex.length)conds.push({inMailboxOtherThan:ex});
    const [r,g]=await q({operator:'AND',conditions:conds});list=g.list||[];scanned=list.length}
  catch(e){try{const [r,g]=await q(ex.length?{inMailboxOtherThan:ex}:{});scanned=(g.list||[]).length;list=(g.list||[]).filter(m=>m['header:List-Unsubscribe'])}
    catch(e2){$('#mails').innerHTML='<div class="empty">'+esc(e2.message)+'</div>';return}}
  const by=new Map(),since=Date.now()-30*86400000;
  for(const m of list){const a=(m.from||[])[0];if(!a||!a.email)continue;const k=a.email.toLowerCase();
    let g=by.get(k);if(!g){g={email:a.email,name:a.name||'',count:0,c30:0,last:m.receivedAt,unsub:rowUnsub(m)};by.set(k,g)}
    g.count++;if(new Date(m.receivedAt).getTime()>=since)g.c30++;if(!g.name&&a.name)g.name=a.name}
  S.subs=[...by.values()].sort((a,b)=>b.c30-a.c30||b.count-a.count);S.subsScanned=list.length;S.listLoading=false;renderList()}
function renderSubs(){const L=S.subs;if(!L){$('#mails').innerHTML=skeletonList();return}
  $('#list-count').textContent=L.length?L.length+' 个订阅发件人':'';
  if(!L.length){$('#mails').innerHTML=emptyState('unsub','没有找到订阅邮件','带「List-Unsubscribe」退订头的邮件会按发件人汇总在这里');return}
  const done=new Set((S.unsubbed||[]).map(x=>String(x).toLowerCase()));
  $('#mails').innerHTML='<div class="sv-intro">根据最近 '+S.subsScanned+' 封带退订链接的邮件统计，按近 30 天发信量排序。退订请求由对方处理，可能需要几天才停止。</div>'+
    L.map((g,i)=>{const nm=g.name||g.email.split('@')[0],off=done.has(g.email.toLowerCase());
      return `<div class="sv-row"><div class="ava" style="background:${colorOf(nm)}">${esc((nm[0]||'?').toUpperCase())}</div>
      <div class="sv-main"><b>${esc(nm)}</b><span>${esc(g.email)}</span><small>近 30 天 ${g.c30} 封 · 统计内共 ${g.count} 封 · 最近 ${esc(fmtTime(g.last))}</small></div>
      <div class="sv-acts">${off?'<span class="sv-done">已退订</span>':g.unsub&&(g.unsub.https||g.unsub.mailto)?`<button class="q-chip" data-sv-unsub="${i}">退订</button>`:''}<button class="q-chip" data-sv-view="${i}">查看邮件</button><button class="q-chip" data-sv-block="${i}">拉黑</button></div></div>`}).join('');
  $$('#mails [data-sv-view]').forEach(b=>b.onclick=()=>{const g=L[+b.dataset.svView];if(g)doSearch('from:'+g.email)});
  $$('#mails [data-sv-block]').forEach(b=>b.onclick=()=>{const g=L[+b.dataset.svBlock];if(g&&confirm('拉黑 '+g.email+'？以后 TA 的邮件直接进垃圾邮件。'))addBlockWhite('black',g.email,'is','junk')});
  $$('#mails [data-sv-unsub]').forEach(b=>b.onclick=async()=>{const g=L[+b.dataset.svUnsub];if(!g)return;const u=g.unsub;
    if(u.https){if(!confirm('向 '+g.email+' 发送退订请求？'))return;b.disabled=true;b.textContent='退订中…';
      try{const j=await extra('/extra/unsub',{method:'POST',body:{url:u.https}});
        if(!j.ok)throw new Error(j.error||('状态 '+j.status));
        S.unsubbed=[...(S.unsubbed||[]),g.email].slice(-1000);lsSet('dtros-unsubbed-'+S.email,S.unsubbed);toast('退订请求已发送',5000);renderSubs()}
      catch(e){b.disabled=false;b.textContent='退订';if(confirm('自动退订失败（'+e.message+'），打开对方的退订页面？'))window.open(u.https,'_blank','noopener')}}
    else if(u.mailto){const addr=u.mailto.replace(/^mailto:/i,'').split('?')[0],qq=new URLSearchParams(u.mailto.split('?')[1]||'');
      S.unsubbed=[...(S.unsubbed||[]),g.email].slice(-1000);lsSet('dtros-unsubbed-'+S.email,S.unsubbed);
      openCompose({to:addr,subj:qq.get('subject')||'unsubscribe',body:qq.get('body')||'unsubscribe'});toast('已打开退订邮件，发送后即完成退订',5000)}})}
/* ---- new-sender screener ---- */
async function screenData(){const inbox=S.byRole.inbox,sent=S.byRole.sent;if(!inbox)return[];
  const calls=[['Email/query',{accountId:S.accountId,filter:{inMailbox:inbox.id},sort:[{property:'receivedAt',isAscending:false}],limit:300},'0'],
    ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'0',name:'Email/query',path:'/ids'},properties:['id','from','subject','receivedAt']},'1']];
  if(sent)calls.push(['Email/query',{accountId:S.accountId,filter:{inMailbox:sent.id},sort:[{property:'receivedAt',isAscending:false}],limit:500},'2'],
    ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'2',name:'Email/query',path:'/ids'},properties:['to','cc','bcc']},'3']);
  const r=await jmap(calls);const known=myAddrs(),dom=(S.email.split('@')[1]||'').toLowerCase();
  if(r[3])for(const m of r[3].list||[])for(const a of [...(m.to||[]),...(m.cc||[]),...(m.bcc||[])])if(a&&a.email)known.add(a.email.toLowerCase());
  for(const x of [...S.screen.ok,...S.screen.no])known.add(String(x).toLowerCase());
  const by=new Map();
  for(const m of r[1].list||[]){const a=(m.from||[])[0];if(!a||!a.email)continue;const k=a.email.toLowerCase();
    if(known.has(k)||k.split('@')[1]===dom)continue;
    let g=by.get(k);if(!g){g={email:a.email,name:a.name||'',count:0,last:m.receivedAt,subject:m.subject||'(无主题)'};by.set(k,g)}g.count++}
  return [...by.values()]}
async function refreshScreenCount(){try{S.screenList=await screenData();S.screenN=S.screenList.length;renderViews()}catch(e){}}
async function loadScreen(){setListHead('新发件人','正在检查…');S.mails=[];S.hasMore=false;S.screenList=null;$('#mails').innerHTML=skeletonList();
  try{S.screenList=await screenData();S.screenN=S.screenList.length;renderViews();S.listLoading=false;renderList()}
  catch(e){$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}}
function screenSave(){S.screen.ok=S.screen.ok.slice(-2000);S.screen.no=S.screen.no.slice(-2000);lsSet('dtros-screen-'+S.email,S.screen)}
function renderScreen(){const L=S.screenList;if(!L){$('#mails').innerHTML=skeletonList();return}
  $('#list-count').textContent=L.length?L.length+' 个待确认':'';
  if(!L.length){$('#mails').innerHTML=emptyState('userCheck','没有待确认的新发件人','第一次给你发信、你也从没给 TA 发过邮件的人会出现在这里');return}
  $('#mails').innerHTML='<div class="sv-intro">这些发件人最近给你发了邮件，但你从没给 TA 发过信（统计收件箱最近 300 封）。「接受」后不再出现；「拒收」会把 TA 加入黑名单，并把收件箱里 TA 的邮件移到垃圾邮件。</div>'+
    L.map((g,i)=>{const nm=g.name||g.email.split('@')[0];
      return `<div class="sv-row"><div class="ava" style="background:${colorOf(nm)}">${esc((nm[0]||'?').toUpperCase())}</div>
      <div class="sv-main"><b>${esc(nm)}</b><span>${esc(g.email)}</span><small>${g.count} 封 · 最近：${esc(g.subject)} · ${esc(fmtTime(g.last))}</small></div>
      <div class="sv-acts"><button class="q-chip on" data-sc-ok="${i}">接受</button><button class="q-chip" data-sc-no="${i}">拒收</button><button class="q-chip" data-sc-view="${i}">查看邮件</button></div></div>`}).join('')
    +(L.length>1?'<div class="sv-foot"><button class="q-adv" id="sc-ok-all">全部接受</button></div>':'');
  const drop=g=>{S.screenList=S.screenList.filter(x=>x!==g);S.screenN=S.screenList.length;renderViews();renderScreen()};
  $$('#mails [data-sc-view]').forEach(b=>b.onclick=()=>{const g=L[+b.dataset.scView];if(g)doSearch('from:'+g.email)});
  $$('#mails [data-sc-ok]').forEach(b=>b.onclick=()=>{const g=L[+b.dataset.scOk];if(!g)return;S.screen.ok.push(g.email.toLowerCase());screenSave();drop(g);toast('已接受 '+g.email)});
  const all=$('#sc-ok-all');if(all)all.onclick=()=>{if(!confirm('接受全部 '+L.length+' 个发件人？'))return;L.forEach(g=>S.screen.ok.push(g.email.toLowerCase()));screenSave();S.screenList=[];S.screenN=0;renderViews();renderScreen();toast('已全部接受')};
  $$('#mails [data-sc-no]').forEach(b=>b.onclick=async()=>{const g=L[+b.dataset.scNo];if(!g||!confirm('拒收 '+g.email+'？\n以后 TA 的邮件直接进垃圾邮件，收件箱里现有的 '+g.count+' 封也会移过去。'))return;
    b.disabled=true;
    try{await addBlockWhite('black',g.email,'is','junk');const inbox=S.byRole.inbox,junk=S.byRole.junk;let n=0;
      if(inbox&&junk){const [q]=await jmap([['Email/query',{accountId:S.accountId,filter:{operator:'AND',conditions:[{inMailbox:inbox.id},{from:g.email}]},limit:500},'0']]);
        const ids=q.ids||[];if(ids.length){await batchPatch(ids,{['mailboxIds/'+inbox.id]:null,['mailboxIds/'+junk.id]:true});n=ids.length}}
      S.screen.no.push(g.email.toLowerCase());screenSave();drop(g);loadMailboxes();toast('已拒收 '+g.email+(n?'，'+n+' 封已移到垃圾邮件':''),5000)}
    catch(e){b.disabled=false;toast('操作失败：'+e.message,5000)}})}
/* ---- split inbox: fixed sections + saved searches ---- */
function splitSections(){const s=[{name:'收件箱未读',q:'in:inbox is:unread'},{name:'星标邮件',q:'is:starred'}];
  if((S.fuDue||[]).length)s.push({name:'需跟进',fu:true});
  (S.saved||[]).forEach(x=>s.push({name:x.name||x.q,q:x.q,saved:true}));return s}
async function loadSplit(){setListHead('分区收件箱');S.hasMore=false;S.split=null;$('#mails').innerHTML=skeletonList();
  const secs=splitSections(),calls=[];
  secs.forEach((s,i)=>{if(s.fu){calls.push(['Email/get',{accountId:S.accountId,ids:S.fuDue.slice(0,5).map(f=>f.eid),properties:LIST_PROPS},'f'+i]);return}
    calls.push(['Email/query',{accountId:S.accountId,filter:parseSearch(s.q),sort:[{property:'receivedAt',isAscending:false}],limit:5,calculateTotal:true},'q'+i],
      ['Email/get',{accountId:S.accountId,'#ids':{resultOf:'q'+i,name:'Email/query',path:'/ids'},properties:LIST_PROPS},'g'+i])});
  try{const res=await jmap(calls);let k=0;
    S.split=secs.map(s=>{if(s.fu){const g=res[k++];return{...s,total:S.fuDue.length,mails:g.list||[]}}
      const q=res[k++],g=res[k++],by={};(g.list||[]).forEach(m=>by[m.id]=m);return{...s,total:q.total??(q.ids||[]).length,mails:(q.ids||[]).map(id=>by[id]).filter(Boolean)}});
    const seen=new Set();S.mails=S.split.flatMap(s=>s.mails).filter(m=>!seen.has(m.id)&&seen.add(m.id));S.listLoading=false;renderList()}
  catch(e){$('#mails').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}}
function renderSplit(){if(!S.split){$('#mails').innerHTML=skeletonList();return}
  $('#list-count').textContent=S.split.length+' 个分区';
  $('#mails').innerHTML=S.split.map((s,i)=>`<section class="split-sec"><div class="split-h"><b>${esc(s.name)}</b><span>${s.total} 封</span>
      ${s.total>s.mails.length?`<button class="q-adv" data-split="${i}">查看全部</button>`:''}</div>
      ${s.mails.length?s.mails.map(m=>mailRowHtml(m)).join(''):'<div class="split-empty">没有邮件</div>'}</section>`).join('')
    +'<div class="sv-foot sv-hint">想加一个分区？先搜索，再点结果上方的「保存搜索」。</div>';
  $$('#mails [data-split]').forEach(b=>b.onclick=()=>{const s=S.split[+b.dataset.split];if(!s)return;if(s.fu)openView('followup');else doSearch(s.q)});
  bindMailRows();hydrateVerifiedBadges();renderBatch()}
/* ---- contact hover card ---- */
const CC={t:null,el:null};
function ccHide(){clearTimeout(CC.t);const c=$('#cc-card');if(c)c.remove();CC.el=null}
async function ccShow(anchor){const email=anchor.dataset.card;if(!email)return;if(CC.el===anchor&&$('#cc-card'))return;ccHide();CC.el=anchor;
  const name=anchor.dataset.name||email.split('@')[0];
  const c=document.createElement('div');c.id='cc-card';c.className='cc-card';c.setAttribute('role','dialog');c.setAttribute('aria-label','联系人 '+name);
  c.innerHTML=`<div class="cc-top"><div class="ava" style="background:${colorOf(name)}">${esc((name[0]||'?').toUpperCase())}</div><div class="cc-id"><b>${esc(name)}</b><span>${esc(email)}</span><small id="cc-stat">正在统计往来邮件…</small></div></div>
    <div class="cc-acts"><button data-cc="mail">${ic('pen')}写邮件</button><button data-cc="from">${ic('inbox')}TA 发来的</button><button data-cc="to">${ic('send')}发给 TA 的</button><button data-cc="copy">${ic('copy')}复制邮箱</button></div>`;
  document.body.appendChild(c);
  const r=anchor.getBoundingClientRect(),w=c.offsetWidth,h=c.offsetHeight;
  let x=Math.min(r.left,innerWidth-w-8),y=r.bottom+6;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-6);c.style.left=Math.max(8,x)+'px';c.style.top=y+'px';
  c.onmouseenter=()=>clearTimeout(CC.t);c.onmouseleave=()=>{CC.t=setTimeout(ccHide,250)};
  c.onclick=async e=>{const b=e.target.closest('[data-cc]');if(!b)return;const k=b.dataset.cc;
    if(k==='copy'){try{await navigator.clipboard.writeText(email);toast('已复制 '+email)}catch(x){prompt('复制邮箱',email)}return}
    ccHide();if(k==='mail')openCompose({to:email});else doSearch((k==='from'?'from:':'to:')+email)};
  try{const [a,b]=await jmap([['Email/query',{accountId:S.accountId,filter:{from:email},limit:1,calculateTotal:true},'a'],['Email/query',{accountId:S.accountId,filter:{to:email},limit:1,calculateTotal:true},'b']]);
    const st=$('#cc-stat');if(st)st.textContent='TA 发来 '+(a.total||0)+' 封 · 你发给 TA '+(b.total||0)+' 封'}catch(e){const st=$('#cc-stat');if(st)st.textContent=''}}
function initContactCard(){const rd=$('#reading');if(!rd||rd._cc)return;rd._cc=1;
  rd.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[data-card]');if(!el)return;clearTimeout(CC.t);CC.t=setTimeout(()=>ccShow(el),400)});
  rd.addEventListener('mouseout',e=>{const el=e.target.closest&&e.target.closest('[data-card]');if(el&&!el.contains(e.relatedTarget)){clearTimeout(CC.t);CC.t=setTimeout(()=>{const c=$('#cc-card');if(!c||!c.matches(':hover'))ccHide()},300)}});
  rd.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-card]');if(el){e.stopPropagation();ccShow(el)}});
  rd.addEventListener('keydown',e=>{const el=e.target.closest&&e.target.closest('[data-card]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();ccShow(el)}});
  document.addEventListener('mousedown',e=>{const c=$('#cc-card');if(c&&!c.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-card]')))ccHide()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#cc-card'))ccHide()});
  rd.addEventListener('scroll',ccHide,true)}
/* ---- mobile: fold top-bar buttons into a menu ---- */
function initNavMore(){const b=$('#nav-more'),menu=$('#nav-menu');if(!b||!menu)return;
  const close=()=>{menu.hidden=true;b.setAttribute('aria-expanded','false')};
  b.onclick=e=>{e.stopPropagation();if(!menu.hidden){close();return}
    const items=$$('.topbar > .nav-btn, .topbar > #theme-toggle, .topbar > #logout');
    menu.innerHTML=items.map((x,i)=>`<button role="menuitem" data-nm="${i}">${x.querySelector('svg')?x.querySelector('svg').outerHTML:''}<span>${esc((x.textContent||'').trim()||x.title||'')}</span></button>`).join('');
    $$('#nav-menu [data-nm]').forEach(m=>m.onclick=()=>{close();items[+m.dataset.nm].click()});
    menu.hidden=false;b.setAttribute('aria-expanded','true');const f=menu.querySelector('button');if(f)f.focus()};
  document.addEventListener('mousedown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==b&&!b.contains(e.target))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();b.focus()}})}
/* ---- wiring ---- */
/* ---- browser/phone Back closes the top layer (mail, drawer, dialogs) instead of leaving the app ---- */
function initBackNav(){
  if(!window.history||!history.pushState)return;
  let guarded=false,skipPop=0,syncQ=false;
  const vis=el=>!!el&&!el.hidden;
  const layerOpen=()=>!!($('#profile-editor')?.open||document.querySelector('.att-preview')||vis($('#account-menu'))||vis($('#nav-menu'))
    ||document.querySelector('.modal.on:not(#modal)')||($('#modal')?.classList.contains('on')&&$('#modal').dataset.mode!=='mini')
    ||$('#folders')?.classList.contains('open')||$('#app')?.classList.contains('reading-open'));
  const closeTop=()=>{
    const pe=$('#profile-editor');if(pe&&pe.open){pe.close();return}
    const ae=document.activeElement;if(ae&&ae!==document.body&&ae.blur)ae.blur();
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))};
  const sync=()=>{syncQ=false;const open=layerOpen();
    if(open&&!guarded){history.pushState({dtrosLayer:1},'');guarded=true}
    else if(!open&&guarded&&history.state&&history.state.dtrosLayer){guarded=false;skipPop++;history.back()}};
  const queue=()=>{if(!syncQ){syncQ=true;setTimeout(sync,0)}};
  addEventListener('popstate',()=>{
    if(skipPop){skipPop--;return}
    guarded=!!(history.state&&history.state.dtrosLayer);
    if(layerOpen()){closeTop();queue()}});
  new MutationObserver(queue).observe(document.body,{subtree:true,childList:false,attributes:true,attributeFilter:['class','hidden','open','data-mode']});
  new MutationObserver(queue).observe(document.body,{childList:true});
  queue()}
function initV(){
  initBackNav();initDrop();initContactCard();initNavMore();syncUndoSel();
  const u=$('#set-undo');if(u)u.onchange=()=>{S.settings={...S.settings,undoSec:+u.value};localStorage.setItem('dtros-settings-'+S.email,JSON.stringify(S.settings));toast('撤销发送时限：'+u.value+' 秒')};
  const mar=$('#mark-all-read');if(mar)mar.onclick=markAllRead;
  setTimeout(()=>{checkFollowups(true).catch(()=>{});refreshScreenCount()},4000);
  setInterval(()=>checkFollowups(true).catch(()=>{}),30*60000)}
window.__dtrosCtx={__real:{},$,esc,S,COLORS,authH,ah,clearToastTimers,toast,jmap,fmtTime,fmtFull,headerVal,sentInstant,fmtDuration,mailTimeDetail,fmtSize,addrName,addrText,colorOf,ICON_PATHS,ic,starIc,skeletonList,skeletonReading,emptyState,renderShell,ROLE_ORDER,ROLE_NAME,listTitle,updateTitle,closeReading,updateBadge,renderFolders,loadMailboxes,loadQuota,loadCategoryMails,catFilter,catCountsCache,loadMails,renderList,renderBatch,batchPatch,batchAction,batchMove,emptyBox,sanitizeHtml,bodyPrefetch,fetchMailBody,openMail,bodyHtml,bodyText,fmtRel,orgDomain,authResultsText,senderAuth,senderAuthPass,bimiSelectorOf,verifiedBadgeHtml,applyBimiBadges,hydrateVerifiedBadges,moveMailTo,renderReading,linkifyEscaped,plainParas,plainToHtml,htmlIsPlainConverted,renderBody,collectAttachments,attExt,attachmentsHtml,pdfCache,pdfLimit,pdfBlock,pdfAttachment,attachmentUrl,attachmentResponse,pdfTransfer,fetchAttBlob,saveBlob,CRC_TABLE,crc32,downloadAllAtts,pdfRoot,pdfModule,loadPreviewEngine,warmPdf,showFirstPage,previewProgress,activePreview,previewAtt,bindAttachments,downloadAtt,deleteMail,writeIcons,writeIcon,writeBtn,fmtBtn,addressRow,addressKinds,recipientValid,contactMatches,recipientBadge,setupAddressRow,addressMode,syncWriteFlags,writePopup,writeMode,resetComposer,savedSelection,bindWriteTools,bindComposer,composeKey,composeJob,openCompose,draftObj,scheduleDraft,saveDraft,loadSettings,openSettings,saveSettings,loadContacts,isTypingEl,onKeys,startEventSource,checkingNew,checkNewMail,pollNewMail,renderAtts,onFiles,uploadOne,uploadFiles,attachFiles,parseAddrs,splitRecipients,sendMail,richHtml,richText,applyTheme,toggleTheme,loadVacation,saveVacation,sieveEsc,parseRules,sieveCond,buildSieve,loadRules,sieveContent,renderRules,saveRules,addRule,deleteRule,toastAction,toastCountdown,extra,lsGet,lsSet,normEmail,dedupeAccounts,labelSlug,loadLocalFeatures,loadIdentities,curIdentity,renderViews,loadScheduled,cancelSubmission,toggleStar,applyLabel,labelChips,saveAccount,profileImages,photoBatch,profileCall,profileURL,showPhoto,fetchProfileBatch,contactPhoto,displayProfile,loadProfile,editProfilePhoto,renderAccountMenu,switchAccount,addAccount,renderTemplateOptions,renderTemplatesSettings,cloudUpload,renderFileLinks,TR_LANG,mailPlainText,detectLangHeuristic,detectMailLang,trPrefs,trSetPref,chunkText,translateTextLocal,translateTextFallback,translateMail,renderTranslateOffer,renderTranslateDone,maybeTranslateBanner,showTranslated,aiAction,exportEml,importEmlFiles,exportVCard,importVCard,mdnRequester,sendMdn,renderRecoveryEmail,renderSecurity,renderDevices,deviceHeartbeat,renderAiStatus,addBlockWhite,addBlockWhiteForm,renderBlockWhite,b64uToBuf,bufToB64u,renderPasskeys,registerPasskey,renderAppPasswords,createAppPassword,renderLoginHistory,renderTrackStatus,parseUnsub,renderUnsub,snoozeWake,snoozeMail,loadSnoozed,pollSnooze,initRoundU,bindRoundU,renderRoundUSettings,parseSearch,CAT_DEFS,SOCIAL_DOMAINS,classifyMail,catActive,renderCatTabs,threadKey,rowUnsub,listAtts,hydrateAttNames,attChips,mailRowHtml,rowAction,bindMailRows,idbOpen,idbSet,idbGet,cacheListSnapshot,loadCachedList,cacheBody,queueKey,getQueue,setQueue,queueSend,renderQueueStatus,flushQueue,sendQueued,confNoticeText,loadGroups,refreshGroupDatalist,expandGroupAddrs,renderGroups,saveGroup,urlB64ToU8,renderPushStatus,enablePush,disablePush,testPush,renderAliases,createAlias,renderConfList,renderCalShare,genCalShare,revokeCalShare,trainSpam,renderSpamStats,proxyRemoteImages,$$,pendingImages};
Object.assign(window.__dtrosCtx,{prefPull,prefPush,loadV,addFollowup,checkFollowups,refreshScreenCount,togglePin,markAllRead,doSearch,openView});

})();

;(function(){function init(){var p=document.getElementById('pager-prev'),n=document.getElementById('pager-next'),l=document.querySelector('.list');if(!p||!l)return;p.onclick=function(){l.scrollBy({top:-l.clientHeight*.9,behavior:'smooth'})};n.onclick=function(){l.scrollBy({top:l.clientHeight*.9,behavior:'smooth'})};var c=document.getElementById('list-count'),lb=document.getElementById('pager-label');function sync(){if(c&&lb)lb.textContent=c.textContent}sync();if(c)new MutationObserver(sync).observe(c,{childList:true,characterData:true,subtree:true})}document.addEventListener('DOMContentLoaded',init);setTimeout(init,1500)})();
