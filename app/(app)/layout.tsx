import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { T } from "@/components/i18n";
import { LanguageMenu } from "@/components/language-menu";
import { NavLink } from "@/components/nav-links";
import { ThemeSwitch } from "@/components/theme-switch";
import { ToastProvider } from "@/components/toast";
import { getProfile } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import icon from "../icon.svg";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-2 px-4 pt-2 sm:gap-x-5 sm:px-6">
          <Link href="/" className="flex min-h-11 items-center gap-2 font-condensed text-2xl font-semibold">
            <Image src={icon} alt="" width={28} height={28} unoptimized />
            Quizzes
          </Link>
          <div className="ml-auto flex items-center gap-1 sm:gap-2 md:order-last">
            <LanguageMenu />
            <ThemeSwitch />
            <form action="/auth/signout" method="post">
              <button className="btn btn-quiet -mr-3">
                <T k="nav.logout" />
              </button>
            </form>
          </div>
          <Suspense fallback={<div className="min-h-11 basis-full md:basis-auto" />}>
            <Navigation />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </ToastProvider>
  );
}

async function Navigation() {
  const [profile, t] = await Promise.all([getProfile(), getT()]);
  return (
    <nav className="flex min-w-0 grow basis-full items-center gap-5 overflow-x-auto md:basis-0">
      <NavLink href="/">
        <T k="nav.quizzes" />
      </NavLink>
      <NavLink href="/results">
        <T k="nav.results" />
      </NavLink>
      {profile.isAdmin && (
        <NavLink href="/users">
          <T k="nav.users" />
        </NavLink>
      )}
      <Link href="/account" className="ml-auto max-w-36 truncate text-muted hover:text-ink" title={t("nav.account")}>
        {profile.name}
      </Link>
    </nav>
  );
}
