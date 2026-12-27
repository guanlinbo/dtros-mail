"""Build the static client with the Python standard library."""
from pathlib import Path
import gzip
import hashlib
import json

root = Path(__file__).resolve().parent
src = root / 'src'
out = root / 'dist'
out.mkdir(exist_ok=True)
files = ['index.html', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'login.js',
         'app.css', 'app.js', 'chunk-admin.js', 'chunk-admin.css', 'chunk-calendar.js', 'chunk-contacts.js']
data = {name: (src / name).read_bytes() for name in files}
version = hashlib.sha256(b'\0'.join(data.values())).hexdigest()[:16]
for name, raw in data.items():
    packed = raw.replace(b'__RELEASE__', version.encode())
    fingerprint = name.endswith(('.js', '.css')) and name != 'sw.js'
    target = out / (name.replace('.', f'.{version}.') if fingerprint else name)
    target.write_bytes(packed)
    if fingerprint:
        (out / (target.name + '.gz')).write_bytes(gzip.compress(packed, mtime=0))
(out / 'version.json').write_text(json.dumps({'version': version}), encoding='utf8')
print(f'DTROS Mail {version} built in {out}')
