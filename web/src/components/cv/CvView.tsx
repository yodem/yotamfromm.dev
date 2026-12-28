import type { ReactNode } from "react";
import AppLink from "@/components/AppLink";
import { EMPLOYER_URL } from "@/lib/site";
import { CV_COPY } from "./copy";
import { GuideHint } from "@/components/guide/Guide";
import { splitSkills, type CvDoc, type CvSection, type SectionKey } from "./cv-data";
import CvTimeline, { type TimelineLabels } from "./CvTimeline";
import { buildTimeline } from "./timeline";
import DownloadCv from "./DownloadCv";
import type { CvProject } from "./pdf";
import Portrait from "./Portrait";

// The CV page body (r7 C1-C4): an intro card (portrait, name, the current role, links, the PDF), the summary, the
// interactive life timeline (experience, education, service, community, awards: CvTimeline) and the remaining
// sections (skills, projects). Full width (G9); only running text keeps a reading measure.
const IN_TIMELINE = new Set<SectionKey>(["experience", "education", "awards", "community", "speaking"]);

export default function CvView({ cv, projects, employer }: { cv: CvDoc; projects: CvProject[]; employer: ReactNode }) {
  const summary = cv.sections.find((s) => s.key === "summary");
  const rest = cv.sections.filter((s) => s.key !== "summary" && !IN_TIMELINE.has(s.key));
  const entries = buildTimeline(cv);
  return (
    <div className="cv-page">
      <GuideHint id="cv-top" place="index" text={CV_COPY.guideHint} locale="en" />
      <section className="cv-intro" aria-label={CV_COPY.name}>
        <Portrait size="md" priority />
        <div className="cv-intro-body">
          <p className="cv-name">{CV_COPY.name}</p>
          <div className="cv-now">
            <span className="cv-now-label">{CV_COPY.now}</span>
            {employer}
          </div>
          {summary ? summary.groups.flatMap((g) => g.entries).map((e) => <p className="cv-text" key={e.id} data-fact={e.id}>{e.text}</p>) : null}
          <ul className="cv-links">
            <li>
              <a href={EMPLOYER_URL} lang="en" dir="ltr" rel="noopener noreferrer">github.com/Sefaria</a>
            </li>
            <li>
              <AppLink href="/about/">{CV_COPY.about}</AppLink>
            </li>
            <li>
              <AppLink href="/contact/">{CV_COPY.contact}</AppLink>
            </li>
          </ul>
          <DownloadCv label={CV_COPY.download} hint={CV_COPY.downloadHint} />
        </div>
      </section>
      <section className="cv-section cv-timeline" aria-labelledby="cv-timeline-title">
        <h2 className="cv-section-title" id="cv-timeline-title">{CV_COPY.timelineTitle}</h2>
        <p className="cv-text">{CV_COPY.timelineLead}</p>
        <CvTimeline entries={entries} labels={timelineLabels()} />
      </section>
      <div className="cv-main">
        {rest.map((s) => (
          <Section key={s.key} section={s} />
        ))}
        {projects.length ? <Projects projects={projects} /> : null}
      </div>
    </div>
  );
}

function timelineLabels(): TimelineLabels {
  return {
    filterLabel: CV_COPY.filterLabel,
    all: CV_COPY.filterAll,
    kinds: CV_COPY.kinds,
    current: CV_COPY.currentBadge,
    expand: CV_COPY.expand,
    collapse: CV_COPY.collapse,
    related: CV_COPY.relatedLabel,
    undated: CV_COPY.undated,
    count: CV_COPY.count,
    empty: CV_COPY.empty,
  };
}

function Section({ section }: { section: CvSection }) {
  const id = `cv-${section.key}`;
  return (
    <section className={`cv-section cv-${section.key}`} aria-labelledby={id}>
      <h2 className="cv-section-title" id={id}>{section.title}</h2>
      {section.groups.map((g, gi) => (
        <div className="cv-group" key={g.org ?? gi}>
          {g.org ? (
            <h3 className="cv-org" lang={g.orgLang === "en" ? "en" : undefined} dir={g.orgLang === "en" ? "ltr" : undefined}>
              {g.org}
            </h3>
          ) : null}
          {section.key === "skills" ? (
            g.entries.map((e) => <Skills key={e.id} text={e.text} />)
          ) : g.entries.length > 1 || g.org ? (
            <ul className="cv-entries">
              {g.entries.map((e) => (
                <li key={e.id} data-fact={e.id}>{e.text}</li>
              ))}
            </ul>
          ) : (
            <p className="cv-text" data-fact={g.entries[0].id}>{g.entries[0].text}</p>
          )}
        </div>
      ))}
    </section>
  );
}

function Skills({ text }: { text: string }) {
  return (
    <dl className="cv-skills">
      {splitSkills(text).map((p, i) => (
        <div className="cv-skill-row" key={p.label ?? i}>
          {p.label ? <dt>{p.label}</dt> : null}
          <dd>
            <ul className="cv-chips">
              {p.items.map((it) => (
                <li key={it} lang={/^[\x20-\x7E]+$/.test(it) ? "en" : undefined} dir="auto">{it}</li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Projects({ projects }: { projects: CvProject[] }) {
  return (
    <section className="cv-section cv-projects" aria-labelledby="cv-projects">
      <h2 className="cv-section-title" id="cv-projects">{CV_COPY.sections.projects}</h2>
      <ul className="cv-project-list">
        {projects.map((p) => (
          <li key={p.url}>
            <AppLink href={p.url} className="cv-project-title">{p.title}</AppLink>
            {p.summary ? <p className="cv-text">{p.summary}</p> : null}
          </li>
        ))}
      </ul>
      <p className="cv-more">
        <AppLink href="/developer/projects/">{CV_COPY.projectsAll}</AppLink>
      </p>
    </section>
  );
}
