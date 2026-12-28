# /content sources

Run: `content-runs/$ARGUMENTS/`. Read `idea.md` and `meta.json` first (or the topic's entry in `content/topics.yaml`).

0. **Gather automatically first (E2):** `node web/scripts/content/research/gather.mjs $ARGUMENTS`
   - It writes `content-runs/$ARGUMENTS/sources.json`: per source the ref or URL, a date, a short extractive summary
     and candidate quotes that the quote checker found word for word. Exit 2 means the topic is missing or not
     accepted yet ("מוצע"): stop and tell Yotam.
   - Adapters by mode: philosopher → Sefaria, Trove, web; developer → repos, Trove, web; together → all four.
   - Web search runs only with `EXA_API_KEY` in the environment (Yotam's to set); without it the web is a stub.
   - Caps are in code (`DEFAULT_CAPS` in `web/src/lib/research/gather.ts`): sources per adapter and per run,
     quotes per source, words per quote, requests per run, one Exa call per run.
   - Private books (journals, archives, way-of-work notes), Sefaria work material, private or token-bearing links
     and e-mail addresses are never kept; paywalled sites are listed without their text.
   - `--only trove,sefaria` limits the adapters; `--dry-run` prints instead of writing.
   Read `sources.json`, drop what is off-topic, then curate it in step 2.
1. **Fill the gaps by hand** where the gatherer found too little, by mode:
   - **philosopher / together:**
     - **Sefaria** for primary texts. Use whatever the Sefaria connector in this session offers: to find a passage,
       `semantic_search` or `specific_keyword_search`; to read a ref, its text tool. If there is no connector or no
       such tool, read the API `https://www.sefaria.org/api/v3/texts/<ref>`.
     - **Yotam's Trove** (`trove --no-session`, read only) for his course books and Jewish Studies research.
     - The web for secondary literature.
   - **developer / together:**
     - **His repos** (`gh api repos/yodem/<repo>/...`, read only): README, docs and commits that show what the
       tool does.
     - **Approved facts** in `web/content/cv-facts.json` (status `approved` only).
2. **Write `content-runs/<slug>/sources.md`,** one entry per source:
   - what it is;
   - the exact ref: a Sefaria ref in English ("Pirkei Avot 5:19"), a Trove id with page, a URL, or a repo path;
   - why it matters to the idea.
3. **Do not quote in the draft yet.** The candidate quotes in `sources.json` feed `/content evidence`, which
   captures the chosen ones with their source text and checks them again.

Never:
- send comments, subscriber data or any visitor data to a model or a search;
- write to Trove;
- create books or subscriptions.
