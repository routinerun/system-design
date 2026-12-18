"""Check that the data holds together. Run: python3 -m sd.check [problem ids | catalogs]   (it prints what is wrong and exits with 1)."""
import re
import sys

from . import kb

UNITS = {"s", "ms", "us", "ns", "rps", "B", "KB", "MB", "GB", "TB", "MBps", "GBps", "conn"}
TALK = ["pattern", "scale-up", "trade-off", "failure"]
REF = re.compile(r"\[([^\]]+)\]\(([a-z]+)-([\w-]+)\)")
TABLES = {"block": "blocks", "term": "terms", "num": "numbers", "p": "patterns", "knob": "knobs"}
RULES = ["reqs", "pattern", "data", "design"]          # the decisions that say how to tell; every knob of the deep dive too


def texts(value, at):
    """Every text: *key words* come in pairs, a [link](kind-id) leads to something that exists."""
    out = []
    if isinstance(value, dict):
        for k, v in value.items():
            out += texts(v, f"{at}.{k}")
    elif isinstance(value, str):
        if value.count("*") % 2:
            out.append(f"{at}: a * without its pair")
        words, keys = len(REF.sub(r"\1", value).split()), value.count("*") // 2
        if keys > max(1, words // 15):
            out.append(f"{at}: {keys} key words in {words} words, keep at most {max(1, words // 15)}: the one that matters most")
        for _, kind, name in REF.findall(value):
            if kind not in TABLES or name not in kb.table(TABLES[kind]):
                out.append(f"{at}: a link to {kind}-{name}, which does not exist")
    return out


def keyed(text):
    """A long explanation underlines at least one key word."""
    return len(REF.sub(r"\1", text).split()) < 20 or "*" in text


def problem(pid, facts, said, lang):
    out, at = [], f"{pid} ({lang})"
    blocks, terms, numbers, knobs, patterns = (kb.table(n) for n in ("blocks", "terms", "numbers", "knobs", "patterns"))
    if facts.get("level") not in ("easy", "medium", "hard"):
        out.append(f"{pid}: level must be easy, medium or hard")
    if facts.get("main") not in patterns:
        out.append(f"{pid}: main {facts.get('main')!r} is not in kb/patterns.toml")
    out += [f"{pid}: block {b!r} is not in kb/blocks.toml" for b in facts["blocks"] if b not in blocks]
    out += [f"{pid}: term {t!r} is not in kb/terms.toml" for t in facts["terms"] if t not in terms]
    out += [f"{pid}: number {n!r} is not in kb/numbers.toml" for n in facts["numbers"] if n not in numbers]
    # the statement and its marks
    text, marks = kb.marks(said.get("text", ""))
    if "{" in text or "}" in text:
        out.append(f"{at}: a brace is left in the text, a mark is broken")
    keys = [m["key"] for m in marks]
    for need, most in (("req", 2), ("scale", 1), ("p", 1)):
        if keys.count(need) < most:
            out.append(f"{at}: the text needs at least {most} {{{need}:…}} mark(s)")
    for k, v in facts["deep"]["knobs"].items():
        if k not in knobs:
            out.append(f"{pid}: knob {k!r} is not in kb/knobs.toml")
        elif v not in knobs[k]:
            out.append(f"{pid}: knob {k} has no value {v!r}, it has {knobs[k]}")
        if f"k-{k}" not in keys:
            out.append(f"{at}: knob {k} has no {{k-{k}:…}} mark in the text: which words set it?")
        if not said.get("deep", {}).get(k, {}).get("why"):
            out.append(f"{at}: [deep.{k}] why is missing")
        if facts["deep"].get("levels", {}).get(k) not in ("mid", "senior", "staff"):
            out.append(f"{pid}: deep.levels.{k} must be mid, senior or staff")
    for key in keys:
        if key.startswith("k-") and key[2:] not in facts["deep"]["knobs"]:
            out.append(f"{at}: mark {key} names a knob the problem does not set")
        if key.startswith("s-") and key[2:] not in facts["swaps"]:
            out.append(f"{at}: mark {key} names a swap that is not in [swaps]")
        if key not in ("req", "scale", "p") and not key.startswith(("k-", "s-")):
            out.append(f"{at}: unknown mark {key!r}")
    for sid, swap in facts["swaps"].items():
        words = said.get("swap", {}).get(sid, {})
        if not isinstance(swap.get("holds"), bool):
            out.append(f"{pid}: swaps.{sid}.holds must be true or false")
        piece = next((text[m["a"]:m["b"]] for m in marks if m["key"] == f"s-{sid}"), None)
        if piece is None:
            out.append(f"{at}: swap {sid} has no {{s-{sid}:…}} mark")
        elif words.get("from") != piece:
            out.append(f"{at}: [swap.{sid}] from = {words.get('from')!r}, but the marked words are {piece!r}")
        if not words.get("to") or not words.get("why"):
            out.append(f"{at}: [swap.{sid}] needs to and why")
    # requirements, estimates, entities, api, data, design
    for r in facts["reqs"]["core"] + facts["reqs"]["out"]:
        if not said.get("reqs", {}).get(r):
            out.append(f"{at}: [reqs] {r} has no words")
    if len(facts["reqs"]["core"]) < 2 or len(facts["reqs"]["out"]) < 1:
        out.append(f"{pid}: reqs need 2 or more core and 1 or more out")
    for e in facts["estimates"]:
        if e["unit"] not in UNITS:
            out.append(f"{pid}: estimate {e['id']} has unit {e['unit']!r}, not one of {sorted(UNITS)}")
        if not said.get("scale", {}).get(e["id"]):
            out.append(f"{at}: [scale] {e['id']} (the question) is missing")
    for e in facts["entities"]:
        if not said.get("entities", {}).get(e["id"]):
            out.append(f"{at}: [entities] {e['id']} has no words")
    for call in facts["api"]:
        if call["req"] not in facts["reqs"]["core"]:
            out.append(f"{pid}: api for {call['req']!r}, which is not a core requirement")
        if len(call["wrong"]) < 3:
            out.append(f"{pid}: api for {call['req']} needs 3 wrong calls")
        if not said.get("api", {}).get(call["req"]):
            out.append(f"{at}: [api] {call['req']} has no words")
    data = facts["data"]
    if data["store"] not in data["stores"] or any(blocks.get(s, {}).get("kind") != "store" for s in data["stores"]) or len(data["stores"]) != 4:
        out.append(f"{pid}: data.stores must be 4 store blocks, data.store among them")
    if not any(data["key"] in e["fields"] for e in facts["entities"]):
        out.append(f"{pid}: data.key {data['key']!r} is not a field of any entity")
    design = facts["design"]
    ids = [n[0] for n in design["nodes"]]
    for node, block, col, row in design["nodes"]:
        if block not in blocks:
            out.append(f"{pid}: design node {node} is block {block!r}, not in kb/blocks.toml")
        if block not in facts["blocks"]:
            out.append(f"{pid}: design node {node} uses {block!r}, add it to blocks")
    places = [(n[2], n[3]) for n in design["nodes"]]
    if len(set(places)) != len(places):
        out.append(f"{pid}: two design nodes stand in the same column and row")
    for a, b in design["edges"]:
        if a not in ids or b not in ids:
            out.append(f"{pid}: edge {a}→{b} names a node that is not there")
    for name, route in design["paths"].items():
        if not said.get("design", {}).get(name):
            out.append(f"{at}: [design] {name} (the path) has no words")
        for i, b in enumerate(route[1:], 1):              # a path is the order of visits: each next node is joined to one visited before
            if not any([a, b] in design["edges"] or [b, a] in design["edges"] for a in route[:i]):
                out.append(f"{pid}: path {name} reaches {b}, but no edge joins it to the nodes before")
    frame = {n[0]: n[1] for n in patterns[facts["main"]]["frame"]["nodes"]}
    if not [n for n in design["nodes"] if frame.get(n[0]) != n[1]]:
        out.append(f"{pid}: every node of the design is in the frame of {facts['main']}: nothing of its own to ask")
    for k in TALK:
        if not said.get("talk", {}).get(k, {}).get("q") or not said.get("talk", {}).get(k, {}).get("a"):
            out.append(f"{at}: [talk.{k}] needs q and a")
    for part in ("reqs", "scale", "pattern", "data", "design"):
        if not said.get(part, {}).get("why"):
            out.append(f"{at}: [{part}] why is missing")
    if "—" in str(said):
        out.append(f"{at}: an em dash, use a comma or a full stop")
    for part in RULES:
        if not said.get(part, {}).get("rule"):
            out.append(f"{at}: [{part}] rule is missing: how to tell, from the task, what is needed")
    for k in facts["deep"]["knobs"]:
        if not said.get("deep", {}).get(k, {}).get("rule"):
            out.append(f"{at}: [deep.{k}] rule is missing")
    whys = [(f"[{p}] why", said.get(p, {}).get("why", "")) for p in ("reqs", "scale", "pattern", "data", "design")]
    whys += [(f"[deep.{k}] why", v.get("why", "")) for k, v in said.get("deep", {}).items()]
    whys += [(f"[talk.{k}] a", v.get("a", "")) for k, v in said.get("talk", {}).items()]
    out += [f"{at}: {name} underlines no key word" for name, text in whys if not keyed(text)]
    out += texts({k: v for k, v in said.items() if k != "text"}, at)
    return out


def catalogs(words, lang):
    out = []
    for name, fields in (("blocks", ["name", "what", "when", "cost"]), ("terms", ["name", "what", "example"]), ("numbers", ["name", "what"]), ("patterns", ["name", "idea", "signs", "why"])):
        for key in kb.table(name):
            for f in fields:
                if not words.get(name, {}).get(key, {}).get(f):
                    out.append(f"lang/{lang}/{name}.toml: [{key}] {f} is missing")
    for knob, values in kb.table("knobs").items():
        w = words.get("knobs", {}).get(knob, {})
        if not w.get("name") or not w.get("ask"):
            out.append(f"lang/{lang}/knobs.toml: [{knob}] needs name and ask")
        for v in values:
            if not w.get(v, {}).get("name") or not w.get(v, {}).get("when"):
                out.append(f"lang/{lang}/knobs.toml: [{knob}.{v}] needs name and when")
    for name in ("blocks", "terms", "numbers", "patterns", "knobs"):
        out += texts(words.get(name, {}), f"lang/{lang}/{name}.toml")
    return out


def main(only=()):
    """only = some problem ids, or "catalogs": check just those."""
    out = []
    if only:
        for pid in (x for x in only if x != "catalogs"):
            facts = kb.toml(kb.KB / "problems" / f"{pid}.toml")
            for lang in kb.LANGS:
                said = kb.toml(kb.ROOT / "lang" / lang / "problems" / f"{pid}.toml")
                out += [x for x in problem(pid, facts, said, lang) if lang == kb.LANGS[0] or f"({lang})" in x]
        if "catalogs" in only:
            out += [x for lang in kb.LANGS for x in catalogs(kb.languages(kb.ROOT, kb.LANGS)[lang], lang)]
        return report(out)
    words = kb.words()
    for pid, facts in kb.problems().items():
        for lang in kb.LANGS:
            out += [x for x in problem(pid, facts, words[lang]["problems"][pid], lang) if lang == kb.LANGS[0] or f"({lang})" in x]
    for lang in kb.LANGS:
        out += catalogs(words[lang], lang)
    used = {b for f in kb.problems().values() for b in f["blocks"]}
    out += [f"block {b} meets no problem" for b in kb.table("blocks") if b not in used]
    return report(out)


def report(out):
    for line in out:
        print(line)
    print(f"{len(out)} problems found" if out else "all good")
    return 1 if out else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
