"""Glue everything into dist/index.html: one file that works offline, every language inside.

Run: python3 -m sd.build
"""
import shutil
import sys

from . import kb  # first: it finds core/
from learncore import check_words, glue, head, routine, say, worker  # noqa: E402

WEB, OUT = kb.ROOT / "web", kb.ROOT / "dist"


def ready():
    """The problems whose files are all there: the page is built while the others are still being written."""
    return [pid for pid in kb.path() if (kb.KB / "problems" / f"{pid}.toml").exists()
            and all((kb.ROOT / "lang" / lang / "problems" / f"{pid}.toml").exists() for lang in kb.LANGS)]


def data():
    path = ready()
    langs = kb.languages(kb.ROOT, kb.LANGS)
    for lang in kb.LANGS:
        langs[lang]["problems"] = {}
        for pid in path:
            said = kb.toml(kb.ROOT / "lang" / lang / "problems" / f"{pid}.toml")
            said["text"], said["marks"] = kb.marks(said["text"])
            langs[lang]["problems"][pid] = said
    site = kb.table("site")
    return {
        "section": {"key": site["key"], "site": site["url"], "sync": site["sync"], "privacy": site.get("privacy"), **routine(site)},
        "lang": langs, "path": path, "steps": kb.table("steps"),
        "problems": {pid: kb.toml(kb.KB / "problems" / f"{pid}.toml") for pid in path},
        **{name: kb.table(name) for name in ("blocks", "terms", "numbers", "knobs", "patterns", "sites")},
        "pictures": sorted(f.stem for f in (kb.ROOT / "web/img/blocks").glob("*.webp")),
    }


def build(out=OUT):
    everything = data()
    missing = check_words(everything["lang"])
    if missing:
        print("words missing:", *missing[:20], sep="\n  ", file=sys.stderr)
    page = (WEB / "index.html").read_text(encoding="utf-8")
    page = page.replace("<!--{{head}}-->", head(everything["section"]["site"], kb.LANGS))
    page = say(page, everything["lang"][kb.LANGS[0]]["page"])
    page = glue(page, everything, [WEB / "diagram.js", WEB / "app.js"], [WEB / "style.css"])
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(page, encoding="utf-8")
    shutil.copytree(WEB / "img", out / "img", dirs_exist_ok=True) if (WEB / "img").exists() else None
    worker(out, kb.table("site"))
    return out / "index.html"


if __name__ == "__main__":
    page = build()
    print(page, page.stat().st_size // 1024, "KB,", len(ready()), "problems")
