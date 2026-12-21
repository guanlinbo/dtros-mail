(()=>{
'use strict';
const C=window.__dtrosCtx;
const {$,$$,S,ah,bodyText,esc,jmap,renderCalShare,toast}=C;
/* calendar: invites, recurrence, alerts */
const RSVP_LABEL={'needs-action':'待回复',accepted:'已接受',declined:'已拒绝',tentative:'待定',delegated:'已委托'};
function partEmail(p){const a=String(p?.calendarAddress||p?.sendTo?.imip||'');return a.replace(/^mailto:/i,'').toLowerCase()}
function eventParticipants(e){const seen=new Map();
  for(const [id,p] of Object.entries(e.participants||{})){const em=partEmail(p);if(!em)continue;
    const cur=seen.get(em);if(!cur||(p.roles&&Object.keys(p.roles).length))seen.set(em,{id,...p,email:em});}
  return [...seen.values()];}
function organizerEmail(e){return String(e.organizerCalendarAddress||'').replace(/^mailto:/i,'').toLowerCase()}
function isOrganizer(e){const o=organizerEmail(e);return !o||o===S.email.toLowerCase()}
function ownParticipant(e){return eventParticipants(e).find(p=>p.email===S.email.toLowerCase())}
function alertMinutes(e){const a=Object.values(e.alerts||{})[0];const off=a?.trigger?.offset;if(!off)return -1;
  const m=String(off).match(/^(-)?P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);if(!m)return -1;
  const mins=(+m[2]||0)*1440+(+m[3]||0)*60+(+m[4]||0);return m[1]?mins:-mins;}
function alertObj(mins){if(mins<0)return null;
  const off=mins===0?'PT0S':mins%1440===0?'-P'+(mins/1440)+'D':mins%60===0?'-PT'+(mins/60)+'H':'-PT'+mins+'M';
  return{a1:{'@type':'Alert',trigger:{'@type':'OffsetTrigger',offset:off,relativeTo:'start'},action:'display'}}}
function recurLabel(e){const r=e.recurrenceRule;if(!r)return'';
  const f={daily:'每天',weekly:'每周',monthly:'每月',yearly:'每年'}[r.frequency]||r.frequency;
  return '重复 · '+(r.interval>1?'每'+r.interval+({daily:'天',weekly:'周',monthly:'月',yearly:'年'}[r.frequency]||''):f)+(r.count?' · 共'+r.count+'次':'')+(r.until?' · 至'+String(r.until).slice(0,10):'');}
function expandEvent(e,from,to){const base=new Date(e.start);if(isNaN(base))return[];
  const r=e.recurrenceRule;if(!r)return base>=from&&base<to?[{e,at:base}]:[];
  const out=[],step=Math.max(1,r.interval||1),max=r.count||1000;
  for(let i=0;i<Math.min(max,1000);i++){const d=new Date(base);
    if(r.frequency==='daily')d.setDate(d.getDate()+i*step);
    else if(r.frequency==='weekly')d.setDate(d.getDate()+i*7*step);
    else if(r.frequency==='monthly'){d.setMonth(d.getMonth()+i*step);if(d.getDate()!==base.getDate())continue;}
    else if(r.frequency==='yearly'){d.setFullYear(d.getFullYear()+i*step);if(d.getDate()!==base.getDate()||d.getMonth()!==base.getMonth())continue;}
    else break;
    if(r.until&&d>new Date(r.until))break;
    if(d>=to&&d>base)break;
    if(d>=from&&d<to)out.push({e,at:d});}
  return out;}
async function openCalendar(){$('#calendar-modal').classList.add('on');renderCalShare();await loadEvents();renderCalendar()}
async function loadEvents(){try{
  const [q]=await jmap([['CalendarEvent/query',{accountId:S.accountId,filter:{},limit:200},'0']]);
  const ids=q.ids||[];
  if(ids.length){const [g]=await jmap([['CalendarEvent/get',{accountId:S.accountId,ids,
    properties:['id','uid','title','start','duration','timeZone','locations','description','participants','organizerCalendarAddress','recurrenceRule','alerts','calendarIds']},'0']]);
    S.calEvents=g.list||[];}else S.calEvents=[];
}catch(e){S.calEvents=[];toast('日历加载失败：'+e.message,5000)}}
function fmtOcc(d){return d.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}
function renderCalendar(){const y=S.calMonth.getFullYear(),mo=S.calMonth.getMonth();
  $('#cal-title').textContent=y+'年'+(mo+1)+'月';
  const first=new Date(y,mo,1),startDay=(first.getDay()+6)%7,days=new Date(y,mo+1,0).getDate();
  const monthFrom=new Date(y,mo,1),monthTo=new Date(y,mo+1,1);
  const occ=S.calEvents.flatMap(e=>expandEvent(e,monthFrom,monthTo)).sort((a,b)=>a.at-b.at);
  const evDays=new Set(occ.map(o=>o.at.getDate()));
  let html=['一','二','三','四','五','六','日'].map(d=>`<span class="cal-w">${d}</span>`).join('');
  for(let i=0;i<startDay;i++)html+='<span></span>';
  const today=new Date();
  for(let d=1;d<=days;d++)html+=`<span class="cal-d ${d===today.getDate()&&mo===today.getMonth()&&y===today.getFullYear()?'today':''}">${d}${evDays.has(d)?'<i></i>':''}</span>`;
  $('#cal-grid').innerHTML=html;
  let rows=occ;
  if(!rows.length){const now=new Date();rows=S.calEvents.flatMap(e=>expandEvent(e,now,new Date(now.getTime()+366*864e5))).sort((a,b)=>a.at-b.at).slice(0,20);}
  $('#cal-events').innerHTML=rows.length?rows.map(({e,at})=>{const parts=eventParticipants(e).filter(p=>p.email!==organizerEmail(e));
    const own=ownParticipant(e),invited=!isOrganizer(e);
    return `<div class="contact-row"><span class="grow"><b>${esc(e.title||'(无标题)')}</b>
    <small>${fmtOcc(at)} · ${esc(e.duration||'')}${recurLabel(e)?' · '+esc(recurLabel(e)):''}${alertMinutes(e)>=0?' · 提前'+alertMinutes(e)+'分钟':''}</small>
    ${invited?`<small>组织者：${esc(organizerEmail(e))} · 我的状态：${esc(RSVP_LABEL[own?.participationStatus]||'待回复')}</small>`:''}
    ${parts.length?`<small>参与者：${parts.map(p=>esc(p.email)+'（'+esc(RSVP_LABEL[p.participationStatus]||'待回复')+'）').join('、')}</small>`:''}</span>
    ${invited?`<span class="rsvp"><button data-rsvp="accepted" data-ev="${e.id}">接受</button><button data-rsvp="tentative" data-ev="${e.id}">待定</button><button data-rsvp="declined" data-ev="${e.id}">拒绝</button></span>`:''}
    <button data-ev-edit="${e.id}">${invited?'提醒':'编辑'}</button><button data-ev-del="${e.id}">删除</button></div>`}).join('')
    :'<div class="empty">本月暂无日程</div>';
  $$('#cal-events [data-rsvp]').forEach(b=>b.onclick=()=>rsvpEvent(b.dataset.ev,b.dataset.rsvp));
  $$('#cal-events [data-ev-edit]').forEach(b=>b.onclick=()=>editEvent(b.dataset.evEdit));
  $$('#cal-events [data-ev-del]').forEach(b=>b.onclick=()=>deleteEvent(b.dataset.evDel));}
async function rsvpEvent(id,status){const e=S.calEvents.find(x=>x.id===id)||(await loadEvents(),S.calEvents.find(x=>x.id===id));
  const own=e&&ownParticipant(e);if(!own){toast('找不到你的参与者记录，无法回复',5000);return}
  try{const [r]=await jmap([['CalendarEvent/set',{accountId:S.accountId,sendSchedulingMessages:true,
    update:{[id]:{['participants/'+own.id+'/participationStatus']:status}}},'0']]);
    if(r.notUpdated?.[id])throw new Error(r.notUpdated[id].description||'回复失败');
    toast('已'+RSVP_LABEL[status]+'，已通知组织者');await loadEvents();
    if($('#calendar-modal').classList.contains('on'))renderCalendar();
    const bar=$('#invite-bar');if(bar&&bar.dataset.ev===id)bar.innerHTML='<div class="invite-bar">日程邀请 · 我的状态：'+esc(RSVP_LABEL[status])+'</div>';
  }catch(err){toast(err.message,5000)}}
async function deleteEvent(id){const e=S.calEvents.find(x=>x.id===id);
  const hasParts=e&&eventParticipants(e).some(p=>p.email!==S.email.toLowerCase());
  if(!confirm(hasParts&&isOrganizer(e)?'删除这个日程并通知参与者取消？':'删除这个日程？'))return;
  try{await jmap([['CalendarEvent/set',{accountId:S.accountId,sendSchedulingMessages:!!hasParts,destroy:[id]},'0']]);
    if(S.calEditId===id)resetEventForm();
    await loadEvents();renderCalendar();toast('已删除');}catch(err){toast(err.message,5000)}}
function resetEventForm(){S.calEditId=null;S.calEditInvited=false;
  ['ev-title','ev-start','ev-loc','ev-desc','ev-participants','ev-recur-count','ev-recur-until'].forEach(id=>$('#'+id).value='');
  $('#ev-dur').value=60;$('#ev-recur').value='';$('#ev-recur-interval').value=1;$('#ev-alert').value='15';
  $('#ev-form-title').textContent='新建日程';$('#ev-save').textContent='保存日程';$('#ev-cancel').hidden=true;
  ['ev-title','ev-start','ev-dur','ev-loc','ev-desc','ev-participants','ev-recur','ev-recur-interval','ev-recur-count','ev-recur-until'].forEach(id=>$('#'+id).disabled=false);
  $('#ev-hint').textContent='填参与者后保存会自动发送邀请邮件；对方可在邀请邮件或日历里接受/拒绝。';}
function editEvent(id){const e=S.calEvents.find(x=>x.id===id);if(!e)return;
  S.calEditId=id;S.calEditInvited=!isOrganizer(e);
  $('#ev-title').value=e.title||'';$('#ev-start').value=String(e.start||'').slice(0,16);
  const dm=String(e.duration||'').match(/PT(?:(\d+)H)?(?:(\d+)M)?/);$('#ev-dur').value=dm?((+dm[1]||0)*60+(+dm[2]||0)||60):60;
  $('#ev-loc').value=Object.values(e.locations||{})[0]?.name||'';$('#ev-desc').value=e.description||'';
  $('#ev-participants').value=eventParticipants(e).filter(p=>p.email!==S.email.toLowerCase()&&p.email!==organizerEmail(e)).map(p=>p.email).join(', ');
  $('#ev-recur').value=e.recurrenceRule?.frequency||'';$('#ev-recur-interval').value=e.recurrenceRule?.interval||1;
  $('#ev-recur-count').value=e.recurrenceRule?.count||'';$('#ev-recur-until').value=String(e.recurrenceRule?.until||'').slice(0,10);
  $('#ev-alert').value=String(alertMinutes(e));
  $('#ev-form-title').textContent=S.calEditInvited?'修改我的提醒':'编辑日程（整个系列）';
  $('#ev-save').textContent='保存修改';$('#ev-cancel').hidden=false;
  ['ev-title','ev-start','ev-dur','ev-loc','ev-desc','ev-participants','ev-recur','ev-recur-interval','ev-recur-count','ev-recur-until']
    .forEach(fid=>$('#'+fid).disabled=S.calEditInvited);
  $('#ev-hint').textContent=S.calEditInvited?'这是别人邀请你的日程，只能改自己的提醒；接受/拒绝用上方按钮。':'保存后会通知参与者日程变更。';
  $('#ev-title').scrollIntoView({behavior:'smooth',block:'center'});}
async function saveEvent(){const title=$('#ev-title').value.trim(),start=$('#ev-start').value;
  if(!title||!start){toast('标题和开始时间必填');return}
  const emails=[...new Set($('#ev-participants').value.split(/[,;\s]+/).map(x=>x.trim().toLowerCase()).filter(Boolean))]
    .filter(x=>x!==S.email.toLowerCase());
  if(emails.some(x=>!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x))){toast('参与者邮箱格式不正确',5000);return}
  try{
    if(S.calEditId&&S.calEditInvited){
      const [r]=await jmap([['CalendarEvent/set',{accountId:S.accountId,update:{[S.calEditId]:{alerts:alertObj(+$('#ev-alert').value)}}},'0']]);
      if(r.notUpdated?.[S.calEditId])throw new Error(r.notUpdated[S.calEditId].description||'提醒保存失败');
      toast('提醒已保存');resetEventForm();await loadEvents();renderCalendar();return;}
    const mins=Math.max(5,+$('#ev-dur').value||60);
    const obj={'@type':'Event',title,start:start+':00',
      timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Shanghai',
      duration:'PT'+mins+'M',showWithoutTime:false,alerts:alertObj(+$('#ev-alert').value)};
    const loc=$('#ev-loc').value.trim(),desc=$('#ev-desc').value.trim();
    if(S.calEditId){obj.locations=loc?{l1:{name:loc}}:null;obj.description=desc||null;}
    else{if(loc)obj.locations={l1:{name:loc}};if(desc)obj.description=desc;}
    const freq=$('#ev-recur').value;
    if(freq){const rule={'@type':'RecurrenceRule',frequency:freq,interval:Math.max(1,+$('#ev-recur-interval').value||1)};
      const count=+$('#ev-recur-count').value;if(count>0)rule.count=count;
      const until=$('#ev-recur-until').value;if(until&&!count)rule.until=until+'T'+start.slice(11,16)+':00';
      obj.recurrenceRule=rule;}
    else if(S.calEditId)obj.recurrenceRule=null;
    if(emails.length){obj.organizerCalendarAddress='mailto:'+S.email.toLowerCase();
      obj.participants={org:{name:S.settings.name||S.email,calendarAddress:'mailto:'+S.email.toLowerCase(),roles:{owner:true,attendee:true},participationStatus:'accepted'}};
      emails.forEach((em,i)=>{obj.participants['p'+(i+1)]={name:em,calendarAddress:'mailto:'+em,roles:{attendee:true,required:true},expectReply:true,participationStatus:'needs-action'}});}
    else if(S.calEditId){obj.participants=null;obj.organizerCalendarAddress=null;}
    let r;
    if(S.calEditId){[r]=await jmap([['CalendarEvent/set',{accountId:S.accountId,sendSchedulingMessages:true,update:{[S.calEditId]:obj}},'0']]);
      if(r.notUpdated?.[S.calEditId])throw new Error(r.notUpdated[S.calEditId].description||'日程保存失败');}
    else{const [cal]=await jmap([['Calendar/get',{accountId:S.accountId},'0']]);
      const calId=(cal.list||[])[0]?.id;if(calId)obj.calendarIds={[calId]:true};
      [r]=await jmap([['CalendarEvent/set',{accountId:S.accountId,sendSchedulingMessages:emails.length>0,create:{e:obj}},'0']]);
      if(!r.created?.e)throw new Error(r.notCreated?.e?.description||'日程创建失败');}
    toast(emails.length?'日程已保存，邀请已发送':'日程已保存');
    resetEventForm();await loadEvents();renderCalendar();
  }catch(e){toast(e.message,6000)}}
async function checkInviteMail(m){const bar=$('#invite-bar');if(!bar)return;bar.innerHTML='';
  const att=(m.attachments||[]).find(a=>/calendar/i.test(a.type||'')||/\.ics$/i.test(a.name||''));
  const text=bodyText(m)||'';
  if(!att&&!/BEGIN:VCALENDAR|METHOD:(REQUEST|REPLY|CANCEL)/i.test(text))return;
  bar.innerHTML='<div class="invite-bar">正在识别日程邀请…</div>';
  let uid=(text.match(/^UID:(.+)$/im)||[])[1]?.trim();
  if(!uid&&att){try{let u=S.session.downloadUrl.replace('{accountId}',encodeURIComponent(S.accountId))
      .replace('{blobId}',encodeURIComponent(att.blobId)).replace('{name}',encodeURIComponent(att.name||'invite.ics'))
      .replace('{type}',encodeURIComponent(att.type||'text/calendar'));
    const r=await fetch(u,{headers:ah()});if(r.ok){const ics=await r.text();uid=(ics.match(/^UID:(.+)$/im)||[])[1]?.trim();}}catch(e){}}
  await loadEvents();
  const e=S.calEvents.find(x=>(uid&&x.uid===uid)||(!isOrganizer(x)&&x.title&&(m.subject||'').includes(x.title)));
  if(!e){bar.innerHTML='<div class="invite-bar">这是一封日程邀请邮件，但日程还没自动加入你的日历（可能发件人不在联系人里）。<button id="invite-open-cal">打开日历</button></div>';
    const b=$('#invite-open-cal');if(b)b.onclick=openCalendar;return;}
  bar.dataset.ev=e.id;const own=ownParticipant(e);
  if(isOrganizer(e)||!own){bar.innerHTML='<div class="invite-bar">日程「'+esc(e.title||'')+'」参与者状态：'+
    eventParticipants(e).filter(p=>p.email!==organizerEmail(e)).map(p=>esc(p.email)+' '+esc(RSVP_LABEL[p.participationStatus]||'待回复')).join('、')+'</div>';return;}
  bar.innerHTML='<div class="invite-bar">日程邀请「'+esc(e.title||'')+'」· 我的状态：'+esc(RSVP_LABEL[own.participationStatus]||'待回复')+
    ' <span class="rsvp"><button data-inv-rsvp="accepted">接受</button><button data-inv-rsvp="tentative">待定</button><button data-inv-rsvp="declined">拒绝</button></span></div>';
  $$('#invite-bar [data-inv-rsvp]').forEach(b=>b.onclick=()=>rsvpEvent(e.id,b.dataset.invRsvp));}

Object.assign(C.__real,{partEmail,eventParticipants,organizerEmail,isOrganizer,ownParticipant,alertMinutes,alertObj,recurLabel,expandEvent,openCalendar,loadEvents,fmtOcc,renderCalendar,rsvpEvent,deleteEvent,resetEventForm,editEvent,saveEvent,checkInviteMail});
})();
