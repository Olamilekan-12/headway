import { z } from "zod";

/** Only ever go back to a page inside this app. Anything else (another site, a protocol, a double slash) goes home. */
export function safeBack(raw: string | null | undefined, fallback = "/app"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\") || /[\r\n]/.test(raw)) return fallback;
  return raw;
}

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Tell us what to call you").max(60, "Keep it under 60 characters"),
  email,
  password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
});

/** The first message for each field, so a form can show each problem next to the thing that caused it. */
export function problemsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    out[field] ??= issue.message;
  }
  return out;
}

/** What to tell someone when Supabase refuses an email and password. Deliberately vague about which one was wrong. */
export function signInMessage(error: { message?: string; code?: string }): string {
  if (error.code === "email_not_confirmed") return "Confirm your email first, then sign in.";
  if (error.code === "over_request_rate_limit" || /rate limit/i.test(error.message ?? "")) return "Too many attempts. Wait a minute and try again.";
  return "We could not sign you in with those details.";
}

export function signUpMessage(error: { message?: string; code?: string }): string {
  if (error.code === "user_already_exists" || /already registered/i.test(error.message ?? "")) return "That email already has an account. Try signing in instead.";
  if (error.code === "weak_password") return "That password is too easy to guess. Try a longer one.";
  if (error.code === "over_request_rate_limit" || /rate limit/i.test(error.message ?? "")) return "Too many attempts. Wait a minute and try again.";
  return "We could not create your account. Please try again.";
}
