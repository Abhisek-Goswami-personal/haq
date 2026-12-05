# Serves dist/ with the same headers as production (_headers "/*" block), or none.
import http.server, sys, os, functools
root, port, mode = sys.argv[1], int(sys.argv[2]), sys.argv[3]
H = {}
if mode == "prod":
    blk = None
    for line in open(os.path.join(root, "_headers")):
        if not line.strip(): continue
        if not line.startswith(" "): blk = line.strip(); continue
        if blk == "/*":
            k, v = line.strip().split(":", 1); H[k.strip()] = v.strip()
class S(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        for k, v in H.items(): self.send_header(k, v)
        super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(S, directory=root)).serve_forever()
