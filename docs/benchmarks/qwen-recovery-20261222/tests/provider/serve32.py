"""Temporary, isolated CPU audit runtime. Verify the pinned file before using it."""
import os, time, sys, hashlib
from pathlib import Path
os.chdir(Path(__file__).parent)
gguf=Path("Qwen3.5-9B-Q4_K_M.gguf")
expected="03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8"
deadline=time.monotonic()+1200
while not gguf.exists() or gguf.stat().st_size != 5680522464:
    if time.monotonic()>deadline:sys.exit("download incomplete")
    time.sleep(2)
with gguf.open("rb") as f:actual=hashlib.file_digest(f,"sha256").hexdigest()
if actual != expected:sys.exit("weights checksum mismatch: "+actual)
print("GGUF size",gguf.stat().st_size,"sha256",actual,flush=True)
os.environ["PATH"]="/usr/local/bin:/usr/bin:/bin"
bin="llama-b13598/llama-server"
args=[bin,"--offline","--no-webui","--no-slots","--host","127.0.0.1","--port","18780","--model",str(gguf),"--alias","qwen-audit","--jinja","--reasoning","off","--parallel","1","--ctx-size","32768","--batch-size","384","--ubatch-size","128","--cache-ram","256","--ctx-checkpoints","3","--threads","7","--threads-batch","7","--n-gpu-layers","0"]
print("argv:",args,flush=True)
os.execv(bin,args)
