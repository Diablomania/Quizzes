import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { login } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { GuestPanel } from "@/components/guest-panel";

export const metadata: Metadata = { title: "Log in" };

const LINK_NOTICES: Record<string, string> = {
  confirmed: "Your email is confirmed. Log in to start.",
  expired: "That link has expired or was already used. Log in, or request a new one.",
  "other-browser": "Open the link in the same browser where you requested it.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <GuestPanel title="Log in">
      <Suspense>
        <LinkNotice searchParams={searchParams} />
      </Suspense>
      <AuthForm action={login} fields={["email", "password"]} submit="Log in" />
      <p className="mt-6 flex flex-wrap justify-between gap-3">
        <Link href="/signup" className="link">
          Create an account
        </Link>
        <Link href="/forgot" className="link">
          Forgot your password?
        </Link>
      </p>
    </GuestPanel>
  );
}

/** Explains why a link or an old session brought the person here. */
async function LinkNotice({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { link, gone } = await searchParams;
  const notice = gone ? "This account no longer exists." : LINK_NOTICES[String(link)];
  if (!notice) return null;
  return (
    <p role="status" className="mb-5 border-l-4 border-violet bg-white px-4 py-3">
      {notice}
    </p>
  );
}
