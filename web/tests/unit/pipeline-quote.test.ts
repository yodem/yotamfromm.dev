// The verbatim-quote checker: a quote must match its source word for word. Fixtures are real Sefaria API
// responses (fetched once, 2026-10-22, read only) and real quotes from Yotam's post "בין בלעם למשה"
// (religousphilosophy.com/blog/bilaam_and_moses), so the tests exercise the texts the pipeline will meet.
import { beforeEach, describe, expect, it } from "vitest";
import {
  checkQuote,
  extractQuotes,
  normalizeHebrew,
  sefariaTextFromResponse,
  verifyEvidence,
  fetchSefariaText,
  type EvidenceEntry,
} from "../../scripts/content/quote-check";

const NUMBERS_24_16 = {
  ref: "Numbers 24:16",
  versions: [
    {
      versionTitle: "Miqra according to the Masorah",
      language: "he",
      text: "נְאֻ֗ם שֹׁמֵ֙עַ֙ אִמְרֵי־אֵ֔ל וְיֹדֵ֖עַ דַּ֣עַת עֶלְי֑וֹן מַחֲזֵ֤ה שַׁדַּי֙ יֶֽחֱזֶ֔ה נֹפֵ֖ל וּגְל֥וּי עֵינָֽיִם׃",
    },
  ],
};

const AVOT_5_19 = {
  ref: "Pirkei Avot 5:19",
  versions: [
    {
      versionTitle: "Torat Emet 357",
      language: "he",
      text: "כָּל מִי שֶׁיֵּשׁ בְּיָדוֹ שְׁלשָׁה דְבָרִים הַלָּלוּ, מִתַּלְמִידָיו שֶׁל אַבְרָהָם אָבִינוּ. וּשְׁלשָׁה דְבָרִים אֲחֵרִים, מִתַּלְמִידָיו שֶׁל בִּלְעָם הָרָשָׁע. עַיִן טוֹבָה, וְרוּחַ נְמוּכָה, וְנֶפֶשׁ שְׁפָלָה, מִתַּלְמִידָיו שֶׁל אַבְרָהָם אָבִינוּ. עַיִן רָעָה, וְרוּחַ גְּבוֹהָה, וְנֶפֶשׁ רְחָבָה, מִתַּלְמִידָיו שֶׁל בִּלְעָם הָרָשָׁע. מַה בֵּין תַּלְמִידָיו שֶׁל אַבְרָהָם אָבִינוּ לְתַלְמִידָיו שֶׁל בִּלְעָם הָרָשָׁע. תַּלְמִידָיו שֶׁל אַבְרָהָם אָבִינוּ, אוֹכְלִין בָּעוֹלָם הַזֶּה וְנוֹחֲלִין בָּעוֹלָם הַבָּא, שֶׁנֶּאֱמַר (משלי ח) לְהַנְחִיל אֹהֲבַי יֵשׁ, וְאֹצְרֹתֵיהֶם אֲמַלֵּא. אֲבָל תַּלְמִידָיו שֶׁל בִּלְעָם הָרָשָׁע יוֹרְשִׁין גֵּיהִנֹּם וְיוֹרְדִין לִבְאֵר שַׁחַת, שֶׁנֶּאֱמַר (תהלים נה) וְאַתָּה אֱלֹהִים תּוֹרִידֵם לִבְאֵר שַׁחַת, אַנְשֵׁי דָמִים וּמִרְמָה לֹא יֶחֱצוּ יְמֵיהֶם, וַאֲנִי אֶבְטַח בָּךְ:  ",
    },
  ],
};

const numbers = sefariaTextFromResponse(NUMBERS_24_16);
const avot = sefariaTextFromResponse(AVOT_5_19);

