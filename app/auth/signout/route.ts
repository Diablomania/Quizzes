import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase";

/** A plain form posts here, so the browser reloads and forgets everything on screen. */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.redirect(new URL("/welcome", request.url), 303);
}
