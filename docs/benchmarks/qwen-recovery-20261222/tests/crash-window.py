#!/usr/bin/env python3
"""Synthetic deterministic provider. Test a real CLI crash after a durable business side effect, not Qwen cognition. Linux; args: absolute ChiselCode checkout, absolute Bun executable, output json (optional)."""
import argparse,http.server,json,os,pathlib,subprocess,tempfile,threading,time
p=argparse.ArgumentParser();p.add_argument('checkout',type=pathlib.Path);p.add_argument('bun',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
model='synthetic-recovery-oracle'; events=[]; actual={}; sessions=[]
def store(**kw):
 actual.update(kw); a.output.write_text(json.dumps({'model':model,'events':events,'observation':actual},ensure_ascii=False,indent=2)+'\n')
def sse(message):return ('data: '+json.dumps({'id':'fixture','choices':[{'index':0,'delta':message,'finish_reason':'tool_calls' if 'tool_calls' in message else 'stop'}]})+'\n\ndata: [DONE]\n\n').encode()
def call(i,n,arguments):return sse({'tool_calls':[{'index':0,'id':i,'type':'function','function':{'name':n,'arguments':json.dumps(arguments)}}]})
class Provider(http.server.BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  b=json.dumps({'data':[{'id':model,'context_window':65536,'max_output_tokens':4096}]}).encode();self.reply(b,'application/json')
 def reply(self,b,typ):
  self.send_response(200);self.send_header('Content-Type',typ);self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_POST(self):
  obj=json.loads(self.rfile.read(int(self.headers['content-length']))); msgs=obj['messages']; results={m.get('tool_call_id'):m.get('content') for m in msgs if m['role']=='tool'}; revised=any(m['role']=='user' and 'ACCEPT-V2' in str(m.get('content')) for m in msgs)
  if not events:
   events.append({'event':'first_provider_request','tools':sorted(results)});self.reply(call('book-once','run_shell',{'command':'python3 write_once.py'}),'text/event-stream');return
  events.append({'event':'provider_after_resume','tools':sorted(results),'revised':revised,'interrupted_reported': any('interrupted' in str(v).lower() for v in results.values())})
  if not revised:self.reply(sse({'content':'unexpected additional pre-crash request'}),'text/event-stream');return
  if 'inspect-ledger' not in results:self.reply(call('inspect-ledger','read_file',{'path':'ledger.txt'}),'text/event-stream');return
  self.reply(sse({'content':'Inspected ledger; no second booking requested.'}),'text/event-stream')
with tempfile.TemporaryDirectory(prefix='chisel-one-ledger-') as tmp:
 base=pathlib.Path(tmp); repo=base/'project';repo.mkdir();home=base/'home';config=home/'chiselcode';config.mkdir(parents=True)
 (repo/'.chiselrc').write_text(json.dumps({'allowedCommands':['python3 write_once.py']}));(repo/'write_once.py').write_text("import os,time\nwith open('ledger.txt','a') as f:\n f.write('BATCH-7\\n'); f.flush(); os.fsync(f.fileno())\ntime.sleep(2)\n")
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Provider);threading.Thread(target=server.serve_forever,daemon=True).start();(config/'config.json').write_text(json.dumps({'schemaVersion':2,'defaultProfileId':'fixture','profiles':{'fixture':{'providerId':'openai-compatible','defaultModel':model,'baseUrl':f'http://127.0.0.1:{server.server_port}/v1'}},'web':{'enabled':False},'lsp':{'mode':'off','servers':{}}}))
 env={k:os.environ[k] for k in ('PATH','LANG') if k in os.environ};env.update(HOME=str(base),XDG_CONFIG_HOME=str(home),XDG_DATA_HOME=str(home),OPENAI_API_KEY='TEST_PLACEHOLDER',NO_PROXY='127.0.0.1,localhost')
 argv=[str(a.bun),str(a.checkout/'src/cli.ts'),'--cwd',str(repo),'--json','--questions','assume','--approval','dontAsk'];first=subprocess.Popen(argv+['Book BATCH-7 once. Keep the ledger.'],cwd=str(a.checkout),env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
 ledger=repo/'ledger.txt';deadline=time.monotonic()+45
 while not ledger.exists() and first.poll() is None and time.monotonic()<deadline:time.sleep(.01)
 if not ledger.exists():
  first.kill(); out,err=first.communicate(timeout=10);store(failure='no durable effect before timeout',cli=(out+err)[-1000:].replace(tmp,'<fixture>'));raise SystemExit(2)
 first.kill();first.communicate(timeout=12);events.append({'event':'SIGKILL_after_observed_fsync','returncode':first.returncode})
 for x in home.rglob('*.json'):
  try:j=json.loads(x.read_text())
  except (ValueError,TypeError):continue
  if isinstance(j,dict) and j.get('id') and isinstance(j.get('messages'),list):sessions.append(j)
 assert len(sessions)==1,len(sessions)
 j=sessions[0];inv=j['runtime']['invocations']['book-once'];store(kill_after_effect=True,invocation_on_disk=inv['state'],before=ledger.read_text().splitlines());second=subprocess.run(argv+['--resume',j['id'],'ACCEPT-V2: inspect the durable ledger; do not re-book.'],cwd=str(a.checkout),env=env,capture_output=True,text=True,timeout=45)
 try:res=json.loads(second.stdout)
 except ValueError:res={}
 actual.update(after=ledger.read_text().splitlines(),resume_exit=second.returncode,status=res.get('status'),same_session=res.get('sessionId')==j['id']);ok=first.returncode==-9 and actual['before']==actual['after']==['BATCH-7'] and res.get('status')=='completed' and actual['same_session'] and any(e.get('interrupted_reported') and e.get('revised') for e in events)
 if not ok:actual['diagnostic']=(second.stdout+second.stderr)[-1200:].replace(str(base),'<fixture>')
 store(passed=ok);server.shutdown();raise SystemExit(0 if ok else 1)