describe("normalizeHebrew", () => {
  it("strips cantillation, meteg, sof pasuq and turns maqaf into a space", () => {
    expect(normalizeHebrew("אִמְרֵי־אֵ֔ל")).toBe("אִמְרֵי אֵל");
    expect(normalizeHebrew("עֵינָֽיִם׃")).toBe("עֵינָיִם");
  });
  it("keeps niqqud by default and drops it on request", () => {
    expect(normalizeHebrew("שָׁלוֹם")).toBe("שָׁלוֹם");
    expect(normalizeHebrew("שָׁלוֹם", { niqqud: false })).toBe("שלום");
  });
  it("drops punctuation and quote marks of every kind, and folds whitespace", () => {
    expect(normalizeHebrew('״עַיִן טוֹבָה,  וְרוּחַ" - נְמוּכָה.״')).toBe("עַיִן טוֹבָה וְרוּחַ נְמוּכָה");
    expect(normalizeHebrew("“a”  ‘b’ – c")).toBe("a b c");
  });
  it("removes HTML tags and Sefaria footnote markers", () => {
    expect(normalizeHebrew('<b>אֱלֹהִים</b><sup class="footnote-marker">1</sup><i class="footnote">הערה</i> בָּרָא')).toBe(
      "אֱלֹהִים בָּרָא",
    );
  });
  it("reads ketiv/qere as the qere (Genesis 25:23)", () => {
    const src =
      'שְׁנֵ֤י <span class="mam-kq"><span class="mam-kq-k">(גיים)</span> <span class="mam-kq-q">[גוֹיִם֙]</span></span> בְּבִטְנֵ֔ךְ';
    expect(normalizeHebrew(src, { niqqud: false })).toBe("שני גוים בבטנך");
    expect(checkQuote("שני גוים בבטנך", src).status).toBe("niqqud-differs");
  });
  it("is stable under Unicode normalisation (NFC vs NFD)", () => {
    const s = "שֹׁמֵעַ";
    expect(normalizeHebrew(s.normalize("NFD"))).toBe(normalizeHebrew(s.normalize("NFC")));
  });
});

describe("sefariaTextFromResponse", () => {
  it("returns the Hebrew text of a v3 response", () => {
    expect(numbers).toContain("נְאֻ֗ם");
  });
  it("flattens nested arrays (a range of verses)", () => {
    expect(sefariaTextFromResponse({ versions: [{ language: "he", text: [["א", "ב"], ["ג"]] }] })).toBe("א ב ג");
  });
  it("returns an empty string when there is no Hebrew version", () => {
    expect(sefariaTextFromResponse({ versions: [] })).toBe("");
    expect(sefariaTextFromResponse({})).toBe("");
  });
});

// Jeremiah 9:23 and 1:6 as Sefaria returns them (Miqra according to the Masorah), with its {ס} marker HTML.
const JER_9_23 =
  'כִּ֣י אִם־בְּזֹ֞את יִתְהַלֵּ֣ל הַמִּתְהַלֵּ֗ל הַשְׂכֵּל֮ וְיָדֹ֣עַ אוֹתִי֒ כִּ֚י אֲנִ֣י יְהֹוָ֔ה עֹ֥שֶׂה חֶ֛סֶד מִשְׁפָּ֥ט וּצְדָקָ֖ה בָּאָ֑רֶץ כִּֽי־בְאֵ֥לֶּה חָפַ֖צְתִּי נְאֻם־יְהֹוָֽה׃&nbsp;<span class="mam-spi-samekh">{ס}</span>&nbsp;&nbsp;';
const JER_1_6 =
  'וָאֹמַ֗ר אֲהָהּ֙ אֲדֹנָ֣י יֱהֹוִ֔ה הִנֵּ֥ה לֹֽא־יָדַ֖עְתִּי דַּבֵּ֑ר כִּי־נַ֖עַר אָנֹֽכִי׃&nbsp;<span class="mam-spi-samekh">{ס}</span>';

describe("the divine name and section markers", () => {
  it("reads his ה' for the Tetragrammaton as a match (Jeremiah 9:23, quoted in his Bilaam post)", () => {
    expect(checkQuote("כִּי אֲנִי ה' עֹשֶׂה חֶסֶד מִשְׁפָּט וּצְדָקָה בָּאָרֶץ", JER_9_23).status).toBe("match");
    expect(checkQuote("כִּי בְאֵלֶּה חָפַצְתִּי נְאֻם ה׳", JER_9_23).status).toBe("match");
  });
  it("handles the other pointing (יֱהֹוִה after אֲדֹנָי) with an elision (Jeremiah 1:6)", () => {
    expect(checkQuote("אֲהָהּ אֲדֹנָי ה'... כִּי נַעַר אָנֹכִי", JER_1_6).status).toBe("match");
  });
  it("does not let {ס} leave a stray letter that a quote could match", () => {
    expect(normalizeHebrew(JER_1_6).endsWith("אָנֹכִי")).toBe(true);
  });
  it("does not rewrite ordinary words that contain the same letters", () => {
    expect(normalizeHebrew("יהודה")).toBe("יהודה");
  });
});

