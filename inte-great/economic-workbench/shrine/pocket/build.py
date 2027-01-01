from pathlib import Path
import re,json,hashlib
HERE=Path(__file__).resolve().parent
ROOT=HERE/'root/FIRST-FRUIT-004'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def esc(s):return re.sub(r'</script',lambda m:'<\\/'+m.group(0)[2:],s,flags=re.I)
def js(p):return re.sub(r'^export\s+(?=(?:async\s+)?(?:function|const|let|class)\b)','',re.sub(r'^import .*?;\s*$','',p.read_text(),flags=re.M),flags=re.M)
g=ROOT/'graft/unfutures'
assert sha(g/'engine.mjs')=='5e0b9d8c121b01dc0eb75097ae75f0705efa35cede662c28907f6e756980153b'
assert sha(g/'generator.mjs')=='b1ad4da92ed0b1ac1c7919b67cd312c48b7bfe385c29ad5293bebe6487f3c9f4'
assert sha(ROOT/'runtime/engine.mjs')=='f54f8b18d47c37702b1411198a3cb680fa86ebe76ac1af2547039e30ac2ef437'
seed={'schema':'jubilee.pocket-shrine.seed/v1','rootDigest':'22de64e012d55f9fe67668ef91de88731607018cdeecbf0c2bab2f35f7d2e896','chain':[]}
root=json.loads((ROOT/'first-fruit-root.json').read_text())
def data(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
# GRAFT modules are scoped to a static wrapper, preserving executable function bodies.
native="const compilePossibilities=(()=>{"+js(g/'engine.mjs')+"\nreturn (()=>{"+js(g/'generator.mjs')+"\nreturn compilePossibilities;})();})();"
script="(()=>{"+native+"\n"+js(HERE/'src/pocket.mjs')+"\n"+(HERE/'src/ui.js').read_text()+"\n})();"
fragment='<style>'+(HERE/'src/style.css').read_text()+'</style><main id="shrine-app"></main><script id="shrine-root" type="application/json">'+data(root)+'</script><script id="shrine-seed" type="application/json">'+data(seed)+'</script><script>'+esc(script)+'</script>'
standalone='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>THE POCKET SHRINE</title><style>body{background:#132723;margin:0}</style></head><body>'+fragment+'</body></html>'
(HERE/'POCKET-SHRINE-005.html').write_text(standalone)
# Existing exact Multiverse 004 HTML remains byte-for-byte inside the 005 combined file except for the insertion.
m=HERE/'multiverse/GAME-LENS-004/GAME-LENS-004.html'
if not m.is_file():
    raise SystemExit(0)
old=m.read_text()
# Protect standalone template from HTML parser using JSON string encoded inside a plaintext script then set textContent via inline trusted script.
encoded=data(standalone)
prefix='<details open style="max-width:850px;margin:auto;color:white"><summary style="font:700 19px system-ui;padding:14px">⚔ Real boss · Pocket Shrine</summary><script id="shrine-template-json" type="application/json">'+encoded+'</script><script id="shrine-carrier-template" type="application/json"></script><script>document.getElementById("shrine-carrier-template").textContent=JSON.parse(document.getElementById("shrine-template-json").textContent)</script>'+fragment+'</details>'
# prior file ends </html>, insertion before it 
assert old.rstrip().endswith('</html>')
(HERE/'GAME-LENS-005.html').write_text(old[:old.rfind('</html>')]+prefix+'</html>')
