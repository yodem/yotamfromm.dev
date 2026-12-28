import navJson from "../../content/nav.json";
import { z } from "zod";

const labelKeyItem = z.object({ href: z.string(), labelKey: z.string() });
const labelItem = z.object({ href: z.string(), label: z.string() });
const menuItem = z.union([labelKeyItem, labelItem]);

const navSchema = z.object({
  staticRoutes: z.array(z.string()),
  sectionOwners: z.array(z.object({ prefix: z.string(), owner: z.string() })),
  menus: z.object({
    home: z.array(labelKeyItem),
    developer: z.array(labelKeyItem),
    together: z.array(labelKeyItem),
    philosopher: z.array(menuItem),
    shared: z.array(labelKeyItem),
  }),
});

export type NavData = z.infer<typeof navSchema>;

/** Parse injected configuration with the same runtime validation used for the checked-in navigation data. */
export function loadNavData(source: unknown = navJson): NavData {
  return navSchema.parse(source);
}

export const NAV_DATA = loadNavData();
