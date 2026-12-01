import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HereNow } from "./here-now";
import { placeOf } from "@/lib/presence";

vi.mock("@/lib/db/browser", () => ({ browserDb: () => ({}) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({}), useSearchParams: () => new URLSearchParams() }));

describe("placeOf", () => {
  it("reads the line and the open task from the address", () => {
    expect(placeOf("/w/northwind/p/SPR", "3")).toEqual({ code: "SPR", task: 3 });
    expect(placeOf("/w/northwind/p/SPR", null)).toEqual({ code: "SPR", task: null });
    expect(placeOf("/w/northwind/p/a%20b", null)).toEqual({ code: "a b", task: null });
  });
  it("has no line on the overview or the team page, and ignores a task there", () => {
    expect(placeOf("/w/northwind", "3")).toEqual({ code: null, task: null });
    expect(placeOf("/w/northwind/team", null)).toEqual({ code: null, task: null });
  });
  it("ignores a task number that is not one", () => {
    for (const t of ["abc", "0", "-2", "1.5", ""]) expect(placeOf("/w/x/p/SPR", t).task).toBeNull();
  });
});

describe("HereNow", () => {
  it("says nobody else is here when alone, and that the connection is on its way", () => {
    render(<HereNow lines={{}} />);
    expect(screen.getByRole("list", { name: "Nobody else is here" })).toBeInTheDocument();
    expect(screen.getByText("Connecting")).toBeInTheDocument();
  });
});
