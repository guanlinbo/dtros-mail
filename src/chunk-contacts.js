(()=>{
'use strict';
const C=window.__dtrosCtx;
const {$,$$,S,colorOf,contactPhoto,esc,jmap,loadContacts,loadGroups,openCompose,toast}=C;
/* contacts */
let editingContact=null;
async function openContacts(){$('#contacts-modal').classList.add('on');await loadContactCards();renderContacts();loadGroups().catch(()=>{})}
async function loadContactCards(){
  try{const [ab]=await jmap([['AddressBook/get',{accountId:S.accountId},'0']]);
    S.addressBookId=(ab.list||[])[0]?.id||null;
    const [cc]=await jmap([['ContactCard/get',{accountId:S.accountId},'0']]);
    S.contactCards=cc.list||[];
  }catch(e){S.contactCards=[];toast('联系人加载失败：'+e.message,5000)}}
function cardEmail(c){return Object.values(c.emails||{})[0]?.address||''}
function cardPhone(c){return Object.values(c.phones||{})[0]?.number||''}
function renderContacts(){const q=($('#contact-q').value||'').toLowerCase();
  const list=S.contactCards.filter(c=>!q||JSON.stringify(c).toLowerCase().includes(q));
  $('#contact-list').innerHTML=list.length?list.map(c=>`<div class="contact-row">
    <span class="ava" style="background:${colorOf(c.name?.full||cardEmail(c))}">${esc((c.name?.full||cardEmail(c)||'?')[0].toUpperCase())}</span>
    <span class="grow"><b>${esc(c.name?.full||'(无名)')}</b><small>${esc(cardEmail(c))}${cardPhone(c)?' · '+esc(cardPhone(c)):''}</small></span>
    <button data-ct-mail="${esc(cardEmail(c))}">写邮件</button><button data-ct-edit="${c.id}">编辑</button><button data-ct-del="${c.id}">删除</button></div>`).join('')
    :'<div class="empty">暂无联系人，在下方新建</div>';
  $$('#contact-list [data-ct-mail]').forEach(b=>contactPhoto(b.closest('.contact-row').querySelector('.ava'),b.dataset.ctMail));
  $$('#contact-list [data-ct-mail]').forEach(b=>b.onclick=()=>{$('#contacts-modal').classList.remove('on');openCompose({to:b.dataset.ctMail})});
  $$('#contact-list [data-ct-edit]').forEach(b=>b.onclick=()=>editContact(b.dataset.ctEdit));
  $$('#contact-list [data-ct-del]').forEach(b=>b.onclick=()=>deleteContact(b.dataset.ctDel));}
function resetContactForm(){editingContact=null;$('#contact-form-title').textContent='新建联系人';
  ['ct-name','ct-email','ct-phone','ct-note'].forEach(id=>$('#'+id).value='')}
function editContact(id){const c=S.contactCards.find(x=>x.id===id);if(!c)return;editingContact=c;
  $('#contact-form-title').textContent='编辑联系人';$('#ct-name').value=c.name?.full||'';
  $('#ct-email').value=cardEmail(c);$('#ct-phone').value=cardPhone(c);
  $('#ct-note').value=Object.values(c.notes||{})[0]?.note||'';}
async function saveContact(){const name=$('#ct-name').value.trim(),email=$('#ct-email').value.trim();
  if(!name||!email){toast('姓名和邮箱必填');return}
  const obj={'@type':'Card',version:'1.0',kind:'individual',name:{full:name},
    emails:{e1:{address:email}}};
  const phone=$('#ct-phone').value.trim(),note=$('#ct-note').value.trim();
  if(phone)obj.phones={p1:{number:phone}};
  if(note)obj.notes={n1:{note}};
  if(S.addressBookId)obj.addressBookIds={[S.addressBookId]:true};
  try{if(editingContact){await jmap([['ContactCard/set',{accountId:S.accountId,update:{[editingContact.id]:obj}},'0']]);}
    else{const [r]=await jmap([['ContactCard/set',{accountId:S.accountId,create:{c:obj}},'0']]);
      if(!r.created?.c)throw new Error(r.notCreated?.c?.description||'创建失败');}
    toast('联系人已保存');resetContactForm();await loadContactCards();renderContacts();loadContacts();
  }catch(e){toast(e.message,5000)}}
async function deleteContact(id){if(!confirm('删除这个联系人？'))return;
  try{await jmap([['ContactCard/set',{accountId:S.accountId,destroy:[id]},'0']]);
    await loadContactCards();renderContacts();loadContacts();toast('已删除');
  }catch(e){toast(e.message,5000)}}

Object.assign(C.__real,{openContacts,loadContactCards,cardEmail,cardPhone,renderContacts,resetContactForm,editContact,saveContact,deleteContact});
})();
