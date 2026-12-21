const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync(process.argv[2] || 'src/login.js', 'utf8');

async function runLogin(session, status = 200) {
  const fields = {}, scripts = [];
  let submit, started = false;
  const document = {
    querySelector(selector) {
      return fields[selector] ??= {style: {}, addEventListener(type, cb) {submit = cb}};
    },
    createElement() {return {}},
    head: {appendChild(el) {scripts.push(el.src || el.href); el.onload()}}
  };
  const window = {isSecureContext: true, __appVersion: src.match(/const version = '([^']+)'/)[1],
    __startApp() { started = true; assert.equal(window.__auth.email, 'user@example.org') }};
  const fetch = async (url, opts) => {
    assert.equal(url, '/jmap/session');
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.cache, 'no-store');
    return {ok: status === 200, status, json: () => session};
  };
  vm.runInNewContext(src, {window, document, navigator: {}, fetch, location: {origin: 'https://example.org'},
    URL, TextEncoder, AbortSignal, btoa});
  document.querySelector('#email').value = 'User@Example.org';
  document.querySelector('#pass').value = 'fixture';
  await submit({preventDefault() {}});
  return {fields, window, started, scripts};
}

const session = {capabilities: {'urn:ietf:params:jmap:mail': {}}, apiUrl: '/jmap/',
  uploadUrl: 'https://example.org/jmap/upload/{accountId}/',
  downloadUrl: '/jmap/download/{accountId}/{blobId}/{name}?type={type}'};

test('local JMAP loads both assets and clears temporary login fields', async () => {
  const data = await runLogin(session);
  assert.ok(data.started);
  assert.equal(data.fields['#pass'].value, '');
  assert.equal(data.scripts.length, 2);
  assert.equal(data.window.__auth, undefined);
});
test('rejects external session endpoints before launching the client', async () => {
  for (const name of ['apiUrl','uploadUrl','downloadUrl','eventSourceUrl']) {
    const data = await runLogin({...session, [name]: 'https://other.example/jmap/'});
    assert.equal(data.started, false);
    assert.match(data.fields['#err'].textContent, /本站/);
  }
});
test('invalid credentials never launch the client', async () => {
  const data = await runLogin({}, 401);
  assert.deepEqual(data.scripts, []);
  assert.match(data.fields['#err'].textContent, /登录失败/);
});
