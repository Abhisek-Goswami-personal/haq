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

**To improve it: find the error, name the intent, widen the lesson, measure.** The model learns what a situation means. It is never fed the sentence that failed.

1. **Find the errors.** Write new sentences nobody has seen and run them. Those sentences are the exam and stay in `tests/data/`.
2. **Name the intent behind each error.** What is happening, who is affected, what do they need, and which action did Haq give instead? One cause usually explains many errors.
3. **Look for the gap, in this order:**
   - *Words:* does `words.txt` have the everyday word in all 13 language sets, in every common spelling? In December 2026 "warranty" was known in two sets only, and that one gap explained a third of the errors.
   - *Situations:* is there a kind of event the model never met? Add it to a `situations-*.txt` file in all 13 sets, told differently from the sentence that failed. Write it as a card: **what is happening + who is affected → intent → action** (the place in Haq that helps), on a `#` line above the examples. Under it, tell the same meaning with other people, places and words. A single word is never the lesson.
   - *Balance:* give the topics it is confused with some lessons too. New lessons for one topic alone make the others weaker.
4. **Train:** `python3 scripts/train_search.py` and `python3 scripts/train_meaning.py FOLDER` (both need scikit-learn), then `npm run build`.
5. **Measure, before and after:** `node tests/test_search_intent.mjs` (sentences the model has never seen), `node tests/test_search.mjs`, `node tests/test_search_emergency.mjs` and `node tests/test_search_terms.mjs`. Keep the change only if all four pass, the unseen sentences score the same or better, and no sentence about danger gets worse. Otherwise go back.

A few misses in the exam are allowed. That is on purpose: a demand for 100% would only teach the exam by heart. Someone in danger is the exception and may never land in the wrong place.

Never copy phrases from `tests/data/` here. Those files measure Haq on words it has not seen.
