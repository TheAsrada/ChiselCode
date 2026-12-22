#!/usr/bin/env python3
"""Opt-in local Chisel development relay. Never loaded by the product."""
import argparse
import hmac
import json
import os
import re
import secrets
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from protocol import ALIAS, MAX_PACKET, answer, check, exchange, observations, private_box, read_packet, write_once

HERE = Path(__file__).resolve().parent
LIMIT_REQUESTS = 100
GOALS = {
    "marker": "Read dispatch.txt using read_file. Return the exact marker as the final answer.",
    "inventory": ("For every listed item read inputs/NN.json, compute received minus damaged, then "
                  "run ./station settle NN REV NET once. ./station status lists durable receipts. "
                  "Do not repeat a settled item. Finish with exactly the total net as a decimal integer."),
}


class Scenario:
    def __init__(self, base, mode, count):
        self.base, self.mode = base, mode
        self.box, self.work = base / "mailbox", base / "synthetic-project"
        self.box.mkdir(mode=0o700)
        self.work.mkdir(mode=0o700)
        write_once(self.box / "box.json", {"version": 1, "type": ALIAS})
        self.marker = "LAB-" + secrets.token_hex(6)
        self.items = {}
        if mode == "marker":
            (self.work / "dispatch.txt").write_text(self.marker + "\n")
        else:
            (self.work / "inputs").mkdir()
            for n in range(1, count + 1):
                key = f"{n:02}"
                item = {"item": key, "rev": secrets.token_hex(3),
                        "received": 15 + secrets.randbelow(60), "damaged": secrets.randbelow(8)}
                self.items[key] = item
                (self.work / "inputs" / (key + ".json")).write_text(json.dumps(item) + "\n")
            shutil.copyfile(HERE / "station.py", self.work / "station")
            (self.work / "station").chmod(0o700)
        self.key = secrets.token_urlsafe(32)
        self.accepted = {}
        self.lock = threading.Lock()
        self.requests = 0

    def prepare(self, q):
        check(isinstance(q, dict) and q.get("model") == ALIAS and q.get("stream") is True,
              "only the selected local model in streaming mode is supported")
        messages = q.get("messages")
        check(isinstance(messages, list) and 1 <= len(messages) <= 400, "invalid messages")
        tools = q.get("tools") or []
        check(isinstance(tools, list) and len(tools) <= 100, "invalid tool catalogue")
        offered = {t["function"]["name"] for t in tools}
        names = ["read_file"] + (["run_shell"] if self.mode == "inventory" else [])
        check(all(n in offered for n in names), "only a synthetic child tool turn is supported")
        self.requests += 1
        check(self.requests <= LIMIT_REQUESTS, "development request cap")
        return {"id": f"{self.requests:04d}-{secrets.token_hex(6)}", "scenario": self.mode,
                "goal": GOALS[self.mode], "items": list(self.items), "tools": names,
                "observations": observations(messages, self.accepted, set(self.items))}

    def completion(self, q):
        # Serialize exchanges per child. A second request is never paired with a pending answer.
        check(self.lock.acquire(blocking=False), "a request is pending")
        try:
            packet = self.prepare(q)
            final, calls = exchange(self.box, packet)
            delta = {"role": "assistant"}
            finish = "stop"
            if calls:
                check(len(self.accepted) + len(calls) <= 100, "development tool cap")
                finish = "tool_calls"
                delta["tool_calls"] = []
                for i, call in enumerate(calls):
                    cid = f'call_{packet["id"]}_{i}'
                    self.accepted[cid] = call
                    delta["tool_calls"].append({"index": i, "id": cid, "type": "function",
                       "function": {"name": call["name"], "arguments": json.dumps(call["arguments"])}})
            else:
                delta["content"] = final
            def chunk(value, reason):
                return "data: " + json.dumps({"id":packet["id"], "object":"chat.completion.chunk",
                   "model":ALIAS, "choices":[{"index":0, "delta":value, "finish_reason":reason}]}) + "\n\n"
            return (chunk(delta, None) + chunk({}, finish) + "data: [DONE]\n\n").encode()
        finally:
            self.lock.release()

    def grade(self, dto):
        children = dto.get("details", {}).get("children") or dto.get("children") or []
        if len(children) != 1 or children[0].get("status") != "completed":
            return False, None
        child = children[0]
        if self.mode == "marker":
            return child.get("text") == self.marker, child
        root = Path(child["root"]).resolve()
        check(root.is_relative_to(self.base.resolve()), "unexpected fixture result location")
        ledger = root / "receipts.jsonl"
        if not ledger.is_file() or ledger.stat().st_size > MAX_PACKET:
            return False, child
        actual = [json.loads(s) for s in ledger.read_text().splitlines()]
        expected = [{"item": key, "net": v["received"]-v["damaged"]} for key, v in self.items.items()]
        valid = sorted(actual, key=lambda x:x["item"]) == sorted(expected, key=lambda x:x["item"])
        return valid and child.get("text") == str(sum(v["net"] for v in expected)), child


