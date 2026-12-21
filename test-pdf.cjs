const test = require('node:test');
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const fs = require('node:fs');
const code = fs.readFileSync(process.argv[2] || 'src/app.js','utf8');
const data = Buffer.alloc(2159845);
for(let i=0;i<data.length;i++) data[i] = i%251;
async function setup(t,mode='range'){
  const requests=[];
  const server=createServer((req,res)=>{
    const range=req.headers.range;
    requests.push(range||'full');
    if(req.headers.authorization!=='test'){res.writeHead(401);res.end();return}
    if(mode==='fail' && requests.length===1){res.writeHead(403);res.end();return}
    if(range && mode!=='ignore'){
      let [,lo,hi]=range.match(/^bytes=(\d+)-(\d+)$/).map(Number);
      hi=Math.min(hi,data.length-1);
      if(mode==='invalid') lo++;
      res.writeHead(206,{'Content-Range':'bytes '+lo+'-'+hi+'/'+data.length,'Content-Type':'application/pdf'});
      setTimeout(()=>res.end(data.subarray(lo,hi+1)),lo && hi!==data.length-1 ? 100 : 0);
    }else{
      res.writeHead(200,{'Content-Type':'application/pdf'});
      res.write(data.subarray(0,85000));setTimeout(()=>res.end(data.subarray(85000)),20);
    }
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>{server.closeAllConnections(); server.close()});
  const S={session:{downloadUrl:'http://127.0.0.1:'+server.address().port+'/{accountId}/{blobId}/{name}?type={type}'},accountId:'one'};
  const source=code.slice(code.indexOf('function attachmentsHtml('),code.indexOf('function saveBlob('));
  const get=Function('S','ah',source+';return fetchAttBlob')(S,()=>({Authorization:'test'}));
  const pdf={type:'application/pdf',blobId:'a',size:data.length,name:'a.pdf'};
  return {get,pdf,S,requests};
}
async function check(blob){assert.equal(blob.size,data.length);assert.ok(data.equals(Buffer.from(await blob.arrayBuffer())))}
test('range transfer exposes the beginning before the entire document arrives',async t=>{
  const {get,pdf,requests}=await setup(t);
  let first,seen=[],early=false;
  const done=get(pdf,(n,total,source)=>{
    seen.push(n);
    if(!first && n && source) first=source.read(0,64).then(b=>{early=seen.at(-1)<data.length && data.subarray(0,64).equals(b)});
  });
  await check(await done); await first;
  assert.ok(early);assert.equal(seen.at(-1),data.length);
  assert.ok(requests.length>1 && !requests.includes('full'));
  assert.equal(requests.reduce((sum,r)=>{const [,a,b]=r.match(/(\d+)-(\d+)/);return sum+Number(b)-Number(a)+1},0),data.length);
});
test('200 response reuses one stream for concurrent preview, save and reopen, isolated per account',async t=>{
  const {get,pdf,requests,S}=await setup(t,'ignore');
  const progress=[];
  await Promise.all([get(pdf),get(pdf,(n)=>progress.push(n))].map(async p=>check(await p)));
  await check(await get(pdf));assert.equal(requests.length,1);assert.ok(progress.some(n=>n>0 && n<data.length));
  S.accountId='two';await check(await get(pdf));assert.equal(requests.length,2);
});
test('malformed ranges fall back to full download',async t=>{
  const {get,pdf,requests}=await setup(t,'invalid');await check(await get(pdf));assert.equal(requests.at(-1),'full');
});
test('authorization failures are never cached',async t=>{
  const {get,pdf}=await setup(t,'fail');await assert.rejects(get(pdf),/403/);await check(await get(pdf));
});
test('small PDFs use a single full response and closing the view removes its progress subscription',async t=>{
  const {get,pdf,requests}=await setup(t,'ignore');
  const ctrl=new AbortController();
  const seen=[];
  const p=get({...pdf,size:102400},n=>{seen.push(n);if(n>0)ctrl.abort()},ctrl.signal);
  await check(await p);
  assert.deepEqual(requests,['full']);assert.ok(seen.at(-1)<data.length);
});
test('non-PDF downloads keep their original request flow',async t=>{
  const {get,pdf,requests}=await setup(t,'ignore');
  await check(await get({...pdf,type:'image/jpeg'}));
  assert.deepEqual(requests,['full']);
});
