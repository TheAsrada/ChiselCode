"""Run only the audit client passed on the command line in same namespace as loopback Qwen."""
import json,os,signal,subprocess,sys,time,urllib.request
from pathlib import Path
w=Path(__file__).parent.resolve()
suffix=f"{int(time.time())}-{os.getpid()}"
if len(sys.argv)<2:raise SystemExit("usage: with-provider.py <local audit client> [args]")
# base URL and alias are identical across each fresh isolated provider session.
env=dict(os.environ);env.update(NO_PROXY="localhost,127.0.0.1",no_proxy="localhost,127.0.0.1")
with (w/f"server32-{suffix}.log").open("w") as log:
 p=subprocess.Popen([sys.executable,"-u",str(w/"serve32.py")],env=env,stdout=log,stderr=subprocess.STDOUT)
 try:
  for i in range(120):
   if p.poll() is not None:raise SystemExit(f"provider exit {p.returncode}; see server32-{suffix}.log")
   try:
    with urllib.request.urlopen("http://127.0.0.1:18780/health",timeout=1) as r:
     if r.status==200:break
   except Exception:pass
   time.sleep(1)
  else:raise SystemExit("provider startup timeout")
  with urllib.request.urlopen("http://127.0.0.1:18780/v1/models",timeout=4) as r:models=json.load(r)
  status=Path(f"/proc/{p.pid}/status").read_text();rss=[line for line in status.splitlines() if line.startswith(("VmRSS:","VmHWM:"))]
  print("provider ready", [(m.get("id"),m.get("meta",{}).get("n_ctx_train")) for m in models["data"]],rss,flush=True)
  result=subprocess.run(sys.argv[1:],env=env)
  raise SystemExit(result.returncode)
 finally:
  if p.poll() is None:
   p.terminate()
   try:p.wait(15)
   except subprocess.TimeoutExpired:p.kill();p.wait()
