# Serves dist/ with the same headers as production (_headers), or none. A block applies to a path when its pattern
# matches ("/*" everything, "/x/*" a folder, "/x" or "/x.html" one page); a "! Name" line drops that header from the
# blocks before it, like Cloudflare Pages does.
import http.server, sys, os, functools
root, port, mode = sys.argv[1], int(sys.argv[2]), sys.argv[3]
BLOCKS = []
if mode == "prod":
    cur = None
    for line in open(os.path.join(root, "_headers")):
        if not line.strip() or line.lstrip().startswith("#"): continue
        if not line.startswith(" "): cur = (line.strip(), []); BLOCKS.append(cur); continue
        s = line.strip()
        if s.startswith("!"): cur[1].append(("!", s[1:].strip(), None))
        else: k, v = s.split(":", 1); cur[1].append(("+", k.strip(), v.strip()))
def match(pat, path):
    if pat.endswith("*"): return path.startswith(pat[:-1])
    return path == pat
def headers_for(path):
    path = path.split("?")[0].split("#")[0]; H = {}
    for pat, items in BLOCKS:
        if not match(pat, path): continue
        for op, k, v in items:
            if op == "!": H.pop(k, None)
            else: H[k] = v
    return H
class S(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        for k, v in headers_for(self.path).items(): self.send_header(k, v)
        super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(S, directory=root)).serve_forever()
