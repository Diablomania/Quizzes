import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/** A Supabase client that acts as the signed-in user. Create one per request. */
export async function createClient() {
  await io(); // Supabase checks the clock, so this must never run ahead of a real request.
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Pages cannot write cookies. proxy.ts has already refreshed the session.
        }
      },
    },
  });
}
