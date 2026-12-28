import { describe, expect, it } from "vitest";
import { proseOf, proseWords, readingMinutes } from "@/lib/paths";

const words = (n: number, w = "word") => Array.from({ length: n }, () => w).join(" ");

describe("reading time counts prose only (r12)", () => {
  it("leaves out fenced code blocks, both fence styles", () => {
    const body = `${words(10)}\n\n\`\`\`bash\n${words(500, "cmd")}\n\`\`\`\n\n~~~prompt\n${words(300, "p")}\n~~~\n\n${words(5)}`;
    expect(proseWords(body)).toBe(15);
    expect(proseOf(body)).not.toMatch(/cmd|\bp\b/);
  });

  it("a longer inner fence is not closed by a shorter one", () => {
    const body = `a b\n\n\`\`\`\`md\n\`\`\`bash\nx y z\n\`\`\`\n\`\`\`\`\n\nc d`;
    expect(proseWords(body)).toBe(4);
  });

  it("leaves out table rows", () => {
    const body = `one two three\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nfour`;
    expect(proseWords(body)).toBe(4);
  });

  it("an unclosed fence runs to the end", () => {
    expect(proseWords(`a b c\n\`\`\`\nnever closed lots of words here`)).toBe(3);
  });

  it("a code-heavy page reads by its prose: 2,400 words of prose and 2,400 of code is 10 min, not 20", () => {
    const body = `${words(2400)}\n\n\`\`\`bash\n${words(2400, "x")}\n\`\`\``;
    expect(readingMinutes(body)).toBe(10);
    expect(readingMinutes("")).toBe(1);
  });
});
