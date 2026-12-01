import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";
import type { Database } from "./schema";

/** Pages anyone may open. Everything else needs a signed-in person. */
const OPEN = ["/", "/design", "/sign-in", "/sign-up", "/auth"];
/** Pages that make no sense once you are signed in. */
const GUEST_ONLY = ["/sign-in", "/sign-up"];
const isOpen = (path: string) => OPEN.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(`${p}/`)));

/**
 * Keeps the session fresh and decides who may see what. The response built inside setAll must be the one
 * returned, or the refreshed cookies are lost and the person is signed out on the next request.
 */
export async function guard(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createServerClient<Database>(publicEnv.url, publicEnv.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, cacheHeaders) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(cacheHeaders).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await db.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const send = (to: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = params ? new URLSearchParams(params).toString() : "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    for (const h of ["cache-control", "expires", "pragma"]) {
      const v = response.headers.get(h);
      if (v) redirect.headers.set(h, v);
    }
    return redirect;
  };

  // An invite link signed out goes to sign-up (most people arriving by invite have no account), then straight back.
  if (!signedIn && pathname.startsWith("/join/")) return send("/sign-up", { back: pathname });
  if (!signedIn && !isOpen(pathname)) return send("/sign-in", { back: pathname + search });
  if (signedIn && GUEST_ONLY.includes(pathname)) return send("/app");
  return response;
}
