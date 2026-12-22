# Search training examples

Haq's search works out what a person means with a small model that runs on their device. These files are the examples it learned from. They are not published with the app, so adding examples never makes Haq bigger: `app/search-model.js` always has the same size.

| File | What it holds |
|---|---|
| `situations-*.txt` | One situation per line: `intent.situation`, then the same thing as a person would type it in English, Hinglish, Hindi, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Urdu, Spanish, French and German |
| `words.txt` | Everyday words for each intent in each language |
| `haq-text.json` | Text Haq already shows in every language: kinds of scam, kinds of abuse, schemes and compliance |

**Intents:** danger, harass, money, scam, breach, schemes, business and other (nothing Haq can help with). For `scam.*`, the situation is an id from `packs/scam/world.json`, so Scam opens with that kind picked.

**To improve it:**

1. Add situations, not spellings. A new kind of event helps more than ten ways to write one.
2. Run `python3 scripts/train_search.py` (needs scikit-learn), then `npm run build`.
3. Run `node tests/test_search_intent.mjs`, `node tests/test_search.mjs` and `node tests/test_search_terms.mjs`.

Never copy phrases from `tests/data/search-holdout.json` here. That file measures Haq on words it has not seen.
