// The "נושאים" screen's strings, read from messages/he.json (admin.topics) on the server. The client components get
// them as props, so he.json is never bundled for the browser. Never the word "phil" in copy.
import { heT } from "@/i18n/he";
import { TRANSITIONS, type Topic, type TopicStatus } from "@/lib/topics/schema";

export const topicsT = () => heT("admin.topics");

export interface TopicFormCopy {
  fields: { topic: string; mode: string; angle: string; angleHint: string; sources: string; sourcesHint: string };
  submit: string;
  done: string;
  busy: string;
  error: string;
  conflict: string;
  safety: string;
}

export interface TopicControlsCopy {
  /** The button label per status the topic can move to. */
  actions: Partial<Record<TopicStatus, string>>;
  /** The accessible name starts with the visible word (WCAG 2.5.3, label in name). */
  moveUp: string;
  moveDown: string;
  moveUpLabel: string;
  moveDownLabel: string;
  busy: string;
  error: string;
  conflict: string;
  safety: string;
}

export function topicFormCopy(edit: boolean): TopicFormCopy {
  const t = topicsT();
  const k = edit ? "edit" : "add";
  return {
    fields: {
      topic: t("fields.topic"),
      mode: t("fields.mode"),
      angle: t("fields.angle"),
      angleHint: t("fields.angleHint"),
      sources: t("fields.sources"),
      sourcesHint: t("fields.sourcesHint"),
    },
    submit: t(`${k}.submit`),
    done: t(`${k}.done`),
    busy: t("busy"),
    error: t("error"),
    conflict: t("conflict"),
    safety: t("safety"),
  };
}

export function topicControlsCopy(topic: Topic): TopicControlsCopy {
  const t = topicsT();
  return {
    actions: Object.fromEntries(TRANSITIONS[topic.status].map((to) => [to, t(`action.${to}`)])),
    moveUp: t("move.up", { topic: topic.topic }),
    moveDown: t("move.down", { topic: topic.topic }),
    moveUpLabel: t("moveLabel.up"),
    moveDownLabel: t("moveLabel.down"),
    busy: t("busy"),
    error: t("error"),
    conflict: t("conflict"),
    safety: t("safety"),
  };
}
