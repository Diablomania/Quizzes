import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase";

/** Links from Supabase emails land here: email confirmation and password reset. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") === "/account" ? "/account" : "/";
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (!code) return go("/login?link=expired");

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (!error) return go(next);

  // Opened in a different browser: the email is confirmed, but sign-in is by password.
  return go(next === "/" ? "/login?link=confirmed" : "/login?link=other-browser");
}