describe("checkQuote against real Sefaria text", () => {
  it("matches Yotam's quote of Numbers 24:16 (his niqqud, no cantillation, maqaf as a space)", () => {
    const r = checkQuote("נְאֻם שֹׁמֵעַ אִמְרֵי אֵל וְיֹדֵעַ דַּעַת עֶלְיוֹן", numbers);
    expect(r.status).toBe("match");
  });
  it("matches his Avot 5:19 quote although he wrote a dash where the source has a comma", () => {
    const q = "עַיִן טוֹבָה, וְרוּחַ נְמוּכָה, וְנֶפֶשׁ שְׁפָלָה - מִתַּלְמִידָיו שֶׁל אַבְרָהָם אָבִינוּ";
    expect(checkQuote(q, avot).status).toBe("match");
  });
  it("fails a quote with one word changed", () => {
    const r = checkQuote("עַיִן טוֹבָה, וְרוּחַ גְּבוֹהָה, וְנֶפֶשׁ שְׁפָלָה", avot);
    expect(r.status).toBe("mismatch");
  });
  it("fails a quote with a word added", () => {
    expect(checkQuote("נְאֻם שֹׁמֵעַ אִמְרֵי אֵל חַי וְיֹדֵעַ", numbers).status).toBe("mismatch");
  });
  it("fails a spelling change (ktiv male) even without niqqud", () => {
    expect(checkQuote("שלושה דברים הללו", avot).status).toBe("mismatch");
  });
  it("reports niqqud-only differences as their own status, never as a plain match", () => {
    const r = checkQuote("נְאִם שֹׁמֵעַ אִמְרֵי אֵל", numbers);
    expect(r.status).toBe("niqqud-differs");
  });
  it("accepts an unpointed quote of a pointed source as niqqud-differs", () => {
    expect(checkQuote("שומע אמרי אל", numbers).status).toBe("mismatch"); // שומע (male) is not שֹׁמֵעַ (haser)
    expect(checkQuote("שמע אמרי אל", numbers).status).toBe("niqqud-differs");
  });
  it("handles [...] elisions: every segment must appear, in order", () => {
    expect(checkQuote("עַיִן טוֹבָה [...] מִתַּלְמִידָיו שֶׁל בִּלְעָם הָרָשָׁע", avot).status).toBe("match");
    expect(checkQuote("מִתַּלְמִידָיו שֶׁל בִּלְעָם הָרָשָׁע [...] כָּל מִי שֶׁיֵּשׁ", avot).status).toBe("mismatch");
    expect(checkQuote("עַיִן טוֹבָה ... וְנֶפֶשׁ שְׁפָלָה", avot).status).toBe("match");
  });
  it("does not match across a word boundary (a quote must be whole words)", () => {
    expect(checkQuote("ן טוֹבָה", avot).status).toBe("mismatch");
  });
  it("rejects an empty quote", () => {
    expect(checkQuote("  ", avot).status).toBe("mismatch");
  });
  it("reports source-unavailable when the source text is empty", () => {
    expect(checkQuote("עַיִן טוֹבָה", "").status).toBe("source-unavailable");
  });
});

