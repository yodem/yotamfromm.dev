// v1's two scene names. v3 routes by mode (src/lib/modes.ts: counterpart()); these names survive only for the v1
// local editor (lib/editor.ts, lib/revalidate.ts, the content.ts bridge), which Phase 3 replaces.
export type Scene = "dev" | "phil";
export type PageScene = Scene | "home";
