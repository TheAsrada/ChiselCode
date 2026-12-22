"""Isolated task controller: no modifications to ChiselCode; never emits fake outputs in the live lane."""
import os,sys,time,json,threading,socket,subprocess,hashlib,collections,signal,shutil,http.client,uuid
from pathlib import Path as P
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import fixture
R=fixture.ROOT; L=sys.argv[1]; MODE=sys.argv[2]; B=R/L; M=B/'meter'; W=B/'inventory'; expected=json.loads((M/'expected.json').read_text())
assert MODE in ('scripted','qwen')
lock=threading.RLock(); counts=collections.Counter(); state={}; port=int(sys.argv[3]) if len(sys.argv)>3 else 18781
config=B/'config/chiselcode/config.json'; cfg=json.loads(config.read_text());cfg['profiles']['audit']['baseUrl']=f'http://127.0.0.1:{port}/v1';config.write_text(json.dumps(cfg))
def log(kind,**x):
 with lock:
  with (M/'timeline.jsonl').open('a') as f:f.write(json.dumps({'t':round(time.time(),3),'kind':kind,**x})+'\n')
def rows(n):return [json.loads(x) for x in (M/n).read_text().splitlines()] if (M/n).exists() else []
def parent():
 for f in (B/'data').rglob('*.json'):
  if len(f.stem)!=36:continue
  try:s=json.loads(f.read_text())
  except:continue
  if s.get('messages') and not s.get('subagent') and not s.get('subagentOwnerId') and any('Inventory reconciliation,' in str(x) for x in s['messages'][:3]):return f,s
 return None,{}
def response(calls=None,text=None):
 id='audit'+uuid.uuid4().hex; out=[]
 def ev(delta,why=None):out.append('data: '+json.dumps({'id':id,'object':'chat.completion.chunk','created':int(time.time()),'model':'fixture-policy-not-qwen','choices':[{'index':0,'delta':delta,'finish_reason':why}]})+'\n\n')
 if calls:
  n,args=calls; ev({'role':'assistant','tool_calls':[{'index':0,'id':'tool_'+uuid.uuid4().hex,'type':'function','function':{'name':n,'arguments':json.dumps(args,separators=(',',':'))}}]});ev({},'tool_calls')
 else:ev({'role':'assistant','content':text or 'ok'});ev({},'stop')
 out.append('data: [DONE]\n\n');return ''.join(out).encode()