describe("extractQuotes", () => {
  it("finds ״…״ quotes with the citation that follows them, per paragraph", () => {
    const md = [
      "בנשיאת משלו הוא מכריז: ״נְאֻם שֹׁמֵעַ אִמְרֵי אֵל וְיֹדֵעַ דַּעַת עֶלְיוֹן״ (במדבר, כד, טז) - שומע את אמרי האל.",
      "",
      "פסקה בלי ציטוט.",
      "",
      "ושם: “עַיִן טוֹבָה” (פרקי אבות, ה, יט) ועוד ״כִּי נַעַר אָנֹכִי״.",
    ].join("\n");
    const q = extractQuotes(md);
    expect(q).toHaveLength(3);
    expect(q[0]).toMatchObject({ paragraph: 0, citation: "במדבר, כד, טז" });
    expect(q[0].text).toBe("נְאֻם שֹׁמֵעַ אִמְרֵי אֵל וְיֹדֵעַ דַּעַת עֶלְיוֹן");
    expect(q[1]).toMatchObject({ paragraph: 2, text: "עַיִן טוֹבָה", citation: "פרקי אבות, ה, יט" });
    expect(q[2]).toMatchObject({ paragraph: 2, text: "כִּי נַעַר אָנֹכִי", citation: undefined });
  });
  it("finds block quotes as quotes", () => {
    const q = extractQuotes("> טוֹבִים הַשְּׁנַיִם מִן־הָאֶחָד (קהלת ד, ט)\n\nטקסט.");
    expect(q[0]).toMatchObject({ paragraph: 0, text: "טוֹבִים הַשְּׁנַיִם מִן־הָאֶחָד", citation: "קהלת ד, ט" });
  });
  it("does not mistake gershayim in abbreviations (הרמב״ם, חז״ל, מו״נ) for quote marks", () => {
    const q = extractQuotes('הרמב״ם קובע ש״כל אמירה אלוהית״ (מו״נ א, סה), כדברי חז״ל ו"שמיעה מאוזנית" כאן.');
    expect(q.map((x) => x.text)).toEqual(["כל אמירה אלוהית", "שמיעה מאוזנית"]);
    expect(q[0].citation).toBe("מו״נ א, סה");
  });
  it("handles abbreviation adjectives and prefixed quotes in one paragraph (from his Bilaam post)", () => {
    const p =
      "במקורות מקראיים וחז״ליים ובמשנת הרמב״ם: הרמב״ם מבהיר שה״דיבור״ האלוהי הוא אירוע שכלי, ועל כן ״שמיעת אמרי אל״ של בלעם היא השכלה.";
    expect(extractQuotes(p).map((x) => x.text)).toEqual(["שמיעת אמרי אל"]);
  });
  it("reads a pointed word after a prefix as an opening quote (ל״יֹדֵעַ דַּעַת עֶלְיוֹן״)", () => {
    const p = "בלעם הגיע לרוח הקודש ואף ל״יֹדֵעַ דַּעַת עֶלְיוֹן״ (במדבר, כד, טז) — כלומר.";
    expect(extractQuotes(p)).toEqual([{ paragraph: 0, text: "יֹדֵעַ דַּעַת עֶלְיוֹן", citation: "במדבר, כד, טז" }]);
  });
  it("ignores short scare-quoted terms (one word)", () => {
    expect(extractQuotes("המילה ״דיבור״ כאן.")).toHaveLength(0);
  });
});

describe("verifyEvidence", () => {
  const fetchStub = (responses: Record<string, unknown>) => async (url: string) => {
    const ref = decodeURIComponent(url.split("/api/v3/texts/")[1].split("?")[0]);
    const body = responses[ref];
    return { ok: body !== undefined, status: body ? 200 : 404, json: async () => body };
  };

  it("checks Sefaria entries through the API, word for word", async () => {
    const entries: EvidenceEntry[] = [
      { id: "e1", quote: "נְאֻם שֹׁמֵעַ אִמְרֵי אֵל", source: { kind: "sefaria", ref: "Numbers 24:16" } },
      { id: "e2", quote: "עַיִן רָעָה וְרוּחַ נְמוּכָה", source: { kind: "sefaria", ref: "Pirkei Avot 5:19" } },
    ];
    const res = await verifyEvidence(entries, {
      fetch: fetchStub({ "Numbers 24:16": NUMBERS_24_16, "Pirkei Avot 5:19": AVOT_5_19 }),
    });
    expect(res.map((r) => r.status)).toEqual(["match", "mismatch"]);
    expect(res[1].verified).toBe(false);
    expect(res[0].verified).toBe(true);
  });

  it("carries each entry's citation into its result, for the cite pass to match (review fix 2026-10-23)", async () => {
    const [r] = await verifyEvidence(
      [{ id: "c1", quote: "אבג דהו", citation: "מקור, א", source: { kind: "print", ref: "x", text: "אבג דהו זחט" } }],
      { fetch: fetchStub({}) },
    );
    expect(r).toMatchObject({ verified: true, citation: "מקור, א" });
  });

  it("marks a Sefaria ref that cannot be fetched as source-unavailable, not as a match", async () => {
    const res = await verifyEvidence(
      [{ id: "e1", quote: "אבג דהו", source: { kind: "sefaria", ref: "Nowhere 1:1" } }],
      { fetch: fetchStub({}) },
    );
    expect(res[0]).toMatchObject({ status: "source-unavailable", verified: false });
  });

  it("checks non-Sefaria entries against the source text captured with them", async () => {
    const res = await verifyEvidence(
      [
        { id: "t1", quote: "כוח הדמיון", source: { kind: "trove", ref: "book:p3", text: "שם פועל כוח הדמיון של הנביא" } },
        { id: "p1", quote: "המנהג המפורסם", source: { kind: "print", ref: "מורה נבוכים, עמ' 69" } },
      ],
      { fetch: fetchStub({}) },
    );
    expect(res[0].status).toBe("match");
    // A printed translation with no captured text cannot be checked: it goes to Yotam, never passes silently.
    expect(res[1]).toMatchObject({ status: "source-unavailable", verified: false });
  });

  it("never treats niqqud-differs as verified unless the entry allows it", async () => {
    const fetch = fetchStub({ "Numbers 24:16": NUMBERS_24_16 });
    const [strict] = await verifyEvidence([{ id: "a", quote: "שמע אמרי אל", source: { kind: "sefaria", ref: "Numbers 24:16" } }], {
      fetch,
    });
    expect(strict).toMatchObject({ status: "niqqud-differs", verified: false });
    const [allowed] = await verifyEvidence(
      [{ id: "a", quote: "שמע אמרי אל", source: { kind: "sefaria", ref: "Numbers 24:16" }, allowNiqqudDifference: true }],
      { fetch },
    );
    expect(allowed.verified).toBe(true);
  });

  it("asks Sefaria for the Hebrew version of the exact ref", async () => {
    const urls: string[] = [];
    await verifyEvidence([{ id: "a", quote: "אבג", source: { kind: "sefaria", ref: "Pirkei Avot 5:19" } }], {
      fetch: async (u: string) => {
        urls.push(u);
        return { ok: true, status: 200, json: async () => AVOT_5_19 };
      },
    });
    expect(urls[0]).toBe("https://www.sefaria.org/api/v3/texts/Pirkei%20Avot%205%3A19?version=hebrew");
  });
});

