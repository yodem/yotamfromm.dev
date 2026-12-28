// The CV's projects: the published developer project items (pageItems through lib/content), newest first.
import { developerProjects } from "@/lib/content";
import { itemPath } from "@/lib/routes";
import type { CvProject } from "./pdf";

export const cvProjects = (): CvProject[] =>
  developerProjects().map((p) => ({ title: p.title, summary: p.summary, url: itemPath(p) }));
