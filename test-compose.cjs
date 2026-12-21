const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs');
const src=fs.readFileSync(process.argv[2]||'src/app.js','utf8');
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const S={groups:[{name:'客户',members:['aa@example.com','bb@example.com']}]};
test('contact suggestions prioritize prefixes and omit selected addresses',()=>{
  const match=Function('S',section('function contactMatches(','function recipientBadge(')+';return contactMatches')({
    ...S,contacts:[{name:'Ada',email:'ada@example.com'},{name:'戴',email:'dai@example.com'},
      {name:'Donna',email:'donna@example.com'},{name:'Duplicate',email:'DAI@example.com'}]});
  assert.deepEqual(match('D',new Set(['donna@example.com'])).map(x=>x.email),['dai@example.com','ada@example.com']);
  assert.equal(match('戴',new Set())[0].email,'dai@example.com');
  assert.equal(match('客',new Set())[0].email,'group:客户');
  assert.equal(match('  ',new Set()).length,0);
});
const {parseAddrs,expandGroupAddrs}=Function('S',
  section('function parseAddrs(','async function sendMail(')+
  section('function expandGroupAddrs(','function renderGroups(')+
  ';return {parseAddrs,expandGroupAddrs}')(S);
test('Chinese separators, pasted lines, quoted display names and groups',()=>{
  const a=parseAddrs(expandGroupAddrs('"Chen, Mei" <mei@example.com>；group:客户，\ny@example.com'));
  assert.deepEqual(a.map(x=>x.email),['mei@example.com','aa@example.com','bb@example.com','y@example.com']);
  assert.equal(a[0].name,'Chen, Mei');
});
test('existing reply and group formats',()=>{
  assert.deepEqual(parseAddrs(expandGroupAddrs('Li <li@example.com>; 客户')).map(x=>x.email),['li@example.com','aa@example.com','bb@example.com']);
});
test('CC-only, attachment-only drafts persist and a failed save keeps the old draft',async()=>{
  const el={value:'',classList:{contains:()=>true,remove(){},add(){}},textContent:''};
  const dom={'#c-cc':{value:'cc@example.com'},'#draft-state':{...el}};
  const state={accountId:'test',draftId:null,composeAtts:[]};
  const requests=[];
  const save=Function('S','$','draftObj','jmap','richText','loadMailboxes',
    section('function scheduleDraft(','function loadSettings(')+';return saveDraft')(
      state,k=>dom[k]||el,()=>({}),async c=>{requests.push(c[0][1]);return [{notCreated:{d:{description:'failed'}}}]},()=>'',()=>{});
  await save();
  assert.equal(requests.length,1);assert.equal(requests[0].destroy,undefined);
  assert.equal(state.draftId,null);
  dom['#c-cc'].value='';state.composeAtts.push({blobId:'test'});await save();
  assert.equal(requests.length,2);
  state.draftId='original';await save();
  assert.equal(requests[2].destroy,undefined);assert.equal(state.draftId,'original');
});
