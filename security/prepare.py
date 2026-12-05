"""Make the test copies used by attack2.mjs and attack3.mjs from dist/:
distevil/  every rule pack text carries an HTML/script payload, with fingerprints
           updated (as if an attacker controlled the repository)
disttamper/ one pack changed without updating its fingerprint
evil/      a page on another origin that tries to frame Haq"""
import json, hashlib, shutil, pathlib
here = pathlib.Path(__file__).parent
dist = here.parent / "dist"
for name in ("distevil", "disttamper", "evil"):
    shutil.rmtree(here / name, ignore_errors=True)
shutil.copytree(dist, here / "distevil"); shutil.copytree(dist, here / "disttamper"); (here / "evil").mkdir()
P = '"><img src=x id=pwn1 onerror="window.__pwn=1"><svg id=pwn2 onload="window.__pwn=2"></svg>'
SKIP = {"id", "url", "source", "email", "phone", "ref", "when", "path", "value", "op", "field", "sha256", "version", "module", "kind",
        "status", "action", "only_if", "facts", "words", "route_order", "watch", "apply_url", "info_url", "officer_list", "jurisdiction"}
def poison(x, k=None):
    if isinstance(x, dict): return {kk: (v if kk in SKIP else poison(v, kk)) for kk, v in x.items()}
    if isinstance(x, list): return [poison(v, k) for v in x]
    return x + P if isinstance(x, str) and k not in SKIP else x
m = json.loads((here / "distevil/manifest.json").read_text())
for e in m["packs"]:
    f = here / "distevil" / e["path"]
    raw = json.dumps(poison(json.loads(f.read_text())), ensure_ascii=False).encode()
    f.write_bytes(raw); e["sha256"] = hashlib.sha256(raw).hexdigest()
(here / "distevil/manifest.json").write_text(json.dumps(m))
(here / "distevil/evaltest.html").write_text('<!doctype html><title>t</title><body><script src="evaltest.js"></script></body>')
(here / "distevil/evaltest.js").write_text((here / "evaltest.js").read_text())
f = here / "disttamper/packs/report/india.json"; f.write_text(f.read_text().replace("Criminal intimidation", "Tampered law"))
(here / "evil/frame.html").write_text('<!doctype html><title>evil</title><iframe src="http://127.0.0.1:8801/report.html"></iframe><iframe src="http://127.0.0.1:8802/report.html"></iframe>')
print("ready")
