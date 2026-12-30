import Link from "next/link";

/** The column that holds a form on the guest pages. */
export function GuestPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-sm">
      <Link href="/welcome" className="text-muted hover:text-ink">
        Quizzes
      </Link>
      <h1 className="mt-1 mb-6 text-4xl">{title}</h1>
      {children}
    </div>
  );
}
