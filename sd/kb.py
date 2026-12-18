"""Everything the section knows, loaded from data files.

kb/*.toml             facts with no words: blocks, terms, numbers, knobs, patterns, the order of the problems
kb/problems/<id>.toml the facts of one problem
lang/<language>/      all the words, one folder per language; problems/<id>.toml = the words of one problem
"""
import re
import sys
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "core"))
from learncore import languages, toml  # noqa: E402,F401

KB = ROOT / "kb"
LANGS = ["en", "ru"]                       # the first is built into the markup
MARK = re.compile(r"\{([a-z]+(?:-[a-z-]+)?):([^{}]+)\}")


@cache
def table(name):
    return toml(KB / f"{name}.toml")


def path():
    return table("path")["order"]


@cache
def problems():
    return {pid: toml(KB / "problems" / f"{pid}.toml") for pid in path()}


@cache
def words():
    """{lang: {file: words}}, with problems = {id: words of the problem}."""
    out = languages(ROOT, LANGS)
    for lang in LANGS:
        out[lang]["problems"] = {pid: toml(ROOT / "lang" / lang / "problems" / f"{pid}.toml") for pid in path()}
    return out


def marks(text):
    """The text without the braces, and [{key, a, b}] of every marked piece in it."""
    out, plain, at = [], [], 0
    for m in MARK.finditer(text):
        plain.append(text[at:m.start()])
        start = sum(map(len, plain))
        plain.append(m[2])
        out.append({"key": m[1], "a": start, "b": start + len(m[2])})
        at = m.end()
    plain.append(text[at:])
    return "".join(plain), out
