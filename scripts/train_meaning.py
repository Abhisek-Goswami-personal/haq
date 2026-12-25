"""Builds app/search-meaning.js: what whole sentences mean in Haq's 12 languages, on the device. Run it only when training/search/ changes:

    python3 scripts/train_meaning.py FOLDER        (needs scikit-learn; people who use Haq never do)

FOLDER holds tokenizer.json and model.safetensors of minishlab/potion-multilingual-128M (MIT License), revision
73908c3438cf03b6a01bcb9611d62b23d0726f08. Both are checked against the fingerprints below and read as plain data: no code from it runs.
That model gives each piece of a word a place in a space of meaning. Haq keeps the pieces its languages use and, for each,
only what is needed to tell its own situations, industries and schemes apart, so 512 MB becomes a few.
Never add phrases from tests/data/search-holdout.json or tests/data/finer-holdout.json to training/search/: they measure Haq on words it has not seen.
"""
import base64, hashlib, json, sys, unicodedata
import numpy as np
from sklearn.feature_extraction.text import HashingVectorizer
from sklearn.linear_model import LogisticRegression
from train_search import SHARE, ROOT, clean, rows

PRINTS = {"model.safetensors": "14b5eb39cb4ce5666da8ad1f3dc6be4346e9b2d601c073302fa0a31bf7943397", "tokenizer.json": "19f1909063da3cfe3bd83a782381f040dccea475f4816de11116444a73e1b6a1"}
SCRIPTS = {"LATIN": 18500, "DEVANAGARI": 6000, "BENGALI": 6000, "TAMIL": 6000, "TELUGU": 6000, "KANNADA": 6000, "MALAYALAM": 6000, "ARABIC": 6000}
DIMS, BITS, LONGEST = 32, 13, 14
# The licence of the model these numbers come from travels with them.
MIT = """/*! minishlab/potion-multilingual-128M (Model2Vec), MIT License. Copyright (c) 2024 Thomas van Dongen
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
"""
# Situations that already have examples in every language, and the scheme that answers them. none: Haq has no scheme for it.
SCHEME = {"pension": "apy", "maternity": "pmmvy", "scholarship": "nsp", "farmer": "pm-kisan", "health": "pm-jay", "worker": "eshram", "death": "pmjjby", "disability": "none", "food": "none", "housing": "none", "loan": "none"}


def read(folder):
    for name, want in PRINTS.items():
        h = hashlib.sha256()
        with open(f"{folder}/{name}", "rb") as f:
            while b := f.read(1 << 22):
                h.update(b)
        assert h.hexdigest() == want, f"{name} is not the file Haq was built with"
    vocab = json.load(open(f"{folder}/tokenizer.json", encoding="utf-8"))["model"]["vocab"]
    with open(f"{folder}/model.safetensors", "rb") as f:
        n = int.from_bytes(f.read(8), "little")
        shape = json.loads(f.read(n))["embeddings"]["shape"]
    return vocab, np.memmap(f"{folder}/model.safetensors", dtype=np.float32, mode="r", offset=8 + n, shape=tuple(shape))


def words(s):  # the same steps as pieces() in app/search-intent.js
    s = unicodedata.normalize("NFKC", s).lower()
    return "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in s).split()


def split(word, score):
    """The likeliest way to cut a word into known pieces. "_" marks the start of a word."""
    w = "_" + word[:40]
    best = [(0, None, None)] + [None] * len(w)
    for j in range(1, len(w) + 1):
        for i in range(max(0, j - LONGEST - 1), j):
            s = score.get(w[i:j], 255 if j - i == 1 else None)
            if s is not None and best[i] and (best[j] is None or best[i][0] + s < best[j][0]):
                best[j] = (best[i][0] + s, i, w[i:j] if w[i:j] in score else None)
    out, j = [], len(w)
    while j:
        _, i, piece = best[j]
        out += [piece] if piece else []
        j = i
    return out[::-1]


def pack4(q):
    q = q.astype(np.uint8).ravel()
    return base64.b64encode((q[::2] << 4 | q[1::2]).tobytes()).decode()


def b64(a):
    return base64.b64encode(a.astype(np.uint8).tobytes()).decode()


def examples():
    out = [("schemes." + SCHEME.get(a[8:], a[8:]) if a.startswith("schemes.") else a, t, w) for a, t, w in rows(finer=True)]
    ids = {"business." + i["id"] for i in json.loads((ROOT / "packs/map/world.json").read_text(encoding="utf-8"))["industries"]}
    ids |= {"schemes." + s["id"] for s in json.loads((ROOT / "packs/benefits/india.json").read_text(encoding="utf-8"))["schemes"]}
    have = {a for a, _, _ in out}
    assert ids <= have, f"no examples for {ids - have}"
    return out


