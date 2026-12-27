"""Serve dist/ locally with Python only:  python serve.py [port]"""
import functools
import http.server
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parent / "dist"
if not (root / "index.html").exists():
    sys.exit("dist/ is missing: run  npm ci  and  npm run build  first")
port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
print(f"http://localhost:{port}")
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))).serve_forever()
