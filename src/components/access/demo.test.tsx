import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SignInForm } from "./forms";

vi.mock("@/app/(access)/actions", () => ({ signIn: vi.fn(), signUp: vi.fn() }));

afterEach(() => vi.unstubAllEnvs());

describe("SignInForm with a demo password", () => {
  it("opens filled in as the owner", () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_PASSWORD", "demo-pass-123");
    render(<SignInForm />);
    expect(screen.getByLabelText("Email")).toHaveValue("demo@headway.dev");
    expect(screen.getByLabelText("Password", { exact: true })).toHaveValue("demo-pass-123");
    expect(screen.getByRole("button", { name: /Owner/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("switches to another role, and says what that role can do", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_PASSWORD", "demo-pass-123");
    render(<SignInForm />);
    await userEvent.click(screen.getByRole("button", { name: /Viewer/ }));
    expect(screen.getByLabelText("Email")).toHaveValue("sam@headway.dev");
    expect(screen.getByText(/Sam Reyes can do looking, but not changing anything/)).toBeInTheDocument();
  });

  it("lets the visitor type their own email, and then offers no role", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_PASSWORD", "demo-pass-123");
    render(<SignInForm />);
    await userEvent.clear(screen.getByLabelText("Email"));
    await userEvent.type(screen.getByLabelText("Email"), "me@example.com");
    expect(screen.getByText("Type your own email and password below.")).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0);
  });
});

describe("SignInForm without one", () => {
  it("is an ordinary empty form with no demo accounts", () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_PASSWORD", "");
    render(<SignInForm />);
    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.getByLabelText("Password", { exact: true })).toHaveValue("");
    expect(screen.queryByText(/Try a demo account/)).toBeNull();
  });
});
