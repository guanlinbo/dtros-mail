"""Isolated rendering fixture with synthetic mail, no external translation calls."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
root=Path(__file__).resolve().parent/'src'
fixture=r"""
S.email='demo@example.com';S.accountId='demo';S.identities=[{email:S.email}];
S.byRole={inbox:{id:'i',role:'inbox'},drafts:{id:'d',role:'drafts'},trash:{id:'t',role:'trash'}};
S.mailboxes=Object.values(S.byRole);S.curBox=S.byRole.inbox;
extra=async()=>({});jmap=async()=>{throw Error('offline')};checkInviteMail=()=>{};
let requests=0,bytes=0,models=0;
const subject='Fwd: Heads up! New terms for example.com';
const html='<html><head><style>.mail-template{color:red; padding:10px;display:flex}</style></head><body><div style="display:none">HIDDEN</div><table><tr><td><img src="https://example.com/badge.png"><p>Hello,</p><p>Greetings from the <b>Atlas</b> team.</p><p>The SPF record for <b>example.com</b> does not match the one in your DNS settings. Check your settings to avoid delivery issues.</p><p>Click <a href="https://example.com/help">here</a> to learn how to update your SPF records.</p><p>For help, contact <a href="mailto:support@example.com">support@example.com</a>.</p><p>Regards,<br>Atlas team.</p></td></tr></table></body></html>';
const branded='<html><head><style>.brand{background:#000;color:white}.card{background:#111;color:white;font:17px/1.6 Arial,sans-serif;padding:28px}.cta{background:#0782fa;border-radius:24px;display:inline-block;font-weight:bold;padding:6px 18px;color:white;text-decoration:none}</style></head><body><div class="gmail_quote"><div class="gmail_attr">---------- Forwarded message ---------<br>From: Atlas &lt;info@example.org&gt;<br>To: Tester</div><br><br><div style="display:none">HIDDEN</div><table class="brand" width="100%" cellspacing="0"><tr><td align="center"><table width="600" cellspacing="0"><tr><td class="card"><img height="1" width="1" src="https://example.org/track"><img src="https://example.com/logo.png" alt="Atlas" style="font-size:32px"><p>Hello,</p><p>Greetings from the <b>Atlas</b> team.</p><p>The SPF record for <b>example.com</b> does not match the one in your DNS settings. Check your settings to avoid delivery issues.</p><p>Click <a href="https://example.com/help">here</a> to learn how to update your SPF records.</p><p>For help, contact <a href="mailto:support@example.com">support@example.com</a>.</p><p>Regards,<br>Atlas team.</p><a class="cta" href="https://example.com/settings">Review settings</a></td></tr></table></td></tr></table></div></body></html>';
const sample={id:'1',from:[{name:'Atlas',email:'team@example.com'}],to:[{email:S.email}],subject,receivedAt:new Date().toISOString(),mailboxIds:{i:true},keywords:{$seen:true},textBody:[{partId:'A'}],htmlBody:[{partId:'A',type:'text/html'}],bodyValues:{A:{value:location.search==='?plainhtml'?html:branded}}};
const dict=['重要提示：请检查 【1】 的 SPF 记录','您好，','来自 Atlas 团队的问候。','域名 【1】 的 SPF 记录与 DNS 设置中的记录不一致。请检查相关配置，以免影响邮件正常送达。','点击此处了解如何更新 SPF 记录。','如需帮助，请联系 【1】。','此致，','Atlas 团队'];
dict[0]='【1】 的新条款';dict.push('查看设置');
Object.defineProperty(window,'LanguageDetector',{value:null});
Object.defineProperty(window,'Translator',{value:{create:async()=>{
  models++;
  return {translate:async text=>{
    requests++;bytes+=text.length;
    if(/<|HIDDEN|mail-template|display:|href=/i.test(text))throw Error('markup sent');
    const ret=text.split('\n').map((s,i)=>String(i+1)+'. '+dict[i]).join('\n');
    const status='翻译请求 '+requests+' 次，模型 '+models+' 个，输入 '+bytes+' 字符';
    document.getElementById('fixture-log').textContent=status;
    return ret;
  }}
}}});
renderShell();renderViews();S.sel=sample;$('#app').classList.add('reading-open');renderReading(sample);
const log=document.createElement('div');log.id='fixture-log';log.style='position:fixed;bottom:0;left:0;z-index:80;font-size:12px;background:#eef3fc;color:#345';document.body.append(log);
if(!mailPlainText(sample).includes('Greetings from the Atlas team.')||/HIDDEN|<|mail-template/.test(mailPlainText(sample)))throw Error('body failed');
"""
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0]=='/':
            content=(root/'index.html').read_text('utf8').split('</head>')[0]+'<link rel="stylesheet" href="/app.css"></head><body><div id="app"></div><script src="/app.js"></script></body></html>'
            mime='text/html'
        elif self.path=='/app.js':
            src=(root/'app.js').read_text('utf8')
            content=src[:src.rindex('})();')]+fixture+'})();'
            mime='application/javascript'
        elif self.path=='/app.css':
            content=(root/'app.css').read_text('utf8');mime='text/css'
        else:self.send_error(404);return
        data=content.encode()
        self.send_response(200);self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; form-action 'none'; img-src 'self' data:; frame-src 'self';")
        self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
print('Open http://127.0.0.1:18766/',flush=True)
ThreadingHTTPServer(('127.0.0.1',18766),Handler).serve_forever()
