import hashlib,json,pathlib,subprocess,sys,zipfile,os
root=pathlib.Path(__file__).resolve().parent;os.chdir(root)
pin=json.loads(pathlib.Path('CAPSULE-PIN.json').read_text())
raw=pathlib.Path('FRUIT-EXCHANGE-011-PUBLIC-CAPSULE.zip')
assert raw.stat().st_size==pin['bytes'] and hashlib.sha256(raw.read_bytes()).hexdigest()==pin['sha256']
with zipfile.ZipFile(raw) as z:
 m=z.read('PUBLIC-MANIFEST.json');assert hashlib.sha256(m).hexdigest()==pin['manifestSha256']
 manifest=json.loads(m);assert len(manifest)==pin['publicSourceMembers'] and set(z.namelist())==set(manifest)|{'PUBLIC-MANIFEST.json'}
 for n,h in manifest.items():
  p=pathlib.PurePosixPath(n);assert not p.is_absolute() and '..' not in p.parts
  assert hashlib.sha256(z.read(n)).hexdigest()==h
  z.extract(n,'inherited')
 z.extract('PUBLIC-MANIFEST.json','inherited')
proof=json.loads(pathlib.Path('inherited/PROOF-PIN.json').read_text())
r=subprocess.check_output(['node','replay.mjs','SUCCESSION-PROOF.json',proof['target']],cwd='inherited',text=True).strip()
assert r==proof['result']
print('PASS exact public source closure and native signed succession proof')
