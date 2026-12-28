// The dev-server's first guard against a double run: an exclusive lock file (O_CREAT|O_EXCL). The run table's
// "one running run" index is the second, authoritative one. A lock is stale only when its process is gone, or it is
// older than `staleMs` (a hung job that systemd's TimeoutStartSec will also kill).
import fs from "node:fs";

export interface LockInfo {
  pid: number;
  at: string;
  what: string;
}

export interface LockDeps {
  now?: () => number;
  /** True when a process with this pid exists. */
  isAlive?: (pid: number) => boolean;
  pid?: number;
}

const defaultAlive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
};

export type LockResult = { ok: true; release: () => void } | { ok: false; holder: LockInfo | null };

export function acquireLock(file: string, what: string, staleMs: number, deps: LockDeps = {}): LockResult {
  const now = deps.now ?? Date.now;
  const isAlive = deps.isAlive ?? defaultAlive;
  const pid = deps.pid ?? process.pid;
  const info: LockInfo = { pid, at: new Date(now()).toISOString(), what };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(file, "wx", 0o600);
      fs.writeSync(fd, JSON.stringify(info));
      fs.closeSync(fd);
      let released = false;
      return {
        ok: true,
        release: () => {
          if (released) return;
          released = true;
          try {
            const cur = JSON.parse(fs.readFileSync(file, "utf8")) as LockInfo;
            if (cur.pid === pid && cur.at === info.at) fs.unlinkSync(file);
          } catch {
            // already gone
          }
        },
      };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      let holder: LockInfo | null = null;
      try {
        holder = JSON.parse(fs.readFileSync(file, "utf8")) as LockInfo;
      } catch {
        holder = null; // unreadable or half-written: judged by its age below
      }
      const age = holder ? now() - Date.parse(holder.at) : now() - fs.statSync(file).mtimeMs;
      const stale = (holder !== null && !isAlive(holder.pid)) || !(age < staleMs);
      if (!stale || attempt > 0) return { ok: false, holder };
      fs.rmSync(file, { force: true }); // take over a dead job's lock once, then retry the exclusive create
    }
  }
  return { ok: false, holder: null };
}
