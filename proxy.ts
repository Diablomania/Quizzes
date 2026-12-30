import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { detectLang, isLang, LANG_COOKIE } from "@/lib/i18n/config";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

const GUEST_PAGES = ["/welcome", "/login", "/signup", "/forgot"];

/** Keeps the session fresh and sends people to the right side of the sign-in page. */
export async function proxy(request: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return new NextResponse(
      "Supabase is not connected. Set NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then redeploy. See README.md.",
      { status: 503 },
    );
  }

  // First visit: take the language from the browser settings.
  const isNewVisitor = !isLang(request.cookies.get(LANG_COOKIE)?.value);
  if (isNewVisitor) {
    request.cookies.set(LANG_COOKIE, detectLang(request.headers.get("accept-language")));
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  if (isNewVisitor) {
    response.cookies.set(LANG_COOKIE, request.cookies.get(LANG_COOKIE)!.value, {
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  // Form submissions check access themselves, only page views are redirected.
  if (request.method !== "GET") return response;

  const { pathname, searchParams } = request.nextUrl;
  const isGuestPage = GUEST_PAGES.includes(pathname);

  if (!signedIn && !isGuestPage && !pathname.startsWith("/auth/")) {
    return redirectTo(pathname === "/" ? "/welcome" : "/login");
  }
  if (signedIn && isGuestPage) {
    // The account was deleted while its session was still valid, see lib/auth.ts.
    if (searchParams.has("gone")) await supabase.auth.signOut({ scope: "local" });
    else return redirectTo("/");
  }
  return response;

  function redirectTo(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|ico|txt|webp|woff2)$).*)"],
};