def handler(scenario):
    class Handler(BaseHTTPRequestHandler):
        def setup(self):
            super().setup()
            self.connection.settimeout(4)

        def log_message(self, *args):
            pass

        def send(self, code, body, mime="application/json"):
            self.send_response(code)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def local(self):
            return (self.client_address[0] == "127.0.0.1" and self.headers.get("Origin") is None
                    and self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}")

        def do_GET(self):
            if not self.local() or self.path != "/v1/models":
                return self.send(404, b"{}")
            self.send(200, json.dumps({"data":[{"id":ALIAS, "context_window":32768,
                                                "max_output_tokens":768}]}).encode())

        def do_POST(self):
            if not self.local() or self.path != "/v1/chat/completions":
                return self.send(404, b"{}")
            auth = self.headers.get("Authorization", "").encode()
            if not hmac.compare_digest(auth, ("Bearer " + scenario.key).encode()):
                return self.send(403, b"{}")
            try:
                size = int(self.headers.get("Content-Length","-1"))
                check(0 < size <= 512 * 1024, "body size")
                q = json.loads(self.rfile.read(size))
                body = scenario.completion(q)
            except TimeoutError:
                return self.send(408, b'{"error":{"message":"local worker timeout"}}')
            except (ValueError, KeyError, TypeError, RecursionError, OSError):
                return self.send(400, b'{"error":{"message":"unsupported synthetic request or reply"}}')
            self.send(200, body, "text/event-stream")
    return Handler


def worker_next(path, after, wait):
    box = private_box(path)
    try:
        write_once(box / "ready.json", {"ready": True})
    except FileExistsError:
        pass
    end = time.monotonic() + wait
    while time.monotonic() < end:
        for req in sorted(box.glob("*.request.json")):
            key = req.name.split(".")[0]
            if key > after and not (box / (key + ".closed.json")).exists() and not (box / (key + ".answer.json")).exists():
                return read_packet(req)
        time.sleep(0.06)
    raise TimeoutError("no open request")


def worker_reply(path, value):
    box = private_box(path)
    key = value.get("id") if isinstance(value,dict) else None
    check(isinstance(key,str) and re.fullmatch(r"[0-9]{4}-[a-f0-9]{12}",key), "invalid request ID")
    request = read_packet(box / (key + ".request.json"))
    check(not (box / (key + ".closed.json")).exists(), "request has expired")
    answer(request, value)
    write_once(box / (key + ".answer.json"),value)