describe("fetchSefariaText retries throttling only (2026-11-20: Sefaria 429s made verify-quotes flaky)", () => {
  const body = { versions: [{ language: "he", text: ["אבג דהו"] }] };
  const seq = (statuses: number[]) => {
    const calls: number[] = [];
    const fetch = async () => {
      const status = statuses[Math.min(calls.length, statuses.length - 1)];
      calls.push(status);
      return { ok: status === 200, status, json: async () => body };
    };
    return { fetch, calls };
  };
  let waits: number[] = [];
  let retry = { sleep: async (ms: number) => void waits.push(ms), random: () => 0, baseMs: 10 };
  beforeEach(() => {
    waits = [];
    retry = { sleep: async (ms: number) => void waits.push(ms), random: () => 0, baseMs: 10 };
  });

  it("retries a 429 and then reads the text", async () => {
    const s = seq([429, 200]);
    expect(await fetchSefariaText("Amos 7:13", s.fetch, retry)).toContain("אבג");
    expect(s.calls).toEqual([429, 200]);
    expect(waits).toEqual([10]);
  });

  it("gives up after four attempts on repeated 5xx", async () => {
    const s = seq([503]);
    expect(await fetchSefariaText("Amos 7:13", s.fetch, retry)).toBe("");
    expect(s.calls).toHaveLength(4);
    expect(waits).toEqual([10, 20, 40]);
  });

  it("retries a body read that fails in transit", async () => {
    let n = 0;
    const cut = async () => ({
      ok: true,
      status: 200,
      json: async () => {
        if (n++ === 0) throw new TypeError("terminated");
        return body;
      },
    });
    expect(await fetchSefariaText("Amos 7:13", cut, retry)).toContain("אבג");
    expect(n).toBe(2);
  });

  it("does not retry a malformed body, and recovers after a network error", async () => {
    let n = 0;
    const bad = async () => {
      n++;
      return { ok: true, status: 200, json: async () => { throw new SyntaxError("bad json"); } };
    };
    expect(await fetchSefariaText("Amos 7:13", bad, retry)).toBe("");
    expect(n).toBe(1);
    let m = 0;
    const flaky = async () => {
      if (m++ === 0) throw new Error("ECONNRESET");
      return { ok: true, status: 200, json: async () => body };
    };
    expect(await fetchSefariaText("Amos 7:13", flaky, retry)).toContain("אבג");
  });

  it("an unexpected body shape is source-unavailable through verifyEvidence, not a crash", async () => {
    const odd = async () => ({ ok: true, status: 200, json: async () => ({ versions: [null] }) });
    const res = await verifyEvidence([{ id: "x", quote: "אבג דהו", source: { kind: "sefaria", ref: "Amos 7:13" } }], {
      fetch: odd,
      retry,
    });
    expect(res[0]).toMatchObject({ status: "source-unavailable", verified: false });
  });

  it("does not retry a 404", async () => {
    const s = seq([404]);
    expect(await fetchSefariaText("Nowhere 1:1", s.fetch, retry)).toBe("");
    expect(s.calls).toHaveLength(1);
  });
});
