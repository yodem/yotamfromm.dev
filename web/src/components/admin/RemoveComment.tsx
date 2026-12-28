"use client";

import { useState } from "react";

/** Removes ONE comment (soft delete with a reason; the server records who and when). There is no bulk action. */
export default function RemoveComment({ id, csrf }: { id: number; csrf: string }) {
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function remove() {
    setState("busy");
    try {
      const res = await fetch(`/api/admin/comments/${id}/`, {
        method: "DELETE",
        headers: { "content-type": "application/json", "x-csrf-token": csrf },
        body: JSON.stringify({ reason }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }
  if (state === "done") return <span role="status">התגובה הוסרה.</span>;
  return (
    <span className="admin-remove">
      <label htmlFor={`reason-${id}`}>סיבת ההסרה של תגובה {id}</label>
      <input id={`reason-${id}`} value={reason} maxLength={200} dir="auto" onChange={(e) => setReason(e.target.value)} />
      <button type="button" disabled={!reason.trim() || state === "busy"} onClick={remove}>
        הסרת התגובה
      </button>
      {state === "error" ? <span role="alert"> ההסרה נכשלה. רעננו את הדף ונסו שוב.</span> : null}
    </span>
  );
}