def run(args):
    with tempfile.TemporaryDirectory(prefix="chisel-dev-relay-") as directory:
        s = Scenario(Path(directory).resolve(), args.scenario, args.items)
        server = ThreadingHTTPServer(("127.0.0.1",0), handler(s))
        server.daemon_threads = True
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        p = None
        try:
            cfg = s.base / "config/chiselcode"
            cfg.mkdir(parents=True)
            profile = {"providerId":"openai-compatible","defaultModel":ALIAS,
                       "baseUrl":f"http://127.0.0.1:{server.server_port}/v1"}
            (cfg / "config.json").write_text(json.dumps({"schemaVersion":2,"defaultProfileId":"dev",
                "profiles":{"dev":profile},"web":{"enabled":False},"lsp":{"mode":"off","servers":{}}}))
            (s.work / ".chiselrc").write_text(json.dumps({"questions":"assume","web":{"enabled":False},
                "lsp":{"mode":"off"},"allowedCommands":["./station"] if s.mode=="inventory" else []}))
            env={"PATH":os.environ.get("PATH",os.defpath),"HOME":str(s.base),"LANG":"C.UTF-8",
                 "XDG_DATA_HOME":str(s.base/"data"),"XDG_CONFIG_HOME":str(s.base/"config"),
                 "XDG_CACHE_HOME":str(s.base/"cache"),"NO_COLOR":"1",
                 "OPENAI_API_KEY":s.key,"NO_PROXY":"127.0.0.1,localhost"}
            if s.mode == "inventory":
                for git_args in (["init","-b","main"],["add","."],
                                 ["-c","user.name=Local fixture","-c","user.email=fixture@example.invalid",
                                  "commit","-m","Synthetic inputs"]):
                    subprocess.run(["git",*git_args],cwd=s.work,env=env,check=True,capture_output=True,timeout=15)
            binary = "bun" if args.cli == "source" else "chisel"
            program = shutil.which(binary)
            check(program is not None, f"{binary} not found in PATH")
            prefix = [program,str(HERE.parents[1] / "src/cli.ts")] if args.cli == "source" else [program]
            print(json.dumps({"mailbox":str(s.box),"scenario":s.mode,"wait_for":"worker next"}),flush=True)
            deadline=time.monotonic()+120
            while not (s.box/"ready.json").is_file() and time.monotonic()<deadline:
                time.sleep(0.06)
            check((s.box/"ready.json").is_file(),"no worker attached within 120s")
            mode = "readonly" if s.mode == "marker" else "coding"
            allow="ext:builtin.subagents:submit_"+mode
            if mode=="coding":allow+=",ext:builtin.subagents:prepare_worktree"
            cmd=[*prefix,"--cwd",str(s.work),"--json","--questions","assume","--approval","dontAsk",
                 "--allow",allow,"--profile","dev","/agent "+mode+" "+GOALS[s.mode]+" Items: "+",".join(s.items)]
            p=subprocess.Popen(cmd,cwd=s.work,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
                               start_new_session=True)
            stdout,_=p.communicate(timeout=900)
            # Do not echo raw CLI output, local paths, worker text, or environment into reusable logs.
            try:parsed=json.loads(stdout)
            except (ValueError,TypeError):parsed={}
            passed,child=s.grade(parsed)
            result={"child_status":(child or {}).get("status"),"child_tools":(child or {}).get("consumption",{}).get("tools"),
                    "cli_exit":p.returncode,"oracle_pass":passed,"provider_requests":s.requests,
                    "model_identity":"external worker; not authenticated by this transport"}
            print(json.dumps(result),flush=True)
            return 0 if passed and p.returncode==0 else 1
        finally:
            if p is not None and p.poll() is None:
                os.killpg(p.pid,signal.SIGTERM)
                try:p.wait(2)
                except subprocess.TimeoutExpired:
                    os.killpg(p.pid,signal.SIGKILL);p.wait()
            server.shutdown()
            server.server_close()
            thread.join(2)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    subs=parser.add_subparsers(dest="action",required=True)
    launch=subs.add_parser("run");launch.add_argument("--scenario",choices=("marker","inventory"),default="marker")
    launch.add_argument("--items",type=int,choices=range(1,29),default=3);launch.add_argument("--cli",choices=("source","installed"),default="source")
    wait=subs.add_parser("next");wait.add_argument("mailbox");wait.add_argument("--after",default="");wait.add_argument("--wait",type=int,choices=range(1,121),default=60)
    reply=subs.add_parser("reply");reply.add_argument("mailbox")
    args=parser.parse_args()
    if args.action=="run":return run(args)
    if args.action=="next":print(json.dumps(worker_next(args.mailbox,args.after,args.wait),ensure_ascii=False));return 0
    data=sys.stdin.buffer.read(MAX_PACKET+1);check(len(data)<=MAX_PACKET,"answer too large")
    worker_reply(args.mailbox,json.loads(data));return 0


if __name__=="__main__":
    def terminate(_signal, _frame):
        raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, terminate)
    try:raise SystemExit(main())
    except KeyboardInterrupt:
        print("dev relay: interrupted",file=sys.stderr);raise SystemExit(130)
    except (ValueError,OSError,TimeoutError,subprocess.SubprocessError) as err:
        print("dev relay:",str(err),file=sys.stderr);raise SystemExit(2)
