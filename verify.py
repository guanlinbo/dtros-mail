"""Build and test the exact static files used for deployment."""
from pathlib import Path
import gzip, json, subprocess, sys

root = Path(__file__).resolve().parent
def run(*args):
    subprocess.run(args, cwd=root, check=True)

run(sys.executable, 'build.py')
out = root / 'dist'
version = json.loads((out / 'version.json').read_text())['version']
for name in ['app.js','app.css','login.js','chunk-contacts.js','chunk-calendar.js','chunk-admin.js']:
    asset = out / name.replace('.', f'.{version}.')
    assert gzip.decompress(Path(str(asset)+'.gz').read_bytes()) == asset.read_bytes()
    assert b'__RELEASE__' not in asset.read_bytes()
    if name.endswith('.js'):
        run('node', '--check', str(asset))
run('node', '--check', str(out / 'sw.js'))
for name in ['index.html','sw.js']:
    assert f'login.{version}.js' in (out / name).read_text('utf8')
for suite in sorted(root.glob('test-*.cjs')):
    script = 'login' if suite.name == 'test-login.cjs' else 'app'
    run('node', suite.name, str(out / f'{script}.{version}.js'))
run(sys.executable, 'test_avatar.py')
