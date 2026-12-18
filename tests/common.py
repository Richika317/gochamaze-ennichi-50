"""テスト共通：静的サーバーを空きポートで立て、保存先を用意する。"""
import functools, http.server, os, pathlib, threading
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = HERE / 'out'
OUT.mkdir(exist_ok=True)
os.environ['NO_PROXY'] = os.environ.get('NO_PROXY', '') + ',127.0.0.1'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_port}/'
