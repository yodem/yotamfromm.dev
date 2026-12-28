// js-yaml 3.x ships no types (it comes in through gray-matter). Only what lib/topics uses.
declare module "js-yaml" {
  export const CORE_SCHEMA: unknown;
  export function safeLoad(input: string, options?: { schema?: unknown; filename?: string }): unknown;
  export function safeDump(
    input: unknown,
    options?: { schema?: unknown; lineWidth?: number; noRefs?: boolean; sortKeys?: boolean },
  ): string;
}
