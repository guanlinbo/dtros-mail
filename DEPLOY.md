# 部署 DTROS Mail

## 静态文件

在源码根目录执行 `python build.py`，或者解压发布页中的静态文件包。只将静态文件放在站点根目录。建议使用独立域名，避免其他应用访问同源缓存。请使用 HTTPS，设置正确的 JS、CSS、SVG 和 Web Manifest MIME 类型。更新时先上传带内容指纹的文件，再更新首页、服务工作线程和版本文件。

## JMAP 对接

客户端使用 HTTP Basic 访问同源的 `GET /jmap/session`。上游需要验证账号并返回 JMAP Session JSON，包含 `capabilities`、`accounts`、`primaryAccounts` 和接口地址。如果服务器通过 `/.well-known/jmap` 提供会话，可在代理中将上述路径映射到该接口。

`apiUrl`、`uploadUrl`、`downloadUrl` 和可选的 `eventSourceUrl` 应返回本站的绝对 URL 或以 `/jmap/` 开头的路径。请在邮件服务器配置对外地址，保留上传和下载 URL 模板中的占位符。登录时会拒绝跨域地址。后端负责身份验证、二次验证策略、权限校验和访问限制。

下面是放入现有 Nginx HTTPS server 块的示例。假设本机 8080 端口已经提供相同路径的 JMAP 服务。请根据上游调整路径、端口和上传上限。

```nginx
root /srv/webmail/dist;
index index.html;
client_max_body_size 32m;

location ^~ /jmap/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Authorization $http_authorization;
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 1h;
}
location = /jmap {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Authorization $http_authorization;
    proxy_cache off;
}
location ~ ^/(index\.html|sw\.js|version\.json)$ {
    add_header Cache-Control "no-cache";
}
location / {
    try_files $uri $uri/ =404;
}
```

检查 Nginx 配置后再生效。先确认未登录请求无法读取邮件或附件，再使用自有测试账号检查登录、文件夹、阅读、保存草稿和发件身份。请求日志应避免记录认证头和邮件内容。部署前请自行审查权限、缓存、HTML 邮件渲染和服务器配置。

## 可选组件

- **PDF**。浏览器原生预览可以单独使用。要提前渲染首屏，可在同源 `/pdfjs-6.5.438/` 放置匹配版本的 pdfjs-dist，分别将 `build/pdf.min.mjs`、`build/pdf.worker.min.mjs` 命名为 `pdf.js`、`pdf.worker.js`，并复制 `cmaps/`、`standard_fonts/` 和对应许可证。服务器需支持附件的 HTTP Range 请求才能分段加速。仓库没有捆绑该第三方库。
- **辅助服务**。默认不调用 `extra()` 的后端。自行实现并认证相应接口后，可由服务器在 Session 顶层返回自定义字段 `"dtrosExtras": true`。客户端使用同源 `/extra/` 路径。不要将该路径转发到不受信任的服务。服务端必须独立检查每个请求的权限。管理入口还需 `"dtrosAdmin": true`，客户端显示条件不参与服务端鉴权。
- **个人头像**。可将 `POST /extra/profile/avatar` 的 JSON 请求交给 `avatar_request(conn, owner, payload)`。其中 `conn` 为 SQLite 连接，`owner` 必须取自已认证账号。函数返回 HTTP 状态码和 JSON 对象，支持 get、save、lookup、remove。原图为 144 × 144 RGB，默认不共享。开启共享时同域账号可查询 48 × 48 缩略图。

## 回退

保留上次完整构建的静态文件。回退时恢复对应版本的全部入口，确保资源仍在，检查首页和脚本不再引用错误版本。只对带内容指纹的静态文件使用长缓存，避免为入口沿用旧的预压缩文件。
