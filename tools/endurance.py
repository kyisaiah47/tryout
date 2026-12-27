"""Run after npm run build. Use a blank browser profile so demo scores stay separate."""
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import os
import shutil

base = Path(__file__).resolve().parent

class Logger(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/log':
            return self.send_error(404)
        sample = json.loads(self.rfile.read(min(int(self.headers['Content-Length']), 500)))
        print(json.dumps(sample), flush=True)
        self.send_response(204)
        self.end_headers()
        if sample.get('seconds', 0) >= 900:
            self.server.finished = True

with TemporaryDirectory() as temp:
    shutil.copytree(base.parent / os.environ.get('DIST', 'dist'), temp, dirs_exist_ok=True)
    for name in ('soak.js', 'watch.js'):
        shutil.copy(base / name, temp)
    os.chdir(temp)
    with open('index.html', 'a') as page:
        page.write('<script src="soak.js"></script><script src="watch.js"></script>')
    with HTTPServer(('127.0.0.1', 8783), Logger) as server:
        while not getattr(server, 'finished', False):
            server.handle_request()
