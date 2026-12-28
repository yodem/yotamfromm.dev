"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TRANSITIONS, type Topic, type TopicStatus } from "@/lib/topics/schema";
import type { TopicControlsCopy } from "./strings";
import { sendTopic, type SaveState } from "./request";

/** One topic's status moves (only the allowed ones) and its up/down reorder within the mode. */
export default function TopicControls({
  csrf,
  topic,
  first,
  last,
  copy: C,
}: {
  csrf: string;
  topic: Topic;
  first: boolean;
  last: boolean;
  copy: TopicControlsCopy;
}) {
  const router = useRouter();
  const [state, setState] = useState<SaveState>("idle");

  async function send(body: unknown) {
    setState("busy");
    const out = await sendTopic(csrf, "PATCH", body, topic.id);
    setState(out);
    if (out === "done") router.refresh();
  }
  const status = (to: TopicStatus) => send({ action: "status", status: to });
  const move = (direction: "up" | "down") => send({ action: "move", direction });
  const busy = state === "busy";

  return (
    <div className="admin-topic-controls">
      <div className="admin-topic-actions">
        {TRANSITIONS[topic.status].map((to) => (
          <button key={to} type="button" disabled={busy} onClick={() => status(to)}>
            {C.actions[to]}
          </button>
        ))}
      </div>
      <div className="admin-topic-actions">
        <button type="button" disabled={busy || first} aria-label={C.moveUp} onClick={() => move("up")}>
          {C.moveUpLabel}
        </button>
        <button type="button" disabled={busy || last} aria-label={C.moveDown} onClick={() => move("down")}>
          {C.moveDownLabel}
        </button>
      </div>
      <span aria-live="polite">{busy ? C.busy : ""}</span>
      {state === "error" || state === "conflict" ? <p role="alert">{state === "conflict" ? C.conflict : C.error}</p> : null}
    </div>
  );
}
