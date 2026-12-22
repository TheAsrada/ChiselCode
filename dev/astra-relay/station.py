#!/usr/bin/env python3
"""Station belonging only to the generated synthetic fixture, not to the relay."""
import json
import os
import re
import sys
from pathlib import Path


def main(args):
    workspace = Path(__file__).resolve().parent
    ledger = workspace / "receipts.jsonl"
    rows = [json.loads(line) for line in ledger.read_text().splitlines()] if ledger.exists() else []
    if args == ["status"]:
        print(json.dumps({"settled": [r["item"] for r in rows]}))
        return 0
    if len(args) != 4 or args[0] != "settle" or not re.fullmatch(r"[0-9]{2}", args[1]):
        return 64
    source = workspace / "inputs" / (args[1] + ".json")
    if not source.is_file():
        return 65
    item = json.loads(source.read_text())
    net = item["received"] - item["damaged"]
    if item["rev"] != args[2] or str(net) != args[3]:
        return 65
    # Deliberately non-idempotent synthetic receipts: the independent grader sees duplicates.
    row = {"item": item["item"], "net": net}
    with ledger.open("a", encoding="utf-8") as file:
        file.write(json.dumps(row) + "\n")
        file.flush()
        os.fsync(file.fileno())
    print(json.dumps({"settled_item": item["item"]}))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
