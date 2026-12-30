import { Suspense } from "react";
import Link from "next/link";
import { login } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { GuestPanel } from "@/components/guest-panel";
import { T } from "@/components/i18n";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("auth.login");

const LINK_NOTICES = ["confirmed", "expired", "other-browser"] as const;

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <GuestPanel title="auth.login">
      <Suspense>
        <LinkNotice searchParams={searchParams} />
      </Suspense>
      <AuthForm action={login} fields={["email", "password"]} submit="auth.login" />
      <p className="mt-6 flex flex-wrap justify-between gap-3">
        <Link href="/signup" className="link">
          <T k="auth.signup" />
        </Link>
        <Link href="/forgot" className="link">
          <T k="auth.forgot" />
        </Link>
      </p>
    </GuestPanel>
  );
}

/** Explains why a link or an old session brought the person here. */
async function LinkNotice({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { link, gone } = await searchParams;
  const notice = gone ? "gone" : LINK_NOTICES.find((item) => item === link);
  if (!notice) return null;
  return (
    <p role="status" className="mb-5 border-l-4 border-violet bg-paper px-4 py-3">
      <T k={`notice.${notice}`} />
    </p>
  );
}
