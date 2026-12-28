// Renders markdown that was converted by lib/markdown.ts (raw HTML in the source is already dropped).
export default function Html({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
