"""Cut the sheets in art/blocks/ into web/img/blocks/<block>.webp.

    python3 -m sd.crop

Each sheet is one wide picture with a few scenes in a row, in the order of SHEETS below.
They were drawn with ChatGPT in the style of Algorhythm's ink pictures.
"""
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
SHEETS = {"blocks-01": ["client", "push", "dns"], "blocks-02": ["cdn", "lb", "gateway"],
          "blocks-03": ["ws", "service", "worker"], "blocks-04": ["scheduler", "stream", "limiter"],
          "blocks-05": ["idgen", "sql", "kv"], "blocks-06": ["wide", "blob", "cache"],
          "blocks-07": ["search", "olap", "queue"], "blocks-08": ["pubsub", "log", "replica"],
          "blocks-09": ["shard", "hashring", "geoindex"], "blocks-10": ["bloom", "sketch", "lock"],
          "blocks-11": ["idemkey"]}
CUTS = {"blocks-08": [670, 1490]}                        # where the empty gaps lie wider inside a scene than between scenes


def ink(img):
    """Mask of everything that is not paper."""
    diff = ImageChops.difference(img, Image.new("RGB", img.size, "white")).convert("L")
    return diff.point(lambda v: 255 if v > 28 else 0)


def runs(mask, count):
    """Split a mask into `count` blocks at its widest empty gaps across."""
    line = mask.resize((mask.width, 1), Image.BOX)
    values = [v > 0 for v in line.get_flattened_data()]
    edges = [i for i, v in enumerate(values) if v]
    gaps = sorted(((b - a, a, b) for a, b in zip(edges, edges[1:]) if b - a > 1), reverse=True)
    cuts = sorted((a, b) for _, a, b in gaps[:count - 1])
    return list(zip([edges[0]] + [b for _, b in cuts], [a for a, _ in cuts] + [edges[-1]]))


def save(img, box, path, size=(360, 300)):
    cell = img.crop(box)
    cell = cell.crop(ink(cell).getbbox())
    cell.thumbnail(size, Image.LANCZOS)
    pad = Image.new("RGB", (cell.width + 8, cell.height + 8), "white")
    pad.paste(cell, (4, 4))
    pad = pad.point(lambda v: 255 if v > 243 else v)     # near-white paper to pure white: no halo
    pad.save(path, quality=82, method=6)
    print(path.stem, pad.size, path.stat().st_size // 1024, "KB")


def main():
    out = ROOT / "web" / "img" / "blocks"
    out.mkdir(parents=True, exist_ok=True)
    for part, stems in SHEETS.items():
        found = next((ROOT / "art" / "blocks").glob(f"{part}.*"), None)
        if not found:
            continue                                     # a sheet still to be drawn
        sheet = Image.open(found).convert("RGB")
        xs = CUTS.get(part)
        boxes = list(zip([0] + xs, xs + [sheet.width - 1])) if xs else runs(ink(sheet), len(stems))
        for stem, (left, right) in zip(stems, boxes):
            save(sheet, (left, 0, right + 1, sheet.height), out / f"{stem}.webp")


if __name__ == "__main__":
    main()
