import { describe, expect, it } from "vitest";
import { problemsOf, safeBack, signInMessage, signInSchema, signUpMessage, signUpSchema } from "./auth/credentials";
import { fail, refuse } from "./outcome";
import { colourOf, firstName, greeting, initialsOf } from "./people";
import { CODE_PATTERN, SLUG_PATTERN, slugProblem, slugify, suggestCode } from "./workspace";
import { LINES } from "./lines";

describe("safeBack", () => {
  it("keeps a path inside the app", () => {
    expect(safeBack("/w/northwind/team")).toBe("/w/northwind/team");
    expect(safeBack("/join/abc?x=1")).toBe("/join/abc?x=1");
  });

  it("turns anything that could leave the app into the fallback", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "evil", "", null, undefined, "/ok\nSet-Cookie: x=1"]) {
      expect(safeBack(bad as string | null)).toBe("/app");
    }
    expect(safeBack("//x", "/home")).toBe("/home");
  });
});

describe("sign-in and sign-up schemas", () => {
  it("normalises an email and demands a password", () => {
    const ok = signInSchema.safeParse({ email: "  Ada@Example.COM ", password: "x" });
    expect(ok.success && ok.data.email).toBe("ada@example.com");
    expect(signInSchema.safeParse({ email: "nope", password: "" }).success).toBe(false);
  });

  it("reports one problem per field, named after the field", () => {
    const r = signUpSchema.safeParse({ name: "  ", email: "bad", password: "short" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(problemsOf(r.error)).sort()).toEqual(["email", "name", "password"]);
  });

  it("accepts a good sign-up, trimming the name", () => {
    const r = signUpSchema.safeParse({ name: "  Ada Okafor ", email: "ada@example.com", password: "long enough pass" });
    expect(r.success && r.data.name).toBe("Ada Okafor");
  });

  it("limits the password to what the auth service will hash", () => {
    expect(signUpSchema.safeParse({ name: "A", email: "a@example.com", password: "x".repeat(73) }).success).toBe(false);
  });
});

describe("what to tell someone when auth refuses", () => {
  it("never says which half of a sign-in was wrong", () => {
    expect(signInMessage({ message: "Invalid login credentials" })).toBe("We could not sign you in with those details.");
    expect(signInMessage({ message: "User not found" })).toBe("We could not sign you in with those details.");
  });

  it("explains the cases a person can act on", () => {
    expect(signInMessage({ code: "over_request_rate_limit" })).toMatch(/Too many/);
    expect(signUpMessage({ message: "User already registered" })).toMatch(/already has an account/);
    expect(signUpMessage({ code: "weak_password" })).toMatch(/too easy/);
    expect(signUpMessage({ message: "kaboom" })).toBe("We could not create your account. Please try again.");
  });
});

describe("outcomes", () => {
  it("turns database codes into sentences and never leaks the raw error", () => {
    expect(refuse({ code: "42501" }).message).toMatch(/permission/);
    expect(refuse({ code: "23505" }).message).toBe("That already exists.");
    expect(refuse({ code: "23514", message: "A workspace needs at least one owner." }).message).toMatch(/at least one owner/);
    expect(refuse({ code: "P0002" }).message).toMatch(/not valid/);
    expect(refuse({ code: "XX000", message: "relation \"secret\" does not exist" }).message).not.toMatch(/secret/);
    expect(fail("x")).toEqual({ ok: false, message: "x" });
  });
});

describe("slugify and slugProblem", () => {
  it("turns a name into an address", () => {
    expect(slugify("Northwind Product")).toBe("northwind-product");
    expect(slugify("  Café   Ünïcode!! ")).toBe("cafe-unicode");
    expect(slugify("---a---b---")).toBe("a-b");
    expect(slugify("%%%")).toBe("");
  });

  it("never produces a slug the database would refuse, whatever the name", () => {
    for (const name of ["Northwind Product", "A", "x".repeat(80), "Team 7", "日本語", "a - b - c", "  "]) {
      const slug = slugify(name);
      if (slug) expect(slug === "" || slug.length < 3 || SLUG_PATTERN.test(slug)).toBe(true);
    }
    expect(slugify("x".repeat(80)).length).toBeLessThanOrEqual(40);
  });

  it("says what is wrong with a bad slug, and nothing about a good one", () => {
    expect(slugProblem("ab")).toMatch(/at least 3/);
    expect(slugProblem("Has Caps")).toMatch(/lowercase/);
    expect(slugProblem("-lead")).toMatch(/start and end/);
    expect(slugProblem("a--b")).toMatch(/single dashes/);
    expect(slugProblem("x".repeat(41))).toMatch(/40/);
    expect(slugProblem("northwind")).toBeNull();
    expect(slugProblem("team-7")).toBeNull();
  });
});

describe("suggestCode", () => {
  it("takes three letters from the first word", () => {
    expect(suggestCode("Spring release")).toBe("SPR");
    expect(suggestCode("Billing rebuild")).toBe("BIL");
    expect(suggestCode("Docs overhaul")).toBe("DOC");
  });

  it("borrows from the next word when the first is short", () => {
    expect(suggestCode("Go live")).toBe("GOL");
    expect(suggestCode("A big plan")).toBe("ABI");
  });

  it("always gives something the database accepts, or nothing", () => {
    for (const name of ["Spring release", "Café", "x", "123", "", "Ω mega"]) {
      const code = suggestCode(name);
      expect(code === "" || CODE_PATTERN.test(code)).toBe(true);
    }
    expect(suggestCode("42")).toBe("");
  });
});

describe("people", () => {
  it("makes initials", () => {
    expect(initialsOf("Ada Okafor")).toBe("AO");
    expect(initialsOf("  kemi  tola  ")).toBe("KT");
    expect(initialsOf("Madonna")).toBe("MA");
    expect(initialsOf("")).toBe("?");
  });

  it("gives a person the same line colour every time, and spreads people across colours", () => {
    expect(colourOf("user-1")).toBe(colourOf("user-1"));
    const colours = new Set(Array.from({ length: 200 }, (_, i) => colourOf(`id-${i}`)));
    expect(colours.size).toBe(LINES.length);
  });

  it("greets by the hour and by first name", () => {
    expect(greeting(8)).toBe("Good morning");
    expect(greeting(13)).toBe("Good afternoon");
    expect(greeting(20)).toBe("Good evening");
    expect(greeting(2)).toBe("Working late");
    expect(firstName("Ada Okafor")).toBe("Ada");
  });
});