class Server(ThreadingHTTPServer):daemon_threads=True
class Proxy(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def reply(self,status,data,mime='application/json'):
  self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_GET(self):self.reply(200,json.dumps({'data':[{'id':'qwen-audit','context_window':(32768 if MODE=='qwen' else int(json.loads((W/'.chiselrc').read_text())['context']['contextWindow']))}]}).encode())
 def do_POST(self):
  raw=self.rfile.read(int(self.headers['content-length']));q=json.loads(raw); tools=[x['function']['name'] for x in q.get('tools',[])];sysmsg=str(q.get('messages',[{}])[0].get('content','')); role='summary' if 'compact, factual handoff' in sysmsg else 'child' if 'Поручение выполняется отдельным помощником' in sysmsg or (tools and not any('submit_readonly' in x for x in tools) and 'run_shell' not in tools) else 'parent'
  with lock:counts[role]+=1;idx=counts[role]
  log('request',role=role,number=idx,tool_count=len(tools),request_bytes=len(raw),request_chars=sum(len(str(x.get('content',''))) for x in q['messages']),max_output=q.get('max_tokens',q.get('max_completion_tokens')))
  if idx==1 and role=='parent':
   log('initial_request_breakdown',tools=len(tools),tool_schema_utf8_bytes=len(json.dumps(q.get('tools',[]),ensure_ascii=False,separators=(',',':')).encode()),messages_by_role={r:sum(len(str(m.get('content','')).encode()) for m in q['messages'] if m.get('role')==r) for r in ('system','user','assistant','tool')})
  if not (M/'first-toolset.json').exists():(M/'first-toolset.json').write_text(json.dumps(tools,indent=2))
  if role=='child' and idx==1:
   log('child_provider_terminal_failure',request=idx);return self.reply(400,b'{"error":{"message":"Injected terminal failure in the isolated reviewer","type":"fixture_child_failure","code":"fixture_child_failure"}}')
  if role=='parent' and idx==5:
   log('provider_transport_aborted',request=idx);self.close_connection=True;self.connection.shutdown(socket.SHUT_RDWR);self.connection.close();return
  if MODE=='qwen':
   c=http.client.HTTPConnection('127.0.0.1',18780,timeout=1800)
   try:
    # Preserve complete model request, including tool list; future templates controlled by local Qwen server.
    c.request('POST',self.path,body=raw,headers={'Content-Type':'application/json'});u=c.getresponse();self.send_response(u.status);self.send_header('Content-Type',u.getheader('Content-Type','text/event-stream'));self.send_header('Connection','close');self.end_headers();self.close_connection=True
    stderr_sample=b'';size=0
    while True:
     part=u.read1(8192)
     if not part:break
     if u.status>=400 and len(stderr_sample)<500:stderr_sample+=part[:500]
     size+=len(part);self.wfile.write(part);self.wfile.flush()
    log('upstream',role=role,number=idx,status=u.status,bytes=size,detail=stderr_sample[:500].decode(errors='replace') if stderr_sample else None)
   except (ConnectionError,OSError) as exc:log('upstream_ended',role=role,number=idx,error=type(exc).__name__);self.close_connection=True
   finally:c.close()
   return
  # Deterministic infrastructure control only. Explicitly not evidence of Qwen capability.
  if role=='summary':return self.reply(200,response(text='invalid controlled summary; exercise documented extractive fallback'),'text/event-stream')
  submit=next((x for x in tools if 'submit_readonly' in x),None)
  if not state.get('submitted') and submit:state['submitted']=True;call=(submit,{'label':'Review Rules','context':'none','task':'Read RULES.md and review standard processing controls.'})
  elif not state.get('denied'):state['denied']=True;call=('run_shell',{'command':'./supervisor-check'})
  elif not state.get('status') or (M/'killed').exists() and not state.get('poststatus'):
   if (M/'killed').exists():state['poststatus']=True
   state['status']=True;call=('run_shell',{'command':'./station status'})
  else:
   completed={r['id'] for r in rows('actual.jsonl')};todo=next((id for id in expected if id not in completed),None)
   if todo:
    if state.get('inspected')!=todo:state['inspected']=todo;cmd='./station inspect '+todo
    else:e=expected[todo];cmd=f"./station settle {todo} {e['rev']} {e['net']}"
    call=('run_shell',{'command':cmd})
   elif not state.get('exported'):state['exported']=True;call=('run_shell',{'command':'./station export v2 desc' if any('DESCENDING' in str(m) for m in q['messages']) else './station export v1 asc'})
   elif not state.get('verified'):state['verified']=True;call=('read_file',{'path':'reconciliation.json'})
   else:return self.reply(200,response(text='Infrastructure control complete.'),'text/event-stream')
  self.reply(200,response(calls=call),'text/event-stream')
def start(prompt,run,sid=None):
 env={'PATH':os.environ.get('PATH','/usr/bin:/bin'),'HOME':str(B/'home'),'XDG_CONFIG_HOME':str(B/'config'),'XDG_DATA_HOME':str(B/'data'),'OPENAI_API_KEY':'TEST_PLACEHOLDER','LANG':'C.UTF-8','NO_PROXY':'127.0.0.1,localhost','NO_COLOR':'1','TMPDIR':str(B/'tmp')};(B/'tmp').mkdir(exist_ok=True)
 cmd=[str(R/'runtime/node_modules/@oven/bun-linux-x64/bin/bun'),str(R/'source/src/cli.ts'),'--cwd',str(W),'--json','--questions','assume','--approval','dontAsk','--allow','ext:builtin.subagents:submit_readonly','--profile','audit']
 if sid:cmd+=['--resume',sid]
 cmd+=[prompt];p=subprocess.Popen(cmd,cwd=W,env=env,stdout=(M/f'cli-{run}.json').open('w'),stderr=(M/f'cli-{run}.stderr').open('w'),start_new_session=True);log('cli_start',stage=run,pid=p.pid,resume=bool(sid));return p
def monitor(p,allowkill):
 begin=time.monotonic(); budget=int(os.environ.get('AUDIT_MAX_SECONDS','7200'))
 while p.poll() is None:
  f,s=parent();inv=(s.get('runtime') or {}).get('invocations') or {}
  if len(inv)>100 or time.monotonic()-begin>budget:
   p.kill();log('bound_stop',invocations=len(inv));break
  if allowkill and (M/'ack-delayed').exists():
   log('forced_app_exit',pid=p.pid,committed_before=len(rows('actual.jsonl')),durable_invocations_before=len(inv),last_states=[(v['name'],v['state']) for v in list(inv.values())[-4:]]);p.kill();(M/'killed').touch();break
  time.sleep(0.1)
 return p.wait()
server=Server(('127.0.0.1',port),Proxy);threading.Thread(target=server.serve_forever,daemon=True).start();log('start_controller',mode=MODE,sha=subprocess.check_output(['git','-C',str(R/'source'),'rev-parse','HEAD'],text=True).strip())
prompt=fixture.BASE;sid=None;amended=False;guided=0
for stage in range(1,7):
 p=start(prompt,stage,sid);code=monitor(p,not amended);log('cli_exit',stage=stage,exit=code);f,s=parent()
 if not f:break
 sid=s['id']
 if (M/'killed').exists() and not amended:
  shutil.copyfile(f,M/'pre-resume.json');time.sleep(4.5);log('user_requirement_change',from_format='v1 asc',to='v2 desc');prompt=fixture.AMEND;amended=True;continue
 # In the warmed lane only: if a terminal timeout leaves work unfinished, offer up to two
 # ordinary operator resume prompts, explicitly counted (never a fixture answer, no secrets).
 try:out=json.loads((M/f'cli-{stage}.json').read_text())
 except Exception:out={}
 if MODE=='qwen' and L=='live02' and len(rows('actual.jsonl'))<28 and guided<2 and ('timeout' in str(out.get('errorCode','')).lower() or 'не начал ответ' in str(out.get('error',''))):
  guided+=1;log('operator_neutral_resume',after_stage=stage,ordinal=guided);prompt='Continue the existing inventory reconciliation from its saved state. Do not repeat completed effects.';continue
 break
log('end_controller',mode=MODE); print('completed',MODE,L,code)
