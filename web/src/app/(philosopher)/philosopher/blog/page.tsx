import { GuideHint } from "@/components/guide/Guide";
import { GUIDE_COPY } from "@/components/guide/copy";
import AppLink from "@/components/AppLink";
import { labelNames } from "@/components/labels";
import ListHead from "@/components/philosopher/ListHead";
import { BLOG_LEAD, BLOG_POSTS, BLOG_SERIES, BLOG_TITLE, BLOG_TOPICS, piecesCount } from "@/components/philosopher/copy";
import ItemGrid, { SeriesGrid } from "@/components/ui/ItemGrid";
import { categoryItems, philosopherPosts, seriesOf } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import { categoryPath } from "@/lib/routes";
import "@/styles/philosopher.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  return pageMetadata("/philosopher/blog/", BLOG_TITLE, BLOG_LEAD);
}

// The Philosopher blog (R2 P3): the posts and study notes, newest first, as paper cards (R2, round 3). Above them two
// kinds of entry point: the series (Talmud layers and the rest are series here, not nav entries, P2) as cards with
// the cover of their first part and their real count; and the topics (categories of the posts) as a list of links.
export default async function Blog() {
  const names = await labelNames();
  const posts = philosopherPosts();
  const series = seriesOf("philosopher");
  const topics = [...new Set(posts.map((p) => p.category))];
  return (
    <div className="ph-list ph-blog wide-index">
      <ListHead title={BLOG_TITLE} lead={BLOG_LEAD} />
      <GuideHint id="philosopher-blog" place="index" text={GUIDE_COPY.hints.philosopherBlog} />

      {series.length ? (
        <section className="ph-blog-series" aria-labelledby="ph-blog-series-h">
          <h2 className="ph-section-title" id="ph-blog-series-h">
            {BLOG_SERIES}
          </h2>
          <SeriesGrid mode="philosopher" slugs={series} look="philosopher" />
        </section>
      ) : null}

      {topics.length ? (
        <nav className="ph-blog-topics" aria-labelledby="ph-blog-topics-h">
          <h2 className="ph-section-title" id="ph-blog-topics-h">
            {BLOG_TOPICS}
          </h2>
          <ul className="ph-topic-list">
            {topics.map((x) => (
              <li key={x}>
                <AppLink href={categoryPath("philosopher", x)!}>{names.category(x)}</AppLink>
                <span className="ph-entry-note">{piecesCount(categoryItems("philosopher", x).length)}</span>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <section className="ph-blog-posts" aria-labelledby="ph-blog-posts-h">
        <h2 className="ph-section-title" id="ph-blog-posts-h">
          {BLOG_POSTS}
        </h2>
        <ItemGrid items={posts} look="philosopher" />
      </section>
    </div>
  );
}
