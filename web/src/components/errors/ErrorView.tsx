import { ERROR_LINKS, errorCopy, type ErrorCode, type ErrorMode } from "./copy";
import { errorPose } from "./poses";
import "../../styles/errors.css";

/**
 * One error page for every mode and code (404, 403, 500): the character's pose, the code label, the title and line, and
 * two plain links (a full load is the safe way out of a crash, and global-error has no router) that stay inside the section that failed. A 500 shows "try again" when the boundary passes `onRetry` (error.tsx's
 * reset). Nothing internal is shown: no message, no stack; `digest` appears at most as a short reference.
 */
export default function ErrorView({ mode, code, onRetry, digest }: { mode: ErrorMode; code: ErrorCode; onRetry?: () => void; digest?: string }) {
  const c = errorCopy(mode, code);
  const pose = errorPose(`${mode}-${code}`);
  const links = ERROR_LINKS[mode];
  return (
    <section className="err" data-error-mode={mode} data-error-code={code}>
      <title>{c.title}</title>
      <img className="err-pose" src={pose.src} alt="" width={pose.width} height={pose.height} decoding="async" />
      <div className="err-text">
        <p className="err-code">{c.label}</p>
        <h1 className="page-title">{c.title}</h1>
        <p className="lead">{c.line}</p>
        <div className="actions">
          {code === "500" && onRetry ? (
            <button type="button" className="btn btn-primary" onClick={onRetry}>
              {c.retry}
            </button>
          ) : null}
          <a className={code === "500" && onRetry ? "btn" : "btn btn-primary"} href={links.home}>
            {c.home}
          </a>
          <a className="btn" href={links.latest}>
            {c.latest}
          </a>
        </div>
        {digest ? <p className="err-ref">{c.ref.replace("{id}", digest.slice(0, 10))}</p> : null}
      </div>
    </section>
  );
}
