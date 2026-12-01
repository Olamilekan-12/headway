import { describe, expect, it } from "vitest";
import { parseKey, rank, score } from "./search";

describe("parseKey", () => {
  it("reads a task key however it is typed", () => {
    for (const t of ["SPR-3", "spr-3", "spr 3", "spr3", " Spr - 3 "]) expect(parseKey(t)).toEqual({ code: "SPR", number: 3 });
  });
  it("is null for anything else", () => {
    for (const t of ["", "spr", "3", "settings page", "spr-3 extra", "a-1", "toolongcode-1"]) expect(parseKey(t)).toBeNull();
  });
});

describe("score", () => {
  it("is zero when a word is missing", () => expect(score("Go to overview", "team")).toBe(0));
  it("needs every word, in any order", () => {
    expect(score("Billing: migrate invoices", "invoices migrate")).toBeGreaterThan(0);
    expect(score("Billing: migrate invoices", "invoices refund")).toBe(0);
  });
  it("prefers the start of a word to the middle of one", () => expect(score("Team page", "tea")).toBeGreaterThan(score("Instead", "tea")));
  it("prefers an earlier match", () => expect(score("Team", "te")).toBeGreaterThan(score("Go to the team", "te")));
  it("matches everything for an empty query", () => expect(score("anything", "  ")).toBeGreaterThan(0));
  it("ignores case", () => expect(score("Night service", "NIGHT")).toBeGreaterThan(0));
});

describe("rank", () => {
  const items = [{ name: "Go to Overview" }, { name: "Go to Team" }, { name: "Switch to night service" }];
  it("orders by score and drops misses", () => expect(rank(items, "team").map((i) => i.name)).toEqual(["Go to Team"]));
  it("keeps the given order for an empty query", () => expect(rank(items, "")).toEqual(items));
  it("keeps the given order for equal scores", () => expect(rank(items, "go to").map((i) => i.name)).toEqual(["Go to Overview", "Go to Team", "Switch to night service"].filter((n) => n.startsWith("Go"))));
});
