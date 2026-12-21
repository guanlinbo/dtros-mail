(() => {
  'use strict';
  const version = '__RELEASE__';
  const $ = selector => document.querySelector(selector);
  const form = $('#login-form');
  const error = $('#err');
  const button = $('#login-btn');
  let assets;

  function loadAssets() {
    return Promise.all(['css', 'js'].map(type => new Promise((resolve, reject) => {
      const css = type === 'css';
      const node = document.createElement(css ? 'link' : 'script');
      node.onload = resolve;
      node.onerror = () => reject(new Error('客户端加载失败，请刷新页面'));
      if (css) {
        node.rel = 'stylesheet';
        node.href = '/app.' + version + '.css';
      } else {
        node.src = '/app.' + version + '.js';
      }
      document.head.appendChild(node);
    })));
  }

  async function sessionFor(email, password) {
    if (!window.isSecureContext) throw new Error('请使用 HTTPS 打开邮箱');
    const bytes = new TextEncoder().encode(email + ':' + password);
    const response = await fetch('/jmap/session', {
      headers: {Authorization: 'Basic ' + btoa(String.fromCharCode(...bytes))},
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(30000)
    });
    if (response.status === 401 || response.status === 403) throw new Error('登录失败，请检查邮箱地址和密码');
    if (!response.ok) throw new Error('无法连接 JMAP 服务，请检查反向代理配置');
    const session = await response.json();
    if (!session.apiUrl || !session.capabilities?.['urn:ietf:params:jmap:mail']) {
      throw new Error('此服务器没有提供 JMAP Mail');
    }
    for (const name of ['apiUrl', 'uploadUrl', 'downloadUrl', 'eventSourceUrl']) {
      const value = session[name];
      if (!value) continue;
      const url = new URL(value, location.origin);
      if (url.origin !== location.origin || url.username || url.password ||
          !url.pathname.startsWith('/jmap/') && url.pathname !== '/jmap') {
        throw new Error('请将 JMAP 会话接口配置为本站 /jmap/ 下的地址');
      }
    }
    return session;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    error.style.display = 'none';
    button.disabled = true;
    button.textContent = '登录中…';
    try {
      const email = $('#email').value.trim().toLowerCase();
      const pass = $('#pass').value;
      const session = await sessionFor(email, pass);
      assets ??= loadAssets();
      await assets;
      if (window.__appVersion !== version) throw new Error('客户端版本不一致，请刷新页面');
      window.__auth = {email, pass};
      window.__session = session;
      $('#pass').value = '';
      $('#login').hidden = true;
      $('#login').style.display = 'none';
      $('#app').hidden = false;
      await window.__startApp();
    } catch (e) {
      $('#login').hidden = false;
      $('#login').style.display = '';
      $('#app').hidden = true;
      error.textContent = e.message || '登录失败';
      error.style.display = 'block';
    } finally {
      delete window.__auth;
      delete window.__session;
      button.disabled = false;
      button.textContent = '登录';
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', {updateViaCache: 'none'}).catch(() => {});
  }
})();
