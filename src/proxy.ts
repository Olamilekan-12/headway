import type { NextRequest } from "next/server";
import { guard } from "@/lib/db/session";

export const proxy = (request: NextRequest) => guard(request);

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
