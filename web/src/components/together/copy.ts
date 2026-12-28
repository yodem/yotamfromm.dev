// Copy for the יחד surfaces, from messages/he.json (together.ui). Server components only.
import { HE, heT } from "@/i18n/he";

const U = HE.together.ui;
const t = () => heT("together.ui");

/** A part shows only its ordinal ("2"), taken from series.order (R-AP-28): never "n of m". */
export const partOf = (n: number) => t()("partOf", { n });
export const partsCount = (m: number) => t()("partsCount", { m });

export const SERIES_PAGE = U.seriesPage;
export const NEXT_PART = U.nextPart;
export const SERIES_DONE = U.seriesDone;
export const SERIES_LEAD = U.seriesLead;
export const LATEST_PART = U.latestPart;
