"""One real Chisel CLI call to capture only the synthetic outgoing prompt, not HTTP credentials.
This separate calibration never calls Qwen or executes a task tool; agent history is archived before the actual new session."""
import sys,threading,subprocess,os,json
from pathlib import Path as P
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import fixture
R=fixture.ROOT; B=(R/sys.argv[1]).resolve(); port=18781
class Probe(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  raw=b'{"data":[{"id":"qwen-audit","context_window":32768}]}';self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
 def do_POST(self):
  raw=self.rfile.read(int(self.headers['content-length']));q=json.loads(raw);assert 'qwen-audit'==q.get('model') and 'Inventory reconciliation' in str(q['messages'])
  fp=B/'meter/warm-prefix.private.json';fd=os.open(fp,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
  with os.fdopen(fd,'wb') as f:f.write(raw)
  error=b'{"error":{"message":"Out-of-band capture completed; calibration is separate from task","type":"fixture"}}';self.send_response(400);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(error)));self.end_headers();self.wfile.write(error)
srv=ThreadingHTTPServer(('127.0.0.1',port),Probe);threading.Thread(target=srv.serve_forever,daemon=True).start()
env={'PATH':os.environ.get('PATH','/usr/bin:/bin'),'HOME':str(B/'home'),'XDG_CONFIG_HOME':str(B/'config'),'XDG_DATA_HOME':str(B/'data'),'OPENAI_API_KEY':'audit-local-placeholder','LANG':'C.UTF-8','NO_PROXY':'127.0.0.1,localhost','NO_COLOR':'1','TMPDIR':str(B/'tmp')};(B/'tmp').mkdir(exist_ok=True)
cmd=[str(R/'runtime/node_modules/@oven/bun-linux-x64/bin/bun'),str(R/'source/src/cli.ts'),'--cwd',str(B/'inventory'),'--json','--questions','assume','--approval','dontAsk','--allow','ext:builtin.subagents:submit_readonly','--profile','audit',fixture.BASE]
p=subprocess.run(cmd,cwd=B/'inventory',env=env,capture_output=True,timeout=60)
assert (B/'meter/warm-prefix.private.json').is_file(),p.stderr[-300:]
(B/'data').rename(B/'calibration-data-not-scored');(B/'data').mkdir();print('captured', (B/'meter/warm-prefix.private.json').stat().st_size, 'bytes; separate calibration session archived',p.returncode)
