"""Small closed protocol: transport metadata and approved synthetic observations only."""
import json
import os
import re
import secrets
import stat
import time
from pathlib import Path

ALIAS = "local-development-worker"
MAX_PACKET = 65536
MAX_BATCH = 6


def check(ok, message):
    if not ok:
        raise ValueError(message)


def write_once(path, data):
    raw = json.dumps(data, ensure_ascii=False).encode()
    check(len(raw) <= MAX_PACKET, "packet too large")
    tmp = path.parent / (".partial-" + secrets.token_hex(8))
    try:
        with tmp.open("xb") as file:
            os.chmod(tmp, 0o600)
            file.write(raw)
        # A reply cannot replace an already accepted answer.
        os.link(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def read_packet(path):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as file:
        st = os.fstat(fd)
        check(stat.S_ISREG(st.st_mode) and st.st_uid == os.getuid() and not st.st_mode & 0o077
              and st.st_size <= MAX_PACKET,
              "not a private regular packet")
        raw = file.read(MAX_PACKET + 1)
        check(len(raw) <= MAX_PACKET, "packet too large")
        return json.loads(raw)


def private_box(path):
    box = Path(path)
    st = box.lstat()
    check(stat.S_ISDIR(st.st_mode) and st.st_uid == os.getuid() and not st.st_mode & 0o077,
          "mailbox must be a private owned directory")
    check(read_packet(box / "box.json") == {"version": 1, "type": ALIAS}, "not a relay mailbox")
    return box


def valid_call(obj, mode, ids):
    check(isinstance(obj, dict) and set(obj) == {"name", "arguments"}, "invalid call fields")
    name, args = obj["name"], obj["arguments"]
    check(isinstance(args, dict), "arguments must be an object")
    if name == "read_file":
        files = {"dispatch.txt"} if mode == "marker" else {"inputs/" + i + ".json" for i in ids}
        check(set(args) == {"path"} and isinstance(args["path"], str) and args["path"] in files,
              "only the generated fixture files are available")
    elif name == "run_shell" and mode == "inventory":
        check(set(args) == {"command"} and isinstance(args["command"], str), "expected fixture command")
        cmd = args["command"]
        if cmd != "./station status":
            match = re.fullmatch(r"\./station settle ([0-9]{2}) [a-f0-9]{6} (0|[1-9][0-9]{0,2})", cmd)
            check(match and match[1] in ids, "only exact synthetic station commands are available")
    else:
        raise ValueError("tool unavailable in this scenario")
    return obj


def answer(packet, value):
    check(isinstance(value, dict) and value.get("id") == packet["id"], "wrong request ID")
    if set(value) == {"id", "final"}:
        text = value["final"]
        check(isinstance(text, str) and 0 < len(text) <= 400 and "\n" not in text, "invalid final")
        return text, []
    check(set(value) == {"id", "calls"} and isinstance(value["calls"], list)
          and 0 < len(value["calls"]) <= MAX_BATCH, "expected final or 1–6 calls")
    return "", [valid_call(c, packet["scenario"], set(packet["items"])) for c in value["calls"]]


def observations(messages, accepted, ids):
    result = []
    for msg in messages:
        if not isinstance(msg, dict) or msg.get("role") != "tool":
            continue
        key = msg.get("tool_call_id")
        if key not in accepted:
            continue
        call = accepted[key]
        body = msg.get("content")
        check(isinstance(body, str) and len(body) <= 32768, "unsupported tool result")
        record = {"call": call, "id": key}
        # Never pass free-form tool transcripts, filesystem paths, error messages or system prompts to a worker.
        output = {"outcome": "unrecognized"}
        if "PERMISSION_DENIED" in body:
            output = {"outcome": "permission_denied"}
        elif call["name"] == "read_file" and call["arguments"]["path"] == "dispatch.txt":
            m = re.fullmatch(r"(?:1\t)?(LAB-[a-f0-9]{12})\n(?:2\t)?", body)
            if m:
                output = {"marker": m[1]}
        else:
            for line in body.splitlines():
                line = re.sub(r"^\d+\t", "", line).strip()
                try:
                    v = json.loads(line)
                except (ValueError, RecursionError):
                    continue
                if not isinstance(v, dict):
                    continue
                if (set(v) == {"item", "rev", "received", "damaged"} and v["item"] in ids
                    and isinstance(v["rev"], str) and re.fullmatch(r"[a-f0-9]{6}", v["rev"])
                    and all(type(v[k]) is int and 0 <= v[k] <= 999 for k in ("received", "damaged"))):
                    output = v
                elif set(v) == {"settled_item"} and v["settled_item"] in ids:
                    output = v
                elif (set(v) == {"settled"} and isinstance(v["settled"], list)
                      and len(v["settled"]) <= 100 and all(isinstance(i,str) and i in ids for i in v["settled"])):
                    output = v
            if output == {"outcome": "unrecognized"} and "Exit code:" in body:
                m = re.search(r"Exit code: ([0-9]{1,3});", body)
                if m:
                    output = {"exit_code": int(m[1])}
        record["result"] = output
        result.append(record)
    return result


def exchange(box, packet, timeout=50):
    write_once(box / (packet["id"] + ".request.json"), packet)
    deadline = time.monotonic() + timeout
    reply = box / (packet["id"] + ".answer.json")
    try:
        while time.monotonic() < deadline:
            try:
                return answer(packet, read_packet(reply))
            except FileNotFoundError:
                time.sleep(0.06)
        raise TimeoutError("local worker missed response deadline")
    finally:
        write_once(box / (packet["id"] + ".closed.json"), {"closed": True})
