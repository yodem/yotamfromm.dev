import { EPIGRAPH, EPIGRAPH_REF } from "@/lib/site";

// The site's epigraph (Ecclesiastes 7:18), exactly as Yotam gave it. One component, so it reads the same everywhere.
export default function Epigraph({ className = "epigraph" }: { className?: string }) {
  return (
    <figure className={className}>
      <blockquote>
        <p>{EPIGRAPH}</p>
      </blockquote>
      <figcaption>{EPIGRAPH_REF}</figcaption>
    </figure>
  );
}
