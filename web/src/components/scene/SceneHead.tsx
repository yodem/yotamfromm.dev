import type { ReactNode } from "react";
import type { Mode } from "@/lib/modes";
import { SEATS } from "./seats";
import "./scene.css";

/**
 * The opener of the three modes: a seat at the desk of the home picture. The mode's own part of that drawing sits on the
 * mode's ground and its wall fades into it, so the band has no picture edge; the words stand on the ground beside it.
 * One component, three compositions (scene.css, data-seat): philosopher and developer have the picture at the inline
 * end, together has it in the middle with one side for each half.
 * size="home" is a mode's own home and may carry the newest piece (`lead`); size="index" is the short head of a list.
 * The picture is decoration: the h1 names the page.
 */
export default function SceneHead({
  mode,
  size = "index",
  title,
  id,
  intro,
  extra,
  lead,
  className,
}: {
  mode: Mode;
  size?: "home" | "index";
  title: ReactNode;
  id?: string;
  /** the line under the title */
  intro?: ReactNode;
  /** under the line: the developer's contact button and employer */
  extra?: ReactNode;
  /** the newest piece (SceneLead) */
  lead?: ReactNode;
  className?: string;
}) {
  const pic = SEATS[mode];
  const Tag = size === "home" ? "section" : "header";
  return (
    <Tag className={["scene", className].filter(Boolean).join(" ")} data-seat={mode} data-size={size} aria-labelledby={size === "home" ? id : undefined}>
      <div className="scene-pic" aria-hidden="true">
        <img src={pic.src} alt="" width={pic.width} height={pic.height} loading="eager" decoding="async" fetchPriority={size === "home" ? "high" : "auto"} />
      </div>
      <div className="scene-text">
        <h1 id={id} className="scene-title">
          {title}
        </h1>
        {intro ? <p className="scene-intro">{intro}</p> : null}
        {extra}
      </div>
      {lead}
    </Tag>
  );
}
