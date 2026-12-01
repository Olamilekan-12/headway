import { describe, expect, it } from "vitest";
import { crowd, others, viewing, whereIs } from "./presence";

describe("others", () => {
  it("lists each person once, even with several tabs, and leaves out yourself", () => {
    const out = others({ a: [{ id: "k", name: "Kemi", code: "SPR", task: null }], b: [{ id: "k", name: "Kemi", code: "BIL", task: 2 }], c: [{ id: "me", name: "Ada", code: null, task: null }], d: [{ id: "d", name: "Dayo", code: null, task: null }] }, "me");
    expect(out.map((p) => p.name)).toEqual(["Dayo", "Kemi"]);
    expect(out[1]).toMatchObject({ code: "BIL", task: 2 });
  });
  it("ignores announcements that are not shaped like one", () => {
    expect(others({ a: [{}, { id: 3 as unknown as string, name: "x" }, { id: "x" }, { id: "y", name: "" }] }, "me")).toEqual([]);
  });
  it("fills in what is missing and trims what is too long", () => {
    const [p] = others({ a: [{ id: "x", name: "N".repeat(200), code: "C".repeat(50), task: "9" as unknown as number }] }, "me");
    expect(p.name).toHaveLength(60);
    expect(p.code).toHaveLength(12);
    expect(p.task).toBeNull();
  });
  it("is empty for an empty channel", () => expect(others({}, "me")).toEqual([]));
  it("keeps a stable order", () => {
    const a = others({ x: [{ id: "2", name: "Sam", code: null, task: null }, { id: "1", name: "Sam", code: null, task: null }] }, "me");
    expect(a.map((p) => p.id)).toEqual(["1", "2"]);
  });
});

describe("viewing", () => {
  const here = [{ id: "a", name: "A", code: "SPR", task: 3 }, { id: "b", name: "B", code: "SPR", task: 4 }, { id: "c", name: "C", code: "BIL", task: 3 }];
  it("finds who has that task open in that line", () => expect(viewing(here, "SPR", 3).map((p) => p.id)).toEqual(["a"]));
  it("is empty when nobody does", () => expect(viewing(here, "SPR", 9)).toEqual([]));
});

describe("whereIs", () => {
  const lines = new Map([["SPR", "Spring release"]]);
  it("says where each person is", () => {
    expect(whereIs({ id: "a", name: "Kemi", code: null, task: null }, lines)).toBe("Kemi is looking around");
    expect(whereIs({ id: "a", name: "Kemi", code: "SPR", task: null }, lines)).toBe("Kemi is on Spring release");
    expect(whereIs({ id: "a", name: "Kemi", code: "SPR", task: 3 }, lines)).toBe("Kemi is on SPR-3, in Spring release");
    expect(whereIs({ id: "a", name: "Kemi", code: "ZZZ", task: null }, lines)).toBe("Kemi is on ZZZ");
  });
});

describe("crowd", () => {
  it("shows a few and counts the rest", () => {
    expect(crowd([1, 2, 3, 4, 5], 3)).toEqual({ shown: [1, 2, 3], more: 2 });
    expect(crowd([1], 3)).toEqual({ shown: [1], more: 0 });
    expect(crowd([], 3)).toEqual({ shown: [], more: 0 });
  });
});
