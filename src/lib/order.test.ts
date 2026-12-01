import { describe, expect, it } from "vitest";
import { MAX_KEY_LENGTH, isOrderKey, needsRenumbering, orderBetween, orderRun } from "./order";

/** A small seeded random source, so a failing run can be replayed. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

describe("orderBetween", () => {
  it("gives a first key to an empty column", () => {
    expect(orderBetween(null, null)).toBe("a0");
  });

  it("counts up when appending and down when prepending", () => {
    expect(orderBetween("a0", null)).toBe("a1");
    expect(orderBetween("a9", null)).toBe("aA");
    expect(orderBetween("az", null)).toBe("b00");
    expect(orderBetween(null, "a0")).toBe("Zz");
  });

  it("puts a key strictly between two neighbours, including neighbours that are very close", () => {
    for (const [a, b] of [["a0", "a1"], ["a1", "a2"], ["a0V", "a1"], ["a0", "a0V"], ["a1V", "a1W"], ["az", "b00"], ["a0z", "a1"], ["Zz", "a0"]] as const) {
      const m = orderBetween(a, b);
      expect(a < m && m < b).toBe(true);
      expect(isOrderKey(m)).toBe(true);
    }
  });

  it("refuses neighbours that are not in order, and keys that are not keys", () => {
    expect(() => orderBetween("a1", "a0")).toThrow(/out of order/);
    expect(() => orderBetween("a1", "a1")).toThrow(/out of order/);
    expect(() => orderBetween("a10", null)).toThrow(/ending in zero/);
    expect(() => orderBetween("5", null)).toThrow(/Not an order key/);
    expect(() => orderBetween("c0", null)).toThrow(/too short/);
  });

  it("keeps a column sorted through thousands of random drops, with every key distinct and valid", () => {
    const random = seeded(7);
    const column: string[] = [];
    for (let i = 0; i < 3000; i++) {
      const slot = Math.floor(random() * (column.length + 1));
      const key = orderBetween(column[slot - 1] ?? null, column[slot] ?? null);
      column.splice(slot, 0, key);
    }
    expect(column).toEqual([...column].sort());
    expect(new Set(column).size).toBe(column.length);
    expect(column.every(isOrderKey)).toBe(true);
    expect(Math.max(...column.map((k) => k.length))).toBeLessThan(MAX_KEY_LENGTH);
  });

  it("keeps keys tiny when tasks are always added at the end, the way most boards are used", () => {
    let last: string | null = null;
    for (let i = 0; i < 5000; i++) last = orderBetween(last, null);
    expect(last!.length).toBeLessThanOrEqual(4);
  });

  it("keeps keys tiny when tasks are always added at the top", () => {
    let first: string | null = null;
    for (let i = 0; i < 5000; i++) first = orderBetween(null, first);
    expect(first!.length).toBeLessThanOrEqual(4);
  });

  it("copes with the worst case, dropping again and again into the same gap, and says to renumber long before the hard limit", () => {
    let a = "a0";
    const b = "a1";
    let renumberAt = -1;
    let longest = 0;
    for (let i = 0; i < 600 && (renumberAt < 0 || i < renumberAt + 20); i++) {
      a = orderBetween(a, b);
      longest = Math.max(longest, a.length);
      if (renumberAt < 0 && needsRenumbering(a)) renumberAt = i;
      expect(isOrderKey(a)).toBe(true);
      expect(a < b).toBe(true);
    }
    expect(renumberAt).toBeGreaterThan(100);
    expect(longest).toBeLessThan(MAX_KEY_LENGTH);
  });

  it("orders by plain byte comparison, which is what the database column uses", () => {
    const keys = ["b00", "a0", "Zz", "a1", "a0V", "aZ", "az"];
    expect([...keys].sort()).toEqual(["Zz", "a0", "a0V", "a1", "aZ", "az", "b00"]);
  });
});

describe("orderRun", () => {
  it("makes the requested number of keys, in order and distinct, and keeps them short", () => {
    const keys = orderRun(500);
    expect(keys).toHaveLength(500);
    expect(keys).toEqual([...keys].sort());
    expect(new Set(keys).size).toBe(500);
    expect(Math.max(...keys.map((k) => k.length))).toBeLessThanOrEqual(3);
  });

  it("fits a long run between two existing keys without the keys running away", () => {
    const keys = orderRun(300, "a0", "a1");
    expect(keys.every((k) => k > "a0" && k < "a1" && isOrderKey(k))).toBe(true);
    expect(keys).toEqual([...keys].sort());
    expect(new Set(keys).size).toBe(300);
    expect(Math.max(...keys.map((k) => k.length))).toBeLessThan(10);
  });

  it("fills before the first key and after the last", () => {
    const before = orderRun(30, null, "a5");
    expect(before.every((k) => k < "a5")).toBe(true);
    expect(before).toEqual([...before].sort());
    const after = orderRun(30, "a5", null);
    expect(after.every((k) => k > "a5")).toBe(true);
  });

  it("makes none when asked for none", () => {
    expect(orderRun(0)).toEqual([]);
    expect(orderRun(-3)).toEqual([]);
  });
});

describe("isOrderKey", () => {
  it("accepts what the database accepts and nothing else", () => {
    for (const ok of ["a0", "a1V", "Zz", "b00", "a0Vz"]) expect(isOrderKey(ok)).toBe(true);
    for (const bad of ["", "5", "a1 ", "a-1", "é1", "c0", "a10", "x".repeat(65), `A${"0".repeat(26)}`]) expect(isOrderKey(bad)).toBe(false);
  });
});
