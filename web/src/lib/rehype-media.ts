// Body media for rendered Markdown. A paragraph that holds only one of these becomes a <figure>:
//   ![caption](/media/<slug>/x.webp|png|jpg|jpeg|avif|gif)  -> <img loading="lazy" decoding="async"> + <figcaption>
//   ![caption](/media/<slug>/x.mp4|webm)                    -> <video controls preload="metadata" playsinline> + <figcaption>
//   a YouTube URL alone on its line (watch?v=, youtu.be/, shorts/), or ![caption](<youtube url>)
//                                                           -> a youtube-nocookie.com iframe in a 16:9 wrapper
// Local media must live under /media/ (public/media/<slug>/); any other image keeps today's plain <img>. Media written
// above the first paragraph (the thesis) moves to directly after it. A body with no media is returned untouched.
import type { Element, ElementContent, Root, RootContent, Text } from "hast";

const IMAGE = /^\/media\/[^?#]+\.(?:webp|png|jpe?g|avif|gif)$/i;
const VIDEO = /^\/media\/[^?#]+\.(?:mp4|webm)$/i;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id of a YouTube watch / short-link / shorts URL, or null. */
export function youtubeId(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  let id: string | undefined;
  if (host === "youtube.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v") ?? undefined;
    else id = /^\/shorts\/([^/]+)\/?$/.exec(u.pathname)?.[1];
  } else if (host === "youtu.be") id = u.pathname.slice(1).replace(/\/$/, "");
  return id && YT_ID.test(id) ? id : null;
}

const el = (tagName: string, properties: Element["properties"], children: ElementContent[] = []): Element => ({ type: "element", tagName, properties, children });
const text = (value: string): Text => ({ type: "text", value });
const isBlank = (n: RootContent) => n.type === "text" && !n.value.trim();

function figure(kind: "image" | "video" | "embed", media: Element, caption: string): Element {
  const children: ElementContent[] = [media];
  if (caption) children.push(el("figcaption", {}, [text(caption)]));
  return el("figure", { className: ["media-figure", `media-${kind}`] }, children);
}

function convert(p: Element): Element | null {
  if (p.tagName !== "p") return null;
  const kids = p.children.filter((n) => !isBlank(n as RootContent));
  if (kids.length !== 1) return null;
  const only = kids[0];
  if (only.type === "text") {
    const id = youtubeId(only.value);
    return id && !/\s/.test(only.value.trim()) ? embed(id, "") : null;
  }
  if (only.type !== "element") return null;
  if (only.tagName === "a") {
    // gfm's autolink literal: the link text is the URL itself
    const href = String(only.properties.href ?? "");
    const label = only.children.length === 1 && only.children[0].type === "text" ? only.children[0].value : "";
    const id = label === href ? youtubeId(href) : null;
    return id ? embed(id, "") : null;
  }
  if (only.tagName !== "img") return null;
  const src = String(only.properties.src ?? "");
  const caption = String(only.properties.alt ?? "").trim();
  if (IMAGE.test(src)) {
    return figure("image", el("img", { src, alt: caption, loading: "lazy", decoding: "async" }), caption);
  }
  if (VIDEO.test(src)) {
    const props: Element["properties"] = { src, controls: true, preload: "metadata", playsInline: true };
    if (caption) props.ariaLabel = caption;
    return figure("video", el("video", props), caption);
  }
  const id = youtubeId(src);
  return id ? embed(id, caption) : null;
}

function embed(id: string, caption: string): Element {
  const frame = el("iframe", {
    src: `https://www.youtube-nocookie.com/embed/${id}`,
    loading: "lazy",
    title: caption || "YouTube",
    allow: "accelerometer; encrypted-media; picture-in-picture",
    allowFullScreen: true,
    referrerPolicy: "strict-origin-when-cross-origin",
  });
  return figure("embed", el("div", { className: ["media-frame"] }, [frame]), caption);
}

export default function rehypeMedia() {
  return (tree: Root) => {
    const made = new Set<RootContent>();
    const nodes = tree.children.map((n) => {
      const f = n.type === "element" ? convert(n) : null;
      if (f) made.add(f);
      return f ?? n;
    });
    if (!made.size) return;
    const firstP = nodes.findIndex((n) => n.type === "element" && n.tagName === "p");
    if (firstP < 0) {
      tree.children = nodes;
      return;
    }
    const lead = nodes.slice(0, firstP);
    const moved = lead.filter((n) => made.has(n));
    tree.children = [
      ...lead.filter((n) => !made.has(n)),
      nodes[firstP],
      ...moved,
      ...nodes.slice(firstP + 1),
    ];
  };
}
