import { serializeJsonLd, type JsonLdDoc } from "@/lib/seo/jsonld";

/** A native ld+json script in the server HTML ("<" escaped). Pass the doc from lib/seo/jsonld builders. */
export default function JsonLd({ data }: { data: JsonLdDoc | JsonLdDoc[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
