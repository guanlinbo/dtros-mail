# DTROS Mail

中文 JMAP 网页邮箱客户端，提供会话阅读、富文本写信、附件预览和本地翻译。桌面和手机均可使用。原生 JavaScript、CSS 和 HTML，构建只需要 Python 标准库。

[在线体验](https://webmail.dtros.com) · [快速体验](#快速体验) · [部署](#部署到自己的服务器) · [测试](#开发与测试) · [MIT 许可证](LICENSE)

> 🌐 **在线体验：[webmail.dtros.com](https://webmail.dtros.com)** —— 欢迎体验真实运行的 DTROS Mail，注册账号即可收发邮件。

## 预览

以下为真实前端界面截图（模拟数据）。

### 收件箱

![DTROS Mail 收件箱](docs/preview-inbox.png)

### 会话阅读

![DTROS Mail 会话阅读](docs/preview-thread.png)

### 管理后台

![DTROS Mail 管理后台](docs/preview-admin.png)

## 快速体验

安装 Python 3.10 或更高版本，下载并解压[源码包](https://github.com/guanlinbo/dtros-mail/archive/refs/heads/main.zip)，在解压后的项目目录运行下面的命令。也可以使用 Git 下载。

```sh
git clone https://github.com/guanlinbo/dtros-mail.git
cd dtros-mail
python demo.py
```

如果已经下载了 ZIP，只需在项目目录执行 `python demo.py`。部分系统使用 `python3`。

打开 [本地演示](http://127.0.0.1:18767/)，可以看到 18 封模拟邮件。点击发件人旁的数字展开列表，点击主题阅读会话。演示只绑定本机，无需账号，不会收发真实邮件。请勿输入真实邮件内容。按 Ctrl+C 停止服务。

单独运行 `python preview-translation.py` 并打开 [翻译演示](http://127.0.0.1:18766/)，可通过模拟翻译器检查 HTML 表格、按钮、双语对照和原文切换。

## 功能与依赖

| 功能 | 使用条件 |
| --- | --- |
| 会话、分类、搜索、星标、标签与草稿 | JMAP Mail。会话在当前分类或视图已载入的邮件中分组，优先使用服务器会话编号，也会合并同主题、同发件人及相同收件和抄送列表的通知 |
| 富文本写信、收件人联想与附件 | 发信需要 JMAP Submission、发信身份、草稿箱和已发送文件夹。定时及撤销发送取决于服务器声明的延迟发送能力 |
| PDF 预览 | 默认使用浏览器阅读器。可选的 PDF.js 和分段下载配置见 [部署说明](DEPLOY.md) |
| 本地翻译 | 浏览器提供 Translator API 及对应语言模型。支持翻译成简体中文，无法翻译时保留原文 |
| 联系人、日历、过滤器 | 取决于后端提供的 JMAP 扩展与数据模型 |
| 头像、管理面板、AI、远程图片代理、云盘等 | 需要自建辅助接口，默认关闭。部分入口仍可见，未接入时不可用 |

## 部署到自己的服务器

此仓库提供网页客户端和头像存储示例。真实收发邮件需要已有的 JMAP 邮件服务器，完整辅助服务、邮箱注册、SMTP、DNS 和邮件投递服务不包含在仓库内。仅有 IMAP 或 SMTP 地址无法直接登录。

```sh
python build.py
```

将 `dist/` 内的文件部署到独立的 HTTPS 站点根目录，同源代理 `/jmap/`。详见 [部署说明](DEPLOY.md)。请先使用测试账号验证你的服务器兼容性。公开版使用同源 HTTP Basic 登录，刷新页面需重新登录，密码不写入浏览器存储。离线邮件缓存、发件队列和偏好设置可能保留在当前浏览器，请勿在共享设备上使用。

## 开发与测试

安装 Python 3.10+ 和 Node.js 22+，无需安装 npm 或 pip 依赖。

```sh
python verify.py
```

此命令重新构建，核对压缩文件和入口版本，检查脚本语法，并执行登录、会话、翻译、写信、PDF 和头像测试。使用模拟数据和本地 HTTP 服务，不需要真实邮箱。

- `src/` 包含完整前端源文件，`app.js` 为主应用，联系人、日历和管理页面按需加载。
- `build.py` 根据源文件内容生成版本号、静态资源和 gzip 副本。
- `avatar_store.py` 是可选的 SQLite 头像存储函数，需由已认证的后端调用。

欢迎提交 Issue 和 Pull Request。请使用模拟数据复现问题，避免上传真实邮件、账号密码、验证码、访问令牌和含个人信息的截图。

## License

[MIT](LICENSE) · DTROS Mail contributors
