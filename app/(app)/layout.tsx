import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { NavLink } from "@/components/nav-links";
import { ToastProvider } from "@/components/toast";
import { getProfile } from "@/lib/auth";
import icon from "../icon.svg";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 px-4 pt-2 sm:px-6">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 font-condensed text-2xl font-semibold">
            <Image src={icon} alt="" width={28} height={28} unoptimized />
            IT Quizzes
          </Link>
          <Suspense fallback={<div className="min-h-11" />}>
            <Navigation />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </ToastProvider>
  );
}

async function Navigation() {
  const profile = await getProfile();
  return (
    <>
      <nav className="order-last flex w-full gap-5 overflow-x-auto sm:order-none sm:w-auto">
        <NavLink href="/">Quizzes</NavLink>
        <NavLink href="/results">My results</NavLink>
        {profile.isAdmin && <NavLink href="/users">Users</NavLink>}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <Link href="/account" className="max-w-36 truncate text-muted hover:text-ink" title="Your account">
          {profile.name}
        </Link>
        <form action="/auth/signout" method="post">
          <button className="btn btn-quiet">Log out</button>
        </form>
      </div>
    </>
  );
}
