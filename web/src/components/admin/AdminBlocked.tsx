import type { AdminPageGate } from "@/lib/admin-guard";
import { adminForbiddenCopy } from "@/components/errors/copy";
import { errorPose } from "@/components/errors/poses";
import "../../styles/errors.css";
import NotConfigured from "./NotConfigured";

/**
 * What an admin page shows instead of itself: the not-configured notice, or the 403 view for a non-allowlisted user:
 * the character blocking the door, in the admin palette (the .admin-bar class switches tokens.css's Restrained scene on).
 * Generic on purpose: no role, path or reason is named.
 */
export default function AdminBlocked({ gate }: { gate: Exclude<AdminPageGate, { kind: "ok" }> }) {
  if (gate.kind === "not-configured") return <NotConfigured />;
  const c = adminForbiddenCopy();
  const pose = errorPose("admin-403");
  return (
    <main className="admin-main admin-bar err" data-error-mode="admin" data-error-code="403">
      <img className="err-pose" src={pose.src} alt="" width={pose.width} height={pose.height} decoding="async" />
      <div className="err-text">
        <p className="err-code">{c.label}</p>
        <h1>{c.title}</h1>
        <p role="alert">{c.line}</p>
        <div className="actions">
          <a className="btn btn-primary" href="/api/auth/signout/">
            {c.signOut}
          </a>
          <a className="btn" href="/">
            {c.home}
          </a>
        </div>
      </div>
    </main>
  );
}
