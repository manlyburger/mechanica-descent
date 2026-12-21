#!/usr/bin/env python3
"""Take pictures of a page at tablet, phone and phone-landscape size, so a change can be looked at before it is called done.
   python3 tools/look.py <page.html[?query]> [name] [--js "code to run first"] [--wait seconds]
Serves dist/ itself. Pictures go to look/ (not committed). Prints page errors. Needs Python Playwright and Chrome."""
import argparse, functools, http.server, os, shutil, threading
from playwright.sync_api import sync_playwright

a = argparse.ArgumentParser(); a.add_argument('page'); a.add_argument('name', nargs='?', default='look')
a.add_argument('--js', default=''); a.add_argument('--wait', type=float, default=4)
a = a.parse_args()
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); out = os.path.join(root, 'look'); os.makedirs(out, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(root, 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
chrome = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for size, w, h in (('tablet', 1180, 820), ('phone', 390, 844), ('phone-wide', 844, 390)):
        page = b.new_context(viewport={'width': w, 'height': h}, has_touch=True).new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        r = page.goto(f'http://127.0.0.1:{srv.server_port}/{a.page}', wait_until='load')
        if r and r.status >= 400: errs.append(f'HTTP {r.status}: no such page in dist/')
        page.wait_for_timeout(1000)
        if a.js: page.evaluate(a.js)
        page.wait_for_timeout(int(a.wait * 1000))
        path = os.path.join(out, f'{a.name}-{size}.png'); page.screenshot(path=path)
        print(os.path.relpath(path, root), 'errors:', errs or 'none'); bad += len(errs)
    b.close()
raise SystemExit(1 if bad else 0)
