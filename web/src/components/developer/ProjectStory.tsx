import Html from "@/components/Html";
import { renderMarkdown } from "@/lib/markdown";
import type { Item } from "@/lib/schema";
import { localeOfMode } from "@/i18n/routing";
import { devCopy } from "./copy";
import { parseStory } from "./story";

// The three story rows (problem -> built -> changed) plus the project's links. Rows, not nested cards: a dot in
// the row's colour, the heading, the text. A part the item does not have is left out (no sample text, no label).
export default async function ProjectStory({ item, headingLevel = 3 }: { item: Pick<Item, "summary" | "body"> & { mode?: Item["mode"]; lang?: Item["lang"] }; headingLevel?: 2 | 3 | 4 }) {
  const locale = localeOfMode(item.mode ?? "developer");
  const DEV = devCopy(locale);
  const story = parseStory(item);
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const rows = [
    { key: "problem", title: DEV.story.problem, md: story.problem },
    { key: "built", title: DEV.story.built, md: story.built },
    { key: "changed", title: DEV.story.changed, md: story.changed },
  ] as const;
  const shown = rows.filter((r) => r.md);
  const html = await Promise.all(shown.map((r) => renderMarkdown(r.md as string, item.lang ?? locale)));
  const rest = story.rest ? await renderMarkdown(story.rest, item.lang ?? locale) : "";
  return (
    <div className="dev-story">
      {shown.length ? (
      <ol className="dev-story-rows">
        {shown.map((r, i) => (
          <li key={r.key} className="dev-story-row" data-part={r.key}>
            <H className="dev-story-head">
              <span className="dev-story-dot" aria-hidden="true" />
              {r.title}
            </H>
            <Html html={html[i]} className="dev-story-text prose" />
          </li>
        ))}
      </ol>
      ) : null}
      {rest ? <Html html={rest} className="dev-story-rest prose" /> : null}
      {story.links.length ? (
        <ul className="dev-links" aria-label={DEV.links}>
          {story.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} rel="noopener noreferrer">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
