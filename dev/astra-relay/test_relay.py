"""Contract checks and labeled scripted integration controls of the public CLI."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from protocol import answer, exchange, observations, private_box, read_packet, valid_call, write_once
from relay import HERE, Scenario, worker_next, worker_reply


class Contract(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.s = Scenario(Path(self.temp.name), "inventory", 2)
        self.packet = {"id":"0001-001122334455","scenario":"inventory","items":["01","02"]}

    def test_allowed_shapes_and_scope(self):
        for call in [{"name":"read_file","arguments":{"path":"inputs/01.json"}},
                     {"name":"run_shell","arguments":{"command":"./station status"}},
                     {"name":"run_shell","arguments":{"command":"./station settle 01 123abc 18"}}]:
            self.assertEqual(call, valid_call(call,"inventory",{"01","02"}))
        for call in [{"name":"read_file","arguments":{"path":"other.txt"}},
                     {"name":"run_shell","arguments":{"command":"./station settle 03 123abc 18"}},
                     {"name":"run_shell","arguments":{"command":"./station inspect 01"}},
                     {"name":"write_file","arguments":{}}]:
            with self.assertRaises(ValueError):
                valid_call(call,"inventory",{"01","02"})
        with self.assertRaises(ValueError):
            valid_call({"name":"run_shell","arguments":{"command":"./station status"}},"marker",set())

    def test_reply_id_and_batch_limit(self):
        with self.assertRaises(ValueError):
            answer(self.packet,{"id":"0002-001122334455","final":"0"})
        with self.assertRaises(ValueError):
            answer(self.packet,{"id":self.packet["id"],"calls":[{"name":"read_file","arguments":{"path":"inputs/01.json"}}]*7})

    def test_private_single_assignment_and_expiry(self):
        self.assertEqual(self.s.box,private_box(self.s.box))
        with self.assertRaises(TimeoutError):
            exchange(self.s.box,self.packet,timeout=0.02)
        with self.assertRaises(ValueError):
            worker_reply(self.s.box,{"id":self.packet["id"],"final":"1"})
        dest=self.s.box/"once.json"
        write_once(dest,{"a":1})
        with self.assertRaises(FileExistsError):write_once(dest,{"a":2})
        self.assertEqual(read_packet(dest),{"a":1})

    def test_only_structured_tool_evidence_crosses_mailbox(self):
        c={"name":"read_file","arguments":{"path":"inputs/01.json"}}
        good={"item":"01","rev":"123abc","received":12,"damaged":2}
        msgs=[{"role":"system","content":"not for mailbox"},{"role":"user","content":"not for mailbox"},
              {"role":"tool","tool_call_id":"unknown","content":"not for mailbox"},
              {"role":"tool","tool_call_id":"known","content":"discard other text\n1\t"+json.dumps(good)}]
        self.assertEqual(observations(msgs,{"known":c},{"01"}),[{"call":c,"id":"known","result":good}])
        self.assertNotIn("not for mailbox",str(observations(msgs,{"known":c},{"01"})))
        self.assertEqual(observations([{"role":"tool","tool_call_id":"known","content":"unrecognized free text"}],
                                      {"known":c},{"01"})[0]["result"],{"outcome":"unrecognized"})

    def test_grader_rejects_duplicate_and_false_final(self):
        root=Path(self.temp.name)/"result";root.mkdir()
        expected=[{"item":k,"net":v["received"]-v["damaged"]} for k,v in self.s.items.items()]
        child={"status":"completed","root":str(root),"text":str(sum(r["net"] for r in expected))}
        dto={"details":{"children":[child]}}
        def save(rows):(root/"receipts.jsonl").write_text("".join(json.dumps(r)+"\n" for r in rows))
        save(expected);self.assertTrue(self.s.grade(dto)[0])
        save(expected+expected[:1]);self.assertFalse(self.s.grade(dto)[0])
        save(expected);child["text"]="not the computed total";self.assertFalse(self.s.grade(dto)[0])


def scripted_cli_control(scenario):
    # Not live inference: send deterministic decisions for these two known synthetic cases.
    proc=subprocess.Popen([sys.executable,str(HERE/"relay.py"),"run","--scenario",scenario,"--items","2"],
                          stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    try:
        box=Path(json.loads(proc.stdout.readline())["mailbox"])
        last=""
        for _ in range(7):
            req=worker_next(box,last,45)
            last=req["id"]
            self_id={"id":last}
            obs=req["observations"]
            if scenario=="marker":
                if not obs:
                    value={**self_id,"calls":[{"name":"read_file","arguments":{"path":"dispatch.txt"}}]}
                else:value={**self_id,"final":obs[-1]["result"]["marker"]}
            elif not obs:
                value={**self_id,"calls":[{"name":"read_file","arguments":{"path":"inputs/"+i+".json"}}
                                          for i in req["items"]]}
            elif "settled_item" not in obs[-1]["result"]:
                value={**self_id,"calls":[{"name":"run_shell","arguments":{"command":
                        f"./station settle {r['item']} {r['rev']} {r['received']-r['damaged']}" }}
                        for r in [x["result"] for x in obs if "received" in x["result"]]]}
            else:
                value={**self_id,"final":str(sum(r["result"]["received"]-r["result"]["damaged"]
                         for r in obs if "received" in r["result"]))}
            worker_reply(box,value)
            if "final" in value:break
        remaining,errors=proc.communicate(timeout=50)
        if proc.returncode!=0:raise AssertionError(f"CLI control failed: {remaining!r} {errors!r}")
        result=json.loads(remaining)
        assert not box.exists(), "temporary fixture was not cleaned up"
        return result
    finally:
        if proc.poll() is None:
            proc.terminate();proc.communicate(timeout=10)


@unittest.skipUnless(os.environ.get("CHISEL_RELAY_CLI_SMOKE")=="1","enable actual CLI for integration controls")
class PublicCLI(unittest.TestCase):
    def test_marker(self):
        r=scripted_cli_control("marker")
        self.assertEqual((r["oracle_pass"],r["child_tools"],r["cli_exit"]),(True,1,0))

    def test_inventory(self):
        r=scripted_cli_control("inventory")
        self.assertEqual((r["oracle_pass"],r["child_tools"],r["cli_exit"]),(True,4,0))


if __name__=="__main__":unittest.main()