def main(folder):
    data = examples()
    y = np.array([d[0] for d in data])
    top = np.array([a.split(".")[0] for a in y])
    # Every intent counts the same, and inside an intent a situation with four times the examples counts twice as much.
    w = np.array([d[2] for d in data])
    for c in set(top):
        size = {f: w[y == f].sum() for f in set(y[top == c])}
        total = sum(v**0.5 for v in size.values())
        for f, v in size.items():
            w[y == f] *= v**0.5 / total / v * SHARE.get(c, 1)
    w /= w.mean()

    vocab, table = read(folder)
    keep, count = {}, dict.fromkeys(SCRIPTS, 0)
    for i in sorted(range(len(vocab)), key=lambda i: -vocab[i][1]):
        p, s = vocab[i]
        if p != p.lower() or len(p) > LONGEST or not all(unicodedata.category(c)[0] in "LMN" or c == "▁" for c in p):
            continue
        used = {unicodedata.name(c, "?").split()[0] for c in p if unicodedata.category(c)[0] in "LM"}
        if not used and len(p) <= 5:
            keep[p.replace("▁", "_")] = i
        elif len(used) == 1 and (k := used.pop()) in SCRIPTS and (count[k] < SCRIPTS[k] or len(p) == 1):
            keep[p.replace("▁", "_")] = i
            count[k] += 1
    # The pieces the examples use are always kept, however rare.
    everything = {p.replace("▁", "_"): (i, s) for i, (p, s) in enumerate(vocab) if len(p) <= LONGEST and "_" not in p and " " not in p}
    cost = lambda s: int(np.clip(round(-s * 15), 1, 230))
    all_cost = {p: cost(s) for p, (_, s) in everything.items()}
    for _, t, _ in data:
        for word in words(t):
            for p in split(word, all_cost):
                keep[p] = everything[p][0]
    pieces = sorted(keep)
    score = {p: all_cost[p] for p in pieces}
    at = {p: k for k, p in enumerate(pieces)}
    B = np.asarray(table[[keep[p] for p in pieces]])

    def place(t):
        k = [at[p] for word in words(t) for p in split(word, score)]
        return B[k].sum(0) / np.sqrt((B[k] ** 2).sum()) if k else np.zeros(B.shape[1])

    X = np.array([place(d[1]) for d in data])
    m = LogisticRegression(C=10, max_iter=3000).fit(X, y, sample_weight=w)
    # Only the directions that tell Haq's situations apart are kept, in 4 bits each.
    e, u = np.linalg.eigh(B.T @ B / len(B))
    root = np.sqrt(np.maximum(e, 1e-12))
    W, S, V = np.linalg.svd((m.coef_ - m.coef_.mean(0)) @ (u * root), full_matrices=False)
    G, W = B @ (u / root) @ V[:DIMS].T, W[:, :DIMS] * S[:DIMS]
    step = np.quantile(np.abs(G), 0.997) / 7
    size = (B**2).sum(1)
    wstep = np.abs(W).max() / 127
    v = HashingVectorizer(preprocessor=lambda x: x, analyzer="char_wb", ngram_range=(2, 5), n_features=2**BITS, alternate_sign=False)
    l = LogisticRegression(C=20, max_iter=1000).fit(v.transform([clean(d[1]) for d in data]), y, sample_weight=w)
    assert list(l.classes_) == list(m.classes_)
    lstep = np.quantile(np.abs(l.coef_), 0.9995) / 7
    out = {
        "labels": list(m.classes_), "bias": [round(float(b), 4) for b in m.intercept_], "dims": DIMS,
        "pieces": " ".join(pieces), "cost": b64(np.array([score[p] for p in pieces])),
        "size": b64(np.clip(np.round(size / size.max() * 255), 1, 255)), "sizeStep": round(float(size.max() / 255), 7),
        "place": pack4(np.clip(np.round(G / step), -7, 7) + 7), "weights": b64(np.round(W / wstep) + 128), "step": float(f"{step * wstep:.6g}"),
        "letters": {"bits": BITS, "labels": list(l.classes_), "bias": [round(float(b), 4) for b in l.intercept_], "step": round(float(lstep), 6), "w": pack4(np.clip(np.round(l.coef_ / lstep), -7, 7) + 7)},
    }
    head = ("// Made by scripts/train_meaning.py from training/search/ and minishlab/potion-multilingual-128M. Do not edit by hand.\n"
            "// Numbers and pieces of words only: it holds no example phrases, and nothing about the person using Haq.\n" + MIT)
    f = ROOT / "app" / "search-meaning.js"
    f.write_text(head + "export default " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(data)} examples, {len(out['labels'])} situations, {len(pieces)} pieces of words: {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1])
