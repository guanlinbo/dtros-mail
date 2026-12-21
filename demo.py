"""Local fake mailbox for testing grouped rows and reading. No network or real mail."""
from pathlib import Path
fixture=r"""
S.email='demo@example.com';S.accountId='demo';S.identities=[{email:S.email}];
S.byRole={inbox:{id:'i',name:'收件箱',role:'inbox'},drafts:{id:'d',role:'drafts'},trash:{id:'t',role:'trash'}};
S.mailboxes=Object.values(S.byRole);S.curBox=S.byRole.inbox;S.cat='updates';
extra=async()=>({});checkInviteMail=()=>{};loadMailboxes=async()=>{};
const sample=(i,n,subject,preview,from='DTROS Mail',mail='welcome@example.com')=>({
 id:'m'+i,threadId:'thread'+i,from:[{name:from,email:mail}],to:[{email:S.email}],subject,preview,
 receivedAt:new Date(Date.now()-n*60000).toISOString(),mailboxIds:{i:true},keywords:i===3?{}:{$seen:true}
});
S.mails=[sample(1,3,'DTROS 注册验证码','这是第四封测试通知，十分钟内有效。'),
 sample(2,8,'DTROS 注册验证码','这是第三封测试通知，十分钟内有效。'),
 sample(3,10,'DTROS 注册验证码','这是第二封测试通知，十分钟内有效。'),
 sample(4,11,'DTROS 注册验证码','这是第一封测试通知，十分钟内有效。'),
 sample(5,15,'DTROS Mail 密码重置验证码','这是一封密码重置测试邮件，新请求将替代之前的请求。'),
 sample(6,20,'DTROS Mail 密码重置验证码','这是上一次密码重置请求的通知。'),
 sample(7,37,'登录提醒','建议定期检查账号登录记录。','账户安全团队','notify@other.example'),
 sample(8,45,'登录提醒','您的账号有新的登录活动。'),
 sample(9,65,'DTROS 注册验证码','来自不同发件人的同主题测试。','账户中心','notify@another.example'),
 ...Array.from({length:9},(_,i)=>sample(10+i,75-i,'安全验证码','长会话第 '+(i+1)+' 封演示通知。'))
];
S.total=S.mails.length;S.totalKnown=true;
jmap=async calls=>calls.map(([method,data])=>{
  if(method==='Email/get')return {list:data.ids.map(id=>{
    const row=S.mails.find(m=>m.id===id);
    return {...row,textBody:[{partId:'t'}],bodyValues:{t:{value:'您好，\n\n'+row.preview+'\n\n此为本地演示，不含真实验证码。'}}};
  })};
  if(method==='Email/set'&&data.update)return {updated:data.update};
  throw new Error('演示邮箱禁止实际操作');
});
renderShell();renderViews();S.threadMode=conversationDefault(localStorage.getItem('dtros-thread-'+S.email));syncConversationButton();renderList();
"""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
root=Path(__file__).resolve().parent/'src'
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
print('Open http://127.0.0.1:18767/',flush=True)
ThreadingHTTPServer(('127.0.0.1',18767),Handler).serve_forever()
