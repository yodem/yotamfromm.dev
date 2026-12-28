// G23: the CMS collection registry. Every real content item lands in exactly one item collection, keys are unique
// and never shadow the editor route, and every item's frontmatter passes its collection's schema.
import { describe, expect, it } from "vitest";
import { COLLECTIONS, COLLECTION_KEYS, collectionOfItem, getCollection, inCollection, isCollectionKey } from "@/lib/cms/collections";
import { getItems } from "@/lib/items";

describe("COLLECTIONS", () => {
  it("has one entry per key, in order, and no key shadows /admin/content/item/", () => {
    expect(COLLECTIONS.map((c) => c.key)).toEqual([...COLLECTION_KEYS]);
    expect(isCollectionKey("item")).toBe(false);
    expect(getCollection("nope")).toBeUndefined();
  });

  it("the item collections partition content/items", () => {
    const items = getItems({ includeDrafts: true });
    expect(items.length).toBeGreaterThan(0);
    for (const i of items) {
      const owners = COLLECTIONS.filter((c) => inCollection(c, i));
      expect(owners.map((c) => c.key), `${i.mode}/${i.slug}`).toHaveLength(1);
      expect(collectionOfItem(i)?.dir).toBe(`items/${i.mode}`);
    }
  });

  it("every item passes its collection's schema", () => {
    for (const i of getItems({ includeDrafts: true })) {
      const { slug: _s, body: _b, ...front } = i;
      expect(collectionOfItem(i)!.schema.safeParse(front).success).toBe(true);
    }
  });

  it("only item collections offer category/series bulk actions; create templates match the filter", () => {
    for (const c of COLLECTIONS) {
      if (c.source !== "items") expect(c.bulk.filter((a) => a === "setCategory" || a === "setSeries")).toEqual([]);
      for (const t of c.create) expect(inCollection(c, t)).toBe(true);
    }
  });
});
