const fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync(process.argv[2]||'src/app.js','utf8');
test('full bundle starts with working lazy module exports',()=>{
  const window={addEventListener(){}};
  require('node:vm').runInNewContext(src,{window,document:window,location:{},navigator:{},setTimeout(){},setInterval(){}});
  assert.equal(typeof window.__startApp,'function');
  assert.equal(typeof window.__dtrosCtx.translateMail,'function');
});
const api=win=>Function('window','document',src.slice(src.indexOf('const TR_LANG='),src.indexOf('function showTranslated('))+
  '\nreturn {trPieces,trTranslateRows,trEngine,trHref,trParseBatch,trClean,trLooksHTML,trPrepare,trRestore,trConvert}')(win,{addEventListener(){}});
test('HTML in textBody is recognized, plain text is retained',()=>{
  const t=api({});
  assert.ok(t.trLooksHTML('<html><head><style>p{color:red}</style></head><body>Hello</body></html>'));
  assert.ok(t.trLooksHTML('<table><tr><td>Hey</td></tr></table>'));
  assert.ok(!t.trLooksHTML('Hello <user@example.com>, 3 < 5'));
  assert.equal(t.trHref('javascript:alert(1)'),null);
  assert.equal(t.trHref('https://example.com/help'),'https://example.com/help');
});
test('long rows respect byte boundaries and keep unicode',()=>{
  const {trPieces}=api({}),s='😃 こんにちは, 안녕하세요 '.repeat(70);
  const out=trPieces(s,400);
  assert.ok(out.length>2);assert.equal(out.join(''),s);
  for(const item of out){assert.ok(Buffer.byteLength(item)<=400);assert.ok(item.isWellFormed())}
});
test('one model for title and paragraphs, repeated lines deduplicated, order stable',async()=>{
  let created=0,calls=0;
  const t=api({Translator:{create:async()=>{created++;return {translate:async s=>{calls++;return s.replaceAll('Hello','你好').replaceAll('Test','测试')}}}}});
  const engine=await t.trEngine('en');
  await t.trEngine('en');assert.equal(created,1);
  const output=await t.trTranslateRows(['Test','Hello','Hello'],engine,()=>{},()=>true);
  assert.deepEqual(output,['测试','你好','你好']);assert.equal(calls,1);
});
test('lost delimiters cannot move text into adjacent paragraphs',async()=>{
  const t=api({});
  const engine={max:1200,run:async s=>s.includes('\n')?'merged':'译'+s};
  assert.deepEqual(await t.trTranslateRows(['first','second'],engine,()=>{},()=>true),['译first','译second']);
});
test('translator output is checked and stale work stops',async()=>{
  const t=api({});
  await assert.rejects(t.trTranslateRows(['aaa','bbb'],{max:1000,run:async()=>''},()=>{},()=>true));
  let calls=0;
  await assert.rejects(t.trTranslateRows(['a','b'],{max:1000,run:async s=>{calls++;return s}},()=>{},()=>false));
  assert.equal(calls,0);
});
test('flattened numbered output keeps full sentences in order',()=>{
  const t=api({});
  assert.deepEqual(t.trParseBatch('1。您好。 2。请检查。 3。谢谢。',3),['您好。','请检查。','谢谢。']);
  assert.equal(t.trParseBatch('1. 第一段 3. 末尾',3),null);
});
test('addresses are restored even if the engine loses a placeholder',async()=>{
  const t=api({});
  const engine={max:1450,run:async s=>s.replace(/【1】/g,'').replaceAll('Contact','联系').replaceAll('Hello','你好')};
  const result=await t.trConvert({subject:'Hello'},{lines:[{text:'Contact hello@example.org'}]},engine,()=>{},()=>true);
  assert.equal(result.subject,'你好');
  assert.equal(result.rows[0],'联系 hello@example.org');
});
test('a translated button stays in its own link, without the original label',()=>{
  const align=Function(src.slice(src.indexOf('function trAlign('),src.indexOf('function trLayout('))+';return trAlign')();
  assert.deepEqual(align(['Review statement'],'查看账单'),['查看账单']);
  assert.deepEqual(align(['Read','here','to continue.'],'点击此处继续。'),['点击','此处','继续。']);
  assert.deepEqual(align(['Hello','Atlas','team'],'您好 Atlas 团队'),['您好 ','Atlas',' 团队']);
  assert.equal(align(['Review','your statement'],'查看账单'),null);
});
test('forwarded subject and common attention prefix stay out of model input',async()=>{
  const t=api({}),inputs=[];
  const engine={max:1450,run:async s=>{inputs.push(s);return s.replace('New terms','新条款')}};
  const result=await t.trConvert({subject:'Fwd: Heads up! New terms'},{lines:[]},engine,()=>{},()=>true);
  assert.equal(result.subject,'转发 · 提醒：新条款');
  assert.deepEqual(inputs,['New terms']);
});
