import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-4xl">There is nothing here</h1>
      <p className="mt-3 mb-6 text-muted">
        The page may have been deleted, or the address has a typo.
      </p>
      <Link href="/" className="btn btn-primary">
        Go to all quizzes
      </Link>
    </div>
  );
}
