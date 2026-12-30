"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active =
    href === "/" ? pathname === "/" || pathname.startsWith("/quizzes") : pathname === href;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="flex min-h-11 items-center border-b-3 border-transparent px-1 font-semibold whitespace-nowrap text-violet hover:border-line aria-[current=page]:border-violet aria-[current=page]:text-ink"
    >
      {children}
    </Link>
  );
}
