(()=>{
'use strict';
/* DTROS Mail Admin console v2 — full-screen, scoped (.ax). Server enforces admin level on every endpoint. */
const C=window.__dtrosCtx;
const {esc,extra,fmtSize}=C;
const toast=(m,ms)=>C.toast?C.toast(m,ms||3500):console.log(m);
const S=C.S||{};
const VER=window.__appVersion||'dev';
const DOMAIN='example.org';

/* ---------- icons ---------- */
const P={
home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
mail:'M3.5 5.5h17v13h-17zM4 6.5l8 6 8-6',
users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 21c0-3.7 2.9-6.5 6.5-6.5s6.5 2.8 6.5 6.5M16 3.3a4 4 0 0 1 0 7.4M21.5 21c0-2.9-1.6-5.2-4-6.2',
userplus:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 21c0-3.7 2.9-6.5 6.5-6.5s6.5 2.8 6.5 6.5M19 8v6M16 11h6',
ticket:'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM15 7v2M15 11v2M15 15v2',
globe:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9c-2.4-2.6-3.6-5.6-3.6-9S9.6 5.6 12 3z',
inbound:'M12 3v12M7 10l5 5 5-5M4 20h16',
outbound:'M12 15V3M7 8l5-5 5 5M4 20h16',
queue:'M4 4h16v5H4zM4 10.5h16v4H4zM4 16h16v4H4z',
log:'M6 3h9l4 4v14H6zM14 3v5h5M9 12.5h6M9 16.5h6',
shield:'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z',
filter:'M3 4.5h18l-7 8.2V19l-4 2v-8.3z',
lock:'M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11',
key:'M8 16a4 4 0 1 1 2.8-6.9L20 9.5V13h-2.5v2.5H15V18h-2.7l-1.6-1.6A4 4 0 0 1 8 16z',
settings:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1',
server:'M3.5 4h17v7h-17zM3.5 13h17v7h-17zM7.5 7.5h.01M7.5 16.5h.01',
storage:'M3 13h18M5.5 5h13L21 13v6H3v-6zM7 16.5h.01',
chart:'M4 20V11M10 20V5M16 20v-6M2.5 20.5h19',
palette:'M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A4.6 4.6 0 0 0 21 9.8C21 6 17 3 12 3zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
bell:'M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
chevd:'M6 9l6 6 6-6',arrowr:'M5 12h14M13 6l6 6-6 6',up:'M12 19V5M6 11l6-6 6 6',
calendar:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
refresh:'M20 11.5a8 8 0 1 0-2.4 5.7M20 4.5v7h-7',
x:'M6 6l12 12M18 6 6 18',menu:'M4 7h16M4 12h16M4 17h16',check:'M5 12.5l4.5 4.5L19 7',plus:'M12 5v14M5 12h14',
eye:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
download:'M12 4v11M7 10l5 5 5-5M4 20h16',power:'M12 3v8M6.3 6.8a8 8 0 1 0 11.4 0',
cloud:'M7 18.5h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 10a4.3 4.3 0 0 0 1 8.5z',
back:'M10 6l-6 6 6 6M4 12h16',alert:'M12 3.5 2.5 20h19zM12 10v4.5M12 17.5h.01',
info:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.8h.01',
trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',edit:'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
};
const ic=(n,c)=>'<svg class="i '+(c||'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(P[n]||P.mail)+'"/></svg>';
const LOGO='<svg class="ax-logo" viewBox="0 0 26 26" aria-hidden="true"><path d="M7 3h6.5L8.5 23H2z" fill="currentColor"/><path d="M15 3h3.5c4.3 0 6.6 2.7 5.7 7l-.4 1.8C22.7 17.7 19 21 13.6 21h-1.2l1.1-4.4h.4c2.6 0 4.4-1.6 5-4.3l.3-1.4c.5-2.3-.6-3.6-2.9-3.6h-1.6z" fill="currentColor"/></svg>';

/* ---------- utils ---------- */
const $=s=>root&&root.querySelector(s), $$=s=>root?[...root.querySelectorAll(s)]:[];
const fmtN=n=>(n==null||n===''||Number.isNaN(+n))?'—':Number(n).toLocaleString('en-US');
const sum=a=>(a||[]).reduce((x,y)=>x+(+y||0),0);
const pad2=n=>String(n).padStart(2,'0');
const tShort=t=>{if(!t)return '—';const d=new Date(t*1000);return (d.getMonth()+1)+'月'+d.getDate()+'日 '+pad2(d.getHours())+':'+pad2(d.getMinutes())};
const tFull=t=>t?new Date(t*1000).toLocaleString('zh-CN',{hour12:false}):'—';
const dLabel=s=>{const m=String(s||'').match(/^\d{4}-(\d{2})-(\d{2})/);return m?(+m[1])+'/'+(+m[2]):String(s||'')};
const size=n=>n==null?'不限':fmtSize(n||0);
const pctOf=(u,q)=>q?Math.min(100,Math.round((u||0)/q*100)):0;
const initials=e=>{const s=String(e||'?').split('@')[0].replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g,'');return (s.slice(0,2)||'?').toUpperCase()};
const ava=(e,cls)=>'<span class="ax-av '+(cls||'')+'">'+esc(initials(e))+'</span>';
const st_=(t,k)=>'<span class="ax-st '+(k||'')+'"><i></i>'+esc(t)+'</span>';
const kv=(k,v)=>'<div class="ax-kv"><span>'+esc(k)+'</span><b>'+(v==null||v===''?'—':esc(v))+'</b></div>';
const kvh=(k,html)=>'<div class="ax-kv"><span>'+esc(k)+'</span><b>'+html+'</b></div>';
const empty=(t,s,icn)=>'<div class="ax-empty">'+ic(icn||'check')+'<b>'+esc(t)+'</b>'+(s?'<div>'+esc(s)+'</div>':'')+'</div>';
const btn=(label,act,o={})=>'<button class="ax-btn '+(o.cls||'')+'" data-act="'+act+'"'+attrs(o.d)+(o.title?' title="'+esc(o.title)+'"':'')+(o.dis?' disabled':'')+'>'+(o.ic?ic(o.ic):'')+esc(label)+'</button>';
const attrs=d=>d?Object.entries(d).map(([k,v])=>' data-'+k+'="'+esc(v)+'"').join(''):'';
const link=(label,act,d)=>'<button class="ax-link" data-act="'+act+'"'+attrs(d)+'>'+esc(label)+ic('arrowr')+'</button>';
const card=(title,body,o={})=>'<section class="ax-card '+(o.cls||'')+'"'+(o.id?' id="'+o.id+'"':'')+'>'+(title?'<div class="ax-card-h"><h3>'+esc(title)+'</h3>'+(o.r?'<div class="r">'+o.r+'</div>':'')+'</div>':'')+body+'</section>';
const head=(t,sub,x)=>'<div class="ax-ph"><div><h1>'+esc(t)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+(x?'<div class="ax-ph-x">'+x+'</div>':'')+'</div>';
const kpi=(l,v,o={})=>'<div class="ax-kpi '+(o.k||'')+'"><div class="l">'+esc(l)+(o.info?'<span title="'+esc(o.info)+'">'+ic('info')+'</span>':'')+'</div><div class="v"><b class="'+(o.small?'t':'')+'">'+esc(v)+'</b>'+(o.delta||'')+'</div>'+(o.s?'<div class="s">'+esc(o.s)+'</div>':'')+'</div>';
const kpis=list=>'<div class="ax-kpis" style="--n:'+list.length+'">'+list.join('')+'</div>';
const upd=n=>n>0?'<span class="ax-up">'+ic('up','sm')+'+'+fmtN(n)+'</span>':'';
const pass=(ok,t)=>'<span class="ax-pass"><span class="ok '+(ok?'':'no')+'">'+ic(ok?'check':'x')+'</span>'+esc(t||(ok?'已发布':'缺失'))+'</span>';
const table=(cols,rows,emptyHtml)=>rows.length?'<div class="ax-tw"><table class="ax-t"><thead><tr>'+cols.map(c=>{const [t,cl]=Array.isArray(c)?c:[c,''];return '<th class="'+cl+'">'+t+'</th>'}).join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map((c,i)=>{const cl=Array.isArray(cols[i])?cols[i][1]:'';return '<td class="'+cl+'">'+c+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>':(emptyHtml||empty('暂无数据','','info'));
const selectBox=(path,opts,o={})=>'<select class="ax-sel" data-bind="'+path+'"'+(o.live===false?'':' data-live')+'>'+opts.map(x=>'<option value="'+esc(x[0])+'"'+(String(get(path))===String(x[0])?' selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select>';
const searchBox=(path,ph)=>'<label class="ax-sb">'+ic('search','sm')+'<input data-bind="'+path+'" data-live value="'+esc(get(path)||'')+'" placeholder="'+esc(ph)+'" autocomplete="off"></label>';
const fv=id=>{const el=$('#'+id);return el?(el.type==='checkbox'?el.checked:el.value):''};
const splitList=s=>String(s||'').split(/[,，;\s]+/).map(x=>x.trim()).filter(Boolean);
function csv(name,rows){
  const text='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
  a.download=name+'-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);toast('已导出 CSV');
}

/* ---------- state ---------- */
const st={tab:(()=>{try{return sessionStorage.getItem('ax-tab')||'overview'}catch(e){return 'overview'}})(),days:14,d:{},err:{},loaded:false,
  v:{users:{q:'',f:'',sort:'email',p:1},pending:{q:'',p:1},invites:{f:'',p:1},logins:{q:'',f:'',p:1},audit:{q:'',p:1},mail:{q:'',f:'',p:1},ev:{f:''}},
  per:20,sel:new Set(),detail:null,out:{},navOpen:false};
function get(path){return path.split('.').reduce((o,k)=>o==null?o:o[k],st)}
function set(path,val){const ks=path.split('.');const last=ks.pop();const o=ks.reduce((o,k)=>o[k],st);o[last]=val}
const D=k=>st.d[k]||{};
const users=()=>D('overview').users||[];
const E=()=>st.d.ent||null;
const level=()=>(E()||{}).level||'';

/* ---------- data ---------- */
const EP={overview:()=>'/extra/admin/overview',system:()=>'/extra/admin/system',
  dashboard:()=>'/extra/admin/dashboard?days='+st.days,console:()=>'/extra/admin/console?days='+st.days,ent:()=>'/extra/admin/ent',
  logins:()=>'/extra/admin/logins?limit=500'+(st.loginsQ?'&email='+encodeURIComponent(st.loginsQ):''),
  audit:()=>'/extra/admin/audit?limit=500'+(st.auditQ?'&q='+encodeURIComponent(st.auditQ):'')};
async function load(keys){
  keys=keys||Object.keys(EP);
  const res=await Promise.allSettled(keys.map(k=>extra(EP[k]())));
  res.forEach((r,i)=>{const k=keys[i];if(r.status==='fulfilled'){st.d[k]=r.value;delete st.err[k]}else st.err[k]=(r.reason&&r.reason.message)||'加载失败'});
}
async function act(body,msg){
  try{const r=await extra('/extra/admin/action',{method:'POST',body});
    if(r&&r.password)secret('新密码（只显示一次，请立即保存）',(r.email?r.email+'\n':'')+r.password);
    if(r&&r.codes&&r.codes.length)secret('邀请码（只显示一次，请立即保存）',r.codes.join('\n'));
    toast(msg||r.message||'已完成');await load(['overview','console']);render();return r;
  }catch(e){toast(e.message,6000);return null}
}
async function entAct(body,msg,reload=true){
  try{const r=await extra('/extra/admin/ent/action',{method:'POST',body});
    if(msg)toast(msg);if(reload){await load(['ent']);render()}return r;
  }catch(e){toast(e.message,7000);return null}
}

/* ---------- navigation ---------- */
const NAV=[
 ['工作台',[['overview','概览','home'],['users','邮箱账号','mail'],['org','组织与群组','users'],['pending','注册审核','userplus'],['invites','邀请码','ticket'],['domains','域名','globe']]],
 ['邮件投递',[['mail','邮件流量','inbound'],['queue','投递队列','queue'],['held','审核与隔离','archive'],['policies','邮件管控','filter']]],
 ['安全',[['security','安全中心','shield'],['logins','登录日志','lock'],['audit','操作审计','log'],['archive','归档与调查','search']]],
 ['设置',[['settings','常规设置','settings'],['system','服务器','server'],['storage','存储','storage'],['stats','数据统计','chart'],['branding','品牌与公告','palette']]]];
const TABS={};NAV.forEach(g=>g[1].forEach(t=>TABS[t[0]]={label:t[1],icon:t[2],group:g[0]}));
if(!TABS[st.tab])st.tab='overview';
function todo(){
  const s=D('overview').stats||{},e=E()||{};
  return {pending:s.pending||0,held:(e.held||[]).filter(x=>x.status==='pending').length,alerts:(e.alerts||[]).filter(a=>!a.acked).length};
}
function navBadge(id){
  const s=D('overview').stats||{},t=todo();
  if(id==='users')return [s.users,''];
  if(id==='pending')return [t.pending||'',(t.pending&&(D('console').settings||{}).pending_alert!=='0')?'hot':''];
  if(id==='invites')return [s.invites_unused||'',''];
  if(id==='held')return [(t.held+t.alerts)||'',(t.held+t.alerts)?'hot':''];
  return ['',''];
}
function renderNav(){
  const nav=$('#ax-nav');if(!nav)return;
  nav.innerHTML=NAV.map(g=>'<div class="ax-nav-g"><div class="ax-nav-l">'+esc(g[0])+'</div>'+g[1].map(t=>{const [n,k]=navBadge(t[0]);
    return '<button data-act="go" data-tab="'+t[0]+'" class="'+(st.tab===t[0]?'on':'')+'"'+(st.tab===t[0]?' aria-current="page"':'')+'>'+ic(t[2])+'<span>'+esc(t[1])+'</span>'+(n!==''&&n!=null?'<em class="'+k+'">'+esc(n)+'</em>':'')+'</button>'}).join('')+'</div>').join('');
  const t=todo(),dot=$('#ax-bell-dot');if(dot)dot.hidden=!(t.pending||t.held||t.alerts);
}

/* ---------- charts ---------- */
function niceMax(v){if(v<=4)return 4;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p}
function smoothPath(pts,yMin,yMax){
  if(pts.length<2)return pts.length?'M'+pts[0][0]+','+pts[0][1]:'';
  let d='M'+pts[0][0].toFixed(1)+','+pts[0][1].toFixed(1);
  const cl=y=>Math.max(yMin,Math.min(yMax,y));
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    const c1=[p1[0]+(p2[0]-p0[0])/6,cl(p1[1]+(p2[1]-p0[1])/6)],c2=[p2[0]-(p3[0]-p1[0])/6,cl(p2[1]-(p3[1]-p1[1])/6)];
    d+=' C'+c1[0].toFixed(1)+','+c1[1].toFixed(1)+' '+c2[0].toFixed(1)+','+c2[1].toFixed(1)+' '+p2[0].toFixed(1)+','+p2[1].toFixed(1);
  }
  return d;
}
let chartSeq=0;
/* series: [{name,values,color,fill?}] ; type: 'area'|'bar' */
const CH=new Map();
function chart(labels,series,o={}){
  labels=labels||[];
  if(!labels.length||!series.some(s=>(s.values||[]).length))return '<div class="ax-chart-empty">暂无数据</div>';
  const cid='c'+(++chartSeq);CH.set(cid,[labels,series,o]);
  const W=o.w||720;
  return '<div class="ax-chart" data-cid="'+cid+'" data-w="'+W+'">'+chartSvg(labels,series,o,W)+'</div>';
}
function fitCharts(){
  $$('.ax-chart[data-cid]').forEach(el=>{const a=CH.get(el.dataset.cid);if(!a)return;const w=Math.round(el.clientWidth);
    if(w>120&&Math.abs(w-(+el.dataset.w))>3){el.innerHTML=chartSvg(a[0],a[1],a[2],w);el.dataset.w=w}});
}
function chartSvg(labels,series,o,W){
  const fmt=o.fmt||(v=>fmtN(Math.round(v)));
  const H=o.h||250,pl=o.pl||46,pr=10,pt=10,pb=28,iw=W-pl-pr,ih=H-pt-pb;
  let lo=0,hi=Math.max(...series.flatMap(s=>(s.values||[]).map(v=>+v||0)));
  if(o.fit){const all=series.flatMap(s=>(s.values||[]).filter(v=>v!=null).map(Number));lo=Math.min(...all);hi=Math.max(...all);const pd=(hi-lo)*.15||Math.abs(hi)*.1||1;lo=Math.max(0,lo-pd);hi=hi+pd}
  else hi=niceMax(hi);
  const span=(hi-lo)||1,n=labels.length,id='axg'+(++chartSeq);
  const x=i=>o.type==='bar'?pl+iw*(i+.5)/n:pl+(n<2?iw/2:iw*i/(n-1)),y=v=>pt+ih*(1-((+v||0)-lo)/span);
  let g='<defs>'+series.map((s,j)=>'<linearGradient id="'+id+j+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:'+s.color+';stop-opacity:'+(j?.10:.13)+'"/><stop offset="1" style="stop-color:'+s.color+';stop-opacity:0"/></linearGradient>').join('')+'</defs>';
  for(let i=0;i<=4;i++){const v=lo+span*(4-i)/4,yy=pt+ih*i/4;
    g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'" class="'+(i===4?'ax0':'gl')+'"/><text x="'+(pl-10)+'" y="'+(yy+4)+'" text-anchor="end">'+esc(fmt(v))+'</text>'}
  const step=Math.max(1,Math.ceil(n/Math.max(2,Math.min(o.ticks||14,Math.floor(iw/(o.xfmt?90:56))))));
  labels.forEach((l,i)=>{if(i%step===0||(o.type!=='bar'&&i===n-1&&(n-1)%step>step/2))g+='<text x="'+x(i)+'" y="'+(H-6)+'" text-anchor="middle">'+esc((o.xfmt||dLabel)(l))+'</text>'});
  if(o.type==='bar'){
    const bw=iw/n,inner=Math.min(26,bw*.7),each=inner/series.length;
    series.forEach((s,j)=>(s.values||[]).forEach((v,i)=>{const hh=Math.max(0,ih*((+v||0)-lo)/span);if(hh<=0)return;
      g+='<rect x="'+(x(i)-inner/2+j*each).toFixed(1)+'" y="'+(pt+ih-hh).toFixed(1)+'" width="'+Math.max(2,each-2).toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="2" style="fill:'+s.color+'"/>'}));
  }else{
    series.slice().reverse().forEach((s,rj)=>{const j=series.length-1-rj;
      const pts=(s.values||[]).map((v,i)=>v==null?null:[x(i),y(v)]).filter(Boolean);if(!pts.length)return;
      const line=smoothPath(pts,pt,pt+ih);
      if(o.area!==false)g+='<path d="'+line+' L'+pts[pts.length-1][0].toFixed(1)+','+(pt+ih)+' L'+pts[0][0].toFixed(1)+','+(pt+ih)+' Z" style="fill:url(#'+id+j+')"/>';
      g+='<path d="'+line+'" style="fill:none;stroke:'+s.color+';stroke-width:'+(j?1.6:2)+';stroke-linejoin:round;stroke-linecap:round"/>';
      if(pts.length===1)g+='<circle cx="'+pts[0][0]+'" cy="'+pts[0][1]+'" r="3" style="fill:'+s.color+'"/>';
    });
  }
  const tipData=labels.map((l,i)=>esc(String(l).replace(/\|/g,'/')+'|'+series.map(s=>s.name+'：'+fmt((s.values||[])[i]??0)).join('|')));
  labels.forEach((l,i)=>{const w=iw/(o.type==='bar'?n:Math.max(1,n-1));g+='<rect class="hv" x="'+(x(i)-w/2).toFixed(1)+'" y="'+pt+'" width="'+w.toFixed(1)+'" height="'+ih+'" data-tip="'+tipData[i]+'" data-x="'+x(i)+'"/>'});
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.label||'图表')+'">'+g+'</svg><div class="tip" hidden></div>';
}
const legend=series=>'<div class="ax-legend">'+series.map(s=>'<span><i style="background:'+s.color+'"></i>'+esc(s.name)+'</span>').join('')+'</div>';
const INK='var(--ink)',GRAY='var(--s2)',RED='var(--bad)',AMBER='var(--warn)',GREEN='var(--ok)';
function rangeSel(){return '<label class="ax-range">'+ic('calendar')+'<select data-act-change="days" aria-label="时间范围">'+[7,14,30].map(n=>'<option value="'+n+'"'+(st.days===n?' selected':'')+'>近 '+n+' 天</option>').join('')+'</select>'+ic('chevd','sm chev')+'</label>'}

/* ---------- pager ---------- */
function paged(key,rows){
  const v=st.v[key],pages=Math.max(1,Math.ceil(rows.length/st.per));if(v.p>pages)v.p=pages;if(v.p<1)v.p=1;
  return rows.slice((v.p-1)*st.per,v.p*st.per);
}
function pager(key,total){
  const v=st.v[key],pages=Math.max(1,Math.ceil(total/st.per));
  if(total<=10)return '';
  return '<div class="ax-pager"><span>共 '+fmtN(total)+' 条 · 第 '+v.p+' / '+pages+' 页</span><div class="r">'+
    '<select class="ax-sel" data-act-change="per" aria-label="每页条数">'+[10,20,50,100].map(n=>'<option'+(st.per===n?' selected':'')+'>'+n+'</option>').join('')+'</select>'+
    btn('上一页','page',{cls:'sm',d:{key,p:v.p-1},dis:v.p<=1})+btn('下一页','page',{cls:'sm',d:{key,p:v.p+1},dis:v.p>=pages})+'</div></div>';
}

/* =====================================================================
   PAGES
   ===================================================================== */
const PAGES={},PARTS={};
const part=k=>'<div id="ax-part">'+PARTS[k]()+'</div>';

/* ---- overview ---- */
PAGES.overview=()=>{
  const o=D('overview'),s=o.stats||{},c=D('console'),mf=c.mailflow||{},pd=mf.per_day||[],dom=c.domain||{},dash=D('dashboard'),sys=D('system'),t=todo();
  const inS=sum(pd.map(x=>x.inbound)),outS=sum(pd.map(x=>x.outbound)),newU=sum(dash.registrations);
  const rate=mf.success_rate_7d!=null?mf.success_rate_7d+'%':(mf.success_rate!=null?mf.success_rate+'%':'—');
  let h=head('概览','管理 DTROS Mail 工作区，监控邮件流量，保持域名健康。',rangeSel());
  h+=kpis([
    kpi('邮箱账号',fmtN(s.users),{delta:upd(newU),s:newU?'近 '+st.days+' 天新注册':'已停用 '+fmtN(s.disabled)}),
    kpi('域名',dom.name?'1':'—',{s:dom.name||''}),
    kpi('收件',fmtN(inS),{s:'近 '+(mf.days||[]).length+' 天'}),
    kpi('发件',fmtN(outS),{s:'近 '+(mf.days||[]).length+' 天'}),
    kpi('投递成功率',rate,{info:'近 7 天外发投递成功率（Stalwart 日志）',s:'今日 '+(mf.success_rate!=null?mf.success_rate+'%':'暂无投递')})]);
  const ser=[{name:'收件',color:INK,values:pd.map(x=>x.inbound)},{name:'发件',color:GRAY,values:pd.map(x=>x.outbound)}];
  const vol=card('邮件量',chart(mf.days,ser,{label:'邮件量趋势'}),{r:legend(ser)});
  const evRows=(mf.recent||[]).filter(r=>!st.v.ev.f||r.kind===st.v.ev.f).slice(0,8);
  const seg='<div class="ax-seg" role="tablist">'+[['','全部'],['收件','收件'],['发件','发件']].map(x=>'<button data-act="ev" data-f="'+x[0]+'" class="'+(st.v.ev.f===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>';
  const events=card('最近邮件',table(['时间','发件人','收件人',['类型','hmd'],['大小','r']],evRows.map(r=>[
      '<span class="ax-nowrap ax-num">'+tShort(r.ts)+'</span>','<div class="ax-ellip ax-cm" title="'+esc(r.from)+'">'+esc(r.from||'—')+'</div>',
      '<div class="ax-ellip ax-cm" title="'+esc((r.to||[]).join(', '))+'">'+esc((r.to||[]).join(', '))+'</div>',
      st_(r.kind,r.kind==='收件'?'':'off'),'<span class="ax-num">'+fmtSize(r.size||0)+'</span>']),empty('暂无邮件记录','','mail')),
    {cls:'flush',r:seg+link('查看全部','go',{tab:'mail'})});
  const spf=(dom.spf||[]).some(x=>/v=spf1/i.test(x)),dk=!!(dom.dkim_ed||dom.dkim_rsa),dm=(dom.dmarc||[]).length>0;
  const dmPol=((dom.dmarc||[])[0]||'').match(/p=(\w+)/);
  const auth=card('域名认证',table(['域名','SPF','DKIM','DMARC'],dom.name?[[esc(dom.name),pass(spf),pass(dk,dk?(dom.dkim_ed&&dom.dkim_rsa?'双签':'已发布'):''),pass(dm,dm&&dmPol?dmPol[1]:'')]]:[])+
    '<div class="ax-note">MX '+esc((dom.mx||[]).join('；')||'—')+' · PTR '+esc((dom.ptr||[]).join('；')||'—')+'</div>',{r:link('域名详情','go',{tab:'domains'})});
  const svc=card('服务状态',svcList(sys),{r:link('服务器','go',{tab:'system'})});
  const att=[];
  if(t.pending)att.push(['userplus','待审批注册',t.pending+' 个','pending']);
  if(t.held)att.push(['archive','待审核外发邮件',t.held+' 封','held']);
  if(t.alerts)att.push(['alert','未确认安全告警',t.alerts+' 条','held']);
  const disk=sys.disk||{},dp=pctOf(disk.used,disk.total);
  if(dp>=85)att.push(['storage','磁盘使用率偏高',dp+'%','system']);
  if(sys.queue&&sys.queue.available&&(sys.queue.total??sys.queue.count))att.push(['queue','队列待投递',(sys.queue.total??sys.queue.count)+' 封','queue']);
  const attention=card('需要处理',att.length?'<div class="ax-list">'+att.map(a=>'<div class="ax-li ax-click" data-act="go" data-tab="'+a[3]+'" role="button" tabindex="0">'+ic(a[0])+'<div class="m"><b>'+esc(a[1])+'</b></div><div class="v">'+esc(a[2])+'</div>'+ic('arrowr','sm')+'</div>').join('')+'</div>':empty('一切正常','没有待处理的申请、审核或告警'));
  h+='<div class="ax-cols"><div class="ax-stack">'+vol+events+'</div><div class="ax-stack">'+auth+svc+attention+'</div></div>';
  return h;
};
function svcList(sys){
  const p=sys.ports||{},q=sys.queue||{};
  const row=(n,ok,d,warn)=>'<div>'+esc(n)+'</div><div>'+(ok==null?st_('未知','off'):st_(ok?'正常':(warn?'受限':'异常'),ok?'':(warn?'warn':'bad')))+'</div><div class="d">'+esc(d||'')+'</div>';
  if(!Object.keys(sys).length)return empty('无法获取服务状态','','server');
  return '<div class="ax-svc">'+
    row('SMTP 发信',p['465']!=null||p['587']!=null?!!(p['465']&&p['587']):null,':465 · :587')+
    row('SMTP 收信',p['25']!=null?!!p['25']:null,':25')+
    row('IMAP',p['993']!=null?!!p['993']:null,':993 · :143')+
    row('ManageSieve',p['4190']!=null?!!p['4190']:null,':4190')+
    row('Stalwart 邮件服务',sys.stalwart,'JMAP')+
    row('ClamAV 病毒扫描',sys.clamav,'')+
    row('注册服务',sys.register,'')+
    row('Google 登录桥接',sys.google_bridge,'')+
    row('投递队列',q.available?true:false,q.available?('待投递 '+(q.total??q.count??0)):'无读取权限',true)+'</div>';
}

/* ---- users ---- */
function userRows(){
  const v=st.v.users,q=v.q.trim().toLowerCase();
  const rows=users().filter(u=>{
    if(q&&!JSON.stringify([u.email,u.aliases,u.description,u.recovery_email]).toLowerCase().includes(q))return false;
    if(v.f==='disabled'&&!u.disabled)return false;if(v.f==='active'&&u.disabled)return false;
    if(v.f==='protected'&&!u.protected)return false;if(v.f==='recovery'&&!u.recovery_bound)return false;if(v.f==='no-recovery'&&u.recovery_bound)return false;
    return true});
  const by={email:(a,b)=>a.email.localeCompare(b.email),used:(a,b)=>(b.used||0)-(a.used||0),quota:(a,b)=>(b.quota||0)-(a.quota||0),
    created:(a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')),pct:(a,b)=>((b.used||0)/(b.quota||Infinity))-((a.used||0)/(a.quota||Infinity))};
  return rows.sort(by[v.sort]||by.email);
}
PAGES.users=()=>{
  const s=D('overview').stats||{};
  let h=head('邮箱账号','全部 @'+DOMAIN+' 邮箱账号、配额与状态。',btn('导出 CSV','export-users',{ic:'download'})+btn('新建邮箱','user-new',{cls:'primary',ic:'plus'}));
  h+=kpis([kpi('邮箱账号',fmtN(s.users)),kpi('已停用',fmtN(s.disabled)),kpi('已绑安全邮箱',fmtN(s.recovery_bound)),kpi('已用存储',fmtSize(s.used_total||0),{small:true,s:'总配额 '+fmtSize(s.quota_total||0)})]);
  h+='<div class="ax-toolbar">'+searchBox('v.users.q','搜索邮箱、别名、描述')+
    selectBox('v.users.f',[['','全部状态'],['active','正常'],['disabled','已停用'],['protected','系统账号'],['recovery','已绑安全邮箱'],['no-recovery','未绑安全邮箱']])+
    selectBox('v.users.sort',[['email','按邮箱排序'],['used','按已用存储'],['pct','按使用率'],['quota','按配额'],['created','按创建时间']])+'</div>';
  return h+part('users');
};
PARTS.users=()=>{
  const rows=userRows(),page=paged('users',rows);
  let h='';
  if(st.sel.size)h+='<div class="ax-bulk"><b>已选 '+st.sel.size+' 个</b>'+btn('批量停用','bulk',{cls:'sm',d:{k:'disable'}})+btn('批量启用','bulk',{cls:'sm',d:{k:'enable'}})+btn('批量设配额','bulk',{cls:'sm',d:{k:'quota'}})+btn('取消选择','sel-clear',{cls:'sm'})+'</div>';
  const selectable=page.filter(u=>!u.protected),allOn=selectable.length&&selectable.every(u=>st.sel.has(u.username));
  h+='<section class="ax-card flush">'+table([['<input type="checkbox" data-act-change="sel-page" aria-label="全选本页"'+(allOn?' checked':'')+'>','c'],['用户','w'],'存储','安全邮箱','状态','创建时间',['','r']],
    page.map(u=>{const p=pctOf(u.used,u.quota);
      return ['<input type="checkbox" data-sel="'+esc(u.username)+'"'+(st.sel.has(u.username)?' checked':'')+(u.protected?' disabled title="系统账号不可批量操作"':'')+' aria-label="选择 '+esc(u.email)+'">',
        '<div class="ax-uc">'+ava(u.email,'sm')+'<div><button class="ax-link" data-act="detail" data-u="'+esc(u.username)+'">'+esc(u.email)+'</button>'+
          '<div class="sub">'+esc([(u.aliases||[]).length?'别名 '+u.aliases.join(', '):'',u.description||''].filter(Boolean).join(' · ')||'—')+'</div></div></div>',
        '<div class="ax-num ax-nowrap">'+fmtSize(u.used||0)+' / '+size(u.quota)+'</div>'+(u.quota?'<div class="ax-bar '+(p>=90?'bad':p>=75?'warn':'')+'"><i style="width:'+p+'%"></i></div>':''),
        u.recovery_bound?'<span class="ax-ellip" style="max-width:200px;display:inline-block">'+esc(u.recovery_email)+'</span>':'<span class="ax-faint">未绑定</span>',
        '<span class="ax-nowrap">'+(u.disabled?st_('已停用','bad'):st_('正常'))+(u.protected?' <span class="ax-chip">系统</span>':'')+'</span>',
        '<span class="ax-num ax-nowrap ax-mut">'+esc((u.created_at||'').slice(0,10)||'—')+'</span>',
        btn('详情','detail',{cls:'sm',d:{u:u.username}})+btn('配额','quota',{cls:'sm',d:{u:u.username}})+
        (u.protected?'':btn(u.disabled?'启用':'停用','toggle',{cls:'sm',d:{u:u.username,on:u.disabled?'0':'1'}}))];
    }),empty('没有匹配的账号','换个关键词或筛选条件试试','search'))+'</section>'+pager('users',rows.length);
  return h;
};

/* ---- user detail drawer ---- */
async function openDetail(username){
  const u=users().find(x=>x.username===username);if(!u)return;
  st.detail={username,x:null};renderDrawer();
  try{const x=await extra('/extra/admin/user?email='+encodeURIComponent(u.email));if(st.detail&&st.detail.username===username){st.detail.x=x;renderDrawer()}}
  catch(e){toast(e.message,5000)}
}
function renderDrawer(){
  const el=$('#ax-drawer');if(!el)return;
  if(!st.detail){el.innerHTML='';return}
  const u=users().find(x=>x.username===st.detail.username);if(!u){st.detail=null;el.innerHTML='';return}
  const x=st.detail.x,p=pctOf(u.used,u.quota),meta=((E()||{}).meta||[]).find(m=>m.email===u.email)||{};
  const dept=((E()||{}).depts||[]).find(d=>d.id===meta.dept_id);
  const mini=(l,v)=>'<div><span>'+esc(l)+'</span><b title="'+esc(v)+'">'+esc(v)+'</b></div>';
  let b='<div class="ax-toolbar" style="margin:0 0 18px">'+(u.disabled?st_('已停用','bad'):st_('正常'))+(u.protected?'<span class="ax-chip">系统账号</span>':'')+'<span class="ax-chip">'+esc(u.role||'User')+'</span></div>';
  b+='<div class="ax-mini">'+mini('存储',fmtSize(u.used||0)+' / '+size(u.quota)+(u.quota?' ('+p+'%)':''))+mini('创建时间',(u.created_at||'').slice(0,10)||'—')+
    mini('安全邮箱',u.recovery_bound?u.recovery_email:'未绑定')+mini('凭据类型',(u.credential_types||[]).join(', ')||'—')+
    mini('Webmail TOTP',x?(x.totp?'已开启':'未开启'):'…')+mini('Passkey',x?String((x.passkeys||[]).length):'…')+
    mini('登录设备',x?String((x.devices||[]).filter(v=>!v.revoked).length):'…')+mini('云链接文件',x?((x.files&&x.files.count)||0)+' 个 · '+fmtSize((x.files&&x.files.size)||0):'…')+'</div>';
  b+='<div class="ax-actions">'+btn('改配额','quota',{d:{u:u.username},ic:'cloud'})+(u.protected?'':btn('重置密码','reset',{d:{u:u.username},ic:'key'})+btn(u.disabled?'启用账号':'停用账号','toggle',{d:{u:u.username,on:u.disabled?'0':'1'},ic:'power',cls:u.disabled?'':'danger'}))+'</div>';
  b+='<h4>别名'+btn('添加','alias-add',{cls:'sm ghost',d:{u:u.username},ic:'plus'})+'</h4>'+
    ((u.aliases||[]).length?'<div class="ax-list">'+u.aliases.map(a=>'<div class="ax-li"><div class="m"><b>'+esc(a)+'</b></div>'+btn('移除','alias-del',{cls:'sm ghost',d:{u:u.username,a}})+'</div>').join('')+'</div>':'<p class="ax-note" style="margin:0">无别名</p>');
  b+='<h4>组织'+btn('编辑','meta-edit',{cls:'sm ghost',d:{e:u.email},ic:'edit'})+'</h4>'+kv('部门',dept?dept.name:'未分配')+kv('职位',meta.title||'—');
  b+='<h4>登录 IP 限制'+btn('设置','ip-limit',{cls:'sm ghost',d:{u:u.username},ic:'lock'})+'</h4><p class="ax-note" style="margin:0">写入 Stalwart 凭据 allowedIps，对所有协议生效。</p>';
  b+='<h4>最近登录</h4>'+(x?((x.logins||[]).length?'<div class="ax-list">'+x.logins.slice(0,10).map(r=>'<div class="ax-li"><div class="m"><b>'+esc(r.ip||'—')+' <span class="ax-faint" style="font-weight:400">'+esc(r.location||'')+'</span></b><small>'+esc(r.method||'')+' · '+esc(r.ua||'')+'</small></div><div class="v">'+(r.success?st_('成功'):st_('失败','bad'))+'<div>'+tShort(r.ts)+'</div></div></div>').join('')+'</div>':'<p class="ax-note" style="margin:0">暂无登录记录</p>'):'<div class="ax-sk" style="height:80px"></div>');
  b+='<h4>设备</h4>'+(x?((x.devices||[]).length?'<div class="ax-list">'+x.devices.map(v=>'<div class="ax-li"><div class="m"><b>'+esc(v.ip||'—')+(v.revoked?' <span class="ax-chip">已撤销</span>':'')+'</b><small title="'+esc(v.ua||'')+'">'+esc(v.ua||'')+'</small></div><div class="v">'+tShort(v.last_seen)+'</div></div>').join('')+'</div>':'<p class="ax-note" style="margin:0">暂无设备记录</p>'):'');
  const inner='<div class="ax-drw-h">'+ava(u.email,'dark')+'<div><b>'+esc(u.email)+'</b><small class="ax-mut">'+esc(u.description||'')+'</small></div><button class="ax-ib" data-act="drawer-close" aria-label="关闭">'+ic('x')+'</button></div>'+
    '<div class="ax-drw-b">'+b+'</div>';
  const drw=el.querySelector('.ax-drw');
  if(drw&&drw.dataset.u===u.username){const bd=drw.querySelector('.ax-drw-b'),top=bd?bd.scrollTop:0;drw.innerHTML=inner;const nb=drw.querySelector('.ax-drw-b');if(nb)nb.scrollTop=top;return}
  el.innerHTML='<div class="ax-ovl" data-act="drawer-close"><aside class="ax-drw" data-u="'+esc(u.username)+'" role="dialog" aria-modal="true" aria-label="用户详情">'+inner+'</aside></div>';
}

/* ---- pending ---- */
PAGES.pending=()=>head('注册审核','无邀请码的注册申请，批准后立即开通。',btn('导出 CSV','export-pending',{ic:'download'}))+
  '<div class="ax-toolbar">'+searchBox('v.pending.q','搜索申请邮箱、IP、地点')+'</div>'+part('pending');
PARTS.pending=()=>{
  const q=st.v.pending.q.trim().toLowerCase(),rows=(D('overview').pending||[]).filter(a=>!q||JSON.stringify(a).toLowerCase().includes(q));
  return '<section class="ax-card flush">'+table([['申请邮箱','w'],'安全邮箱','IP / 地点','申请时间',['','r']],paged('pending',rows).map(a=>[
    '<div class="ax-uc">'+ava(a.username,'sm')+'<b>'+esc(a.username)+'@'+DOMAIN+'</b></div>',esc(a.recovery_email||'—'),
    esc(a.ip||'—')+'<div class="sub">'+esc(a.ip_country||'')+'</div>','<span class="ax-nowrap ax-num">'+tFull(a.created_at)+'</span>',
    btn('拒绝','reject',{cls:'sm',d:{id:a.id}})+btn('批准开通','approve',{cls:'sm primary',d:{id:a.id}})]),
    empty('暂无待审批申请','新的注册申请会出现在这里'))+'</section>'+pager('pending',rows.length);
};

/* ---- invites ---- */
const invState=i=>i.revoked_at?'revoked':i.reusable?'reusable':i.used_at?'used':'unused';
const INV={unused:['未使用',''],used:['已使用','off'],reusable:['长期码',''],revoked:['已作废','bad']};
PAGES.invites=()=>{
  const s=D('overview').stats||{},o=D('overview');
  let h=head('邀请码','生成、作废邀请码，查看使用情况。',btn('导出 CSV','export-invites',{ic:'download'})+btn('生成邀请码','inv-gen',{cls:'primary',ic:'plus'}));
  h+=kpis([kpi('未使用',fmtN(s.invites_unused)),kpi('长期码',fmtN(s.invites_reusable)),kpi('总数',fmtN((o.invites||[]).length)),kpi('最近注册',fmtN((o.uses||[]).length))]);
  h+='<div class="ax-toolbar">'+selectBox('v.invites.f',[['','全部状态'],['unused','未使用'],['used','已使用'],['reusable','长期码'],['revoked','已作废']])+'</div>';
  h+=part('invites');
  h+='<div class="ax-mt">'+card('最近注册',table(['时间','账号','IP / 地点','邀请码'],(o.uses||[]).slice(0,10).map(u=>['<span class="ax-num ax-nowrap">'+tFull(u.used_at)+'</span>',esc(u.used_by||''),esc(u.ip||'')+'<div class="sub">'+esc(u.ip_country||'')+'</div>','#'+esc(u.invite_id)]),empty('暂无注册记录','','ticket')),{cls:'flush'})+'</div>';
  return h;
};
PARTS.invites=()=>{
  const rows=(D('overview').invites||[]).filter(i=>!st.v.invites.f||invState(i)===st.v.invites.f);
  return '<section class="ax-card flush">'+table(['编号','状态','使用者','创建时间',['','r']],paged('invites',rows).map(i=>{const s=INV[invState(i)];
    return ['<b class="ax-num">#'+esc(i.id)+'</b>',st_(s[0],s[1]),esc(i.used_by||'—')+(i.use_count?'<div class="sub">已用 '+i.use_count+' 次</div>':''),'<span class="ax-num ax-nowrap">'+tFull(i.created_at)+'</span>',
      (!i.revoked_at&&(i.reusable||!i.used_at)?btn('作废','inv-revoke',{cls:'sm',d:{id:i.id}}):'')+(i.revoked_at&&i.reusable?btn('重新启用','inv-enable',{cls:'sm',d:{id:i.id}}):'')]}),
    empty('没有邀请码','点击「生成邀请码」创建','ticket'))+'</section>'+pager('invites',rows.length);
};

/* ---- org ---- */
const ROLE={super:'超级管理员',dept_admin:'部门管理员',user_admin:'用户管理员',auditor:'审计管理员（只读）'};
const deptName=id=>{const d=((E()||{}).depts||[]).find(x=>x.id===id);return d?d.name:'未分配'};
PAGES.org=()=>{
  const e=E();if(!e)return head('组织与群组','')+entMissing();
  const shared=e.meta.filter(m=>m.shared),assigned=e.meta.filter(m=>m.dept_id||m.title),off=e.meta.filter(m=>m.offboard_to);
  let h=head('组织与群组','部门、成员归属、共享邮箱与群组、分级管理员、批量导入与离职交接。',btn('批量导入','import',{ic:'inbound'})+btn('离职交接','offboard',{ic:'power'}));
  h+=kpis([kpi('部门',fmtN(e.depts.length)),kpi('已归属成员',fmtN(assigned.length)),kpi('共享邮箱 / 群组',fmtN(shared.length)),kpi('分级管理员',fmtN(e.roles.length))]);
  h+='<div class="ax-g2">';
  h+=card('部门',e.depts.length?'<div class="ax-list">'+e.depts.map(d=>'<div class="ax-li">'+ic('users')+'<div class="m"><b>'+esc(d.name)+'</b><small>'+e.meta.filter(m=>m.dept_id===d.id).length+' 名成员 · ID '+d.id+'</small></div>'+btn('删除','dept-del',{cls:'sm ghost',d:{id:d.id,n:d.name}})+'</div>').join('')+'</div>':empty('暂无部门','','users'),{r:btn('新建部门','dept-new',{cls:'sm',ic:'plus'})});
  h+=card('分级管理员',(e.roles.length?'<div class="ax-list">'+e.roles.map(r=>'<div class="ax-li">'+ava(r.email,'sm')+'<div class="m"><b>'+esc(r.email)+'</b><small>'+esc(ROLE[r.role]||r.role)+(r.scope?' · '+esc(deptName(+r.scope)):'')+'</small></div>'+btn('撤销','role-del',{cls:'sm ghost',d:{e:r.email}})+'</div>').join('')+'</div>':'<p class="ax-note" style="margin:0">暂无分级管理员。admin 为内置超级管理员。</p>'),{r:btn('添加管理员','role-new',{cls:'sm',ic:'plus'})});
  h+=card('共享邮箱 / 邮件群组',(shared.length?'<div class="ax-list">'+shared.map(m=>'<div class="ax-li">'+ic('mail')+'<div class="m"><b>'+esc(m.email)+'</b><small title="'+esc((m.members||[]).join('、'))+'">'+(m.members||[]).length+' 名成员 · '+esc((m.members||[]).join('、'))+'</small></div>'+btn('改成员','shared-edit',{cls:'sm ghost',d:{e:m.email}})+'</div>').join('')+'</div>':empty('暂无共享邮箱','来信保留在共享邮箱并抄送全部成员','mail')),{r:btn('新建','shared-new',{cls:'sm',ic:'plus'})});
  h+=card('离职交接',(off.length?'<div class="ax-list">'+off.map(m=>'<div class="ax-li">'+ic('power')+'<div class="m"><b>'+esc(m.email)+' → '+esc(m.offboard_to)+'</b><small>转发至 '+tFull(m.offboard_until)+'</small></div></div>').join('')+'</div>':'<p class="ax-note" style="margin:0">停用账号并把来信转发给接续人（保留原件）。</p>'),{r:btn('执行交接','offboard',{cls:'sm'})});
  h+='</div>';
  h+='<div class="ax-mt">'+card('成员归属',table(['成员','部门','职位',['','r']],assigned.map(m=>[esc(m.email),esc(deptName(m.dept_id)),esc(m.title||'—'),btn('编辑','meta-edit',{cls:'sm',d:{e:m.email}})]),empty('还没有成员归属','给用户分配部门与职位','users')),{cls:'flush',r:btn('设置归属','meta-edit',{cls:'sm',ic:'plus'})})+'</div>';
  return h;
};
const entMissing=()=>st.err.ent?'<div class="ax-banner bad">'+ic('alert')+'<div>企业管控数据加载失败：'+esc(st.err.ent)+'</div></div>':'<div class="ax-sk" style="height:220px"></div>';

/* ---- domains ---- */
PAGES.domains=()=>{
  const dom=D('console').domain||{};
  let h=head('域名','托管域名与 DNS 认证记录（实时查询 Google DoH）。');
  h+=kpis([kpi('域名',dom.name||'—',{small:true}),kpi('邮箱用户',fmtN(dom.users)),kpi('别名',fmtN(dom.aliases)),kpi('mail A 记录',(dom.mail_a||[]).join(', ')||'—',{small:true})]);
  const spf=(dom.spf||[]).some(x=>/v=spf1/i.test(x));
  const rec=[['MX',(dom.mx||[]).join('\n'),(dom.mx||[]).length>0],['SPF',(dom.spf||[]).join('\n'),spf],['DKIM (Ed25519)',dom.dkim_ed?'已发布':'',!!dom.dkim_ed],
    ['DKIM (RSA)',dom.dkim_rsa?'已发布':'',!!dom.dkim_rsa],['DMARC',(dom.dmarc||[]).join('\n'),(dom.dmarc||[]).length>0],['BIMI',(dom.bimi||[]).join('\n'),(dom.bimi||[]).length>0],
    ['PTR (185.200.65.254)',(dom.ptr||[]).join('\n'),(dom.ptr||[]).length>0]];
  h+=card('DNS 记录 · '+(dom.name||DOMAIN),table(['记录',['值','w'],'状态'],rec.map(r=>['<b>'+esc(r[0])+'</b>','<code style="white-space:pre-wrap;word-break:break-all;font-size:12.5px">'+esc(r[1]||'—')+'</code>',pass(r[2],r[2]?'正常':'未找到')])),{cls:'flush'});
  h+='<p class="ax-note">新增域名需要先在 Stalwart 管理端添加并配置 MX / SPF / DKIM / DMARC，当前托管 1 个域名。</p>';
  return h;
};

/* ---- mail flow ---- */
PAGES.mail=()=>{
  const mf=D('console').mailflow||{},td=mf.today||{},pd=mf.per_day||[];
  let h=head('邮件流量','收发量、投递结果与最近邮件流（只记录发件人、收件人与大小，不读取正文）。',rangeSel());
  h+=kpis([kpi('今日收件',fmtN(td.inbound)),kpi('今日发件',fmtN(td.outbound)),kpi('今日投递成功',fmtN(td.delivered)),kpi('今日投递失败',fmtN(td.failed),{k:td.failed?'bad':''}),kpi('今日垃圾邮件',fmtN(td.spam))]);
  const ser=[{name:'收件',color:INK,values:pd.map(x=>x.inbound)},{name:'发件',color:GRAY,values:pd.map(x=>x.outbound)},{name:'投递失败',color:RED,values:pd.map(x=>x.failed)}];
  h+=card('收发趋势',chart(mf.days,ser),{r:legend(ser)});
  const top=(a,t)=>card(t,(a||[]).length?'<div class="ax-list">'+a.map(x=>'<div class="ax-li">'+ava(x[0],'sm')+'<div class="m"><b>'+esc(x[0])+'</b></div><div class="v">'+fmtN(x[1])+' 封</div></div>').join('')+'</div>':empty('暂无数据','','mail'));
  h+='<div class="ax-g2 ax-mt">'+top(mf.top_senders,'活跃发件人')+top(mf.top_rcpts,'活跃收件人')+'</div>';
  h+='<div class="ax-mt"><div class="ax-toolbar">'+searchBox('v.mail.q','按发件人 / 收件人过滤')+selectBox('v.mail.f',[['','全部类型'],['收件','收件'],['发件','发件']])+'</div>'+part('mail')+'</div>';
  return h;
};
PARTS.mail=()=>{
  const v=st.v.mail,q=v.q.trim().toLowerCase();
  const rows=((D('console').mailflow||{}).recent||[]).filter(r=>(!v.f||r.kind===v.f)&&(!q||(String(r.from||'')+' '+(r.to||[]).join(' ')).toLowerCase().includes(q)));
  return '<section class="ax-card flush"><div class="ax-card-h"><h3>最近邮件流</h3></div>'+table(['时间','类型','发件人','收件人',['大小','r']],paged('mail',rows).map(r=>[
    '<span class="ax-num ax-nowrap">'+tShort(r.ts)+'</span>',st_(r.kind,r.kind==='收件'?'':'off'),'<div class="ax-ellip" style="max-width:300px" title="'+esc(r.from)+'">'+esc(r.from||'—')+'</div>',
    '<div class="ax-ellip" style="max-width:280px" title="'+esc((r.to||[]).join(', '))+'">'+esc((r.to||[]).join(', '))+'</div>','<span class="ax-num">'+fmtSize(r.size||0)+'</span>']),empty('没有匹配的邮件记录','','mail'))+'</section>'+pager('mail',rows.length);
};

/* ---- queue ---- */
PAGES.queue=()=>{
  const sys=D('system'),q=sys.queue||{},mf=D('console').mailflow||{},td=mf.today||{},pd=mf.per_day||[];
  let h=head('投递队列','外发队列与投递重试情况。');
  h+=kpis([kpi('当前队列',q.available?fmtN(q.total??q.count??0):'无权读取',{small:!q.available,k:q.available?'':'warn'}),kpi('今日投递成功',fmtN(td.delivered)),kpi('今日投递失败',fmtN(td.failed),{k:td.failed?'bad':''}),kpi('今日 DMARC / TLS 报告',fmtN(td.reports))]);
  if(!q.available)h+='<div class="ax-banner">'+ic('info')+'<div>服务账号没有 x:QueuedMessage 读取权限（'+esc(q.error||'')+'），无法列出队列明细。下面的投递数字来自 Stalwart 日志，是真实值。</div></div>';
  const ser=[{name:'投递成功',color:INK,values:pd.map(x=>x.delivered)},{name:'投递失败',color:RED,values:pd.map(x=>x.failed)}];
  h+='<div class="ax-cols"><div class="ax-stack">'+card('投递趋势',chart(mf.days,ser,{type:'bar',w:640}),{r:legend(ser)})+'</div><div class="ax-stack">'+
    card('投递策略',kv('重试间隔','2/5/10/15/30/60/120/240/480/720/1440 分钟，之后每日')+kv('过期','5 天')+kv('延迟通知','4 小时 / 1 天 / 3 天')+
      kv('今日成功率',mf.success_rate!=null?mf.success_rate+'%':'今日暂无投递')+kv('近 7 天成功率',mf.success_rate_7d!=null?mf.success_rate_7d+'%':'—'))+'</div></div>';
  return h;
};

/* ---- policies ---- */
const KIND={monitor:['邮件监控备份','目标：监控邮箱（发信抄送备份到该邮箱）'],review:['外发审核','外发邮件需管理员审核后才发出，无需填写目标'],
  limit_external:['限制外发','目标：允许外发的域名，逗号分隔'],dlp:['DLP 防泄漏','关键词：敏感词；自动识别卡号 / 身份证 / 密码；动作默认「隔离审核」'],
  flow:['邮件流规则','关键词：第一个作为主题条件；说明：附加的免责声明'],blacklist:['黑名单','目标：地址或域名，逗号分隔'],whitelist:['白名单','目标：地址或域名，逗号分隔'],
  domain_filter:['域过滤器','关键词：需过滤的域名关键词'],retention:['归档保留','目标：保留天数（默认 365）'],rate:['发信频率','目标：每人每天收件人上限']};
const ACTN={'':'默认',block:'拦截',quarantine:'隔离审核',warn:'警告确认',review:'审核',disclaimer:'加免责声明'};
PAGES.policies=()=>{
  const e=E();if(!e)return head('邮件管控','')+entMissing();
  const s=e.settings||{};
  let h=head('邮件管控','监控备份、外发审核、限制外发、DLP、邮件流、黑白名单与域过滤。',btn('IP 登录限制','ip-limit',{ic:'lock'})+btn('新建规则','rule-new',{cls:'primary',ic:'plus'}));
  h+='<div class="ax-banner">'+ic('info')+'<div>策略在 webmail 发信时由服务器校验拦截；第三方客户端（IMAP/SMTP）发信不经过此网关。收信侧垃圾 / 病毒仍由 Stalwart + ClamAV 处理，疑似垃圾进垃圾箱不拒收。</div></div>';
  h+=card('规则',table(['类型','名称','范围',['配置','w'],'状态',['','r']],e.rules.map(r=>['<b>'+esc((KIND[r.kind]||[r.kind])[0])+'</b>',esc(r.name),
    esc({all:'全部用户',user:'指定用户',dept:'指定部门'}[r.scope_type]||r.scope_type)+(r.scope_value?'<div class="sub">'+esc(r.scope_type==='dept'?deptName(+r.scope_value):r.scope_value)+'</div>':''),
    '<code style="font-size:12px;word-break:break-all">'+esc(JSON.stringify(r.config).slice(0,160))+'</code>',r.enabled?st_('启用'):st_('停用','off'),
    btn(r.enabled?'停用':'启用','rule-toggle',{cls:'sm',d:{id:r.id,on:r.enabled?'0':'1'}})+btn('删除','rule-del',{cls:'sm',d:{id:r.id}})]),empty('暂无规则','点击「新建规则」添加','filter')),{cls:'flush'});
  h+='<div class="ax-mt">'+card('发信与密码策略','<div class="ax-form">'+
    fld('每人每天收件人上限','ax-p-rd','number',s.rate_per_day||0,'0 表示不限')+fld('每人每小时收件人上限','ax-p-rh','number',s.rate_per_hour||0,'0 表示不限')+
    fld('定期改密（天）','ax-p-pw','number',s.pw_policy_days||0,'0 表示关闭')+fld('归档保留（天）','ax-p-ret','number',s.retention_days||0,'')+
    '<label class="ax-f full ax-check"><input type="checkbox" id="ax-p-arch"'+(s.archive_enabled==='1'?' checked':'')+'> 开启发信归档副本（用于调查与法律保全）</label></div>'+
    '<div class="ax-actions">'+btn('保存策略','policy-save',{cls:'primary'})+'</div>')+'</div>';
  return h;
};
const fld=(label,id,type,val,hint,ph)=>'<label class="ax-f"><span>'+esc(label)+'</span><input class="ax-in" id="'+id+'" type="'+(type||'text')+'" value="'+esc(val??'')+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+'>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</label>';
const fldTa=(label,id,val,rows,hint)=>'<label class="ax-f full"><span>'+esc(label)+'</span><textarea class="ax-ta" id="'+id+'" rows="'+(rows||3)+'">'+esc(val||'')+'</textarea>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</label>';

/* ---- held ---- */
PAGES.held=()=>{
  const e=E();if(!e)return head('审核与隔离','')+entMissing();
  const pend=e.held.filter(x=>x.status==='pending'),done=e.held.filter(x=>x.status!=='pending'),un=e.alerts.filter(a=>!a.acked);
  let h=head('审核与隔离','外发审核、DLP 拦截与邮件流隔离；批准后由服务器代发。');
  h+=kpis([kpi('待审核',fmtN(pend.length),{k:pend.length?'warn':''}),kpi('已批准',fmtN(e.held.filter(x=>x.status==='approved').length)),kpi('已拒绝',fmtN(e.held.filter(x=>x.status==='rejected').length)),kpi('未读告警',fmtN(un.length),{k:un.length?'bad':''})]);
  h+=card('待审核邮件',table([['邮件','w'],'类型 / 原因','时间',['','r']],pend.map(x=>[
    '<b>'+esc(x.subject||'(无主题)')+'</b><div class="sub">'+esc(x.sender)+' → '+esc((x.rcpts||[]).join(', '))+'</div>',esc(x.kind)+'<div class="sub">'+esc(x.reason||'')+'</div>',
    '<span class="ax-num ax-nowrap">'+tShort(x.created)+'</span>',btn('查看','held-view',{cls:'sm',d:{id:x.id}})+btn('拒绝','held-reject',{cls:'sm',d:{id:x.id}})+btn('批准发送','held-approve',{cls:'sm primary',d:{id:x.id}})]),
    empty('暂无待审核邮件','','archive')),{cls:'flush'});
  h+='<div class="ax-g2 ax-mt">'+card('安全告警',e.alerts.length?'<div class="ax-list">'+e.alerts.slice(0,30).map(a=>'<div class="ax-li">'+(a.acked?ic('check'):'<span class="ax-st bad"><i></i></span>')+'<div class="m"><b>'+esc(a.detail)+'</b><small>'+esc(a.kind)+' · '+tFull(a.ts)+'</small></div>'+(a.acked?'':btn('标记已读','ack',{cls:'sm',d:{id:a.id}}))+'</div>').join('')+'</div>':empty('暂无告警'),
    {r:un.length>1?btn('全部已读','ack-all',{cls:'sm'}):''})+
    card('处理记录',done.length?'<div class="ax-list">'+done.slice(0,20).map(x=>'<div class="ax-li"><div class="m"><b>'+esc(x.subject||'(无主题)')+'</b><small>'+esc(x.sender)+' · '+esc(x.decided_by||'')+'</small></div><div class="v">'+(x.status==='approved'?st_('已批准'):st_('已拒绝','off'))+'<div>'+tShort(x.decided||x.created)+'</div></div></div>').join('')+'</div>':empty('暂无处理记录','','log'))+'</div>';
  return h;
};

/* ---- security ---- */
PAGES.security=()=>{
  const c=D('console'),sec=c.security||{},td=(c.mailflow||{}).today||{},sys=D('system');
  let h=head('安全中心','登录、封禁、垃圾邮件与病毒防护。');
  h+=kpis([kpi('今日登录成功',fmtN(sec.login_ok_today)),kpi('今日登录失败',fmtN(sec.login_bad_today),{k:sec.login_bad_today?'bad':''}),kpi('今日 IP 封禁',fmtN(td.blocked)),kpi('今日垃圾邮件',fmtN(td.spam)),kpi('近 7 天登录失败',fmtN(sec.login_bad_7d))]);
  const train=(sec.spam_train||[]).map(x=>x.verdict+' '+x.n).join(' · ');
  h+='<div class="ax-g2">'+card('防护状态',kvh('ClamAV 病毒扫描',sys.clamav?st_('正常 · 病毒邮件拒收'):st_('异常','bad'))+kv('垃圾策略','疑似垃圾进垃圾箱，不拒收；分类器每小时再训练')+
      kv('用户标记训练样本',train||'暂无')+kv('近 7 天登录','成功 '+fmtN(sec.login_ok_7d)+' · 失败 '+fmtN(sec.login_bad_7d))+kv('今日认证失败事件',fmtN(td.auth_fail))+kv('今日限流事件',fmtN(td.rate_limit)))+
    card('账号安全',kv('启用 Webmail TOTP 的用户',fmtN(sec.totp_users))+kv('Passkey',fmtN(sec.passkeys))+kv('登录设备',fmtN(sec.devices))+kv('已绑安全邮箱',fmtN(sec.recovery_bound)))+'</div>';
  const top=(a,key,t)=>card(t,(a||[]).length?'<div class="ax-list">'+a.map(x=>'<div class="ax-li"><div class="m"><b>'+esc(x[key])+'</b></div><div class="v">'+fmtN(x.n)+' 次</div></div>').join('')+'</div>':empty('近 7 天无失败记录'));
  h+='<div class="ax-g2 ax-mt">'+top(sec.top_fail_ips,'ip','登录失败 IP（近 7 天）')+top(sec.top_fail_emails,'email','登录失败账号（近 7 天）')+'</div>';
  h+='<div class="ax-mt">'+card('最近登录',loginTable((D('logins').rows||[]).slice(0,8)),{cls:'flush',r:link('全部登录日志','go',{tab:'logins'})})+'</div>';
  return h;
};
const loginTable=rows=>table(['账号','结果','IP / 地点',['方式 / 设备','w'],'时间'],rows.map(r=>[
  '<div class="ax-uc">'+ava(r.email,'sm')+'<span class="ax-ellip" style="max-width:220px">'+esc(r.email)+'</span></div>',r.success?st_('成功'):st_('失败','bad'),
  esc(r.ip||'—')+'<div class="sub">'+esc(r.location||'')+'</div>',esc(r.method||'—')+'<div class="sub" title="'+esc(r.ua||'')+'">'+esc(r.ua||'')+'</div>','<span class="ax-num ax-nowrap">'+tShort(r.ts)+'</span>']),empty('暂无登录记录','','lock'));

/* ---- logins ---- */
PAGES.logins=()=>head('登录日志','全部账号的登录成功与失败记录。',btn('导出 CSV','export-logins',{ic:'download'}))+
  '<div class="ax-toolbar">'+searchBox('v.logins.q','按账号、IP、地点、设备过滤')+selectBox('v.logins.f',[['','全部结果'],['1','成功'],['0','失败']])+
  btn('按账号查询服务器','logins-query',{title:'在服务器端按邮箱查询（不受已加载 500 条限制）'})+(st.loginsQ?btn('清除查询：'+st.loginsQ,'logins-clear',{cls:'ghost',ic:'x'}):'')+'</div>'+part('logins');
PARTS.logins=()=>{
  const v=st.v.logins,q=v.q.trim().toLowerCase();
  const rows=(D('logins').rows||[]).filter(r=>(v.f===''||String(r.success?1:0)===v.f)&&(!q||[r.email,r.ip,r.location,r.ua,r.method].join(' ').toLowerCase().includes(q)));
  return '<section class="ax-card flush">'+loginTable(paged('logins',rows))+'</section>'+pager('logins',rows.length)+
    (D('logins').total>(D('logins').rows||[]).length?'<p class="ax-note">服务器共 '+fmtN(D('logins').total)+' 条，已加载最近 '+fmtN((D('logins').rows||[]).length)+' 条。</p>':'');
};

/* ---- audit ---- */
PAGES.audit=()=>head('操作审计','全部管理员操作记录。',btn('导出 CSV','export-audit',{ic:'download'}))+
  '<div class="ax-toolbar">'+searchBox('v.audit.q','按管理员、动作、目标过滤')+btn('服务器全文查询','audit-query')+(st.auditQ?btn('清除查询：'+st.auditQ,'audit-clear',{cls:'ghost',ic:'x'}):'')+'</div>'+part('audit');
PARTS.audit=()=>{
  const q=st.v.audit.q.trim().toLowerCase(),rows=(D('audit').rows||[]).filter(r=>!q||[r.actor,r.action,r.target,r.detail,r.ip].join(' ').toLowerCase().includes(q));
  return '<section class="ax-card flush">'+table(['时间','管理员','动作',['目标','w'],'结果','IP'],paged('audit',rows).map(r=>[
    '<span class="ax-num ax-nowrap">'+tShort(r.ts)+'</span>','<span class="ax-ellip" style="max-width:200px;display:inline-block">'+esc(r.actor)+'</span>','<code style="font-size:12.5px">'+esc(r.action)+'</code>',
    esc(r.target||'—')+(r.detail?'<div class="sub" title="'+esc(r.detail)+'">'+esc(r.detail)+'</div>':''),r.success?st_('成功'):st_('失败','bad'),esc(r.ip||'—')]),
    empty('暂无审计记录','管理员操作会自动记录在这里','log'))+'</section>'+pager('audit',rows.length);
};

/* ---- archive / investigation ---- */
PAGES.archive=()=>{
  const e=E();if(!e)return head('归档与调查','')+entMissing();
  let h=head('归档与调查','eDiscovery 归档搜索与导出、钓鱼调查封禁、邮件追踪与日志查询。');
  h+=kpis([kpi('归档邮件',fmtN(e.archive.count)),kpi('法律保全',fmtN(e.archive.holds)),kpi('近 7 天发信',fmtN(e.send_7d.msgs)),kpi('近 7 天外发收件人',fmtN(e.send_7d.external))]);
  h+=card('调查','<p class="ax-note" style="margin:0 0 12px">跨归档、隔离、邮件流与登录日志搜索。</p><div class="ax-toolbar" style="margin:0"><label class="ax-sb">'+ic('search','sm')+'<input id="ax-inv-q" placeholder="发件人 / 主题 / 关键词 / IP" data-enter="investigate"></label>'+
    btn('开始调查','investigate',{cls:'primary'})+btn('导出归档 JSON','inv-export',{ic:'download'})+'</div><div class="ax-out" id="ax-out-inv">'+(st.out.inv||'')+'</div>');
  h+='<div class="ax-g2 ax-mt">'+card('钓鱼邮件处置','<p class="ax-note" style="margin:0 0 12px">把发件人加入黑名单并删除归档副本。已投递到用户邮箱的原件无凭据不能代删。</p><div class="ax-toolbar" style="margin:0"><input class="ax-in" id="ax-phish" placeholder="钓鱼发件人邮箱" style="flex:1 1 220px">'+btn('封禁并清理','phish',{cls:'danger'})+'</div>')+
    card('邮件追踪 / 日志查询','<div class="ax-toolbar" style="margin:0"><input class="ax-in" id="ax-trace-q" placeholder="发件人 / 收件人 / 邮箱 / IP" style="flex:1 1 220px" data-enter="trace">'+btn('追踪','trace')+btn('查日志','logq')+'</div><div class="ax-out" id="ax-out-trace">'+(st.out.trace||'')+'</div>')+'</div>';
  return h;
};
const outList=(title,arr,fn)=>'<h5>'+esc(title)+' · '+arr.length+'</h5>'+(arr.length?'<div class="ax-list">'+arr.map(fn).join('')+'</div>':'<p class="ax-note" style="margin:0">无</p>');
const outLi=(main,sub,right)=>'<div class="ax-li"><div class="m"><b>'+main+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+(right?'<div class="v">'+right+'</div>':'')+'</div>';

/* ---- system ---- */
PAGES.system=()=>{
  const sys=D('system'),disk=sys.disk||{},mem=sys.memory||{},m=D('dashboard').metrics||[],dp=pctOf(disk.used,disk.total);
  let h=head('服务器','服务、端口、磁盘与内存；每 5 分钟自动采样。',btn('刷新并采样','sys-refresh',{ic:'refresh'}));
  const ld=(sys.load||[]).map(x=>(+x).toFixed(2));
  h+=kpis([kpi('磁盘已用',dp+'%',{k:dp>=90?'bad':dp>=85?'warn':'',s:fmtSize(disk.used||0)+' / '+fmtSize(disk.total||0)}),kpi('磁盘可用',fmtSize(disk.free||0),{small:true}),
    kpi('内存可用',fmtSize(mem.available||0),{small:true,s:'共 '+fmtSize(mem.total||0)}),kpi('负载（1 分钟）',ld[0]||'—',{small:true,s:ld.length>2?'5 / 15 分钟：'+ld[1]+' / '+ld[2]:''}),
    kpi('已运行',sys.uptime?Math.floor(sys.uptime/86400)+' 天':'—',{small:true,s:'更新于 '+tShort(sys.ts)})]);
  const L=m.map(r=>{const d=new Date(r.ts*1000);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+' '+pad2(d.getHours())+':'+pad2(d.getMinutes())});
  const line=(key,name,fmt,color)=>{const vals=m.map(r=>r[key]);return vals.filter(v=>v!=null).length<2?'<div class="ax-chart-empty">采样积累中（至少 2 个点后显示曲线）</div>':chart(L,[{name,color:color||INK,values:vals}],{fit:true,fmt,ticks:5,pl:70,h:220,w:560,xfmt:l=>String(l).slice(5).replace('-','/')})};
  h+='<div class="ax-g2">'+card('磁盘已用',line('disk_used','磁盘已用',v=>fmtSize(v)))+card('内存可用',line('mem_avail','内存可用',v=>fmtSize(v)))+
    card('1 分钟负载',line('load1','负载',v=>(+v).toFixed(2)))+card('队列待投递',line('queue','待投递',v=>fmtN(Math.round(v)),GRAY))+'</div>'+
    '<div class="ax-g2 ax-mt">'+card('服务状态',svcList(sys))+card('端口',Object.keys(sys.ports||{}).length?'<div class="ax-svc">'+Object.entries(sys.ports).map(([p,ok])=>'<div>:'+esc(p)+'</div><div>'+(ok?st_('可连接'):st_('不通','bad'))+'</div><div class="d"></div>').join('')+'</div>':empty('无端口数据'))+'</div>';
  h+='<p class="ax-note">已采样 '+m.length+' 个点。</p>';
  return h;
};

/* ---- storage ---- */
PAGES.storage=()=>{
  const sto=D('console').storage||{},sys=D('system'),disk=sys.disk||{},dp=pctOf(disk.used,disk.total);
  let h=head('存储','邮箱配额、磁盘、云文件与备份。');
  h+=kpis([kpi('邮箱已用',fmtSize(sto.used_total||0),{small:true,s:'总配额 '+fmtSize(sto.quota_total||0)}),kpi('磁盘已用',dp+'%',{k:dp>=85?'warn':'',s:'可用 '+fmtSize(disk.free||0)}),
    kpi('本地邮件元数据',fmtSize(sto.stalwart_data||0),{small:true}),kpi('云文件链接',fmtN((sto.cloud_files||{}).count||0),{s:fmtSize((sto.cloud_files||{}).size||0)}),kpi('有效机密邮件',fmtN(sto.conf_active))]);
  const top=sto.top||[],mx=Math.max(1,...top.map(u=>u.used||0));
  h+='<div class="ax-cols"><div class="ax-stack">'+card('存储占用 Top 10',top.length?top.map(u=>'<div class="ax-hbar"><div class="ax-uc">'+ava(u.email,'sm')+'<span class="ax-ellip">'+esc(u.email)+'</span></div><div class="ax-bar"><i style="width:'+Math.max(1,Math.round((u.used||0)/mx*100))+'%"></i></div><b>'+fmtSize(u.used||0)+' <span class="ax-faint" style="font-weight:400">/ '+size(u.quota)+'</span></b></div>').join(''):empty('暂无数据'))+'</div>'+
    '<div class="ax-stack">'+card('最近邮件备份',((sto.backups||[]).length?'<div class="ax-list">'+sto.backups.map(b=>outLi(esc(b.name),tFull(b.ts),fmtSize(b.size))).join('')+'</div>':empty('未找到备份文件','','archive'))+
      '<p class="ax-note">每日 03:30 备份，备份共占用 '+fmtSize(sto.backups_size||0)+'。邮件正文与附件主存储在 Cloudflare R2（另有第二副本），本地为元数据。</p>',{r:'<span class="ax-chip">每日 03:30</span>'})+'</div></div>';
  return h;
};

/* ---- stats ---- */
PAGES.stats=()=>{
  const dash=D('dashboard'),mf=D('console').mailflow||{},pd=mf.per_day||[],methods=dash.login_methods||{};
  let h=head('数据统计','注册、登录与邮件趋势。',rangeSel());
  h+=kpis([kpi('新注册',fmtN(sum(dash.registrations)),{s:'近 '+st.days+' 天'}),kpi('登录成功',fmtN(sum(dash.logins_ok))),kpi('登录失败',fmtN(sum(dash.logins_bad)),{k:sum(dash.logins_bad)?'bad':''}),kpi('收件',fmtN(sum(pd.map(x=>x.inbound)))),kpi('发件',fmtN(sum(pd.map(x=>x.outbound))))]);
  const reg=[{name:'新注册',color:INK,values:dash.registrations||[]}],lg=[{name:'成功',color:INK,values:dash.logins_ok||[]},{name:'失败',color:RED,values:dash.logins_bad||[]}];
  const ms=[{name:'收件',color:INK,values:pd.map(x=>x.inbound)},{name:'发件',color:GRAY,values:pd.map(x=>x.outbound)},{name:'垃圾',color:AMBER,values:pd.map(x=>x.spam)}];
  h+='<div class="ax-g2">'+card('注册趋势',chart(dash.days,reg,{type:'bar',h:240,w:560}),{r:legend(reg)})+card('登录趋势',chart(dash.days,lg,{type:'bar',h:240,w:560}),{r:legend(lg)})+'</div>';
  h+='<div class="ax-cols ax-mt"><div class="ax-stack">'+card('邮件趋势',chart(mf.days,ms),{r:legend(ms)})+'</div><div class="ax-stack">'+
    card('登录方式（近 '+st.days+' 天）',Object.keys(methods).length?(()=>{const mx=Math.max(1,...Object.values(methods));return Object.entries(methods).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="ax-hbar"><span>'+esc({password:'密码',passkey:'Passkey',google:'Google',totp:'TOTP'}[k]||k)+'</span><div class="ax-bar"><i style="width:'+Math.round(v/mx*100)+'%"></i></div><b>'+fmtN(v)+' 次</b></div>').join('')})():empty('暂无数据'))+'</div></div>';
  return h;
};

/* ---- branding ---- */
PAGES.branding=()=>{
  const e=E();if(!e)return head('品牌与公告','')+entMissing();
  const s=e.settings||{},until=+s.announce_until||0,left=until>Date.now()/1000?Math.ceil((until-Date.now()/1000)/86400):0;
  let h=head('品牌与公告','登录页品牌、企业签名、内部公告与上下文访问控制。');
  h+='<div class="ax-g2">'+card('品牌与登录页','<div class="ax-form">'+fld('品牌名','ax-b-name','text',s.brand_name||'DTROS Mail')+
    '<label class="ax-f"><span>主题色</span><span style="display:flex;gap:10px;align-items:center"><input class="ax-in" id="ax-b-color" type="color" value="'+esc(s.brand_color||'#1a73e8')+'"><code>'+esc(s.brand_color||'#1a73e8')+'</code></span></label>'+
    '<label class="ax-f full"><span>登录页提示</span><input class="ax-in" id="ax-b-notice" value="'+esc(s.login_notice||'')+'" placeholder="显示在登录页的提示"></label></div><div class="ax-actions">'+btn('保存品牌','brand-save',{cls:'primary'})+'</div>')+
    card('上下文访问控制','<div class="ax-form">'+fld('允许的国家 / 地区代码','ax-c-cty','text',s.context_countries||'','逗号分隔，留空不限','CN, HK, US')+fld('允许时段（北京时间）','ax-c-hrs','text',s.context_hours||'','如 8-22，留空不限','8-22')+'</div>'+
    '<p class="ax-note">webmail 登录时校验地点与时段。IP 级限制请用「邮件管控 → IP 登录限制」（全协议生效）。</p><div class="ax-actions">'+btn('保存访问控制','ctx-save',{cls:'primary'})+'</div>')+'</div>';
  h+='<div class="ax-mt">'+card('企业签名与公告','<div class="ax-form">'+fldTa('企业签名','ax-b-sig',s.company_signature,3,'发信时自动附加在邮件末尾')+fldTa('内部公告','ax-b-ann',s.announcement,2,left?'当前公告还会显示 '+left+' 天':'当前没有生效中的公告')+
    fld('公告显示天数','ax-b-days','number',left||7,'0 表示立即下线')+'</div><div class="ax-actions">'+btn('保存签名与公告','announce-save',{cls:'primary'})+'</div>')+'</div>';
  return h;
};

/* ---- settings ---- */
PAGES.settings=()=>{
  const c=D('console'),s=c.settings||{};
  const tg=(key,label,desc)=>'<div class="ax-set"><div><b>'+esc(label)+'</b><small>'+esc(desc)+'</small></div><button class="ax-tg '+(s[key]==='1'?'on':'')+'" data-act="setting" data-k="'+key+'" data-v="'+(s[key]==='1'?'0':'1')+'" role="switch" aria-checked="'+(s[key]==='1')+'" aria-label="'+esc(label)+'"><i></i></button></div>';
  let h=head('常规设置','开关即时生效，并记录到操作审计。');
  h+='<div class="ax-cols"><div class="ax-stack">'+card('功能开关',tg('push_enabled','新邮件推送','关闭后停止服务端触发的 Web Push（测试推送不受影响）')+tg('file_links_enabled','大附件云链接','关闭后用户不能再上传生成云链接，已有链接仍可下载')+
      tg('ai_enabled','AI 摘要 / 帮写','关闭后 AI 接口直接拒绝（未配置密钥时本来就不可用）')+tg('pending_alert','注册审核提醒','有待审核注册时在侧栏标红提醒'))+
    card('默认配额','<div class="ax-set"><div><b>新建邮箱默认配额（GB）</b><small>用户管理新建表单的默认值；注册开通仍为 20 GB</small></div><span style="display:flex;gap:8px"><input class="ax-in" id="ax-s-quota" type="number" min="0.1" step="0.1" style="width:100px" value="'+esc(s.default_quota_gb||20)+'">'+btn('保存','quota-default',{cls:'primary'})+'</span></div>')+'</div>'+
    '<div class="ax-stack">'+card('服务器信息',kv('主机名',c.hostname)+kv('邮件域名',DOMAIN)+kv('证书到期',c.cert_not_after)+kv('当前管理员',S.email)+kv('管理级别',ROLE[level()]||level()||'超级管理员')+
      '<p class="ax-note">垃圾策略（进垃圾箱不拒收）、附件上限 10 GB、DMARC p=reject 等邮件策略在 Stalwart 配置中，不在此处修改，避免误操作。</p>')+'</div></div>';
  return h;
};

/* =====================================================================
   DIALOGS
   ===================================================================== */
function dialog(o){
  return new Promise(res=>{
    const layer=$('#ax-layer');if(!layer)return res(null);
    const el=document.createElement('div');el.className='ax-modal';
    const fields=o.fields||[];
    const f=x=>{const id='ax-d-'+x.name,hint=x.hint?'<small>'+esc(x.hint)+'</small>':'';
      if(x.type==='checkbox')return '<label class="ax-check"><input type="checkbox" name="'+x.name+'"'+(x.value?' checked':'')+'> '+esc(x.label)+'</label>';
      if(x.type==='select')return '<label class="ax-f"><span>'+esc(x.label)+'</span><select class="ax-sel" name="'+x.name+'" id="'+id+'">'+x.options.map(p=>'<option value="'+esc(p[0])+'"'+(String(x.value)===String(p[0])?' selected':'')+'>'+esc(p[1])+'</option>').join('')+'</select>'+hint+'</label>';
      if(x.type==='textarea')return '<label class="ax-f"><span>'+esc(x.label)+'</span><textarea class="ax-ta" name="'+x.name+'" id="'+id+'" rows="'+(x.rows||4)+'" placeholder="'+esc(x.ph||'')+'">'+esc(x.value||'')+'</textarea>'+hint+'</label>';
      return '<label class="ax-f"><span>'+esc(x.label)+'</span><input class="ax-in" name="'+x.name+'" id="'+id+'" type="'+(x.type||'text')+'" value="'+esc(x.value??'')+'" placeholder="'+esc(x.ph||'')+'"'+(x.req?' required':'')+(x.min!=null?' min="'+x.min+'"':'')+(x.step?' step="'+x.step+'"':'')+(x.list?' list="'+x.list+'"':'')+' autocomplete="off">'+hint+'</label>'};
    el.innerHTML='<div class="ax-dlg '+(o.wide?'wide':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(o.title)+'"><div class="ax-dlg-h"><h3>'+esc(o.title)+'</h3><button type="button" class="ax-ib" data-x aria-label="关闭">'+ic('x')+'</button></div>'+
      '<form class="ax-dlg-b" novalidate>'+(o.desc?'<p>'+esc(o.desc)+'</p>':'')+(o.html||'')+fields.map(f).join('')+
      '<div class="ax-dlg-f">'+(o.noCancel?'':'<button type="button" class="ax-btn" data-x>'+esc(o.cancel||'取消')+'</button>')+'<button type="submit" class="ax-btn '+(o.danger?'danger':'primary')+'">'+esc(o.ok||'确定')+'</button></div></form></div>';
    layer.appendChild(el);
    const prev=document.activeElement;
    const close=v=>{el.remove();try{prev&&prev.focus&&prev.focus()}catch(e){}res(v)};
    el._close=()=>close(null);
    el.addEventListener('mousedown',e=>{if(e.target===el)el._down=true});
    el.addEventListener('click',e=>{if((e.target===el&&el._down)||e.target.closest('[data-x]'))close(null);el._down=false});
    if(o.onChange)el.addEventListener('change',e=>o.onChange(el,e));
    el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();
      const out={};for(const x of fields){const i=el.querySelector('[name="'+x.name+'"]');out[x.name]=x.type==='checkbox'?i.checked:String(i.value).trim();
        if(x.req&&!out[x.name]){i.focus();i.style.borderColor='var(--bad)';return}}
      close(out)});
    if(o.onOpen)o.onOpen(el);
    setTimeout(()=>{const t=el.querySelector('input:not([type=checkbox]),select,textarea')||el.querySelector('[type=submit]');t&&t.focus()},20);
  });
}
const confirm2=(title,desc,ok,danger)=>dialog({title,desc,ok:ok||'确定',danger}).then(v=>v!==null);
function secret(title,text){
  dialog({title,html:'<pre class="ax-secret">'+esc(text)+'</pre>',ok:'复制并关闭',cancel:'关闭'}).then(v=>{
    if(v!==null&&navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast('已复制'),()=>toast('复制失败，请手动选择复制'))});
}
const userOpts=()=>users().map(u=>[u.email,u.email]);
function datalist(){return '<datalist id="ax-dl-users">'+users().map(u=>'<option value="'+esc(u.email)+'">').join('')+'</datalist>'}

/* =====================================================================
   ACTIONS
   ===================================================================== */
const ro=()=>level()==='auditor';
const A={
  go:d=>{go(d.tab)},
  close:()=>closeAdmin(),
  'nav-open':()=>{root.classList.add('nav')},'nav-close':()=>{root.classList.remove('nav')},
  refresh:async()=>{toast('正在刷新…',1500);await load();render();toast('数据已刷新')},
  me:()=>togglePop('me'),bell:()=>togglePop('bell'),
  ev:d=>{st.v.ev.f=d.f;renderMain()},
  page:d=>{st.v[d.key].p=+d.p;refresh();scrollTopOf('#ax-part')},
  detail:d=>openDetail(d.u),'drawer-close':()=>{},
  'sel-clear':()=>{st.sel.clear();refresh()},
  bulk:async d=>{
    if(!st.sel.size)return toast('请先勾选用户');
    const n=st.sel.size,list=[...st.sel];
    if(d.k==='quota'){const v=await dialog({title:'批量设置配额',desc:'将为已选的 '+n+' 个账号设置相同配额。',fields:[{name:'q',label:'配额（GB）',type:'number',value:20,min:0.1,step:0.1,req:true}],ok:'设置'});
      if(!v)return;const r=await act({action:'bulk_set_quota',quota_gb:+v.q,usernames:list},'批量设置配额完成');if(r&&r.ok)st.sel.clear();refresh();return}
    const dis=d.k==='disable';if(!await confirm2(dis?'批量停用':'批量启用',(dis?'停用后这些账号将无法登录和收发邮件。':'')+'确定'+(dis?'停用':'启用')+'已选的 '+n+' 个账号？',dis?'停用':'启用',dis))return;
    const r=await act({action:'bulk_set_disabled',disabled:dis,usernames:list});if(r&&r.ok)st.sel.clear();refresh();
  },
  'user-new':async()=>{
    const def=(D('console').settings||{}).default_quota_gb||20;
    const v=await dialog({title:'新建邮箱',ok:'创建',fields:[{name:'username',label:'用户名',ph:'name',hint:'不含 @'+DOMAIN+'，小写字母、数字、点和连字符',req:true},
      {name:'password',label:'初始密码',ph:'留空则自动生成',hint:'自动生成的密码只显示一次'},{name:'quota',label:'配额（GB）',type:'number',value:def,min:0.1,step:0.1},{name:'rec',label:'安全邮箱（可选）',type:'email',ph:'用于找回密码'}]});
    if(v)act({action:'create_user',username:v.username.replace(/@.*$/,'').toLowerCase(),password:v.password,quota_gb:+v.quota||+def,recovery_email:v.rec},'邮箱已创建');
  },
  quota:async d=>{const u=users().find(x=>x.username===d.u);if(!u)return;
    const v=await dialog({title:'修改配额',desc:u.email+' 当前已用 '+fmtSize(u.used||0)+'。',fields:[{name:'q',label:'新配额（GB）',type:'number',value:u.quota?(u.quota/1073741824).toFixed(1):'20',min:0.1,step:0.1,req:true}],ok:'保存'});
    if(v)act({action:'set_quota',username:u.username,quota_gb:+v.q},'配额已更新')},
  reset:async d=>{if(await confirm2('重置密码','将为 '+d.u+'@'+DOMAIN+' 生成新密码，旧密码立即失效。新密码只显示一次。','重置密码',true))act({action:'reset_password',username:d.u},'密码已重置')},
  toggle:async d=>{const on=d.on==='1',em=d.u+'@'+DOMAIN;
    if(await confirm2(on?'停用账号':'启用账号',on?'停用后 '+em+' 将无法登录和收发邮件，数据会保留。':'恢复 '+em+' 的登录与收发。',on?'停用':'启用',on))act({action:'set_disabled',username:d.u,disabled:on},on?'账号已停用':'账号已启用')},
  approve:d=>act({action:'decide',id:+d.id,decision:'approve'},'已批准开通'),
  reject:async d=>{if(await confirm2('拒绝申请','拒绝后申请人需要重新提交。','拒绝',true))act({action:'decide',id:+d.id,decision:'reject'},'已拒绝')},
  'inv-gen':async()=>{const v=await dialog({title:'生成邀请码',ok:'生成',fields:[{name:'n',label:'数量',type:'number',value:1,min:1,hint:'一次最多 100 个'},{name:'r',label:'长期码（可重复使用）',type:'checkbox'}]});
    if(v)act({action:'invite_generate',count:Math.max(1,Math.min(100,+v.n||1)),reusable:v.r},'邀请码已生成')},
  'inv-revoke':async d=>{if(await confirm2('作废邀请码','作废后 #'+d.id+' 将无法再用于注册。','作废',true))act({action:'invite_revoke',id:+d.id},'已作废')},
  'inv-enable':d=>act({action:'invite_enable',id:+d.id},'已重新启用'),
  'logins-query':async()=>{const v=await dialog({title:'按账号查询登录记录',html:datalist(),fields:[{name:'q',label:'邮箱（支持部分匹配）',value:st.loginsQ||st.v.logins.q,list:'ax-dl-users',req:true}],ok:'查询'});
    if(!v)return;st.loginsQ=v.q;st.v.logins.p=1;await load(['logins']);renderMain()},
  'logins-clear':async()=>{st.loginsQ='';await load(['logins']);renderMain()},
  'audit-query':async()=>{const v=await dialog({title:'服务器全文查询',fields:[{name:'q',label:'关键词',value:st.auditQ||st.v.audit.q,hint:'匹配管理员、动作、目标、详情',req:true}],ok:'查询'});
    if(!v)return;st.auditQ=v.q.toLowerCase();st.v.audit.p=1;await load(['audit']);renderMain()},
  'audit-clear':async()=>{st.auditQ='';await load(['audit']);renderMain()},
  setting:async d=>{const r=await act({action:'set_setting',key:d.k,value:d.v},'设置已保存');if(r&&r.settings&&st.d.console){st.d.console.settings=r.settings;renderMain()}},
  'quota-default':async()=>{const r=await act({action:'set_setting',key:'default_quota_gb',value:fv('ax-s-quota')},'默认配额已保存');if(r&&r.settings&&st.d.console){st.d.console.settings=r.settings;renderMain()}},
  'sys-refresh':async()=>{await load(['system','dashboard']);render();toast('状态已刷新')},
  /* exports */
  'export-users':()=>csv('dtros-users',[['邮箱','别名','描述','创建时间','已用字节','配额字节','安全邮箱','状态'],...userRows().map(u=>[u.email,(u.aliases||[]).join(' '),u.description,u.created_at,u.used,u.quota??'',u.recovery_email,u.disabled?'已停用':'正常'])]),
  'export-pending':()=>csv('dtros-pending',[['申请邮箱','IP','地点','安全邮箱','申请时间'],...(D('overview').pending||[]).map(a=>[a.username+'@'+DOMAIN,a.ip,a.ip_country,a.recovery_email,tFull(a.created_at)])]),
  'export-invites':()=>csv('dtros-invites',[['编号','状态','使用者','使用次数','创建时间'],...(D('overview').invites||[]).map(i=>[i.id,INV[invState(i)][0],i.used_by,i.use_count,tFull(i.created_at)])]),
  'export-logins':()=>csv('dtros-logins',[['账号','结果','IP','地点','方式','设备','时间'],...(D('logins').rows||[]).map(r=>[r.email,r.success?'成功':'失败',r.ip,r.location,r.method,r.ua,tFull(r.ts)])]),
  'export-audit':()=>csv('dtros-audit',[['时间','管理员','动作','目标','结果','详情','IP'],...(D('audit').rows||[]).map(r=>[tFull(r.ts),r.actor,r.action,r.target,r.success?'成功':'失败',r.detail,r.ip])]),
  /* enterprise */
  'dept-new':async()=>{const v=await dialog({title:'新建部门',fields:[{name:'n',label:'部门名称',ph:'如 销售部',req:true}],ok:'创建'});if(v)entAct({action:'dept_create',name:v.n},'部门已创建')},
  'dept-del':async d=>{if(await confirm2('删除部门','删除「'+d.n+'」后，其成员将变为未分配。','删除',true))entAct({action:'dept_delete',id:+d.id},'部门已删除')},
  'meta-edit':async d=>{const e=E();if(!e)return;const m=e.meta.find(x=>x.email===d.e)||{};
    const v=await dialog({title:'成员归属',html:datalist(),fields:[{name:'email',label:'成员邮箱',value:d.e||'',list:'ax-dl-users',req:true,ph:'name@'+DOMAIN},
      {name:'dept',label:'部门',type:'select',value:m.dept_id||'',options:[['','未分配'],...e.depts.map(x=>[x.id,x.name])]},{name:'title',label:'职位',value:m.title||'',ph:'如 销售经理'}],ok:'保存'});
    if(v){await entAct({action:'user_meta',email:v.email.toLowerCase(),dept_id:v.dept?+v.dept:null,title:v.title},'归属已保存');renderDrawer()}},
  'role-new':async()=>{const e=E();if(!e)return;
    const v=await dialog({title:'添加分级管理员',html:datalist(),fields:[{name:'email',label:'管理员邮箱',list:'ax-dl-users',req:true,ph:'name@'+DOMAIN},
      {name:'role',label:'角色',type:'select',value:'dept_admin',options:Object.entries(ROLE)},{name:'scope',label:'管辖部门（部门管理员）',type:'select',options:[['','—'],...e.depts.map(x=>[x.id,x.name])]}],ok:'设置'});
    if(v){if(v.role==='dept_admin'&&!v.scope)return toast('部门管理员需要选择管辖部门',5000);entAct({action:'role_set',email:v.email.toLowerCase(),role:v.role,scope:v.scope},'角色已设置')}},
  'role-del':async d=>{if(await confirm2('撤销管理员','撤销 '+d.e+' 的管理权限？','撤销',true))entAct({action:'role_set',email:d.e,role:''},'已撤销')},
  'shared-new':async()=>{const v=await dialog({title:'新建共享邮箱 / 群组',desc:'来信保留在共享邮箱，并抄送给全部成员。',fields:[{name:'u',label:'共享邮箱名',ph:'support',hint:'不含 @'+DOMAIN,req:true},{name:'m',label:'成员',type:'textarea',rows:3,ph:'a@'+DOMAIN+', b@'+DOMAIN,hint:'逗号或换行分隔',req:true}],ok:'创建'});
    if(v)entAct({action:'shared_create',username:v.u,members:splitList(v.m)},'共享邮箱已创建')},
  'shared-edit':async d=>{const m=((E()||{}).meta||[]).find(x=>x.email===d.e)||{};
    const v=await dialog({title:'修改成员 · '+d.e,fields:[{name:'m',label:'成员',type:'textarea',rows:4,value:(m.members||[]).join(', '),hint:'逗号或换行分隔',req:true}],ok:'保存'});
    if(v)entAct({action:'shared_members',email:d.e,members:splitList(v.m)},'成员已更新')},
  import:async()=>{const v=await dialog({title:'批量导入成员',wide:true,desc:'每行一个：用户名,密码,配额GB,部门,职位,安全邮箱\n密码留空会自动生成；部门需与已有部门名称一致。',
      fields:[{name:'csv',label:'CSV 内容',type:'textarea',rows:8,ph:'zhangsan,,20,销售部,销售,zhangsan@gmail.com',req:true}],ok:'导入'});
    if(!v)return;const r=await entAct({action:'bulk_import',csv:v.csv},'导入完成');
    if(r){const res=r.results||[],pw=res.filter(x=>x.ok&&x.password);
      dialog({title:'导入结果 · 成功 '+(r.done??res.filter(x=>x.ok).length)+' / '+(r.total??res.length),wide:true,noCancel:true,ok:pw.length?'复制密码并关闭':'关闭',
        html:'<div class="ax-list">'+res.map(x=>outLi(esc(x.username),x.ok?(x.password?'初始密码 <code>'+esc(x.password)+'</code>':'已创建'):esc(x.error||'失败'),x.ok?st_('成功'):st_('失败','bad'))).join('')+'</div>'}).then(o=>{
        if(o&&pw.length&&navigator.clipboard)navigator.clipboard.writeText(pw.map(x=>x.username+'@'+DOMAIN+'\t'+x.password).join('\n')).then(()=>toast('已复制'))});
      await load(['overview']);render()}},
  offboard:async()=>{const v=await dialog({title:'离职交接',desc:'停用该账号，并在指定天数内把来信转发给接续人（保留原件）。',html:datalist(),fields:[{name:'e',label:'离职邮箱',list:'ax-dl-users',req:true},{name:'to',label:'接续邮箱',list:'ax-dl-users',req:true},{name:'days',label:'转发天数',type:'number',value:90,min:1}],ok:'执行交接',danger:true});
    if(v){await entAct({action:'offboard',email:v.e.toLowerCase(),to:v.to.toLowerCase(),days:+v.days||90},'离职交接完成');await load(['overview']);render()}},
  'rule-new':async()=>{const e=E();if(!e)return;
    const v=await dialog({title:'新建规则',wide:true,html:'<p id="ax-kind-hint" class="ax-note" style="margin:0">'+esc(KIND.monitor[1])+'</p>',
      onChange:(el,ev)=>{if(ev.target.name==='kind'){el.querySelector('#ax-kind-hint').textContent=KIND[ev.target.value][1]}},
      fields:[{name:'kind',label:'类型',type:'select',value:'monitor',options:Object.entries(KIND).map(([k,x])=>[k,x[0]])},{name:'name',label:'名称',ph:'留空使用类型名'},
        {name:'st',label:'适用范围',type:'select',value:'all',options:[['all','全部用户'],['user','指定用户'],['dept','指定部门']]},{name:'sv',label:'范围值',ph:'用户邮箱或部门 ID',hint:e.depts.length?'部门 ID：'+e.depts.map(x=>x.name+'='+x.id).join('，'):''},
        {name:'target',label:'目标 / 值'},{name:'kw',label:'关键词',ph:'逗号分隔'},{name:'action',label:'动作',type:'select',value:'',options:Object.entries(ACTN)},{name:'note',label:'免责声明 / 说明'}],ok:'创建规则'});
    if(!v)return;const kind=v.kind,t=v.target,kws=splitList(v.kw),cfg={};
    if(kind==='monitor')cfg.target=t;if(kind==='review')cfg.external_only=true;if(kind==='limit_external')cfg.allowed_domains=splitList(t);
    if(kind==='dlp'){cfg.patterns=['card','idcard','password'];cfg.keywords=kws;cfg.action=v.action||'quarantine'}
    if(kind==='flow'){cfg.action=v.action||'disclaimer';cfg.disclaimer=v.note;cfg.cond_subject=kws[0]||'';cfg.cond_external=true}
    if(kind==='blacklist'||kind==='whitelist')cfg.values=splitList(t);if(kind==='domain_filter')cfg.keywords=kws;
    if(kind==='retention')cfg.days=+t||365;if(kind==='rate')cfg.rate_per_day=+t||0;
    if(kind==='monitor'&&!t)return toast('监控备份需要填写目标邮箱',5000);
    entAct({action:'rule_save',kind,name:v.name||KIND[kind][0],scope_type:v.st,scope_value:v.sv,config:cfg},'规则已创建')},
  'rule-toggle':d=>entAct({action:'rule_toggle',id:+d.id,enabled:d.on==='1'},'规则状态已更新'),
  'rule-del':async d=>{if(await confirm2('删除规则','删除后无法恢复。','删除',true))entAct({action:'rule_delete',id:+d.id},'规则已删除')},
  'policy-save':()=>entAct({action:'settings_save',settings:{rate_per_day:fv('ax-p-rd'),rate_per_hour:fv('ax-p-rh'),pw_policy_days:fv('ax-p-pw'),retention_days:fv('ax-p-ret'),archive_enabled:fv('ax-p-arch')?'1':'0'}},'策略已保存'),
  'ip-limit':async d=>{const v=await dialog({title:'IP 登录限制',desc:'写入 Stalwart 凭据 allowedIps，对所有协议生效。请填写服务器看到的出口 IP，填错会把该账号锁在外面；留空则清除限制。',
      fields:[{name:'u',label:'用户名',value:d.u||'',ph:'name',req:true},{name:'ips',label:'允许的 IP / CIDR',ph:'1.2.3.4, 5.6.7.0/24',hint:'逗号分隔，留空清除'}],ok:'保存',danger:true});
    if(v)entAct({action:'ip_limit',username:v.u,ips:splitList(v.ips)},'IP 限制已保存',false)},
  'alias-add':async d=>{const v=await dialog({title:'添加别名',desc:'发往别名的邮件会投递到 '+d.u+'@'+DOMAIN+'。',fields:[{name:'a',label:'别名',ph:'sales@'+DOMAIN,req:true}],ok:'添加'});
    if(!v)return;const a=v.a.includes('@')?v.a:v.a+'@'+DOMAIN;const r=await entAct({action:'alias_admin',add:true,username:d.u,alias:a},'别名已添加',false);if(r){await load(['overview']);render()}},
  'alias-del':async d=>{if(!await confirm2('移除别名','移除 '+d.a+'？发往该地址的邮件将不再投递。','移除',true))return;
    const r=await entAct({action:'alias_admin',add:false,username:d.u,alias:d.a},'别名已移除',false);if(r){await load(['overview']);render()}},
  'held-view':async d=>{const r=await entAct({action:'held_view',id:+d.id},'',false);
    if(r)dialog({title:r.subject||'(无主题)',wide:true,noCancel:true,ok:'关闭',html:'<p class="ax-note" style="margin:0">'+esc(r.sender)+' → '+esc((r.rcpts||[]).join(', '))+(r.reason?' · '+esc(r.reason):'')+'</p><div class="ax-pre">'+esc(r.text||'')+'</div>'})},
  'held-approve':async d=>{if(await confirm2('批准发送','服务器将以发件人身份代发这封邮件。','批准发送'))entAct({action:'held_decide',id:+d.id,decision:'approve'},'已批准发送')},
  'held-reject':async d=>{if(await confirm2('拒绝发送','这封邮件将不会被发出。','拒绝',true))entAct({action:'held_decide',id:+d.id,decision:'reject'},'已拒绝')},
  ack:d=>entAct({action:'ack_alert',id:+d.id},'已标记为已读'),
  'ack-all':async()=>{const un=((E()||{}).alerts||[]).filter(a=>!a.acked);for(const a of un){try{await extra('/extra/admin/ent/action',{method:'POST',body:{action:'ack_alert',id:a.id}})}catch(e){}}
    toast('已全部标记为已读');await load(['ent']);render()},
  investigate:async()=>{const q=fv('ax-inv-q').trim();if(!q)return toast('请输入发件人、主题、关键词或 IP');
    const r=await entAct({action:'investigate',q},'',false);if(!r)return;
    st.out.inv='<p class="ax-note" style="margin:0">'+esc(r.note||'')+'</p>'+
      outList('归档命中',r.archive||[],x=>outLi(esc(x.subject||'(无主题)'),esc(x.sender)+' → '+esc((x.rcpts||[]).join(', '))+' · '+tShort(x.ts),btn(x.hold?'解除保全':'法律保全','hold',{cls:'sm',d:{id:x.id,on:x.hold?'0':'1'}})))+
      outList('隔离 / 审核命中',r.held||[],x=>outLi(esc(x.subject||'(无主题)'),esc(x.kind)+' · '+esc(x.sender),esc(x.status)))+
      outList('邮件流命中',r.flow||[],x=>outLi(esc(x.from)+' → '+esc((x.to||[]).join(', ')),esc(x.kind),tShort(x.ts)))+
      outList('登录命中',(r.logins||[]).slice(0,30),x=>outLi(esc(x.email),esc(x.ip||''),(x.success?'成功':'失败')+' · '+tShort(x.ts)));
    const el=$('#ax-out-inv');if(el)el.innerHTML=st.out.inv},
  hold:async d=>{const r=await entAct({action:'archive_hold',id:+d.id,hold:d.on==='1'},'保全状态已更新');if(r)A.investigate()},
  'inv-export':async()=>{const q=fv('ax-inv-q').trim();
    try{const r=await fetch('/extra/admin/ent/export?q='+encodeURIComponent(q),{headers:C.ah?C.ah({}):{}});if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||('导出失败 '+r.status))}
      const b=await r.blob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='dtros-ediscovery.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);toast('归档已导出')}
    catch(e){toast(e.message,6000)}},
  phish:async()=>{const s=fv('ax-phish').trim().toLowerCase();if(!s)return toast('请输入钓鱼发件人邮箱');
    if(!await confirm2('封禁并清理','把 '+s+' 加入黑名单，并删除其归档副本与待审核邮件。','封禁并清理',true))return;
    const r=await entAct({action:'delete_phish',sender:s},'已封禁');if(r)dialog({title:'处置完成',noCancel:true,ok:'知道了',desc:'已删除归档 '+(r.archive_deleted||0)+' 封、待审核 '+(r.held_deleted||0)+' 封。\n'+(r.note||'')})},
  trace:async()=>{const r=await entAct({action:'trace',q:fv('ax-trace-q').trim()},'',false);if(r)traceOut(r)},
  logq:async()=>{const r=await entAct({action:'log_query',q:fv('ax-trace-q').trim(),kind:'all'},'',false);if(r)traceOut(r)},
  'brand-save':()=>entAct({action:'settings_save',settings:{brand_name:fv('ax-b-name'),brand_color:fv('ax-b-color'),login_notice:fv('ax-b-notice')}},'品牌已保存'),
  'announce-save':()=>{const days=Math.max(0,+fv('ax-b-days')||0);
    entAct({action:'settings_save',settings:{company_signature:fv('ax-b-sig'),announcement:fv('ax-b-ann'),announce_until:String(days?Math.floor(Date.now()/1000)+days*86400:0)}},'签名与公告已保存')},
  'ctx-save':()=>entAct({action:'settings_save',settings:{context_countries:fv('ax-c-cty'),context_hours:fv('ax-c-hrs')}},'访问控制已保存'),
};
function traceOut(r){
  st.out.trace=(r.flow?outList('邮件流',r.flow,x=>outLi(esc(x.from)+' → '+esc((x.to||[]).join(', ')),esc(x.kind)+' · '+fmtSize(x.size||0),tShort(x.ts))):'')+
    (r.sends?outList('webmail 发信',r.sends,x=>outLi(esc(x.email),'收件人 '+x.rcpts_n+'（外发 '+x.external+'）',tShort(x.ts))):'')+
    (r.logins?outList('登录日志',r.logins.slice(0,30),x=>outLi(esc(x.email),esc(x.ip||''),(x.success?'成功':'失败')+' · '+tShort(x.ts))):'')+
    (r.audit?outList('审计日志',r.audit.slice(0,30),x=>outLi(esc(x.actor)+' · '+esc(x.action),esc(x.target||''),tShort(x.ts))):'')+
    (r.mail?outList('邮件日志',(r.mail||[]).slice(0,30),x=>outLi(esc(x.from||'')+' → '+esc((x.to||[]).join?x.to.join(', '):x.to||''),esc(x.kind||''),tShort(x.ts))):'');
  const el=$('#ax-out-trace');if(el)el.innerHTML=st.out.trace||'<p class="ax-note">无结果</p>';
}
const WRITE=new Set(['user-new','quota','reset','toggle','bulk','approve','reject','inv-gen','inv-revoke','inv-enable','setting','quota-default','dept-new','dept-del','meta-edit','role-new','role-del','shared-new','shared-edit','import','offboard','rule-new','rule-toggle','rule-del','policy-save','ip-limit','alias-add','alias-del','held-approve','held-reject','hold','phish','brand-save','announce-save','ctx-save']);

/* =====================================================================
   RENDER / EVENTS
   ===================================================================== */
let root=null;
function go(tab){
  if(!TABS[tab])return;st.tab=tab;try{sessionStorage.setItem('ax-tab',tab)}catch(e){}
  root.classList.remove('nav');closePop();render();const m=$('#ax-main');if(m)m.scrollTop=0;
}
function render(){renderNav();renderMain();renderDrawer()}
function renderMain(){
  const main=$('#ax-main');if(!main)return;
  const keep=main.scrollTop;CH.clear();
  let h='<div class="ax-wrap">';
  const errs=Object.entries(st.err);
  if(errs.length)h+='<div class="ax-banner bad">'+ic('alert')+'<div>部分数据加载失败：'+errs.map(([k,v])=>esc(k)+'（'+esc(v)+'）').join('；')+' <button class="ax-link" data-act="refresh">重试</button></div></div>';
  if(ro())h+='<div class="ax-banner">'+ic('eye')+'<div>你是审计管理员，只能查看，修改操作会被服务器拒绝。</div></div>';
  if(!st.loaded)h+='<div class="ax-sk" style="height:40px;width:220px;margin-bottom:14px"></div><div class="ax-sk" style="height:18px;width:420px;margin-bottom:34px"></div><div class="ax-sk" style="height:90px;margin-bottom:28px"></div><div class="ax-sk" style="height:320px"></div>';
  else if(!st.d.overview&&st.err.overview)h+=empty('无法打开管理后台',st.err.overview,'lock');
  else{try{h+=PAGES[st.tab]()}catch(e){console.error(e);h+='<div class="ax-banner bad">'+ic('alert')+'<div>页面渲染出错：'+esc(e.message)+'</div></div>'}}
  main.innerHTML=h+'</div>';
  main.scrollTop=keep;fitCharts();
}
function refresh(){const p=$('#ax-part');if(p&&PARTS[st.tab]){p.innerHTML=PARTS[st.tab]();fitCharts()}else renderMain()}
function scrollTopOf(sel){const el=$(sel),m=$('#ax-main');if(el&&m&&el.getBoundingClientRect().top<m.getBoundingClientRect().top)el.scrollIntoView({block:'start'})}
function closePop(){const p=$('#ax-pop');if(p){p.hidden=true;p.dataset.k=''}}
function togglePop(k){
  const p=$('#ax-pop');if(!p)return;if(!p.hidden&&p.dataset.k===k)return closePop();
  if(k==='me')p.innerHTML='<div class="h">'+esc(S.email||'')+'<br>'+esc(ROLE[level()]||'管理员')+'</div><button data-act="refresh">'+ic('refresh')+'<span>刷新全部数据</span></button><button data-act="go" data-tab="settings">'+ic('settings')+'<span>常规设置</span></button><hr><button data-act="close">'+ic('back')+'<span>返回邮箱</span></button>';
  else{const t=todo(),items=[];if(t.pending)items.push(['userplus','待审批注册 '+t.pending+' 个','pending']);if(t.held)items.push(['archive','待审核外发邮件 '+t.held+' 封','held']);if(t.alerts)items.push(['alert','未确认告警 '+t.alerts+' 条','held']);
    p.innerHTML='<div class="h">待处理</div>'+(items.length?items.map(i=>'<button data-act="go" data-tab="'+i[2]+'">'+ic(i[0])+'<span>'+esc(i[1])+'</span>'+ic('arrowr','sm')+'</button>').join(''):'<div class="ax-empty" style="padding:18px">'+ic('check')+'<b>没有待处理事项</b></div>')}
  p.dataset.k=k;p.hidden=false;
}
function searchResults(q){
  const box=$('#ax-sres');if(!box)return;q=q.trim().toLowerCase();
  if(!q){box.hidden=true;box.innerHTML='';return}
  const feats=[];NAV.forEach(g=>g[1].forEach(t=>{if((t[1]+' '+g[0]+' '+t[0]).toLowerCase().includes(q))feats.push(t)}));
  const us=users().filter(u=>(u.email+' '+(u.aliases||[]).join(' ')+' '+(u.description||'')).toLowerCase().includes(q)).slice(0,8);
  const lg=(D('logins').rows||[]).filter(r=>String(r.ip||'').includes(q)).slice(0,3);
  box.innerHTML=(feats.length?'<div class="l">功能</div>'+feats.map(t=>'<button data-act="go" data-tab="'+t[0]+'">'+ic(t[2])+'<span>'+esc(t[1])+'</span><small>'+esc(TABS[t[0]].group)+'</small></button>').join(''):'')+
    (us.length?'<div class="l">邮箱账号</div>'+us.map(u=>'<button data-act="sres-user" data-u="'+esc(u.username)+'">'+ava(u.email,'sm')+'<span>'+esc(u.email)+'</span><small>'+(u.disabled?'已停用':'正常')+'</small></button>').join(''):'')+
    (lg.length?'<div class="l">登录日志</div>'+lg.map(r=>'<button data-act="sres-ip" data-q="'+esc(r.ip)+'">'+ic('lock')+'<span>'+esc(r.ip)+' · '+esc(r.email)+'</span><small>'+tShort(r.ts)+'</small></button>').join(''):'')+
    (!feats.length&&!us.length&&!lg.length?'<div class="none">没有匹配的功能、账号或日志</div>':'');
  box.hidden=false;
}
A['sres-user']=d=>{const q=$('#ax-q');if(q){q.value='';searchResults('')}st.v.users.q=d.u;st.v.users.p=1;go('users');openDetail(d.u)};
A['sres-ip']=d=>{const q=$('#ax-q');if(q){q.value='';searchResults('')}st.v.logins.q=d.q;st.v.logins.p=1;go('logins')};

function bindRoot(){
  root.addEventListener('click',async e=>{
    const t=e.target.closest('[data-act]');
    if(!e.target.closest('#ax-pop')&&!e.target.closest('[data-act="me"],[data-act="bell"]'))closePop();
    if(!e.target.closest('.ax-search')){const b=$('#ax-sres');if(b)b.hidden=true}
    if(!t||!root.contains(t))return;
    const name=t.dataset.act,fn=A[name];if(!fn)return;
    if(name==='drawer-close'){if(e.target!==t&&!e.target.closest('.ax-ib'))return;if(t.classList.contains('ax-ovl')&&e.target!==t)return;st.detail=null;renderDrawer();return}
    e.preventDefault();
    if(WRITE.has(name)&&ro()){toast('审计管理员为只读角色',4000);return}
    if(t.tagName==='BUTTON'){if(t.dataset.busy)return;t.dataset.busy='1'}
    try{await fn(t.dataset,t,e)}catch(err){console.error(err);toast(err.message||'操作失败',5000)}
    finally{if(t.isConnected)delete t.dataset.busy}
  });
  root.addEventListener('keydown',e=>{
    const t=e.target;
    if(e.key==='Enter'&&t.dataset&&t.dataset.enter){e.preventDefault();A[t.dataset.enter]()}
    if(e.key==='Enter'&&t.classList&&t.classList.contains('ax-click')&&t.dataset.act){e.preventDefault();t.click()}
    if(t.id==='ax-q'){const b=$('#ax-sres');const items=b?[...b.querySelectorAll('button')]:[];let i=items.findIndex(x=>x.classList.contains('on'));
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!items.length)return;items.forEach(x=>x.classList.remove('on'));i=e.key==='ArrowDown'?(i+1)%items.length:(i<=0?items.length-1:i-1);items[i].classList.add('on');items[i].scrollIntoView({block:'nearest'})}
      if(e.key==='Enter'){e.preventDefault();(items[i]||items[0])&&(items[i]||items[0]).click()}
      if(e.key==='Escape'){t.value='';searchResults('');t.blur();e.stopPropagation()}}
  });
  root.addEventListener('input',e=>{
    const t=e.target;
    if(t.id==='ax-q')return searchResults(t.value);
    if(t.dataset.bind&&t.dataset.live!==undefined&&t.tagName==='INPUT'){set(t.dataset.bind,t.value);const k=t.dataset.bind.split('.')[1];if(st.v[k])st.v[k].p=1;refresh()}
  });
  root.addEventListener('focusin',e=>{if(e.target.id==='ax-q'&&e.target.value)searchResults(e.target.value)});
  root.addEventListener('change',async e=>{
    const t=e.target;
    if(t.dataset.sel!==undefined){t.checked?st.sel.add(t.dataset.sel):st.sel.delete(t.dataset.sel);refresh();return}
    if(t.dataset.bind&&t.tagName==='SELECT'){set(t.dataset.bind,t.value);const k=t.dataset.bind.split('.')[1];if(st.v[k])st.v[k].p=1;t.dataset.live!==undefined?refresh():renderMain();return}
    const ac=t.dataset.actChange;
    if(ac==='days'){st.days=+t.value;await load(['dashboard','console']);renderMain()}
    if(ac==='per'){st.per=+t.value;Object.values(st.v).forEach(v=>{if('p' in v)v.p=1});refresh()}
    if(ac==='sel-page'){const page=paged('users',userRows()).filter(u=>!u.protected);page.forEach(u=>t.checked?st.sel.add(u.username):st.sel.delete(u.username));refresh()}
  });
  /* chart tooltips */
  root.addEventListener('mousemove',e=>{
    const r=e.target.closest&&e.target.closest('.hv');const chartEl=e.target.closest&&e.target.closest('.ax-chart');
    $$('.ax-chart .tip').forEach(tp=>{if(!chartEl||tp.parentNode!==chartEl)tp.hidden=true});
    if(!r||!chartEl)return;const tip=chartEl.querySelector('.tip');const [l,...rest]=r.dataset.tip.split('|');
    tip.textContent='';const b=document.createElement('b');b.textContent=l;tip.appendChild(b);rest.forEach(x=>{tip.appendChild(document.createElement('br'));tip.appendChild(document.createTextNode(x))});const box=chartEl.getBoundingClientRect(),sc=box.width/(+chartEl.dataset.w);
    tip.style.left=Math.max(60,Math.min(box.width-60,(+r.dataset.x)*sc))+'px';tip.style.top=(e.clientY-box.top)+'px';tip.hidden=false;
  });
  root.addEventListener('mouseleave',()=>$$('.ax-chart .tip').forEach(tp=>tp.hidden=true),true);
}
function onKey(e){
  if(!root||root.hidden)return;
  if(e.key==='Escape'){
    const layer=$('#ax-layer');if(layer&&layer.lastElementChild){layer.lastElementChild._close();e.preventDefault();return}
    if(st.detail){st.detail=null;renderDrawer();e.preventDefault();return}
    const p=$('#ax-pop');if(p&&!p.hidden){closePop();return}
    if(root.classList.contains('nav')){root.classList.remove('nav');return}
  }
  if(e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')&&!$('#ax-layer').children.length){e.preventDefault();const q=$('#ax-q');q&&q.focus()}
}
function cssReady(){
  if(document.getElementById('ax-css'))return Promise.resolve();
  return new Promise(res=>{const l=document.createElement('link');l.id='ax-css';l.rel='stylesheet';l.href='chunk-admin.'+VER+'.css';
    l.onload=res;l.onerror=()=>{toast('后台样式加载失败，请刷新重试',6000);res()};document.head.appendChild(l);setTimeout(res,4000)});
}
async function mount(){
  if(root)return;
  await cssReady();
  root=document.createElement('div');root.className='ax';root.id='ax-root';root.hidden=true;
  root.innerHTML='<aside class="ax-side" aria-label="管理导航"><div class="ax-brand">'+LOGO+'<b>DTROS Mail</b><span class="ax-tag">Admin</span></div>'+
    '<nav class="ax-nav" id="ax-nav"></nav><div class="ax-side-f"><button data-act="close">'+ic('back')+'<span>返回邮箱</span></button></div></aside>'+
    '<div class="ax-scrim" data-act="nav-close"></div>'+
    '<div class="ax-col"><header class="ax-top">'+
      '<button class="ax-ib ax-only-m" data-act="nav-open" aria-label="打开导航">'+ic('menu')+'</button>'+
      '<div class="ax-search"><label>'+ic('search')+'<input id="ax-q" type="search" placeholder="搜索账号、功能、登录 IP…" autocomplete="off" aria-label="搜索"><kbd>/</kbd></label><div class="ax-sres" id="ax-sres" hidden></div></div>'+
      '<div class="ax-top-r"><button class="ax-ib" data-act="refresh" title="刷新数据" aria-label="刷新数据">'+ic('refresh')+'</button>'+
      '<button class="ax-ib" data-act="bell" title="待处理" aria-label="待处理">'+ic('bell')+'<i class="dot" id="ax-bell-dot" hidden></i></button>'+
      '<button class="ax-me" data-act="me" aria-label="账户菜单">'+ava(S.email,'dark')+'<b>'+esc(String(S.email||'').split('@')[0])+'</b>'+ic('chevd','sm')+'</button></div>'+
      '<div class="ax-pop" id="ax-pop" hidden></div></header>'+
    '<main class="ax-main" id="ax-main"></main></div>'+
    '<div id="ax-drawer"></div><div id="ax-layer"></div>';
  document.body.appendChild(root);
  bindRoot();document.addEventListener('keydown',onKey);
  let rz=0;window.addEventListener('resize',()=>{cancelAnimationFrame(rz);rz=requestAnimationFrame(()=>{if(!root.hidden)fitCharts()})});
}
async function openAdmin(){
  const old=document.getElementById('admin-modal');if(old)old.classList.remove('on');
  await mount();
  root.hidden=false;document.documentElement.classList.add('ax-open');
  render();
  if(!st.loaded){await load();st.loaded=true;render()}
  else{load().then(render)}
}
function closeAdmin(){
  if(!root)return;root.hidden=true;root.classList.remove('nav');document.documentElement.classList.remove('ax-open');
  const layer=$('#ax-layer');if(layer)layer.innerHTML='';st.detail=null;renderDrawer();closePop();
}
Object.assign(C.__real,{openAdmin,closeAdmin,renderAdmin:render});
})();
