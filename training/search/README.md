# Search training examples

Haq's search works out what a person means with a small model that runs on their device. These files are the examples it learned from. They are not published with the app, so adding examples hardly makes Haq bigger: `app/search-model.js` always has the same size, and `app/search-meaning.js` stays under 3 MB.

| File | What it holds |
|---|---|
| `situations-*.txt` | One situation per line: `intent.situation`, then the same thing as a person would type it in English, Hinglish, Hindi, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Urdu, Spanish, French and German |
| `words.txt` | Everyday words for each intent in each language |
| `finer.txt` | Which industry a business is in, and which scheme a person needs. Wide lists in English, shorter ones in the other languages |
| `haq-text.json` | Text Haq already shows in every language: kinds of scam, kinds of abuse, schemes and compliance |

**Intents:** danger, harass, money, scam, breach, schemes, business and other (nothing Haq can help with). For `scam.*`, the situation is an id from `packs/scam/world.json`, so Scam opens with that kind picked.

**Two models.** `search-model.js` (214 KB) reads letters and answers at once. `search-meaning.js` follows in the background, once, and reads whole sentences; it also tells the 13 industries and 14 schemes apart. `situations-6`, `situations-7` and `finer.txt` teach only the second one. It starts from [minishlab/potion-multilingual-128M](https://huggingface.co/minishlab/potion-multilingual-128M) (MIT License): download `tokenizer.json` and `model.safetensors` into an empty folder. `scripts/train_meaning.py` checks their fingerprints and reads them as plain data.

**To improve it:**

1. Add situations, not spellings. A new kind of event helps more than ten ways to write one.
2. Run `python3 scripts/train_search.py` and `python3 scripts/train_meaning.py FOLDER` (both need scikit-learn), then `npm run build`.
3. Run `node tests/test_search_intent.mjs`, `node tests/test_search.mjs`, `node tests/test_search_emergency.mjs` and `node tests/test_search_terms.mjs`.

Never copy phrases from `tests/data/search-holdout.json` or `tests/data/finer-holdout.json` here. Those files measure Haq on words it has not seen.
