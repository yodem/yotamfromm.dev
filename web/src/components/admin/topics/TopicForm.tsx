"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { MODE_NAME } from "@/components/admin/labels";
import { MODES, type Mode } from "@/lib/schema";
import type { Topic } from "@/lib/topics/schema";
import type { TopicFormCopy } from "./strings";
import { linesToSources, sendTopic, type SaveState } from "./request";

/** Adds a topic (no `topic` prop: it starts as a proposal) or edits one's text fields. */
export default function TopicForm({ csrf, topic, copy: C }: { csrf: string; topic?: Topic; copy: TopicFormCopy }) {
  const router = useRouter();
  const uid = useId();
  const [title, setTitle] = useState(topic?.topic ?? "");
  const [mode, setMode] = useState<Mode>(topic?.mode ?? "developer");
  const [angle, setAngle] = useState(topic?.angle ?? "");
  const [sources, setSources] = useState((topic?.sources ?? []).join("\n"));
  const [state, setState] = useState<SaveState>("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const fields = { topic: title, mode, angle, sources: linesToSources(sources) };
    const out = topic
      ? await sendTopic(csrf, "PATCH", { action: "edit", ...fields }, topic.id)
      : await sendTopic(csrf, "POST", fields);
    setState(out);
    if (out === "done") {
      if (!topic) {
        setTitle("");
        setAngle("");
        setSources("");
      }
      router.refresh();
    }
  }

  const f = (name: string) => `${uid}-${name}`;
  return (
    <form className="admin-form" onSubmit={submit}>
      <div className="admin-field">
        <label htmlFor={f("topic")}>{C.fields.topic}</label>
        <input id={f("topic")} value={title} required maxLength={200} dir="auto" onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="admin-field">
        <label htmlFor={f("mode")}>{C.fields.mode}</label>
        <select id={f("mode")} value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          {MODES.map((m) => (
            <option key={m} value={m}>
              {MODE_NAME[m]}
            </option>
          ))}
        </select>
      </div>
      <div className="admin-field">
        <label htmlFor={f("angle")}>{C.fields.angle}</label>
        <textarea
          id={f("angle")}
          value={angle}
          rows={3}
          maxLength={1000}
          dir="auto"
          aria-describedby={f("angle-hint")}
          onChange={(e) => setAngle(e.target.value)}
        />
        <p id={f("angle-hint")} className="admin-hint">
          {C.fields.angleHint}
        </p>
      </div>
      <div className="admin-field">
        <label htmlFor={f("sources")}>{C.fields.sources}</label>
        <textarea
          id={f("sources")}
          value={sources}
          rows={3}
          dir="auto"
          aria-describedby={f("sources-hint")}
          onChange={(e) => setSources(e.target.value)}
        />
        <p id={f("sources-hint")} className="admin-hint">
          {C.fields.sourcesHint}
        </p>
      </div>
      <button type="submit" disabled={!title.trim() || state === "busy"}>
        {C.submit}
      </button>
      <span aria-live="polite">
        {state === "busy" ? ` ${C.busy}` : state === "done" ? ` ${C.done}` : ""}
      </span>
      {state === "error" || state === "conflict" ? <p role="alert">{state === "conflict" ? C.conflict : C.error}</p> : null}
    </form>
  );
}
