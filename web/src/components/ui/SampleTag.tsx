import { dirOf, type Locale } from "@/i18n/routing";
import { sampleLabel } from "@/lib/site";

// The label every piece that is not Yotam's own material carries. Short form shows the first part ("Sample" /
// "דוגמה") and keeps the rest for assistive tech; `long` shows the whole sentence. `locale` is the page's language.
const SEPARATOR = /\s+(?:—|:)\s+/;

export default function SampleTag({ long = false, className, locale = "he" }: { long?: boolean; className?: string; locale?: Locale }) {
  const label = sampleLabel(locale);
  const cut = SEPARATOR.exec(label);
  const short = cut ? label.slice(0, cut.index) : label;
  const rest = label.slice(short.length);
  return (
    <span className={className ? `sample-tag ${className}` : "sample-tag"} lang={locale} dir={dirOf(locale)} data-long={long ? "true" : undefined}>
      {long ? (
        label
      ) : (
        <>
          {short}
          <span className="sr-only">{rest}</span>
        </>
      )}
    </span>
  );
}
