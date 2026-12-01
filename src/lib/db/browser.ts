import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
import type { Database } from "./schema";

/** For client components that must talk to Supabase from the browser (live updates, later). */
export const browserDb = () => createBrowserClient<Database>(publicEnv.url, publicEnv.publishableKey);
