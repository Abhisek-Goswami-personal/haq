"""Trains Haq's on-device search model: typed words -> intent -> scam type. Run it only when training/search/ changes:

    python3 scripts/train_search.py        (needs scikit-learn; people who use Haq never do)

Input: training/search/ (example situations and words in 12 languages plus Hinglish; not published with the app).
Output: app/search-model.js, a fixed-size file however many examples there are. app/search-intent.js reads it.
Method: logistic regression on hashed letter pieces (2 to 5 letters), weights rounded to 4 bits.
Never add phrases from tests/data/search-holdout.json here: they measure how Haq does on words it has not seen.
"""
import base64, json, re, unicodedata
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import HashingVectorizer
from sklearn.linear_model import LogisticRegression

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "training" / "search"
LANGS = 13
SHARE = {"rights": 0.5, "danger": 1.25}  # how much a topic counts: everyday disputes share words with abuse and fraud ("landlord", "boss"), so in doubt those come first, and danger before all


def clean(s):  # the same steps as clean() in app/search-intent.js
    s = re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFD", s)).lower()
    return re.sub(" +", " ", "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in s)).strip()


FINER = {"situations-6", "situations-7", "finer"}  # industries and schemes one by one: for train_meaning.py, too much for the small model


def rows(finer=False):
    out = []  # (situation, text, weight)
    for f in sorted(SRC.glob("situations-*.txt")):
        if f.stem in FINER and not finer:
            continue
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip() or line.startswith("#"):
                continue
            p = [x.strip() for x in line.split("|")]
            assert len(p) == LANGS + 1 and all(p), f"{f.name}:{n} needs a situation and {LANGS} phrases"
            out += [(p[0], x, 1.0) for x in p[1:]]
    for name, weight in (("words", 0.6), ("finer", 1.0)):
        if name in FINER and not finer:
            continue
        for line in (SRC / f"{name}.txt").read_text(encoding="utf-8").splitlines():
            if line.startswith("#"):
                continue
            intent, _, words = line.split("|")
            out += [(intent, w.strip(), weight) for w in words.split(";") if w.strip()]
    out += [(s, t, 0.5) for s, _, t in json.loads((SRC / "haq-text.json").read_text(encoding="utf-8"))]
    return out


def train(data, bits):
    """data: (label, text, weight). Every label counts the same, however many examples it has."""
    y = np.array([d[0] for d in data])
    w = np.array([d[2] for d in data])
    for c in set(y):
        w[y == c] /= w[y == c].sum() / SHARE.get(c, 1)
    v = HashingVectorizer(preprocessor=lambda x: x, analyzer="char_wb", ngram_range=(2, 5), n_features=2**bits, alternate_sign=False)
    m = LogisticRegression(C=20, max_iter=4000).fit(v.transform([clean(d[1]) for d in data]), y, sample_weight=w / w.mean())
    step = np.quantile(np.abs(m.coef_), 0.9995) / 7
    q = (np.clip(np.round(m.coef_ / step), -7, 7) + 7).astype(np.uint8).ravel()
    return {"bits": bits, "labels": list(m.classes_), "bias": [round(float(b), 4) for b in m.intercept_], "step": round(float(step), 6),
            "w": base64.b64encode((q[::2] << 4 | q[1::2]).tobytes()).decode()}


def main():
    data = rows()
    intents = train([(s.split(".")[0], t, w) for s, t, w in data], 15)
    # Which kind of scam: the ids of packs/scam/world.json, so Scam opens with the kind already picked.
    kinds = {t["id"] for t in json.loads((ROOT / "packs/scam/world.json").read_text(encoding="utf-8"))["types"]}
    types = train([(s[5:], t, w) for s, t, w in data if s.startswith("scam.") and s[5:] in kinds], 12)
    head = "// Made by scripts/train_search.py from training/search/. Do not edit by hand.\n// Weights only: it holds no example phrases, and nothing about the person using Haq.\n"
    out = ROOT / "app" / "search-model.js"
    out.write_text(head + "export default " + json.dumps({"intents": intents, "types": types}, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(data)} examples, {len(intents['labels'])} intents, {len(types['labels'])} kinds of scam: {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
