(()=>{
'use strict';
const C=window.__dtrosCtx;
const {$,$$,S,emptyState,esc,extra,fmtSize,ic,toast}=C;
/* ===== webmail admin (requires server authorization) ===== */
const ADM={data:null,system:null,logins:[],loginTotal:0,dash:null,audit:[],auditTotal:0,detail:null,detailUser:null,
 tab:'overview',q:'',loginQ:'',loginFilter:'',auditQ:'',userFilter:'',userSort:'email',invFilter:'',pendingQ:'',
 days:14,sel:new Set(),page:{users:1,logins:1,audit:1,invites:1,pending:1},per:10};
function isAdminEmail(){return S.session?.dtrosAdmin === true}
function admFmtTs(ts){return ts?new Date(ts*1000).toLocaleString('zh-CN',{hour12:false}):''}
function admBadge(t,k){return '<span class="adm-badge '+(k||'')+'">'+esc(t)+'</span>'}
async function openAdmin(){
  if(!isAdminEmail()){toast('仅管理员可访问',4000);return}
  $('#admin-modal').classList.add('on');
  $('#admin-body').innerHTML='<div class="empty">加载管理数据…</div>';
  try{
    const [data,sys,logs,dash,aud]=await Promise.all([extra('/extra/admin/overview'),extra('/extra/admin/system'),
      extra('/extra/admin/logins?limit=500'),extra('/extra/admin/dashboard?days='+ADM.days),extra('/extra/admin/audit?limit=500')]);
    ADM.data=data;ADM.system=sys;ADM.logins=logs.rows||[];ADM.loginTotal=logs.total||ADM.logins.length;
    ADM.dash=dash;ADM.audit=aud.rows||[];ADM.auditTotal=aud.total||ADM.audit.length;renderAdmin();
  }catch(e){$('#admin-body').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}
}
async function admReload(){
  try{const [data,dash,aud]=await Promise.all([extra('/extra/admin/overview'),extra('/extra/admin/dashboard?days='+ADM.days),extra('/extra/admin/audit?limit=500')]);
    ADM.data=data;ADM.dash=dash;ADM.audit=aud.rows||[];ADM.auditTotal=aud.total||ADM.audit.length;renderAdmin()}
  catch(e){toast(e.message,5000)}
}
async function admAction(body,okMsg){
  try{const r=await extra('/extra/admin/action',{method:'POST',body});
    if(r.password)showAdmSecret('新密码（只显示一次，请立即保存）',r.email+'\n'+r.password);
    if(r.codes&&r.codes.length)showAdmSecret('邀请码（只显示一次）',r.codes.join('\n'));
    toast(okMsg||r.message||'已完成',4000);await admReload();return r;
  }catch(e){toast(e.message,6000);return null}
}
function showAdmSecret(title,text){
  const el=$('#adm-secret');if(!el)return;
  el.hidden=false;el.innerHTML='<b>'+esc(title)+'</b><pre>'+esc(text)+'</pre><button class="mini-btn" id="adm-secret-copy">复制</button> <button class="mini-btn" id="adm-secret-hide">关闭</button>';
  $('#adm-secret-copy').onclick=()=>{navigator.clipboard?.writeText(text);toast('已复制')};
  $('#adm-secret-hide').onclick=()=>{el.hidden=true;el.innerHTML=''};
  el.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function admTabs(){
  const tabs=[['overview','概览'],['users','用户'],['pending','待审批'+(ADM.data?.stats?.pending?' ('+ADM.data.stats.pending+')':'')],
   ['invites','邀请码'],['logins','登录历史'],['audit','审计日志'],['system','系统状态']];
  return '<div class="adm-tabs">'+tabs.map(t=>'<button data-adm-tab="'+t[0]+'" class="'+(ADM.tab===t[0]?'on':'')+'">'+esc(t[1])+'</button>').join('')+
   '<button id="adm-refresh-all" title="刷新全部数据">↻ 刷新</button></div><div id="adm-secret" class="adm-secret" hidden></div>';
}
function admStat(v,l,k){return '<div class="adm-stat '+(k||'')+'"><b>'+esc(v)+'</b><span>'+esc(l)+'</span></div>'}
function admCsv(name,rows){
  const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download=name+'-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('已导出 CSV');
}
function admPage(key,total){
  const pages=Math.max(1,Math.ceil(total/ADM.per));if(ADM.page[key]>pages)ADM.page[key]=pages;
  const cur=ADM.page[key];
  return '<div class="adm-pager"><span>共 '+total+' 条 · 第 '+cur+'/'+pages+' 页</span>'+
   '<button class="mini-btn" data-adm-page="'+key+':'+(cur-1)+'" '+(cur<=1?'disabled':'')+'>上一页</button>'+
   '<button class="mini-btn" data-adm-page="'+key+':'+(cur+1)+'" '+(cur>=pages?'disabled':'')+'>下一页</button>'+
   '<select data-adm-per><option '+(ADM.per===10?'selected':'')+'>10</option><option '+(ADM.per===20?'selected':'')+'>20</option><option '+(ADM.per===50?'selected':'')+'>50</option></select><span>条/页</span></div>';
}
function admSlice(key,rows){const p=ADM.page[key]||1;return rows.slice((p-1)*ADM.per,p*ADM.per)}
function admBars(labels,series){
  const max=Math.max(1,...series.flatMap(s=>s.values)),W=640,H=170,pad=28,bw=(W-pad*2)/Math.max(1,labels.length);
  let g='';
  for(let i=0;i<=4;i++){const y=12+(H-42)*i/4;g+='<line x1="'+pad+'" y1="'+y+'" x2="'+(W-pad)+'" y2="'+y+'" class="adm-gridline"/><text x="2" y="'+(y+4)+'" class="adm-axis">'+Math.round(max*(4-i)/4)+'</text>'}
  labels.forEach((l,i)=>{series.forEach((s,j)=>{const v=s.values[i]||0,h=(H-42)*v/max,x=pad+i*bw+3+j*(bw-6)/series.length,w=Math.max(2,(bw-6)/series.length-1);
    g+='<rect x="'+x+'" y="'+(H-30-h)+'" width="'+w+'" height="'+h+'" rx="2" fill="'+s.color+'"><title>'+esc(l)+' '+esc(s.name)+' '+v+'</title></rect>'});
    if(labels.length<=14||i%Math.ceil(labels.length/10)===0)g+='<text x="'+(pad+i*bw+bw/2)+'" y="'+(H-12)+'" text-anchor="middle" class="adm-axis">'+esc(l.slice(5))+'</text>'});
  return '<div class="adm-chart"><div class="adm-legend">'+series.map(s=>'<span><i style="background:'+s.color+'"></i>'+esc(s.name)+'</span>').join('')+'</div>'+
   '<svg viewBox="0 0 '+W+' '+H+'" role="img">'+g+'</svg></div>';
}
function admLine(rows,key,label,color,fmt){
  const vals=rows.map(r=>r[key]).filter(v=>v!=null);
  if(vals.length<2)return '<p class="hint">'+esc(label)+'：采样积累中（打开系统状态或概览会自动采样，至少 2 个点后显示曲线）</p>';
  const W=640,H=140,pad=34,min=Math.min(...vals),max=Math.max(...vals),span=(max-min)||1;
  const pts=rows.filter(r=>r[key]!=null).map((r,i,a)=>[pad+(W-pad*2)*i/(a.length-1),14+(H-44)*(1-(r[key]-min)/span)]);
  return '<div class="adm-chart"><div class="adm-legend"><span><i style="background:'+color+'"></i>'+esc(label)+' · 当前 '+esc(fmt(vals[vals.length-1]))+' · 范围 '+esc(fmt(min))+'–'+esc(fmt(max))+'</span></div>'+
   '<svg viewBox="0 0 '+W+' '+H+'"><polyline fill="none" stroke="'+color+'" stroke-width="2.5" points="'+pts.map(p=>p.join(',')).join(' ')+'"/>'+
   pts.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.5" fill="'+color+'"/>').join('')+'</svg></div>';
}
function admUserRows(){
  const q=ADM.q.toLowerCase();
  let users=(ADM.data.users||[]).filter(u=>{
    if(q&&!JSON.stringify(u).toLowerCase().includes(q))return false;
    if(ADM.userFilter==='disabled'&&!u.disabled)return false;
    if(ADM.userFilter==='active'&&u.disabled)return false;
    if(ADM.userFilter==='protected'&&!u.protected)return false;
    if(ADM.userFilter==='recovery'&&!u.recovery_bound)return false;
    if(ADM.userFilter==='no-recovery'&&u.recovery_bound)return false;
    return true});
  const by={email:(a,b)=>a.email.localeCompare(b.email),used:(a,b)=>(b.used||0)-(a.used||0),
    quota:(a,b)=>(b.quota||0)-(a.quota||0),created:(a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')),
    pct:(a,b)=>((b.used||0)/(b.quota||1))-((a.used||0)/(a.quota||1))};
  return users.sort(by[ADM.userSort]||by.email);
}
function renderAdmin(){
  const d=ADM.data;if(!d)return;const st=d.stats||{};
  let h=admTabs();
  if(ADM.tab==='overview'){
    const sys=ADM.system||{},dash=ADM.dash||{};
    h+='<div class="adm-toolbar"><b>数据概览</b><span class="adm-spacer"></span><label>趋势范围 <select id="adm-days">'+
      [7,14,30].map(n=>'<option value="'+n+'" '+(ADM.days===n?'selected':'')+'>近 '+n+' 天</option>').join('')+'</select></label></div>';
    h+='<div class="adm-stats">'+admStat(st.users,'邮箱账号')+admStat(st.pending,'待审批',st.pending?'warn':'')+
      admStat(st.disabled,'已停用')+admStat(st.invites_unused,'未用邀请码')+admStat(st.invites_reusable,'长期邀请码')+
      admStat(st.recovery_bound,'已绑安全邮箱')+admStat(fmtSize(st.used_total||0),'已用存储')+admStat(fmtSize(st.quota_total||0),'总配额')+'</div>';
    h+='<div class="adm-charts"><section class="adm-card"><h3>注册趋势</h3>'+admBars(dash.days||[],[{name:'新注册',color:'#1a73e8',values:dash.registrations||[]}])+'</section>'+
      '<section class="adm-card"><h3>登录趋势</h3>'+admBars(dash.days||[],[{name:'成功',color:'#34a853',values:dash.logins_ok||[]},{name:'失败',color:'#d93025',values:dash.logins_bad||[]}])+'</section></div>';
    const top=dash.storage_top||[],maxUsed=Math.max(1,...top.map(u=>u.used||0));
    h+='<section class="adm-card"><h3>存储占用 Top 10</h3>'+(top.length?top.map(u=>'<div class="adm-hbar"><span>'+esc(u.email)+'</span><div class="adm-bar"><i style="width:'+Math.round((u.used||0)/maxUsed*100)+'%"></i></div><b>'+fmtSize(u.used||0)+'</b></div>').join(''):'<p class="hint">暂无数据</p>')+'</section>';
    h+='<h3>服务状态</h3><div class="adm-sys">'+
      admBadge('Stalwart '+(sys.stalwart?'正常':'异常'),sys.stalwart?'ok':'bad')+
      admBadge('ClamAV '+(sys.clamav?'正常':'异常'),sys.clamav?'ok':'bad')+
      admBadge('注册服务 '+(sys.register?'正常':'异常'),sys.register?'ok':'bad')+
      admBadge('Google 桥接 '+(sys.google_bridge?'正常':'异常'),sys.google_bridge?'ok':'bad')+
      admBadge('邮件队列 '+(sys.queue?.available?('待投递 '+(sys.queue.total??sys.queue.count??0)):'无权读取'),sys.queue?.available?'ok':'warn')+'</div>';
    if(sys.queue&&!sys.queue.available)h+='<p class="hint">队列：服务账号无 x:QueuedMessage 读取权限（'+esc(sys.queue.error||'')+'），投递重试策略仍在服务器生效。</p>';
    h+='<h3>最近登录</h3>'+admLoginTable(ADM.logins.slice(0,8));
  }
  if(ADM.tab==='users'){
    h+='<div class="adm-form"><h3>新建邮箱</h3><div class="adm-grid">'+
      '<label>用户名<input id="adm-new-user" placeholder="name（不含 @'+esc(S.email.split('@')[1])+'）"></label>'+
      '<label>密码（留空自动生成）<input id="adm-new-pass" type="text" autocomplete="off"></label>'+
      '<label>配额 GB<input id="adm-new-quota" type="number" value="20" min="0.1" step="0.1"></label>'+
      '<label>安全邮箱（可选）<input id="adm-new-rec" type="email"></label></div>'+
      '<button class="send" id="adm-create">创建邮箱</button></div>';
    const users=admUserRows(),pageRows=admSlice('users',users);
    h+='<div class="adm-toolbar"><input id="adm-user-q" placeholder="搜索用户 / 别名 / 描述" value="'+esc(ADM.q)+'">'+
      '<select id="adm-user-filter">'+[['','全部状态'],['active','正常'],['disabled','已停用'],['protected','系统账号'],['recovery','已绑安全邮箱'],['no-recovery','未绑安全邮箱']]
        .map(o=>'<option value="'+o[0]+'" '+(ADM.userFilter===o[0]?'selected':'')+'>'+o[1]+'</option>').join('')+'</select>'+
      '<select id="adm-user-sort">'+[['email','按邮箱'],['used','按已用存储'],['pct','按使用率'],['quota','按配额'],['created','按创建时间']]
        .map(o=>'<option value="'+o[0]+'" '+(ADM.userSort===o[0]?'selected':'')+'>'+o[1]+'</option>').join('')+'</select>'+
      '<button class="mini-btn" id="adm-export-users">导出 CSV</button></div>';
    h+='<div class="adm-bulk"><label><input type="checkbox" id="adm-sel-page"> 全选本页</label><span>已选 '+ADM.sel.size+' 个</span>'+
      '<button class="mini-btn" id="adm-bulk-disable">批量停用</button><button class="mini-btn" id="adm-bulk-enable">批量启用</button>'+
      '<button class="mini-btn" id="adm-bulk-quota">批量设配额</button><button class="mini-btn" id="adm-sel-clear">清空选择</button></div>';
    h+='<div class="adm-tablewrap"><table class="adm-table"><thead><tr><th></th><th>邮箱</th><th>存储</th><th>安全邮箱</th><th>状态</th><th>操作</th></tr></thead><tbody>'+
      pageRows.map(u=>{const pct=u.quota?Math.min(100,Math.round((u.used||0)/u.quota*100)):0;
        return '<tr><td><input type="checkbox" data-adm-sel="'+esc(u.username)+'" '+(ADM.sel.has(u.username)?'checked':'')+' '+(u.protected?'disabled title="系统账号不可批量操作"':'')+'></td>'+
        '<td><button class="adm-link" data-adm-detail="'+esc(u.username)+'"><b>'+esc(u.email)+'</b></button>'+(u.aliases?.length?'<div class="hint">别名：'+esc(u.aliases.join(', '))+'</div>':'')+
        '<div class="hint">'+esc(u.description||'')+' · '+esc((u.created_at||'').slice(0,10))+'</div></td>'+
        '<td>'+fmtSize(u.used||0)+' / '+fmtSize(u.quota||0)+' ('+pct+'%)<div class="adm-bar"><i style="width:'+pct+'%"></i></div></td>'+
        '<td>'+(u.recovery_bound?esc(u.recovery_email):'<span class="hint">未绑定</span>')+'</td>'+
        '<td>'+(u.disabled?admBadge('已停用','bad'):admBadge('正常','ok'))+(u.protected?' '+admBadge('系统','warn'):'')+'</td>'+
        '<td class="adm-ops"><button class="mini-btn" data-adm-detail="'+esc(u.username)+'">详情</button>'+
        '<button class="mini-btn" data-adm-quota="'+esc(u.username)+'" data-gb="'+((u.quota||0)/1073741824)+'">配额</button>'+
        (u.protected?'':'<button class="mini-btn" data-adm-reset="'+esc(u.username)+'">重置密码</button>'+
        '<button class="mini-btn" data-adm-disable="'+esc(u.username)+'" data-on="'+(u.disabled?'0':'1')+'">'+(u.disabled?'启用':'停用')+'</button>')+
        '</td></tr>'}).join('')+'</tbody></table></div>'+admPage('users',users.length);
  }
  if(ADM.tab==='pending'){
    const q=ADM.pendingQ.toLowerCase();
    const rows=(d.pending||[]).filter(a=>!q||JSON.stringify(a).toLowerCase().includes(q));
    h+='<div class="adm-toolbar"><input id="adm-pending-q" placeholder="搜索申请邮箱 / IP / 地点" value="'+esc(ADM.pendingQ)+'">'+
      '<button class="mini-btn" id="adm-export-pending">导出 CSV</button></div>';
    h+=rows.length?'<div class="adm-tablewrap"><table class="adm-table"><thead><tr><th>申请邮箱</th><th>IP / 地点</th><th>时间</th><th>操作</th></tr></thead><tbody>'+
      admSlice('pending',rows).map(a=>'<tr><td><b>'+esc(a.username)+'@'+esc(S.email.split('@')[1])+'</b>'+(a.recovery_email?'<div class="hint">安全邮箱 '+esc(a.recovery_email)+'</div>':'')+'</td>'+
      '<td>'+esc(a.ip||'')+'<div class="hint">'+esc(a.ip_country||'')+'</div></td><td>'+admFmtTs(a.created_at)+'</td>'+
      '<td class="adm-ops"><button class="mini-btn" data-adm-approve="'+a.id+'">批准开通</button><button class="mini-btn" data-adm-reject="'+a.id+'">拒绝</button></td></tr>').join('')+
      '</tbody></table></div>'+admPage('pending',rows.length):emptyState('check','暂无待审批申请','');
  }
  if(ADM.tab==='invites'){
    h+='<div class="adm-form"><h3>生成邀请码</h3><div class="adm-grid"><label>数量<input id="adm-inv-count" type="number" value="1" min="1" max="100"></label>'+
      '<label><span><input type="checkbox" id="adm-inv-reusable"> 长期码（可重复使用）</span></label></div>'+
      '<button class="send" id="adm-inv-gen">生成</button></div>';
    const stateOf=i=>i.revoked_at?'revoked':i.reusable?'reusable':i.used_at?'used':'unused';
    const rows=(d.invites||[]).filter(i=>!ADM.invFilter||stateOf(i)===ADM.invFilter);
    h+='<div class="adm-toolbar"><select id="adm-inv-filter">'+[['','全部状态'],['unused','未使用'],['used','已使用'],['reusable','长期码'],['revoked','已作废']]
      .map(o=>'<option value="'+o[0]+'" '+(ADM.invFilter===o[0]?'selected':'')+'>'+o[1]+'</option>').join('')+'</select>'+
      '<button class="mini-btn" id="adm-export-invites">导出 CSV</button></div>';
    h+='<div class="adm-tablewrap"><table class="adm-table"><thead><tr><th>ID</th><th>状态</th><th>使用</th><th>创建时间</th><th>操作</th></tr></thead><tbody>'+
      admSlice('invites',rows).map(i=>{const state=i.revoked_at?admBadge('已作废','bad'):i.reusable?admBadge('长期码','ok'):i.used_at?admBadge('已使用',''):admBadge('未使用','ok');
        return '<tr><td>#'+i.id+'</td><td>'+state+'</td><td>'+esc(i.used_by||'')+(i.use_count?' · '+i.use_count+' 次':'')+'</td><td>'+admFmtTs(i.created_at)+'</td>'+
        '<td class="adm-ops">'+(!i.revoked_at&&(i.reusable||!i.used_at)?'<button class="mini-btn" data-adm-inv-revoke="'+i.id+'">作废</button>':'')+
        (i.revoked_at&&i.reusable?'<button class="mini-btn" data-adm-inv-enable="'+i.id+'">启用</button>':'')+'</td></tr>'}).join('')+
      '</tbody></table></div>'+admPage('invites',rows.length);
    if((d.uses||[]).length)h+='<h3>最近注册</h3>'+d.uses.slice(0,10).map(u=>'<div class="hint">'+admFmtTs(u.used_at)+' · '+esc(u.used_by)+' · '+esc(u.ip||'')+' '+esc(u.ip_country||'')+'</div>').join('');
  }
  if(ADM.tab==='logins'){
    const rows=ADM.logins.filter(r=>!ADM.loginFilter||String(r.success)===ADM.loginFilter);
    h+='<div class="adm-toolbar"><input id="adm-login-q" placeholder="按邮箱搜索登录历史" value="'+esc(ADM.loginQ)+'">'+
      '<select id="adm-login-filter">'+[['','全部结果'],['1','成功'],['0','失败']].map(o=>'<option value="'+o[0]+'" '+(ADM.loginFilter===o[0]?'selected':'')+'>'+o[1]+'</option>').join('')+'</select>'+
      '<button class="send" id="adm-login-search">查询</button><button class="mini-btn" id="adm-export-logins">导出 CSV</button></div>'+
      admLoginTable(admSlice('logins',rows))+admPage('logins',rows.length);
  }
  if(ADM.tab==='audit'){
    h+='<div class="adm-toolbar"><input id="adm-audit-q" placeholder="搜索管理员 / 动作 / 目标" value="'+esc(ADM.auditQ)+'">'+
      '<button class="send" id="adm-audit-search">查询</button><button class="mini-btn" id="adm-export-audit">导出 CSV</button></div>';
    h+=ADM.audit.length?'<div class="adm-tablewrap"><table class="adm-table"><thead><tr><th>时间</th><th>管理员</th><th>动作</th><th>目标</th><th>结果</th><th>IP</th></tr></thead><tbody>'+
      admSlice('audit',ADM.audit).map(r=>'<tr><td>'+admFmtTs(r.ts)+'</td><td>'+esc(r.actor)+'</td><td>'+esc(r.action)+'</td><td>'+esc(r.target)+
      (r.detail?'<div class="hint">'+esc(r.detail)+'</div>':'')+'</td><td>'+(r.success?admBadge('成功','ok'):admBadge('失败','bad'))+'</td><td>'+esc(r.ip||'')+'</td></tr>').join('')+
      '</tbody></table></div>'+admPage('audit',ADM.audit.length):emptyState('clock','暂无审计记录','从本版起，管理员操作会自动记录在这里');
  }
  if(ADM.tab==='system'){
    const sys=ADM.system||{},disk=sys.disk||{},mem=sys.memory||{},samples=(ADM.dash||{}).metrics||[];
    const pct=disk.total?Math.round(disk.used/disk.total*100):0;
    h+='<div class="adm-stats">'+admStat(sys.stalwart?'正常':'异常','Stalwart 邮件',sys.stalwart?'':'warn')+
      admStat(sys.clamav?'正常':'异常','ClamAV 病毒扫描',sys.clamav?'':'warn')+
      admStat(fmtSize(disk.free||0),'磁盘可用')+admStat(pct+'%','磁盘已用',pct>85?'warn':'')+
      admStat(fmtSize(mem.available||0),'内存可用')+admStat(sys.uptime?Math.floor(sys.uptime/86400)+' 天':'—','服务器运行')+'</div>';
    h+='<div class="adm-charts"><section class="adm-card"><h3>磁盘已用趋势</h3>'+admLine(samples,'disk_used','磁盘已用','#1a73e8',v=>fmtSize(v))+'</section>'+
      '<section class="adm-card"><h3>内存可用趋势</h3>'+admLine(samples,'mem_avail','内存可用','#34a853',v=>fmtSize(v))+'</section>'+
      '<section class="adm-card"><h3>系统负载趋势</h3>'+admLine(samples,'load1','1 分钟负载','#f9ab00',v=>(+v).toFixed(2))+'</section>'+
      '<section class="adm-card"><h3>邮件队列趋势</h3>'+admLine(samples,'queue','待投递','#9334e6',v=>v+' 封')+'</section></div>';
    h+='<h3>端口</h3><div class="adm-sys">'+Object.entries(sys.ports||{}).map(([p,ok])=>admBadge(p+' '+(ok?'通':'不通'),ok?'ok':'bad')).join('')+'</div>';
    h+='<h3>邮件队列</h3><p class="hint">'+(sys.queue?.available?('待投递 '+(sys.queue.total??sys.queue.count??0)+' 封'):'服务账号无队列读取权限：'+esc(sys.queue?.error||''))+'</p>';
    h+='<p class="hint">磁盘 '+fmtSize(disk.used||0)+' / '+fmtSize(disk.total||0)+' · 负载 '+(sys.load||[]).map(x=>x.toFixed(2)).join(' / ')+' · 更新 '+admFmtTs(sys.ts)+' · 已采样 '+samples.length+' 个点</p>';
    h+='<button class="send" id="adm-sys-refresh">刷新状态并采样</button>';
  }
  if(ADM.detailUser)h+=admDrawer();
  $('#admin-body').innerHTML=h;
  bindAdmin();
}
function admDrawer(){
  const u=ADM.detailUser,x=ADM.detail||{},pct=u.quota?Math.min(100,Math.round((u.used||0)/u.quota*100)):0;
  return '<div class="adm-drawer-wrap" id="adm-drawer-wrap"><aside class="adm-drawer" role="dialog" aria-label="用户详情">'+
   '<div class="adm-drawer-head"><div><b>'+esc(u.email)+'</b><div class="hint">'+esc(u.description||'')+'</div></div>'+
   '<button class="icon-btn" id="adm-drawer-close" aria-label="关闭详情">'+ic('x')+'</button></div>'+
   '<div class="adm-detail-grid">'+
   admStat(fmtSize(u.used||0)+' / '+fmtSize(u.quota||0),'存储 ('+pct+'%)')+admStat(u.disabled?'已停用':'正常','账号状态',u.disabled?'warn':'')+
   admStat(u.recovery_bound?u.recovery_email:'未绑定','安全邮箱')+admStat((u.created_at||'').slice(0,10)||'—','创建时间')+
   admStat(x.totp?'已开启':'未开启','Webmail TOTP')+admStat((x.passkeys||[]).length,'Passkey')+
   admStat((x.devices||[]).filter(v=>!v.revoked).length,'登录设备')+admStat((x.files?.count||0)+' 个 · '+fmtSize(x.files?.size||0),'云链接文件')+'</div>'+
   '<p class="hint">别名：'+esc((u.aliases||[]).join(', ')||'无')+' · 角色：'+esc(u.role||'User')+' · 凭据类型：'+esc((u.credential_types||[]).join(', ')||'—')+'</p>'+
   '<div class="adm-ops"><button class="mini-btn" data-adm-quota="'+esc(u.username)+'" data-gb="'+((u.quota||0)/1073741824)+'">改配额</button>'+
   (u.protected?'': '<button class="mini-btn" data-adm-reset="'+esc(u.username)+'">重置密码</button>'+
   '<button class="mini-btn" data-adm-disable="'+esc(u.username)+'" data-on="'+(u.disabled?'0':'1')+'">'+(u.disabled?'启用':'停用')+'</button>')+'</div>'+
   '<h3>最近登录</h3>'+admLoginTable((x.logins||[]).slice(0,10))+
   '<h3>设备</h3>'+((x.devices||[]).length?(x.devices.map(v=>'<div class="hint">'+(v.revoked?'已撤销 · ':'')+esc(v.ip||'')+' · 最近 '+admFmtTs(v.last_seen)+'<br>'+esc(v.ua||'')+'</div>').join('')):'<p class="hint">暂无设备记录</p>')+
   '</aside></div>';
}
async function admOpenDetail(username){
  const u=(ADM.data.users||[]).find(v=>v.username===username);if(!u)return;
  ADM.detailUser=u;ADM.detail=null;renderAdmin();
  try{ADM.detail=await extra('/extra/admin/user?email='+encodeURIComponent(u.email));renderAdmin()}
  catch(e){toast(e.message,5000)}
}
function bindAdmin(){
  $$('#admin-body [data-adm-tab]').forEach(b=>b.onclick=()=>{ADM.tab=b.dataset.admTab;renderAdmin()});
  const ra=$('#adm-refresh-all');if(ra)ra.onclick=openAdmin;
  const days=$('#adm-days');if(days)days.onchange=async e=>{ADM.days=+e.target.value;try{ADM.dash=await extra('/extra/admin/dashboard?days='+ADM.days);renderAdmin()}catch(err){toast(err.message,5000)}};
  $$('#admin-body [data-adm-page]').forEach(b=>b.onclick=()=>{const [k,p]=b.dataset.admPage.split(':');ADM.page[k]=Math.max(1,+p);renderAdmin()});
  $$('#admin-body [data-adm-per]').forEach(s=>s.onchange=e=>{ADM.per=+e.target.value;Object.keys(ADM.page).forEach(k=>ADM.page[k]=1);renderAdmin()});
  const keepFocus=(id,fn)=>{const el=$(id);if(el)el.oninput=e=>{fn(e.target.value);const pos=e.target.selectionStart;renderAdmin();const n=$(id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}}};
  keepFocus('#adm-user-q',v=>{ADM.q=v;ADM.page.users=1});
  keepFocus('#adm-pending-q',v=>{ADM.pendingQ=v;ADM.page.pending=1});
  const uf=$('#adm-user-filter');if(uf)uf.onchange=e=>{ADM.userFilter=e.target.value;ADM.page.users=1;renderAdmin()};
  const us=$('#adm-user-sort');if(us)us.onchange=e=>{ADM.userSort=e.target.value;renderAdmin()};
  const inf=$('#adm-inv-filter');if(inf)inf.onchange=e=>{ADM.invFilter=e.target.value;ADM.page.invites=1;renderAdmin()};
  const lf=$('#adm-login-filter');if(lf)lf.onchange=e=>{ADM.loginFilter=e.target.value;ADM.page.logins=1;renderAdmin()};
  $$('#admin-body [data-adm-sel]').forEach(c=>c.onchange=()=>{c.checked?ADM.sel.add(c.dataset.admSel):ADM.sel.delete(c.dataset.admSel);renderAdmin()});
  const sp=$('#adm-sel-page');if(sp)sp.onchange=e=>{admSlice('users',admUserRows()).forEach(u=>{if(!u.protected)e.target.checked?ADM.sel.add(u.username):ADM.sel.delete(u.username)});renderAdmin()};
  const sc=$('#adm-sel-clear');if(sc)sc.onclick=()=>{ADM.sel.clear();renderAdmin()};
  const bulk=async(body,msg)=>{if(!ADM.sel.size){toast('先勾选用户');return}
    if(!confirm(msg+' '+ADM.sel.size+' 个用户？'))return;
    const r=await admAction({...body,usernames:[...ADM.sel]},msg+'完成');if(r&&r.done)ADM.sel.clear();renderAdmin()};
  const bd=$('#adm-bulk-disable');if(bd)bd.onclick=()=>bulk({action:'bulk_set_disabled',disabled:true},'批量停用');
  const be=$('#adm-bulk-enable');if(be)be.onclick=()=>bulk({action:'bulk_set_disabled',disabled:false},'批量启用');
  const bq=$('#adm-bulk-quota');if(bq)bq.onclick=()=>{const v=prompt('批量新配额（GB）','20');if(v)bulk({action:'bulk_set_quota',quota_gb:+v},'批量设配额')};
  $$('#admin-body [data-adm-detail]').forEach(b=>b.onclick=()=>admOpenDetail(b.dataset.admDetail));
  const dc=$('#adm-drawer-close');if(dc)dc.onclick=()=>{ADM.detailUser=null;ADM.detail=null;renderAdmin()};
  const dw=$('#adm-drawer-wrap');if(dw)dw.onclick=e=>{if(e.target===dw){ADM.detailUser=null;ADM.detail=null;renderAdmin()}};
  const cr=$('#adm-create');if(cr)cr.onclick=()=>admAction({action:'create_user',username:$('#adm-new-user').value,password:$('#adm-new-pass').value,quota_gb:+$('#adm-new-quota').value,recovery_email:$('#adm-new-rec').value},'邮箱已创建');
  $$('#admin-body [data-adm-quota]').forEach(b=>b.onclick=()=>{const v=prompt('新配额（GB）',(+b.dataset.gb).toFixed(1));if(v)admAction({action:'set_quota',username:b.dataset.admQuota,quota_gb:+v},'配额已更新')});
  $$('#admin-body [data-adm-reset]').forEach(b=>b.onclick=()=>{if(confirm('重置 '+b.dataset.admReset+'@'+esc(S.email.split('@')[1])+' 的密码？新密码自动生成并只显示一次。'))admAction({action:'reset_password',username:b.dataset.admReset},'密码已重置')});
  $$('#admin-body [data-adm-disable]').forEach(b=>b.onclick=()=>{const on=b.dataset.on==='1';if(confirm((on?'停用':'启用')+' '+b.dataset.admDisable+'@'+esc(S.email.split('@')[1])+'？'))admAction({action:'set_disabled',username:b.dataset.admDisable,disabled:on},on?'已停用':'已启用')});
  $$('#admin-body [data-adm-approve]').forEach(b=>b.onclick=()=>admAction({action:'decide',id:+b.dataset.admApprove,decision:'approve'}));
  $$('#admin-body [data-adm-reject]').forEach(b=>b.onclick=()=>{if(confirm('拒绝该申请？'))admAction({action:'decide',id:+b.dataset.admReject,decision:'reject'})});
  const ig=$('#adm-inv-gen');if(ig)ig.onclick=()=>admAction({action:'invite_generate',count:+$('#adm-inv-count').value,reusable:$('#adm-inv-reusable').checked},'邀请码已生成');
  $$('#admin-body [data-adm-inv-revoke]').forEach(b=>b.onclick=()=>admAction({action:'invite_revoke',id:+b.dataset.admInvRevoke},'已作废'));
  $$('#admin-body [data-adm-inv-enable]').forEach(b=>b.onclick=()=>admAction({action:'invite_enable',id:+b.dataset.admInvEnable},'已启用'));
  const ls=$('#adm-login-search');if(ls)ls.onclick=async()=>{ADM.loginQ=$('#adm-login-q').value.trim();ADM.page.logins=1;
    try{const r=await extra('/extra/admin/logins?limit=500&email='+encodeURIComponent(ADM.loginQ));ADM.logins=r.rows||[];ADM.loginTotal=r.total||ADM.logins.length;renderAdmin()}catch(e){toast(e.message,5000)}};
  const as=$('#adm-audit-search');if(as)as.onclick=async()=>{ADM.auditQ=$('#adm-audit-q').value.trim();ADM.page.audit=1;
    try{const r=await extra('/extra/admin/audit?limit=500&q='+encodeURIComponent(ADM.auditQ));ADM.audit=r.rows||[];ADM.auditTotal=r.total||ADM.audit.length;renderAdmin()}catch(e){toast(e.message,5000)}};
  const sr=$('#adm-sys-refresh');if(sr)sr.onclick=async()=>{try{ADM.system=await extra('/extra/admin/system');
    ADM.dash=await extra('/extra/admin/dashboard?days='+ADM.days);renderAdmin();toast('状态已刷新')}catch(e){toast(e.message,5000)}};
  const ex=(id,fn)=>{const b=$(id);if(b)b.onclick=fn};
  ex('#adm-export-users',()=>admCsv('dtros-users',[['邮箱','别名','描述','创建时间','已用字节','配额字节','安全邮箱','状态'],
    ...admUserRows().map(u=>[u.email,(u.aliases||[]).join(' '),u.description,u.created_at,u.used,u.quota,u.recovery_email,u.disabled?'已停用':'正常'])]));
  ex('#adm-export-pending',()=>admCsv('dtros-pending',[['申请邮箱','IP','地点','安全邮箱','申请时间'],
    ...(ADM.data.pending||[]).map(a=>[a.username+'@'+esc(S.email.split('@')[1])+'',a.ip,a.ip_country,a.recovery_email,admFmtTs(a.created_at)])]));
  ex('#adm-export-invites',()=>admCsv('dtros-invites',[['ID','状态','使用人','使用次数','创建时间'],
    ...(ADM.data.invites||[]).map(i=>[i.id,i.revoked_at?'已作废':i.reusable?'长期码':i.used_at?'已使用':'未使用',i.used_by,i.use_count,admFmtTs(i.created_at)])]));
  ex('#adm-export-logins',()=>admCsv('dtros-logins',[['邮箱','结果','IP','地点','方式','设备','时间'],
    ...ADM.logins.map(r=>[r.email,r.success?'成功':'失败',r.ip,r.location,r.method,r.ua,admFmtTs(r.ts)])]));
  ex('#adm-export-audit',()=>admCsv('dtros-audit',[['时间','管理员','动作','目标','结果','详情','IP'],
    ...ADM.audit.map(r=>[admFmtTs(r.ts),r.actor,r.action,r.target,r.success?'成功':'失败',r.detail,r.ip])]));
}
function admLoginTable(rows){
  if(!rows.length)return emptyState('clock','暂无登录记录','');
  return '<div class="adm-tablewrap"><table class="adm-table"><thead><tr><th>邮箱</th><th>结果</th><th>IP / 地点</th><th>方式 / 设备</th><th>时间</th></tr></thead><tbody>'+
   rows.map(r=>'<tr><td>'+esc(r.email)+'</td><td>'+(r.success?admBadge('成功','ok'):admBadge('失败','bad'))+'</td>'+
   '<td>'+esc(r.ip||'')+'<div class="hint">'+esc(r.location||'')+'</div></td>'+
   '<td>'+esc(r.method||'')+'<div class="hint adm-ua">'+esc(r.ua||'')+'</div></td><td>'+admFmtTs(r.ts)+'</td></tr>').join('')+
   '</tbody></table></div>';
}



Object.assign(C.__real,{isAdminEmail,admFmtTs,admBadge,openAdmin,admReload,admAction,showAdmSecret,admTabs,admStat,admCsv,admPage,admSlice,admBars,admLine,admUserRows,renderAdmin,admDrawer,admOpenDetail,bindAdmin,admLoginTable});
})();
