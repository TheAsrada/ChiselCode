"""Warm a real llama.cpp prompt cache once; discard generated token. Then run a fresh native CLI.
Usage INSIDE with-provider.py: python warm-provider.py CAPTURE.json METER.json CLIENT [args...]
Input is a privately held first request gathered from a synthetic, configured Chisel CLI, without HTTP headers.
This is diagnostic warmup external to Chisel, NOT a Qwen task result or evidence of normal cold startup.
"""
from pathlib import Path
import copy,hashlib,json,sys,time,urllib.request,subprocess
if len(sys.argv)<4:raise SystemExit("usage: warm-provider.py REQUEST.json METER.json AUDIT-CLIENT [args]")
raw=Path(sys.argv[1]).read_bytes()
source=json.loads(raw)
assert source.get("model")=="qwen-audit" and isinstance(source["messages"],list)
assert len(source.get("tools",[]))>0
q=copy.deepcopy(source)
# Change output/stream accounting only. Never change instructions/messages/tools/model or rule the tool choice.
for key in ("stream_options","max_completion_tokens"):q.pop(key,None)
q.update(stream=False,max_tokens=1)
assert q["messages"]==source["messages"] and q["tools"]==source["tools"]
body=json.dumps(q,ensure_ascii=False,separators=(",",":")).encode()
meter=Path(sys.argv[2]); summary={"lane":"real Qwen provider cache priming, outside measured CLI run","original_request_sha256":hashlib.sha256(raw).hexdigest(),"warm_request_sha256":hashlib.sha256(body).hexdigest(),"normalized_prompt_and_schemas_sha256":hashlib.sha256(json.dumps([q["messages"],q["tools"]],ensure_ascii=False,separators=(",",":")).encode()).hexdigest(),"schema_count":len(q["tools"]),"model":q["model"],"modified_fields":["stream=false","max_tokens=1","removed stream_options and max_completion_tokens when present"],"generated_content_retained":False,"forwarded_content":False}
t=time.monotonic()
try:
 req=urllib.request.Request("http://127.0.0.1:18780/v1/chat/completions",data=body,headers={"Content-Type":"application/json"})
 with urllib.request.urlopen(req,timeout=3600) as response:
  assert response.status==200; result=json.load(response)
 summary.update(http_status=200,usage=result.get("usage"),timings=result.get("timings"),elapsed_seconds=round(time.monotonic()-t,3))
 if not isinstance(result.get("choices"),list) or not result["choices"]:raise RuntimeError("empty real provider result")
except Exception as exc:
 summary.update(error_type=type(exc).__name__,elapsed_seconds=round(time.monotonic()-t,3))
 meter.write_text(json.dumps(summary,ensure_ascii=False,indent=2)); raise
meter.write_text(json.dumps(summary,ensure_ascii=False,indent=2))
print("cache prefill outside CLI:",json.dumps(summary,ensure_ascii=False),flush=True)
# Do not replay upstream, mutate stored sessions or substitute any response; ordinary CLI uses fresh model requests.
raise SystemExit(subprocess.run(sys.argv[3:]).returncode)
