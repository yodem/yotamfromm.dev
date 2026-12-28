import type { ItemType, Mode } from "@/lib/schema";

// Hebrew labels for the admin. Never the word "phil" in copy.
export const MODE_NAME: Record<Mode, string> = { developer: "Developer", together: "יחד", philosopher: "פילוסוף" };
export const TYPE_NAME: Record<ItemType, string> = { post: "פוסט", article: "מאמר", study: "עבודה או סיכום לימוד", project: "פרויקט" };
export const STATUS_NAME = { draft: "טיוטה", published: "פורסם" } as const;
