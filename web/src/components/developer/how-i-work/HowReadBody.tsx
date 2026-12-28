import { getTranslations } from "next-intl/server";
import Html from "@/components/Html";
import { renderMarkdown } from "@/lib/markdown";
import { readingMinutes } from "@/lib/paths";
import { CHARACTER } from "@/components/guide/character-manifest";
import { guideModeOfPath, hintPose } from "@/components/guide/characters";
import CodeCopy from "../read/CodeCopy";
import { READ } from "../read/copy";
import ReadingContents from "../read/ReadingContents";
import { shapeDevBody } from "../read/shape";
import "../read/dev-read.css";

const ARTICLE_ID = "dr-article";

// The reading layout of the developer blog (direction B, ../read) for a "How I work" page that has a Markdown body:
// title card (title, summary as the standfirst, author line), the article with chapters, code labels and copy buttons,
// and the sticky contents sidebar (a sticky bar on a phone). The pieces and the CSS are the blog's own; nothing is copied.
// `children` (the practices, the tools, the source, the next link) follow the article inside the same column.
export default async function HowReadBody({ title, summary, markdown, slug, children }: { title: string; summary: string; markdown: string; slug: string; children?: React.ReactNode }) {
  const c = await getTranslations({ locale: "en", namespace: "content" });
  const face = CHARACTER[hintPose(guideModeOfPath(`/developer/how-i-work/${slug}/`))];
  const body = shapeDevBody(await renderMarkdown(markdown, "en"), title, READ.anchor);
  const hasContents = body.chapters.length >= 2;
  const minutes = readingMinutes(markdown);
  return (
    <article className="item dr hiw-read" data-has-contents={hasContents ? "true" : undefined}>
      <header className="item-head dr-head">
        <div className="dr-head-text">
          <h1 className="page-title dr-title">{title}</h1>
          <p className="dr-standfirst">{summary}</p>
          <div className="dr-byline">
            {face ? <img className="dr-avatar" src={face.src} alt="" width={face.width} height={face.height} decoding="async" /> : null}
            <div className="dr-byline-text">
              <p className="dr-author">{READ.author}</p>
              <p className="meta">
                <span>{c("readingTime", { count: minutes })}</span>
              </p>
            </div>
          </div>
        </div>
      </header>

      {hasContents ? (
        <div className="dr-bar-wrap">
          <ReadingContents chapters={body.chapters} articleId={ARTICLE_ID} variant="bar" />
        </div>
      ) : null}

      <div className="dr-layout">
        <div className="dr-main">
          <div id={ARTICLE_ID}>
            <Html html={body.html} className="prose item-body dr-body" />
            <CodeCopy rootId={ARTICLE_ID} />
          </div>
          {children}
        </div>
        <aside className="dr-side" aria-label="About this page">
          {hasContents ? <ReadingContents chapters={body.chapters} articleId={ARTICLE_ID} variant="card" /> : null}
        </aside>
      </div>
    </article>
  );
}
