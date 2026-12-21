const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(process.argv[2]||'src/app.js','utf8');
function api(){
  const a=src.indexOf('function conversationGroups('),b=src.indexOf('function syncConversationButton(',a);
  assert.ok(a>0&&b>a);
  return Function(src.slice(a,b)+';return {conversationGroups,conversationDefault,conversationHistory}')();
}
const mail=(i,extras={})=>({id:'m'+i,threadId:'t'+i,subject:'登录提醒',from:[{email:'noreply@example.org'}],to:[{email:'demo@example.org'}],receivedAt:new Date(i*60000).toISOString(),keywords:{$seen:true},...extras});
test('same automated notices grouped even if server assigned separate IDs',()=>{
 const {conversationGroups}=api();
 const rows=conversationGroups([mail(2),mail(1),mail(4),mail(3)]);
 assert.deepEqual(rows.map(g=>g.map(m=>m.id)),[['m4','m3','m2','m1']]);
});
test('separate sender, recipient, blank subject and draft stay separate',()=>{
 const {conversationGroups}=api();
 const rows=[mail(5),mail(4,{from:[{email:'else@example.org'}]}),mail(3,{to:[{email:'else@example.org'}]}),mail(1,{subject:''}),mail(2,{subject:''}),mail(6,{keywords:{$draft:true}})];
 assert.equal(conversationGroups(rows).length,6);
});
test('one server conversation with replies from different people remains together',()=>{
 const {conversationGroups}=api();
 const rows=conversationGroups([mail(2,{threadId:'t1',subject:'Re: 登录提醒',from:[{email:'demo@example.org'}]}),mail(1)]);
 assert.equal(rows.length,1);
});
test('group across the 50th message, no duplicate IDs and no mutation',()=>{
 const {conversationGroups}=api();
 const rows=Array.from({length:55},(_,i)=>mail(i));rows.push(mail(2));
 assert.equal(conversationGroups(rows)[0].length,55);assert.equal(rows[0].id,'m0');
});
test('default on, explicit settings preserved',()=>{
 const {conversationDefault}=api();
 assert.equal(conversationDefault(null),true);assert.equal(conversationDefault('0'),false);assert.equal(conversationDefault('1'),true);
});
test('history keeps chronological order with a compact middle for long threads',()=>{
 const {conversationHistory}=api();
 const messages=[9,8,7,6,5,4,3,2,1];
 assert.deepEqual(conversationHistory(messages),{start:[1],middle:[2,3,4,5,6,7],end:[8]});
 assert.deepEqual(conversationHistory([4,3,2,1]),{start:[1,2,3],middle:[],end:[]});
});
